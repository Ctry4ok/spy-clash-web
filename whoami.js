// Игра «Кто я?» (Стикер на лоб) - На одном устройстве + Онлайн (Firebase /rooms/whoami_<CODE>.json)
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

export const whoAmIState = {
  db: null,
  room: null,
  myId: "",
  error: "",
  loading: false,
  joinCode: "",
  copiedCode: false,
  pollTimer: null,
  inFlightWrites: 0,
  writeEpoch: 0,
  awardedRoundKey: "",
  wordDraft: "",
  lastPhase: "",
  // Offline state
  offlinePhase: "setup", // setup | writing | playing
  offlinePlayers: ["Игрок 1", "Игрок 2", "Игрок 3"],
  offlineCategory: "all",
  offlineManual: false,
  offlineWriteIdx: 0,
  offlineWords: [], // [{ name, word, guessed }]
  offlineForeheadIdx: -1,
  offlineForeheadRevealed: false,
};

let deps = null;
export function initWhoAmIModule(d) {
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
  return "w_" + Math.random().toString(36).slice(2, 10);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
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

export async function loadWhoAmIDb() {
  if (whoAmIState.db) return whoAmIState.db;
  const res = await fetch("assets/whoami_words.json?v=88");
  if (!res.ok) throw new Error("Не удалось загрузить базу слов");
  whoAmIState.db = await res.json();
  return whoAmIState.db;
}

function getPoolWords(db, catId) {
  const cats = db?.categories || [];
  if (!catId || catId === "all") {
    return cats.flatMap((c) => c.words || []);
  }
  const found = cats.find((c) => c.id === catId);
  return found ? found.words || [] : cats.flatMap((c) => c.words || []);
}

let _waPollBusy = false;

export function stopWhoAmIPoll() {
  if (whoAmIState.pollTimer) {
    clearInterval(whoAmIState.pollTimer);
    whoAmIState.pollTimer = null;
  }
  _waPollBusy = false;
}

async function putRoom(room) {
  const ts = Math.max(Date.now(), Number(whoAmIState.room?.updatedAt || 0) + 1);
  const stamped = { ...room, updatedAt: ts };
  whoAmIState.writeEpoch += 1;
  whoAmIState.inFlightWrites += 1;
  whoAmIState.room = stamped;
  deps?.render?.();
  try {
    await fbReq("PUT", `/rooms/whoami_${stamped.code}.json`, stamped);
  } finally {
    whoAmIState.inFlightWrites = Math.max(0, whoAmIState.inFlightWrites - 1);
  }
}

function startPoll(code) {
  stopWhoAmIPoll();
  _waPollBusy = false;
  whoAmIState.pollTimer = setInterval(async () => {
    if (_waPollBusy || whoAmIState.inFlightWrites > 0) return;
    if (deps?.getRoute && deps.getRoute() !== "whoami_room") {
      stopWhoAmIPoll();
      return;
    }
    _waPollBusy = true;
    try {
      const ep = whoAmIState.writeEpoch;
      const latest = await fbReq("GET", `/rooms/whoami_${code}.json`);
      if (whoAmIState.inFlightWrites > 0 || whoAmIState.writeEpoch !== ep) return;
      if (!latest) {
        stopWhoAmIPoll();
        clearActiveRoomSession("whoami", code);
        whoAmIState.room = null;
        whoAmIState.error = "Организатор закрыл комнату.";
        deps?.setRoute?.("whoami_hub");
        deps?.render?.();
        return;
      }
      if (whoAmIState.myId && whoAmIState.myId !== latest.hostId && !latest.players?.[whoAmIState.myId]) {
        stopWhoAmIPoll();
        clearActiveRoomSession("whoami", code);
        whoAmIState.room = null;
        whoAmIState.error = "Вы были исключены из комнаты организатором.";
        deps?.setRoute?.("whoami_hub");
        deps?.render?.();
        return;
      }
      if (whoAmIState.room && Number(latest.updatedAt || 0) < Number(whoAmIState.room.updatedAt || 0)) return;
      const prevStr = JSON.stringify(whoAmIState.room);
      const prevPhase = whoAmIState.room?.phase || "";
      whoAmIState.room = latest;
      if (prevPhase && prevPhase !== latest.phase) {
        if (latest.phase === "PLAYING") {
          whoAmIState.wordDraft = "";
          deps?.playGameStart?.();
        } else if (latest.phase === "FINISHED") {
          deps?.playVictory?.();
          deps?.triggerVictoryConfetti?.();
        } else if (latest.phase === "LOBBY") {
          whoAmIState.wordDraft = "";
          whoAmIState.awardedRoundKey = "";
        }
      }
      if (prevStr !== JSON.stringify(latest)) {
        // Не сбрасываем ввод слова в фазе WRITING, если игрок сейчас печатает
        const activeInp = document.getElementById("wa-on-word-inp");
        if (activeInp) whoAmIState.wordDraft = activeInp.value;
        deps?.render?.();
      }
    } catch {} finally {
      _waPollBusy = false;
    }
  }, 1000);
}

export async function whoAmICreateRoom(isPublic = false, opts = {}) {
  const user = getCurrentUser();
  if (!user) {
    deps?.setRoute?.("profile");
    deps?.render?.();
    return "";
  }
  whoAmIState.loading = true;
  whoAmIState.error = "";
  deps?.render?.();
  try {
    await loadWhoAmIDb();
    const pid = genId();
    const code = genCode();
    const s = opts.settings || {};
    const players = {
      [pid]: {
        id: pid,
        name: user.nick,
        isHost: true,
        userId: String(user.id),
        avatarType: user.avatarType || "default",
        avatarValue: user.avatarValue || "real_01.jpg",
        selectedFrame: user.selectedFrame || "default",
        word: "",
        guessed: false,
        submitted: false,
      },
    };
    if (Array.isArray(opts.seedPlayers)) {
      for (const sp of opts.seedPlayers) {
        const suid = String(sp.userId || sp.id || "");
        if (!suid || suid === String(user.id)) continue;
        const spid = genId();
        players[spid] = {
          id: spid,
          name: sp.name || "Игрок",
          isHost: false,
          isBot: Boolean(sp.isBot),
          userId: suid,
          avatarType: sp.avatarType || "default",
          avatarValue: sp.avatarValue || "real_01.jpg",
          selectedFrame: sp.selectedFrame || "default",
          word: "",
          guessed: false,
          submitted: false,
        };
      }
    }
    const room = {
      code,
      hostId: pid,
      roomName: `Кто я? • ${user.nick}`,
      isPublic: Boolean(isPublic),
      phase: "LOBBY", // LOBBY | WRITING | PLAYING | FINISHED
      manualWords: Boolean(s.whoAmIManual),
      category: s.whoAmITheme || "all",
      order: [],
      players,
      updatedAt: Date.now(),
    };
    whoAmIState.myId = pid;
    whoAmIState.awardedRoundKey = "";
    await putRoom(room);
    if (isPublic) {
      registerPublicRoom({ mode: "whoami", code, name: room.roomName, players: Object.keys(players).length });
    }
    saveActiveRoomSession({ mode: "whoami", code, myId: pid });
    startPoll(code);
    deps?.setRoute?.("whoami_room");
    if (opts.autoStart && Object.keys(players).length >= 2) {
      await startOnlineGame();
    } else {
      deps?.render?.();
    }
    return code;
  } catch (e) {
    whoAmIState.error = `Ошибка создания: ${e.message}`;
    return "";
  } finally {
    whoAmIState.loading = false;
    deps?.render?.();
  }
}

export async function whoAmIJoinByCode(rawCode) {
  const user = getCurrentUser();
  if (!user) {
    deps?.setRoute?.("profile");
    deps?.render?.();
    return false;
  }
  const code = String(rawCode || "").trim().toUpperCase();
  if (code.length < 4) return false;
  whoAmIState.loading = true;
  whoAmIState.error = "";
  deps?.render?.();
  try {
    await loadWhoAmIDb();
    const existing = await fbReq("GET", `/rooms/whoami_${code}.json`);
    if (!existing) {
      whoAmIState.error = `Комната ${code} не найдена.`;
      showTopToast(whoAmIState.error, "crimson");
      return false;
    }
    const myUid = String(user.id || "");
    const existingPlayer = myUid
      ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === myUid)
      : null;

    if (existing.phase !== "LOBBY") {
      if (existing.phase === "FINISHED") {
        whoAmIState.error = `В комнате ${code} партия уже завершилась.`;
        showTopToast(whoAmIState.error, "crimson");
        return false;
      }
      if (existingPlayer && existingPlayer.id) {
        whoAmIState.myId = existingPlayer.id;
        whoAmIState.room = existing;
        whoAmIState.wordDraft = "";
        saveActiveRoomSession({ mode: "whoami", code, myId: existingPlayer.id, autoResume: true });
        startPoll(code);
        deps?.setRoute?.("whoami_room");
        deps?.render?.();
        showTopToast("🔄 Вы вошли в партию!", "emerald");
        return true;
      }
      whoAmIState.error = `В комнате ${code} партия уже началась.`;
      showTopToast(whoAmIState.error, "crimson");
      return false;
    }
    // Если уже в лобби по userId - возвращаем на своё место без дубликата!
    if (existingPlayer && existingPlayer.id) {
      whoAmIState.myId = existingPlayer.id;
      whoAmIState.room = existing;
      whoAmIState.wordDraft = "";
      saveActiveRoomSession({ mode: "whoami", code, myId: existingPlayer.id });
      startPoll(code);
      deps?.setRoute?.("whoami_room");
      deps?.render?.();
      return true;
    }
    const pid = genId();
    const me = {
      id: pid,
      name: user.nick,
      isHost: false,
      userId: String(user.id),
      avatarType: user.avatarType || "default",
      avatarValue: user.avatarValue || "real_01.jpg",
      selectedFrame: user.selectedFrame || "default",
      word: "",
      guessed: false,
      submitted: false,
    };
    const ts = Math.max(Date.now(), Number(existing.updatedAt || 0) + 1);
    await fbReq("PUT", `/rooms/whoami_${code}/players/${pid}.json`, me);
    await fbReq("PUT", `/rooms/whoami_${code}/updatedAt.json`, ts).catch(() => {});
    whoAmIState.myId = pid;
    whoAmIState.awardedRoundKey = "";
    whoAmIState.room = { ...existing, updatedAt: ts, players: { ...(existing.players || {}), [pid]: me } };
    saveActiveRoomSession({ mode: "whoami", code, myId: pid });
    startPoll(code);
    deps?.setRoute?.("whoami_room");
    deps?.render?.();
    return true;
  } catch (e) {
    whoAmIState.error = `Ошибка входа: ${e.message}`;
    showTopToast(whoAmIState.error, "crimson");
    return false;
  } finally {
    whoAmIState.loading = false;
    deps?.render?.();
  }
}

