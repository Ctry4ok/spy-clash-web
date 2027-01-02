// Единый игровой сервер / Главное меню «Играть»:
// Сразу при нажатии «ИГРАТЬ»: Создать лобби / Присоединиться по коду / Публичные комнаты / Оффлайн-режимы.
// Внутри лобби хост в любой момент выбирает игру и (если есть) её категорию из выпадающих списков —
// лобби не сбрасывается, а подтягиваются настройки выбранного режима!
import { tr } from "./i18n.js?v=88";
import { getCurrentUser, avatarImgSrc, renderLobbyFriendsInviteHtml, bindLobbyFriendsInvite, showTopToast } from "./profile.js?v=142";
import { openPublicRoomsModal, openRoomPrivacyChoiceModal, registerPublicRoom } from "./public_rooms.js?v=142";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const UNIFIED_GAMES = [
  { id: "spy", label: "🕶️ Шпион", categories: [
    { id: "classic_spy", label: "🏙️ Обычный Шпион" },
    { id: "gibdd", label: "🛑 Знаки ГИБДД" },
    { id: "clash_royale", label: "👑 Clash Royale" },
    { id: "brawl_stars", label: "⭐ Brawl Stars" },
    { id: "hearthstone", label: "🃏 Hearthstone" },
    { id: "minecraft", label: "🟩 Minecraft" },
    { id: "dota2", label: "⚔️ Dota 2" },
    { id: "mix", label: "🧩 Микс категорий" },
  ]},
  { id: "mafia", label: "🕵️ Мафия", categories: [] },
  { id: "bunker", label: "☢️ Бункер", categories: [
    { id: "classic", label: "🛡️ Классический" },
    { id: "extended", label: "☢️ Расширенный (2.0)" },
  ]},
  { id: "whoami", label: "❓ Кто я?", categories: [
    { id: "all", label: "🎭 Все слова" },
    { id: "manual", label: "✍️ Свои слова" },
  ]},
  { id: "crocodile", label: "🐊 Крокодил (жесты)", categories: [
    { id: "all", label: "📚 Все сложности" },
    { id: "easy", label: "🟢 Лёгкие" },
    { id: "medium", label: "🟡 Средние" },
    { id: "hard", label: "🔴 Сложные" },
  ]},
  { id: "alias", label: "💬 Элиас (словами)", categories: [
    { id: "all", label: "📚 Все слова" },
    { id: "easy", label: "🟢 Лёгкие" },
    { id: "medium", label: "🟡 Средние" },
    { id: "hard", label: "🔴 Сложные" },
  ]},
  { id: "activity", label: "🎲 Активити", categories: [
    { id: "teams", label: "👥 Командный режим" },
    { id: "circle", label: "🔄 Круговой (от 3 игроков)" },
  ]},
];

function defaultSettingsFor(gameId) {
  return {
    // Spy
    spyCount: 1,
    spyTimerMin: 5,
    spyChaosMode: false,
    spyElimUntilWin: false,
    // Mafia
    mafiaAutoHost: false,
    mafiaHostIsMod: false,
    mafiaAutoNightSec: 25,
    mafiaAutoDiscSec: 90,
    mafiaAutoNomSec: 30,
    mafiaAutoVoteSec: 25,
    mafiaAutoFakeDead: true,
    mafiaSummaryMode: "classic",
    mafiaRevealMode: "choice",
    mafiaManualRoles: false,
    mafiaAllowSpectators: true,
    // Bunker
    bunkerExtended: true,
    bunkerRounds: 5,
    bunkerAllowSpectators: true,
    // WhoAmI
    whoManualWords: false,
    // Crocodile & Alias
    crocManualWords: false,
    timerSec: 60,
    aliasPenalty: false,
    // Activity
    activityDrawMode: "canvas",
    activityTrackLen: 24,
    activityAllowSpectators: true,
  };
}

