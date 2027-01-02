// Единый игровой сервер / Главное меню «Играть»:
// - Родные иконки режимов и категорий в кастомных выпадающих списках (1-клик, без багов нативного select)
// - Передача хоста любому игроку в лобби, кик, QR-код, клик по профилю и бейдж друга
// - Кнопки «Список карт» и «Правила игры» с возвратом обратно в лобби
// - Полный набор оригинальных настроек и реальный запуск всех 7 онлайн-игр с авто-подключением всех участников
import { tr } from "./i18n.js?v=88";
import {
  getCurrentUser,
  avatarImgSrc,
  frameClassFor,
  openLobbyPlayerActionsModal,
  renderLobbyFriendsInviteHtml,
  bindLobbyFriendsInvite,
  isFriendUserId,
  showTopToast,
} from "./profile.js?v=156";
import {
  openPublicRoomsModal,
  openRoomPrivacyChoiceModal,
  registerPublicRoom,
  unregisterPublicRoom,
  saveActiveRoomSession,
  clearActiveRoomSession,
  copyTextSafe,
  readClipboardSafe,
} from "./public_rooms.js?v=156";
import { BUNKER_PACK_BADGES } from "./bunker_art.js?v=156";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const UNIFIED_GAMES = [
  {
    id: "spy",
    label: "Шпион",
    icon: "assets/3d/icon_spy_3d.jpg?v=88",
    hasCards: true,
    categories: [
      { id: "classic_spy", label: "Обычный Шпион", icon: "icon-512.png?v=11" },
      { id: "gibdd", label: "Знаки ГИБДД", icon: "assets/gibdd/stop.svg" },
      { id: "clash_royale", label: "Clash Royale", icon: "assets/cat_clash.png" },
      { id: "brawl_stars", label: "Brawl Stars", icon: "assets/cat_brawl.png" },
      { id: "hearthstone", label: "Hearthstone", icon: "assets/cat_hearthstone.png" },
      { id: "minecraft", label: "Minecraft", icon: "assets/cat_minecraft.png" },
      { id: "dota2", label: "Dota 2", icon: "assets/cat_dota2.png" },
      { id: "mix", label: "Микс категорий", icon: "icon-512.png?v=11" },
    ],
  },
  { id: "mafia", label: "Мафия", icon: "assets/3d/icon_mafia_3d.jpg?v=88", hasCards: true, categories: [] },
  {
    id: "bunker",
    label: "Бункер",
    icon: "assets/3d/icon_bunker_3d.jpg?v=88",
    hasCards: true,
    categories: [],
  },
  {
    id: "whoami",
    label: "Кто я?",
    icon: "assets/3d/icon_whoami_3d.jpg?v=88",
    hasCards: false,
    categories: [],
  },
  {
    id: "crocodile",
    label: "Крокодил (жесты)",
    icon: "assets/3d/icon_crocodile_3d.jpg?v=88",
    hasCards: false,
    categories: [],
  },
  {
    id: "alias",
    label: "Элиас (словами)",
    icon: "assets/3d/alias_circle_3d.png?v=156",
    hasCards: false,
    categories: [],
  },
  {
    id: "activity",
    label: "Активити",
    icon: "assets/3d/icon_activity_3d.jpg?v=88",
    hasCards: false,
    categories: [
      { id: "teams", label: "Командный (от 4)", icon: "assets/3d/icon_activity_3d.jpg?v=88" },
      { id: "circle", label: "Круговой (от 3)", icon: "assets/3d/icon_activity_3d.jpg?v=88" },
    ],
  },
];

const CLASSIC_SPY_SUBS = [
  ["cs_city", "Классика и город"],
  ["cs_culture", "Культура и отдых"],
  ["cs_transport", "Транспорт"],
  ["cs_thematic", "Тематические"],
  ["cs_nature", "Природа"],
  ["cs_sport", "Спорт"],
  ["cs_fantasy", "Фэнтези и космос"],
  ["cs_daily", "Повседневные"],
  ["cs_countries_cities", "Страны и города"],
];

const BUNKER_PACK_IDS = ["classic", "dark", "alpha", "fantasy"];

const WHOAMI_THEMES = [
  ["all", "🎲", "Все темы"],
  ["animals", "🐾", "Животные"],
  ["characters", "🎬", "Персонажи кино и игр"],
  ["professions", "💼", "Профессии"],
  ["food", "🍕", "Еда и напитки"],
  ["celebrities", "🌟", "Знаменитости"],
  ["objects", "🎒", "Предметы и вещи"],
];

function defaultSettingsFor() {
  return {
    // Spy
    spyCount: 1,
    spyTimerSec: 300, // 0 = без таймера
    spyChaosMode: false,
    spyElimUntilWin: false,
    spyClassicPools: Object.fromEntries(CLASSIC_SPY_SUBS.map(([k]) => [k, true])),
    spyHsPools: { standard: true, bg: true, heroes: false },
    spyDotaPools: { heroes: true, items: false },
    // Mafia (Классическая сводка всегда; ручная раздача - на следующем экране)
    mafiaAutoHost: false,
    mafiaAutoModId: "",
    mafiaHostIsMod: false,
    mafiaAutoNightSec: 30,
    mafiaAutoDiscSec: 60,
    mafiaAutoNomSec: 45,
    mafiaAutoVoteSec: 30,
    mafiaAutoPauseSec: 4,
    mafiaAutoFakeDead: true,
    mafiaRevealMode: "choice",
    // Bunker
    bunkerExtended: true,
    bunkerExiledCanVote: false,
    bunkerModPlays: true,
    bunkerReproduction: false,
    bunkerPacks: [...BUNKER_PACK_IDS],
    bunkerSeatsOverride: 0, // 0 = авто
    // Who Am I
    whoAmIManual: false,
    whoAmITheme: "all",
    // Crocodile
    crocManualWords: false,
    crocDifficulty: "all",
    crocTimerSec: 60,
    // Alias
    aliasDifficulty: "all",
    aliasTimerSec: 60,
    aliasPenalty: false,
    // Activity
    activityTeamCount: 2,
    activityTrackLen: 30,
    activityTimerSec: 60,
    activityDrawInApp: true,
  };
}

export const hubState = {
  room: null,
  myId: "",
  error: "",
  launching: false,
  pollTimer: null,
  joinCode: "",
  lastLaunchNonce: 0,
  inFlightWrites: 0,
  openDropdown: "", // "" | "game" | "cat"
};