export async function whoAmIResumeRoom(rawCode, savedMyId) {
  const code = String(rawCode || "").trim().toUpperCase();
  let pid = String(savedMyId || "");
  if (code.length < 4 || !pid) return false;
  try {
    await loadWhoAmIDb();
    const existing = await fbReq("GET", `/rooms/whoami_${code}.json`);
    if (!existing) return false;
    if (!existing.players?.[pid] && existing.hostId !== pid) {
      const uid = String(getCurrentUser()?.id || "");
      const byUid = uid ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === uid) : null;
      if (byUid && byUid.id) pid = byUid.id;
      else return false;
    }
    whoAmIState.myId = pid;
    whoAmIState.awardedRoundKey = "";
    whoAmIState.wordDraft = "";
    whoAmIState.room = existing;
    saveActiveRoomSession({ mode: "whoami", code, myId: pid, autoResume: true });
    if (existing.isPublic && existing.hostId === pid && existing.phase === "LOBBY") {
      registerPublicRoom({ mode: "whoami", code, name: existing.roomName || "Кто я?", players: Object.keys(existing.players || {}).length });
    }
    startPoll(code);
    deps?.setRoute?.("whoami_room");
    deps?.render?.();
    return true;
  } catch {
    return false;
  }
}

export async function whoAmILeaveRoom() {
  stopWhoAmIPoll();
  const r = whoAmIState.room;
  const pid = whoAmIState.myId;
  const isActiveGame = Boolean(r && r.phase && r.phase !== "LOBBY" && r.phase !== "FINISHED");
  whoAmIState.room = null;
  whoAmIState.wordDraft = "";
  if (isActiveGame && r && pid) {
    markActiveRoomManualLeave("whoami", r.code);
    return;
  }
  clearActiveRoomSession("whoami", r?.code || "");
  if (r && pid) {
    try {
      if (r.phase === "FINISHED") {
        // Не удаляем комнату на экране итогов, чтобы остальные успели посмотреть слова
        if (r.isPublic && r.hostId === pid) unregisterPublicRoom("whoami", r.code);
      } else if (r.hostId === pid) {
        await fbReq("DELETE", `/rooms/whoami_${r.code}.json`);
        if (r.isPublic) unregisterPublicRoom("whoami", r.code);
      } else {
        await fbReq("DELETE", `/rooms/whoami_${r.code}/players/${pid}.json`);
        if (Array.isArray(r.order) && r.order.includes(pid)) {
          const nextOrder = r.order.filter((id) => id !== pid);
          await fbReq("PUT", `/rooms/whoami_${r.code}/order.json`, nextOrder).catch(() => {});
        }
        await fbReq("PUT", `/rooms/whoami_${r.code}/updatedAt.json`, Math.max(Date.now(), Number(r.updatedAt || 0) + 1)).catch(() => {});
      }
    } catch {}
  }
}

