// Игра «Активити» - Поле со случайными цветами, командный и круговой режимы, 6-цветные карточки 3/4/5,
// открытый раунд, встроенный холст (16 цветов + ластик + отмена) с синхронизацией, режим наблюдателя.
import { tr } from "./i18n.js?v=88";
import { openRoomPrivacyChoiceModal, openPublicRoomsModal, registerPublicRoom, unregisterPublicRoom, saveActiveRoomSession, markActiveRoomManualLeave, clearActiveRoomSession, copyTextSafe, readClipboardSafe } from "./public_rooms.js?v=156";
import {
  getCurrentUser,
  avatarImgSrc,
  frameClassFor,
  grantXpAndAchievements,
  showTopToast,
} from "./profile.js?v=156";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const SLOT_COLORS = ["yellow", "cyan", "pink", "green", "blue", "orange"];
const SLOT_META = {
  yellow: { bg: "#ffdf00", fg: "#1e1b08", icon: "✏️", type: "draw", label: "Рисовать" },
  cyan:   { bg: "#00a8e8", fg: "#ffffff", icon: "💬", type: "explain", label: "Объяснять" },
  pink:   { bg: "#eb1c74", fg: "#ffffff", icon: "🎭", type: "mime", label: "Показывать" },
  green:  { bg: "#49a835", fg: "#ffffff", icon: "✏️", type: "draw", label: "Рисовать" },
  blue:   { bg: "#2c52b5", fg: "#ffffff", icon: "💬", type: "explain", label: "Объяснять" },
  orange: { bg: "#f26313", fg: "#ffffff", icon: "🎭", type: "mime", label: "Показывать" },
  white:  { bg: "#ffffff", fg: "#111827", icon: "⬅️", type: "any", label: "Старт (любой)" },
  finish: { bg: "#111827", fg: "#ffffff", icon: "🏁", type: "finish", label: "Финиш" },
};

const TEAM_DEFS = [
  { id: "team_0", name: "Красные", color: "#cc1d1d", emoji: "🔴" },
  { id: "team_1", name: "Синие", color: "#1d5ed6", emoji: "🔵" },
  { id: "team_2", name: "Зелёные", color: "#1f9938", emoji: "🟢" },
  { id: "team_3", name: "Жёлтые", color: "#f5be0b", emoji: "🟡" },
];

const PAWN_COLORS = ["#cc1d1d", "#1d5ed6", "#1f9938", "#f5be0b", "#ece8df", "#8b35d6", "#eb1c74", "#00a8e8", "#f26313", "#14b8a6"];

let _act3DHost = null;
let _act3DInst = null;
let _act3DCallback = null;

function disposeActivity3D() {
  if (_act3DInst) {
    try { _act3DInst.dispose(); } catch {}
    _act3DInst = null;
  }
  if (_act3DHost) {
    _act3DHost.remove();
    _act3DHost = null;
  }
  _act3DCallback = null;
}

function mountOrUpdateActivity3D(slotEl, data, onTap) {
  _act3DCallback = onTap;
  if (!slotEl || !window.Variety3D) return;
  if (!_act3DHost) {
    _act3DHost = document.createElement("div");
    _act3DHost.style.cssText = "width:100%;height:430px;border-radius:18px;overflow:hidden;border:2px solid #d92020;box-shadow:0 12px 32px rgba(0,0,0,0.42);";
  }
  slotEl.innerHTML = "";
  slotEl.appendChild(_act3DHost);
  if (!_act3DInst) {
    _act3DInst = window.Variety3D.mountActivityBoard3D(_act3DHost, data, (payload) => {
      _act3DCallback?.(payload);
    });
  } else {
    _act3DInst.update(data);
  }
}

const DRAW_PALETTE = [
  "#111827", "#6b7280", "#ffffff", "#ef4444",
  "#f97316", "#eab308", "#84cc16", "#22c55e",
  "#14b8a6", "#06b6d4", "#3b82f6", "#6366f1",
  "#a855f7", "#ec4899", "#92400e", "#fcd34d",
];

export const activityState = {
  db: null,
  room: null,
  myId: "",
  isSpectator: false,
  error: "",
  loading: false,
  joinCode: "",
  copiedCode: false,
  pollTimer: null,
  canvasPollTimer: null,
  tickTimer: null,
  inFlightWrites: 0,
  writeEpoch: 0,
  awardedRoundKey: "",
  // Local drawing state
  strokes: [],
  brushColor: "#111827",
  brushSize: 0.011,
  isEraser: false,
  lastCanvasSyncKey: "",
};