let deps = null;
export function initUnifiedServer(d) {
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

let _hubPollBusy = false;
let _hubVisBound = false;

export function stopUnifiedPoll() {
  if (hubState.pollTimer) { clearInterval(hubState.pollTimer); hubState.pollTimer = null; }
  _hubPollBusy = false;
}

export function resumeUnifiedPoll() {
  if (hubState.room?.code && hubState.myId) {
    saveActiveRoomSession({ mode: "hub", code: hubState.room.code, myId: hubState.myId, autoResume: true });
  }
  if (hubState.room?.code && !hubState.pollTimer) startPoll();
}

export async function leaveUnifiedServer(removeFromFirebase = true) {
  stopUnifiedPoll();
  const r = hubState.room;
  const pid = hubState.myId;
  hubState.room = null;
  hubState.myId = "";
  hubState.openDropdown = "";
  hubState.launching = false;
  if (r?.code) clearActiveRoomSession("hub", r.code);
  if (removeFromFirebase && r?.code && pid) {
    try {
      const latest = (await fbReq("GET", `/rooms/hub_${r.code}.json`).catch(() => null)) || r;
      const players = { ...(latest.players || {}) };
      delete players[pid];
      const remIds = Object.keys(players);
      if (remIds.length === 0) {
        await fbReq("DELETE", `/rooms/hub_${r.code}.json`);
        if (latest.isPublic) unregisterPublicRoom("hub", r.code);
      } else {
        await fbReq("DELETE", `/rooms/hub_${r.code}/players/${pid}.json`);
        const patch = { updatedAt: Date.now() };
        if (String(latest.hostId) === String(pid)) patch.hostId = remIds[0];
        await fbReq("PATCH", `/rooms/hub_${r.code}.json`, patch).catch(() => {});
        if (latest.isPublic) registerPublicRoom({ mode: "hub", code: r.code, name: latest.roomName || `Лобби • ${r.code}`, players: remIds.length });
      }
    } catch {}
  }
}

async function createUnifiedRoom(isPublic = false) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  hubState.error = "";
  const code = genCode();
  const pid = String(user.id);
  const room = {
    code,
    roomName: `Лобби • ${user.nick}`,
    isPublic: Boolean(isPublic),
    phase: "LOBBY",
    hostId: pid,
    selectedGame: "spy",
    selectedCategory: "classic_spy",
    settings: defaultSettingsFor(),
    launchNonce: 0,
    launchCode: "",
    players: {
      [pid]: {
        id: pid,
        userId: pid,
        name: user.nick || "Игрок",
        voiceName: String(user.realName || "").trim(),
        avatarType: user.avatarType || "default",
        avatarValue: user.avatarValue || "real_01.jpg",
        selectedFrame: user.selectedFrame || "default",
      },
    },
    updatedAt: Date.now(),
  };
  await fbReq("PUT", `/rooms/hub_${code}.json`, room);
  if (isPublic) registerPublicRoom({ mode: "hub", code, name: room.roomName, players: 1 });
  hubState.room = room;
  hubState.myId = pid;
  hubState.lastLaunchNonce = 0;
  hubState.openDropdown = "";
  saveActiveRoomSession({ mode: "hub", code, myId: pid });
  startPoll();
  deps?.goRoute("unified_server");
}

export async function joinUnifiedRoom(rawCode) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  hubState.error = "";
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw new Error(tr("Введите код лобби", "Enter lobby code"));
  const room = await fbReq("GET", `/rooms/hub_${code}.json`);
  if (!room || !room.code) throw new Error(tr("Лобби с таким кодом не найдено", "Lobby not found"));
  const pid = String(user.id);
  const me = {
    id: pid,
    userId: pid,
    name: user.nick || "Игрок",
    voiceName: String(user.realName || "").trim(),
    avatarType: user.avatarType || "default",
    avatarValue: user.avatarValue || "real_01.jpg",
    selectedFrame: user.selectedFrame || "default",
  };
  room.players = { ...(room.players || {}), [pid]: me };
  const ts = Math.max(Date.now(), (room.updatedAt || 0) + 1);
  await fbReq("PUT", `/rooms/hub_${code}/players/${pid}.json`, me);
  await fbReq("PATCH", `/rooms/hub_${code}.json`, { updatedAt: ts }).catch(() => {});
  room.updatedAt = ts;
  if (room.isPublic) registerPublicRoom({ mode: "hub", code, name: room.roomName || `Лобби • ${code}`, players: Object.keys(room.players).length });
  hubState.room = room;
  hubState.myId = pid;
  hubState.lastLaunchNonce = room.launchNonce || 0;
  hubState.openDropdown = "";
  saveActiveRoomSession({ mode: "hub", code, myId: pid });
  startPoll();
  deps?.goRoute("unified_server");
}

export async function resumeUnifiedRoom(code) {
  try {
    await joinUnifiedRoom(code);
    return true;
  } catch {
    clearActiveRoomSession("hub", code);
    return false;
  }
}

async function pollUnifiedOnce() {
  if (_hubPollBusy || !hubState.room?.code || document.hidden || hubState.inFlightWrites > 0 || hubState.launching) return;
  _hubPollBusy = true;
  try {
    const fresh = await fbReq("GET", `/rooms/hub_${hubState.room.code}.json`);
    if (hubState.inFlightWrites > 0 || hubState.launching || !hubState.room) return;
    if (!fresh || !fresh.code) {
      stopUnifiedPoll();
      clearActiveRoomSession("hub", hubState.room?.code || "");
      hubState.room = null;
      hubState.myId = "";
      showTopToast("Лобби было закрыто", "crimson");
      if (deps?.getRoute?.() === "unified_server") deps?.rerender();
      return;
    }
    if (hubState.myId && !fresh.players?.[hubState.myId]) {
      stopUnifiedPoll();
      clearActiveRoomSession("hub", hubState.room?.code || "");
      hubState.room = null;
      hubState.myId = "";
      showTopToast("Вы были исключены из лобби", "crimson");
      if (deps?.getRoute?.() === "unified_server") deps?.rerender();
      return;
    }
    const prevNonce = hubState.lastLaunchNonce;
    const prevUpdated = hubState.room?.updatedAt || 0;
    const prevPlayerCount = Object.keys(hubState.room?.players || {}).length;
    const nextPlayerCount = Object.keys(fresh.players || {}).length;
    if ((fresh.updatedAt || 0) < prevUpdated) return;
    hubState.room = fresh;
    if (fresh.launchNonce && fresh.launchNonce > prevNonce && fresh.launchCode && fresh.selectedGame) {
      hubState.lastLaunchNonce = fresh.launchNonce;
      stopUnifiedPoll();
      const joined = await deps?.joinLaunchedGame(fresh.selectedGame, fresh.launchCode, fresh.selectedCategory || "");
      if (joined === false) {
        // Не удалось войти - остаёмся в лобби и продолжаем поллинг!
        hubState.lastLaunchNonce = prevNonce;
        startPoll();
        deps?.rerender();
      }
      return;
    }
    if (deps?.getRoute?.() !== "unified_server") return;
    if (hubState.openDropdown) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === "SELECT" || activeTag === "INPUT") return;
    if ((fresh.updatedAt || 0) !== prevUpdated || nextPlayerCount !== prevPlayerCount) {
      deps?.rerender();
    }
  } catch {} finally {
    _hubPollBusy = false;
  }
}

function startPoll() {
  stopUnifiedPoll();
  if (!_hubVisBound && typeof document !== "undefined") {
    _hubVisBound = true;
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && hubState.pollTimer && hubState.room?.code) {
        pollUnifiedOnce();
      }
    });
  }
  hubState.pollTimer = setInterval(pollUnifiedOnce, 1800);
}

async function patchHub(patch, skipRerender = false) {
  if (!hubState.room?.code) return;
  const ts = Math.max(Date.now(), (hubState.room.updatedAt || 0) + 1);
  const next = { ...hubState.room, ...patch, updatedAt: ts };
  hubState.room = next;
  hubState.inFlightWrites += 1;
  if (!skipRerender) deps?.rerender();
  try {
    await fbReq("PATCH", `/rooms/hub_${next.code}.json`, { ...patch, updatedAt: ts });
  } catch {} finally {
    hubState.inFlightWrites = Math.max(0, hubState.inFlightWrites - 1);
  }
}

function getMinPlayersForHub(gameId, catId, settings) {
  const s = { ...defaultSettingsFor(), ...(settings || {}) };
  if (gameId === "spy") return 3;
  if (gameId === "mafia") return (s.mafiaAutoHost && !s.mafiaHostIsMod) ? 5 : 4;
  if (gameId === "bunker") return (s.bunkerReproduction ? 8 : 6) + (s.bunkerModPlays === false ? 1 : 0);
  if (gameId === "activity") return catId === "circle" ? 3 : Math.max(4, Number(s.activityTeamCount || 2) * 2);
  return 2; // whoami, crocodile, alias
}

function formatSpyTimer(sec) {
  const s = Number(sec || 0);
  if (s <= 0) return "Без таймера";
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r > 0 ? `${m} мин ${r} сек` : `${m} мин`;
}