export const hubState = {
  room: null,
  myId: "",
  error: "",
  pollTimer: null,
  joinCode: "",
  lastLaunchNonce: 0,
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
    headers: body !== null ? { "Content-Type": "application/json" } : undefined,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function stopPoll() {
  if (hubState.pollTimer) { clearInterval(hubState.pollTimer); hubState.pollTimer = null; }
}

export function leaveUnifiedServer() {
  stopPoll();
  hubState.room = null;
  hubState.myId = "";
}

async function createUnifiedRoom(isPublic = false) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  const code = genCode();
  const pid = String(user.id);
  const room = {
    code,
    phase: "LOBBY",
    hostId: pid,
    selectedGame: "mafia",
    selectedCategory: "",
    settings: defaultSettingsFor("mafia"),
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
      },
    },
    updatedAt: Date.now(),
  };
  await fbReq("PUT", `/rooms/hub_${code}.json`, room);
  if (isPublic) registerPublicRoom({ mode: "hub", code, name: `Лобби • ${user.nick}`, players: 1 });
  hubState.room = room;
  hubState.myId = pid;
  hubState.lastLaunchNonce = 0;
  startPoll();
  deps?.goRoute("unified_server");
}

async function joinUnifiedRoom(rawCode) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль для онлайн-игры", "Sign in to play online"));
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw new Error(tr("Введите код лобби", "Enter lobby code"));
  const room = await fbReq("GET", `/rooms/hub_${code}.json`);
  if (!room || !room.code) throw new Error(tr("Лобби с таким кодом не найдено", "Lobby not found"));
  const pid = String(user.id);
  room.players = room.players || {};
  room.players[pid] = {
    id: pid,
    userId: pid,
    name: user.nick || "Игрок",
    voiceName: String(user.realName || "").trim(),
    avatarType: user.avatarType || "default",
    avatarValue: user.avatarValue || "real_01.jpg",
  };
  await fbReq("PATCH", `/rooms/hub_${code}.json`, { players: room.players, updatedAt: Date.now() });
  hubState.room = room;
  hubState.myId = pid;
  hubState.lastLaunchNonce = room.launchNonce || 0;
  startPoll();
  deps?.goRoute("unified_server");
}

function startPoll() {
  stopPoll();
  hubState.pollTimer = setInterval(async () => {
    if (!hubState.room?.code || document.hidden) return;
    try {
      const fresh = await fbReq("GET", `/rooms/hub_${hubState.room.code}.json`);
      if (!fresh || !fresh.code) return;
      const prevNonce = hubState.lastLaunchNonce;
      const prevUpdated = hubState.room?.updatedAt || 0;
      const prevPlayerCount = Object.keys(hubState.room?.players || {}).length;
      const nextPlayerCount = Object.keys(fresh.players || {}).length;
      hubState.room = fresh;
      if (fresh.launchNonce && fresh.launchNonce > prevNonce && fresh.launchCode && fresh.selectedGame) {
        hubState.lastLaunchNonce = fresh.launchNonce;
        stopPoll();
        deps?.joinLaunchedGame(fresh.selectedGame, fresh.launchCode);
        return;
      }
      // Do NOT rerender if nothing changed or if user currently has a dropdown/input open!
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "SELECT" || activeTag === "INPUT") return;
      if ((fresh.updatedAt || 0) !== prevUpdated || nextPlayerCount !== prevPlayerCount) {
        deps?.rerender();
      }
    } catch {}
  }, 2200);
}

async function patchHub(patch) {
  if (!hubState.room?.code) return;
  const next = { ...hubState.room, ...patch, updatedAt: Date.now() };
  hubState.room = next;
  deps?.rerender();
  try { await fbReq("PATCH", `/rooms/hub_${next.code}.json`, { ...patch, updatedAt: next.updatedAt }); } catch {}
}

