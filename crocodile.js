// Игра «Крокодил» (жесты) - На одном устройстве + Онлайн (Firebase /rooms/crocodile_<CODE>.json)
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
} from "./profile.js?v=132";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const crocodileState = {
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
  awardedRoundKey: "",
  wordDraft: "",
  // Offline state
  offlinePhase: "setup", // setup | pick | ready | acting | round_end | finished
  offlinePlayers: [
    { name: "Игрок 1", score: 0 },
    { name: "Игрок 2", score: 0 },
    { name: "Игрок 3", score: 0 },
  ],
  offlineDifficulty: "all", // all | easy | medium | hard
  offlineExplainMode: "gestures", // gestures | words
  offlinePenaltyOnSkip: false,
  offlineManual: false,
  offlineTimerSec: 60,
  offlineMultiWord: false,
  offlineBonusEnabled: false,
  offlineBonusSec: 10,
  offlineTurnBonusSec: 0,
  offlineTurnGuessedWords: [],
  offlineTurnIdx: 0,
  offlineWord: "",
  offlineWordHidden: false,
  offlineUsedWords: [],
  offlineTimerStartedAt: 0,
  offlineLastGuessed: false,
  offlineLastGuesser: "",
};

let deps = null;
export function initCrocodileModule(d) {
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
  return "c_" + Math.random().toString(36).slice(2, 10);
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

export async function loadCrocodileDb() {
  if (crocodileState.db) return crocodileState.db;
  const res = await fetch("assets/crocodile_words.json?v=118");
  if (!res.ok) throw new Error("Не удалось загрузить базу слов Крокодила");
  crocodileState.db = await res.json();
  return crocodileState.db;
}

function drawWord(db, difficulty, used = [], explainMode = "gestures") {
  let pool = [];
  const levelsObj = explainMode === "words" && db?.explainLevels ? db.explainLevels : db?.levels;
  if (levelsObj && typeof levelsObj === "object") {
    if (!difficulty || difficulty === "all") {
      pool = Object.values(levelsObj).flat().filter(Boolean);
    } else if (Array.isArray(levelsObj[difficulty])) {
      pool = levelsObj[difficulty];
    } else {
      pool = Object.values(levelsObj).flat().filter(Boolean);
    }
  } else if (Array.isArray(db?.categories)) {
    if (!difficulty || difficulty === "all") {
      pool = db.categories.flatMap((c) => c.words || []);
    } else {
      const found = db.categories.find((c) => c.id === difficulty);
      pool = found ? found.words || [] : db.categories.flatMap((c) => c.words || []);
    }
  }
  const usedSet = new Set(used || []);
  const fresh = pool.filter((w) => !usedSet.has(w));
  const src = fresh.length ? fresh : pool;
  if (!src.length) return "Пингвин";
  return src[Math.floor(Math.random() * src.length)];
}

function spawnCrocFloatScore(stageEl, kind) {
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

function bindCrocSwipeCircle(circleEl, stageEl, { penaltyOnSkip = false, onRight, onLeft }) {
  if (!circleEl) return;
  let dragging = false;
  let startX = 0;
  let curDx = 0;
  let locked = false;
  const threshold = 78;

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
    const rot = Math.max(-18, Math.min(18, curDx * 0.075));
    const fade = Math.max(0.45, 1 - Math.abs(curDx) / 340);
    circleEl.style.transform = `translateX(${curDx}px) rotate(${rot}deg)`;
    circleEl.style.opacity = String(fade);
    circleEl.classList.remove("drag-right", "drag-left-pen", "drag-left-zero");
    if (curDx > 24) circleEl.classList.add("drag-right");
    else if (curDx < -24) circleEl.classList.add(penaltyOnSkip ? "drag-left-pen" : "drag-left-zero");
  });

  const finishDrag = () => {
    if (!dragging || locked) return;
    dragging = false;
    if (curDx >= threshold) {
      locked = true;
      circleEl.style.transition = "transform 0.18s ease-in, opacity 0.17s ease-in";
      circleEl.style.transform = "translateX(155%) rotate(20deg) scale(0.72)";
      circleEl.style.opacity = "0";
      spawnCrocFloatScore(stageEl, "plus");
      setTimeout(() => onRight?.(), 175);
    } else if (curDx <= -threshold) {
      locked = true;
      circleEl.style.transition = "transform 0.18s ease-in, opacity 0.17s ease-in";
      circleEl.style.transform = "translateX(-155%) rotate(-20deg) scale(0.72)";
      circleEl.style.opacity = "0";
      spawnCrocFloatScore(stageEl, penaltyOnSkip ? "minus" : "zero");
      setTimeout(() => onLeft?.(), 175);
    } else {
      resetPos();
    }
  };

  circleEl.addEventListener("pointerup", finishDrag);
  circleEl.addEventListener("pointercancel", () => {
    if (!dragging || locked) return;
    dragging = false;
    resetPos();
  });
}

export function stopCrocodilePoll() {
  if (crocodileState.pollTimer) {
    clearInterval(crocodileState.pollTimer);
    crocodileState.pollTimer = null;
  }
  if (crocodileState.tickTimer) {
    clearInterval(crocodileState.tickTimer);
    crocodileState.tickTimer = null;
  }
}

function ensureTickTimer() {
  if (crocodileState.tickTimer) return;
  crocodileState.tickTimer = setInterval(() => {
    const remEl = document.getElementById("croc-timer-val");
    if (!remEl) return;
    const endAt = Number(remEl.dataset.endAt || 0);
    if (!endAt) return;
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const m = Math.floor(left / 60);
    const s = left % 60;
    remEl.textContent = `${m}:${String(s).padStart(2, "0")}`;
    if (left <= 10) remEl.style.color = "#ff6b6b";
    if (left === 0 && crocodileState.expiredTimerStamp !== endAt) {
      crocodileState.expiredTimerStamp = endAt;
      deps?.playSfx?.("lose");
      const badge = document.getElementById("croc-timeup-badge");
      if (badge) badge.style.display = "block";
    }
  }, 250);
}

function checkCrocodileFinishXp(data) {
  if (!data) return;
  if (data.phase === "LOBBY") {
    crocodileState.awardedRoundKey = "";
    return;
  }
  if (data.phase === "FINISHED") {
    const key = `croc_${data.code}_${data.round || 0}_${data.timerStartedAt || 0}`;
    if (crocodileState.awardedRoundKey !== key) {
      crocodileState.awardedRoundKey = key;
      const list = Object.values(data.players || {});
      const maxScore = Math.max(0, ...list.map((p) => Number(p.score || 0)));
      const me = data.players?.[crocodileState.myId];
      const won = Boolean(me && maxScore > 0 && Number(me.score || 0) === maxScore);
      grantXpAndAchievements(won ? 45 : 15, { total_games: 1 }, true);
    }
  }
}

async function putRoom(room) {
  const ts = Math.max(Date.now(), Number(crocodileState.room?.updatedAt || 0) + 1);
  const stamped = { ...room, updatedAt: ts };
  crocodileState.writeEpoch += 1;
  crocodileState.inFlightWrites += 1;
  crocodileState.room = stamped;
  checkCrocodileFinishXp(stamped);
  deps?.render?.();
  try {
    await fbReq("PUT", `/rooms/crocodile_${stamped.code}.json`, stamped);
  } finally {
    crocodileState.inFlightWrites = Math.max(0, crocodileState.inFlightWrites - 1);
  }
}

function startPoll(code) {
  stopCrocodilePoll();
  ensureTickTimer();
  crocodileState.pollTimer = setInterval(async () => {
    if (crocodileState.inFlightWrites > 0) return;
    const startEpoch = crocodileState.writeEpoch;
    try {
      const data = await fbReq("GET", `/rooms/crocodile_${code}.json`);
      if (crocodileState.inFlightWrites > 0 || crocodileState.writeEpoch !== startEpoch) return;
      if (!data) {
        crocodileState.error = tr("Комната была закрыта", "Room was closed");
        stopCrocodilePoll();
        crocodileState.room = null;
        deps?.goTo?.("crocodile_hub");
        return;
      }
      if (JSON.stringify(data) !== JSON.stringify(crocodileState.room)) {
        const prevPhase = crocodileState.room?.phase || "";
        const activeInp = document.getElementById("cr-word-inp");
        if (activeInp) crocodileState.wordDraft = activeInp.value;
        crocodileState.room = data;
        if (prevPhase && prevPhase !== data.phase) {
          if (data.phase === "READY" || data.phase === "PICK_WORD") {
            if (prevPhase === "LOBBY") deps?.playSfx?.("start");
          } else if (data.phase === "FINISHED") {
            deps?.playSfx?.("win");
            deps?.triggerVictoryConfetti?.();
          }
          if (data.phase !== "PICK_WORD") crocodileState.wordDraft = "";
        }
        checkCrocodileFinishXp(data);
        deps?.render?.();
      }
    } catch {}
  }, 1400);
}

async function createRoom(isPublic) {
  crocodileState.loading = true;
  crocodileState.error = "";
  deps?.render?.();
  try {
    await loadCrocodileDb();
    const user = getCurrentUser();
    const name = user?.nick || deps?.getPlayerName?.() || "Ведущий";
    const code = genCode();
    const myId = genId();
    const room = {
      code,
      hostId: myId,
      roomName: `Крокодил - ${name}`,
      isPublic: !!isPublic,
      phase: "LOBBY", // LOBBY | PICK_WORD | READY | ACTING | ROUND_END | FINISHED
      manualWords: false,
      difficulty: "all",
      explainMode: "gestures",
      penaltyOnSkip: false,
      timerSec: 60,
      multiWordMode: false,
      bonusTimeEnabled: false,
      bonusTimeSec: 10,
      timerBonusSec: 0,
      turnGuessedWords: [],
      round: 0,
      order: [myId],
      turnIdx: 0,
      activePlayerId: myId,
      setterPlayerId: myId,
      currentWord: "",
      usedWords: [],
      timerStartedAt: 0,
      lastGuessed: false,
      lastGuesserName: "",
      players: {
        [myId]: {
          id: myId,
          name,
          isHost: true,
          score: 0,
          userId: user?.id || "",
          avatarType: user?.avatarType || "default",
          avatarValue: user?.avatarValue || "av_m01.png",
          selectedFrame: user?.selectedFrame || "default",
        },
      },
      updatedAt: Date.now(),
    };
    crocodileState.myId = myId;
    await putRoom(room);
    if (isPublic) {
      registerPublicRoom({ mode: "crocodile", code, name: room.roomName, players: 1 });
    }
    saveActiveRoomSession({ mode: "crocodile", code, myId });
    startPoll(code);
    deps?.goTo?.("crocodile_room");
  } catch (e) {
    crocodileState.error = e.message || "Ошибка создания комнаты";
  } finally {
    crocodileState.loading = false;
    deps?.render?.();
  }
}