function openSimpleRulesModal(gameId) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  const texts = {
    spy: "Все игроки, кроме Шпиона(ов), получают одну и ту же карту/локацию. Задавайте друг другу вопросы, чтобы вычислить Шпиона, не раскрыв ему слово!",
    whoami: "Каждому игроку достаётся тайное слово «на лбу», которое видят все, кроме него. Задавайте вопросы с ответом Да/Нет и угадайте, кто вы!",
    crocodile: "Показывайте загаданное слово только жестами и мимикой (без слов и звуков). 1 слово за раунд!",
    alias: "Объясняйте слова только словами (без однокоренных) за время таймера. Свайп вправо = +1 балл, свайп влево = пропуск.",
    activity: "Объясняйте, показывайте или рисуйте задания с карточек на 3, 4 или 5 очков и двигайте фишку команды к финишу!",
  };
  const g = UNIFIED_GAMES.find((x) => x.id === gameId);
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
        ${g?.icon ? `<img src="${g.icon}" style="width:36px;height:36px;border-radius:10px;object-fit:cover;" alt="" />` : ""}
        <div style="font-size:19px;font-weight:900;color:var(--gold);">📖 Правила: ${esc(g?.label || gameId)}</div>
      </div>
      <div style="font-size:14px;line-height:1.5;color:var(--text-sec);margin-bottom:16px;">${esc(texts[gameId] || "")}</div>
      <button class="btn-gold" id="hub-rules-ok">Понятно</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#hub-rules-ok").onclick = () => modal.remove();
  overlayRoot.appendChild(modal);
}