function renderGameSettingsCard(r, isHost) {
  const s = { ...defaultSettingsFor(r.selectedGame), ...(r.settings || {}) };
  const dis = isHost ? "" : "disabled";
  const g = r.selectedGame || "mafia";
  if (g === "spy") {
    const canElim = (s.spyCount || 1) >= 2 || Boolean(s.spyChaosMode);
    return `
      <div class="row-between" style="padding:7px 0;">
        <span style="font-size:13.5px;font-weight:700;">🔪 Шпионов: ${s.spyCount || 1}</span>
        <div style="display:flex;gap:6px;">${[1, 2, 3].map((n) => `<button class="chip ${(s.spyCount || 1) === n ? "active" : ""}" data-hs-set="spyCount" data-val="${n}" ${dis}>${n}</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">⏱ Таймер: ${s.spyTimerMin || 5} мин</span>
        <div style="display:flex;gap:5px;">${[3, 5, 8, 10].map((m) => `<button class="chip ${(s.spyTimerMin || 5) === m ? "active" : ""}" data-hs-set="spyTimerMin" data-val="${m}" ${dis}>${m}м</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <div>
          <div style="font-size:13.5px;font-weight:700;">🌀 Режим хаоса</div>
          <div style="font-size:11.5px;color:var(--text-sec);">Случайное число шпионов (от 0 до всех)</div>
        </div>
        <button class="toggle-switch ${s.spyChaosMode ? "on" : ""}" data-hs-tog="spyChaosMode" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);${canElim ? "" : "opacity:0.45;"}">
        <div>
          <div style="font-size:13.5px;font-weight:700;">⚖️ Изгнание до победы</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${canElim ? "Игра идёт, пока не выгонят всех шпионов" : "Доступно при 2+ шпионах или в режиме хаоса"}</div>
        </div>
        <button class="toggle-switch ${canElim && s.spyElimUntilWin ? "on" : ""}" data-hs-tog="spyElimUntilWin" ${!isHost || !canElim ? "disabled" : ""}><span class="toggle-knob"></span></button>
      </div>
    `;
  }
  if (g === "mafia") {
    return `
      <div class="row-between" style="padding:7px 0;${s.mafiaHostIsMod ? "opacity:0.45;" : ""}">
        <div>
          <div style="font-size:13.5px;font-weight:700;">🤖 Автоведущий (отдельное устройство)</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.mafiaHostIsMod ? "Заблокировано при «Ведущий - хост»" : "Озвучивает фазы, имена и ведёт таймеры"}</div>
        </div>
        <button class="toggle-switch ${s.mafiaAutoHost && !s.mafiaHostIsMod ? "on" : ""}" id="hs-mafia-auto" ${!isHost || s.mafiaHostIsMod ? "disabled" : ""}><span class="toggle-knob"></span></button>
      </div>
      ${
        s.mafiaAutoHost && !s.mafiaHostIsMod
          ? `<div style="padding:8px 10px;border-radius:12px;background:rgba(255,255,255,0.04);margin:4px 0 8px;">
               <div class="row-between" style="padding:4px 0;"><span style="font-size:12px;">🌙 Ход ночи: ${s.mafiaAutoNightSec}с</span><div style="display:flex;gap:4px;">${[15, 25, 40].map((v) => `<button class="chip ${s.mafiaAutoNightSec === v ? "active" : ""}" data-hs-set="mafiaAutoNightSec" data-val="${v}" ${dis} style="font-size:11px;padding:3px 7px;">${v}с</button>`).join("")}</div></div>
               <div class="row-between" style="padding:4px 0;"><span style="font-size:12px;">☀️ Обсуждение: ${s.mafiaAutoDiscSec}с</span><div style="display:flex;gap:4px;">${[60, 90, 120].map((v) => `<button class="chip ${s.mafiaAutoDiscSec === v ? "active" : ""}" data-hs-set="mafiaAutoDiscSec" data-val="${v}" ${dis} style="font-size:11px;padding:3px 7px;">${v}с</button>`).join("")}</div></div>
               <div class="row-between" style="padding:4px 0;"><span style="font-size:12px;">🗳 Голосование: ${s.mafiaAutoVoteSec}с</span><div style="display:flex;gap:4px;">${[15, 25, 35].map((v) => `<button class="chip ${s.mafiaAutoVoteSec === v ? "active" : ""}" data-hs-set="mafiaAutoVoteSec" data-val="${v}" ${dis} style="font-size:11px;padding:3px 7px;">${v}с</button>`).join("")}</div></div>
               <div class="row-between" style="padding:4px 0;"><span style="font-size:12px;">👻 Фейк-ходы выбывших ролей</span><button class="toggle-switch ${s.mafiaAutoFakeDead ? "on" : ""}" data-hs-tog="mafiaAutoFakeDead" ${dis}><span class="toggle-knob"></span></button></div>
             </div>`
          : ""
      }
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);${s.mafiaAutoHost ? "opacity:0.45;" : ""}">
        <div>
          <div style="font-size:13.5px;font-weight:700;">🎩 Ведущий — хост</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.mafiaAutoHost ? "Недоступно при Автоведущем" : "Создатель комнаты становится ведущим"}</div>
        </div>
        <button class="toggle-switch ${s.mafiaHostIsMod && !s.mafiaAutoHost ? "on" : ""}" id="hs-mafia-hostmod" ${!isHost || s.mafiaAutoHost ? "disabled" : ""}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">📜 Утренняя сводка</span>
        <button class="chip ${s.mafiaSummaryMode !== "detailed" ? "active" : ""}" id="hs-mafia-sum" ${dis}>${s.mafiaSummaryMode === "detailed" ? "Подробная" : "Классическая"}</button>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">👁 Раскрытие при выбытии</span>
        <div style="display:flex;gap:4px;">${[["auto", "Авто"], ["choice", "Выбор"], ["never", "Нет"]].map(([id, lb]) => `<button class="chip ${(s.mafiaRevealMode || "choice") === id ? "active" : ""}" data-hs-set="mafiaRevealMode" data-val="${id}" ${dis} style="font-size:11px;padding:4px 8px;">${lb}</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">🎭 Ручная раздача ролей</span>
        <button class="toggle-switch ${s.mafiaManualRoles ? "on" : ""}" data-hs-tog="mafiaManualRoles" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">👀 Режим наблюдателя</span>
        <button class="toggle-switch ${s.mafiaAllowSpectators !== false ? "on" : ""}" data-hs-tog="mafiaAllowSpectators" ${dis}><span class="toggle-knob"></span></button>
      </div>
    `;
  }
  if (g === "bunker") {
    return `
      <div class="row-between" style="padding:7px 0;">
        <div>
          <div style="font-size:13.5px;font-weight:700;">☢️ Расширенная версия (Бункер 2.0)</div>
          <div style="font-size:11.5px;color:var(--text-sec);">Карты угроз, находок, баллы и история выживания</div>
        </div>
        <button class="toggle-switch ${s.bunkerExtended !== false ? "on" : ""}" data-hs-tog="bunkerExtended" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">🔁 Раундов: ${s.bunkerRounds || 5}</span>
        <div style="display:flex;gap:6px;">${[4, 5, 6].map((n) => `<button class="chip ${(s.bunkerRounds || 5) === n ? "active" : ""}" data-hs-set="bunkerRounds" data-val="${n}" ${dis}>${n}</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">👀 Режим наблюдателя</span>
        <button class="toggle-switch ${s.bunkerAllowSpectators !== false ? "on" : ""}" data-hs-tog="bunkerAllowSpectators" ${dis}><span class="toggle-knob"></span></button>
      </div>
    `;
  }
  if (g === "whoami") {
    return `
      <div class="row-between" style="padding:7px 0;">
        <div>
          <div style="font-size:13.5px;font-weight:700;">✍️ Игроки пишут слова друг другу</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.whoManualWords ? "ON: каждый загадывает слово соседу" : "OFF: автоматическая раздача из базы"}</div>
        </div>
        <button class="toggle-switch ${s.whoManualWords ? "on" : ""}" data-hs-tog="whoManualWords" ${dis}><span class="toggle-knob"></span></button>
      </div>
    `;
  }
  if (g === "alias") {
    return `
      <div class="row-between" style="padding:7px 0;">
        <span style="font-size:13.5px;font-weight:700;">⏱ Время раунда: ${s.timerSec || 60}с</span>
        <div style="display:flex;gap:5px;">${[30, 45, 60, 90, 120].map((t) => `<button class="chip ${(s.timerSec || 60) === t ? "active" : ""}" data-hs-set="timerSec" data-val="${t}" ${dis}>${t}с</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <div>
          <div style="font-size:13.5px;font-weight:700;">➖ Штраф -1 за пропуск</div>
          <div style="font-size:11.5px;color:var(--text-sec);">Счёт может уйти в минус</div>
        </div>
        <button class="toggle-switch ${s.aliasPenalty ? "on" : ""}" data-hs-tog="aliasPenalty" ${dis}><span class="toggle-knob"></span></button>
      </div>
    `;
  }
  if (g === "crocodile") {
    return `
      <div class="row-between" style="padding:7px 0;">
        <div>
          <div style="font-size:13.5px;font-weight:700;">✍️ Загадывать слова вручную</div>
          <div style="font-size:11.5px;color:var(--text-sec);">${s.crocManualWords ? "ON: игроки вводят слово сами" : "OFF: слова из готовой базы"}</div>
        </div>
        <button class="toggle-switch ${s.crocManualWords ? "on" : ""}" data-hs-tog="crocManualWords" ${dis}><span class="toggle-knob"></span></button>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">⏱ Таймер: ${s.timerSec || 60}с</span>
        <div style="display:flex;gap:5px;">${[45, 60, 90, 120].map((t) => `<button class="chip ${(s.timerSec || 60) === t ? "active" : ""}" data-hs-set="timerSec" data-val="${t}" ${dis}>${t}с</button>`).join("")}</div>
      </div>
      <div style="font-size:12px;color:#34d399;padding-top:6px;">🙌 Только жесты • 1 слово за раунд</div>
    `;
  }
  if (g === "activity") {
    return `
      <div class="row-between" style="padding:7px 0;">
        <span style="font-size:13.5px;font-weight:700;">🎨 Рисование</span>
        <div style="display:flex;gap:5px;">
          <button class="chip ${(s.activityDrawMode || "canvas") === "canvas" ? "active" : ""}" data-hs-set="activityDrawMode" data-val="canvas" ${dis} style="font-size:11.5px;">Холст</button>
          <button class="chip ${s.activityDrawMode === "paper" ? "active" : ""}" data-hs-set="activityDrawMode" data-val="paper" ${dis} style="font-size:11.5px;">Листочек</button>
        </div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">🎲 Клеток: ${s.activityTrackLen || 24}</span>
        <div style="display:flex;gap:5px;">${[16, 24, 32, 40].map((n) => `<button class="chip ${(s.activityTrackLen || 24) === n ? "active" : ""}" data-hs-set="activityTrackLen" data-val="${n}" ${dis}>${n}</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">⏱ Таймер: ${s.timerSec || 60}с</span>
        <div style="display:flex;gap:5px;">${[45, 60, 90].map((t) => `<button class="chip ${(s.timerSec || 60) === t ? "active" : ""}" data-hs-set="timerSec" data-val="${t}" ${dis}>${t}с</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">👀 Режим наблюдателя</span>
        <button class="toggle-switch ${s.activityAllowSpectators !== false ? "on" : ""}" data-hs-tog="activityAllowSpectators" ${dis}><span class="toggle-knob"></span></button>
      </div>
    `;
  }
  return `<div style="font-size:12.5px;color:var(--text-sec);">Все параметры готовы к запуску!</div>`;
}

export function renderUnifiedServerScreen(appEl) {
  const user = getCurrentUser();
  const r = hubState.room;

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

            <button class="btn-outline" id="hub-public" style="margin-top:10px;background:linear-gradient(135deg,rgba(34,197,94,0.28),rgba(16,185,129,0.22));border:1.5px solid #4ade80;color:#dcfce7;font-weight:800;box-shadow:0 4px 16px rgba(34,197,94,0.25);">
              🌐 ${tr("Публичные комнаты", "Public Rooms")}
            </button>

            <fieldset class="join-code-fieldset" style="margin-top:14px;">
              <legend class="join-code-legend">${tr("Вход по коду", "Join by Code")}</legend>
              <div class="code-input-row">
                <input class="input" id="hub-code-inp" placeholder="A1B2C3" value="${esc(hubState.joinCode)}" maxlength="8" style="text-transform:uppercase;" />
                <button class="btn-gold" id="hub-join-btn" style="width:auto;padding:0 18px;">${tr("Войти", "Join")}</button>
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
    if (pBtn) pBtn.onclick = () => openPublicRoomsModal("hub", (c) => joinUnifiedRoom(c));
    const jBtn = document.getElementById("hub-join-btn");
    if (jBtn) {
      jBtn.onclick = async () => {
        const inp = document.getElementById("hub-code-inp");
        const val = (inp?.value || "").trim().toUpperCase();
        if (!val) {
          jBtn.classList.remove("shake-anim");
          void jBtn.offsetWidth;
          jBtn.classList.add("shake-anim");
          if (inp) { inp.style.borderColor = "#ef4444"; inp.placeholder = "Введите код!"; }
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

      <div class="glass-card gold">
        <div style="font-weight:800;font-size:13.5px;margin-bottom:6px;">🎮 Режим игры</div>
        <select class="input" id="hub-game-select" ${isHost ? "" : "disabled"} style="font-size:15px;font-weight:800;">
          ${UNIFIED_GAMES.map((g) => `<option value="${g.id}" ${g.id === activeGame.id ? "selected" : ""}>${esc(g.label)}</option>`).join("")}
        </select>

        ${
          cats.length > 0
            ? `
          <div style="font-weight:800;font-size:13px;margin:12px 0 6px;">📂 Категория режима</div>
          <select class="input" id="hub-cat-select" ${isHost ? "" : "disabled"} style="font-size:14px;font-weight:700;">
            ${cats.map((c) => `<option value="${c.id}" ${c.id === activeCatId ? "selected" : ""}>${esc(c.label)}</option>`).join("")}
          </select>
        `
            : ""
        }
      </div>

      <div class="glass-card gold">
        <div style="font-weight:800;font-size:14px;margin-bottom:8px;">⚙️ Настройки: ${esc(activeGame.label)}</div>
        ${renderGameSettingsCard(r, isHost)}
      </div>

      <div class="glass-card gold">
        <div style="font-weight:800;margin-bottom:8px;">👥 Игроки в лобби (${players.length})</div>
        ${players.map((p) => `
          <div class="row-between" style="padding:5px 0;">
            <div style="display:flex;align-items:center;gap:8px;">
              <img src="${avatarImgSrc(p)}" class="profile-avatar-xs" alt="" />
              <strong>${esc(p.name)}</strong> ${String(p.id) === String(r.hostId) ? "👑" : ""}
            </div>
          </div>
        `).join("")}
      </div>

      ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

      ${isHost ? `<button class="btn-gold" id="hub-launch">🚀 Запустить: ${esc(activeGame.label)}</button>` : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">Ждём, пока хост запустит игру…</div>`}
    </div>
  `;

  document.getElementById("hub-leave").onclick = () => { leaveUnifiedServer(); deps?.goRoute("start"); };
  document.getElementById("hub-copy").onclick = async () => { try { await navigator.clipboard.writeText(r.code); } catch {} showTopToast(`Код ${r.code} скопирован!`); };
  bindLobbyFriendsInvite(appEl, { code: r.code, mode: "hub" });

  if (isHost) {
    const sel = document.getElementById("hub-game-select");
    if (sel) {
      sel.onchange = () => {
        const nextG = sel.value;
        const gObj = UNIFIED_GAMES.find((x) => x.id === nextG) || UNIFIED_GAMES[0];
        const nextCat = gObj.categories?.[0]?.id || "";
        const mergedSettings = { ...defaultSettingsFor(nextG), ...(r.settings || {}) };
        patchHub({ selectedGame: nextG, selectedCategory: nextCat, settings: mergedSettings });
      };
    }
    const catSel = document.getElementById("hub-cat-select");
    if (catSel) {
      catSel.onchange = () => patchHub({ selectedCategory: catSel.value });
    }
    appEl.querySelectorAll("[data-hs-set]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.hsSet;
        const raw = btn.dataset.val;
        const val = /^\d+$/.test(raw) ? Number(raw) : raw;
        patchHub({ settings: { ...(r.settings || defaultSettingsFor(activeGame.id)), [key]: val } });
      };
    });
    appEl.querySelectorAll("[data-hs-tog]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.hsTog;
        const cur = r.settings || defaultSettingsFor(activeGame.id);
        patchHub({ settings: { ...cur, [key]: !cur[key] } });
      };
    });
    const mSum = document.getElementById("hs-mafia-sum");
    if (mSum) {
      mSum.onclick = () => {
        const cur = r.settings || defaultSettingsFor("mafia");
        patchHub({ settings: { ...cur, mafiaSummaryMode: cur.mafiaSummaryMode === "detailed" ? "classic" : "detailed" } });
      };
    }
    const mAuto = document.getElementById("hs-mafia-auto");
    if (mAuto) {
      mAuto.onclick = () => {
        const cur = r.settings || defaultSettingsFor("mafia");
        const nextA = !cur.mafiaAutoHost;
        patchHub({ settings: { ...cur, mafiaAutoHost: nextA, mafiaHostIsMod: nextA ? false : cur.mafiaHostIsMod } });
      };
    }
    const mHostMod = document.getElementById("hs-mafia-hostmod");
    if (mHostMod) {
      mHostMod.onclick = () => {
        const cur = r.settings || defaultSettingsFor("mafia");
        const nextH = !cur.mafiaHostIsMod;
        patchHub({ settings: { ...cur, mafiaHostIsMod: nextH, mafiaAutoHost: nextH ? false : cur.mafiaAutoHost } });
      };
    }
    const launchBtn = document.getElementById("hub-launch");
    if (launchBtn) {
      launchBtn.onclick = async () => {
        const targetCode = await deps?.createGameForHub(activeGame.id, r);
        if (targetCode) {
          const nonce = (r.launchNonce || 0) + 1;
          hubState.lastLaunchNonce = nonce;
          await fbReq("PATCH", `/rooms/hub_${r.code}.json`, { selectedGame: activeGame.id, selectedCategory: activeCatId, launchCode: targetCode, launchNonce: nonce, updatedAt: Date.now() });
        }
      };
    }
  }
}
