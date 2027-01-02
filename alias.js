// Игра «Элиас (Alias)» - Объясняй словами!
// Свайп-круг (+1 вправо / пропуск влево: -1 или 0), неограниченно слов за раунд, тумблер штрафа за пропуск.
// Поддерживает игру на одном устройстве + Онлайн по коду (Firebase /rooms/alias_<CODE>.json).
import { tr } from "./i18n.js?v=88";
import { openRoomPrivacyChoiceModal, openPublicRoomsModal, registerPublicRoom, unregisterPublicRoom, saveActiveRoomSession, markActiveRoomManualLeave, clearActiveRoomSession, copyTextSafe, readClipboardSafe } from "./public_rooms.js?v=156";
import {
  getCurrentUser,
  avatarImgSrc,
  frameClassFor,
  openLobbyPlayerActionsModal,
  renderLobbyFriendsInviteHtml,
  bindLobbyFriendsInvite,
  isFriendUserId,
  grantXpAndAchievements,
  showTopToast,
} from "./profile.js?v=156";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const aliasState = {
  db: null,
  room: null,
  myId: "",
  error: "",
  loading: false,
  joinCode: "",
  copiedCode: false,
  pollTimer: null,
  tickTimer: null,
  inFlightWrites: 0,
  writeEpoch: 0,
  // Offline state
  offlinePhase: "setup", // setup | ready | acting | round_end | finished
  offlinePlayers: [
    { name: "Игрок 1", score: 0 },
    { name: "Игрок 2", score: 0 },
    { name: "Игрок 3", score: 0 },
  ],
  offlineDifficulty: "all",
  offlinePenaltyOnSkip: false,
  offlineTimerSec: 60,
  offlineTurnIdx: 0,
  offlineWord: "",
  offlineUsedWords: [],
  offlineTimerStartedAt: 0,
  offlineRoundLog: [], // [{ word, delta }]
};

let deps = null;
export function initAliasModule(d) {
  deps = d;
}

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function genCode() {
  let out = "";
  for (let i = 0; i < 6; i++) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return out;
}

function genId() {
  return "al_" + Math.random().toString(36).slice(2, 10);
}