function sortedRoomPlayers(r) {
  return Object.values(r?.players || {}).sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });
}

async function startOnlineGame() {
  const r = whoAmIState.room;
  if (!r || r.hostId !== whoAmIState.myId) return;
  const plist = sortedRoomPlayers(r);
  if (plist.length < 2) return;
  const db = await loadWhoAmIDb();
  const order = shuffle(plist.map((p) => p.id));
  const nextPlayers = {};

  if (r.manualWords) {
    plist.forEach((p) => {
      nextPlayers[p.id] = { ...p, word: "", guessed: false, submitted: false };
    });
    await putRoom({ ...r, phase: "WRITING", order, players: nextPlayers });
  } else {
    const pool = shuffle(getPoolWords(db, r.category));
    plist.forEach((p, idx) => {
      nextPlayers[p.id] = { ...p, word: pool[idx % pool.length] || "Загадка", guessed: false, submitted: true };
    });
    deps?.playGameStart?.();
    await putRoom({ ...r, phase: "PLAYING", order, players: nextPlayers });
  }
  if (r.isPublic) unregisterPublicRoom("whoami", r.code);
}

async function submitManualWord(targetId, wordText) {
  const r = whoAmIState.room;
  const myId = whoAmIState.myId;
  const clean = String(wordText || "").trim();
  if (!r || !myId || !targetId || !clean) return;
  whoAmIState.wordDraft = "";
  whoAmIState.writeEpoch += 1;
  whoAmIState.inFlightWrites += 1;
  try {
    const ts = Math.max(Date.now(), Number(r.updatedAt || 0) + 1);
    await Promise.all([
      fbReq("PUT", `/rooms/whoami_${r.code}/players/${targetId}/word.json`, clean),
      fbReq("PUT", `/rooms/whoami_${r.code}/players/${myId}/submitted.json`, true),
      fbReq("PUT", `/rooms/whoami_${r.code}/updatedAt.json`, ts).catch(() => {}),
    ]);
    const latest = await fbReq("GET", `/rooms/whoami_${r.code}.json`);
    if (latest) {
      const allReady = Object.values(latest.players || {}).every((p) => p.submitted && p.word);
      if (allReady && latest.phase === "WRITING") {
        const nextTs = Math.max(Date.now(), Number(latest.updatedAt || 0) + 1);
        await fbReq("PATCH", `/rooms/whoami_${r.code}.json`, { phase: "PLAYING", updatedAt: nextTs });
        whoAmIState.room = { ...latest, phase: "PLAYING", updatedAt: nextTs };
        deps?.playGameStart?.();
      } else {
        whoAmIState.room = latest;
      }
      deps?.render?.();
    }
  } finally {
    whoAmIState.inFlightWrites = Math.max(0, whoAmIState.inFlightWrites - 1);
  }
}

async function forceFillRemainingWordsAndStart() {
  const r = whoAmIState.room;
  if (!r || r.hostId !== whoAmIState.myId || r.phase !== "WRITING") return;
  const db = await loadWhoAmIDb();
  const pool = shuffle(getPoolWords(db, r.category));
  const latest = (await fbReq("GET", `/rooms/whoami_${r.code}.json`).catch(() => r)) || r;
  const nextPlayers = {};
  let poolIdx = 0;
  Object.entries(latest.players || {}).forEach(([id, p]) => {
    const word = String(p.word || "").trim() || pool[poolIdx++ % pool.length] || "Загадка";
    nextPlayers[id] = { ...p, word, submitted: true };
  });
  deps?.playGameStart?.();
  await putRoom({ ...latest, phase: "PLAYING", players: nextPlayers });
}

function showConfirmModal(title, message, onYes) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) { onYes(); return; }
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="glass-card gold" style="width:min(88vw,360px);margin:0;text-align:center;padding:20px;">
      <div style="font-size:18px;font-weight:900;color:var(--gold);">${esc(title)}</div>
      <div style="font-size:14px;color:var(--text);margin:10px 0 18px;line-height:1.4;">${esc(message)}</div>
      <div class="grid-2">
        <button class="btn-outline" id="wa-cf-no">Отмена</button>
        <button class="btn-gold" id="wa-cf-yes" style="height:46px;">Да</button>
      </div>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  modal.querySelector("#wa-cf-no").onclick = () => modal.remove();
  modal.querySelector("#wa-cf-yes").onclick = () => { modal.remove(); onYes(); };
}

async function markMyWordGuessed() {
  const r = whoAmIState.room;
  const myId = whoAmIState.myId;
  const me = r?.players?.[myId];
  if (!r || !me || me.guessed || r.phase !== "PLAYING") return;
  deps?.playVictory?.();
  deps?.triggerVictoryConfetti?.();
  const roundKey = `${r.code}_${(r.order || []).join(",")}_${me.word || ""}`;
  if (whoAmIState.awardedRoundKey !== roundKey) {
    whoAmIState.awardedRoundKey = roundKey;
    grantXpAndAchievements(45, { total_games: 1 }, true);
  }
  whoAmIState.writeEpoch += 1;
  whoAmIState.inFlightWrites += 1;
  try {
    await fbReq("PUT", `/rooms/whoami_${r.code}/players/${myId}/guessed.json`, true);
    const latest = (await fbReq("GET", `/rooms/whoami_${r.code}.json`).catch(() => null)) || r;
    const allDone = Object.values(latest.players || {}).every((p) => p.guessed);
    const nextRoom = { ...latest, phase: allDone ? "FINISHED" : "PLAYING", updatedAt: Math.max(Date.now(), Number(latest.updatedAt || 0) + 1) };
    if (allDone) {
      await fbReq("PATCH", `/rooms/whoami_${r.code}.json`, { phase: "FINISHED", updatedAt: nextRoom.updatedAt });
    } else {
      await fbReq("PUT", `/rooms/whoami_${r.code}/updatedAt.json`, nextRoom.updatedAt).catch(() => {});
    }
    whoAmIState.room = nextRoom;
    deps?.render?.();
  } finally {
    whoAmIState.inFlightWrites = Math.max(0, whoAmIState.inFlightWrites - 1);
  }
}

