// Игра «Элиас (Alias)» - Объясняй словами!
// Свайп-круг (+1 вправо / пропуск влево: -1 или 0), неограниченно слов за раунд, тумблер штрафа за пропуск.
// Поддерживает игру на одном устройстве + Онлайн по коду (Firebase /rooms/alias_<CODE>.json).
import { tr } from "./i18n.js?v=88";
import { openRoomPrivacyChoiceModal, openPublicRoomsModal, registerPublicRoom, unregisterPublicRoom, saveActiveRoomSession, markActiveRoomManualLeave, clearActiveRoomSession } from "./public_rooms.js?v=96";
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
} from "./profile.js?v=138";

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

export function leaveAliasRoom(manual = true) {
  stopTimers();
  if (manual && aliasState.room?.code) markActiveRoomManualLeave("alias", aliasState.room.code);
  aliasState.room = null;
  aliasState.myId = "";
}

export async function createAliasRoom({ isPublic = false } = {}) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  aliasState.loading = true;
  aliasState.error = "";
  deps?.rerender();
  try {
    const db = await loadAliasDb();
    const code = genCode();
    const pid = genId();
    const room = {
      code,
      hostId: pid,
      phase: "LOBBY", // LOBBY | READY | ACTING | ROUND_END | FINISHED
      difficulty: "all",
      timerSec: 60,
      penaltyOnSkip: false,
      turnOrder: [pid],
      turnIdx: 0,
      currentWord: "",
      usedWords: [],
      roundLog: [],
      timerStartedAt: 0,
      players: {
        [pid]: {
          id: pid,
          userId: String(user.id),
          name: user.nick || "Игрок",
          avatarType: user.avatarType || "default",
          avatarValue: user.avatarValue || "m01.svg",
          selectedFrame: user.selectedFrame || "default",
          score: 0,
          isHost: true,
        },
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await fbReq("PUT", `/rooms/alias_${code}.json`, room);
    if (isPublic) registerPublicRoom({ mode: "alias", code, name: `Элиас • ${user.nick}`, players: 1 });
    aliasState.room = room;
    aliasState.myId = pid;
    saveActiveRoomSession({ mode: "alias", code, myId: pid });
    startPolling();
    deps?.goRoute("alias_room");
  } catch (e) {
    aliasState.error = e.message || "Ошибка создания комнаты";
    deps?.rerender();
  } finally {
    aliasState.loading = false;
  }
}

export async function joinAliasByCode(rawCode) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw new Error(tr("Введите код комнаты", "Enter room code"));
  const room = await fbReq("GET", `/rooms/alias_${code}.json`);
  if (!room || !room.code) throw new Error(tr("Комната не найдена", "Room not found"));
  const existing = Object.values(room.players || {}).find((p) => String(p.userId) === String(user.id));
  const pid = existing ? existing.id : genId();
  if (!existing) {
    room.players = room.players || {};
    room.players[pid] = {
      id: pid,
      userId: String(user.id),
      name: user.nick || "Игрок",
      avatarType: user.avatarType || "default",
      avatarValue: user.avatarValue || "m01.svg",
      selectedFrame: user.selectedFrame || "default",
      score: 0,
      isHost: false,
    };
    room.turnOrder = [...(room.turnOrder || []), pid];
    await fbReq("PATCH", `/rooms/alias_${code}.json`, { players: room.players, turnOrder: room.turnOrder, updatedAt: Date.now() });
  }
  aliasState.room = room;
  aliasState.myId = pid;
  saveActiveRoomSession({ mode: "alias", code, myId: pid });
  startPolling();
  deps?.goRoute("alias_room");
}

export async function resumeAliasRoom(code, myId) {
  const room = await fbReq("GET", `/rooms/alias_${code}.json`);
  if (!room || !room.code) { clearActiveRoomSession(); return false; }
  aliasState.room = room;
  aliasState.myId = myId;
  startPolling();
  deps?.goRoute("alias_room");
  return true;
}

function startPolling() {
  stopTimers();
  aliasState.pollTimer = setInterval(async () => {
    if (!aliasState.room?.code || document.hidden) return;
    try {
      const fresh = await fbReq("GET", `/rooms/alias_${aliasState.room.code}.json`);
      if (fresh && fresh.code && (fresh.updatedAt || 0) >= (aliasState.room.updatedAt || 0)) {
        aliasState.room = fresh;
        deps?.rerender();
      }
    } catch {}
  }, 2200);
}