let deps = null;
export function initActivityModule(d) {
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

function genId(prefix = "a_") {
  return prefix + Math.random().toString(36).slice(2, 10);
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

export async function loadActivityDb() {
  if (activityState.db) return activityState.db;
  const res = await fetch("assets/activity_cards.json?v=88");
  if (!res.ok) throw new Error("Не удалось загрузить базу карточек Активити");
  activityState.db = await res.json();
  return activityState.db;
}

function generateRandomBoard(trackLength) {
  const len = Math.max(10, Math.min(100, Number(trackLength) || 30));
  const board = ["white"];
  let prev = "";
  for (let i = 1; i < len; i++) {
    const candidates = SLOT_COLORS.filter((c) => c !== prev);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    board.push(pick);
    prev = pick;
  }
  board.push("finish");
  return board;
}

function drawActivityCard(db, points, usedIds = []) {
  const deck = db?.decks?.[String(points)] || [];
  const usedSet = new Set(usedIds || []);
  const fresh = deck.filter((c) => !usedSet.has(c.id));
  const src = fresh.length ? fresh : deck;
  if (!src.length) return null;
  return src[Math.floor(Math.random() * src.length)];
}

export function stopActivityPoll() {
  if (activityState.pollTimer) { clearInterval(activityState.pollTimer); activityState.pollTimer = null; }
  if (activityState.canvasPollTimer) { clearInterval(activityState.canvasPollTimer); activityState.canvasPollTimer = null; }
  if (activityState.tickTimer) { clearInterval(activityState.tickTimer); activityState.tickTimer = null; }
}

function ensureTickTimer() {
  if (activityState.tickTimer) return;
  activityState.tickTimer = setInterval(() => {
    const remEl = document.getElementById("act-timer-val");
    if (!remEl) return;
    const endAt = Number(remEl.dataset.endAt || 0);
    if (!endAt) return;
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const m = Math.floor(left / 60);
    const s = left % 60;
    remEl.textContent = `${m}:${String(s).padStart(2, "0")}`;
    if (left <= 10) remEl.style.color = "#ff6b6b";
    if (left === 0 && remEl.dataset.expired !== "1") {
      remEl.dataset.expired = "1";
      deps?.playSfx?.("lose");
      const badge = document.getElementById("act-timeup-badge");
      if (badge) badge.style.display = "block";
    }
  }, 250);
}

function checkActivityFinishXp(data) {
  if (!data) return;
  if (data.phase === "LOBBY") {
    activityState.awardedRoundKey = "";
    return;
  }
  if (data.phase === "FINISHED" && !activityState.isSpectator) {
    const key = `act_${data.code}_${data.round || 0}_${data.winnerPawnId || ""}_${data.timerStartedAt || 0}`;
    if (activityState.awardedRoundKey !== key) {
      activityState.awardedRoundKey = key;
      const me = data.players?.[activityState.myId];
      const myPawnId = data.circularMode ? activityState.myId : `team_${me?.teamIdx ?? 0}`;
      const won = Boolean(data.winnerPawnId && data.winnerPawnId === myPawnId);
      grantXpAndAchievements(won ? 60 : 20, { total_games: 1 }, true);
    }
  }
}

async function putRoom(room) {
  const ts = Math.max(Date.now(), Number(activityState.room?.updatedAt || 0) + 1);
  const stamped = { ...room, updatedAt: ts };
  activityState.writeEpoch += 1;
  activityState.inFlightWrites += 1;
  activityState.room = stamped;
  checkActivityFinishXp(stamped);
  deps?.render?.();
  try {
    await fbReq("PUT", `/rooms/activity_${stamped.code}.json`, stamped);
  } finally {
    activityState.inFlightWrites = Math.max(0, activityState.inFlightWrites - 1);
  }
}

async function syncStrokesToFirebase(code, strokes) {
  try {
    await fbReq("PUT", `/rooms/activity_${code}_canvas.json`, { strokes, updatedAt: Date.now() });
  } catch {}
}

let _actPollBusy = false;

function startPoll(code) {
  stopActivityPoll();
  ensureTickTimer();
  _actPollBusy = false;
  activityState.pollTimer = setInterval(async () => {
    if (_actPollBusy || activityState.inFlightWrites > 0) return;
    if (deps?.getRoute && deps.getRoute() !== "activity_room") {
      stopActivityPoll();
      return;
    }
    _actPollBusy = true;
    const startEpoch = activityState.writeEpoch;
    try {
      const data = await fbReq("GET", `/rooms/activity_${code}.json`);
      if (activityState.inFlightWrites > 0 || activityState.writeEpoch !== startEpoch) return;
      if (!data) {
        activityState.error = tr("Комната была закрыта", "Room was closed");
        stopActivityPoll();
        clearActiveRoomSession("activity", code);
        disposeActivity3D();
        activityState.room = null;
        deps?.goTo?.("activity_hub");
        return;
      }
      if (!activityState.isSpectator && activityState.myId && activityState.myId !== data.hostId && !data.players?.[activityState.myId]) {
        activityState.error = "Вы были исключены из комнаты организатором.";
        stopActivityPoll();
        clearActiveRoomSession("activity", code);
        disposeActivity3D();
        activityState.room = null;
        deps?.goTo?.("activity_hub");
        return;
      }
      if (activityState.room && Number(data.updatedAt || 0) < Number(activityState.room.updatedAt || 0)) return;
      if (JSON.stringify(data) !== JSON.stringify(activityState.room)) {
        const prevRound = activityState.room?.round;
        const prevPhase = activityState.room?.phase;
        if (prevPhase && prevPhase !== "LOBBY" && data.phase === "LOBBY") {
          disposeActivity3D();
        }
        activityState.room = data;
        if (data.round !== prevRound || (prevPhase !== "PERFORMING" && data.phase === "PERFORMING")) {
          activityState.strokes = [];
        }
        checkActivityFinishXp(data);
        deps?.render?.();
      }
    } catch {} finally {
      _actPollBusy = false;
    }
  }, 1400);

  // Live canvas polling for non-actors & spectators during drawing
  activityState.canvasPollTimer = setInterval(async () => {
    const r = activityState.room;
    if (!r || r.phase !== "PERFORMING" || !r.drawInApp) return;
    const slot = getActiveSlot(r);
    if (!slot || slot.type !== "draw") return;
    if (!activityState.isSpectator && r.activePlayerId === activityState.myId) return;
    try {
      const cdata = await fbReq("GET", `/rooms/activity_${code}_canvas.json`);
      const remoteStrokes = Array.isArray(cdata?.strokes) ? cdata.strokes : [];
      const key = `${cdata?.updatedAt || 0}_${remoteStrokes.length}`;
      if (key !== activityState.lastCanvasSyncKey) {
        activityState.lastCanvasSyncKey = key;
        activityState.strokes = remoteStrokes;
        redrawCanvasOnDom();
      }
    } catch {}
  }, 650);
}

function getActiveSlot(room) {
  if (!room?.currentCard?.slots) return null;
  return room.currentCard.slots.find((s) => s.color === room.selectedColor) || null;
}

function getCurrentPawn(room) {
  const pawns = room?.pawns || [];
  return pawns.find((p) => p.id === room.activePawnId) || pawns[0] || null;
}

export async function createActivityRoom(isPublic = false, opts = {}) {
  activityState.loading = true;
  activityState.error = "";
  deps?.render?.();
  try {
    await loadActivityDb();
    const user = getCurrentUser();
    const name = user?.nick || deps?.getPlayerName?.() || "Ведущий";
    const code = genCode();
    const myId = genId("a_");
    const s = opts.settings || {};
    const tCount = Math.max(2, Math.min(4, Number(s.activityTeamCount || 2)));
    const players = {
      [myId]: {
        id: myId,
        name,
        isHost: true,
        teamIdx: 0,
        userId: String(user?.id || ""),
        avatarType: user?.avatarType || "default",
        avatarValue: user?.avatarValue || "real_01.jpg",
        selectedFrame: user?.selectedFrame || "default",
      },
    };
    const order = [myId];
    if (Array.isArray(opts.seedPlayers)) {
      let idx = 1;
      for (const sp of opts.seedPlayers) {
        const suid = String(sp.userId || sp.id || "");
        if (!suid || suid === String(user?.id || "")) continue;
        const spid = genId("a_");
        players[spid] = {
          id: spid,
          name: sp.name || "Игрок",
          isHost: false,
          isBot: Boolean(sp.isBot),
          teamIdx: idx % tCount,
          userId: suid,
          avatarType: sp.avatarType || "default",
          avatarValue: sp.avatarValue || "real_01.jpg",
          selectedFrame: sp.selectedFrame || "default",
        };
        order.push(spid);
        idx += 1;
      }
    }
    const room = {
      code,
      hostId: myId,
      roomName: `Активити - ${name}`,
      isPublic: !!isPublic,
      phase: "LOBBY",
      circularMode: opts.category === "circle",
      teamCount: tCount,
      trackLength: Number(s.activityTrackLen || 30),
      timerSec: Number(s.activityTimerSec || 60),
      drawInApp: s.activityDrawInApp !== false,
      boardColors: [],
      pawns: [],
      round: 0,
      turnIdx: 0,
      order,
      activePlayerId: myId,
      activePawnId: "team_0",
      guessingLabel: "",
      chosenPoints: 0,
      currentCard: null,
      selectedColor: "",
      usedCardIds: [],
      timerStartedAt: 0,
      lastResult: null,
      winnerPawnId: "",
      players,
      spectators: {},
      updatedAt: Date.now(),
    };
    activityState.myId = myId;
    activityState.isSpectator = false;
    activityState.strokes = [];
    await putRoom(room);
    if (isPublic) {
      registerPublicRoom({ mode: "activity", code, name: room.roomName, players: Object.keys(players).length });
    }
    saveActiveRoomSession({ mode: "activity", code, myId, isSpectator: false });
    startPoll(code);
    deps?.goTo?.("activity_room");
    if (opts.autoStart) {
      const pCount = Object.keys(players).length;
      const minNeed = room.circularMode ? 3 : Math.max(4, tCount * 2);
      if (pCount >= minNeed) {
        const boardColors = generateRandomBoard(room.trackLength);
        const pawns = room.circularMode
          ? order.map((pid, idx) => ({
              id: pid,
              name: room.players[pid]?.name || `Игрок ${idx + 1}`,
              color: PAWN_COLORS[idx % PAWN_COLORS.length],
              pos: 0,
            }))
          : TEAM_DEFS.slice(0, tCount).map((td) => ({
              id: td.id,
              name: td.name,
              color: td.color,
              pos: 0,
            }));
        deps?.playSfx?.("start");
        activityState.strokes = [];
        syncStrokesToFirebase(room.code, []);
        const next = buildTurnState({ ...room, boardColors, pawns, round: 0, usedCardIds: [], discardHistory: [], winnerPawnId: "" }, 0, pawns);
        await putRoom(next);
      }
    }
    return code;
  } catch (e) {
    activityState.error = e.message || "Ошибка создания комнаты";
    return "";
  } finally {
    activityState.loading = false;
    deps?.render?.();
  }
}
const createRoom = createActivityRoom;

export async function joinActivityByCode(rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (code.length < 4) {
    activityState.error = tr("Введите код комнаты", "Enter room code");
    deps?.render?.();
    return false;
  }
  activityState.loading = true;
  activityState.error = "";
  deps?.render?.();
  try {
    await loadActivityDb();
    const data = await fbReq("GET", `/rooms/activity_${code}.json`);
    if (!data) throw new Error(tr("Комната не найдена", "Room not found"));
    if (data.phase === "FINISHED") throw new Error(tr("Игра уже завершена", "Game already finished"));

    const user = getCurrentUser();
    const name = user?.nick || deps?.getPlayerName?.() || "Игрок";

    if (data.phase !== "LOBBY") {
      // Сначала проверяем, был ли игрок уже в этой партии по userId -> возвращаем на своё место!
      const myUid = String(user?.id || "");
      const existingPlayer = myUid
        ? Object.values(data.players || {}).find((p) => p && String(p.userId || "") === myUid)
        : null;
      if (existingPlayer && existingPlayer.id) {
        activityState.myId = existingPlayer.id;
        activityState.isSpectator = false;
        activityState.strokes = [];
        activityState.room = data;
        saveActiveRoomSession({ mode: "activity", code, myId: existingPlayer.id, isSpectator: false, autoResume: true });
        startPoll(code);
        deps?.goTo?.("activity_room");
        showTopToast("🔄 Вы вошли в игру!", "emerald");
        return true;
      }
      // Join as Spectator using targeted PUT (never clobber live game room!)
      const specId = genId("spec_");
      const specObj = { id: specId, name };
      activityState.myId = specId;
      activityState.isSpectator = true;
      activityState.strokes = [];
      await fbReq("PUT", `/rooms/activity_${code}/spectators/${specId}.json`, specObj);
      activityState.room = { ...data, spectators: { ...(data.spectators || {}), [specId]: specObj } };
      saveActiveRoomSession({ mode: "activity", code, myId: specId, isSpectator: true, autoResume: true });
      startPoll(code);
      deps?.goTo?.("activity_room");
      showTopToast("👁 Вы вошли как наблюдатель", "info");
      return true;
    }

    const myUidLobby = String(user?.id || "");
    const existingInLobby = myUidLobby
      ? Object.values(data.players || {}).find((p) => p && String(p.userId || "") === myUidLobby)
      : null;
    if (existingInLobby && existingInLobby.id) {
      activityState.myId = existingInLobby.id;
      activityState.isSpectator = false;
      activityState.strokes = [];
      activityState.room = data;
      saveActiveRoomSession({ mode: "activity", code, myId: existingInLobby.id, isSpectator: false });
      startPoll(code);
      deps?.goTo?.("activity_room");
      return true;
    }

    const myId = genId("a_");
    const players = { ...(data.players || {}) };
    const existingList = Object.values(players);
    const tCount = Math.max(2, Math.min(4, Number(data.teamCount || 2)));
    // Auto-assign to team with fewest players
    let bestTeam = 0;
    let bestCnt = 999;
    for (let t = 0; t < tCount; t++) {
      const cnt = existingList.filter((p) => (p.teamIdx || 0) === t).length;
      if (cnt < bestCnt) { bestCnt = cnt; bestTeam = t; }
    }
    const me = {
      id: myId,
      name,
      isHost: false,
      teamIdx: bestTeam,
      userId: String(user?.id || ""),
      avatarType: user?.avatarType || "default",
      avatarValue: user?.avatarValue || "real_01.jpg",
      selectedFrame: user?.selectedFrame || "default",
    };
    players[myId] = me;
    const order = [...(data.order || Object.keys(data.players || {})), myId];
    activityState.myId = myId;
    activityState.isSpectator = false;
    activityState.strokes = [];
    const ts = Math.max(Date.now(), Number(data.updatedAt || 0) + 1);
    await fbReq("PUT", `/rooms/activity_${code}/players/${myId}.json`, me);
    await fbReq("PATCH", `/rooms/activity_${code}.json`, { order, updatedAt: ts }).catch(() => {});
    activityState.room = { ...data, players, order, updatedAt: ts };
    if (data.isPublic) {
      registerPublicRoom({ mode: "activity", code, name: data.roomName || code, players: Object.keys(players).length });
    }
    saveActiveRoomSession({ mode: "activity", code, myId, isSpectator: false });
    startPoll(code);
    deps?.goTo?.("activity_room");
    return true;
  } catch (e) {
    activityState.error = e.message || "Ошибка входа";
    showTopToast(activityState.error, "crimson");
    return false;
  } finally {
    activityState.loading = false;
    deps?.render?.();
  }
}

export async function resumeActivityRoom(rawCode, savedMyId, savedIsSpec = false) {
  const code = String(rawCode || "").trim().toUpperCase();
  const pid = String(savedMyId || "");
  if (code.length < 4 || !pid) return false;
  try {
    await loadActivityDb();
    const existing = await fbReq("GET", `/rooms/activity_${code}.json`);
    if (!existing) return false;
    const isSpec = Boolean(savedIsSpec) || pid.startsWith("spec_");
    let resolvedId = pid;
    if (isSpec) {
      if (existing.phase === "FINISHED") return false;
    } else if (!existing.players?.[pid] && existing.hostId !== pid) {
      const uid = String(getCurrentUser()?.id || "");
      const byUid = uid ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === uid) : null;
      if (byUid) resolvedId = byUid.id;
      else return false;
    }
    activityState.myId = resolvedId;
    activityState.isSpectator = isSpec;
    activityState.strokes = [];
    activityState.room = existing;
    if (!isSpec && existing.isPublic && existing.hostId === pid && existing.phase !== "FINISHED") {
      registerPublicRoom({ mode: "activity", code, name: existing.roomName || "Активити", players: Object.keys(existing.players || {}).length });
    }
    startPoll(code);
    deps?.goTo?.("activity_room");
    return true;
  } catch {
    return false;
  }
}

export async function leaveActivityRoom() {
  stopActivityPoll();
  disposeActivity3D();
  const room = activityState.room;
  const myId = activityState.myId;
  const wasSpec = activityState.isSpectator;
  const isActiveGame = Boolean(room && room.phase && room.phase !== "LOBBY" && room.phase !== "FINISHED");
  activityState.room = null;
  activityState.myId = "";
  activityState.isSpectator = false;
  activityState.strokes = [];
  if (isActiveGame && !wasSpec && room && myId) {
    markActiveRoomManualLeave("activity", room.code);
    deps?.goTo?.("activity_hub");
    return;
  }
  clearActiveRoomSession("activity", room?.code || "");
  if (room && myId) {
    try {
      if (wasSpec) {
        await fbReq("DELETE", `/rooms/activity_${room.code}/spectators/${myId}.json`);
      } else {
        const latest = (await fbReq("GET", `/rooms/activity_${room.code}.json`).catch(() => null)) || room;
        const players = { ...(latest.players || {}) };
        delete players[myId];
        const rem = Object.keys(players);
        if (rem.length === 0) {
          await fbReq("DELETE", `/rooms/activity_${room.code}.json`);
          await fbReq("DELETE", `/rooms/activity_${room.code}_canvas.json`);
          if (latest.isPublic) unregisterPublicRoom("activity", room.code);
        } else {
          let hostId = latest.hostId;
          if (hostId === myId) {
            hostId = rem[0];
            players[hostId] = { ...players[hostId], isHost: true };
          }
          const order = (latest.order || rem).filter((id) => id !== myId && players[id]);
          let updated = { ...latest, hostId, players, order, updatedAt: Math.max(Date.now(), Number(latest.updatedAt || 0) + 1) };
          if (
            latest.activePlayerId === myId &&
            (latest.phase === "PICK_CARD" || latest.phase === "READY" || latest.phase === "PERFORMING")
          ) {
            updated = buildTurnState(updated, (updated.turnIdx || 0) + 1);
          }
          await fbReq("PUT", `/rooms/activity_${room.code}.json`, updated);
        }
      }
    } catch {}
  }
  deps?.goTo?.("activity_hub");
}

function buildTurnState(room, nextTurnIdx, pawnsOverride = null) {
  const order = (room.order || Object.keys(room.players || {})).filter((id) => room.players?.[id]);
  if (!order.length) return room;
  const pawns = pawnsOverride || room.pawns || [];
  let activePlayerId = order[0];
  let activePawnId = pawns[0]?.id || "";
  let guessingLabel = "";

  if (room.circularMode) {
    // Circular mode: player i performs, while the adjacent pair (i+1, i+2) or everyone else guesses
    const idx = ((nextTurnIdx % order.length) + order.length) % order.length;
    activePlayerId = order[idx];
    activePawnId = activePlayerId;
    const p1 = room.players[order[(idx + 1) % order.length]]?.name || "";
    const p2 = room.players[order[(idx + 2) % order.length]]?.name || "";
    guessingLabel = order.length === 3
      ? `Угадывает пара: ${p1} и ${p2}`
      : `Угадывают напарники: ${p1} и ${p2}`;
  } else {
    // Team mode: rotate through active teams, rotating performers inside each team
    const tCount = pawns.length || 2;
    const tIdx = ((nextTurnIdx % tCount) + tCount) % tCount;
    const teamPawn = pawns[tIdx];
    activePawnId = teamPawn.id;
    const teamMembers = order.filter((pid) => `team_${room.players[pid]?.teamIdx ?? 0}` === activePawnId);
    const memberIdx = Math.floor(nextTurnIdx / tCount) % Math.max(1, teamMembers.length);
    activePlayerId = teamMembers[memberIdx] || order[0];
    guessingLabel = `Угадывает команда: ${teamPawn.name}`;
  }

  return {
    ...room,
    pawns,
    order,
    round: (room.round || 0) + 1,
    turnIdx: nextTurnIdx,
    activePlayerId,
    activePawnId,
    guessingLabel,
    chosenPoints: 0,
    currentCard: null,
    selectedColor: "",
    timerStartedAt: 0,
    phase: "PICK_CARD",
  };
}

// ---------- CARTOON SVG ILLUSTRATIONS & FULL 3D PAWNS ----------
function cartoonTileArtSvg(type) {
  if (type === "draw") {
    return `<svg viewBox="0 0 36 36" class="act-tile-svg"><rect x="6" y="10" width="18" height="20" rx="3" fill="#fff" stroke="#1e293b" stroke-width="2"/><path d="M10 22 Q13 17 16 21 T21 19" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/><g transform="rotate(35 24 14)"><rect x="21" y="4" width="6" height="17" rx="1.5" fill="#fbbf24" stroke="#1e293b" stroke-width="1.8"/><polygon points="21,21 27,21 24,27" fill="#fde68a" stroke="#1e293b" stroke-width="1.6"/><polygon points="23,25 25,25 24,27.5" fill="#1e293b"/><rect x="21" y="4" width="6" height="4" rx="1" fill="#f472b6" stroke="#1e293b" stroke-width="1.5"/></g></svg>`;
  }
  if (type === "explain") {
    return `<svg viewBox="0 0 36 36" class="act-tile-svg"><path d="M6 16 C6 9 12 6 19 6 C26 6 31 10 31 16 C31 22 26 26 19 26 L13 26 L7 31 L9 24.5 C7 22.5 6 19.5 6 16 Z" fill="#ffffff" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/><rect x="17" y="10.5" width="3.8" height="8.5" rx="1.8" fill="#ef4444"/><circle cx="18.9" cy="22.3" r="2.1" fill="#ef4444"/></svg>`;
  }
  if (type === "mime") {
    return `<svg viewBox="0 0 36 36" class="act-tile-svg"><path d="M7 9 C7 7 12 6 18 6 C24 6 29 7 29 9 L28 21 C27 27 23 31 18 31 C13 31 9 27 8 21 Z" fill="#fffbeb" stroke="#1e293b" stroke-width="2.2"/><circle cx="14" cy="15.5" r="2.2" fill="#1e293b"/><circle cx="22" cy="15.5" r="2.2" fill="#1e293b"/><path d="M13 22 Q18 26.5 23 22" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/><circle cx="11" cy="19.5" r="2" fill="#fda4af" opacity="0.75"/><circle cx="25" cy="19.5" r="2" fill="#fda4af" opacity="0.75"/></svg>`;
  }
  if (type === "finish") {
    return `<svg viewBox="0 0 36 36" class="act-tile-svg"><path d="M11 8 H25 V16 C25 21 22 24 18 24 C14 24 11 21 11 16 Z" fill="#fde047" stroke="#78350f" stroke-width="2"/><path d="M11 11 H7 C7 16 9 18 11 18" fill="none" stroke="#f59e0b" stroke-width="2.2"/><path d="M25 11 H29 C29 16 27 18 25 18" fill="none" stroke="#f59e0b" stroke-width="2.2"/><rect x="16" y="24" width="4" height="4" fill="#d97706"/><rect x="11" y="28" width="14" height="4" rx="1.5" fill="#92400e"/><polygon points="18,11 19.3,14 22.5,14.2 20,16.2 20.8,19.2 18,17.5 15.2,19.2 16,16.2 13.5,14.2 16.7,14" fill="#fff"/></svg>`;
  }
  // Start white tile
  return `<svg viewBox="0 0 36 36" class="act-tile-svg"><path d="M7 18 H24 M18 10 L27 18 L18 26" fill="none" stroke="#dc2626" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function render3DPawnSvg(color, initial, name, uid) {
  const safeId = String(uid || "p").replace(/[^a-zA-Z0-9]/g, "");
  return `
    <svg viewBox="0 0 36 48" class="act-pawn-3d" title="${esc(name)}">
      <defs>
        <radialGradient id="ph_${safeId}" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
          <stop offset="28%" stop-color="${color}"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0.92"/>
        </radialGradient>
        <linearGradient id="pb_${safeId}" x1="12%" y1="0%" x2="92%" y2="0%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
          <stop offset="26%" stop-color="${color}"/>
          <stop offset="72%" stop-color="${color}"/>
          <stop offset="100%" stop-color="#090d16" stop-opacity="0.88"/>
        </linearGradient>
      </defs>
      <!-- Ground cast shadow -->
      <ellipse cx="19" cy="43.5" rx="12.5" ry="3.8" fill="rgba(0,0,0,0.42)"/>
      <!-- 3D flared pedestal base -->
      <ellipse cx="18" cy="41.5" rx="12" ry="4.2" fill="#0f172a" opacity="0.5"/>
      <path d="M6 40.5 C6 36 10.5 34 12.5 31 L14 21 H22 L23.5 31 C25.5 34 30 36 30 40.5 C30 43.2 24.6 44.5 18 44.5 C11.4 44.5 6 43.2 6 40.5 Z" fill="url(#pb_${safeId})" stroke="rgba(255,255,255,0.72)" stroke-width="1.2"/>
      <!-- Neck collar ring -->
      <ellipse cx="18" cy="21" rx="6.2" ry="2.2" fill="${color}" stroke="rgba(255,255,255,0.75)" stroke-width="1"/>
      <!-- 3D spherical glossy head -->
      <circle cx="18" cy="12.5" r="8.4" fill="url(#ph_${safeId})" stroke="rgba(255,255,255,0.75)" stroke-width="1.2"/>
      <!-- Specular catchlight -->
      <ellipse cx="14.5" cy="9.2" rx="2.6" ry="1.6" transform="rotate(-28 14.5 9.2)" fill="rgba(255,255,255,0.88)"/>
      <!-- Initial letter on torso -->
      <text x="18" y="36.5" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="900" font-family="system-ui,sans-serif" style="text-shadow:0 1px 2px rgba(0,0,0,0.8);">${esc(initial)}</text>
    </svg>
  `;
}

function showActivityDiscardModal(room) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  const list = Array.isArray(room?.discardHistory) ? room.discardHistory : [];
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card pop-from-point" style="max-height:85vh;overflow-y:auto;">
      <div class="row-between" style="margin-bottom:10px;">
        <div style="font-size:18px;font-weight:900;color:var(--gold);">🗂️ Стопка сброса (${list.length})</div>
        <button class="chip" id="adisc-close" style="padding:5px 10px;">✕</button>
      </div>
      ${
        !list.length
          ? `<div style="text-align:center;padding:24px 8px;color:var(--text-sec);font-size:13.5px;">Стопка сброса пока пуста.<br/>Сыгранные карточки будут появляться здесь по порядку - от последней к первой!</div>`
          : `<div style="display:flex;flex-direction:column;gap:14px;">
              ${list
                .map(
                  (item, idx) => `
                <div style="padding:10px;border-radius:14px;background:rgba(255,255,255,0.04);border:1.5px solid var(--gold-border);">
                  <div class="row-between" style="margin-bottom:6px;gap:6px;">
                    <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                      <span style="width:11px;height:11px;border-radius:50%;background:${esc(item.pawnColor || "#cc1d1d")};border:1.5px solid #fff;flex-shrink:0;"></span>
                      <span style="font-weight:900;font-size:13px;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">#${list.length - idx} • ${esc(item.pawnName || "Команда")}</span>
                    </div>
                    <span style="font-size:11.5px;font-weight:900;color:${item.guessed ? "#16a34a" : "#dc2626"};">${item.guessed ? "✅ Угадано" : "❌ Не угадано"}</span>
                  </div>
                  <div style="font-size:12px;color:var(--text-sec);margin-bottom:8px;">
                    Выполнял: <b style="color:var(--gold);">${esc(item.actorName || "Игрок")}</b> • Раунд ${item.round || 1}
                  </div>
                  ${renderActivityCardHtml(item.card, item.selectedColor, false, !room.circularMode)}
                </div>`
                )
                .join("")}
            </div>`
      }
      <button class="btn-outline" id="adisc-close-btn" style="margin-top:14px;">Закрыть</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#adisc-close").onclick = () => modal.remove();
  modal.querySelector("#adisc-close-btn").onclick = () => modal.remove();
  overlayRoot.appendChild(modal);
}

function showActivityPawnModal(room, pawnId) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot || !room) return;
  const pawn = (room.pawns || []).find((p) => p.id === pawnId);
  if (!pawn) return;
  const order = (room.order || Object.keys(room.players || {})).filter((id) => room.players?.[id]);
  const members = room.circularMode
    ? (room.players?.[pawn.id] ? [room.players[pawn.id]] : [])
    : order
        .map((id) => room.players[id])
        .filter((p) => p && `team_${p.teamIdx || 0}` === pawn.id);
  const maxPos = Math.max(1, (room.boardColors?.length || 1) - 1);

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card pop-from-point" style="text-align:center;">
      <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:6px;">
        <span style="width:20px;height:20px;border-radius:50%;background:${esc(pawn.color)};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></span>
        <span style="font-size:19px;font-weight:900;color:var(--gold);">${esc(pawn.name)}</span>
      </div>
      <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:12px;">
        Клетка: <b>${pawn.pos || 0} / ${maxPos}</b> • ${room.circularMode ? "Личная фишка" : `Участники команды (${members.length})`}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;text-align:left;margin-bottom:14px;">
        ${members
          .map(
            (p) => `
          <div class="row-between" style="padding:8px 10px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid var(--subtle-border);">
            <div style="display:flex;align-items:center;gap:9px;">
              <img src="${avatarImgSrc(p)}" class="avatar-mini ${frameClassFor(p)}" style="width:32px;height:32px;" />
              <span style="font-weight:800;font-size:14px;color:var(--text);">${esc(p.name)}</span>
            </div>
            ${room.activePlayerId === p.id ? `<span class="chip active" style="font-size:11px;padding:3px 8px;">▶ Ходит</span>` : ""}
          </div>`
          )
          .join("")}
      </div>
      <button class="btn-outline" id="apawn-close">Закрыть</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#apawn-close").onclick = () => modal.remove();
  overlayRoot.appendChild(modal);
}

// ---------- BOARD RENDERER (REAL 3D WEBGL ACTIVITY ORIGINAL 2 BOARD SLOT + LEGEND) ----------
function renderBoardHtml(room) {
  const board = room.boardColors || [];
  const pawns = room.pawns || [];
  if (!board.length) return "";
  return `
    <div style="display:flex;flex-direction:column;gap:8px;">
      <div id="act-3d-slot" style="width:100%;min-height:430px;"></div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
        ${pawns
          .map(
            (pw) => `
          <div style="display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:10px;background:var(--card, rgba(22,22,32,0.9));border:1.5px solid ${pw.id === room.activePawnId ? "#f97316" : "var(--gold-border)"};font-size:12px;font-weight:800;color:var(--text);">
            <span style="width:12px;height:12px;border-radius:50%;background:${pw.color};border:1.5px solid rgba(255,255,255,0.85);display:inline-block;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></span>
            <span>${esc(pw.name)}</span>
            <span style="color:var(--gold);">${pw.pos}/${board.length - 1}</span>
          </div>`
          )
          .join("")}
      </div>
    </div>
  `;
}

// ---------- ACTIVITY 6-COLOR CARD TEMPLATE ----------
function renderActivityCardHtml(card, selectedColor, canPickColor, allowOpenRound = true) {
  if (!card || !card.slots) return "";
  return `
    <div class="act-card-frame">
      <div class="act-card-header">
        <span>ACTIVITY</span>
        <span class="act-card-pts">${card.points}</span>
      </div>
      <div class="act-card-rows">
        ${card.slots
          .map((sl) => {
            const meta = SLOT_META[sl.color] || SLOT_META.yellow;
            const isSel = selectedColor === sl.color;
            const dimmed = selectedColor && !isSel && !canPickColor;
            const showOpen = allowOpenRound && Boolean(sl.openRound);
            return `
              <div class="act-card-row ${isSel ? "selected" : ""} ${canPickColor ? "pickable" : ""}" data-pick-color="${sl.color}" style="opacity:${dimmed ? 0.36 : 1};">
                <div class="act-card-badge" style="background:${meta.bg};color:${meta.fg};">
                  ${window.Variety3D ? window.Variety3D.getActivitySlotSvg(sl.type) : `<span>${meta.icon}</span>`}
                </div>
                <div class="act-card-word ${showOpen ? "open-round" : ""}">
                  ${esc(sl.word)}
                  ${showOpen ? `<span class="act-open-tag">ВСЕ</span>` : ""}
                </div>
              </div>`;
          })
          .join("")}
      </div>
    </div>
  `;
}

// ---------- DRAWING CANVAS ----------
function redrawCanvasOnDom() {
  const canvas = document.getElementById("act-draw-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const st of activityState.strokes || []) {
    const pts = st.points || [];
    if (!pts.length) continue;
    ctx.strokeStyle = st.eraser ? "#ffffff" : (st.color || "#111827");
    ctx.lineWidth = Math.max(2, (st.width || 0.011) * w);
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
    if (pts.length === 1) {
      ctx.lineTo(pts[0][0] * w + 0.5, pts[0][1] * h + 0.5);
    } else {
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0] * w, pts[i][1] * h);
      }
    }
    ctx.stroke();
  }
}

function bindInteractiveCanvas(room, canDraw) {
  const canvas = document.getElementById("act-draw-canvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(320, Math.round(rect.width * dpr));
  canvas.height = Math.max(240, Math.round(rect.height * dpr));
  redrawCanvasOnDom();

  if (!canDraw) return;

  let drawing = false;
  let curStroke = null;
  let syncTimer = null;

  const scheduleSync = () => {
    if (syncTimer) return;
    syncTimer = setTimeout(() => {
      syncTimer = null;
      syncStrokesToFirebase(room.code, activityState.strokes);
    }, 280);
  };

  const getNormPt = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
    return [Number(x.toFixed(4)), Number(y.toFixed(4))];
  };

  canvas.onpointerdown = (e) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    drawing = true;
    curStroke = {
      color: activityState.brushColor,
      width: activityState.isEraser ? activityState.brushSize * 2.4 : activityState.brushSize,
      eraser: activityState.isEraser,
      points: [getNormPt(e)],
    };
    activityState.strokes.push(curStroke);
    redrawCanvasOnDom();
  };

  canvas.onpointermove = (e) => {
    if (!drawing || !curStroke) return;
    e.preventDefault();
    const pt = getNormPt(e);
    const prev = curStroke.points[curStroke.points.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.004) {
      curStroke.points.push(pt);
      redrawCanvasOnDom();
      scheduleSync();
    }
  };

  const finishStroke = () => {
    if (!drawing) return;
    drawing = false;
    curStroke = null;
    syncStrokesToFirebase(room.code, activityState.strokes);
  };

  canvas.onpointerup = finishStroke;
  canvas.onpointercancel = finishStroke;
}

// ---------- RENDER: HUB ----------
export function renderActivityHub(app) {
  const codeVal = esc(activityState.joinCode);
  const user = getCurrentUser();
  app.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="act-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Командный и круговой • от 3 игроков", "Team & Circular • 3+ players")}</div>
          <div class="topbar-title">🎨 ${tr("Активити", "Activity")}</div>
        </div>
      </div>

      ${activityState.error ? `<div class="error-box">${esc(activityState.error)}</div>` : ""}

      ${
        !user
          ? `
          <div class="glass-card gold" style="text-align:center;padding:24px 18px;">
            <div style="font-size:34px;margin-bottom:8px;">👤</div>
            <div style="font-size:19px;font-weight:800;margin-bottom:6px;">${tr("Войдите в аккаунт", "Sign In Required")}</div>
            <div style="font-size:13.5px;color:var(--text-sec);margin-bottom:16px;">
              ${tr("Для онлайн-игры в Активити войдите или создайте профиль - ник и аватар подтянутся автоматически.", "Sign in or create a profile to play Activity online.")}
            </div>
            <button class="btn-gold" id="act-go-profile">👤 ${tr("Войти / Создать аккаунт", "Sign In / Create Account")}</button>
          </div>
        `
          : `
          <div class="glass-card gold clickable" id="act-open-profile" style="padding:14px 16px;">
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

          <button class="btn-gold" id="act-create-btn" ${activityState.loading ? "disabled" : ""}>
            ${activityState.loading ? tr("Загрузка...", "Loading...") : tr("＋ Создать комнату", "＋ Create Room")}
          </button>

          <button class="btn-outline" id="act-public-btn" style="margin-top:10px;border-color:rgba(74,222,128,0.55);color:#4ade80;">
            🌐 ${tr("Публичные комнаты", "Public Rooms")}
          </button>

          <fieldset class="join-code-fieldset">
            <legend class="join-code-legend">${tr("Вход по коду / Наблюдатель", "Join by Code / Spectate")}</legend>
            <div class="code-input-row">
              <input class="input code-input" id="act-code-input" maxlength="8" placeholder="A1B2C3" value="${codeVal}" />
              <button type="button" class="paste-code-btn" id="act-paste-btn" title="Вставить">
                <span>📋</span><span>${tr("Вставить", "Paste")}</span>
              </button>
            </div>
            <div class="code-err-hint" id="act-code-err">${tr("Введите код комнаты (например, A1B2C3)", "Enter room code (e.g. A1B2C3)")}</div>
            <button class="btn-gold" id="act-join-btn" style="margin-top:12px;" ${activityState.loading ? "disabled" : ""}>🔑 ${tr("Войти в комнату", "Join Room")}</button>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:8px;text-align:center;">
              👁 Если игра уже идёт, вы подключитесь как наблюдатель!
            </div>
          </fieldset>
        `
      }
    </div>
  `;

  app.querySelector("#act-back").onclick = () => deps?.goTo?.("games");
  const profBtn = app.querySelector("#act-go-profile") || app.querySelector("#act-open-profile");
  if (profBtn) profBtn.onclick = () => deps?.goTo?.("profile");
  const createBtn = app.querySelector("#act-create-btn");
  if (createBtn) createBtn.onclick = () => openRoomPrivacyChoiceModal((isPub) => createRoom(isPub));
  const pubBtn = app.querySelector("#act-public-btn");
  if (pubBtn) pubBtn.onclick = () => openPublicRoomsModal("activity", (code) => joinActivityByCode(code));
  const codeInp = app.querySelector("#act-code-input");
  const errEl = app.querySelector("#act-code-err");
  const joinBtn = app.querySelector("#act-join-btn");
  if (!codeInp || !joinBtn) return;
  codeInp.oninput = (e) => {
    activityState.joinCode = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
    codeInp.value = activityState.joinCode;
    codeInp.classList.remove("code-input-err");
    codeInp.placeholder = "A1B2C3";
    errEl?.classList.remove("show");
  };
  app.querySelector("#act-paste-btn").onclick = async () => {
    const raw = await readClipboardSafe();
    const txt = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (txt) {
      activityState.joinCode = txt;
      codeInp.value = txt;
      codeInp.classList.remove("code-input-err");
      errEl?.classList.remove("show");
      showTopToast("Код вставлен!", "emerald");
    } else {
      showTopToast("Буфер обмена пуст", "crimson");
    }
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
    joinActivityByCode(codeInp.value);
  };
}

// ---------- RENDER: ONLINE ROOM ----------
export function renderActivityRoom(app) {
  const room = activityState.room;
  if (!room) { deps?.goTo?.("activity_hub"); return; }
  ensureTickTimer();

  const myId = activityState.myId;
  const isSpec = activityState.isSpectator;
  const isHost = !isSpec && room.hostId === myId;
  const players = Object.values(room.players || {});
  const order = (room.order || Object.keys(room.players || {})).filter((id) => room.players?.[id]);
  const specCount = Object.keys(room.spectators || {}).length;

  // --- LOBBY ---
  if (room.phase === "LOBBY") {
    const minPlayers = room.circularMode ? 3 : 4;
    const tCount = Math.max(2, Math.min(4, Number(room.teamCount || 2)));
    let teamsValid = true;
    if (!room.circularMode) {
      for (let t = 0; t < tCount; t++) {
        if (players.filter((p) => (p.teamIdx || 0) === t).length < 2) teamsValid = false;
      }
    }
    const canStart = players.length >= minPlayers && (room.circularMode || teamsValid);

    app.innerHTML = `
      <div class="screen">
        <div class="top-bar">
          <button class="back-btn" id="ar-leave">←</button>
          <div class="top-bar-title">🎨 Активити - Лобби</div>
          <div style="width:38px"></div>
        </div>

        <div class="lux-card" style="text-align:center;margin-bottom:12px;">
          <div style="font-size:12px;color:var(--text-sec);">${room.isPublic ? "🌐 Публичная комната" : "🔒 Закрытая комната"}</div>
          <div style="font-size:30px;font-weight:900;letter-spacing:5px;color:var(--gold);margin:4px 0;">${esc(room.code)}</div>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
            <button class="chip" id="ar-copy">${activityState.copiedCode ? "✅ Скопировано!" : "📋 Скопировать код"}</button>
            <button class="chip" id="ar-qr">📱 QR-код</button>
          </div>
        </div>

        <div class="lux-card" style="margin-bottom:12px;${!isHost ? "opacity:0.75;" : ""}">
          <div class="row-between" style="margin-bottom:8px;">
            <span class="section-label" style="margin:0;">Настройки игры</span>
            ${!isHost ? `<span style="font-size:11px;color:var(--text-muted);">🔒 Только хост</span>` : ""}
          </div>

          <div style="font-size:12px;color:var(--text-sec);margin-bottom:5px;">Режим распределения:</div>
          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <button class="chip ${!room.circularMode ? "active" : ""}" id="ar-mode-team" ${!isHost ? "disabled" : ""} style="flex:1;">👥 Командный (от 4)</button>
            <button class="chip ${room.circularMode ? "active" : ""}" id="ar-mode-circ" ${!isHost ? "disabled" : ""} style="flex:1;">🔄 Круговой (от 3)</button>
          </div>

          ${
            !room.circularMode
              ? `<div style="font-size:12px;color:var(--text-sec);margin-bottom:5px;">Количество команд:</div>
                 <div style="display:flex;gap:6px;margin-bottom:10px;">
                   ${[2, 3, 4].map((n) => `<button class="chip ${tCount === n ? "active" : ""} ar-tcnt" data-n="${n}" ${!isHost ? "disabled" : ""}>${n} команды</button>`).join("")}
                 </div>`
              : `<div style="font-size:12px;color:var(--text-sec);margin-bottom:10px;">🔄 В круговом режиме у каждого своя фишка! Игроки чередуются по порядку: один объясняет, соседняя пара угадывает.</div>`
          }

          <div style="font-size:12px;color:var(--text-sec);margin-bottom:5px;">Длина дорожки (клеток, случайные цвета):</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
            ${[25, 40, 50].map((len) => `<button class="chip ${room.trackLength === len ? "active" : ""} ar-tlen" data-len="${len}" ${!isHost ? "disabled" : ""}>${len}</button>`).join("")}
            <input class="lux-input" id="ar-custom-len" type="number" min="10" max="100" value="${room.trackLength || 30}" ${!isHost ? "disabled" : ""} style="width:82px;height:36px;text-align:center;" />
          </div>

          <div style="font-size:12px;color:var(--text-sec);margin-bottom:5px;">Таймер раунда (сек.):</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
            ${[45, 60, 90].map((sec) => `<button class="chip ${room.timerSec === sec ? "active" : ""} ar-tsec" data-sec="${sec}" ${!isHost ? "disabled" : ""}>${sec} сек</button>`).join("")}
            <input class="lux-input" id="ar-custom-sec" type="number" min="15" max="300" value="${room.timerSec || 60}" ${!isHost ? "disabled" : ""} style="width:82px;height:36px;text-align:center;" />
          </div>

          <div style="font-size:12px;color:var(--text-sec);margin-bottom:5px;">Рисование:</div>
          <div style="display:flex;gap:6px;">
            <button class="chip ${room.drawInApp ? "active" : ""}" id="ar-draw-app" ${!isHost ? "disabled" : ""} style="flex:1;">📱 На встроенном холсте</button>
            <button class="chip ${!room.drawInApp ? "active" : ""}" id="ar-draw-paper" ${!isHost ? "disabled" : ""} style="flex:1;">📝 На листке бумаги</button>
          </div>
        </div>

        <div class="lux-card" style="margin-bottom:14px;">
          <div class="row-between" style="margin-bottom:8px;">
            <span class="section-label" style="margin:0;">Игроки</span>
            <span style="font-weight:900;color:${players.length >= minPlayers ? "#4ade80" : "var(--gold)"};">${players.length}/${minPlayers}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${order
              .map((pid, idx) => {
                const p = room.players[pid];
                const tDef = TEAM_DEFS[p.teamIdx || 0] || TEAM_DEFS[0];
                return `
                  <div class="row-between" style="padding:8px 10px;border-radius:12px;background:rgba(255,255,255,0.03);border:1px solid var(--subtle-border);gap:8px;">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                      <img src="${avatarImgSrc(p)}" class="avatar-mini ${frameClassFor(p)}" style="width:32px;height:32px;" />
                      <span style="font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${room.circularMode ? `${idx + 1}. ` : ""}${esc(p.name)}${p.id === myId ? " (Вы)" : ""}</span>
                    </div>
                    ${
                      !room.circularMode
                        ? `<button class="chip ar-switch-team" data-pid="${p.id}" ${(isHost || p.id === myId) ? "" : "disabled"} style="border-color:${tDef.color};color:${tDef.color};padding:4px 9px;font-size:12px;">${tDef.emoji} ${tDef.name}</button>`
                        : `<span style="font-size:12px;font-weight:800;color:${PAWN_COLORS[idx % PAWN_COLORS.length]};">● Фишка #${idx + 1}</span>`
                    }
                  </div>`;
              })
              .join("")}
          </div>
          ${!room.circularMode && !teamsValid ? `<div style="font-size:12px;color:#ff8a80;margin-top:8px;">⚠️ В каждой команде должно быть минимум 2 игрока (нажмите на цвет команды, чтобы переключить).</div>` : ""}
        </div>

        ${
          isHost
            ? `<button class="btn-gold" id="ar-start" ${!canStart ? "disabled style='opacity:0.45'" : ""}>🎬 Начать Активити</button>`
            : `<div style="text-align:center;color:var(--text-sec);font-weight:700;padding:12px;">⏳ Ожидание запуска от хоста...</div>`
        }
      </div>
    `;

    app.querySelector("#ar-leave").onclick = () => {
      deps?.showExitConfirmModal ? deps.showExitConfirmModal(() => leaveActivityRoom()) : leaveActivityRoom();
    };
    app.querySelector("#ar-copy").onclick = async () => {
      const ok = await copyTextSafe(room.code);
      if (ok) {
        activityState.copiedCode = true;
        deps?.render?.();
        setTimeout(() => { activityState.copiedCode = false; deps?.render?.(); }, 1800);
      } else {
        showTopToast("Не удалось скопировать", "crimson");
      }
    };
    const arQr = app.querySelector("#ar-qr");
    if (arQr) arQr.onclick = () => deps?.openQrRoomModal?.(room.code, "activity");
    app.querySelectorAll(".ar-switch-team").forEach((btn) => {
      btn.onclick = () => {
        const pid = btn.dataset.pid;
        if (!isHost && pid !== myId) return;
        const p = room.players[pid];
        if (!p) return;
        const nextTeam = ((p.teamIdx || 0) + 1) % tCount;
        putRoom({ ...room, players: { ...room.players, [pid]: { ...p, teamIdx: nextTeam } } });
      };
    });
    if (isHost) {
      app.querySelector("#ar-mode-team").onclick = () => putRoom({ ...room, circularMode: false });
      app.querySelector("#ar-mode-circ").onclick = () => putRoom({ ...room, circularMode: true });
      app.querySelectorAll(".ar-tcnt").forEach((b) => {
        b.onclick = () => {
          const nc = Number(b.dataset.n);
          const fixed = { ...room.players };
          Object.keys(fixed).forEach((k) => {
            if ((fixed[k].teamIdx || 0) >= nc) fixed[k] = { ...fixed[k], teamIdx: 0 };
          });
          putRoom({ ...room, teamCount: nc, players: fixed });
        };
      });
      app.querySelectorAll(".ar-tlen").forEach((b) => {
        b.onclick = () => putRoom({ ...room, trackLength: Number(b.dataset.len) });
      });
      app.querySelector("#ar-custom-len").onchange = (e) => {
        putRoom({ ...room, trackLength: Math.max(10, Math.min(100, Number(e.target.value) || 30)) });
      };
      app.querySelectorAll(".ar-tsec").forEach((b) => {
        b.onclick = () => putRoom({ ...room, timerSec: Number(b.dataset.sec) });
      });
      app.querySelector("#ar-custom-sec").onchange = (e) => {
        putRoom({ ...room, timerSec: Math.max(15, Math.min(300, Number(e.target.value) || 60)) });
      };
      app.querySelector("#ar-draw-app").onclick = () => putRoom({ ...room, drawInApp: true });
      app.querySelector("#ar-draw-paper").onclick = () => putRoom({ ...room, drawInApp: false });
      app.querySelector("#ar-start").onclick = async () => {
        if (!canStart) return;
        await loadActivityDb();
        const boardColors = generateRandomBoard(room.trackLength);
        const pawns = room.circularMode
          ? order.map((pid, idx) => ({
              id: pid,
              name: room.players[pid]?.name || `Игрок ${idx + 1}`,
              color: PAWN_COLORS[idx % PAWN_COLORS.length],
              pos: 0,
            }))
          : TEAM_DEFS.slice(0, tCount).map((td) => ({
              id: td.id,
              name: td.name,
              color: td.color,
              pos: 0,
            }));
        deps?.playSfx?.("start");
        activityState.strokes = [];
        syncStrokesToFirebase(room.code, []);
        const next = buildTurnState({ ...room, boardColors, pawns, round: 0, usedCardIds: [], discardHistory: [], winnerPawnId: "" }, 0, pawns);
        await putRoom(next);
      };
    }
    return;
  }

  // --- IN-GAME HEADER + BOARD ---
  const activePlayer = room.players?.[room.activePlayerId];
  const curPawn = getCurrentPawn(room);
  const curPos = Number(curPawn?.pos || 0);
  const cellColor = room.boardColors?.[curPos] || "white";
  const cellMeta = SLOT_META[cellColor] || SLOT_META.white;
  const isActor = !isSpec && room.activePlayerId === myId;
  const activeSlot = getActiveSlot(room);

  let bodyHtml = "";

  if (room.phase === "PICK_CARD") {
    bodyHtml = `
      <div class="lux-card" style="text-align:center;">
        <div style="font-size:13px;color:var(--text-sec);">Ходит: <b style="color:var(--gold);">${esc(activePlayer?.name || "")}</b> (${esc(curPawn?.name || "")})</div>
        <div style="font-size:12.5px;color:var(--text-sec);margin-top:3px;">${esc(room.guessingLabel)}</div>
        <div style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:10px;background:${cellMeta.bg};color:${cellMeta.fg};font-weight:900;font-size:13px;margin:10px 0;">
          ${cellMeta.icon} Клетка #${curPos}: ${cellMeta.label}
        </div>
        ${
          isActor
            ? `<div style="padding:10px 12px;border-radius:12px;background:rgba(250,204,21,0.14);border:1.5px dashed var(--gold-border);font-size:13.5px;font-weight:900;color:var(--gold);line-height:1.4;">
                 👇 Нажмите на стопку <b>3</b>, <b>4</b> или <b>5</b> прямо на игровом столе ниже, чтобы взять карточку!
               </div>`
            : `<div style="color:var(--text-sec);font-size:13.5px;padding:6px 0;">⏳ ${esc(activePlayer?.name || "")} тянет карточку со стола (3, 4 или 5)...</div>`
        }
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">
          💡 Нажмите на фишку на поле, чтобы увидеть команду • Нажмите на стопку «СБРОС» для истории карт
        </div>
      </div>
    `;
  } else if (room.phase === "READY") {
    const canPickColor = cellColor === "white";
    const canStartTimer = isActor && !!room.selectedColor;
    const isOpenReady = !room.circularMode && Boolean(activeSlot?.openRound);
    bodyHtml = `
      <div class="lux-card" style="text-align:center;">
        <div style="font-size:13px;color:var(--text-sec);margin-bottom:6px;">
          Карточка на <b style="color:var(--gold);">${room.chosenPoints} очк.</b> • Ходит <b style="color:var(--gold);">${esc(activePlayer?.name || "")}</b>
        </div>
        ${
          isActor || isSpec
            ? `${canPickColor && isActor ? `<div style="font-size:13px;color:#4ade80;font-weight:800;margin-bottom:8px;">⬜ Вы на белой клетке - выберите любой цвет задания!</div>` : ""}
               ${renderActivityCardHtml(room.currentCard, room.selectedColor, canPickColor && isActor, !room.circularMode)}
               ${isOpenReady ? `<div style="margin:8px 0;padding:8px;border-radius:10px;background:#fee2e2;border:1.5px solid #dc2626;color:#b91c1c;font-weight:900;font-size:13px;">🔥 ОТКРЫТЫЙ РАУНД - угадывают ВСЕ команды!</div>` : ""}
               ${isActor ? `<button class="btn-gold" id="ar-go-timer" style="margin-top:12px;" ${!canStartTimer ? "disabled style='opacity:0.45'" : ""}>▶ Начать выполнение (${room.timerSec} сек)</button>` : `<div style="font-size:12px;color:var(--gold);margin-top:8px;">👁 Режим наблюдателя - вы видите карточку</div>`}`
            : `<div style="font-size:40px;margin:8px 0;">🃏</div>
               <div style="font-size:16px;font-weight:900;color:var(--gold);">${esc(activePlayer?.name || "")} смотрит карточку...</div>
               <div style="font-size:13px;color:var(--text-sec);margin-top:6px;">Таймер запустится, когда игрок нажмёт «Начать выполнение» на своём телефоне.</div>`
        }
      </div>
    `;
  } else if (room.phase === "PERFORMING") {
    const endAt = (room.timerStartedAt || Date.now()) + (room.timerSec || 60) * 1000;
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const m = Math.floor(left / 60);
    const s = left % 60;
    const slotMeta = SLOT_META[room.selectedColor] || SLOT_META.yellow;
    const isDrawTask = activeSlot?.type === "draw";
    const isOpen = !room.circularMode && !!activeSlot?.openRound;

    bodyHtml = `
      <div class="lux-card" style="text-align:center;">
        <div class="row-between" style="margin-bottom:4px;">
          <span style="padding:4px 10px;border-radius:8px;background:${slotMeta.bg};color:${slotMeta.fg};font-weight:900;font-size:12px;">${slotMeta.icon} ${slotMeta.label} (+${room.chosenPoints})</span>
          <span id="act-timer-val" data-end-at="${endAt}" style="font-size:34px;font-weight:900;color:var(--gold);">${m}:${String(s).padStart(2, "0")}</span>
        </div>
        <div id="act-timeup-badge" style="display:${left === 0 ? "block" : "none"};color:#ff6b6b;font-weight:900;margin-bottom:6px;">⏰ Время вышло!</div>

        ${isOpen ? `<div style="margin:6px 0;padding:7px 10px;border-radius:10px;background:#fee2e2;border:1.5px solid #dc2626;color:#b91c1c;font-weight:900;font-size:12.5px;">🔥 ОТКРЫТЫЙ РАУНД - угадывают ВСЕ!</div>` : `<div style="font-size:12.5px;color:var(--text-sec);margin-bottom:6px;">${esc(room.guessingLabel)}</div>`}

        ${
          isActor || isSpec
            ? `<div style="padding:10px 14px;border-radius:12px;background:rgba(212,175,55,0.1);border:1px solid var(--gold-border);margin-bottom:10px;">
                 <div style="font-size:11px;color:var(--text-sec);">${isSpec ? "👁 Слово (видят ведущий и наблюдатели):" : "Ваше задание:"}</div>
                 <div style="font-size:22px;font-weight:900;color:${isOpen ? "#ff6b6b" : "var(--gold)"};">${esc(activeSlot?.word || "")}</div>
               </div>`
            : ""
        }

        ${
          isDrawTask && room.drawInApp
            ? `<div class="act-canvas-box">
                 <canvas id="act-draw-canvas" class="act-draw-canvas"></canvas>
                 ${
                   isActor
                     ? `<div class="act-draw-tools">
                          <div class="act-palette">
                            ${DRAW_PALETTE.map((col) => `<button class="act-col-dot ${!activityState.isEraser && activityState.brushColor === col ? "active" : ""}" data-col="${col}" style="background:${col};"></button>`).join("")}
                          </div>
                          <div class="act-tool-row">
                            <button class="chip ${!activityState.isEraser ? "active" : ""}" id="ar-tool-pen">✏️ Ручка</button>
                            <button class="chip ${activityState.isEraser ? "active" : ""}" id="ar-tool-eraser">🧽 Ластик</button>
                            <button class="chip ${activityState.brushSize === 0.006 ? "active" : ""} ar-sz" data-sz="0.006">S</button>
                            <button class="chip ${activityState.brushSize === 0.011 ? "active" : ""} ar-sz" data-sz="0.011">M</button>
                            <button class="chip ${activityState.brushSize === 0.022 ? "active" : ""} ar-sz" data-sz="0.022">L</button>
                            <button class="chip" id="ar-tool-undo">↩</button>
                            <button class="chip" id="ar-tool-clear">🗑️</button>
                          </div>
                        </div>`
                     : `<div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">🎨 Рисунок обновляется в реальном времени...</div>`
                 }
               </div>`
            : isDrawTask
              ? `<div style="padding:14px;border-radius:12px;background:rgba(255,255,255,0.04);margin-bottom:10px;font-size:13.5px;color:var(--text-sec);">📝 Рисуйте на настоящем листке бумаги!</div>`
              : ""
        }

        ${
          isActor
            ? (isOpen
                ? `<div style="margin-top:12px;text-align:left;">
                     <div style="font-size:12.5px;font-weight:800;color:var(--gold);margin-bottom:6px;text-align:center;">Кто угадал первым? (+${room.chosenPoints} кл.)</div>
                     <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                       ${(room.pawns || []).map((pw) => `<button class="btn-save-green ar-open-win" data-pawn="${pw.id}" style="flex:1;min-width:110px;height:44px;font-size:13px;background:${pw.color};border:none;">✅ ${esc(pw.name)}</button>`).join("")}
                     </div>
                     <button class="btn-outline crimson" id="ar-fail" style="height:44px;">❌ Никто не угадал</button>
                   </div>`
                : `<div style="display:flex;gap:10px;margin-top:12px;">
                     <button class="btn-save-green" id="ar-win" style="flex:1;height:50px;">✅ Угадали (+${room.chosenPoints})</button>
                     <button class="btn-outline crimson" id="ar-fail" style="flex:1;height:50px;">❌ Не угадали</button>
                   </div>`)
            : ""
        }
      </div>
    `;
  } else if (room.phase === "ROUND_END" || room.phase === "FINISHED") {
    const res = room.lastResult || {};
    const isFin = room.phase === "FINISHED";
    const winPawn = (room.pawns || []).find((p) => p.id === room.winnerPawnId);
    bodyHtml = `
      <div class="lux-card" style="text-align:center;">
        ${
          isFin
            ? `<div style="font-size:44px;">🏆</div>
               <div style="font-size:21px;font-weight:900;color:var(--gold);margin:4px 0;">Победитель: ${esc(winPawn?.name || "")}!</div>
               <div style="font-size:13px;color:var(--text-sec);margin-bottom:12px;">Фишка добралась до финиша!</div>`
            : `<div style="font-size:15px;font-weight:900;color:${res.guessed ? "#4ade80" : "#ff8a80"};">
                 ${res.guessed ? `✅ Угадано! ${esc(res.winnerName || "")} +${res.points || 0} кл.` : "❌ Задание не угадано - фишка остаётся на месте"}
               </div>
               <div style="font-size:22px;font-weight:900;color:var(--gold);margin:8px 0;">${esc(res.word || "")}</div>`
        }
        ${
          !isFin
            ? ((isHost || isActor)
                ? `<button class="btn-gold" id="ar-next" style="margin-top:8px;">➡️ Следующий ход</button>`
                : `<div style="font-size:13px;color:var(--text-sec);margin-top:8px;">⏳ Ожидание следующего хода...</div>`)
            : (isHost ? `<button class="btn-gold" id="ar-lobby" style="margin-top:8px;">🔄 Вернуться в лобби</button>` : "")
        }
      </div>
    `;
  }

  app.innerHTML = `
    <div class="screen">
      <div class="top-bar">
        <button class="back-btn" id="ar-leave">←</button>
        <div class="top-bar-title">🎨 Активити • Раунд ${room.round || 1}</div>
        <div style="font-size:12px;color:var(--gold);font-weight:800;">${specCount > 0 ? `👁 ${specCount}` : ""}</div>
      </div>
      ${isSpec ? `<div style="text-align:center;font-size:12px;font-weight:800;color:var(--gold);margin-bottom:8px;">👁 Вы наблюдаете за игрой</div>` : ""}
      ${bodyHtml}
      <div style="margin-top:12px;">${renderBoardHtml(room)}</div>
    </div>
  `;

  app.querySelector("#ar-leave").onclick = () => {
    if (isSpec) { leaveActivityRoom(); return; }
    deps?.showExitConfirmModal ? deps.showExitConfirmModal(() => leaveActivityRoom()) : leaveActivityRoom();
  };

  const pickDeckByPts = async (pts) => {
    await loadActivityDb();
    const card = drawActivityCard(activityState.db, pts, room.usedCardIds || []);
    if (!card) return;
    const autoColor = cellColor === "white" ? "" : cellColor;
    await putRoom({
      ...room,
      chosenPoints: pts,
      currentCard: card,
      selectedColor: autoColor,
      usedCardIds: [...(room.usedCardIds || []), card.id].slice(-110),
      phase: "READY",
    });
  };

  // Mount or smoothly update persistent WebGL 3D Activity Board!
  const actSlot3D = app.querySelector("#act-3d-slot");
  if (actSlot3D) {
    const discards = Array.isArray(room.discardHistory) ? room.discardHistory : [];
    mountOrUpdateActivity3D(
      actSlot3D,
      {
        boardColors: room.boardColors || [],
        pawns: room.pawns || [],
        activePawnId: room.activePawnId || "",
        canPickDeck: room.phase === "PICK_CARD" && isActor,
        discardCount: discards.length,
        lastDiscard: discards[0] || null,
        allowOpenRound: !room.circularMode,
      },
      (payload) => {
        if (!payload) return;
        if (payload.kind === "deck" && room.phase === "PICK_CARD" && isActor) {
          pickDeckByPts(Number(payload.points) || 3);
        } else if (payload.kind === "discard") {
          showActivityDiscardModal(room);
        } else if (payload.kind === "pawn" && payload.id) {
          showActivityPawnModal(room, payload.id);
        }
      }
    );
  }

  if (room.phase === "READY" && isActor) {
    if (cellColor === "white") {
      app.querySelectorAll("[data-pick-color]").forEach((rowEl) => {
        rowEl.onclick = () => putRoom({ ...room, selectedColor: rowEl.dataset.pickColor });
      });
    }
    const goBtn = app.querySelector("#ar-go-timer");
    if (goBtn) {
      goBtn.onclick = async () => {
        if (!room.selectedColor) return;
        activityState.strokes = [];
        await syncStrokesToFirebase(room.code, []);
        await putRoom({ ...room, phase: "PERFORMING", timerStartedAt: Date.now() });
      };
    }
  }

  if (room.phase === "PERFORMING") {
    if (activeSlot?.type === "draw" && room.drawInApp) {
      bindInteractiveCanvas(room, isActor);
      if (isActor) {
        const syncDrawToolbarUi = () => {
          app.querySelectorAll(".act-col-dot").forEach((dot) => {
            dot.classList.toggle("active", !activityState.isEraser && dot.dataset.col === activityState.brushColor);
          });
          app.querySelector("#ar-tool-pen")?.classList.toggle("active", !activityState.isEraser);
          app.querySelector("#ar-tool-eraser")?.classList.toggle("active", activityState.isEraser);
          app.querySelectorAll(".ar-sz").forEach((sb) => {
            sb.classList.toggle("active", Number(sb.dataset.sz) === activityState.brushSize);
          });
        };
        app.querySelectorAll(".act-col-dot").forEach((b) => {
          b.onclick = () => {
            activityState.brushColor = b.dataset.col;
            activityState.isEraser = false;
            syncDrawToolbarUi();
          };
        });
        const penBtn = app.querySelector("#ar-tool-pen");
        if (penBtn) penBtn.onclick = () => { activityState.isEraser = false; syncDrawToolbarUi(); };
        const erBtn = app.querySelector("#ar-tool-eraser");
        if (erBtn) erBtn.onclick = () => { activityState.isEraser = true; syncDrawToolbarUi(); };
        app.querySelectorAll(".ar-sz").forEach((b) => {
          b.onclick = () => { activityState.brushSize = Number(b.dataset.sz); syncDrawToolbarUi(); };
        });
        const undoBtn = app.querySelector("#ar-tool-undo");
        if (undoBtn) undoBtn.onclick = () => {
          activityState.strokes.pop();
          redrawCanvasOnDom();
          syncStrokesToFirebase(room.code, activityState.strokes);
        };
        const clrBtn = app.querySelector("#ar-tool-clear");
        if (clrBtn) clrBtn.onclick = () => {
          activityState.strokes = [];
          redrawCanvasOnDom();
          syncStrokesToFirebase(room.code, []);
        };
      }
    }

    const resolveWithWinner = async (winnerPawnId) => {
      const maxPos = (room.boardColors?.length || 31) - 1;
      let winName = "";
      let finishedWinner = "";
      const nextPawns = (room.pawns || []).map((pw) => {
        if (winnerPawnId && pw.id === winnerPawnId) {
          winName = pw.name;
          const np = Math.min(maxPos, Number(pw.pos || 0) + Number(room.chosenPoints || 3));
          if (np >= maxPos) finishedWinner = pw.id;
          return { ...pw, pos: np };
        }
        return pw;
      });
      if (winnerPawnId) deps?.playSfx?.("win");
      if (finishedWinner && room.isPublic) unregisterPublicRoom("activity", room.code);
      const prevDiscards = Array.isArray(room.discardHistory) ? room.discardHistory : [];
      const newDiscardEntry = room.currentCard
        ? {
            card: room.currentCard,
            selectedColor: room.selectedColor || "",
            actorName: activePlayer?.name || "Игрок",
            pawnName: curPawn?.name || "Команда",
            pawnColor: curPawn?.color || "#cc1d1d",
            guessed: !!winnerPawnId,
            winnerName: winName,
            round: room.round || 1,
          }
        : null;
      const nextDiscards = newDiscardEntry ? [newDiscardEntry, ...prevDiscards].slice(0, 40) : prevDiscards;
      await putRoom({
        ...room,
        pawns: nextPawns,
        discardHistory: nextDiscards,
        winnerPawnId: finishedWinner,
        lastResult: {
          guessed: !!winnerPawnId,
          winnerPawnId: winnerPawnId || "",
          winnerName: winName,
          points: room.chosenPoints,
          word: activeSlot?.word || "",
          openRound: !room.circularMode && !!activeSlot?.openRound,
        },
        phase: finishedWinner ? "FINISHED" : "ROUND_END",
      });
    };

    if (isActor) {
      const winBtn = app.querySelector("#ar-win");
      if (winBtn) winBtn.onclick = () => resolveWithWinner(room.activePawnId);
      app.querySelectorAll(".ar-open-win").forEach((b) => {
        b.onclick = () => resolveWithWinner(b.dataset.pawn);
      });
      const failBtn = app.querySelector("#ar-fail");
      if (failBtn) failBtn.onclick = () => resolveWithWinner("");
    }
  }

  if (room.phase === "ROUND_END") {
    const nextBtn = app.querySelector("#ar-next");
    if (nextBtn) nextBtn.onclick = () => putRoom(buildTurnState(room, (room.turnIdx || 0) + 1));
  }
  if (room.phase === "FINISHED") {
    const lobBtn = app.querySelector("#ar-lobby");
    if (lobBtn) lobBtn.onclick = () => {
      disposeActivity3D();
      if (room.isPublic) {
        registerPublicRoom({ mode: "activity", code: room.code, name: room.roomName || room.code, players: Object.keys(room.players || {}).length });
      }
      putRoom({
        ...room,
        phase: "LOBBY",
        round: 0,
        winnerPawnId: "",
        currentCard: null,
        selectedColor: "",
        lastResult: null,
        discardHistory: [],
        usedCardIds: [],
        pawns: [],
        boardColors: [],
        spectators: {},
      });
    };
  }
}

export async function activityAdminBotStep(botIds, manual = false) {
  const r = activityState.room;
  if (!r || !botIds?.length) return null;
  const botSet = new Set(botIds);
  if (!botSet.has(r.activePlayerId)) return null;
  const ap = r.players?.[r.activePlayerId];

  if (r.phase === "CHOOSE_CARD") {
    const pts = [3, 4, 5][Math.floor(Math.random() * 3)];
    const card = drawActivityCard(activityState.db, pts, r.usedCardIds || []);
    if (!card) return null;
    const pawn = (r.pawns || []).find((p) => p.id === r.activePawnId);
    const cellColor = pawn && pawn.pos > 0 ? (r.boardColors || [])[pawn.pos] : "";
    const color = cellColor && card.words?.[cellColor] ? cellColor : Object.keys(card.words || { green: "" })[0];
    await putRoom({
      ...r,
      chosenPoints: pts,
      currentCard: card,
      selectedColor: color,
      usedCardIds: [...(r.usedCardIds || []), card.id],
      phase: "READY",
    });
    return `🤖 ${ap?.name} выбрал карту на ${pts} очк.`;
  }

  if (r.phase === "READY") {
    await putRoom({ ...r, phase: "ACTING", timerStartedAt: Date.now() });
    return `🤖 ${ap?.name} начал раунд Активити`;
  }

  if (r.phase === "ACTING" && manual) {
    const pawns = (r.pawns || []).map((p) =>
      p.id === r.activePawnId ? { ...p, pos: Math.min((r.trackLength || 30), (p.pos || 0) + (r.chosenPoints || 3)) } : p
    );
    const winner = pawns.find((p) => p.pos >= (r.trackLength || 30));
    await putRoom({
      ...r,
      pawns,
      phase: winner ? "FINISHED" : "RESULT",
      winnerPawnId: winner ? winner.id : "",
      lastResult: { guessed: true, winnerPawnId: r.activePawnId, points: r.chosenPoints || 3 },
    });
    return `🤖 ${ap?.name} выполнил задание (+${r.chosenPoints || 3})`;
  }

  return null;
}