async function fbReq(method, path, body = null) {
  const res = await fetch(`${FIREBASE_DB_URL}${path}`, {
    method,
    cache: "no-store",
    headers: body !== null ? { "Content-Type": "application/json" } : undefined,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function loadAliasDb() {
  if (aliasState.db) return aliasState.db;
  const res = await fetch("assets/crocodile_words.json?v=118");
  if (!res.ok) throw new Error("Не удалось загрузить базу слов Элиаса");
  aliasState.db = await res.json();
  return aliasState.db;
}

function drawAliasWord(db, difficulty, used = []) {
  let pool = [];
  const levelsObj = db?.explainLevels || db?.levels;
  if (levelsObj && typeof levelsObj === "object") {
    if (!difficulty || difficulty === "all") pool = Object.values(levelsObj).flat().filter(Boolean);
    else pool = Array.isArray(levelsObj[difficulty]) ? levelsObj[difficulty] : Object.values(levelsObj).flat().filter(Boolean);
  }
  const usedSet = new Set(used || []);
  const fresh = pool.filter((w) => !usedSet.has(w));
  const src = fresh.length ? fresh : pool;
  if (!src.length) return "Вдохновение";
  return src[Math.floor(Math.random() * src.length)];
}

function spawnFloatScore(stageEl, kind) {
  const el = document.createElement("div");
  el.className = `croc-float-score ${kind}`;
  el.textContent = kind === "plus" ? "+1" : kind === "minus" ? "-1" : "0";
  const rect = stageEl ? stageEl.getBoundingClientRect() : null;
  const leftPx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const topPx = rect ? Math.max(54, rect.top + 8) : window.innerHeight * 0.34;
  el.style.left = `${leftPx}px`;
  el.style.top = `${topPx}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 700);
}

function bindSwipeCircle(circleEl, stageEl, { penaltyOnSkip = false, onRight, onLeft }) {
  if (!circleEl) return;
  let dragging = false;
  let startX = 0;
  let curDx = 0;
  let locked = false;
  const threshold = 76;

  const resetPos = () => {
    circleEl.classList.remove("drag-right", "drag-left-pen", "drag-left-zero");
    circleEl.style.transition = "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
    circleEl.style.transform = "translateX(0px) rotate(0deg)";
    circleEl.style.opacity = "1";
  };

  circleEl.addEventListener("pointerdown", (e) => {
    if (locked) return;
    dragging = true;
    startX = e.clientX;
    curDx = 0;
    circleEl.style.animation = "none";
    circleEl.style.transition = "none";
    try { circleEl.setPointerCapture(e.pointerId); } catch {}
  });
  circleEl.addEventListener("pointermove", (e) => {
    if (!dragging || locked) return;
    curDx = e.clientX - startX;
    const rot = Math.max(-18, Math.min(18, curDx / 11));
    circleEl.style.transform = `translateX(${curDx}px) rotate(${rot}deg)`;
    circleEl.classList.remove("drag-right", "drag-left-pen", "drag-left-zero");
    if (curDx > 24) circleEl.classList.add("drag-right");
    else if (curDx < -24) circleEl.classList.add(penaltyOnSkip ? "drag-left-pen" : "drag-left-zero");
  });
  const finish = () => {
    if (!dragging || locked) return;
    dragging = false;
    if (curDx >= threshold) {
      locked = true;
      circleEl.style.transition = "transform 0.18s ease-out, opacity 0.16s ease";
      circleEl.style.transform = `translateX(${window.innerWidth * 0.65}px) rotate(22deg)`;
      circleEl.style.opacity = "0";
      spawnFloatScore(stageEl, "plus");
      setTimeout(() => onRight(), 160);
    } else if (curDx <= -threshold) {
      locked = true;
      circleEl.style.transition = "transform 0.18s ease-out, opacity 0.16s ease";
      circleEl.style.transform = `translateX(${-window.innerWidth * 0.65}px) rotate(-22deg)`;
      circleEl.style.opacity = "0";
      spawnFloatScore(stageEl, penaltyOnSkip ? "minus" : "zero");
      setTimeout(() => onLeft(), 160);
    } else {
      resetPos();
    }
  };
  circleEl.addEventListener("pointerup", finish);
  circleEl.addEventListener("pointercancel", finish);
}

function stopTimers() {
  if (aliasState.pollTimer) { clearInterval(aliasState.pollTimer); aliasState.pollTimer = null; }
  if (aliasState.tickTimer) { clearInterval(aliasState.tickTimer); aliasState.tickTimer = null; }
}

export async function leaveAliasRoom(manual = true) {
  stopTimers();
  const r = aliasState.room;
  const pid = aliasState.myId;
  const isActiveGame = Boolean(r && r.phase && r.phase !== "LOBBY" && r.phase !== "FINISHED");
  aliasState.room = null;
  aliasState.myId = "";
  if (manual && r?.code) {
    if (isActiveGame) {
      markActiveRoomManualLeave("alias", r.code);
    } else {
      clearActiveRoomSession("alias", r.code);
      try {
        const latest = (await fbReq("GET", `/rooms/alias_${r.code}.json`).catch(() => null)) || r;
        const players = { ...(latest.players || {}) };
        delete players[pid];
        const remIds = Object.keys(players);
        if (remIds.length === 0 || (latest.phase === "LOBBY" && latest.hostId === pid)) {
          await fbReq("DELETE", `/rooms/alias_${r.code}.json`);
          if (latest.isPublic) unregisterPublicRoom("alias", r.code);
        } else {
          await fbReq("DELETE", `/rooms/alias_${r.code}/players/${pid}.json`);
          const nextOrder = (latest.turnOrder || []).filter((id) => id !== pid);
          const patch = { turnOrder: nextOrder, updatedAt: Date.now() };
          if (latest.hostId === pid) {
            patch.hostId = remIds[0];
            await fbReq("PATCH", `/rooms/alias_${r.code}/players/${remIds[0]}.json`, { isHost: true }).catch(() => {});
          }
          await fbReq("PATCH", `/rooms/alias_${r.code}.json`, patch).catch(() => {});
          if (latest.isPublic) registerPublicRoom({ mode: "alias", code: r.code, name: latest.roomName || `Элиас • ${r.code}`, players: remIds.length });
        }
      } catch {}
    }
  }
}

export async function createAliasRoom({ isPublic = false, settings = null, seedPlayers = null, autoStart = false } = {}) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  aliasState.loading = true;
  aliasState.error = "";
  deps?.rerender();
  try {
    await loadAliasDb();
    const code = genCode();
    const pid = genId();
    const s = settings || {};
    const players = {
      [pid]: {
        id: pid,
        userId: String(user.id),
        name: user.nick || "Игрок",
        avatarType: user.avatarType || "default",
        avatarValue: user.avatarValue || "real_01.jpg",
        selectedFrame: user.selectedFrame || "default",
        score: 0,
        isHost: true,
      },
    };
    const turnOrder = [pid];
    if (Array.isArray(seedPlayers)) {
      for (const sp of seedPlayers) {
        const suid = String(sp.userId || sp.id || "");
        if (!suid || suid === String(user.id)) continue;
        const spid = genId();
        players[spid] = {
          id: spid,
          userId: suid,
          name: sp.name || "Игрок",
          avatarType: sp.avatarType || "default",
          avatarValue: sp.avatarValue || "real_01.jpg",
          selectedFrame: sp.selectedFrame || "default",
          score: 0,
          isHost: false,
          isBot: Boolean(sp.isBot),
        };
        turnOrder.push(spid);
      }
    }
    const room = {
      code,
      hostId: pid,
      roomName: `Элиас • ${user.nick}`,
      isPublic: Boolean(isPublic),
      phase: autoStart && Object.keys(players).length >= 2 ? "READY" : "LOBBY", // LOBBY | READY | ACTING | ROUND_END | FINISHED
      difficulty: s.aliasDifficulty || "all",
      timerSec: Number(s.aliasTimerSec || 60),
      penaltyOnSkip: Boolean(s.aliasPenalty),
      turnOrder,
      turnIdx: 0,
      currentWord: "",
      usedWords: [],
      roundLog: [],
      timerStartedAt: 0,
      players,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await fbReq("PUT", `/rooms/alias_${code}.json`, room);
    if (isPublic) registerPublicRoom({ mode: "alias", code, name: room.roomName, players: Object.keys(players).length });
    aliasState.room = room;
    aliasState.myId = pid;
    saveActiveRoomSession({ mode: "alias", code, myId: pid });
    startPolling();
    deps?.goRoute("alias_room");
    return code;
  } catch (e) {
    aliasState.error = e.message || "Ошибка создания комнаты";
    deps?.rerender();
    return "";
  } finally {
    aliasState.loading = false;
  }
}

export async function joinAliasByCode(rawCode) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw new Error(tr("Введите код комнаты", "Enter room code"));
  await loadAliasDb().catch(() => {});
  const room = await fbReq("GET", `/rooms/alias_${code}.json`);
  if (!room || !room.code) throw new Error(tr("Комната не найдена", "Room not found"));
  const existing = Object.values(room.players || {}).find((p) => p && String(p.userId || "") === String(user.id));
  if (!existing && room.phase !== "LOBBY") {
    throw new Error(room.phase === "FINISHED" ? tr("Партия уже завершилась", "Game already finished") : tr("Игра уже началась", "Game already started"));
  }
  const pid = existing ? existing.id : genId();
  if (!existing) {
    const me = {
      id: pid,
      userId: String(user.id),
      name: user.nick || "Игрок",
      avatarType: user.avatarType || "default",
      avatarValue: user.avatarValue || "real_01.jpg",
      selectedFrame: user.selectedFrame || "default",
      score: 0,
      isHost: false,
    };
    room.players = { ...(room.players || {}), [pid]: me };
    room.turnOrder = [...(room.turnOrder || Object.keys(room.players)), pid].filter((v, i, a) => a.indexOf(v) === i);
    const ts = Math.max(Date.now(), (room.updatedAt || 0) + 1);
    await fbReq("PUT", `/rooms/alias_${code}/players/${pid}.json`, me);
    await fbReq("PATCH", `/rooms/alias_${code}.json`, { turnOrder: room.turnOrder, updatedAt: ts }).catch(() => {});
    room.updatedAt = ts;
    if (room.isPublic) registerPublicRoom({ mode: "alias", code, name: room.roomName || `Элиас • ${code}`, players: Object.keys(room.players).length });
  }
  aliasState.room = room;
  aliasState.myId = pid;
  saveActiveRoomSession({ mode: "alias", code, myId: pid, autoResume: true });
  startPolling();
  deps?.goRoute("alias_room");
  return true;
}

export async function resumeAliasRoom(code, myId) {
  try {
    await loadAliasDb().catch(() => {});
    const room = await fbReq("GET", `/rooms/alias_${code}.json`);
    if (!room || !room.code || room.phase === "FINISHED") { clearActiveRoomSession("alias", code); return false; }
    let resolvedId = String(myId || "");
    if (!room.players?.[resolvedId]) {
      const uid = String(getCurrentUser()?.id || "");
      const byUid = uid ? Object.values(room.players || {}).find((p) => p && String(p.userId || "") === uid) : null;
      if (byUid) resolvedId = byUid.id;
      else { clearActiveRoomSession("alias", code); return false; }
    }
    aliasState.room = room;
    aliasState.myId = resolvedId;
    saveActiveRoomSession({ mode: "alias", code, myId: resolvedId, autoResume: true });
    startPolling();
    deps?.goRoute("alias_room");
    return true;
  } catch {
    return false;
  }
}

let _alPollBusy = false;

function startPolling() {
  stopTimers();
  _alPollBusy = false;
  aliasState.pollTimer = setInterval(async () => {
    if (_alPollBusy || !aliasState.room?.code || document.hidden || aliasState.inFlightWrites > 0) return;
    if (deps?.getRoute && deps.getRoute() !== "alias_room") {
      stopTimers();
      return;
    }
    _alPollBusy = true;
    const ep = aliasState.writeEpoch || 0;
    try {
      const fresh = await fbReq("GET", `/rooms/alias_${aliasState.room.code}.json`);
      if (aliasState.inFlightWrites > 0 || (aliasState.writeEpoch || 0) !== ep || !aliasState.room) return;
      if (!fresh || !fresh.code) {
        stopTimers();
        clearActiveRoomSession("alias", aliasState.room?.code || "");
        aliasState.room = null;
        aliasState.myId = "";
        showTopToast("Комната Элиас была закрыта", "crimson");
        deps?.goRoute("alias_hub");
        return;
      }
      if (aliasState.myId && !fresh.players?.[aliasState.myId]) {
        stopTimers();
        clearActiveRoomSession("alias", aliasState.room?.code || "");
        aliasState.room = null;
        aliasState.myId = "";
        showTopToast("Вы были исключены из комнаты", "crimson");
        deps?.goRoute("alias_hub");
        return;
      }
      const prevUpd = aliasState.room.updatedAt || 0;
      if ((fresh.updatedAt || 0) < prevUpd) return;
      const prevCnt = Object.keys(aliasState.room.players || {}).length;
      const nextCnt = Object.keys(fresh.players || {}).length;
      if ((fresh.updatedAt || 0) > prevUpd || nextCnt !== prevCnt) {
        const prevPhase = aliasState.room.phase;
        aliasState.room = fresh;
        if (prevPhase !== "FINISHED" && fresh.phase === "FINISHED") {
          deps?.playSfx?.("win");
          deps?.triggerVictoryConfetti?.();
        }
        deps?.rerender();
      }
    } catch {} finally {
      _alPollBusy = false;
    }
  }, 1800);
}

async function patchAlias(patch) {
  if (!aliasState.room?.code) return;
  const ts = Math.max(Date.now(), (aliasState.room.updatedAt || 0) + 1);
  const next = { ...aliasState.room, ...patch, updatedAt: ts };
  aliasState.writeEpoch = (aliasState.writeEpoch || 0) + 1;
  aliasState.inFlightWrites = (aliasState.inFlightWrites || 0) + 1;
  aliasState.room = next;
  deps?.rerender();
  try {
    await fbReq("PATCH", `/rooms/alias_${next.code}.json`, { ...patch, updatedAt: ts });
  } catch {} finally {
    aliasState.inFlightWrites = Math.max(0, (aliasState.inFlightWrites || 1) - 1);
  }
}

export function renderAliasHub(appEl) {
  const user = getCurrentUser();
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="al-hub-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Объясняй словами", "Explain with words")}</div>
          <div class="topbar-title">💬 ${tr("Элиас (Alias)", "Alias")}</div>
        </div>
      </div>

      ${aliasState.error ? `<div class="error-box">${esc(aliasState.error)}</div>` : ""}

      <div class="glass-card gold" style="text-align:center;">
        <div style="font-size:48px;margin-bottom:6px;">💬</div>
        <div style="font-weight:900;font-size:20px;color:var(--gold);margin-bottom:4px;">${tr("Элиас — объясняй словами!", "Alias — Explain with words!")}</div>
        <div style="font-size:13px;color:var(--text-sec);line-height:1.45;">
          ${tr("Тяни круг со словом <b>вправо (+1)</b> если отгадали, или <b>влево (пропуск)</b>. За раунд — сколько угодно слов!", "Swipe the word circle <b>right (+1)</b> when guessed, or <b>left (skip)</b>. Unlimited words per round!")}
        </div>
      </div>

      <button class="btn-gold" id="al-offline-btn">📱 ${tr("На одном устройстве", "Pass & Play")}</button>

      ${
        user
          ? `
        <button class="btn-gold" id="al-create-btn">🌐 ${tr("Создать онлайн-лобби", "Create Online Lobby")}</button>
        <button class="btn-outline" id="al-public-btn">🔎 ${tr("Публичные комнаты", "Public Rooms")}</button>
        <div class="glass-card">
          <div style="font-size:13px;font-weight:700;margin-bottom:6px;">${tr("Вход по коду", "Join by Code")}</div>
          <div style="display:flex;gap:8px;">
            <input class="input" id="al-join-code" placeholder="A1B2C3" value="${esc(aliasState.joinCode)}" maxlength="8" style="text-transform:uppercase;" />
            <button class="chip" id="al-paste-btn" type="button" title="Вставить" style="height:44px;padding:0 10px;">📋</button>
            <button class="btn-gold" id="al-join-btn" style="width:auto;padding:0 18px;">${tr("Войти", "Join")}</button>
          </div>
        </div>
      `
          : `<button class="btn-outline" id="al-login-btn">👤 ${tr("Войти в профиль для онлайна", "Sign in for online")}</button>`
      }
    </div>
  `;

  document.getElementById("al-hub-back").onclick = () => deps?.goRoute("unified_server");
  document.getElementById("al-offline-btn").onclick = async () => {
    await loadAliasDb();
    aliasState.offlinePhase = "setup";
    deps?.goRoute("alias_offline");
  };
  const createBtn = document.getElementById("al-create-btn");
  if (createBtn) {
    createBtn.onclick = () => {
      openRoomPrivacyChoiceModal((isPublic) => createAliasRoom({ isPublic }));
    };
  }
  const pubBtn = document.getElementById("al-public-btn");
  if (pubBtn) pubBtn.onclick = () => openPublicRoomsModal("alias", (c) => joinAliasByCode(c));
  const alPasteBtn = document.getElementById("al-paste-btn");
  if (alPasteBtn) {
    alPasteBtn.onclick = async () => {
      const raw = await readClipboardSafe();
      const txt = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      const inp = document.getElementById("al-join-code");
      if (txt && inp) {
        aliasState.joinCode = txt;
        inp.value = txt;
        showTopToast("Код вставлен!", "emerald");
      } else {
        showTopToast("Буфер обмена пуст", "crimson");
      }
    };
  }
  const joinBtn = document.getElementById("al-join-btn");
  if (joinBtn) {
    joinBtn.onclick = async () => {
      const inp = document.getElementById("al-join-code");
      const val = (inp?.value || "").trim().toUpperCase();
      if (!val) {
        joinBtn.classList.remove("shake-anim");
        void joinBtn.offsetWidth;
        joinBtn.classList.add("shake-anim");
        if (inp) { inp.style.borderColor = "#ef4444"; inp.placeholder = "Введите код!"; }
        return;
      }
      try { await joinAliasByCode(val); } catch (e) { aliasState.error = e.message; deps?.rerender(); }
    };
  }
  const loginBtn = document.getElementById("al-login-btn");
  if (loginBtn) loginBtn.onclick = () => deps?.goRoute("profile");
}

export function renderAliasOffline(appEl) {
  stopTimers();
  const s = aliasState;
  const curPlayer = s.offlinePlayers[s.offlineTurnIdx % s.offlinePlayers.length];

  if (s.offlinePhase === "setup") {
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="al-off-back">←</button>
          <div>
            <div class="topbar-sub">Элиас • На одном устройстве</div>
            <div class="topbar-title">⚙️ Настройки игры</div>
          </div>
        </div>

        <div class="glass-card gold">
          <div style="font-weight:800;margin-bottom:8px;">👥 Игроки (${s.offlinePlayers.length})</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${s.offlinePlayers.map((p, i) => `
              <div style="display:flex;gap:8px;align-items:center;">
                <input class="input" data-al-pidx="${i}" value="${esc(p.name)}" maxlength="18" />
                ${s.offlinePlayers.length > 2 ? `<button class="btn-outline crimson" data-al-pdel="${i}" style="width:42px;padding:0;height:42px;">✕</button>` : ""}
              </div>
            `).join("")}
          </div>
          ${s.offlinePlayers.length < 12 ? `<button class="btn-outline" id="al-padd" style="margin-top:10px;">+ Добавить игрока</button>` : ""}
        </div>

        <div class="glass-card gold">
          <div style="font-weight:800;margin-bottom:8px;">🎯 Сложность слов</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${[["all", "Все (456)"], ["easy", "🟢 Лёгкие"], ["medium", "🟡 Средние"], ["hard", "🔴 Сложные"]].map(([id, lb]) => `<button class="chip ${(s.offlineDifficulty || "all") === id ? "active" : ""}" data-al-diff="${id}">${lb}</button>`).join("")}
          </div>
          <div style="font-weight:800;margin-bottom:8px;padding-top:10px;border-top:1px solid var(--subtle-border);">⏱ Время раунда: ${s.offlineTimerSec} сек</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px;">
            ${[30, 45, 60, 90, 120].map((t) => `<button class="chip ${s.offlineTimerSec === t ? "active" : ""}" data-al-time="${t}">${t}с</button>`).join("")}
            <input class="input" id="al-custom-time" type="number" min="15" max="300" value="${s.offlineTimerSec}" style="width:74px;height:34px;text-align:center;padding:0 6px;font-size:13px;" />
          </div>
          <div class="row-between" style="padding-top:10px;border-top:1px solid var(--subtle-border);">
            <div>
              <div style="font-weight:700;font-size:14px;">➖ Минус балл за пропуск</div>
              <div style="font-size:12px;color:var(--text-sec);">При свайпе влево снимает -1 очко (может уйти в минус)</div>
            </div>
            <button class="toggle-switch ${s.offlinePenaltyOnSkip ? "on" : ""}" id="al-pen-toggle"><span class="toggle-knob"></span></button>
          </div>
        </div>

        <button class="btn-gold" id="al-off-start">▶ Начать игру</button>
      </div>
    `;
    document.getElementById("al-off-back").onclick = () => deps?.goRoute("games");
    appEl.querySelectorAll("[data-al-pidx]").forEach((inp) => {
      inp.oninput = () => { s.offlinePlayers[Number(inp.dataset.alPidx)].name = inp.value; };
    });
    appEl.querySelectorAll("[data-al-pdel]").forEach((btn) => {
      btn.onclick = () => { s.offlinePlayers.splice(Number(btn.dataset.alPdel), 1); renderAliasOffline(appEl); };
    });
    const padd = document.getElementById("al-padd");
    if (padd) {
      padd.onclick = () => {
        if (s.offlinePlayers.length >= 12) return;
        s.offlinePlayers.push({ name: `Игрок ${s.offlinePlayers.length + 1}`, score: 0 });
        renderAliasOffline(appEl);
      };
    }
    appEl.querySelectorAll("[data-al-diff]").forEach((btn) => {
      btn.onclick = () => { s.offlineDifficulty = btn.dataset.alDiff; renderAliasOffline(appEl); };
    });
    appEl.querySelectorAll("[data-al-time]").forEach((btn) => {
      btn.onclick = () => { s.offlineTimerSec = Number(btn.dataset.alTime); renderAliasOffline(appEl); };
    });
    const cTime = document.getElementById("al-custom-time");
    if (cTime) {
      cTime.oninput = () => { s.offlineTimerSec = Math.max(15, Math.min(300, Number(cTime.value) || 60)); };
      cTime.onchange = () => { s.offlineTimerSec = Math.max(15, Math.min(300, Number(cTime.value) || 60)); renderAliasOffline(appEl); };
    }
    document.getElementById("al-pen-toggle").onclick = () => {
      s.offlinePenaltyOnSkip = !s.offlinePenaltyOnSkip;
      renderAliasOffline(appEl);
    };
    document.getElementById("al-off-start").onclick = () => {
      s.offlinePlayers.forEach((p, idx) => { p.score = 0; p.name = (p.name || "").trim() || `Игрок ${idx + 1}`; });
      s.offlineTurnIdx = 0;
      s.offlineUsedWords = [];
      s.offlinePhase = "ready";
      deps?.playSfx?.("start");
      renderAliasOffline(appEl);
    };
    return;
  }

  if (s.offlinePhase === "ready") {
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="al-off-back">←</button>
          <div>
            <div class="topbar-sub">Элиас • Ход игрока</div>
            <div class="topbar-title">${esc(curPlayer.name)}</div>
          </div>
        </div>
        <div class="glass-card gold" style="text-align:center;padding:28px 18px;">
          <div style="font-size:44px;margin-bottom:8px;">💬</div>
          <div style="font-size:22px;font-weight:900;color:var(--gold);">${esc(curPlayer.name)}</div>
          <div style="font-size:13.5px;color:var(--text-sec);margin:8px 0 18px;">
            Объясняй слова <b>только словами</b> за ${s.offlineTimerSec} сек.<br/>
            Свайп <b>вправо = +1</b> • Свайп <b>влево = ${s.offlinePenaltyOnSkip ? "-1" : "0"}</b>
          </div>
          <button class="btn-gold" id="al-go-act">🚀 Поехали!</button>
        </div>
        <div class="glass-card">
          <div style="font-weight:800;margin-bottom:8px;">🏆 Счёт</div>
          ${s.offlinePlayers.map((p) => `<div class="row-between" style="padding:4px 0;"><span>${esc(p.name)}</span><strong style="color:var(--gold);">${p.score}</strong></div>`).join("")}
        </div>
      </div>
    `;
    document.getElementById("al-off-back").onclick = () => {
      deps?.showExitConfirmModal
        ? deps.showExitConfirmModal(() => { s.offlinePhase = "setup"; renderAliasOffline(appEl); })
        : (s.offlinePhase = "setup", renderAliasOffline(appEl));
    };
    document.getElementById("al-go-act").onclick = async () => {
      try {
        const db = await loadAliasDb();
        s.offlineWord = drawAliasWord(db, s.offlineDifficulty, s.offlineUsedWords);
        s.offlineUsedWords.push(s.offlineWord);
        s.offlineRoundLog = [];
        s.offlineTimerStartedAt = Date.now();
        s.offlinePhase = "acting";
        renderAliasOffline(appEl);
      } catch {
        showTopToast("Не удалось загрузить базу слов", "crimson");
      }
    };
    return;
  }

  if (s.offlinePhase === "acting") {
    const leftSec = Math.max(0, Math.ceil(s.offlineTimerSec - (Date.now() - s.offlineTimerStartedAt) / 1000));
    appEl.innerHTML = `
      <div class="screen" style="display:flex;flex-direction:column;min-height:100dvh;">
        <div class="topbar">
          <button class="back-btn" id="al-act-stop">✕</button>
          <div style="flex:1;">
            <div class="topbar-sub">${esc(curPlayer.name)} • Счёт: ${curPlayer.score}</div>
            <div class="topbar-title" id="al-timer-txt" style="color:${leftSec <= 10 ? "#ef4444" : "var(--gold)"};">⏱ ${leftSec} сек</div>
          </div>
          <div class="pill">${s.offlineRoundLog.filter((x) => x.delta > 0).length} ✓</div>
        </div>

        <div class="croc-swipe-stage alias-3d-stage" id="al-stage" style="flex:1;min-height:380px;">
          <div class="croc-swipe-hint-left ${s.offlinePenaltyOnSkip ? "" : "neutral"}" style="font-size:15px;">← ⏭<br/><b>${s.offlinePenaltyOnSkip ? "-1" : "0"}</b></div>
          <div class="croc-word-circle alias-3d-orb" id="al-circle">
            <span class="croc-word-text alias-3d-orb-text">${esc(s.offlineWord)}</span>
          </div>
          <div class="croc-swipe-hint-right" style="font-size:15px;">✅ →<br/><b>+1</b></div>
        </div>

        <div class="grid-2" style="padding-bottom:18px;">
          <button class="btn-outline crimson" id="al-btn-skip">${s.offlinePenaltyOnSkip ? "✕ Пропуск (-1)" : "⏭ Пропуск (0)"}</button>
          <button class="btn-save-green" id="al-btn-ok">✓ Отгадали (+1)</button>
        </div>
      </div>
    `;

    const finishRound = () => {
      stopTimers();
      if (!document.getElementById("al-timer-txt")) return;
      s.offlinePhase = "round_end";
      renderAliasOffline(appEl);
    };

    let busyNext = false;
    const nextWord = async (delta) => {
      if (busyNext) return;
      busyNext = true;
      try {
        curPlayer.score += delta;
        s.offlineRoundLog.push({ word: s.offlineWord, delta });
        const db = await loadAliasDb();
        s.offlineWord = drawAliasWord(db, s.offlineDifficulty, s.offlineUsedWords);
        s.offlineUsedWords.push(s.offlineWord);
        renderAliasOffline(appEl);
      } finally {
        busyNext = false;
      }
    };

    document.getElementById("al-act-stop").onclick = () => {
      deps?.showExitConfirmModal ? deps.showExitConfirmModal(finishRound) : finishRound();
    };
    document.getElementById("al-btn-skip").onclick = () => {
      spawnFloatScore(document.getElementById("al-stage"), s.offlinePenaltyOnSkip ? "minus" : "zero");
      nextWord(s.offlinePenaltyOnSkip ? -1 : 0);
    };
    document.getElementById("al-btn-ok").onclick = () => {
      spawnFloatScore(document.getElementById("al-stage"), "plus");
      nextWord(1);
    };
    bindSwipeCircle(document.getElementById("al-circle"), document.getElementById("al-stage"), {
      penaltyOnSkip: s.offlinePenaltyOnSkip,
      onRight: () => nextWord(1),
      onLeft: () => nextWord(s.offlinePenaltyOnSkip ? -1 : 0),
    });

    aliasState.tickTimer = setInterval(() => {
      const tEl = document.getElementById("al-timer-txt");
      if (!tEl) { stopTimers(); return; }
      const rem = Math.max(0, Math.ceil(s.offlineTimerSec - (Date.now() - s.offlineTimerStartedAt) / 1000));
      tEl.textContent = `⏱ ${rem} сек`;
      tEl.style.color = rem <= 10 ? "#ef4444" : "var(--gold)";
      if (rem <= 0) finishRound();
    }, 250);
    return;
  }

  if (s.offlinePhase === "finished") {
    const sorted = [...s.offlinePlayers].sort((a, b) => b.score - a.score);
    const topScore = sorted[0]?.score ?? 0;
    const winners = sorted.filter((p) => p.score === topScore).map((p) => p.name).join(", ");
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="al-fin-back">←</button>
          <div>
            <div class="topbar-sub">Элиас • Игра завершена</div>
            <div class="topbar-title">🏆 Итоги</div>
          </div>
        </div>
        <div class="glass-card gold" style="text-align:center;padding:24px 16px;">
          <div style="font-size:48px;margin-bottom:6px;">🏆</div>
          <div style="font-size:22px;font-weight:900;color:var(--gold);">${esc(winners)}</div>
          <div style="font-size:13.5px;color:var(--text-sec);margin-top:4px;">Победитель с результатом ${topScore} очк.!</div>
        </div>
        <div class="glass-card">
          ${sorted.map((p, i) => `<div class="row-between" style="padding:6px 0;border-bottom:1px solid var(--subtle-border);"><span>${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`} ${esc(p.name)}</span><strong style="color:var(--gold);">${p.score}</strong></div>`).join("")}
        </div>
        <button class="btn-gold" id="al-fin-again">🔄 Сыграть ещё раз</button>
        <button class="btn-outline" id="al-fin-menu" style="margin-top:8px;">📱 К списку оффлайн-игр</button>
      </div>
    `;
    document.getElementById("al-fin-back").onclick = () => { s.offlinePhase = "setup"; renderAliasOffline(appEl); };
    document.getElementById("al-fin-again").onclick = () => { s.offlinePhase = "setup"; renderAliasOffline(appEl); };
    document.getElementById("al-fin-menu").onclick = () => deps?.goRoute("games");
    return;
  }

  // round_end
  const deltaSum = s.offlineRoundLog.reduce((a, b) => a + b.delta, 0);
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="al-end-back">←</button>
        <div>
          <div class="topbar-sub">Элиас • Итог раунда</div>
          <div class="topbar-title">${esc(curPlayer.name)}: ${deltaSum >= 0 ? `+${deltaSum}` : deltaSum}</div>
        </div>
      </div>
      <div class="glass-card gold">
        <div style="font-weight:800;margin-bottom:8px;">📋 Слова раунда (${s.offlineRoundLog.length})</div>
        ${s.offlineRoundLog.length === 0 ? `<div style="color:var(--text-muted);font-size:13px;">Ни одного слова не сыграно</div>` : s.offlineRoundLog.map((x) => `
          <div class="row-between" style="padding:5px 0;border-bottom:1px solid var(--subtle-border);">
            <span>${esc(x.word)}</span>
            <strong style="color:${x.delta > 0 ? "#16a34a" : x.delta < 0 ? "#ef4444" : "var(--text-muted)"};">${x.delta > 0 ? "+1" : x.delta}</strong>
          </div>
        `).join("")}
      </div>
      <div class="glass-card">
        <div style="font-weight:800;margin-bottom:8px;">🏆 Общий счёт</div>
        ${[...s.offlinePlayers].sort((a, b) => b.score - a.score).map((p, i) => `
          <div class="row-between" style="padding:5px 0;"><span>${i + 1}. ${esc(p.name)}</span><strong style="color:var(--gold);">${p.score}</strong></div>
        `).join("")}
      </div>
      <button class="btn-gold" id="al-next-turn">→ Следующий игрок</button>
      <button class="btn-outline" id="al-finish-game" style="margin-top:8px;">🏁 Завершить игру и подвести итоги</button>
    </div>
  `;
  document.getElementById("al-end-back").onclick = () => {
    deps?.showExitConfirmModal
      ? deps.showExitConfirmModal(() => { s.offlinePhase = "setup"; renderAliasOffline(appEl); })
      : (s.offlinePhase = "setup", renderAliasOffline(appEl));
  };
  document.getElementById("al-next-turn").onclick = () => {
    s.offlineTurnIdx = (s.offlineTurnIdx + 1) % s.offlinePlayers.length;
    s.offlinePhase = "ready";
    renderAliasOffline(appEl);
  };
  document.getElementById("al-finish-game").onclick = () => {
    s.offlinePhase = "finished";
    deps?.playSfx?.("win");
    deps?.triggerVictoryConfetti?.();
    renderAliasOffline(appEl);
  };
}

export function renderAliasRoom(appEl) {
  if (aliasState.tickTimer) { clearInterval(aliasState.tickTimer); aliasState.tickTimer = null; }
  const r = aliasState.room;
  if (!r) { deps?.goRoute("alias_hub"); return; }
  const players = Object.values(r.players || {});
  const me = r.players?.[aliasState.myId];
  const isHost = Boolean(me && me.id === r.hostId);
  const actorId = (r.turnOrder || [])[(r.turnIdx || 0) % Math.max(1, (r.turnOrder || []).length)];
  const actor = r.players?.[actorId] || players[0];
  const isMyTurn = actor && me && actor.id === me.id;
  const doLeave = () => {
    const leaveNow = async () => { await leaveAliasRoom(true); deps?.goRoute("alias_hub"); };
    deps?.showExitConfirmModal ? deps.showExitConfirmModal(leaveNow) : leaveNow();
  };

  if (r.phase === "LOBBY") {
    const minOk = players.length >= 2;
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="al-rm-leave">←</button>
          <div>
            <div class="topbar-sub">Элиас • Лобби</div>
            <div class="topbar-title" style="display:flex;align-items:center;gap:8px;">
              <span>Код: ${esc(r.code)}</span>
              <button class="chip" id="al-rm-copy" style="padding:3px 9px;font-size:13px;">📋</button>
            </div>
          </div>
        </div>

        <button class="btn-outline" id="al-rm-qr" style="margin-bottom:10px;height:42px;">📱 Показать QR-код для входа</button>

        <div class="glass-card gold">
          <div class="row-between" style="margin-bottom:8px;">
            <span style="font-weight:800;">👥 Игроки (${players.length})</span>
            <span class="pill ${minOk ? "emerald" : ""}" style="font-size:11.5px;">${players.length}/2 ${minOk ? "✓" : "мин."}</span>
          </div>
          ${players.map((p) => `
            <div class="row-between lobby-player-row" data-al-pid="${esc(p.id)}" style="padding:6px 0;cursor:pointer;">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
                <img src="${avatarImgSrc(p)}" class="profile-avatar-xs ${frameClassFor(p)}" alt="" />
                <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.name)}</strong>
                ${p.id === r.hostId ? "👑" : ""}
                ${isFriendUserId(p.userId) ? `<span class="pill emerald" style="font-size:10px;padding:2px 6px;">🤝 Друг</span>` : ""}
              </div>
              ${isHost && p.id !== r.hostId ? `<button class="chip" data-al-kick="${esc(p.id)}" style="color:var(--crimson);border-color:rgba(229,57,53,0.45);padding:3px 8px;">✕</button>` : ""}
            </div>
          `).join("")}
        </div>

        ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

        <div class="glass-card gold">
          <div style="font-weight:800;margin-bottom:8px;">🎯 Сложность слов</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${[["all", "Все"], ["easy", "🟢 Лёгкие"], ["medium", "🟡 Средние"], ["hard", "🔴 Сложные"]].map(([id, lb]) => `<button class="chip ${(r.difficulty || "all") === id ? "active" : ""}" data-alr-diff="${id}" ${isHost ? "" : "disabled"}>${lb}</button>`).join("")}
          </div>
          <div style="font-weight:800;margin-bottom:8px;padding-top:10px;border-top:1px solid var(--subtle-border);">⏱ Время раунда: ${r.timerSec || 60} сек</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${[30, 45, 60, 90, 120].map((t) => `<button class="chip ${(r.timerSec || 60) === t ? "active" : ""}" data-alr-time="${t}" ${isHost ? "" : "disabled"}>${t}с</button>`).join("")}
          </div>
          <div class="row-between" style="padding-top:10px;border-top:1px solid var(--subtle-border);">
            <div>
              <div style="font-weight:700;font-size:14px;">➖ Минус балл за пропуск</div>
              <div style="font-size:12px;color:var(--text-sec);">При свайпе влево снимает -1 очко</div>
            </div>
            <button class="toggle-switch ${r.penaltyOnSkip ? "on" : ""}" id="alr-pen" ${isHost ? "" : "disabled"}><span class="toggle-knob"></span></button>
          </div>
        </div>

        ${isHost ? `<button class="btn-gold" id="alr-start" ${minOk ? "" : "disabled"}>${minOk ? "▶ Начать игру" : `Нужно минимум 2 игрока (${players.length}/2)`}</button>` : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">Ждём, пока хост начнёт игру…</div>`}
      </div>
    `;
    document.getElementById("al-rm-leave").onclick = doLeave;
    document.getElementById("al-rm-copy").onclick = async () => {
      const ok = await copyTextSafe(r.code);
      showTopToast(ok ? `Код ${r.code} скопирован!` : "Не удалось скопировать", ok ? "emerald" : "crimson");
    };
    document.getElementById("al-rm-qr").onclick = () => deps?.openQrRoomModal?.(r.code, "alias");
    bindLobbyFriendsInvite(appEl, { code: r.code, mode: "alias" });
    appEl.querySelectorAll("[data-al-pid]").forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest("[data-al-kick]")) return;
        const p = r.players?.[row.dataset.alPid];
        if (p) openLobbyPlayerActionsModal(p);
      };
    });
    if (isHost) {
      appEl.querySelectorAll("[data-al-kick]").forEach((btn) => {
        btn.onclick = async () => {
          const kid = btn.dataset.alKick;
          const nextPlayers = { ...(r.players || {}) };
          delete nextPlayers[kid];
          const nextOrder = (r.turnOrder || []).filter((x) => x !== kid);
          await fbReq("DELETE", `/rooms/alias_${r.code}/players/${kid}.json`).catch(() => {});
          patchAlias({ players: nextPlayers, turnOrder: nextOrder });
        };
      });
      appEl.querySelectorAll("[data-alr-diff]").forEach((btn) => { btn.onclick = () => patchAlias({ difficulty: btn.dataset.alrDiff }); });
      appEl.querySelectorAll("[data-alr-time]").forEach((btn) => { btn.onclick = () => patchAlias({ timerSec: Number(btn.dataset.alrTime) }); });
      document.getElementById("alr-pen").onclick = () => patchAlias({ penaltyOnSkip: !r.penaltyOnSkip });
      document.getElementById("alr-start").onclick = () => {
        if (!minOk) return;
        if (r.isPublic) unregisterPublicRoom("alias", r.code);
        deps?.playSfx?.("start");
        patchAlias({ phase: "READY", turnIdx: 0, usedWords: [], roundLog: [] });
      };
    }
    return;
  }

  if (r.phase === "READY") {
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="al-rm-leave">←</button>
          <div>
            <div class="topbar-sub">Элиас • ${esc(r.code)}</div>
            <div class="topbar-title">Ход: ${esc(actor?.name || "?")}</div>
          </div>
        </div>
        <div class="glass-card gold" style="text-align:center;padding:28px 18px;">
          <div style="font-size:44px;margin-bottom:8px;">💬</div>
          <div style="font-size:21px;font-weight:900;color:var(--gold);">${isMyTurn ? "Твой ход объяснять!" : `Объясняет ${esc(actor?.name || "?")}`}</div>
          <div style="font-size:13px;color:var(--text-sec);margin:8px 0 18px;">${r.timerSec || 60} сек • Свайп вправо (+1) / влево (${r.penaltyOnSkip ? "-1" : "0"})</div>
          ${isMyTurn ? `<button class="btn-gold" id="alr-go">🚀 Начать таймер</button>` : `<div style="color:var(--text-muted);font-size:13px;">Ждём начала…</div>`}
        </div>
        <div class="glass-card">
          ${players.map((p) => `<div class="row-between" style="padding:4px 0;"><span>${esc(p.name)}</span><strong style="color:var(--gold);">${p.score || 0}</strong></div>`).join("")}
        </div>
      </div>
    `;
    document.getElementById("al-rm-leave").onclick = doLeave;
    const goBtn = document.getElementById("alr-go");
    if (goBtn) {
      goBtn.onclick = async () => {
        const db = await loadAliasDb();
        const word = drawAliasWord(db, r.difficulty || "all", r.usedWords || []);
        patchAlias({ phase: "ACTING", currentWord: word, usedWords: [...(r.usedWords || []), word], roundLog: [], timerStartedAt: Date.now() });
      };
    }
    return;
  }

  if (r.phase === "ACTING") {
    const leftSec = Math.max(0, Math.ceil((r.timerSec || 60) - (Date.now() - (r.timerStartedAt || Date.now())) / 1000));
    appEl.innerHTML = `
      <div class="screen" style="display:flex;flex-direction:column;min-height:100dvh;">
        <div class="topbar">
          <button class="back-btn" id="al-rm-leave">←</button>
          <div style="flex:1;">
            <div class="topbar-sub">Объясняет: ${esc(actor?.name || "?")}</div>
            <div class="topbar-title" id="alr-timer" style="color:${leftSec <= 10 ? "#ef4444" : "var(--gold)"};">⏱ ${leftSec} сек</div>
          </div>
          <div class="pill">${(r.roundLog || []).filter((x) => x.delta > 0).length} ✓</div>
        </div>
        ${
          isMyTurn
            ? `
          <div class="croc-swipe-stage alias-3d-stage" id="alr-stage" style="flex:1;min-height:380px;">
            <div class="croc-swipe-hint-left ${r.penaltyOnSkip ? "" : "neutral"}" style="font-size:15px;">← ⏭<br/><b>${r.penaltyOnSkip ? "-1" : "0"}</b></div>
            <div class="croc-word-circle alias-3d-orb" id="alr-circle">
              <span class="croc-word-text alias-3d-orb-text">${esc(r.currentWord)}</span>
            </div>
            <div class="croc-swipe-hint-right" style="font-size:15px;">✅ →<br/><b>+1</b></div>
          </div>
          <div class="grid-2" style="padding-bottom:18px;">
            <button class="btn-outline crimson" id="alr-skip">${r.penaltyOnSkip ? "✕ Пропуск (-1)" : "⏭ Пропуск (0)"}</button>
            <button class="btn-save-green" id="alr-ok">✓ Отгадали (+1)</button>
          </div>
        `
            : `
          <div class="glass-card gold" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
            <div style="font-size:52px;margin-bottom:10px;">🎧</div>
            <div style="font-size:22px;font-weight:900;color:var(--gold);">${esc(actor?.name || "?")} объясняет!</div>
            <div style="font-size:14px;color:var(--text-sec);margin-top:6px;">Угадывайте слово вслух</div>
          </div>
        `
        }
      </div>
    `;
    document.getElementById("al-rm-leave").onclick = doLeave;
    const nextOnlineWord = async (delta) => {
      const db = await loadAliasDb();
      const nw = drawAliasWord(db, r.difficulty || "all", r.usedWords || []);
      const plCopy = { ...r.players };
      if (actor?.id && plCopy[actor.id]) plCopy[actor.id] = { ...plCopy[actor.id], score: (plCopy[actor.id].score || 0) + delta };
      await patchAlias({
        players: plCopy,
        currentWord: nw,
        usedWords: [...(r.usedWords || []), nw],
        roundLog: [...(r.roundLog || []), { word: r.currentWord, delta }],
      });
    };
    if (isMyTurn) {
      document.getElementById("alr-skip").onclick = () => { spawnFloatScore(document.getElementById("alr-stage"), r.penaltyOnSkip ? "minus" : "zero"); nextOnlineWord(r.penaltyOnSkip ? -1 : 0); };
      document.getElementById("alr-ok").onclick = () => { spawnFloatScore(document.getElementById("alr-stage"), "plus"); nextOnlineWord(1); };
      bindSwipeCircle(document.getElementById("alr-circle"), document.getElementById("alr-stage"), {
        penaltyOnSkip: r.penaltyOnSkip,
        onRight: () => nextOnlineWord(1),
        onLeft: () => nextOnlineWord(r.penaltyOnSkip ? -1 : 0),
      });
    }
    aliasState.tickTimer = setInterval(() => {
      const tEl = document.getElementById("alr-timer");
      if (!tEl) { clearInterval(aliasState.tickTimer); aliasState.tickTimer = null; return; }
      const rem = Math.max(0, Math.ceil((r.timerSec || 60) - (Date.now() - (r.timerStartedAt || Date.now())) / 1000));
      tEl.textContent = `⏱ ${rem} сек`;
      tEl.style.color = rem <= 10 ? "#ef4444" : "var(--gold)";
      if (rem <= 0 && (isMyTurn || isHost)) {
        clearInterval(aliasState.tickTimer);
        aliasState.tickTimer = null;
        patchAlias({ phase: "ROUND_END" });
      }
    }, 300);
    return;
  }

  if (r.phase === "FINISHED") {
    const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
    const top = sorted[0]?.score ?? 0;
    const winners = sorted.filter((p) => (p.score || 0) === top).map((p) => p.name).join(", ");
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="al-rm-leave">←</button>
          <div>
            <div class="topbar-sub">Элиас • ${esc(r.code)}</div>
            <div class="topbar-title">🏆 Партия завершена</div>
          </div>
        </div>
        <div class="glass-card gold" style="text-align:center;padding:24px 16px;">
          <div style="font-size:48px;">🏆</div>
          <div style="font-size:22px;font-weight:900;color:var(--gold);margin-top:6px;">${esc(winners)}</div>
          <div style="font-size:13.5px;color:var(--text-sec);margin-top:4px;">Результат: ${top} очк.</div>
        </div>
        <div class="glass-card">
          ${sorted.map((p, i) => `<div class="row-between" style="padding:5px 0;border-bottom:1px solid var(--subtle-border);"><span>${i + 1}. ${esc(p.name)}</span><strong style="color:var(--gold);">${p.score || 0}</strong></div>`).join("")}
        </div>
        ${isHost ? `<button class="btn-gold" id="alr-restart">🔄 Новая игра в этом лобби</button>` : ""}
      </div>
    `;
    document.getElementById("al-rm-leave").onclick = doLeave;
    const rs = document.getElementById("alr-restart");
    if (rs) {
      rs.onclick = () => {
        const resetP = {};
        Object.entries(r.players || {}).forEach(([id, p]) => { resetP[id] = { ...p, score: 0 }; });
        patchAlias({ phase: "LOBBY", players: resetP, turnIdx: 0, usedWords: [], roundLog: [] });
      };
    }
    return;
  }

  // ROUND_END
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="al-rm-leave">←</button>
        <div>
          <div class="topbar-sub">Элиас • ${esc(r.code)}</div>
          <div class="topbar-title">Итог хода: ${esc(actor?.name || "?")}</div>
        </div>
      </div>
      <div class="glass-card gold">
        ${(r.roundLog || []).map((x) => `<div class="row-between" style="padding:4px 0;"><span>${esc(x.word)}</span><strong style="color:${x.delta > 0 ? "#16a34a" : x.delta < 0 ? "#ef4444" : "var(--text-muted)"};">${x.delta > 0 ? "+1" : x.delta}</strong></div>`).join("") || `<div style="color:var(--text-muted);">Нет слов</div>`}
      </div>
      <div class="glass-card">
        ${[...players].sort((a, b) => (b.score || 0) - (a.score || 0)).map((p, i) => `<div class="row-between" style="padding:4px 0;"><span>${i + 1}. ${esc(p.name)}</span><strong style="color:var(--gold);">${p.score || 0}</strong></div>`).join("")}
      </div>
      ${isHost || isMyTurn ? `<button class="btn-gold" id="alr-next">→ Следующий игрок</button>` : ""}
      ${isHost ? `<button class="btn-outline" id="alr-fin" style="margin-top:8px;">🏁 Завершить партию</button>` : ""}
    </div>
  `;
  document.getElementById("al-rm-leave").onclick = doLeave;
  const nextBtn = document.getElementById("alr-next");
  if (nextBtn) nextBtn.onclick = () => patchAlias({ phase: "READY", turnIdx: ((r.turnIdx || 0) + 1) % Math.max(1, (r.turnOrder || []).length) });
  const finBtn = document.getElementById("alr-fin");
  if (finBtn) finBtn.onclick = () => { deps?.playSfx?.("win"); deps?.triggerVictoryConfetti?.(); patchAlias({ phase: "FINISHED" }); };
}
