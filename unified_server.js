// Единый игровой сервер / Главное меню «Играть»:
// - Родные иконки режимов и категорий в кастомных выпадающих списках (1-клик, без багов нативного select)
// - Передача хоста любому игроку в лобби
// - Кнопки «Список карт» и «Правила игры» прямо в лобби
// - Подгрузка специфичных настроек под выбранную категорию (Шпион: Обычный / HS / Dota / Микс и др.)
import { tr } from "./i18n.js?v=88";
import { getCurrentUser, avatarImgSrc, renderLobbyFriendsInviteHtml, bindLobbyFriendsInvite, showTopToast } from "./profile.js?v=143";
import { openPublicRoomsModal, openRoomPrivacyChoiceModal, registerPublicRoom } from "./public_rooms.js?v=143";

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
    categories: [
      { id: "extended", label: "Расширенный (2.0)", icon: "assets/3d/icon_bunker_3d.jpg?v=88" },
      { id: "classic", label: "Классический", icon: "assets/3d/icon_bunker_3d.jpg?v=88" },
    ],
  },
  {
    id: "whoami",
    label: "Кто я?",
    icon: "assets/3d/icon_whoami_3d.jpg?v=88",
    hasCards: false,
    categories: [
      { id: "all", label: "Авто из базы (230 слов)", icon: "assets/3d/icon_whoami_3d.jpg?v=88" },
      { id: "manual", label: "Игроки пишут друг другу", icon: "assets/3d/icon_whoami_3d.jpg?v=88" },
    ],
  },
  {
    id: "crocodile",
    label: "Крокодил (жесты)",
    icon: "assets/3d/icon_crocodile_3d.jpg?v=88",
    hasCards: false,
    categories: [
      { id: "all", label: "Все сложности", icon: "assets/3d/icon_crocodile_3d.jpg?v=88" },
      { id: "easy", label: "Лёгкие", icon: "assets/3d/icon_crocodile_3d.jpg?v=88" },
      { id: "medium", label: "Средние", icon: "assets/3d/icon_crocodile_3d.jpg?v=88" },
      { id: "hard", label: "Сложные", icon: "assets/3d/icon_crocodile_3d.jpg?v=88" },
    ],
  },
  {
    id: "alias",
    label: "Элиас (словами)",
    icon: "assets/3d/alias_circle_3d.png?v=143",
    hasCards: false,
    categories: [
      { id: "all", label: "Все слова", icon: "assets/3d/alias_circle_3d.png?v=143" },
      { id: "easy", label: "Лёгкие", icon: "assets/3d/alias_circle_3d.png?v=143" },
      { id: "medium", label: "Средние", icon: "assets/3d/alias_circle_3d.png?v=143" },
      { id: "hard", label: "Сложные", icon: "assets/3d/alias_circle_3d.png?v=143" },
    ],
  },
  {
    id: "activity",
    label: "Активити",
    icon: "assets/3d/icon_activity_3d.jpg?v=88",
    hasCards: false,
    categories: [
      { id: "teams", label: "Командный режим", icon: "assets/3d/icon_activity_3d.jpg?v=88" },
      { id: "circle", label: "Круговой (от 3 игроков)", icon: "assets/3d/icon_activity_3d.jpg?v=88" },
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

function defaultSettingsFor() {
  return {
    // Spy
    spyCount: 1,
    spyTimerMin: 5,
    spyChaosMode: false,
    spyElimUntilWin: false,
    spyClassicPools: Object.fromEntries(CLASSIC_SPY_SUBS.map(([k]) => [k, true])),
    spyHsPools: { standard: true, bg: true, heroes: false },
    spyDotaPools: { heroes: true, items: false },
    // Mafia (Classic morning summary only, manual role distribution is in Next screen)
    mafiaAutoHost: false,
    mafiaHostIsMod: false,
    mafiaAutoNightSec: 25,
    mafiaAutoDiscSec: 90,
    mafiaAutoNomSec: 30,
    mafiaAutoVoteSec: 25,
    mafiaAutoFakeDead: true,
    mafiaRevealMode: "choice",
    mafiaAllowSpectators: true,
    // Bunker
    bunkerExtended: true,
    bunkerRounds: 5,
    bunkerAllowSpectators: true,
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
  hubState.openDropdown = "";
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
      },
    },
    updatedAt: Date.now(),
  };
  await fbReq("PUT", `/rooms/hub_${code}.json`, room);
  if (isPublic) registerPublicRoom({ mode: "hub", code, name: `Лобби • ${user.nick}`, players: 1 });
  hubState.room = room;
  hubState.myId = pid;
  hubState.lastLaunchNonce = 0;
  hubState.openDropdown = "";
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
  hubState.openDropdown = "";
  startPoll();
  deps?.goRoute("unified_server");
}