// ===== ЭКРАН 1: ХАБ «КТО Я?» (оформление в стиле Шпион / Clash Royale + жёлтые кнопки) =====
export function renderWhoAmIHub(appEl) {
  const user = getCurrentUser();
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="wa-hub-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Стикер на лоб • 230 слов", "Forehead Sticker • 230 words")}</div>
          <div class="topbar-title">🎭 ${tr("Кто я?", "Who Am I?")}</div>
        </div>
      </div>

      ${whoAmIState.error ? `<div class="error-box">${esc(whoAmIState.error)}</div>` : ""}

      ${
        !user
          ? `
          <div class="glass-card gold" style="text-align:center;padding:24px 18px;">
            <div style="font-size:34px;margin-bottom:8px;">👤</div>
            <div style="font-size:19px;font-weight:800;margin-bottom:6px;">${tr("Войдите в аккаунт", "Sign In Required")}</div>
            <div style="font-size:13.5px;color:var(--text-sec);margin-bottom:16px;">
              ${tr("Для онлайн-игры в «Кто я?» войдите или создайте профиль - ник и аватар подтянутся автоматически.", "Sign in or create a profile to play Who Am I online.")}
            </div>
            <button class="btn-gold" id="wa-go-profile">👤 ${tr("Войти / Создать аккаунт", "Sign In / Create Account")}</button>
          </div>
        `
          : `
          <div class="glass-card gold clickable" id="wa-open-profile" style="padding:14px 16px;">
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

          <button class="btn-gold" id="wa-create" ${whoAmIState.loading ? "disabled" : ""}>
            ${whoAmIState.loading ? tr("Загрузка...", "Loading...") : tr("＋ Создать комнату", "＋ Create Room")}
          </button>

          <button class="btn-outline" id="wa-public" style="margin-top:10px;border-color:rgba(74,222,128,0.55);color:#4ade80;">
            🌐 ${tr("Публичные комнаты", "Public Rooms")}
          </button>

          <fieldset class="join-code-fieldset">
            <legend class="join-code-legend">${tr("Вход по коду", "Join by Code")}</legend>
            <div class="code-input-row">
              <input class="input code-input" id="wa-join-code" maxlength="8" placeholder="A1B2C3" value="${esc(whoAmIState.joinCode)}" />
              <button type="button" class="paste-code-btn" id="wa-paste-code">
                <span>📋</span><span>${tr("Вставить", "Paste")}</span>
              </button>
            </div>
            <div class="code-err-hint" id="wa-code-err">${tr("Введите код комнаты (например, A1B2C3)", "Enter room code (e.g. A1B2C3)")}</div>
            <button class="btn-gold" id="wa-join-btn" style="margin-top:12px;" ${whoAmIState.loading ? "disabled" : ""}>🔑 ${tr("Войти в комнату", "Join Room")}</button>
          </fieldset>
        `
      }

      <button class="btn-outline" id="wa-open-offline" style="margin-top:14px;">📱 ${tr("Играть на одном устройстве", "Play Pass & Play")}</button>
    </div>
  `;

  document.getElementById("wa-hub-back").onclick = () => { whoAmIState.error = ""; deps?.setRoute?.("unified_server"); deps?.render?.(); };
  document.getElementById("wa-open-offline").onclick = async () => {
    await loadWhoAmIDb();
    whoAmIState.offlinePhase = "setup";
    whoAmIState.offlineForeheadIdx = -1;
    deps?.setRoute?.("whoami_offline");
    deps?.render?.();
  };
  const gp = document.getElementById("wa-go-profile") || document.getElementById("wa-open-profile");
  if (gp) gp.onclick = () => { deps?.setRoute?.("profile"); deps?.render?.(); };
  const cr = document.getElementById("wa-create");
  if (cr) cr.onclick = () => openRoomPrivacyChoiceModal((isPub) => whoAmICreateRoom(isPub));
  const pb = document.getElementById("wa-public");
  if (pb) pb.onclick = () => openPublicRoomsModal("whoami", (code) => whoAmIJoinByCode(code));
  const inp = document.getElementById("wa-join-code");
  const errEl = document.getElementById("wa-code-err");
  if (inp) inp.oninput = (e) => {
    whoAmIState.joinCode = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
    inp.value = whoAmIState.joinCode;
    inp.classList.remove("code-input-err");
    inp.placeholder = "A1B2C3";
    errEl?.classList.remove("show");
  };
  const pasteBtn = document.getElementById("wa-paste-code");
  if (pasteBtn) {
    pasteBtn.onclick = async () => {
      const raw = await readClipboardSafe();
      const txt = raw.trim().replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      if (txt) {
        whoAmIState.joinCode = txt;
        if (inp) { inp.value = txt; inp.classList.remove("code-input-err"); }
        errEl?.classList.remove("show");
        showTopToast("Код вставлен!", "emerald");
      } else {
        showTopToast("Буфер обмена пуст", "crimson");
      }
    };
  }
  const jb = document.getElementById("wa-join-btn");
  if (jb) jb.onclick = () => {
    if (whoAmIState.joinCode.trim().length < 4) {
      inp?.classList.add("code-input-err");
      if (inp) inp.placeholder = tr("Введите код", "Enter code");
      errEl?.classList.add("show");
      jb.classList.remove("code-shake");
      void jb.offsetWidth;
      jb.classList.add("code-shake");
      inp?.focus();
      return;
    }
    whoAmIJoinByCode(whoAmIState.joinCode);
  };
}

// ===== ЭКРАН 2: ОФЛАЙН (НА ОДНОМ УСТРОЙСТВЕ) =====
export function renderWhoAmIOffline(appEl) {
  const db = whoAmIState.db;
  if (!db) {
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="wa-load-back">←</button>
          <div class="topbar-title">🤔 Кто я?</div>
        </div>
        <div class="glass-card" id="wa-load-msg" style="text-align:center;padding:30px;">Загрузка слов...</div>
      </div>
    `;
    document.getElementById("wa-load-back").onclick = () => { deps?.setRoute?.("games"); deps?.render?.(); };
    loadWhoAmIDb()
      .then(() => deps?.render?.())
      .catch(() => {
        const el = document.getElementById("wa-load-msg");
        if (el) el.innerHTML = `<div style="color:#ef4444;font-weight:700;">Не удалось загрузить базу слов (нет сети).</div><button class="btn-outline" id="wa-load-retry" style="margin-top:12px;">🔄 Повторить</button>`;
        const rb = document.getElementById("wa-load-retry");
        if (rb) rb.onclick = () => renderWhoAmIOffline(appEl);
      });
    return;
  }

  // Полноэкранный режим «На лоб» (сначала шторка, чтобы игрок не спалил своё слово!)
  if (whoAmIState.offlineForeheadIdx >= 0) {
    const item = whoAmIState.offlineWords[whoAmIState.offlineForeheadIdx];
    const revealed = Boolean(whoAmIState.offlineForeheadRevealed);
    appEl.innerHTML = `
      <div class="screen" style="justify-content:center;align-items:center;text-align:center;gap:18px;">
        <div style="font-size:13px;font-weight:800;color:var(--gold);letter-spacing:1.2px;text-transform:uppercase;">
          📱 ${revealed ? "ДЕРЖИ ТЕЛЕФОН У ЛБА" : "ПРИЛОЖИ ТЕЛЕФОН КО ЛБУ"} • ${esc(item?.name || "")}
        </div>
        ${
          !revealed
            ? `<div class="glass-card gold clickable" id="wa-fh-reveal" style="width:100%;padding:48px 18px;text-align:center;">
                <div style="font-size:44px;margin-bottom:10px;">🙈</div>
                <div style="font-size:20px;font-weight:900;color:var(--gold);">Поверни экран от себя!</div>
                <div style="font-size:13.5px;color:var(--text-sec);margin-top:8px;">Приложи телефон ко лбу и нажми сюда, чтобы открыть слово для друзей</div>
              </div>`
            : `<div class="glass-card gold" style="width:100%;padding:42px 18px;text-align:center;">
                <div style="font-size:36px;font-weight:900;color:var(--text);line-height:1.2;">${esc(item?.word || "?")}</div>
              </div>
              <button class="btn-save-green" id="wa-fh-guessed" style="width:100%;">🎉 Угадал(а)!</button>`
        }
        <button class="btn-outline" id="wa-fh-close" style="width:100%;">← Вернуться к списку</button>
      </div>
    `;
    const revBtn = document.getElementById("wa-fh-reveal");
    if (revBtn) revBtn.onclick = () => {
      whoAmIState.offlineForeheadRevealed = true;
      deps?.render?.();
    };
    const gBtn = document.getElementById("wa-fh-guessed");
    if (gBtn) gBtn.onclick = () => {
      if (item) item.guessed = true;
      whoAmIState.offlineForeheadIdx = -1;
      whoAmIState.offlineForeheadRevealed = false;
      deps?.playVictory?.();
      deps?.triggerVictoryConfetti?.();
      deps?.render?.();
    };
    document.getElementById("wa-fh-close").onclick = () => {
      whoAmIState.offlineForeheadIdx = -1;
      whoAmIState.offlineForeheadRevealed = false;
      deps?.render?.();
    };
    return;
  }

  if (whoAmIState.offlinePhase === "setup") {
    const cats = [{ id: "all", emoji: "🎲", title: "Все темы" }, ...(db.categories || [])];
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="wa-off-back">←</button>
          <div>
            <div class="topbar-sub">Кто я? • На одном устройстве</div>
            <div class="topbar-title">Настройка партии</div>
          </div>
        </div>

        <div class="glass-card gold" style="display:flex;flex-direction:column;gap:10px;">
          <div class="row-between">
            <div style="font-weight:800;">👥 Игроки (${whoAmIState.offlinePlayers.length})</div>
            <div style="display:flex;gap:6px;">
              <button class="chip" id="wa-pl-minus" ${whoAmIState.offlinePlayers.length <= 2 ? "disabled" : ""}>−</button>
              <button class="chip" id="wa-pl-plus" ${whoAmIState.offlinePlayers.length >= 12 ? "disabled" : ""}>+</button>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${whoAmIState.offlinePlayers
              .map(
                (nm, i) => `<input class="input" data-wa-pname="${i}" value="${esc(nm)}" maxlength="18" placeholder="Игрок ${i + 1}" style="height:40px;" />`
              )
              .join("")}
          </div>
        </div>

        <div class="glass-card" style="display:flex;flex-direction:column;gap:10px;">
          <div class="row-between">
            <div>
              <div style="font-weight:800;font-size:14.5px;">✍️ Вписывать слова друг другу</div>
              <div style="font-size:12px;color:var(--text-sec);">${whoAmIState.offlineManual ? "ON: каждый придумывает слово соседу" : "OFF: автоматические слова из базы"}</div>
            </div>
            <button class="toggle-switch ${whoAmIState.offlineManual ? "on" : ""}" id="wa-off-manual"><span class="toggle-knob"></span></button>
          </div>
          ${
            !whoAmIState.offlineManual
              ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
                  ${cats
                    .map(
                      (c) => `<button class="chip ${whoAmIState.offlineCategory === c.id ? "active" : ""}" data-wa-cat="${c.id}">${c.emoji} ${esc(c.title)}</button>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>

        <button class="btn-gold" id="wa-off-start">▶ Начать игру</button>
      </div>
    `;

    document.getElementById("wa-off-back").onclick = () => { deps?.setRoute?.("games"); deps?.render?.(); };
    document.getElementById("wa-pl-minus").onclick = () => {
      if (whoAmIState.offlinePlayers.length > 2) { whoAmIState.offlinePlayers.pop(); deps?.render?.(); }
    };
    document.getElementById("wa-pl-plus").onclick = () => {
      if (whoAmIState.offlinePlayers.length < 12) {
        whoAmIState.offlinePlayers.push(`Игрок ${whoAmIState.offlinePlayers.length + 1}`);
        deps?.render?.();
      }
    };
    appEl.querySelectorAll("[data-wa-pname]").forEach((inp) => {
      inp.oninput = (e) => { whoAmIState.offlinePlayers[Number(inp.dataset.waPname)] = e.target.value; };
    });
    document.getElementById("wa-off-manual").onclick = () => {
      whoAmIState.offlineManual = !whoAmIState.offlineManual;
      deps?.render?.();
    };
    appEl.querySelectorAll("[data-wa-cat]").forEach((btn) => {
      btn.onclick = () => { whoAmIState.offlineCategory = btn.dataset.waCat; deps?.render?.(); };
    });
    document.getElementById("wa-off-start").onclick = () => {
      const names = whoAmIState.offlinePlayers.map((n, i) => String(n || "").trim() || `Игрок ${i + 1}`);
      if (whoAmIState.offlineManual) {
        whoAmIState.offlineWords = names.map((name) => ({ name, word: "", guessed: false }));
        whoAmIState.offlineWriteIdx = 0;
        whoAmIState.offlinePhase = "writing";
      } else {
        const pool = shuffle(getPoolWords(db, whoAmIState.offlineCategory));
        whoAmIState.offlineWords = names.map((name, i) => ({ name, word: pool[i % pool.length] || "Загадка", guessed: false }));
        whoAmIState.offlinePhase = "playing";
        deps?.playGameStart?.();
      }
      deps?.render?.();
    };
    return;
  }

  if (whoAmIState.offlinePhase === "writing") {
    const idx = whoAmIState.offlineWriteIdx;
    const total = whoAmIState.offlineWords.length;
    const writer = whoAmIState.offlineWords[idx];
    const targetIdx = (idx + 1) % total;
    const target = whoAmIState.offlineWords[targetIdx];
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="wa-off-wback">←</button>
          <div>
            <div class="topbar-sub">Загадываем слова (${idx + 1}/${total})</div>
            <div class="topbar-title">✍️ Слово соседу</div>
          </div>
        </div>
        <div class="glass-card gold" style="text-align:center;display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:14px;color:var(--text-sec);">Передайте телефон игроку:</div>
          <div style="font-size:22px;font-weight:900;color:var(--gold);">${esc(writer.name)}</div>
          <div style="font-size:14px;color:var(--text);">
            Придумай слово (персонажа / предмет) для игрока <b style="color:var(--gold);">${esc(target.name)}</b>:
          </div>
          <input class="input" id="wa-manual-word-inp" maxlength="32" placeholder="Например: Шрек или Пингвин" />
          <button class="btn-outline" id="wa-manual-rand" style="height:40px;font-size:13px;">🎲 Случайное слово из базы</button>
          <button class="btn-gold" id="wa-manual-next">${idx + 1 < total ? "✓ Сохранить и передать дальше" : "▶ Сохранить и начать!"}</button>
        </div>
      </div>
    `;
    document.getElementById("wa-off-wback").onclick = () => {
      deps?.showExitConfirmModal?.(() => { whoAmIState.offlinePhase = "setup"; deps?.render?.(); });
    };
    document.getElementById("wa-manual-rand").onclick = () => {
      const pool = getPoolWords(db, "all");
      const pick = pool[Math.floor(Math.random() * pool.length)] || "Шрек";
      const inpEl = document.getElementById("wa-manual-word-inp");
      if (inpEl) inpEl.value = pick;
    };
    document.getElementById("wa-manual-next").onclick = () => {
      const val = document.getElementById("wa-manual-word-inp").value.trim();
      if (!val) { showTopToast("Введите слово!", "crimson"); return; }
      whoAmIState.offlineWords[targetIdx].word = val;
      if (idx + 1 < total) {
        whoAmIState.offlineWriteIdx += 1;
      } else {
        whoAmIState.offlinePhase = "playing";
        deps?.playGameStart?.();
      }
      deps?.render?.();
    };
    return;
  }

  // Playing offline
  const allGuessed = whoAmIState.offlineWords.every((w) => w.guessed);
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="wa-off-pback">←</button>
        <div>
          <div class="topbar-sub">Кто я? • На одном устройстве</div>
          <div class="topbar-title">🎭 Игроки</div>
        </div>
      </div>

      ${allGuessed ? `<div class="glass-card gold" style="text-align:center;color:#4ade80;font-weight:900;">🎉 Все игроки угадали свои слова!</div>` : ""}

      <div style="display:flex;flex-direction:column;gap:10px;">
        ${whoAmIState.offlineWords
          .map(
            (item, i) => `
          <div class="glass-card ${item.guessed ? "" : "gold"}" style="display:flex;flex-direction:column;gap:8px;${item.guessed ? "opacity:0.75;border-color:rgba(74,222,128,0.5);" : ""}">
            <div class="row-between">
              <div style="font-weight:900;font-size:16px;">${item.guessed ? "✅ " : "🎭 "}${esc(item.name)}</div>
              <span class="pill" style="font-size:11px;${item.guessed ? "color:#4ade80;border-color:#4ade80;" : ""}">${item.guessed ? "УГАДАЛ(А)" : "В ИГРЕ"}</span>
            </div>
            ${
              item.guessed
                ? `<div style="font-size:15px;font-weight:800;color:var(--gold);">Слово: ${esc(item.word)}</div>`
                : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <button class="btn-outline" data-wa-fh="${i}" style="height:40px;font-size:13px;">📱 На лоб</button>
                    <button class="btn-save-green" data-wa-done="${i}" style="height:40px;font-size:13px;">✓ Угадал</button>
                  </div>`
            }
          </div>
        `
          )
          .join("")}
      </div>

      <button class="btn-gold" id="wa-off-restart" style="margin-top:8px;">🔄 Новый раунд</button>
    </div>
  `;
  document.getElementById("wa-off-pback").onclick = () => {
    showConfirmModal("Выйти из партии?", "Текущий раунд будет сброшен.", () => {
      whoAmIState.offlinePhase = "setup";
      deps?.render?.();
    });
  };
  document.getElementById("wa-off-restart").onclick = () => { whoAmIState.offlinePhase = "setup"; deps?.render?.(); };
  appEl.querySelectorAll("[data-wa-fh]").forEach((btn) => {
    btn.onclick = () => {
      whoAmIState.offlineForeheadIdx = Number(btn.dataset.waFh);
      whoAmIState.offlineForeheadRevealed = false;
      deps?.render?.();
    };
  });
  appEl.querySelectorAll("[data-wa-done]").forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.waDone);
      whoAmIState.offlineWords[idx].guessed = true;
      deps?.playVictory?.();
      if (whoAmIState.offlineWords.every((w) => w.guessed)) {
        deps?.triggerVictoryConfetti?.();
      }
      deps?.render?.();
    };
  });
}

// ===== ЭКРАН 3: ОНЛАЙН КОМНАТА «КТО Я?» =====
export function renderWhoAmIRoom(appEl) {
  const r = whoAmIState.room;
  if (!r) {
    deps?.setRoute?.("whoami_hub");
    deps?.render?.();
    return;
  }
  const myId = whoAmIState.myId;
  const isHost = r.hostId === myId;
  const me = r.players?.[myId];
  const players = sortedRoomPlayers(r);
  const db = whoAmIState.db;
  const cats = [{ id: "all", emoji: "🎲", title: "Все темы" }, ...(db?.categories || [])];

  let bodyHtml = "";
  if (r.phase === "LOBBY") {
    const ready = players.length >= 2;
    bodyHtml = `
      <div class="glass-card gold clickable" id="wa-copy-code" style="text-align:center;">
        <div class="eyebrow">Код комнаты</div>
        <div class="code-banner">${esc(r.code)}</div>
        <div style="font-size:13px;color:${whoAmIState.copiedCode ? "var(--emerald)" : "var(--gold)"};">
          ${whoAmIState.copiedCode ? "✓ Код скопирован!" : "📋 Нажмите, чтобы скопировать код"}
        </div>
      </div>

      <button class="btn-outline" id="wa-show-qr" style="height:44px;">📱 Показать QR-код для входа</button>

      <div class="glass-card">
        <div class="row-between" style="margin-bottom:8px;">
          <div style="font-weight:800;">Игроки</div>
          <span class="pill ${ready ? "emerald" : ""}">${players.length}/2 ${ready ? "✓ Готово" : "мин."}</span>
        </div>
        ${players
          .map(
            (p, i) => `
          <div class="row-between lobby-player-row" data-wa-lobby-pid="${esc(p.id)}" style="padding:5px 0;cursor:pointer;">
            <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
              <img src="${avatarImgSrc(p)}" class="profile-avatar-xs ${frameClassFor(p)}" alt="" />
              <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${esc(p.name)}</span>
              ${isFriendUserId(p.userId) ? `<span class="pill emerald" style="font-size:10px;padding:2px 7px;flex-shrink:0;">🤝 Друг</span>` : ""}
            </div>
            ${
              p.isHost
                ? `<span class="pill">ХОСТ</span>`
                : isHost
                  ? `<button class="back-btn" data-wa-kick="${esc(p.id)}" style="width:32px;height:32px;font-size:14px;color:var(--crimson);border-color:rgba(229,57,53,0.4);">✕</button>`
                  : ""
            }
          </div>
        `
          )
          .join("")}
      </div>

      ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

      <div class="glass-card gold ${isHost ? "" : "readonly-host-box"}">
        <div class="${isHost ? "" : "readonly-host-controls"}" style="display:flex;flex-direction:column;gap:10px;">
          <div class="row-between">
            <div>
              <div style="font-weight:800;font-size:14.5px;">✍️ Вписывать слова друг другу</div>
              <div style="font-size:12px;color:var(--text-sec);">${r.manualWords ? "ON: каждый придумывает слово соседу" : "OFF: автоматические слова из базы"}</div>
            </div>
            <button class="toggle-switch ${r.manualWords ? "on" : ""}" id="wa-toggle-manual" ${isHost ? "" : "disabled"}><span class="toggle-knob"></span></button>
          </div>
          ${
            !r.manualWords
              ? `<div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${cats
                    .map(
                      (c) => `<button class="chip ${r.category === c.id ? "active" : ""}" data-wa-rcat="${c.id}" ${isHost ? "" : "disabled"}>${c.emoji} ${esc(c.title)}</button>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>
      </div>

      ${
        isHost
          ? `<button class="btn-gold" id="wa-start-online" ${ready ? "" : "disabled"}>${ready ? "▶ Начать игру «Кто я?»" : "Нужно минимум 2 игрока"}</button>`
          : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">Ожидаем старт от организатора...</div>`
      }
    `;
  } else if (r.phase === "WRITING") {
    const ord = r.order || players.map((p) => p.id);
    const myIdx = ord.indexOf(myId);
    const targetId = ord[(myIdx + 1) % ord.length];
    const target = r.players?.[targetId];
    const doneCnt = players.filter((p) => p.submitted).length;
    bodyHtml = me?.submitted
      ? `
        <div class="glass-card gold" style="text-align:center;">
          <div style="font-size:32px;margin-bottom:6px;">⏳</div>
          <div style="font-size:17px;font-weight:900;color:var(--gold);">Слово загадано!</div>
          <div style="font-size:13px;color:var(--text-sec);margin-top:6px;">Ждём остальных игроков (${doneCnt}/${players.length})...</div>
        </div>
        ${isHost ? `<button class="btn-outline" id="wa-force-fill-start" style="border-color:rgba(245,158,11,0.55);color:#f59e0b;height:42px;font-size:13px;">🎲 Выдать случайные слова оставшимся и начать</button>` : ""}
      `
      : `
        <div class="glass-card gold" style="text-align:center;display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:12px;font-weight:900;color:var(--gold);letter-spacing:1px;">ЗАГАДАЙ СЛОВО СОСЕДУ (${doneCnt}/${players.length})</div>
          <div style="font-size:15px;">Придумай слово (персонажа, животное, предмет) для игрока:</div>
          <div style="font-size:22px;font-weight:900;color:var(--gold);">${esc(target?.name || "?")}</div>
          <input class="input" id="wa-on-word-inp" maxlength="32" placeholder="Например: Капибара или Шрек" value="${esc(whoAmIState.wordDraft || "")}" />
          <button class="btn-outline" id="wa-on-word-rand" style="height:40px;font-size:13px;">🎲 Случайное слово из базы</button>
          <button class="btn-gold" id="wa-on-word-send" data-target="${esc(targetId)}">✓ Отправить слово</button>
        </div>
        ${isHost ? `<button class="btn-outline" id="wa-force-fill-start" style="border-color:rgba(245,158,11,0.55);color:#f59e0b;height:42px;font-size:13px;">🎲 Выдать случайные слова оставшимся и начать</button>` : ""}
      `;
  } else {
    const finished = r.phase === "FINISHED";
    bodyHtml = `
      ${
        finished
          ? `<div class="glass-card gold" style="text-align:center;color:#4ade80;font-weight:900;font-size:16px;">🏆 Раунд завершён! Все слова открыты.</div>`
          : `<div class="glass-card" style="text-align:center;font-size:13px;color:var(--text-sec);">Задавай вопросы «да/нет»! Ты видишь слова всех остальных, кроме своего.</div>`
      }
      <div style="display:flex;flex-direction:column;gap:9px;">
        ${players
          .map((p) => {
            const isMe = p.id === myId;
            const showWord = !isMe || p.guessed || finished;
            return `
              <div class="glass-card ${isMe ? "gold" : ""}" style="display:flex;flex-direction:column;gap:6px;${p.guessed ? "border-color:rgba(74,222,128,0.6);" : ""}">
                <div class="row-between">
                  <div style="display:flex;align-items:center;gap:9px;">
                    <img src="${avatarImgSrc(p)}" class="profile-avatar-xs ${frameClassFor(p)}" alt="" />
                    <span style="font-weight:800;">${esc(p.name)}${isMe ? " (Вы)" : ""}</span>
                  </div>
                  <span class="pill" style="font-size:10.5px;${p.guessed ? "color:#4ade80;border-color:#4ade80;" : ""}">${p.guessed ? "✅ УГАДАЛ(А)" : "🎭 В ИГРЕ"}</span>
                </div>
                <div style="padding:10px 12px;border-radius:11px;background:rgba(232,200,114,0.1);border:1px solid var(--gold-border);text-align:center;font-size:17px;font-weight:900;color:${showWord ? "var(--gold)" : "var(--text-muted)"};">
                  ${showWord ? esc(p.word || "?") : "❓ Твоё слово скрыто"}
                </div>
                ${isMe && !p.guessed && !finished ? `<button class="btn-save-green" id="wa-i-guessed" style="width:100%;">🎉 Я угадал(а) своё слово!</button>` : ""}
              </div>
            `;
          })
          .join("")}
      </div>
      ${
        isHost
          ? finished
            ? `<button class="btn-gold" id="wa-back-lobby">🔄 Новая партия (в лобби)</button>`
            : `<button class="btn-outline" id="wa-finish-now" style="margin-top:6px;">Завершить раунд</button>`
          : ""
      }
    `;
  }

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="wa-leave">←</button>
        <div>
          <div class="topbar-sub">Кто я? • ${r.phase === "LOBBY" ? "Лобби" : r.phase === "WRITING" ? "Загадываем слова" : "В игре"}</div>
          <div class="topbar-title">Код: ${esc(r.code)}</div>
        </div>
      </div>
      ${bodyHtml}
    </div>
  `;

  document.getElementById("wa-leave").onclick = () => {
    deps?.showExitConfirmModal?.(async () => {
      await whoAmILeaveRoom();
      deps?.setRoute?.("whoami_hub");
      deps?.render?.();
    });
  };
  const copyEl = document.getElementById("wa-copy-code");
  if (copyEl) {
    copyEl.onclick = async () => {
      const ok = await copyTextSafe(r.code);
      if (ok) {
        whoAmIState.copiedCode = true;
        deps?.render?.();
      } else {
        showTopToast("Не удалось скопировать", "crimson");
      }
    };
  }
  const qrBtn = document.getElementById("wa-show-qr");
  if (qrBtn) qrBtn.onclick = () => deps?.openQrRoomModal?.(r.code, "whoami");
  if (r.phase === "LOBBY") {
    bindLobbyFriendsInvite(appEl, { code: r.code, mode: "whoami" });
    appEl.querySelectorAll("[data-wa-lobby-pid]").forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest("[data-wa-kick]")) return;
        const p = players.find((pl) => pl.id === row.dataset.waLobbyPid);
        if (p) openLobbyPlayerActionsModal(p);
      };
    });
    appEl.querySelectorAll("[data-wa-kick]").forEach((btn) => {
      btn.onclick = async () => {
        const tid = btn.dataset.waKick;
        if (!tid || !isHost || tid === r.hostId) return;
        const nextP = { ...(r.players || {}) };
        delete nextP[tid];
        const ts = Math.max(Date.now(), Number(r.updatedAt || 0) + 1);
        whoAmIState.writeEpoch += 1;
        whoAmIState.inFlightWrites += 1;
        whoAmIState.room = { ...r, players: nextP, updatedAt: ts };
        deps?.render?.();
        try {
          await fbReq("DELETE", `/rooms/whoami_${r.code}/players/${tid}.json`);
          await fbReq("PUT", `/rooms/whoami_${r.code}/updatedAt.json`, ts).catch(() => {});
        } catch {} finally {
          whoAmIState.inFlightWrites = Math.max(0, whoAmIState.inFlightWrites - 1);
        }
      };
    });
  }
  const tm = document.getElementById("wa-toggle-manual");
  if (tm && isHost) tm.onclick = () => putRoom({ ...r, manualWords: !r.manualWords });
  appEl.querySelectorAll("[data-wa-rcat]").forEach((btn) => {
    btn.onclick = () => { if (isHost) putRoom({ ...r, category: btn.dataset.waRcat }); };
  });
  const startBtn = document.getElementById("wa-start-online");
  if (startBtn) startBtn.onclick = () => startOnlineGame();
  const wordInp = document.getElementById("wa-on-word-inp");
  if (wordInp) {
    wordInp.oninput = (e) => { whoAmIState.wordDraft = e.target.value; };
  }
  const wordRandBtn = document.getElementById("wa-on-word-rand");
  if (wordRandBtn) {
    wordRandBtn.onclick = () => {
      const pool = getPoolWords(db, "all");
      const pick = pool[Math.floor(Math.random() * pool.length)] || "Шрек";
      whoAmIState.wordDraft = pick;
      if (wordInp) wordInp.value = pick;
    };
  }
  const forceFillBtn = document.getElementById("wa-force-fill-start");
  if (forceFillBtn) {
    forceFillBtn.onclick = () => {
      showConfirmModal(
        "Запустить раунд?",
        "Игрокам без слова автоматически выдадутся случайные слова из базы, и игра начнётся!",
        () => forceFillRemainingWordsAndStart()
      );
    };
  }
  const sendBtn = document.getElementById("wa-on-word-send");
  if (sendBtn) {
    sendBtn.onclick = () => {
      const val = document.getElementById("wa-on-word-inp")?.value || "";
      if (!val.trim()) { showTopToast("Введите слово!", "crimson"); return; }
      submitManualWord(sendBtn.dataset.target, val);
    };
  }
  const gBtn = document.getElementById("wa-i-guessed");
  if (gBtn) {
    gBtn.onclick = () => {
      showConfirmModal(
        "Точно угадал(а)?",
        "После подтверждения твоё слово откроется у тебя на экране!",
        () => markMyWordGuessed()
      );
    };
  }
  const finBtn = document.getElementById("wa-finish-now");
  if (finBtn) finBtn.onclick = () => putRoom({ ...r, phase: "FINISHED" });
  const blBtn = document.getElementById("wa-back-lobby");
  if (blBtn) {
    blBtn.onclick = () => {
      const resetP = {};
      Object.entries(r.players || {}).forEach(([id, p]) => {
        resetP[id] = { ...p, word: "", guessed: false, submitted: false };
      });
      putRoom({ ...r, phase: "LOBBY", order: [], players: resetP });
      if (r.isPublic) registerPublicRoom({ mode: "whoami", code: r.code, name: r.roomName, players: Object.keys(resetP).length });
    };
  }
}