async function patchAlias(patch) {
  if (!aliasState.room?.code) return;
  const next = { ...aliasState.room, ...patch, updatedAt: Date.now() };
  aliasState.room = next;
  deps?.rerender();
  try { await fbReq("PATCH", `/rooms/alias_${next.code}.json`, { ...patch, updatedAt: next.updatedAt }); } catch {}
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
            <button class="btn-gold" id="al-join-btn" style="width:auto;padding:0 18px;">${tr("Войти", "Join")}</button>
          </div>
        </div>
      `
          : `<button class="btn-outline" id="al-login-btn">👤 ${tr("Войти в профиль для онлайна", "Sign in for online")}</button>`
      }
    </div>
  `;

  document.getElementById("al-hub-back").onclick = () => deps?.goRoute("games");
  document.getElementById("al-offline-btn").onclick = async () => {
    await loadAliasDb();
    aliasState.offlinePhase = "setup";
    deps?.goRoute("alias_offline");
  };
  const createBtn = document.getElementById("al-create-btn");
  if (createBtn) {
    createBtn.onclick = () => {
      openRoomPrivacyChoiceModal({
        title: "Элиас (Alias)",
        onPick: (isPublic) => createAliasRoom({ isPublic }),
      });
    };
  }
  const pubBtn = document.getElementById("al-public-btn");
  if (pubBtn) pubBtn.onclick = () => openPublicRoomsModal("alias", (c) => joinAliasByCode(c));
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
          <button class="btn-outline" id="al-padd" style="margin-top:10px;">+ Добавить игрока</button>
        </div>

        <div class="glass-card gold">
          <div style="font-weight:800;margin-bottom:8px;">⏱ Время раунда: ${s.offlineTimerSec} сек</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${[30, 45, 60, 90, 120].map((t) => `<button class="chip ${s.offlineTimerSec === t ? "active" : ""}" data-al-time="${t}">${t}с</button>`).join("")}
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
    document.getElementById("al-off-back").onclick = () => deps?.goRoute("alias_hub");
    appEl.querySelectorAll("[data-al-pidx]").forEach((inp) => {
      inp.oninput = () => { s.offlinePlayers[Number(inp.dataset.alPidx)].name = inp.value; };
    });
    appEl.querySelectorAll("[data-al-pdel]").forEach((btn) => {
      btn.onclick = () => { s.offlinePlayers.splice(Number(btn.dataset.alPdel), 1); renderAliasOffline(appEl); };
    });
    document.getElementById("al-padd").onclick = () => {
      s.offlinePlayers.push({ name: `Игрок ${s.offlinePlayers.length + 1}`, score: 0 });
      renderAliasOffline(appEl);
    };
    appEl.querySelectorAll("[data-al-time]").forEach((btn) => {
      btn.onclick = () => { s.offlineTimerSec = Number(btn.dataset.alTime); renderAliasOffline(appEl); };
    });
    document.getElementById("al-pen-toggle").onclick = () => {
      s.offlinePenaltyOnSkip = !s.offlinePenaltyOnSkip;
      renderAliasOffline(appEl);
    };
    document.getElementById("al-off-start").onclick = () => {
      s.offlinePlayers.forEach((p) => { p.score = 0; p.name = (p.name || "Игрок").trim(); });
      s.offlineTurnIdx = 0;
      s.offlineUsedWords = [];
      s.offlinePhase = "ready";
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
    document.getElementById("al-off-back").onclick = () => { s.offlinePhase = "setup"; renderAliasOffline(appEl); };
    document.getElementById("al-go-act").onclick = async () => {
      const db = await loadAliasDb();
      s.offlineWord = drawAliasWord(db, s.offlineDifficulty, s.offlineUsedWords);
      s.offlineUsedWords.push(s.offlineWord);
      s.offlineRoundLog = [];
      s.offlineTimerStartedAt = Date.now();
      s.offlinePhase = "acting";
      renderAliasOffline(appEl);
    };
    return;
  }

  if (s.offlinePhase === "acting") {
    const leftSec = Math.max(0, Math.ceil(s.offlineTimerSec - (Date.now() - s.offlineTimerStartedAt) / 1000));
    appEl.innerHTML = `
      <div class="screen" style="display:flex;flex-direction:column;min-height:100vh;">
        <div class="topbar">
          <button class="back-btn" id="al-act-stop">✕</button>
          <div style="flex:1;">
            <div class="topbar-sub">${esc(curPlayer.name)} • Счёт: ${curPlayer.score}</div>
            <div class="topbar-title" id="al-timer-txt" style="color:${leftSec <= 10 ? "#ef4444" : "var(--gold)"};">⏱ ${leftSec} сек</div>
          </div>
          <div class="pill">${s.offlineRoundLog.filter((x) => x.delta > 0).length} ✓</div>
        </div>

        <div class="croc-swipe-stage" id="al-stage" style="flex:1;min-height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;">
          <div style="display:flex;justify-content:space-between;width:100%;max-width:340px;font-size:12px;font-weight:800;margin-bottom:14px;opacity:0.8;">
            <span style="color:${s.offlinePenaltyOnSkip ? "#f87171" : "var(--text-muted)"};">← ${s.offlinePenaltyOnSkip ? "-1 Пропуск" : "0 Пропуск"}</span>
            <span style="color:#4ade80;">Отгадали +1 →</span>
          </div>
          <div class="croc-word-circle" id="al-circle" style="width:270px;height:270px;touch-action:none;cursor:grab;">
            <span class="croc-word-circle-text" style="font-size:24px;padding:0 20px;text-align:center;">${esc(s.offlineWord)}</span>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:16px;">Тяни круг влево или вправо!</div>
        </div>

        <div class="grid-2" style="padding-bottom:18px;">
          <button class="btn-outline crimson" id="al-btn-skip">${s.offlinePenaltyOnSkip ? "✕ Пропуск (-1)" : "⏭ Пропуск (0)"}</button>
          <button class="btn-save-green" id="al-btn-ok">✓ Отгадали (+1)</button>
        </div>
      </div>
    `;

    const finishRound = () => {
      stopTimers();
      s.offlinePhase = "round_end";
      renderAliasOffline(appEl);
    };

    const nextWord = async (delta) => {
      curPlayer.score += delta;
      s.offlineRoundLog.push({ word: s.offlineWord, delta });
      const db = await loadAliasDb();
      s.offlineWord = drawAliasWord(db, s.offlineDifficulty, s.offlineUsedWords);
      s.offlineUsedWords.push(s.offlineWord);
      renderAliasOffline(appEl);
    };

    document.getElementById("al-act-stop").onclick = finishRound;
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
      const rem = Math.max(0, Math.ceil(s.offlineTimerSec - (Date.now() - s.offlineTimerStartedAt) / 1000));
      const tEl = document.getElementById("al-timer-txt");
      if (tEl) { tEl.textContent = `⏱ ${rem} сек`; tEl.style.color = rem <= 10 ? "#ef4444" : "var(--gold)"; }
      if (rem <= 0) finishRound();
    }, 250);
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
            <strong style="color:${x.delta > 0 ? "#4ade80" : x.delta < 0 ? "#f87171" : "var(--text-muted)"};">${x.delta > 0 ? "+1" : x.delta}</strong>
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
    </div>
  `;
  document.getElementById("al-end-back").onclick = () => { s.offlinePhase = "setup"; renderAliasOffline(appEl); };
  document.getElementById("al-next-turn").onclick = () => {
    s.offlineTurnIdx = (s.offlineTurnIdx + 1) % s.offlinePlayers.length;
    s.offlinePhase = "ready";
    renderAliasOffline(appEl);
  };
}

export function renderAliasRoom(appEl) {
  const r = aliasState.room;
  if (!r) { renderAliasHub(appEl); return; }
  const players = Object.values(r.players || {});
  const me = r.players?.[aliasState.myId];
  const isHost = Boolean(me && me.id === r.hostId);
  const actorId = (r.turnOrder || [])[(r.turnIdx || 0) % Math.max(1, (r.turnOrder || []).length)];
  const actor = r.players?.[actorId] || players[0];
  const isMyTurn = actor && me && actor.id === me.id;

  if (r.phase === "LOBBY") {
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="al-rm-leave">←</button>
          <div>
            <div class="topbar-sub">Элиас • Лобби</div>
            <div class="topbar-title">Код: ${esc(r.code)}</div>
          </div>
          <button class="chip" id="al-rm-copy">📋</button>
        </div>

        <div class="glass-card gold">
          <div style="font-weight:800;margin-bottom:8px;">👥 Игроки (${players.length})</div>
          ${players.map((p) => `
            <div class="row-between" style="padding:5px 0;">
              <div style="display:flex;align-items:center;gap:8px;">
                <img src="${avatarImgSrc(p)}" class="profile-avatar-xs" alt="" />
                <strong>${esc(p.name)}</strong> ${p.id === r.hostId ? "👑" : ""}
              </div>
              <span style="color:var(--gold);font-weight:800;">${p.score || 0}</span>
            </div>
          `).join("")}
        </div>

        ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

        <div class="glass-card gold">
          <div style="font-weight:800;margin-bottom:8px;">⏱ Время раунда: ${r.timerSec || 60} сек</div>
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

        ${isHost ? `<button class="btn-gold" id="alr-start">▶ Начать игру</button>` : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">Ждём, пока хост начнёт игру…</div>`}
      </div>
    `;
    document.getElementById("al-rm-leave").onclick = () => { leaveAliasRoom(true); deps?.goRoute("alias_hub"); };
    document.getElementById("al-rm-copy").onclick = async () => { try { await navigator.clipboard.writeText(r.code); } catch {} showTopToast(`Код ${r.code} скопирован!`); };
    bindLobbyFriendsInvite(appEl, { code: r.code, mode: "alias" });
    if (isHost) {
      appEl.querySelectorAll("[data-alr-time]").forEach((btn) => { btn.onclick = () => patchAlias({ timerSec: Number(btn.dataset.alrTime) }); });
      document.getElementById("alr-pen").onclick = () => patchAlias({ penaltyOnSkip: !r.penaltyOnSkip });
      document.getElementById("alr-start").onclick = () => patchAlias({ phase: "READY", turnIdx: 0, usedWords: [], roundLog: [] });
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
    document.getElementById("al-rm-leave").onclick = () => { leaveAliasRoom(true); deps?.goRoute("alias_hub"); };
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
      <div class="screen" style="display:flex;flex-direction:column;min-height:100vh;">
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
          <div class="croc-swipe-stage" id="alr-stage" style="flex:1;min-height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;">
            <div style="display:flex;justify-content:space-between;width:100%;max-width:340px;font-size:12px;font-weight:800;margin-bottom:14px;">
              <span style="color:${r.penaltyOnSkip ? "#f87171" : "var(--text-muted)"};">← ${r.penaltyOnSkip ? "-1" : "0"}</span>
              <span style="color:#4ade80;">+1 →</span>
            </div>
            <div class="croc-word-circle" id="alr-circle" style="width:270px;height:270px;touch-action:none;cursor:grab;">
              <span class="croc-word-circle-text" style="font-size:24px;padding:0 20px;text-align:center;">${esc(r.currentWord)}</span>
            </div>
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
    document.getElementById("al-rm-leave").onclick = () => { leaveAliasRoom(true); deps?.goRoute("alias_hub"); };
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
      document.getElementById("alr-skip").onclick = () => nextOnlineWord(r.penaltyOnSkip ? -1 : 0);
      document.getElementById("alr-ok").onclick = () => nextOnlineWord(1);
      bindSwipeCircle(document.getElementById("alr-circle"), document.getElementById("alr-stage"), {
        penaltyOnSkip: r.penaltyOnSkip,
        onRight: () => nextOnlineWord(1),
        onLeft: () => nextOnlineWord(r.penaltyOnSkip ? -1 : 0),
      });
    }
    aliasState.tickTimer = setInterval(() => {
      const rem = Math.max(0, Math.ceil((r.timerSec || 60) - (Date.now() - (r.timerStartedAt || Date.now())) / 1000));
      const tEl = document.getElementById("alr-timer");
      if (tEl) { tEl.textContent = `⏱ ${rem} сек`; tEl.style.color = rem <= 10 ? "#ef4444" : "var(--gold)"; }
      if (rem <= 0 && (isMyTurn || isHost)) {
        clearInterval(aliasState.tickTimer);
        patchAlias({ phase: "ROUND_END" });
      }
    }, 300);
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
        ${(r.roundLog || []).map((x) => `<div class="row-between" style="padding:4px 0;"><span>${esc(x.word)}</span><strong style="color:${x.delta > 0 ? "#4ade80" : x.delta < 0 ? "#f87171" : "var(--text-muted)"};">${x.delta > 0 ? "+1" : x.delta}</strong></div>`).join("") || `<div style="color:var(--text-muted);">Нет слов</div>`}
      </div>
      <div class="glass-card">
        ${[...players].sort((a, b) => (b.score || 0) - (a.score || 0)).map((p, i) => `<div class="row-between" style="padding:4px 0;"><span>${i + 1}. ${esc(p.name)}</span><strong style="color:var(--gold);">${p.score || 0}</strong></div>`).join("")}
      </div>
      ${isHost || isMyTurn ? `<button class="btn-gold" id="alr-next">→ Следующий игрок</button>` : ""}
    </div>
  `;
  document.getElementById("al-rm-leave").onclick = () => { leaveAliasRoom(true); deps?.goRoute("alias_hub"); };
  const nextBtn = document.getElementById("alr-next");
  if (nextBtn) nextBtn.onclick = () => patchAlias({ phase: "READY", turnIdx: ((r.turnIdx || 0) + 1) % Math.max(1, (r.turnOrder || []).length) });
}