export async function joinCrocodileByCode(rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (code.length < 4) {
    crocodileState.error = tr("Введите код комнаты", "Enter room code");
    deps?.render?.();
    return;
  }
  crocodileState.loading = true;
  crocodileState.error = "";
  deps?.render?.();
  try {
    await loadCrocodileDb();
    const data = await fbReq("GET", `/rooms/crocodile_${code}.json`);
    if (!data) throw new Error(tr("Комната не найдена", "Room not found"));
    const user = getCurrentUser();
    const myUid = String(user?.id || "");
    const existingPlayer = myUid
      ? Object.values(data.players || {}).find((p) => p && String(p.userId || "") === myUid)
      : null;

    if (data.phase !== "LOBBY") {
      if (data.phase === "FINISHED") throw new Error(tr("Партия уже завершилась", "Game already finished"));
      if (existingPlayer && existingPlayer.id) {
        crocodileState.myId = existingPlayer.id;
        crocodileState.room = data;
        saveActiveRoomSession({ mode: "crocodile", code, myId: existingPlayer.id, autoResume: true });
        startPoll(code);
        deps?.goTo?.("crocodile_room");
        showTopToast("🔄 Вы вернулись в партию на своё место!", "emerald");
        return;
      }
      throw new Error(tr("Игра уже началась", "Game already started"));
    }
    if (existingPlayer && existingPlayer.id) {
      crocodileState.myId = existingPlayer.id;
      crocodileState.room = data;
      saveActiveRoomSession({ mode: "crocodile", code, myId: existingPlayer.id });
      startPoll(code);
      deps?.goTo?.("crocodile_room");
      return;
    }
    const name = user?.nick || deps?.getPlayerName?.() || "Игрок";
    const myId = genId();
    const newPlayer = {
      id: myId,
      name,
      isHost: false,
      score: 0,
      userId: user?.id || "",
      avatarType: user?.avatarType || "default",
      avatarValue: user?.avatarValue || "av_m01.png",
      selectedFrame: user?.selectedFrame || "default",
    };
    const players = { ...(data.players || {}), [myId]: newPlayer };
    const order = buildFullCrocOrder({ ...data, players });
    crocodileState.myId = myId;
    const ts = Math.max(Date.now(), Number(data.updatedAt || 0) + 1);
    await fbReq("PUT", `/rooms/crocodile_${code}/players/${myId}.json`, newPlayer);
    await fbReq("PATCH", `/rooms/crocodile_${code}.json`, { updatedAt: ts });
    crocodileState.room = { ...data, players, order, updatedAt: ts };
    if (data.isPublic) {
      registerPublicRoom({ mode: "crocodile", code, name: data.roomName || code, players: Object.keys(players).length });
    }
    saveActiveRoomSession({ mode: "crocodile", code, myId });
    startPoll(code);
    deps?.goTo?.("crocodile_room");
  } catch (e) {
    crocodileState.error = e.message || "Ошибка входа";
  } finally {
    crocodileState.loading = false;
    deps?.render?.();
  }
}

export async function resumeCrocodileRoom(rawCode, savedMyId) {
  const code = String(rawCode || "").trim().toUpperCase();
  let pid = String(savedMyId || "");
  if (code.length < 4 || !pid) return false;
  try {
    await loadCrocodileDb();
    const existing = await fbReq("GET", `/rooms/crocodile_${code}.json`);
    if (!existing) return false;
    if (!existing.players?.[pid] && existing.hostId !== pid) {
      const uid = String(getCurrentUser()?.id || "");
      const byUid = uid ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === uid) : null;
      if (byUid && byUid.id) pid = byUid.id;
      else return false;
    }
    crocodileState.myId = pid;
    crocodileState.room = existing;
    saveActiveRoomSession({ mode: "crocodile", code, myId: pid, autoResume: true });
    if (existing.isPublic && existing.hostId === pid && existing.phase === "LOBBY") {
      registerPublicRoom({ mode: "crocodile", code, name: existing.roomName || "Крокодил", players: Object.keys(existing.players || {}).length });
    }
    startPoll(code);
    deps?.goTo?.("crocodile_room");
    return true;
  } catch {
    return false;
  }
}

export async function leaveCrocodileRoom() {
  stopCrocodilePoll();
  const room = crocodileState.room;
  const myId = crocodileState.myId;
  const isActiveGame = Boolean(room && room.phase && room.phase !== "LOBBY" && room.phase !== "FINISHED");
  crocodileState.room = null;
  crocodileState.myId = "";
  crocodileState.wordDraft = "";
  if (isActiveGame && room && myId) {
    markActiveRoomManualLeave("crocodile", room.code);
    deps?.goTo?.("crocodile_hub");
    return;
  }
  clearActiveRoomSession("crocodile", room?.code || "");
  if (room && myId) {
    try {
      if (room.phase === "FINISHED") {
        // Не удаляем комнату на экране итогов, чтобы остальные игроки досмотрели счёт
        if (room.isPublic && room.hostId === myId) unregisterPublicRoom("crocodile", room.code);
      } else {
        const latest = (await fbReq("GET", `/rooms/crocodile_${room.code}.json`).catch(() => null)) || room;
        const players = { ...(latest.players || {}) };
        delete players[myId];
        const rem = Object.keys(players);
        if (rem.length === 0) {
          await fbReq("DELETE", `/rooms/crocodile_${room.code}.json`);
          if (latest.isPublic) unregisterPublicRoom("crocodile", room.code);
        } else {
          let hostId = latest.hostId;
          if (hostId === myId) {
            hostId = rem[0];
            players[hostId] = { ...players[hostId], isHost: true };
          }
          const order = (latest.order || rem).filter((id) => id !== myId && players[id]);
          let updated = { ...latest, hostId, players, order, updatedAt: Math.max(Date.now(), Number(latest.updatedAt || 0) + 1) };
          await fbReq("PUT", `/rooms/crocodile_${room.code}.json`, updated);
        }
      }
    } catch {}
  }
  deps?.goTo?.("crocodile_hub");
}

function buildFullCrocOrder(room) {
  const playersMap = room?.players || {};
  const base = Array.isArray(room?.order) ? room.order.filter((id) => Boolean(playersMap[id])) : [];
  const seen = new Set(base);
  const rest = Object.keys(playersMap)
    .filter((id) => !seen.has(id))
    .sort((a, b) => {
      const pa = playersMap[a];
      const pb = playersMap[b];
      if (Boolean(pa?.isHost) !== Boolean(pb?.isHost)) return pa?.isHost ? -1 : 1;
      return String(pa?.name || "").localeCompare(String(pb?.name || ""));
    });
  return [...base, ...rest];
}

async function patchCrocSettings(room, fields) {
  if (!room?.code) return;
  const ts = Math.max(Date.now(), Number(room.updatedAt || 0) + 1);
  const patch = { ...fields, updatedAt: ts };
  crocodileState.writeEpoch = (crocodileState.writeEpoch || 0) + 1;
  crocodileState.inFlightWrites += 1;
  crocodileState.room = { ...room, ...patch };
  deps?.render?.();
  try {
    await fbReq("PATCH", `/rooms/crocodile_${room.code}.json`, patch);
  } finally {
    crocodileState.inFlightWrites = Math.max(0, crocodileState.inFlightWrites - 1);
  }
}

function nextTurnRoom(room, nextTurnIdx, playersOverride = null) {
  const merged = playersOverride ? { ...room, players: playersOverride } : room;
  const order = buildFullCrocOrder(merged);
  if (!order.length) return room;
  const idx = ((nextTurnIdx % order.length) + order.length) % order.length;
  const activeId = order[idx];
  const setterIdx = (idx - 1 + order.length) % order.length;
  const setterId = order[setterIdx];
  const players = playersOverride || room.players;
  if (room.manualWords && !room.multiWordMode) {
    return {
      ...room,
      players,
      order,
      round: (room.round || 0) + 1,
      turnIdx: idx,
      activePlayerId: activeId,
      setterPlayerId: setterId,
      currentWord: "",
      timerStartedAt: 0,
      timerBonusSec: 0,
      turnGuessedWords: [],
      phase: "PICK_WORD",
    };
  }
  const word = drawWord(crocodileState.db, room.difficulty, room.usedWords || [], room.explainMode || "gestures");
  return {
    ...room,
    players,
    order,
    round: (room.round || 0) + 1,
    turnIdx: idx,
    activePlayerId: activeId,
    setterPlayerId: setterId,
    currentWord: word,
    usedWords: [...(room.usedWords || []), word].slice(-180),
    timerStartedAt: 0,
    timerBonusSec: 0,
    turnGuessedWords: [],
    phase: "READY",
  };
}