export async function whoAmIAdminBotStep(botIds) {
  const r = whoAmIState.room;
  if (!r) return null;
  const botSet = new Set(botIds || []);
  if (r.phase === "WRITING") {
    const order = r.order || Object.keys(r.players || {});
    const pendingBot = order.find((id) => botSet.has(id) && !r.players?.[id]?.submitted);
    if (!pendingBot) return null;
    const idx = order.indexOf(pendingBot);
    const targetId = order[(idx + 1) % order.length];
    const pool = (whoAmIState.db?.words || []).map((w) => (typeof w === "string" ? w : w.word || w.ru)).filter(Boolean);
    const fallback = ["Гарри Поттер", "Бэтмен", "Шрек", "Эйнштейн", "Дарт Вейдер", "Человек-паук", "Наполеон", "Пикачу"];
    const src = pool.length ? pool : fallback;
    const word = src[Math.floor(Math.random() * src.length)];
    const prevMyId = whoAmIState.myId;
    whoAmIState.myId = pendingBot;
    try {
      await submitManualWord(targetId, word);
      return `🤖 ${r.players?.[pendingBot]?.name} загадал слово для ${r.players?.[targetId]?.name}`;
    } finally {
      whoAmIState.myId = prevMyId;
    }
  }
  return null;
}