function renderGameSettingsCard(r, activeCatId, isHost, players) {
  const s = { ...defaultSettingsFor(), ...(r.settings || {}) };
  const dis = isHost ? "" : "disabled";
  const g = r.selectedGame || "spy";

  if (g === "spy") {
    const canElim = (s.spyCount || 1) >= 2 || Boolean(s.spyChaosMode);
    const tSec = Number(s.spyTimerSec ?? 300);
    const isCustomSpyT = tSec > 0 && ![180, 300, 480, 600, 900].includes(tSec);
    let catSpecificHtml = "";
    if (activeCatId === "classic_spy") {
      const cp = s.spyClassicPools || defaultSettingsFor().spyClassicPools;
      catSpecificHtml = `
        <div style="padding:10px 0 4px;border-top:1px solid var(--subtle-border);">
          <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;color:var(--gold);">📂 Подсписки Обычного Шпиона</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            ${CLASSIC_SPY_SUBS.map(([k, lbl]) => `<button class="chip ${cp[k] !== false ? "active" : ""}" data-hs-cs="${k}" ${dis} style="font-size:11px;padding:4px 8px;">${lbl}</button>`).join("")}
          </div>
        </div>
      `;
    } else if (activeCatId === "hearthstone") {
      const hp = s.spyHsPools || { standard: true, bg: true, heroes: false };
      catSpecificHtml = `
        <div style="padding:10px 0 4px;border-top:1px solid var(--subtle-border);">
          <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;color:var(--gold);">🃏 Наборы Hearthstone</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button class="chip ${hp.standard ? "active" : ""}" data-hs-hsp="standard" ${dis}>1 vs 1</button>
            <button class="chip ${hp.bg ? "active" : ""}" data-hs-hsp="bg" ${dis}>Поля сражений</button>
            <button class="chip ${hp.heroes ? "active" : ""}" data-hs-hsp="heroes" ${dis}>Герои</button>
          </div>
        </div>
      `;
    } else if (activeCatId === "dota2") {
      const dp = s.spyDotaPools || { heroes: true, items: false };
      catSpecificHtml = `
        <div style="padding:10px 0 4px;border-top:1px solid var(--subtle-border);">
          <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;color:var(--gold);">⚔️ Наборы Dota 2</div>
          <div style="display:flex;gap:6px;">
            <button class="chip ${dp.heroes ? "active" : ""}" data-hs-dotap="heroes" ${dis}>Герои</button>
            <button class="chip ${dp.items ? "active" : ""}" data-hs-dotap="items" ${dis}>Предметы</button>
          </div>
        </div>
      `;
    } else if (activeCatId === "mix") {
      catSpecificHtml = `
        <div style="padding:10px 0 4px;border-top:1px solid var(--subtle-border);">
          <button class="btn-outline" id="hs-open-mix-cfg" ${dis} style="height:38px;font-size:13px;">🧩 Настроить категории и подсписки микса</button>
        </div>
      `;
    }

    return `
      <div class="row-between" style="padding:7px 0;">
        <span style="font-size:13.5px;font-weight:700;">🔪 Количество шпионов: ${s.spyCount || 1}</span>
        <div style="display:flex;gap:6px;">${[1, 2, 3].map((n) => `<button class="chip ${(s.spyCount || 1) === n ? "active" : ""}" data-hs-set="spyCount" data-val="${n}" ${dis}>${n}</button>`).join("")}</div>
      </div>
      <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
        <div class="row-between" style="margin-bottom:6px;">
          <span style="font-size:13.5px;font-weight:700;">⏱ Таймер раунда</span>
          <span style="font-size:12.5px;font-weight:800;color:var(--gold);">${formatSpyTimer(tSec)}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">
          ${[0, 3, 5, 8, 10, 15].map((m) => `<button class="chip ${tSec === m * 60 ? "active" : ""}" data-hs-set="spyTimerSec" data-val="${m * 60}" ${dis} style="font-size:11.5px;padding:4px 8px;">${m === 0 ? "Без таймера" : m + " мин"}</button>`).join("")}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <span style="font-size:12px;color:var(--text-sec);">Своё время (мин : сек):</span>
          <div style="display:flex;align-items:center;gap:4px;">
            <input id="hs-spy-cmin" type="number" min="0" max="120" placeholder="00" value="${isCustomSpyT ? Math.floor(tSec / 60) : ""}" ${dis} class="input" style="width:58px;height:30px;padding:0 6px;text-align:center;font-size:12px;" />
            <span>:</span>
            <input id="hs-spy-csec" type="number" min="0" max="59" placeholder="00" value="${isCustomSpyT ? String(tSec % 60).padStart(2, "0") : ""}" ${dis} class="input" style="width:58px;height:30px;padding:0 6px;text-align:center;font-size:12px;" />
          </div>
        </div>
      </div>
      <div class="row-between" style="padding:8px 0;border-top:1px solid var(--subtle-border);">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">🎲 Режим «Хаос»</div>
          <div style="font-size:11.5px;color:var(--text-sec);">20% все шпионы, 20% все мирные, 60% обычный</div>
        </div>
        <button class="toggle-switch ${s.spyChaosMode ? "on" : ""}" data-hs-tog="spyChaosMode" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:8px 0;border-top:1px solid var(--subtle-border);${canElim ? "" : "opacity:0.45;"}">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">⚖️ Изгнание до победы</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${canElim ? "Роль изгнанного скрыта - игра идёт пока не выгонят всех шпионов" : "Доступно при 2+ шпионах или в режиме хаоса"}</div>
        </div>
        <button class="toggle-switch ${canElim && s.spyElimUntilWin ? "on" : ""}" data-hs-tog="spyElimUntilWin" ${!isHost || !canElim ? "disabled" : ""}><span class="toggle-knob"></span></button>
      </div>
      ${catSpecificHtml}
    `;
  }

  if (g === "mafia") {
    const selAutoId = (s.mafiaAutoModId && r.players?.[String(s.mafiaAutoModId)]) ? String(s.mafiaAutoModId) : String(r.hostId);
    const renderAutoTimerRow = (key, label, val, presets, minV, maxV) => `
      <div style="margin-top:9px;">
        <div class="row-between" style="margin-bottom:4px;">
          <span style="font-size:12px;font-weight:700;">${label}</span>
          <span style="font-size:12px;font-weight:800;color:var(--gold);">${val} сек</span>
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
          ${presets.map((v) => `<button type="button" class="chip ${Number(val) === v ? "active" : ""}" data-hs-set="${key}" data-val="${v}" ${dis} style="font-size:11px;padding:3px 7px;">${v}с</button>`).join("")}
          <input type="number" min="${minV}" max="${maxV}" value="${val}" data-hs-num="${key}" ${dis} class="input" style="width:62px;height:28px;font-size:11.5px;padding:0 6px;text-align:center;" />
        </div>
      </div>
    `;
    const revMode = s.mafiaRevealMode || "choice";
    return `
      <div class="row-between" style="padding:7px 0;${s.mafiaHostIsMod ? "opacity:0.45;" : ""}">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">🤖 Автоведущий (отдельное устройство)</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.mafiaHostIsMod ? "Заблокировано при «Ведущий - хост»" : "Озвучивает фазы, имена и ведёт таймеры"}</div>
        </div>
        <button class="toggle-switch ${s.mafiaAutoHost && !s.mafiaHostIsMod ? "on" : ""}" id="hs-mafia-auto" ${!isHost || s.mafiaHostIsMod ? "disabled" : ""}><span class="toggle-knob"></span></button>
      </div>
      ${
        s.mafiaAutoHost && !s.mafiaHostIsMod
          ? `<div style="padding:10px 11px;border-radius:12px;background:rgba(232,200,114,0.08);border:1px solid rgba(232,200,114,0.28);margin:4px 0 8px;">
               <div style="font-size:12px;font-weight:800;color:var(--gold);margin-bottom:6px;">📱 Устройство Автоведущего (его все слушают):</div>
               <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:4px;">
                 ${players.map((p) => `<button type="button" class="chip ${selAutoId === String(p.id) ? "active" : ""}" data-hs-automod="${esc(p.id)}" ${dis} style="padding:4px 9px;font-size:11.5px;">${selAutoId === String(p.id) ? "🔊 " : ""}${esc(p.name)}</button>`).join("")}
               </div>
               ${renderAutoTimerRow("mafiaAutoNightSec", "🌙 Выбор роли ночью", s.mafiaAutoNightSec || 30, [15, 30, 45, 60], 5, 180)}
               ${renderAutoTimerRow("mafiaAutoDiscSec", "☀️ Обсуждение днём", s.mafiaAutoDiscSec || 60, [30, 60, 120, 180], 10, 600)}
               ${renderAutoTimerRow("mafiaAutoNomSec", "📢 Выставление", s.mafiaAutoNomSec || 45, [20, 30, 45, 60], 10, 300)}
               ${renderAutoTimerRow("mafiaAutoVoteSec", "🗳 Голосование", s.mafiaAutoVoteSec || 30, [15, 30, 45, 60], 10, 300)}
               ${renderAutoTimerRow("mafiaAutoPauseSec", "⏳ Пауза между фазами", s.mafiaAutoPauseSec || 4, [2, 4, 6, 10], 1, 30)}
               <div class="row-between" style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);">
                 <div style="padding-right:8px;">
                   <div style="font-size:12.5px;font-weight:700;">👻 Ход выбывшей не вскрывшейся роли</div>
                   <div style="font-size:11px;color:var(--text-sec);">${s.mafiaAutoFakeDead !== false ? "ON: объявляет роль и завершает ход случайно (5-30с)" : "OFF: выбывшие роли сразу пропускаются"}</div>
                 </div>
                 <button class="toggle-switch ${s.mafiaAutoFakeDead !== false ? "on" : ""}" data-hs-tog="mafiaAutoFakeDead" ${dis}><span class="toggle-knob"></span></button>
               </div>
             </div>`
          : ""
      }
      <div class="row-between" style="padding:8px 0;border-top:1px solid var(--subtle-border);${s.mafiaAutoHost ? "opacity:0.45;" : ""}">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">🎩 Ведущий - хост комнаты</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.mafiaAutoHost ? "Недоступно при включённом Автоведущем" : s.mafiaHostIsMod ? "ON: ведущим станет хост комнаты" : "OFF: ведущий выбирается случайно"}</div>
        </div>
        <button class="toggle-switch ${s.mafiaHostIsMod && !s.mafiaAutoHost ? "on" : ""}" id="hs-mafia-hostmod" ${!isHost || s.mafiaAutoHost ? "disabled" : ""}><span class="toggle-knob"></span></button>
      </div>
      <div style="padding:8px 0 2px;border-top:1px solid var(--subtle-border);">
        <div style="font-size:13.5px;font-weight:700;margin-bottom:3px;">🃏 Показать роль после вылета</div>
        <div style="font-size:11.5px;color:var(--text-sec);margin-bottom:8px;">
          ${revMode === "auto" ? "Роль выбывшего игрока сразу открывается всем" : revMode === "never" ? "Роли выбывших скрыты до конца партии" : "Выбывший сам решает, открыть ли свою карту"}
        </div>
        <div class="segmented">
          ${[["auto", "Автоматически"], ["choice", "По желанию"], ["never", "Нет"]].map(([id, lb]) => `<button class="seg-btn ${revMode === id ? "active" : ""}" data-hs-set="mafiaRevealMode" data-val="${id}" ${dis} style="font-size:11.5px;padding:0 4px;">${lb}</button>`).join("")}
        </div>
      </div>
    `;
  }

  if (g === "bunker") {
    const selectedPacks = Array.isArray(s.bunkerPacks) ? s.bunkerPacks : [...BUNKER_PACK_IDS];
    const seats = Number(s.bunkerSeatsOverride || 0);
    return `
      <div class="row-between" style="padding:7px 0;">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">🔥 Изгнанные у костра</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.bunkerExiledCanVote ? "ON: выбывшие голосуют и получают вторую историю выживания снаружи" : "OFF: выбывшие не голосуют, история за бункером не рассматривается"}</div>
        </div>
        <button class="toggle-switch ${s.bunkerExiledCanVote ? "on" : ""}" data-hs-tog="bunkerExiledCanVote" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:8px 0;border-top:1px solid var(--subtle-border);">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">🎩 Ведущий играет как участник</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.bunkerModPlays !== false ? "ON: хост получает карты и играет со всеми" : "OFF: хост только ведёт игру без карт"}</div>
        </div>
        <button class="toggle-switch ${s.bunkerModPlays !== false ? "on" : ""}" data-hs-tog="bunkerModPlays" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:8px 0;border-top:1px solid var(--subtle-border);">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">👶 Игра с продолжением рода</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.bunkerReproduction ? "ON: мин. 8 игроков, нужна плодовитая пара или гермафродит" : "OFF: мин. 6 игроков, без проверки пола"}</div>
        </div>
        <button class="toggle-switch ${s.bunkerReproduction ? "on" : ""}" data-hs-tog="bunkerReproduction" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div style="padding:9px 0;border-top:1px solid var(--subtle-border);">
        <div style="font-size:13.5px;font-weight:700;margin-bottom:3px;">📦 Сборники карт (${selectedPacks.length}/4)</div>
        <div style="font-size:11.5px;color:var(--text-sec);margin-bottom:6px;">Выберите, какие сборники участвуют в раздаче</div>
        <div class="bk-pack-grid">
          ${BUNKER_PACK_IDS.map((pid) => {
            const pk = BUNKER_PACK_BADGES[pid] || { emoji: "📦", title: pid, color: "#fbbf24" };
            const on = selectedPacks.includes(pid);
            return `<button class="bk-pack-btn ${on ? "active" : ""}" data-hs-bkpack="${pid}" ${dis} style="--pk-col:${pk.color};"><span>${pk.emoji} ${esc(pk.title)}</span><span style="font-size:11px;color:${on ? "#16a34a" : "var(--text-muted)"};">${on ? "ON" : "OFF"}</span></button>`;
          }).join("")}
        </div>
      </div>
      <div class="row-between" style="padding:8px 0 2px;border-top:1px solid var(--subtle-border);">
        <div>
          <div style="font-size:13.5px;font-weight:700;">🏛️ Мест в бункере</div>
          <div style="font-size:11.5px;color:var(--text-sec);">По умолчанию половина игроков</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button class="chip" id="hs-bk-seats-minus" ${dis}>−</button>
          <span style="font-weight:900;min-width:32px;text-align:center;color:var(--gold);">${seats > 0 ? seats : "Авто"}</span>
          <button class="chip" id="hs-bk-seats-plus" ${dis}>+</button>
        </div>
      </div>
    `;
  }

  if (g === "whoami") {
    return `
      <div class="row-between" style="padding:7px 0;">
        <div style="padding-right:8px;">
          <div style="font-size:13.5px;font-weight:700;">✍️ Вписывать слова друг другу</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.whoAmIManual ? "ON: каждый придумывает слово соседу" : "OFF: автоматические слова из базы (230+ слов)"}</div>
        </div>
        <button class="toggle-switch ${s.whoAmIManual ? "on" : ""}" data-hs-tog="whoAmIManual" ${dis}><span class="toggle-knob"></span></button>
      </div>
      ${
        !s.whoAmIManual
          ? `<div style="padding:8px 0 2px;border-top:1px solid var(--subtle-border);">
               <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;color:var(--gold);">📚 Тема слов из базы</div>
               <div style="display:flex;flex-wrap:wrap;gap:6px;">
                 ${WHOAMI_THEMES.map(([id, em, title]) => `<button class="chip ${(s.whoAmITheme || "all") === id ? "active" : ""}" data-hs-set="whoAmITheme" data-val="${id}" ${dis} style="font-size:11.5px;padding:4px 9px;">${em} ${title}</button>`).join("")}
               </div>
             </div>`
          : ""
      }
    `;
  }

  if (g === "crocodile") {
    const diffs = [
      ["all", "Все (430)"],
      ["easy", "🟢 Лёгкие"],
      ["medium", "🟡 Средние"],
      ["hard", "🔴 Сложные"],
    ];
    return `
      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <button class="chip ${!s.crocManualWords ? "active" : ""}" id="hs-croc-db" ${dis} style="flex:1;">📚 База слов</button>
        <button class="chip ${s.crocManualWords ? "active" : ""}" id="hs-croc-man" ${dis} style="flex:1;">✍️ Свои слова</button>
      </div>
      ${
        !s.crocManualWords
          ? `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;">
               ${diffs.map(([id, lbl]) => `<button class="chip ${(s.crocDifficulty || "all") === id ? "active" : ""}" data-hs-set="crocDifficulty" data-val="${id}" ${dis} style="font-size:11.5px;padding:4px 9px;">${lbl}</button>`).join("")}
             </div>`
          : ""
      }
      <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
        <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">⏱ Таймер (сек.):</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${[45, 60, 90].map((t) => `<button class="chip ${(s.crocTimerSec || 60) === t ? "active" : ""}" data-hs-set="crocTimerSec" data-val="${t}" ${dis}>${t} сек</button>`).join("")}
          <input type="number" min="15" max="300" value="${s.crocTimerSec || 60}" data-hs-num="crocTimerSec" ${dis} class="input" style="width:76px;height:32px;text-align:center;font-size:12.5px;padding:0 6px;" />
        </div>
      </div>
      <div class="croc-gesture-banner">
        <span style="font-size:18px;">🙌</span>
        <div style="font-size:12px;font-weight:800;">Только жесты • 1 слово за раунд</div>
      </div>
    `;
  }

  if (g === "alias") {
    return `
      <div style="padding:4px 0 10px;">
        <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">🎯 Сложность слов</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${[["all", "Все (456)"], ["easy", "🟢 Лёгкие"], ["medium", "🟡 Средние"], ["hard", "🔴 Сложные"]].map(([id, lb]) => `<button class="chip ${(s.aliasDifficulty || "all") === id ? "active" : ""}" data-hs-set="aliasDifficulty" data-val="${id}" ${dis} style="font-size:11.5px;padding:4px 9px;">${lb}</button>`).join("")}
        </div>
      </div>
      <div style="padding:8px 0 10px;border-top:1px solid var(--subtle-border);">
        <div style="font-size:13.5px;font-weight:700;margin-bottom:6px;">⏱ Время раунда: ${s.aliasTimerSec || 60} сек</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${[30, 45, 60, 90, 120].map((t) => `<button class="chip ${(s.aliasTimerSec || 60) === t ? "active" : ""}" data-hs-set="aliasTimerSec" data-val="${t}" ${dis}>${t}с</button>`).join("")}
        </div>
      </div>
      <div class="row-between" style="padding:8px 0 2px;border-top:1px solid var(--subtle-border);">
        <div>
          <div style="font-size:13.5px;font-weight:700;">➖ Минус балл за пропуск</div>
          <div style="font-size:11.5px;color:var(--text-sec);">При свайпе влево снимает -1 очко (может уйти в минус)</div>
        </div>
        <button class="toggle-switch ${s.aliasPenalty ? "on" : ""}" data-hs-tog="aliasPenalty" ${dis}><span class="toggle-knob"></span></button>
      </div>
    `;
  }

  if (g === "activity") {
    const isCircle = activeCatId === "circle";
    return `
      ${
        !isCircle
          ? `<div style="padding:4px 0 10px;">
               <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">👥 Количество команд:</div>
               <div style="display:flex;gap:6px;">
                 ${[2, 3, 4].map((n) => `<button class="chip ${(s.activityTeamCount || 2) === n ? "active" : ""}" data-hs-set="activityTeamCount" data-val="${n}" ${dis}>${n} команды</button>`).join("")}
               </div>
             </div>`
          : `<div style="font-size:12px;color:var(--text-sec);padding-bottom:8px;">🔄 В круговом режиме у каждого своя фишка! Один объясняет, соседняя пара угадывает.</div>`
      }
      <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
        <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">🎲 Длина дорожки (клеток):</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${[25, 40, 50].map((n) => `<button class="chip ${(s.activityTrackLen || 30) === n ? "active" : ""}" data-hs-set="activityTrackLen" data-val="${n}" ${dis}>${n}</button>`).join("")}
          <input type="number" min="10" max="100" value="${s.activityTrackLen || 30}" data-hs-num="activityTrackLen" ${dis} class="input" style="width:76px;height:32px;text-align:center;font-size:12.5px;padding:0 6px;" />
        </div>
      </div>
      <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
        <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">⏱ Таймер раунда (сек.):</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${[45, 60, 90].map((t) => `<button class="chip ${(s.activityTimerSec || 60) === t ? "active" : ""}" data-hs-set="activityTimerSec" data-val="${t}" ${dis}>${t} сек</button>`).join("")}
          <input type="number" min="15" max="300" value="${s.activityTimerSec || 60}" data-hs-num="activityTimerSec" ${dis} class="input" style="width:76px;height:32px;text-align:center;font-size:12.5px;padding:0 6px;" />
        </div>
      </div>
      <div style="padding:8px 0 2px;border-top:1px solid var(--subtle-border);">
        <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">🎨 Рисование:</div>
        <div style="display:flex;gap:6px;">
          <button class="chip ${s.activityDrawInApp !== false ? "active" : ""}" id="hs-act-draw-app" ${dis} style="flex:1;font-size:11.5px;">📱 В приложении (холст)</button>
          <button class="chip ${s.activityDrawInApp === false ? "active" : ""}" id="hs-act-draw-paper" ${dis} style="flex:1;font-size:11.5px;">📝 На листочке</button>
        </div>
      </div>
    `;
  }

  return `<div style="font-size:12.5px;color:var(--text-sec);">Готово к запуску!</div>`;
}

function renderCustomDropdown(id, items, selectedId, isHost) {
  const cur = items.find((it) => it.id === selectedId) || items[0];
  const isOpen = hubState.openDropdown === id;
  return `
    <div style="position:relative;">
      <button type="button" class="input" data-hub-dd-btn="${id}" ${isHost ? "" : "disabled"} style="display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:${isHost ? "pointer" : "default"};padding:9px 12px;width:100%;text-align:left;">
        <span style="display:flex;align-items:center;gap:10px;min-width:0;">
          <img src="${cur.icon}" alt="" style="width:28px;height:28px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
          <strong style="font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(cur.label)}</strong>
        </span>
        <span style="font-size:13px;opacity:0.75;">${isOpen ? "▲" : "▼"}</span>
      </button>
      ${
        isOpen && isHost
          ? `
        <div style="margin-top:6px;border-radius:14px;background:var(--surface-strong,rgba(18,22,34,0.98));border:1.5px solid var(--gold-border,rgba(251,191,36,0.4));overflow:hidden;box-shadow:0 12px 28px rgba(0,0,0,0.35);display:flex;flex-direction:column;">
          ${items
            .map(
              (it) => `
            <button type="button" data-hub-dd-pick="${id}" data-pick-val="${it.id}" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:none;border-bottom:1px solid var(--subtle-border);background:${it.id === cur.id ? "rgba(251,191,36,0.16)" : "transparent"};color:var(--text);cursor:pointer;text-align:left;width:100%;">
              <img src="${it.icon}" alt="" style="width:28px;height:28px;border-radius:8px;object-fit:cover;flex-shrink:0;" />
              <span style="font-weight:${it.id === cur.id ? "900" : "700"};font-size:14.5px;flex:1;">${esc(it.label)}</span>
              ${it.id === cur.id ? `<span style="color:var(--gold);font-weight:900;">✓</span>` : ""}
            </button>
          `
            )
            .join("")}
        </div>
      `
          : ""
      }
    </div>
  `;
}

export function renderUnifiedServerScreen(appEl) {
  const user = getCurrentUser();
  const r = hubState.room;

  if (r && !hubState.pollTimer) startPoll();

  if (!r) {
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="hub-back">←</button>
          <div>
            <div class="topbar-sub">${tr("Variety • Играть", "Variety • Play")}</div>
            <div class="topbar-title">🎮 ${tr("Лобби и режимы", "Lobby & Modes")}</div>
          </div>
        </div>
        ${hubState.error ? `<div class="error-box">${esc(hubState.error)}</div>` : ""}

        ${
          user
            ? `
          <div class="glass-card gold">
            <button class="btn-gold" id="hub-create">＋ ${tr("Создать лобби", "Create Lobby")}</button>

            <button class="btn-public-green" id="hub-public" style="margin-top:10px;">
              🌐 ${tr("Публичные комнаты", "Public Rooms")}
            </button>

            <fieldset class="join-code-fieldset" style="margin-top:14px;">
              <legend class="join-code-legend">${tr("Вход по коду", "Join by Code")}</legend>
              <div class="code-input-row">
                <input class="input" id="hub-code-inp" placeholder="A1B2C3" value="${esc(hubState.joinCode)}" maxlength="8" style="text-transform:uppercase;" />
                <button class="chip" id="hub-paste-btn" type="button" title="Вставить" style="height:44px;padding:0 10px;">📋</button>
                <button class="btn-gold" id="hub-join-btn" style="width:auto;padding:0 16px;">${tr("Войти", "Join")}</button>
              </div>
            </fieldset>
          </div>
        `
            : `<button class="btn-gold" id="hub-login">👤 ${tr("Войти в профиль для онлайн-лобби", "Sign in for Online Lobby")}</button>`
        }

        <div class="glass-card" style="margin-top:10px;">
          <div style="font-size:13px;color:var(--text-sec);margin-bottom:8px;">${tr("Игра без интернета на одном телефоне:", "Pass & Play on a single device:")}</div>
          <button class="btn-outline" id="hub-all-games">📱 ${tr("Оффлайн-режим (на одном устройстве)", "Offline Mode (Pass & Play)")}</button>
        </div>
      </div>
    `;
    document.getElementById("hub-back").onclick = () => deps?.goRoute("start");
    document.getElementById("hub-all-games").onclick = () => deps?.goRoute("games");
    const cBtn = document.getElementById("hub-create");
    if (cBtn) {
      cBtn.onclick = () => {
        openRoomPrivacyChoiceModal(async (isPublic) => {
          try { await createUnifiedRoom(isPublic); } catch (e) { hubState.error = e.message; deps?.rerender(); }
        });
      };
    }
    const pBtn = document.getElementById("hub-public");
    if (pBtn) {
      pBtn.onclick = () =>
        openPublicRoomsModal("hub", async (c) => {
          try { await joinUnifiedRoom(c); } catch (e) { hubState.error = e.message; showTopToast(e.message, "crimson"); deps?.rerender(); }
        });
    }
    const inpEl = document.getElementById("hub-code-inp");
    if (inpEl) inpEl.oninput = () => { hubState.joinCode = inpEl.value.toUpperCase(); };
    const pasteBtn = document.getElementById("hub-paste-btn");
    if (pasteBtn) {
      pasteBtn.onclick = async () => {
        const raw = await readClipboardSafe();
        const txt = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
        if (txt && inpEl) {
          inpEl.value = txt;
          hubState.joinCode = txt;
          showTopToast("Код вставлен!", "emerald");
        } else {
          showTopToast("Буфер обмена пуст", "crimson");
        }
      };
    }
    const jBtn = document.getElementById("hub-join-btn");
    if (jBtn) {
      jBtn.onclick = async () => {
        const val = (inpEl?.value || "").trim().toUpperCase();
        if (!val) {
          jBtn.classList.remove("shake-anim");
          void jBtn.offsetWidth;
          jBtn.classList.add("shake-anim");
          if (inpEl) { inpEl.style.borderColor = "#ef4444"; inpEl.placeholder = "Введите код!"; }
          return;
        }
        try { await joinUnifiedRoom(val); } catch (e) { hubState.error = e.message; deps?.rerender(); }
      };
    }
    const lBtn = document.getElementById("hub-login");
    if (lBtn) lBtn.onclick = () => deps?.goRoute("profile");
    return;
  }

  const players = Object.values(r.players || {});
  const isHost = String(hubState.myId) === String(r.hostId);
  const activeGame = UNIFIED_GAMES.find((g) => g.id === r.selectedGame) || UNIFIED_GAMES[0];
  const cats = activeGame.categories || [];
  const activeCatId = cats.some((c) => c.id === r.selectedCategory) ? r.selectedCategory : (cats[0]?.id || "");
  const minNeed = getMinPlayersForHub(activeGame.id, activeCatId, r.settings);
  const canLaunch = players.length >= minNeed && !hubState.launching;

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="hub-leave">←</button>
        <div>
          <div class="topbar-sub">Общее лобби • Не сбрасывается при смене игры</div>
          <div class="topbar-title" style="display:flex;align-items:center;gap:8px;">
            <span>Код: ${esc(r.code)}</span>
            <button class="chip" id="hub-copy" style="padding:3px 9px;font-size:13px;" title="Скопировать код">📋</button>
          </div>
        </div>
      </div>

      <button class="btn-outline" id="hub-qr-btn" style="margin-bottom:10px;height:42px;">📱 Показать QR-код для входа</button>

      <div class="glass-card gold">
        <div style="font-weight:800;font-size:13px;margin-bottom:6px;color:var(--text-sec);">Режим игры</div>
        ${renderCustomDropdown("game", UNIFIED_GAMES, activeGame.id, isHost)}

        ${
          cats.length > 0
            ? `
          <div style="font-weight:800;font-size:13px;margin:12px 0 6px;color:var(--text-sec);">Категория</div>
          ${renderCustomDropdown("cat", cats, activeCatId, isHost)}
        `
            : ""
        }

        <div class="${activeGame.hasCards ? "grid-2" : ""}" style="margin-top:12px;">
          ${activeGame.hasCards ? `<button class="btn-outline" id="hub-open-cards" style="height:40px;font-size:13px;">🃏 Список карт</button>` : ""}
          <button class="btn-outline" id="hub-open-rules" style="height:40px;font-size:13px;">📖 Правила игры</button>
        </div>
      </div>

      <div class="glass-card gold">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <img src="${activeGame.icon}" alt="" style="width:22px;height:22px;border-radius:6px;object-fit:cover;" />
          <div style="font-weight:800;font-size:14px;">Настройки: ${esc(activeGame.label)}</div>
        </div>
        ${renderGameSettingsCard(r, activeCatId, isHost, players)}
      </div>

      <div class="glass-card gold">
        <div class="row-between" style="margin-bottom:8px;">
          <span style="font-weight:800;">👥 Игроки в лобби (${players.length})</span>
          <span class="pill ${players.length >= minNeed ? "emerald" : ""}" style="font-size:11.5px;">${players.length}/${minNeed} ${players.length >= minNeed ? "✓ Готово" : "мин."}</span>
        </div>
        ${players
          .map(
            (p) => `
          <div class="row-between lobby-player-row" data-hub-pid="${esc(p.id)}" style="padding:6px 0;cursor:pointer;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
              <img src="${avatarImgSrc(p)}" class="profile-avatar-xs ${frameClassFor(p)}" alt="" />
              <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.name)}</strong>
              ${String(p.id) === String(r.hostId) ? `<span title="Хост">👑</span>` : ""}
              ${isFriendUserId(p.userId) ? `<span class="pill emerald" style="font-size:10px;padding:2px 6px;flex-shrink:0;">🤝 Друг</span>` : ""}
            </div>
            ${
              isHost && String(p.id) !== String(r.hostId)
                ? `<div style="display:flex;gap:5px;flex-shrink:0;">
                     <button class="chip" data-hub-give-host="${esc(p.id)}" data-hub-host-name="${esc(p.name)}" style="font-size:11px;padding:4px 7px;white-space:nowrap;">👑 Хост</button>
                     <button class="chip" data-hub-kick="${esc(p.id)}" style="font-size:11px;padding:4px 7px;color:var(--crimson);border-color:rgba(229,57,53,0.45);" title="Исключить">✕</button>
                   </div>`
                : ""
            }
          </div>
        `
          )
          .join("")}
      </div>

      ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

      ${
        isHost
          ? `<button class="btn-gold" id="hub-launch" ${canLaunch ? "" : "disabled"}>
               ${hubState.launching ? "⏳ Запускаем комнату..." : canLaunch ? `▶ Запустить: ${esc(activeGame.label)}` : `Нужно минимум ${minNeed} игроков (${players.length}/${minNeed})`}
             </button>`
          : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">Ждём, пока хост запустит «${esc(activeGame.label)}»… (${players.length}/${minNeed})</div>`
      }
    </div>
  `;

  document.getElementById("hub-leave").onclick = () => {
    const doExit = async () => { await leaveUnifiedServer(true); deps?.goRoute("start"); };
    deps?.showExitConfirmModal ? deps.showExitConfirmModal(doExit) : doExit();
  };
  document.getElementById("hub-copy").onclick = async () => {
    const ok = await copyTextSafe(r.code);
    showTopToast(ok ? `Код ${r.code} скопирован!` : "Не удалось скопировать", ok ? "emerald" : "crimson");
  };
  document.getElementById("hub-qr-btn").onclick = () => deps?.openQrRoomModal?.(r.code, "hub");
  bindLobbyFriendsInvite(appEl, { code: r.code, mode: "hub" });

  appEl.querySelectorAll("[data-hub-pid]").forEach((row) => {
    row.onclick = (e) => {
      if (e.target.closest("[data-hub-give-host]") || e.target.closest("[data-hub-kick]")) return;
      const p = r.players?.[row.dataset.hubPid];
      if (p) openLobbyPlayerActionsModal(p);
    };
  });

  const cardsBtn = document.getElementById("hub-open-cards");
  if (cardsBtn) cardsBtn.onclick = () => deps?.openCardsForHub?.(activeGame.id, activeCatId);
  const rulesBtn = document.getElementById("hub-open-rules");
  if (rulesBtn) {
    rulesBtn.onclick = () => {
      if (activeGame.id === "mafia" || activeGame.id === "bunker") {
        deps?.openRulesForHub?.(activeGame.id);
      } else {
        openSimpleRulesModal(activeGame.id);
      }
    };
  }

  if (isHost) {
    appEl.querySelectorAll("[data-hub-dd-btn]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.hubDdBtn;
        hubState.openDropdown = hubState.openDropdown === id ? "" : id;
        deps?.rerender();
      };
    });
    appEl.querySelectorAll("[data-hub-dd-pick]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.hubDdPick;
        const val = btn.dataset.pickVal;
        hubState.openDropdown = "";
        if (id === "game") {
          const gObj = UNIFIED_GAMES.find((x) => x.id === val) || UNIFIED_GAMES[0];
          const nextCat = gObj.categories?.[0]?.id || "";
          patchHub({ selectedGame: val, selectedCategory: nextCat, settings: { ...defaultSettingsFor(), ...(r.settings || {}) } });
        } else if (id === "cat") {
          const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
          if (r.selectedGame === "bunker") cur.bunkerExtended = val !== "classic";
          patchHub({ selectedCategory: val, settings: cur });
        }
      };
    });
    appEl.querySelectorAll("[data-hub-give-host]").forEach((btn) => {
      btn.onclick = () => {
        const tid = btn.dataset.hubGiveHost;
        const tname = btn.dataset.hubHostName || "игроку";
        patchHub({ hostId: tid });
        showTopToast(`👑 Хост передан: ${tname}`, "gold");
      };
    });
    appEl.querySelectorAll("[data-hub-kick]").forEach((btn) => {
      btn.onclick = async () => {
        const kid = btn.dataset.hubKick;
        const curPlayers = { ...(hubState.room?.players || r.players || {}) };
        delete curPlayers[kid];
        if (hubState.room) hubState.room = { ...hubState.room, players: curPlayers };
        hubState.inFlightWrites += 1;
        deps?.rerender();
        try {
          const ts = Math.max(Date.now(), (hubState.room?.updatedAt || 0) + 1);
          await fbReq("DELETE", `/rooms/hub_${r.code}/players/${kid}.json`).catch(() => {});
          await fbReq("PATCH", `/rooms/hub_${r.code}.json`, { updatedAt: ts }).catch(() => {});
          if (hubState.room) hubState.room.updatedAt = ts;
        } finally {
          hubState.inFlightWrites = Math.max(0, hubState.inFlightWrites - 1);
        }
      };
    });
    appEl.querySelectorAll("[data-hs-automod]").forEach((btn) => {
      btn.onclick = () => {
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        patchHub({ settings: { ...cur, mafiaAutoModId: String(btn.dataset.hsAutomod) } });
      };
    });
    appEl.querySelectorAll("[data-hs-set]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.hsSet;
        const raw = btn.dataset.val;
        const val = /^\d+$/.test(raw) ? Number(raw) : raw;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}), [key]: val };
        if (key === "spyCount" && Number(val) < 2 && !cur.spyChaosMode) cur.spyElimUntilWin = false;
        patchHub({ settings: cur });
      };
    });
    appEl.querySelectorAll("[data-hs-tog]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.hsTog;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        cur[key] = !cur[key];
        if (key === "spyChaosMode" && !cur.spyChaosMode && (cur.spyCount || 1) < 2) cur.spyElimUntilWin = false;
        patchHub({ settings: cur });
      };
    });
    appEl.querySelectorAll("[data-hs-num]").forEach((inp) => {
      inp.onchange = () => {
        const key = inp.dataset.hsNum;
        const mn = Number(inp.min || 1);
        const mx = Number(inp.max || 600);
        const v = Math.max(mn, Math.min(mx, Number(inp.value || mn)));
        patchHub({ settings: { ...defaultSettingsFor(), ...(r.settings || {}), [key]: v } });
      };
    });
    // Spy custom min:sec
    const spyMin = document.getElementById("hs-spy-cmin");
    const spySec = document.getElementById("hs-spy-csec");
    if (spyMin && spySec) {
      const applySpyCustomTime = () => {
        const m = Math.max(0, Math.min(120, Number(spyMin.value || 0)));
        const sc = Math.max(0, Math.min(59, Number(spySec.value || 0)));
        patchHub({ settings: { ...defaultSettingsFor(), ...(r.settings || {}), spyTimerSec: m * 60 + sc } });
      };
      spyMin.onchange = applySpyCustomTime;
      spySec.onchange = applySpyCustomTime;
    }
    // Spy category pools (with min-1 guard!)
    appEl.querySelectorAll("[data-hs-cs]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.hsCs;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const cp = { ...(cur.spyClassicPools || defaultSettingsFor().spyClassicPools) };
        const nextVal = cp[k] === false;
        const activeCnt = CLASSIC_SPY_SUBS.filter(([key]) => (key === k ? nextVal : cp[key] !== false)).length;
        if (activeCnt === 0) { showTopToast("Оставьте хотя бы 1 подсписок!", "crimson"); return; }
        cp[k] = nextVal;
        patchHub({ settings: { ...cur, spyClassicPools: cp } });
      };
    });
    appEl.querySelectorAll("[data-hs-hsp]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.hsHsp;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const hp = { ...(cur.spyHsPools || { standard: true, bg: true, heroes: false }) };
        const nextVal = !hp[k];
        if (!nextVal && !Object.entries(hp).some(([key, v]) => key !== k && v)) {
          showTopToast("Выберите хотя бы 1 набор Hearthstone!", "crimson");
          return;
        }
        hp[k] = nextVal;
        patchHub({ settings: { ...cur, spyHsPools: hp } });
      };
    });
    appEl.querySelectorAll("[data-hs-dotap]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.hsDotap;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const dp = { ...(cur.spyDotaPools || { heroes: true, items: false }) };
        const nextVal = !dp[k];
        if (!nextVal && !Object.entries(dp).some(([key, v]) => key !== k && v)) {
          showTopToast("Выберите хотя бы 1 набор Dota 2!", "crimson");
          return;
        }
        dp[k] = nextVal;
        patchHub({ settings: { ...cur, spyDotaPools: dp } });
      };
    });
    const mixBtn = document.getElementById("hs-open-mix-cfg");
    if (mixBtn) mixBtn.onclick = () => deps?.openMixModal?.();

    // Mafia mutual exclusion
    const mAuto = document.getElementById("hs-mafia-auto");
    if (mAuto) {
      mAuto.onclick = () => {
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const nextA = !cur.mafiaAutoHost;
        patchHub({ settings: { ...cur, mafiaAutoHost: nextA, mafiaHostIsMod: nextA ? false : cur.mafiaHostIsMod } });
      };
    }
    const mHostMod = document.getElementById("hs-mafia-hostmod");
    if (mHostMod) {
      mHostMod.onclick = () => {
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const nextH = !cur.mafiaHostIsMod;
        patchHub({ settings: { ...cur, mafiaHostIsMod: nextH, mafiaAutoHost: nextH ? false : cur.mafiaAutoHost } });
      };
    }

    // Bunker controls
    appEl.querySelectorAll("[data-hs-bkpack]").forEach((btn) => {
      btn.onclick = () => {
        const pid = btn.dataset.hsBkpack;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const list = Array.isArray(cur.bunkerPacks) ? [...cur.bunkerPacks] : [...BUNKER_PACK_IDS];
        const idx = list.indexOf(pid);
        if (idx >= 0) {
          if (list.length > 1) list.splice(idx, 1);
          else { showTopToast("Оставьте хотя бы 1 сборник!", "crimson"); return; }
        } else {
          list.push(pid);
        }
        patchHub({ settings: { ...cur, bunkerPacks: list } });
      };
    });
    const bkMinus = document.getElementById("hs-bk-seats-minus");
    if (bkMinus) {
      bkMinus.onclick = () => {
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const prev = Number(cur.bunkerSeatsOverride || 0);
        const v = prev <= 2 ? 0 : prev - 1;
        patchHub({ settings: { ...cur, bunkerSeatsOverride: v } });
      };
    }
    const bkPlus = document.getElementById("hs-bk-seats-plus");
    if (bkPlus) {
      bkPlus.onclick = () => {
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const prev = Number(cur.bunkerSeatsOverride || 0);
        const v = prev === 0 ? 2 : Math.min(12, prev + 1);
        patchHub({ settings: { ...cur, bunkerSeatsOverride: v } });
      };
    }

    // Crocodile word source
    const crDb = document.getElementById("hs-croc-db");
    if (crDb) crDb.onclick = () => patchHub({ settings: { ...defaultSettingsFor(), ...(r.settings || {}), crocManualWords: false } });
    const crMan = document.getElementById("hs-croc-man");
    if (crMan) crMan.onclick = () => patchHub({ settings: { ...defaultSettingsFor(), ...(r.settings || {}), crocManualWords: true } });

    // Activity drawing mode
    const actApp = document.getElementById("hs-act-draw-app");
    if (actApp) actApp.onclick = () => patchHub({ settings: { ...defaultSettingsFor(), ...(r.settings || {}), activityDrawInApp: true } });
    const actPap = document.getElementById("hs-act-draw-paper");
    if (actPap) actPap.onclick = () => patchHub({ settings: { ...defaultSettingsFor(), ...(r.settings || {}), activityDrawInApp: false } });

    const launchBtn = document.getElementById("hub-launch");
    if (launchBtn) {
      launchBtn.onclick = async () => {
        if (!canLaunch) return;
        hubState.launching = true;
        stopUnifiedPoll();
        deps?.rerender();
        let launchedOk = false;
        try {
          // Всегда забираем свежий снимок лобби из Firebase, чтобы гости, вошедшие за последние 2с, гарантированно попали в seedPlayers!
          const freshHub = await fbReq("GET", `/rooms/hub_${r.code}.json`).catch(() => null);
          const liveRoom = freshHub && freshHub.code ? freshHub : r;
          hubState.room = liveRoom;
          const seedPlayers = Object.values(liveRoom.players || {});
          const freshMinNeed = getMinPlayersForHub(activeGame.id, activeCatId, liveRoom.settings);
          if (seedPlayers.length < freshMinNeed) {
            showTopToast(`Нужно минимум ${freshMinNeed} игроков (сейчас ${seedPlayers.length})`, "crimson");
            return;
          }
          const launchCode = await deps?.createGameForHub(activeGame.id, activeCatId, liveRoom.settings || defaultSettingsFor(), seedPlayers);
          if (launchCode) {
            const nextNonce = Math.max(Number(liveRoom.launchNonce || 0), Number(r.launchNonce || 0)) + 1;
            hubState.lastLaunchNonce = nextNonce;
            const ts = Math.max(Date.now(), Number(liveRoom.updatedAt || 0) + 1);
            const launchPatch = { launchCode, launchNonce: nextNonce, updatedAt: ts };
            hubState.room = { ...liveRoom, ...launchPatch };
            // Повторяем до 3 попыток, чтобы гости гарантированно получили сигнал запуска!
            for (let attempt = 0; attempt < 3; attempt++) {
              try {
                await fbReq("PATCH", `/rooms/hub_${liveRoom.code}.json`, launchPatch);
                break;
              } catch {
                if (attempt < 2) await new Promise((res) => setTimeout(res, 350));
              }
            }
            launchedOk = true;
          }
        } catch (e) {
          showTopToast(e.message || "Ошибка запуска", "crimson");
        } finally {
          hubState.launching = false;
          if (!launchedOk) {
            resumeUnifiedPoll();
            deps?.rerender();
          }
        }
      };
    }
  }
}