function startPoll() {
  stopPoll();
  hubState.pollTimer = setInterval(async () => {
    if (!hubState.room?.code || document.hidden || hubState.inFlightWrites > 0) return;
    try {
      const fresh = await fbReq("GET", `/rooms/hub_${hubState.room.code}.json`);
      if (!fresh || !fresh.code || hubState.inFlightWrites > 0) return;
      const prevNonce = hubState.lastLaunchNonce;
      const prevUpdated = hubState.room?.updatedAt || 0;
      const prevPlayerCount = Object.keys(hubState.room?.players || {}).length;
      const nextPlayerCount = Object.keys(fresh.players || {}).length;
      if ((fresh.updatedAt || 0) < prevUpdated) return;
      hubState.room = fresh;
      if (fresh.launchNonce && fresh.launchNonce > prevNonce && fresh.launchCode && fresh.selectedGame) {
        hubState.lastLaunchNonce = fresh.launchNonce;
        stopPoll();
        deps?.joinLaunchedGame(fresh.selectedGame, fresh.launchCode);
        return;
      }
      if (hubState.openDropdown) return;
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
  const ts = Math.max(Date.now(), (hubState.room.updatedAt || 0) + 1);
  const next = { ...hubState.room, ...patch, updatedAt: ts };
  hubState.room = next;
  hubState.inFlightWrites += 1;
  deps?.rerender();
  try {
    await fbReq("PATCH", `/rooms/hub_${next.code}.json`, { ...patch, updatedAt: ts });
  } catch {} finally {
    hubState.inFlightWrites = Math.max(0, hubState.inFlightWrites - 1);
  }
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

function renderGameSettingsCard(r, activeCatId, isHost) {
  const s = { ...defaultSettingsFor(), ...(r.settings || {}) };
  const dis = isHost ? "" : "disabled";
  const g = r.selectedGame || "spy";

  if (g === "spy") {
    const canElim = (s.spyCount || 1) >= 2 || Boolean(s.spyChaosMode);
    let catSpecificHtml = "";
    if (activeCatId === "classic_spy") {
      const cp = s.spyClassicPools || defaultSettingsFor().spyClassicPools;
      catSpecificHtml = `
        <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
          <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;color:var(--gold);">📂 Подсписки Обычного Шпиона</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            ${CLASSIC_SPY_SUBS.map(([k, lbl]) => `<button class="chip ${cp[k] !== false ? "active" : ""}" data-hs-cs="${k}" ${dis} style="font-size:11px;padding:4px 8px;">${lbl}</button>`).join("")}
          </div>
        </div>
      `;
    } else if (activeCatId === "hearthstone") {
      const hp = s.spyHsPools || { standard: true, bg: true, heroes: false };
      catSpecificHtml = `
        <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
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
        <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
          <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;color:var(--gold);">⚔️ Наборы Dota 2</div>
          <div style="display:flex;gap:6px;">
            <button class="chip ${dp.heroes ? "active" : ""}" data-hs-dotap="heroes" ${dis}>Герои</button>
            <button class="chip ${dp.items ? "active" : ""}" data-hs-dotap="items" ${dis}>Предметы</button>
          </div>
        </div>
      `;
    } else if (activeCatId === "mix") {
      catSpecificHtml = `
        <div style="padding:8px 0;border-top:1px solid var(--subtle-border);">
          <button class="btn-outline" id="hs-open-mix-cfg" ${dis} style="height:38px;font-size:13px;">🧩 Настроить категории и подсписки микса</button>
        </div>
      `;
    }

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
      ${catSpecificHtml}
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
        <span style="font-size:13.5px;font-weight:700;">👁 Раскрытие при выбытии</span>
        <div style="display:flex;gap:4px;">${[["auto", "Авто"], ["choice", "Выбор"], ["never", "Нет"]].map(([id, lb]) => `<button class="chip ${(s.mafiaRevealMode || "choice") === id ? "active" : ""}" data-hs-set="mafiaRevealMode" data-val="${id}" ${dis} style="font-size:11px;padding:4px 8px;">${lb}</button>`).join("")}</div>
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
        <span style="font-size:13.5px;font-weight:700;">🔁 Раундов: ${s.bunkerRounds || 5}</span>
        <div style="display:flex;gap:6px;">${[4, 5, 6].map((n) => `<button class="chip ${(s.bunkerRounds || 5) === n ? "active" : ""}" data-hs-set="bunkerRounds" data-val="${n}" ${dis}>${n}</button>`).join("")}</div>
      </div>
      <div class="row-between" style="padding:7px 0;border-top:1px solid var(--subtle-border);">
        <span style="font-size:13.5px;font-weight:700;">👀 Режим наблюдателя</span>
        <button class="toggle-switch ${s.bunkerAllowSpectators !== false ? "on" : ""}" data-hs-tog="bunkerAllowSpectators" ${dis}><span class="toggle-knob"></span></button>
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
        <div style="margin-top:6px;border-radius:14px;background:var(--card-bg,rgba(18,22,34,0.98));border:1.5px solid var(--gold-border,rgba(251,191,36,0.4));overflow:hidden;box-shadow:0 12px 28px rgba(0,0,0,0.45);display:flex;flex-direction:column;">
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
        ${renderGameSettingsCard(r, activeCatId, isHost)}
      </div>

      <div class="glass-card gold">
        <div style="font-weight:800;margin-bottom:8px;">👥 Игроки в лобби (${players.length})</div>
        ${players
          .map(
            (p) => `
          <div class="row-between" style="padding:5px 0;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <img src="${avatarImgSrc(p)}" class="profile-avatar-xs" alt="" />
              <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.name)}</strong>
              ${String(p.id) === String(r.hostId) ? `<span title="Хост">👑</span>` : ""}
            </div>
            ${
              isHost && String(p.id) !== String(r.hostId)
                ? `<button class="chip" data-hub-give-host="${esc(p.id)}" data-hub-host-name="${esc(p.name)}" style="font-size:11px;padding:4px 8px;white-space:nowrap;">👑 Передать хоста</button>`
                : ""
            }
          </div>
        `
          )
          .join("")}
      </div>

      ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

      ${isHost ? `<button class="btn-gold" id="hub-launch">▶ Запустить: ${esc(activeGame.label)}</button>` : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">Ждём, пока хост запустит игру…</div>`}
    </div>
  `;

  document.getElementById("hub-leave").onclick = () => { leaveUnifiedServer(); deps?.goRoute("start"); };
  document.getElementById("hub-copy").onclick = async () => { try { await navigator.clipboard.writeText(r.code); } catch {} showTopToast(`Код ${r.code} скопирован!`); };
  bindLobbyFriendsInvite(appEl, { code: r.code, mode: "hub" });

  const cardsBtn = document.getElementById("hub-open-cards");
  if (cardsBtn) {
    cardsBtn.onclick = () => deps?.openCardsForHub?.(activeGame.id, activeCatId);
  }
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
          patchHub({ selectedCategory: val });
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
    appEl.querySelectorAll("[data-hs-set]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.hsSet;
        const raw = btn.dataset.val;
        const val = /^\d+$/.test(raw) ? Number(raw) : raw;
        patchHub({ settings: { ...defaultSettingsFor(), ...(r.settings || {}), [key]: val } });
      };
    });
    appEl.querySelectorAll("[data-hs-tog]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.hsTog;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        patchHub({ settings: { ...cur, [key]: !cur[key] } });
      };
    });
    appEl.querySelectorAll("[data-hs-cs]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.hsCs;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const cp = { ...(cur.spyClassicPools || defaultSettingsFor().spyClassicPools) };
        cp[k] = cp[k] === false;
        patchHub({ settings: { ...cur, spyClassicPools: cp } });
      };
    });
    appEl.querySelectorAll("[data-hs-hsp]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.hsHsp;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const hp = { ...(cur.spyHsPools || { standard: true, bg: true, heroes: false }) };
        hp[k] = !hp[k];
        patchHub({ settings: { ...cur, spyHsPools: hp } });
      };
    });
    appEl.querySelectorAll("[data-hs-dotap]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.hsDotap;
        const cur = { ...defaultSettingsFor(), ...(r.settings || {}) };
        const dp = { ...(cur.spyDotaPools || { heroes: true, items: false }) };
        dp[k] = !dp[k];
        patchHub({ settings: { ...cur, spyDotaPools: dp } });
      };
    });
    const mixBtn = document.getElementById("hs-open-mix-cfg");
    if (mixBtn) mixBtn.onclick = () => deps?.openMixModal?.();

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