// ---------- RENDER: HUB ----------
export function renderCrocodileHub(app) {
  const user = getCurrentUser();
  const codeVal = esc(crocodileState.joinCode);
  app.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="croc-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Только жесты • 200 слов", "Gestures only • 200 words")}</div>
          <div class="topbar-title">🐊 ${tr("Крокодил", "Crocodile")}</div>
        </div>
      </div>

      ${crocodileState.error ? `<div class="error-box">${esc(crocodileState.error)}</div>` : ""}

      ${
        !user
          ? `
          <div class="glass-card gold" style="text-align:center;padding:24px 18px;">
            <div style="font-size:34px;margin-bottom:8px;">👤</div>
            <div style="font-size:19px;font-weight:800;margin-bottom:6px;">${tr("Войдите в аккаунт", "Sign In Required")}</div>
            <div style="font-size:13.5px;color:var(--text-sec);margin-bottom:16px;">
              ${tr("Для онлайн-игры в Крокодил войдите или создайте профиль - ник и аватар подтянутся автоматически.", "Sign in or create a profile to play Crocodile online.")}
            </div>
            <button class="btn-gold" id="croc-go-profile">👤 ${tr("Войти / Создать аккаунт", "Sign In / Create Account")}</button>
          </div>
        `
          : `
          <div class="glass-card gold clickable" id="croc-open-profile" style="padding:14px 16px;">
            <div class="row-between">
              <div style="display:flex;align-items:center;gap:12px;">
                <img src="${avatarImgSrc(user)}" class="profile-avatar-sm" alt="" />
                <div>
                  <div style="font-weight:800;font-size:16px;color:var(--gold);">${esc(user.nick)}</div>
                  <div style="font-size:12px;color:var(--text-sec);">ID: ${esc(user.id)}</div>
                </div>
              </div>
              <span class="pill" style="font-size:11px;">${tr("Профиль", "Profile")} ›</span>
            </div>
          </div>

          <p class="eyebrow" style="margin-top:10px;">${tr("Выберите действие", "Choose Action")}</p>

          <button class="btn-gold" id="croc-create-btn" ${crocodileState.loading ? "disabled" : ""}>
            ${crocodileState.loading ? tr("Загрузка...", "Loading...") : tr("＋ Создать комнату", "＋ Create Room")}
          </button>

          <button class="btn-outline" id="croc-public-btn" style="margin-top:10px;border-color:rgba(74,222,128,0.55);color:#4ade80;">
            🌐 ${tr("Публичные комнаты", "Public Rooms")}
          </button>

          <fieldset class="join-code-fieldset">
            <legend class="join-code-legend">${tr("Вход по коду", "Join by Code")}</legend>
            <div class="code-input-row">
              <input class="input code-input" id="croc-code-input" maxlength="8" placeholder="A1B2C3" value="${codeVal}" />
              <button type="button" class="paste-code-btn" id="croc-paste-btn" title="Вставить">
                <span>📋</span><span>${tr("Вставить", "Paste")}</span>
              </button>
            </div>
            <div class="code-err-hint" id="croc-code-err">${tr("Введите код комнаты (например, A1B2C3)", "Enter room code (e.g. A1B2C3)")}</div>
            <button class="btn-gold" id="croc-join-btn" style="margin-top:12px;" ${crocodileState.loading ? "disabled" : ""}>🔑 ${tr("Войти в комнату", "Join Room")}</button>
          </fieldset>
        `
      }

      <button class="btn-outline" id="croc-offline-btn" style="margin-top:14px;">📱 ${tr("Играть на одном устройстве", "Play Pass & Play")}</button>
    </div>
  `;

  app.querySelector("#croc-back").onclick = () => deps?.goTo?.("games");
  app.querySelector("#croc-offline-btn").onclick = async () => {
    try { await loadCrocodileDb(); } catch {}
    crocodileState.offlinePhase = "setup";
    ensureTickTimer();
    deps?.goTo?.("crocodile_offline");
  };
  const profBtn = app.querySelector("#croc-go-profile") || app.querySelector("#croc-open-profile");
  if (profBtn) profBtn.onclick = () => deps?.goTo?.("profile");
  const createBtn = app.querySelector("#croc-create-btn");
  if (createBtn) createBtn.onclick = () => openRoomPrivacyChoiceModal((isPub) => createRoom(isPub));
  const pubBtn = app.querySelector("#croc-public-btn");
  if (pubBtn) pubBtn.onclick = () => openPublicRoomsModal("crocodile", (code) => joinCrocodileByCode(code));
  const codeInp = app.querySelector("#croc-code-input");
  const errEl = app.querySelector("#croc-code-err");
  const joinBtn = app.querySelector("#croc-join-btn");
  if (!codeInp || !joinBtn) return;
  codeInp.oninput = (e) => {
    crocodileState.joinCode = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
    codeInp.value = crocodileState.joinCode;
    codeInp.classList.remove("code-input-err");
    codeInp.placeholder = "A1B2C3";
    errEl?.classList.remove("show");
  };
  app.querySelector("#croc-paste-btn").onclick = async () => {
    try {
      const txt = (await navigator.clipboard.readText()).trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      if (txt) {
        crocodileState.joinCode = txt;
        codeInp.value = txt;
        codeInp.classList.remove("code-input-err");
        errEl?.classList.remove("show");
      }
    } catch {}
  };
  joinBtn.onclick = () => {
    if (codeInp.value.trim().length < 4) {
      codeInp.classList.add("code-input-err");
      codeInp.placeholder = tr("Введите код", "Enter code");
      errEl?.classList.add("show");
      joinBtn.classList.remove("code-shake");
      void joinBtn.offsetWidth;
      joinBtn.classList.add("code-shake");
      codeInp.focus();
      return;
    }
    joinCrocodileByCode(codeInp.value);
  };
}

// ---------- RENDER: OFFLINE PASS & PLAY ----------
export function renderCrocodileOffline(app) {
  ensureTickTimer();
  const st = crocodileState;
  const phase = st.offlinePhase;

  if (phase === "setup") {
    const diffOpts = [
      { id: "all", label: "Все (200)" },
      { id: "easy", label: "🟢 Лёгкие" },
      { id: "medium", label: "🟡 Средние" },
      { id: "hard", label: "🔴 Сложные" },
    ];
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="co-back">←</button>
          <div class="top-bar-title">🐊 ${tr("Крокодил - 1 устройство", "Crocodile - Pass & Play")}</div>
          <div style="width:38px"></div>
        </div>

        <div class="lux-card" style="margin-bottom:12px;">
          <div class="section-label">${tr("Игроки", "Players")} (${st.offlinePlayers.length})</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
            ${st.offlinePlayers
              .map(
                (p, i) => `
              <div style="display:flex;gap:8px;align-items:center;">
                <input class="lux-input co-pname" data-idx="${i}" value="${esc(p.name)}" style="flex:1;" />
                ${st.offlinePlayers.length > 2 ? `<button class="btn-outline crimson co-del" data-idx="${i}" style="width:42px;height:42px;padding:0;">✕</button>` : ""}
              </div>`
              )
              .join("")}
          </div>
          <button class="btn-outline" id="co-add-p" style="height:40px;">➕ ${tr("Добавить игрока", "Add player")}</button>
        </div>

        <div class="lux-card" style="margin-bottom:12px;">
          <div class="section-label">${tr("Источник слов", "Word source")}</div>
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button class="chip ${!st.offlineManual ? "active" : ""}" id="co-src-db" style="flex:1;padding:10px;">📚 Готовая база</button>
            <button class="chip ${st.offlineManual ? "active" : ""}" id="co-src-man" style="flex:1;padding:10px;">✍️ Свои слова</button>
          </div>
          ${
            !st.offlineManual
              ? `
            <div class="section-label" style="margin-top:8px;">${tr("Сложность", "Difficulty")}</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${diffOpts
                .map(
                  (d) => `<button class="chip ${st.offlineDifficulty === d.id ? "active" : ""} co-diff" data-diff="${d.id}">${d.label}</button>`
                )
                .join("")}
            </div>`
              : `<div style="font-size:12.5px;color:var(--text-sec);">Перед каждым ходом другой игрок будет вводить слово или фразу для показывающего.</div>`
          }
        </div>

        <div class="lux-card" style="margin-bottom:14px;">
          <div class="section-label">${tr("Таймер (сек.)", "Timer (sec)")}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
            ${[45, 60, 90]
              .map(
                (sec) => `<button class="chip ${st.offlineTimerSec === sec ? "active" : ""} co-tsec" data-sec="${sec}">${sec} сек</button>`
              )
              .join("")}
            <input class="lux-input" id="co-custom-sec" type="number" min="15" max="300" value="${st.offlineTimerSec}" style="width:90px;text-align:center;height:38px;" />
          </div>

          <div style="height:1px;background:rgba(255,255,255,0.08);margin:10px 0;"></div>
          <div style="font-weight:800;font-size:13.5px;margin-bottom:8px;">🎭 Способ объяснения</div>
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button class="chip ${st.offlineExplainMode !== "words" ? "active" : ""}" id="co-exp-gest" style="flex:1;justify-content:center;">🙌 Жестами (430)</button>
            <button class="chip ${st.offlineExplainMode === "words" ? "active" : ""}" id="co-exp-words" style="flex:1;justify-content:center;">🗣️ Словами (456)</button>
          </div>
          <div class="row-between" style="gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-weight:800;font-size:13.5px;">➖ Снимать -1 балл за пропуск</div>
              <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">
                ${st.offlinePenaltyOnSkip ? "ON: пропуск снимает -1 (счёт может уйти в минус)" : "OFF: пропуск даёт 0 баллов"}
              </div>
            </div>
            <button class="toggle-switch ${st.offlinePenaltyOnSkip ? "on" : ""}" id="co-toggle-pen"><span class="toggle-knob"></span></button>
          </div>

          <div style="height:1px;background:rgba(255,255,255,0.08);margin:10px 0;"></div>
          <div class="row-between" style="gap:10px;">
            <div>
              <div style="font-weight:800;font-size:14px;">⚡ Показывать слова, пока есть время</div>
              <div style="font-size:12px;color:var(--text-sec);margin-top:2px;">
                ${st.offlineMultiWord ? "ON: после каждого угаданного слова сразу выдаётся новое (из базы)" : "OFF: 1 слово за ход"}
              </div>
            </div>
            <button class="toggle-switch ${st.offlineMultiWord ? "on" : ""}" id="co-toggle-multi"><span class="toggle-knob"></span></button>
          </div>
          ${
            st.offlineMultiWord
              ? `<div style="margin-top:12px;padding-top:10px;border-top:1px dashed rgba(255,255,255,0.12);">
                   <div class="row-between" style="gap:10px;">
                     <div>
                       <div style="font-weight:800;font-size:13.5px;">⏱ Добавлять время за угаданное слово</div>
                       <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">
                         ${st.offlineBonusEnabled ? `ON: +${st.offlineBonusSec} сек за каждое слово` : "OFF: таймер не продлевается"}
                       </div>
                     </div>
                     <button class="toggle-switch ${st.offlineBonusEnabled ? "on" : ""}" id="co-toggle-bonus"><span class="toggle-knob"></span></button>
                   </div>
                   ${
                     st.offlineBonusEnabled
                       ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;">
                            ${[5, 10, 15, 20, 30]
                              .map((s) => `<button class="chip ${st.offlineBonusSec === s ? "active" : ""} co-bsec" data-bsec="${s}">+${s}с</button>`)
                              .join("")}
                            <input class="lux-input" id="co-custom-bsec" type="number" min="1" max="120" value="${st.offlineBonusSec}" style="width:82px;text-align:center;height:36px;" placeholder="сек" />
                          </div>`
                       : ""
                   }
                 </div>`
              : ""
          }
        </div>

        <button class="btn-gold" id="co-start">🎬 ${tr("Начать игру", "Start Game")}</button>
      </div>
    `;

    app.querySelector("#co-back").onclick = () => { stopCrocodilePoll(); deps?.goTo?.("crocodile_hub"); };
    app.querySelectorAll(".co-pname").forEach((inp) => {
      inp.oninput = (e) => { st.offlinePlayers[Number(inp.dataset.idx)].name = e.target.value; };
    });
    app.querySelectorAll(".co-del").forEach((btn) => {
      btn.onclick = () => {
        st.offlinePlayers.splice(Number(btn.dataset.idx), 1);
        deps?.render?.();
      };
    });
    app.querySelector("#co-add-p").onclick = () => {
      st.offlinePlayers.push({ name: `Игрок ${st.offlinePlayers.length + 1}`, score: 0 });
      deps?.render?.();
    };
    app.querySelector("#co-src-db").onclick = () => { st.offlineManual = false; deps?.render?.(); };
    app.querySelector("#co-src-man").onclick = () => { st.offlineManual = true; deps?.render?.(); };
    app.querySelectorAll(".co-diff").forEach((btn) => {
      btn.onclick = () => { st.offlineDifficulty = btn.dataset.diff; deps?.render?.(); };
    });
    app.querySelectorAll(".co-tsec").forEach((btn) => {
      btn.onclick = () => { st.offlineTimerSec = Number(btn.dataset.sec); deps?.render?.(); };
    });
    app.querySelector("#co-custom-sec").onchange = (e) => {
      const v = Math.max(15, Math.min(300, Number(e.target.value) || 60));
      st.offlineTimerSec = v;
      deps?.render?.();
    };
    app.querySelector("#co-exp-gest").onclick = () => { st.offlineExplainMode = "gestures"; deps?.render?.(); };
    app.querySelector("#co-exp-words").onclick = () => { st.offlineExplainMode = "words"; deps?.render?.(); };
    app.querySelector("#co-toggle-pen").onclick = () => { st.offlinePenaltyOnSkip = !st.offlinePenaltyOnSkip; deps?.render?.(); };
    app.querySelector("#co-toggle-multi").onclick = () => {
      st.offlineMultiWord = !st.offlineMultiWord;
      if (st.offlineMultiWord) st.offlineManual = false;
      deps?.render?.();
    };
    const coTogBonus = app.querySelector("#co-toggle-bonus");
    if (coTogBonus) coTogBonus.onclick = () => {
      st.offlineBonusEnabled = !st.offlineBonusEnabled;
      deps?.render?.();
    };
    app.querySelectorAll(".co-bsec").forEach((btn) => {
      btn.onclick = () => { st.offlineBonusSec = Number(btn.dataset.bsec); deps?.render?.(); };
    });
    const coCustomB = app.querySelector("#co-custom-bsec");
    if (coCustomB) coCustomB.onchange = (e) => {
      st.offlineBonusSec = Math.max(1, Math.min(120, Number(e.target.value) || 10));
      deps?.render?.();
    };
    app.querySelector("#co-start").onclick = async () => {
      await loadCrocodileDb();
      st.offlinePlayers.forEach((p, idx) => {
        p.name = (p.name || "").trim() || `Игрок ${idx + 1}`;
        p.score = 0;
      });
      st.offlineTurnIdx = 0;
      st.offlineUsedWords = [];
      st.offlineTurnBonusSec = 0;
      st.offlineTurnGuessedWords = [];
      deps?.playSfx?.("start");
      if (st.offlineManual && !st.offlineMultiWord) {
        st.offlineWord = "";
        st.offlinePhase = "pick";
      } else {
        st.offlineWord = drawWord(st.db, st.offlineDifficulty, st.offlineUsedWords, st.offlineExplainMode);
        st.offlineUsedWords.push(st.offlineWord);
        st.offlineWordHidden = true;
        st.offlinePhase = "ready";
      }
      deps?.render?.();
    };
    return;
  }

  const activePlayer = st.offlinePlayers[st.offlineTurnIdx % st.offlinePlayers.length];
  const setterPlayer = st.offlinePlayers[(st.offlineTurnIdx - 1 + st.offlinePlayers.length) % st.offlinePlayers.length];

  if (phase === "pick") {
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="co-exit">←</button>
          <div class="top-bar-title">🐊 Загадайте слово</div>
          <div style="width:38px"></div>
        </div>
        <div class="lux-card" style="text-align:center;">
          <div style="font-size:13px;color:var(--text-sec);">Загадывает: <b style="color:var(--gold);">${esc(setterPlayer.name)}</b></div>
          <div style="font-size:16px;font-weight:800;margin:8px 0 12px;">Слово или фраза для: <span style="color:#4ade80;">${esc(activePlayer.name)}</span></div>
          <input class="lux-input" id="co-man-word" placeholder="Введите слово или фразу..." autocomplete="off" style="margin-bottom:12px;text-align:center;font-size:16px;" />
          <button class="btn-gold" id="co-man-ok">✅ Готово - передать ${esc(activePlayer.name)}</button>
        </div>
      </div>
    `;
    app.querySelector("#co-exit").onclick = () => { st.offlinePhase = "setup"; deps?.render?.(); };
    app.querySelector("#co-man-ok").onclick = () => {
      const w = app.querySelector("#co-man-word").value.trim();
      if (!w) { showTopToast("Введите слово или фразу!", "error"); return; }
      st.offlineWord = w;
      st.offlineWordHidden = true;
      st.offlinePhase = "ready";
      deps?.render?.();
    };
    return;
  }

  if (phase === "ready") {
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="co-exit">←</button>
          <div class="top-bar-title">🐊 Ход: ${esc(activePlayer.name)}</div>
          <div style="width:38px"></div>
        </div>
        <div class="lux-card" style="text-align:center;">
          <div style="font-size:13px;color:var(--text-sec);margin-bottom:8px;">Передайте экран игроку <b style="color:var(--gold);">${esc(activePlayer.name)}</b></div>
          <div style="padding:22px 14px;border-radius:14px;background:rgba(212,175,55,0.08);border:1.5px dashed var(--gold-border);margin-bottom:14px;">
            ${
              st.offlineWordHidden
                ? `<div style="font-size:15px;color:var(--text-sec);margin-bottom:10px;">Нажмите, чтобы увидеть ваше слово</div>
                   <button class="btn-outline" id="co-reveal">👀 Показать слово</button>`
                : `<div style="font-size:26px;font-weight:900;color:var(--gold);margin-bottom:8px;">${esc(st.offlineWord)}</div>
                   <div style="font-size:12px;color:var(--text-sec);">${st.offlineExplainMode === "words" ? "🗣️ Объясняй словами (без однокоренных)!" : "🙌 Только жесты! Без слов и звуков."}</div>
                   ${!st.offlineManual ? `<button class="chip" id="co-reroll" style="margin-top:10px;">🔄 Другое слово</button>` : ""}`
            }
          </div>
          <button class="btn-gold" id="co-go" ${st.offlineWordHidden ? "disabled style='opacity:0.45'" : ""}>▶ Начать показ (${st.offlineTimerSec} сек)</button>
        </div>
      </div>
    `;
    app.querySelector("#co-exit").onclick = () => { st.offlinePhase = "setup"; deps?.render?.(); };
    const revBtn = app.querySelector("#co-reveal");
    if (revBtn) revBtn.onclick = () => { st.offlineWordHidden = false; deps?.render?.(); };
    const rrBtn = app.querySelector("#co-reroll");
    if (rrBtn) rrBtn.onclick = () => {
      st.offlineWord = drawWord(st.db, st.offlineDifficulty, st.offlineUsedWords, st.offlineExplainMode);
      st.offlineUsedWords.push(st.offlineWord);
      deps?.render?.();
    };
    app.querySelector("#co-go").onclick = () => {
      if (st.offlineWordHidden) return;
      st.offlineTimerStartedAt = Date.now();
      st.offlineTurnBonusSec = 0;
      st.offlineTurnGuessedWords = [];
      st.offlinePhase = "acting";
      deps?.render?.();
    };
    return;
  }

  if (phase === "acting") {
    const totalSec = st.offlineTimerSec + (st.offlineTurnBonusSec || 0);
    const endAt = st.offlineTimerStartedAt + totalSec * 1000;
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const m = Math.floor(left / 60);
    const s = left % 60;
    const multi = Boolean(st.offlineMultiWord);
    const turnCnt = (st.offlineTurnGuessedWords || []).length;
    const isWordsMode = st.offlineExplainMode === "words";
    const penSkip = Boolean(st.offlinePenaltyOnSkip);
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="co-exit">←</button>
          <div class="top-bar-title">${isWordsMode ? "🗣️ Объясняет" : "🐊 Показывает"}: ${esc(activePlayer.name)}</div>
          <div style="width:38px"></div>
        </div>
        <div class="lux-card" style="text-align:center;overflow:visible;padding:18px 10px;">
          ${multi ? `<div style="margin-bottom:4px;"><span class="pill emerald">⚡ Отгадано за ход: ${turnCnt} • Счёт: ${activePlayer.score}${st.offlineBonusEnabled ? ` • +${st.offlineBonusSec}с` : ""}</span></div>` : ""}
          <div id="croc-timer-val" data-end-at="${endAt}" style="font-size:44px;font-weight:900;color:var(--gold);letter-spacing:2px;margin:2px 0;">${m}:${String(s).padStart(2, "0")}</div>
          <div id="croc-timeup-badge" style="display:${left === 0 ? "block" : "none"};color:#ff6b6b;font-weight:800;margin-bottom:6px;">⏰ Время вышло!</div>

          <div class="croc-swipe-stage" id="co-swipe-stage">
            <div class="croc-swipe-hint-left ${penSkip ? "" : "neutral"}">← ⏭<br/>${penSkip ? "-1" : "0"}</div>
            <div class="croc-word-circle" id="co-word-circle">
              <div class="croc-mode-tag">${isWordsMode ? "🗣️ СЛОВАМИ" : "🙌 ЖЕСТАМИ"}</div>
              <div class="croc-word-text">${st.offlineWordHidden ? "🙈 Скрыто" : esc(st.offlineWord)}</div>
            </div>
            <div class="croc-swipe-hint-right">✅ →<br/>+1</div>
          </div>

          <div style="font-size:12px;color:var(--text-sec);margin-bottom:10px;">
            ← Тяни влево: пропуск (${penSkip ? "-1" : "0"}) · Вправо: отгадали (+1) →
          </div>
          <div style="display:flex;gap:8px;justify-content:center;align-items:center;">
            <button class="chip" id="co-toggle-vis" style="font-size:12px;">${st.offlineWordHidden ? "👁 Показать слово" : "🙈 Скрыть слово"}</button>
            ${multi ? `<button class="btn-outline crimson" id="co-fail" style="height:36px;padding:0 14px;font-size:12.5px;width:auto;">⏹ Завершить ход</button>` : ""}
          </div>
        </div>
      </div>
    `;
    app.querySelector("#co-exit").onclick = () => {
      deps?.showExitConfirmModal?.(() => { st.offlinePhase = "setup"; deps?.render?.(); });
    };
    app.querySelector("#co-toggle-vis").onclick = () => { st.offlineWordHidden = !st.offlineWordHidden; deps?.render?.(); };
    const handleOffRight = () => {
      activePlayer.score += 1;
      deps?.playSfx?.("win");
      if (multi) {
        st.offlineTurnGuessedWords.push(st.offlineWord);
        if (st.offlineBonusEnabled && st.offlineBonusSec > 0) {
          st.offlineTurnBonusSec = (st.offlineTurnBonusSec || 0) + st.offlineBonusSec;
          showTopToast(`⏱ +${st.offlineBonusSec} сек!`, "emerald");
        }
        const curLeft = Math.max(0, Math.ceil((st.offlineTimerStartedAt + (st.offlineTimerSec + (st.offlineTurnBonusSec || 0)) * 1000 - Date.now()) / 1000));
        if (curLeft <= 0) {
          st.offlineLastGuessed = true;
          st.offlinePhase = "round_end";
        } else {
          st.offlineWord = drawWord(st.db, st.offlineDifficulty, st.offlineUsedWords, st.offlineExplainMode);
          st.offlineUsedWords.push(st.offlineWord);
        }
        deps?.render?.();
      } else {
        st.offlineLastGuessed = true;
        st.offlinePhase = "round_end";
        deps?.render?.();
      }
    };
    const handleOffLeft = () => {
      if (penSkip) activePlayer.score -= 1;
      if (multi) {
        const curLeft = Math.max(0, Math.ceil((st.offlineTimerStartedAt + (st.offlineTimerSec + (st.offlineTurnBonusSec || 0)) * 1000 - Date.now()) / 1000));
        if (curLeft <= 0) {
          st.offlineLastGuessed = (st.offlineTurnGuessedWords || []).length > 0;
          st.offlinePhase = "round_end";
        } else {
          st.offlineWord = drawWord(st.db, st.offlineDifficulty, st.offlineUsedWords, st.offlineExplainMode);
          st.offlineUsedWords.push(st.offlineWord);
        }
        deps?.render?.();
      } else {
        st.offlineLastGuessed = false;
        st.offlinePhase = "round_end";
        deps?.render?.();
      }
    };
    bindCrocSwipeCircle(app.querySelector("#co-word-circle"), app.querySelector("#co-swipe-stage"), {
      penaltyOnSkip: penSkip,
      onRight: handleOffRight,
      onLeft: handleOffLeft,
    });
    const failBtn = app.querySelector("#co-fail");
    if (failBtn) failBtn.onclick = () => {
      st.offlineLastGuessed = multi ? (st.offlineTurnGuessedWords || []).length > 0 : false;
      st.offlinePhase = "round_end";
      deps?.render?.();
    };
    return;
  }

  if (phase === "round_end" || phase === "finished") {
    const sorted = [...st.offlinePlayers].sort((a, b) => b.score - a.score);
    const turnWords = st.offlineTurnGuessedWords || [];
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="co-exit">←</button>
          <div class="top-bar-title">🐊 ${phase === "finished" ? "Итоги игры" : "Раунд завершён"}</div>
          <div style="width:38px"></div>
        </div>
        ${
          phase === "round_end"
            ? `<div class="lux-card" style="text-align:center;margin-bottom:12px;">
                ${
                  st.offlineMultiWord
                    ? `<div style="font-size:15px;color:${turnWords.length ? "#4ade80" : "#ff8a80"};font-weight:900;">
                         ${turnWords.length ? `⚡ За ход отгадано: ${turnWords.length}` : "❌ Ни одного слова не отгадано"}
                       </div>
                       ${turnWords.length ? `<div style="font-size:13px;color:var(--gold);font-weight:700;margin-top:8px;line-height:1.45;">${turnWords.map(esc).join(" • ")}</div>` : ""}
                       <div style="font-size:12px;color:var(--text-sec);margin-top:6px;">Последнее слово: ${esc(st.offlineWord)}</div>`
                    : `<div style="font-size:14px;color:${st.offlineLastGuessed ? "#4ade80" : "#ff8a80"};font-weight:800;">${st.offlineLastGuessed ? "✅ Слово угадано!" : "❌ Слово не угадано"}</div>
                       <div style="font-size:24px;font-weight:900;color:var(--gold);margin-top:6px;">${esc(st.offlineWord)}</div>`
                }
              </div>`
            : `<div class="lux-card" style="text-align:center;margin-bottom:12px;">
                <div style="font-size:36px;">🏆</div>
                <div style="font-size:20px;font-weight:900;color:var(--gold);">Победитель: ${esc(sorted[0]?.name || "")}</div>
              </div>`
        }
        <div class="lux-card" style="margin-bottom:14px;">
          <div class="section-label">Счёт</div>
          ${sorted
            .map(
              (p, i) => `
            <div class="row-between" style="padding:8px 4px;border-bottom:1px solid rgba(255,255,255,0.06);">
              <span style="font-weight:800;">${i === 0 ? "👑 " : `${i + 1}. `}${esc(p.name)}</span>
              <span style="font-weight:900;color:var(--gold);">${p.score} очк.</span>
            </div>`
            )
            .join("")}
        </div>
        ${
          phase === "round_end"
            ? `<div style="display:flex;flex-direction:column;gap:8px;">
                <button class="btn-gold" id="co-next">➡️ Следующий игрок</button>
                <button class="btn-outline" id="co-finish">🏁 Завершить игру</button>
              </div>`
            : `<button class="btn-gold" id="co-again">🔄 Новая игра</button>`
        }
      </div>
    `;
    app.querySelector("#co-exit").onclick = () => { st.offlinePhase = "setup"; deps?.render?.(); };
    const nextBtn = app.querySelector("#co-next");
    if (nextBtn) nextBtn.onclick = () => {
      st.offlineTurnIdx += 1;
      if (st.offlineManual) {
        st.offlineWord = "";
        st.offlinePhase = "pick";
      } else {
        st.offlineWord = drawWord(st.db, st.offlineDifficulty, st.offlineUsedWords, st.offlineExplainMode);
        st.offlineUsedWords.push(st.offlineWord);
        st.offlineWordHidden = true;
        st.offlinePhase = "ready";
      }
      deps?.render?.();
    };
    const finBtn = app.querySelector("#co-finish");
    if (finBtn) finBtn.onclick = () => {
      st.offlinePhase = "finished";
      grantXpAndAchievements(25, { total_games: 1 }, true);
      deps?.render?.();
    };
    const agBtn = app.querySelector("#co-again");
    if (agBtn) agBtn.onclick = () => { st.offlinePhase = "setup"; deps?.render?.(); };
  }
}

// ---------- RENDER: ONLINE ROOM ----------
export function renderCrocodileRoom(app) {
  const room = crocodileState.room;
  if (!room) {
    deps?.goTo?.("crocodile_hub");
    return;
  }
  ensureTickTimer();
  const myId = crocodileState.myId;
  const isHost = room.hostId === myId;
  const players = Object.values(room.players || {});
  const order = buildFullCrocOrder(room);
  const activePlayer = room.players?.[room.activePlayerId];
  const setterPlayer = room.players?.[room.setterPlayerId];

  if (room.phase === "LOBBY") {
    const minOk = players.length >= 2;
    const diffOpts = [
      { id: "all", label: "Все" },
      { id: "easy", label: "🟢 Лёгкие" },
      { id: "medium", label: "🟡 Средние" },
      { id: "hard", label: "🔴 Сложные" },
    ];
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="cr-leave">←</button>
          <div class="top-bar-title">🐊 Крокодил - Лобби</div>
          <div style="width:38px"></div>
        </div>

        <div class="lux-card" style="text-align:center;margin-bottom:12px;">
          <div style="font-size:12px;color:var(--text-sec);">${room.isPublic ? "🌐 Публичная комната" : "🔒 Закрытая комната"}</div>
          <div style="font-size:30px;font-weight:900;letter-spacing:5px;color:var(--gold);margin:4px 0;">${esc(room.code)}</div>
          <button class="chip" id="cr-copy">${crocodileState.copiedCode ? "✅ Скопировано!" : "📋 Скопировать код"}</button>
        </div>

        <button class="btn-outline" id="cr-show-qr" style="margin-bottom:12px;height:44px;">📱 Показать QR-код для входа</button>

        <div class="lux-card" style="margin-bottom:12px;">
          <div class="row-between" style="margin-bottom:8px;">
            <span class="section-label" style="margin:0;">Игроки</span>
            <span style="font-weight:900;color:${minOk ? "#4ade80" : "var(--gold)"};">${players.length}/2</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${order
              .map((pid) => {
                const p = room.players[pid];
                return `
                  <div class="row-between lobby-player-row" data-cr-lobby-pid="${esc(p.id)}" style="padding:8px 10px;border-radius:12px;background:rgba(255,255,255,0.03);border:1px solid var(--subtle-border);cursor:pointer;">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                      <img src="${avatarImgSrc(p)}" class="avatar-mini ${frameClassFor(p)}" style="width:34px;height:34px;" />
                      <span style="font-weight:800;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.name || "Игрок")}${p.id === myId ? " (Вы)" : ""}</span>
                      ${isFriendUserId(p.userId) ? `<span class="pill emerald" style="font-size:10px;padding:2px 7px;flex-shrink:0;">🤝 Друг</span>` : ""}
                    </div>
                    ${
                      p.isHost
                        ? `<span class="chip active" style="font-size:11px;padding:3px 8px;">👑 Хост</span>`
                        : isHost
                          ? `<button class="back-btn" data-cr-kick="${esc(p.id)}" style="width:32px;height:32px;font-size:14px;color:var(--crimson);border-color:rgba(229,57,53,0.4);">✕</button>`
                          : ""
                    }
                  </div>`;
              })
              .join("")}
          </div>
        </div>

        ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

        <div class="lux-card" style="margin-bottom:14px;${!isHost ? "opacity:0.72;" : ""}">
          <div class="row-between" style="margin-bottom:8px;">
            <span class="section-label" style="margin:0;">Настройки комнаты</span>
            ${!isHost ? `<span style="font-size:11px;color:var(--text-muted);">🔒 Только хост</span>` : ""}
          </div>
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button class="chip ${!room.manualWords ? "active" : ""}" id="cr-src-db" ${!isHost ? "disabled" : ""} style="flex:1;">📚 База слов</button>
            <button class="chip ${room.manualWords ? "active" : ""}" id="cr-src-man" ${!isHost ? "disabled" : ""} style="flex:1;">✍️ Свои слова</button>
          </div>
          ${
            !room.manualWords
              ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
                  ${diffOpts
                    .map(
                      (d) => `<button class="chip ${room.difficulty === d.id ? "active" : ""} cr-diff" data-diff="${d.id}" ${!isHost ? "disabled" : ""}>${d.label}</button>`
                    )
                    .join("")}
                </div>`
              : ""
          }
          <div style="font-size:12px;color:var(--text-sec);margin-bottom:6px;">Таймер (сек.):</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
            ${[45, 60, 90]
              .map(
                (sec) => `<button class="chip ${room.timerSec === sec ? "active" : ""} cr-tsec" data-sec="${sec}" ${!isHost ? "disabled" : ""}>${sec} сек</button>`
              )
              .join("")}
            <input class="lux-input" id="cr-custom-sec" type="number" min="15" max="300" value="${room.timerSec || 60}" ${!isHost ? "disabled" : ""} style="width:86px;height:36px;text-align:center;" />
          </div>

          <div style="height:1px;background:rgba(255,255,255,0.08);margin:10px 0;"></div>
          <div style="font-weight:800;font-size:13.5px;margin-bottom:8px;">🎭 Способ объяснения</div>
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button class="chip ${room.explainMode !== "words" ? "active" : ""}" id="cr-exp-gest" ${!isHost ? "disabled" : ""} style="flex:1;justify-content:center;">🙌 Жестами (430)</button>
            <button class="chip ${room.explainMode === "words" ? "active" : ""}" id="cr-exp-words" ${!isHost ? "disabled" : ""} style="flex:1;justify-content:center;">🗣️ Словами (456)</button>
          </div>
          <div class="row-between" style="gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-weight:800;font-size:13.5px;">➖ Снимать -1 балл за пропуск</div>
              <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">
                ${room.penaltyOnSkip ? "ON: пропуск снимает -1 (счёт может уйти в минус)" : "OFF: пропуск даёт 0 баллов"}
              </div>
            </div>
            <button class="toggle-switch ${room.penaltyOnSkip ? "on" : ""}" id="cr-toggle-pen" ${!isHost ? "disabled" : ""}><span class="toggle-knob"></span></button>
          </div>

          <div style="height:1px;background:rgba(255,255,255,0.08);margin:10px 0;"></div>
          <div class="row-between" style="gap:10px;">
            <div>
              <div style="font-weight:800;font-size:14px;">⚡ Показывать слова, пока есть время</div>
              <div style="font-size:12px;color:var(--text-sec);margin-top:2px;">
                ${room.multiWordMode ? "ON: после угаданного слова сразу выдаётся новое (из базы)" : "OFF: 1 слово за ход"}
              </div>
            </div>
            <button class="toggle-switch ${room.multiWordMode ? "on" : ""}" id="cr-toggle-multi" ${!isHost ? "disabled" : ""}><span class="toggle-knob"></span></button>
          </div>
          ${
            room.multiWordMode
              ? `<div style="margin-top:12px;padding-top:10px;border-top:1px dashed rgba(255,255,255,0.12);">
                   <div class="row-between" style="gap:10px;">
                     <div>
                       <div style="font-weight:800;font-size:13.5px;">⏱ Добавлять время за угаданное слово</div>
                       <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">
                         ${room.bonusTimeEnabled ? `ON: +${room.bonusTimeSec || 10} сек за каждое слово` : "OFF: таймер не продлевается"}
                       </div>
                     </div>
                     <button class="toggle-switch ${room.bonusTimeEnabled ? "on" : ""}" id="cr-toggle-bonus" ${!isHost ? "disabled" : ""}><span class="toggle-knob"></span></button>
                   </div>
                   ${
                     room.bonusTimeEnabled
                       ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;">
                            ${[5, 10, 15, 20, 30]
                              .map((s) => `<button class="chip ${(room.bonusTimeSec || 10) === s ? "active" : ""} cr-bsec" data-bsec="${s}" ${!isHost ? "disabled" : ""}>+${s}с</button>`)
                              .join("")}
                            <input class="lux-input" id="cr-custom-bsec" type="number" min="1" max="120" value="${room.bonusTimeSec || 10}" ${!isHost ? "disabled" : ""} style="width:82px;height:36px;text-align:center;" placeholder="сек" />
                          </div>`
                       : ""
                   }
                 </div>`
              : ""
          }
        </div>

        ${
          isHost
            ? `<button class="btn-gold" id="cr-start" ${!minOk ? "disabled style='opacity:0.45'" : ""}>🎬 Начать игру</button>`
            : `<div style="text-align:center;color:var(--text-sec);font-weight:700;padding:12px;">⏳ Ожидание запуска от хоста...</div>`
        }
      </div>
    `;

    app.querySelector("#cr-leave").onclick = () => {
      deps?.showExitConfirmModal?.(() => leaveCrocodileRoom());
    };
    app.querySelector("#cr-show-qr").onclick = () => deps?.openQrRoomModal?.(room.code, "crocodile");
    bindLobbyFriendsInvite(app, { code: room.code, mode: "crocodile" });
    app.querySelectorAll("[data-cr-lobby-pid]").forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest("[data-cr-kick]")) return;
        const p = room.players?.[row.dataset.crLobbyPid];
        if (p) openLobbyPlayerActionsModal(p);
      };
    });
    app.querySelectorAll("[data-cr-kick]").forEach((btn) => {
      btn.onclick = async () => {
        const tid = btn.dataset.crKick;
        if (!tid || !isHost || tid === room.hostId) return;
        const np = { ...(room.players || {}) };
        delete np[tid];
        const ts = Math.max(Date.now(), Number(room.updatedAt || 0) + 1);
        crocodileState.writeEpoch += 1;
        crocodileState.inFlightWrites += 1;
        crocodileState.room = { ...room, players: np, order: (room.order || []).filter((id) => id !== tid), updatedAt: ts };
        deps?.render?.();
        try {
          await fbReq("DELETE", `/rooms/crocodile_${room.code}/players/${tid}.json`);
          await fbReq("PUT", `/rooms/crocodile_${room.code}/updatedAt.json`, ts).catch(() => {});
        } catch {} finally {
          crocodileState.inFlightWrites = Math.max(0, crocodileState.inFlightWrites - 1);
        }
      };
    });
    app.querySelector("#cr-copy").onclick = async () => {
      try { await navigator.clipboard.writeText(room.code); } catch {}
      crocodileState.copiedCode = true;
      deps?.render?.();
      setTimeout(() => { crocodileState.copiedCode = false; deps?.render?.(); }, 1800);
    };
    if (isHost) {
      app.querySelector("#cr-src-db").onclick = () => patchCrocSettings(room, { manualWords: false });
      app.querySelector("#cr-src-man").onclick = () => patchCrocSettings(room, { manualWords: true, multiWordMode: false });
      app.querySelectorAll(".cr-diff").forEach((b) => {
        b.onclick = () => patchCrocSettings(room, { difficulty: b.dataset.diff });
      });
      app.querySelectorAll(".cr-tsec").forEach((b) => {
        b.onclick = () => patchCrocSettings(room, { timerSec: Number(b.dataset.sec) });
      });
      app.querySelector("#cr-custom-sec").onchange = (e) => {
        const v = Math.max(15, Math.min(300, Number(e.target.value) || 60));
        patchCrocSettings(room, { timerSec: v });
      };
      const expGest = app.querySelector("#cr-exp-gest");
      if (expGest) expGest.onclick = () => patchCrocSettings(room, { explainMode: "gestures" });
      const expWords = app.querySelector("#cr-exp-words");
      if (expWords) expWords.onclick = () => patchCrocSettings(room, { explainMode: "words" });
      const togPen = app.querySelector("#cr-toggle-pen");
      if (togPen) togPen.onclick = () => patchCrocSettings(room, { penaltyOnSkip: !room.penaltyOnSkip });
      const togMulti = app.querySelector("#cr-toggle-multi");
      if (togMulti) togMulti.onclick = () => {
        const nextM = !room.multiWordMode;
        patchCrocSettings(room, nextM ? { multiWordMode: true, manualWords: false } : { multiWordMode: false });
      };
      const togBonus = app.querySelector("#cr-toggle-bonus");
      if (togBonus) togBonus.onclick = () => {
        patchCrocSettings(room, { bonusTimeEnabled: !room.bonusTimeEnabled });
      };
      app.querySelectorAll(".cr-bsec").forEach((b) => {
        b.onclick = () => patchCrocSettings(room, { bonusTimeSec: Number(b.dataset.bsec) });
      });
      const customB = app.querySelector("#cr-custom-bsec");
      if (customB) customB.onchange = (e) => {
        const v = Math.max(1, Math.min(120, Number(e.target.value) || 10));
        patchCrocSettings(room, { bonusTimeSec: v });
      };
      app.querySelector("#cr-start").onclick = async () => {
        if (!minOk) return;
        await loadCrocodileDb();
        if (room.isPublic) unregisterPublicRoom("crocodile", room.code);
        deps?.playSfx?.("start");
        const next = nextTurnRoom({ ...room, round: 0, usedWords: [] }, 0);
        await putRoom(next);
      };
    }
    return;
  }

  if (room.phase === "PICK_WORD") {
    const isSetter = room.setterPlayerId === myId;
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="cr-leave">←</button>
          <div class="top-bar-title">🐊 Раунд ${room.round || 1}</div>
          <div style="width:38px"></div>
        </div>
        <div class="lux-card" style="text-align:center;">
          ${
            isSetter
              ? `<div style="font-size:16px;font-weight:900;color:var(--gold);margin-bottom:6px;">✍️ Загадайте слово для ${esc(activePlayer?.name || "")}</div>
                 <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:12px;">Только вы и показывающий увидите это слово!</div>
                 <input class="lux-input" id="cr-word-inp" placeholder="Слово или фраза..." value="${esc(crocodileState.wordDraft || "")}" style="margin-bottom:12px;text-align:center;" />
                 <button class="btn-gold" id="cr-word-send">✅ Отправить слово</button>`
              : `<div style="font-size:36px;margin-bottom:8px;">✍️</div>
                 <div style="font-size:16px;font-weight:800;">${esc(setterPlayer?.name || "Игрок")} придумывает слово для <span style="color:var(--gold);">${esc(activePlayer?.name || "")}</span>...</div>`
          }
        </div>
        ${isHost && !isSetter ? `<button class="btn-outline" id="cr-host-skip" style="margin-top:10px;border-color:rgba(245,158,11,0.55);color:#f59e0b;height:42px;font-size:13px;">⏭ Пропустить ход (если игрок пропал)</button>` : ""}
      </div>
    `;
    app.querySelector("#cr-leave").onclick = () => deps?.showExitConfirmModal?.(() => leaveCrocodileRoom());
    const hSkip = app.querySelector("#cr-host-skip");
    if (hSkip) hSkip.onclick = async () => {
      await loadCrocodileDb();
      putRoom(nextTurnRoom(room, (room.turnIdx || 0) + 1));
    };
    if (isSetter) {
      const wInp = app.querySelector("#cr-word-inp");
      if (wInp) wInp.oninput = (e) => { crocodileState.wordDraft = e.target.value; };
      app.querySelector("#cr-word-send").onclick = () => {
        const w = (app.querySelector("#cr-word-inp")?.value || "").trim();
        if (!w) { showTopToast("Введите слово!", "error"); return; }
        crocodileState.wordDraft = "";
        putRoom({ ...room, currentWord: w, phase: "READY", timerStartedAt: 0, timerBonusSec: 0, turnGuessedWords: [] });
      };
    }
    return;
  }

  if (room.phase === "READY") {
    const isActor = room.activePlayerId === myId;
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="cr-leave">←</button>
          <div class="top-bar-title">🐊 Раунд ${room.round || 1}</div>
          <div style="width:38px"></div>
        </div>
        <div class="lux-card" style="text-align:center;">
          ${
            isActor
              ? `<div style="font-size:13px;color:var(--text-sec);margin-bottom:6px;">${room.explainMode === "words" ? "Ваша очередь объяснять словами!" : "Ваша очередь показывать жестами!"}</div>
                 ${room.multiWordMode ? `<div style="margin-bottom:8px;"><span class="pill emerald">⚡ Марафон: слова подряд${room.bonusTimeEnabled ? ` (+${room.bonusTimeSec || 10}с за слово)` : ""}</span></div>` : ""}
                 <div style="padding:20px;border-radius:14px;background:rgba(212,175,55,0.1);border:1.5px solid var(--gold-border);margin-bottom:14px;">
                   <div style="font-size:26px;font-weight:900;color:var(--gold);">${esc(room.currentWord)}</div>
                   <div style="font-size:12px;color:var(--text-sec);margin-top:6px;">${room.explainMode === "words" ? "🗣️ Без однокоренных слов!" : "🙌 Без слов и звуков!"}</div>
                 </div>
                 ${!room.manualWords ? `<button class="chip" id="cr-reroll" style="margin-bottom:12px;">🔄 Другое слово</button>` : ""}
                 <button class="btn-gold" id="cr-start-timer">▶ Начать показ (${room.timerSec || 60} сек)</button>`
              : `<div style="font-size:40px;margin-bottom:8px;">🐊</div>
                 <div style="font-size:17px;font-weight:900;color:var(--gold);">Показывает: ${esc(activePlayer?.name || "")}</div>
                 <div style="font-size:13px;color:var(--text-sec);margin-top:6px;">Ждём, пока игрок нажмёт «Начать показ» на своём телефоне...</div>`
          }
        </div>
        ${isHost && !isActor ? `<button class="btn-outline" id="cr-host-skip" style="margin-top:10px;border-color:rgba(245,158,11,0.55);color:#f59e0b;height:42px;font-size:13px;">⏭ Пропустить ход (если игрок пропал)</button>` : ""}
      </div>
    `;
    app.querySelector("#cr-leave").onclick = () => deps?.showExitConfirmModal?.(() => leaveCrocodileRoom());
    const hSkipR = app.querySelector("#cr-host-skip");
    if (hSkipR) hSkipR.onclick = async () => {
      await loadCrocodileDb();
      putRoom(nextTurnRoom(room, (room.turnIdx || 0) + 1));
    };
    if (isActor) {
      const rr = app.querySelector("#cr-reroll");
      if (rr) rr.onclick = async () => {
        await loadCrocodileDb();
        const w = drawWord(crocodileState.db, room.difficulty, room.usedWords || [], room.explainMode || "gestures");
        putRoom({ ...room, currentWord: w, usedWords: [...(room.usedWords || []), w].slice(-250) });
      };
      app.querySelector("#cr-start-timer").onclick = () => {
        putRoom({ ...room, phase: "ACTING", timerStartedAt: Date.now(), timerBonusSec: 0, turnGuessedWords: [] });
      };
    }
    return;
  }

  if (room.phase === "ACTING") {
    const isActor = room.activePlayerId === myId;
    const totalSec = (room.timerSec || 60) + (room.timerBonusSec || 0);
    const endAt = (room.timerStartedAt || Date.now()) + totalSec * 1000;
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const m = Math.floor(left / 60);
    const s = left % 60;
    const multi = Boolean(room.multiWordMode);
    const isWordsMode = room.explainMode === "words";
    const penSkip = Boolean(room.penaltyOnSkip);
    const turnWords = Array.isArray(room.turnGuessedWords) ? room.turnGuessedWords : [];
    const myScore = Number(room.players?.[myId]?.score || 0);
    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="cr-leave">←</button>
          <div class="top-bar-title">${isWordsMode ? "🗣️ Объясняет" : "🐊 Показывает"}: ${esc(activePlayer?.name || "")}</div>
          <div style="width:38px"></div>
        </div>
        <div class="lux-card" style="text-align:center;overflow:visible;padding:18px 10px;">
          ${multi ? `<div style="margin-bottom:4px;"><span class="pill emerald">⚡ Отгадано за ход: ${turnWords.length}${isActor ? ` • Счёт: ${myScore}` : ""}${room.bonusTimeEnabled ? ` • +${room.bonusTimeSec || 10}с` : ""}</span></div>` : ""}
          <div id="croc-timer-val" data-end-at="${endAt}" style="font-size:44px;font-weight:900;color:var(--gold);letter-spacing:2px;margin:2px 0;">${m}:${String(s).padStart(2, "0")}</div>
          <div id="croc-timeup-badge" style="display:${left === 0 ? "block" : "none"};color:#ff6b6b;font-weight:800;margin-bottom:6px;">⏰ Время вышло!</div>
          ${
            isActor
              ? `<div class="croc-swipe-stage" id="cr-swipe-stage">
                   <div class="croc-swipe-hint-left ${penSkip ? "" : "neutral"}">← ⏭<br/>${penSkip ? "-1" : "0"}</div>
                   <div class="croc-word-circle" id="cr-word-circle">
                     <div class="croc-mode-tag">${isWordsMode ? "🗣️ СЛОВАМИ" : "🙌 ЖЕСТАМИ"}</div>
                     <div class="croc-word-text">${esc(room.currentWord)}</div>
                   </div>
                   <div class="croc-swipe-hint-right">✅ →<br/>+1</div>
                 </div>
                 <div style="font-size:12px;color:var(--text-sec);margin-bottom:10px;">
                   ← Тяни влево: пропуск (${penSkip ? "-1" : "0"}) · Вправо: отгадали (+1) →
                 </div>
                 ${multi ? `<button class="btn-outline crimson" id="cr-fail" style="width:100%;height:42px;font-size:13.5px;">⏹ Завершить ход</button>` : ""}`
              : `<div style="font-size:16px;font-weight:800;margin-top:8px;">${isWordsMode ? "🗣️" : "🤫"} ${esc(activePlayer?.name || "")} ${isWordsMode ? "объясняет словами!" : "показывает жестами!"}</div>
                 <div style="font-size:13px;color:var(--text-sec);margin-top:4px;">Угадывайте слово вслух!</div>`
          }
        </div>
        ${isHost && !isActor ? `<button class="btn-outline" id="cr-host-skip" style="margin-top:10px;border-color:rgba(245,158,11,0.55);color:#f59e0b;height:42px;font-size:13px;">⏭ Завершить ход (если игрок пропал)</button>` : ""}
      </div>
    `;
    app.querySelector("#cr-leave").onclick = () => deps?.showExitConfirmModal?.(() => leaveCrocodileRoom());
    const hSkipA = app.querySelector("#cr-host-skip");
    if (hSkipA) hSkipA.onclick = () => {
      putRoom({ ...room, lastGuessed: multi ? turnWords.length > 0 : false, phase: "ROUND_END" });
    };
    if (isActor) {
      const handleOnRight = async () => {
        const nextPlayers = { ...(room.players || {}) };
        if (nextPlayers[myId]) {
          nextPlayers[myId] = { ...nextPlayers[myId], score: Number(nextPlayers[myId].score || 0) + 1 };
        }
        deps?.playSfx?.("win");
        if (multi) {
          await loadCrocodileDb();
          const nextGuessed = [...turnWords, room.currentWord];
          const addSec = room.bonusTimeEnabled ? Number(room.bonusTimeSec || 10) : 0;
          const nextBonus = Number(room.timerBonusSec || 0) + addSec;
          if (addSec > 0) showTopToast(`⏱ +${addSec} сек!`, "emerald");
          const newLeft = Math.max(0, Math.ceil(((room.timerStartedAt || Date.now()) + ((room.timerSec || 60) + nextBonus) * 1000 - Date.now()) / 1000));
          if (newLeft <= 0) {
            putRoom({ ...room, players: nextPlayers, turnGuessedWords: nextGuessed, timerBonusSec: nextBonus, lastGuessed: true, phase: "ROUND_END" });
          } else {
            const nextW = drawWord(crocodileState.db, room.difficulty, room.usedWords || [], room.explainMode || "gestures");
            putRoom({
              ...room,
              players: nextPlayers,
              turnGuessedWords: nextGuessed,
              timerBonusSec: nextBonus,
              currentWord: nextW,
              usedWords: [...(room.usedWords || []), nextW].slice(-250),
            });
          }
        } else {
          putRoom({ ...room, players: nextPlayers, lastGuessed: true, phase: "ROUND_END" });
        }
      };
      const handleOnLeft = async () => {
        const nextPlayers = { ...(room.players || {}) };
        if (penSkip && nextPlayers[myId]) {
          nextPlayers[myId] = { ...nextPlayers[myId], score: Number(nextPlayers[myId].score || 0) - 1 };
        }
        if (multi) {
          await loadCrocodileDb();
          const newLeft = Math.max(0, Math.ceil(((room.timerStartedAt || Date.now()) + ((room.timerSec || 60) + Number(room.timerBonusSec || 0)) * 1000 - Date.now()) / 1000));
          if (newLeft <= 0) {
            putRoom({ ...room, players: nextPlayers, lastGuessed: turnWords.length > 0, phase: "ROUND_END" });
          } else {
            const nextW = drawWord(crocodileState.db, room.difficulty, room.usedWords || [], room.explainMode || "gestures");
            putRoom({ ...room, players: nextPlayers, currentWord: nextW, usedWords: [...(room.usedWords || []), nextW].slice(-250) });
          }
        } else {
          putRoom({ ...room, players: nextPlayers, lastGuessed: false, phase: "ROUND_END" });
        }
      };
      bindCrocSwipeCircle(app.querySelector("#cr-word-circle"), app.querySelector("#cr-swipe-stage"), {
        penaltyOnSkip: penSkip,
        onRight: handleOnRight,
        onLeft: handleOnLeft,
      });
      const failBtn = app.querySelector("#cr-fail");
      if (failBtn) failBtn.onclick = () => {
        putRoom({ ...room, lastGuessed: multi ? turnWords.length > 0 : false, phase: "ROUND_END" });
      };
    }
    return;
  }

  // ROUND_END or FINISHED
  const sorted = [...players].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
  const isFinished = room.phase === "FINISHED";
  const roundWords = Array.isArray(room.turnGuessedWords) ? room.turnGuessedWords : [];
  app.innerHTML = `
    <div class="screen">
      <div class="top-bar">
        <button class="back-btn" id="cr-leave">←</button>
        <div class="top-bar-title">🐊 ${isFinished ? "Итоги игры" : "Раунд завершён"}</div>
        <div style="width:38px"></div>
      </div>
      <div class="lux-card" style="text-align:center;margin-bottom:12px;">
        ${
          isFinished
            ? `<div style="font-size:40px;">🏆</div>
               <div style="font-size:20px;font-weight:900;color:var(--gold);">Победитель: ${esc(sorted[0]?.name || "")}</div>`
            : room.multiWordMode
              ? `<div style="font-size:15px;font-weight:900;color:${roundWords.length ? "#4ade80" : "#ff8a80"};">
                   ${roundWords.length ? `⚡ За ход отгадано: ${roundWords.length}` : "❌ Ни одного слова не отгадано"}
                 </div>
                 ${roundWords.length ? `<div style="font-size:13px;color:var(--gold);font-weight:700;margin-top:8px;line-height:1.45;">${roundWords.map(esc).join(" • ")}</div>` : ""}
                 <div style="font-size:12px;color:var(--text-sec);margin-top:6px;">Последнее слово: ${esc(room.currentWord)}</div>`
              : `<div style="font-size:14px;font-weight:800;color:${room.lastGuessed ? "#4ade80" : "#ff8a80"};">${room.lastGuessed ? "✅ Угадали!" : "❌ Не угадали"}</div>
                 <div style="font-size:24px;font-weight:900;color:var(--gold);margin-top:6px;">${esc(room.currentWord)}</div>`
        }
      </div>
      <div class="lux-card" style="margin-bottom:14px;">
        <div class="section-label">Таблица очков</div>
        ${sorted
          .map(
            (p, i) => `
          <div class="row-between" style="padding:8px 4px;border-bottom:1px solid rgba(255,255,255,0.06);">
            <span style="font-weight:800;">${i === 0 ? "👑 " : `${i + 1}. `}${esc(p.name)}</span>
            <span style="font-weight:900;color:var(--gold);">${p.score || 0} очк.</span>
          </div>`
          )
          .join("")}
      </div>
      ${
        !isFinished
          ? (isHost || room.activePlayerId === myId
              ? `<div style="display:flex;flex-direction:column;gap:8px;">
                   <button class="btn-gold" id="cr-next">➡️ Следующий раунд</button>
                   ${isHost ? `<button class="btn-outline" id="cr-finish">🏁 Завершить игру</button>` : ""}
                 </div>`
              : `<div style="text-align:center;color:var(--text-sec);">⏳ Ожидание следующего раунда...</div>`)
          : (isHost ? `<button class="btn-gold" id="cr-lobby">🔄 Вернуться в лобби</button>` : `<div style="text-align:center;color:var(--text-sec);">Ожидание хоста...</div>`)
      }
    </div>
  `;
  app.querySelector("#cr-leave").onclick = () => leaveCrocodileRoom();
  const nextBtn = app.querySelector("#cr-next");
  if (nextBtn) nextBtn.onclick = async () => {
    await loadCrocodileDb();
    await putRoom(nextTurnRoom(room, (room.turnIdx || 0) + 1));
  };
  const finBtn = app.querySelector("#cr-finish");
  if (finBtn) finBtn.onclick = () => putRoom({ ...room, phase: "FINISHED" });
  const lobBtn = app.querySelector("#cr-lobby");
  if (lobBtn) lobBtn.onclick = () => {
    const resetPlayers = {};
    for (const [k, v] of Object.entries(room.players || {})) {
      resetPlayers[k] = { ...v, score: 0 };
    }
    if (room.isPublic) {
      registerPublicRoom({ mode: "crocodile", code: room.code, name: room.roomName || room.code, players: Object.keys(resetPlayers).length });
    }
    putRoom({ ...room, players: resetPlayers, phase: "LOBBY", round: 0, currentWord: "", timerStartedAt: 0 });
  };
}

export async function crocodileAdminBotStep(botIds, manual = false) {
  const r = crocodileState.room;
  if (!r) return null;
  const botSet = new Set(botIds || []);
  if (r.phase === "PICK_WORD" && botSet.has(r.setterPlayerId)) {
    const db = crocodileState.db;
    const lvl = r.difficulty || "all";
    const pool = lvl === "all"
      ? [...(db?.levels?.easy || []), ...(db?.levels?.medium || []), ...(db?.levels?.hard || [])]
      : (db?.levels?.[lvl] || []);
    const used = new Set(r.usedWords || []);
    const avail = pool.filter((w) => !used.has(w));
    const word = (avail.length ? avail : (pool.length ? pool : ["Космонавт", "Пингвин", "Блендер"]))[Math.floor(Math.random() * (avail.length || pool.length || 3))];
    await putRoom({
      ...r,
      currentWord: word,
      usedWords: [...(r.usedWords || []), word],
      phase: "READY",
      timerBonusSec: 0,
      turnGuessedWords: [],
    });
    return `🤖 ${r.players?.[r.setterPlayerId]?.name} загадал слово`;
  }
  if (r.phase === "READY" && botSet.has(r.activePlayerId)) {
    await putRoom({ ...r, phase: "ACTING", timerStartedAt: Date.now(), timerBonusSec: 0, turnGuessedWords: [] });
    return `🤖 ${r.players?.[r.activePlayerId]?.name} начал показ`;
  }
  if (r.phase === "ACTING" && botSet.has(r.activePlayerId) && manual) {
    const updatedPlayers = { ...(r.players || {}) };
    const ap = updatedPlayers[r.activePlayerId];
    if (ap) updatedPlayers[r.activePlayerId] = { ...ap, score: (ap.score || 0) + 1 };
    const nextRoom = nextTurnRoom(
      { ...r, lastGuessed: true, lastGuesserName: "Бот", turnGuessedWords: [...(r.turnGuessedWords || []), r.currentWord] },
      (r.turnIdx || 0) + 1,
      updatedPlayers
    );
    await putRoom(nextRoom);
    return `🤖 ${ap?.name} завершил показ (+1 очко)`;
  }
  return null;
}
