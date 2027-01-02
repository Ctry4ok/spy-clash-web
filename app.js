import { initMafiaModule, mafiaState, mafiaCreateRoom, mafiaJoinByCode, mafiaResumeRoom, mafiaLeaveRoom, renderMafiaHub, renderMafiaRoom, renderMafiaRules, renderMafiaCards, mafiaAdminBotStep } from "./mafia.js?v=156";
import { openRoomPrivacyChoiceModal, openPublicRoomsModal, registerPublicRoom, unregisterPublicRoom, syncPublicRoomHeartbeat, saveActiveRoomSession, markActiveRoomManualLeave, loadActiveRoomSession, clearActiveRoomSession, ACTIVE_ROOM_MODE_LABELS, copyTextSafe, readClipboardSafe } from "./public_rooms.js?v=156";
import { initBunkerModule, bunkerState, loadBunkerCardsDb, bunkerCreateRoom, bunkerJoinByCode, bunkerResumeRoom, bunkerLeaveRoom, renderBunkerHub, renderBunkerCards, renderBunkerRules, renderBunkerRoom, bunkerAdminBotStep } from "./bunker.js?v=156";
import { initWhoAmIModule, whoAmIState, whoAmICreateRoom, whoAmIJoinByCode, whoAmIResumeRoom, whoAmILeaveRoom, renderWhoAmIHub, renderWhoAmIOffline, renderWhoAmIRoom, whoAmIAdminBotStep } from "./whoami.js?v=156";
import { initCrocodileModule, crocodileState, createCrocodileRoom, joinCrocodileByCode, resumeCrocodileRoom, leaveCrocodileRoom, renderCrocodileHub, renderCrocodileOffline, renderCrocodileRoom, crocodileAdminBotStep } from "./crocodile.js?v=156";
import { initAliasModule, aliasState, joinAliasByCode, resumeAliasRoom, leaveAliasRoom, renderAliasHub, renderAliasOffline, renderAliasRoom, createAliasRoom } from "./alias.js?v=156";
import { initUnifiedServer, hubState, leaveUnifiedServer, joinUnifiedRoom, resumeUnifiedRoom, resumeUnifiedPoll, stopUnifiedPoll, renderUnifiedServerScreen } from "./unified_server.js?v=156";
import { initActivityModule, activityState, createActivityRoom, joinActivityByCode, resumeActivityRoom, leaveActivityRoom, renderActivityHub, renderActivityRoom, activityAdminBotStep } from "./activity.js?v=156";
import { initAdminModule, syncAdminOverlay } from "./admin.js?v=156";
import { isSoundEnabled, setSoundEnabled, isMenuMusicEnabled, setMenuMusicEnabled, MENU_MUSIC_TRACKS, getMenuMusicTrackId, setMenuMusicTrackId, isGameMusicEnabled, setGameMusicEnabled, syncRouteMusic, syncNewYearMusic, playUiDrop, playCardFlip, playCardToDeck, playGameStart, playVictory, playDefeat, playNewYearUra, playBunkerDrum, playDiceBounce } from "./sfx.js?v=156";
import { initNewYearTheme, renderNewYearCountdownHtml, startNewYearCountdownTick, stopNewYearCountdownTick, triggerVictoryConfetti } from "./newyear.js?v=156";
import { renderQrToDataUrl } from "./qr.js?v=88";
import {
  initProfileModule,
  isLoggedIn,
  getCurrentUser,
  getIncomingRequestCount,
  avatarImgSrc,
  onProfileChanged,
  renderProfileScreen,
  openLobbyPlayerActionsModal,
  renderLobbyFriendsInviteHtml,
  bindLobbyFriendsInvite,
  isFriendUserId,
  recordSpyResult,
  showTopToast,
} from "./profile.js?v=156";
import {
  getAppLang,
  isEn,
  setAppLang,
  getDotaVoiceLang,
  setDotaVoiceLang,
  getHeroVoiceLang,
  setHeroVoiceLang,
  tr,
  locName,
  locType,
  locRarity,
  locDesc,
  locStats,
  locArena,
  locArenaLabel,
  locRoles,
  locAbName,
  locAbKind,
  locAbDesc,
  locVarLabel,
  locVarName,
  locHsSet,
  locHsClassLabel,
  locHsClasses,
  locBgRaceLabel,
  locBgRaces,
  locHeroPowerName,
  locHeroPowerText,
  matchesSearch,
  sortLocale,
} from "./i18n.js?v=88";

const ELIXIR_ICON_HTML = `<svg class="elixir-icon" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="elxG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f472ff"/><stop offset="55%" stop-color="#c026d3"/><stop offset="100%" stop-color="#7e22ce"/></linearGradient></defs><path d="M12 2.2C12 2.2 5.2 10.1 5.2 14.9C5.2 18.8 8.2 21.8 12 21.8C15.8 21.8 18.8 18.8 18.8 14.9C18.8 10.1 12 2.2 12 2.2Z" fill="url(#elxG)" stroke="#f5d0fe" stroke-width="1.3"/><ellipse cx="9.6" cy="14.2" rx="1.6" ry="2.7" transform="rotate(-14 9.6 14.2)" fill="rgba(255,255,255,0.52)"/></svg>`;

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const appEl = document.getElementById("app");
const overlayRoot = document.getElementById("overlay-root");

const CATEGORIES = {
  classic_spy: {
    id: "classic_spy",
    title: "Обычный Шпион",
    titleEn: "Classic Spy",
    icon: "icon-512.png?v=11",
    deckTitle: "Список локаций",
    deckTitleEn: "Locations",
    deckShort: "Локации",
    deckShortEn: "Locations",
    itemWord: "локаций",
    itemWordEn: "locations",
    searchPlaceholder: "Поиск локации...",
    searchPlaceholderEn: "Search location...",
    hasElixir: false,
    isSquare: true,
    isClassicSpy: true,
    folder: "classic_spy",
    sortModes: [],
  },
  gibdd: {
    id: "gibdd",
    title: "Знаки ГИБДД",
    titleEn: "Road Signs",
    icon: "assets/gibdd/stop.svg",
    deckTitle: "Дорожные знаки ГИБДД",
    deckTitleEn: "Traffic Signs",
    deckShort: "Знаки",
    deckShortEn: "Signs",
    itemWord: "знаков",
    itemWordEn: "signs",
    searchPlaceholder: "Поиск знака...",
    searchPlaceholderEn: "Search sign...",
    hasElixir: false,
    isSquare: true,
    folder: "gibdd",
    sortModes: [
      { id: "name", label: "Название", labelEn: "Name" },
    ],
  },
  mix: {
    id: "mix",
    title: "Микс категорий",
    titleEn: "Mix Categories",
    icon: "icon-512.png?v=11",
    deckTitle: "Микс выбранных категорий",
    deckTitleEn: "Mixed Deck",
    deckShort: "Микс",
    deckShortEn: "Mix",
    itemWord: "карт",
    itemWordEn: "cards",
    searchPlaceholder: "Поиск...",
    searchPlaceholderEn: "Search...",
    hasElixir: false,
    isSquare: true,
    isMix: true,
    folder: "classic_spy",
    sortModes: [],
  },
  clash_royale: {
    id: "clash_royale",
    title: "Clash Royale",
    titleEn: "Clash Royale",
    icon: "assets/cat_clash.png",
    deckTitle: "Колода Clash Royale",
    deckTitleEn: "Clash Royale Deck",
    deckShort: "Колода",
    deckShortEn: "Deck",
    itemWord: "карт",
    itemWordEn: "cards",
    searchPlaceholder: "Поиск карты...",
    searchPlaceholderEn: "Search card...",
    hasElixir: true,
    isSquare: false,
    folder: "cards",
    sortModes: [
      { id: "name", label: "Название", labelEn: "Name" },
      { id: "elixir", label: "Эликсир", labelEn: "Elixir" },
      { id: "rarity", label: "Редкость", labelEn: "Rarity" },
      { id: "type", label: "По типу", labelEn: "Type" },
      { id: "arena", label: "Арена", labelEn: "Arena" },
    ],
  },
  brawl_stars: {
    id: "brawl_stars",
    title: "Brawl Stars",
    titleEn: "Brawl Stars",
    icon: "assets/cat_brawl.png",
    deckTitle: "Список персонажей",
    deckTitleEn: "Brawlers",
    deckShort: "Персонажи",
    deckShortEn: "Brawlers",
    itemWord: "бойцов",
    itemWordEn: "brawlers",
    searchPlaceholder: "Поиск персонажа...",
    searchPlaceholderEn: "Search brawler...",
    hasElixir: false,
    isSquare: true,
    folder: "brawlers",
    sortModes: [
      { id: "name", label: "Название", labelEn: "Name" },
      { id: "type", label: "По типу", labelEn: "Class" },
      { id: "rarity", label: "Редкость", labelEn: "Rarity" },
    ],
  },
  hearthstone: {
    id: "hearthstone",
    title: "Hearthstone",
    titleEn: "Hearthstone",
    icon: "assets/cat_hearthstone.png",
    deckTitle: "Галерея Hearthstone",
    deckTitleEn: "Hearthstone Gallery",
    deckShort: "Карты",
    deckShortEn: "Cards",
    itemWord: "карт",
    itemWordEn: "cards",
    searchPlaceholder: "Поиск карты...",
    searchPlaceholderEn: "Search card...",
    hasElixir: false,
    isSquare: false,
    isHearthstone: true,
    folder: "hs_cards",
    sortModes: [],
  },
  minecraft: {
    id: "minecraft",
    title: "Minecraft",
    titleEn: "Minecraft",
    icon: "assets/cat_minecraft.png",
    deckTitle: "Мобы Minecraft",
    deckTitleEn: "Minecraft Mobs",
    deckShort: "Мобы",
    deckShortEn: "Mobs",
    itemWord: "мобов",
    itemWordEn: "mobs",
    searchPlaceholder: "Поиск моба...",
    searchPlaceholderEn: "Search mob...",
    hasElixir: false,
    isSquare: true,
    isMinecraft: true,
    folder: "mc_mobs",
    sortModes: [
      { id: "name", label: "Название", labelEn: "Name" },
      { id: "hp_asc", label: "ХП ↑", labelEn: "HP ↑" },
      { id: "hp_desc", label: "ХП ↓", labelEn: "HP ↓" },
    ],
  },
  dota2: {
    id: "dota2",
    title: "Dota 2",
    titleEn: "Dota 2",
    icon: "assets/cat_dota2.png",
    deckTitle: "Герои и предметы Dota 2",
    deckTitleEn: "Dota 2 Heroes & Items",
    deckShort: "Герои и предметы",
    deckShortEn: "Heroes & Items",
    itemWord: "героев",
    itemWordEn: "heroes",
    searchPlaceholder: "Поиск героя...",
    searchPlaceholderEn: "Search hero...",
    hasElixir: false,
    isSquare: false,
    isDota: true,
    folder: "dota2_heroes",
    sortModes: [
      { id: "name", label: "Название", labelEn: "Name" },
      { id: "rarity", label: "Атрибут", labelEn: "Attr" },
      { id: "hp_asc", label: "ХП ↑", labelEn: "HP ↑" },
      { id: "hp_desc", label: "ХП ↓", labelEn: "HP ↓" },
    ],
  },
};

const DOTA_ITEM_SORT_MODES = [
  { id: "name", label: "Название", labelEn: "Name" },
  { id: "cost_asc", label: "Цена ↑", labelEn: "Cost ↑" },
  { id: "cost_desc", label: "Цена ↓", labelEn: "Cost ↓" },
];

function catTitle(c) { return isEn() ? (c.titleEn || c.title) : c.title; }
function catDeckTitle(c) { return isEn() ? (c.deckTitleEn || c.deckTitle) : c.deckTitle; }
function catDeckShort(c) { return isEn() ? (c.deckShortEn || c.deckShort) : c.deckShort; }
function catItemWord(c) { return isEn() ? (c.itemWordEn || c.itemWord) : c.itemWord; }
function catSearchPh(c) { return isEn() ? (c.searchPlaceholderEn || c.searchPlaceholder) : c.searchPlaceholder; }

function loadDotaPools() {
  try {
    const raw = JSON.parse(localStorage.getItem("spy_dota_pools") || "{}");
    return {
      heroes: raw.heroes === undefined ? true : Boolean(raw.heroes),
      items: Boolean(raw.items),
    };
  } catch {
    return { heroes: true, items: false };
  }
}
function saveDotaPools() {
  localStorage.setItem("spy_dota_pools", JSON.stringify(state.dotaPools));
}

const CLASSIC_SPY_POOLS = [
  ["cs_city", "🏙️ Классика и город"],
  ["cs_culture", "🎭 Культура и отдых"],
  ["cs_transport", "✈️ Транспорт"],
  ["cs_thematic", "🎪 Тематические"],
  ["cs_nature", "🌲 Природа"],
  ["cs_sport", "⚽ Спорт"],
  ["cs_fantasy", "🚀 Фэнтези и космос"],
  ["cs_daily", "☕ Повседневные"],
  ["cs_countries_cities", "🌍 Страны и города"],
];

function loadClassicPools() {
  const def = {};
  CLASSIC_SPY_POOLS.forEach(([k]) => { def[k] = true; });
  try {
    const saved = JSON.parse(localStorage.getItem("spy_classic_pools") || "null");
    if (saved && typeof saved === "object") {
      CLASSIC_SPY_POOLS.forEach(([k]) => { if (typeof saved[k] === "boolean") def[k] = saved[k]; });
    }
  } catch {}
  if (!Object.values(def).some(Boolean)) CLASSIC_SPY_POOLS.forEach(([k]) => { def[k] = true; });
  return def;
}
function saveClassicPools() {
  try { localStorage.setItem("spy_classic_pools", JSON.stringify(state.classicPools)); } catch {}
}
function hasAnyClassicPool() {
  return CLASSIC_SPY_POOLS.some(([k]) => Boolean(state.classicPools?.[k]));
}
function currentClassicPoolIds() {
  return CLASSIC_SPY_POOLS.filter(([k]) => Boolean(state.classicPools?.[k])).map(([k]) => k);
}
function hasAnyDotaPool() {
  return Boolean(state.dotaPools.heroes || state.dotaPools.items);
}
function currentDotaPoolIds() {
  const out = [];
  if (state.dotaPools.heroes) out.push("heroes");
  if (state.dotaPools.items) out.push("items");
  return out;
}
function formatDotaPoolsShort(poolIds) {
  if (!Array.isArray(poolIds) || !poolIds.length) return "";
  const map = { heroes: tr("Герои", "Heroes"), items: tr("Предметы", "Items") };
  return poolIds.map((id) => map[id] || id).join(", ");
}

function loadVibrationPref() {
  const saved = localStorage.getItem("spy_vibration_enabled");
  return saved === null ? true : saved === "true";
}

function vibratePattern(pattern) {
  if (!state.vibrationEnabled) return;
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
      const arr = Array.isArray(pattern) ? pattern : [Number(pattern || 40)];
      window.AndroidBridge.vibrate(JSON.stringify(arr));
      return;
    }
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {}
}

function vibrateRoundStart() {
  vibratePattern([60, 65, 100]);
}

function vibrateRoundEnd() {
  vibratePattern([95, 55, 140]);
}

function playSpyFinishSfx(room) {
  if (!room) return;
  const finishKey = `${room.code}:${room.cardId}:${room.updatedAt}`;
  if (state.lastFinishedStamp === finishKey) return;
  state.lastFinishedStamp = finishKey;
  const meIsSpy = (room.spyIds || []).includes(state.myPlayerId);
  const isSpecialChaos = room.chaosEvent === "all_spies" || room.chaosEvent === "no_spies" || room.winner === "chaos";
  if (room.winner === "chaos") {
    playGameStart();
  } else if (room.winner === "spies") {
    if (!isSpecialChaos) recordSpyResult(meIsSpy, meIsSpy);
    if (meIsSpy) { playVictory(); triggerVictoryConfetti(); }
    else playDefeat();
  } else if (room.winner === "civilians") {
    if (!isSpecialChaos) recordSpyResult(meIsSpy, !meIsSpy);
    if (!meIsSpy) { playVictory(); triggerVictoryConfetti(); }
    else playDefeat();
  } else {
    playGameStart();
  }
}

function openQrRoomModal(code, mode = "spy") {
  const url = `https://ctry4ok.github.io/variety/?join=${encodeURIComponent(code)}&mode=${encodeURIComponent(mode)}`;
  const qrSrc = renderQrToDataUrl(url, 8, 4);
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div style="font-size:19px;font-weight:900;color:var(--gold);">📱 ${tr("QR-код для входа", "Room QR Code")}</div>
      <div style="font-size:13px;color:var(--text-sec);margin-top:4px;">${tr("Наведите камеру, чтобы сразу войти в лобби", "Scan with camera to join lobby")}</div>
      <img src="${qrSrc}" class="qr-modal-img" alt="QR ${esc(code)}" />
      <div class="code-banner" style="font-size:28px;margin:4px 0 12px;">${esc(code)}</div>
      <button class="btn-outline" id="qr-modal-close">${tr("Закрыть", "Close")}</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#qr-modal-close").onclick = () => modal.remove();
  overlayRoot.appendChild(modal);
}

function loadHsPools() {
  try {
    const raw = JSON.parse(localStorage.getItem("spy_hs_pools") || "null");
    if (raw && typeof raw === "object") {
      return {
        standard: Boolean(raw.standard),
        bg: Boolean(raw.bg),
        heroes: Boolean(raw.heroes),
      };
    }
  } catch {}
  return { standard: false, bg: false, heroes: false };
}

function saveHsPools() {
  localStorage.setItem("spy_hs_pools", JSON.stringify(state.hsPools));
}

function hasAnyHsPool() {
  return Boolean(state.hsPools.standard || state.hsPools.bg || state.hsPools.heroes);
}

function currentHsPoolIds() {
  const out = [];
  if (state.hsPools.standard) out.push("standard");
  if (state.hsPools.bg) out.push("bg");
  if (state.hsPools.heroes) out.push("heroes");
  return out;
}

function formatHsPoolsShort(poolIds) {
  if (!Array.isArray(poolIds) || !poolIds.length) return "";
  const map = { standard: "1v1", bg: "ПС", heroes: "Герои" };
  return poolIds.map((id) => map[id] || id).join(", ");
}

const state = {
  cardsByCat: {
    classic_spy: [],
    gibdd: [],
    clash_royale: [],
    brawl_stars: [],
    hearthstone: [],
    hs_bg: [],
    hs_heroes: [],
    minecraft: [],
    dota2: [],
    dota2_items: [],
  },
  category: "classic_spy",
  offlineDirectPlay: false,
  classicGroup: null,
  mcTab: "all", // all | peaceful | hostile
  dotaPools: loadDotaPools(),
  classicPools: loadClassicPools(),
  dotaPoolTab: "heroes", // heroes | items
  dotaItemCat: "all", // all | basic | upgrade | neutral | consumable
  dotaItemPrice: { min: "", max: "" },
  dotaAttr: "all", // all | strength | agility | intelligence | universal
  dotaFilterOpen: false,
  dotaFilter: { attacks: new Set(), roles: new Set(), complexities: new Set() },
  hsPools: loadHsPools(),
  hsPoolTab: "standard", // standard | bg | heroes
  hsFilter: { types: new Set(), rarities: new Set(), sets: new Set(), classes: new Set() },
  bgFilter: {
    types: new Set(),
    races: new Set(),
    tiers: new Set(),
    atkMin: "",
    atkMax: "",
    hpMin: "",
    hpMax: "",
    tavernOnly: false,
    tavernCoins: new Set(),
  },
  heroArmorFilter: new Set(),
  crElixirFilter: new Set(),
  crArenaFilter: new Set(),
  crFilterOpen: false,
  hsFilterOpen: false,
  vibrationEnabled: loadVibrationPref(),
  route: "start", // start | games | categories | settings | home | pass_count | pass_names | pass_reveal | pass_play | pass_result | online_hub | online_room | deck | rules
  // Pass & Play
  playerCount: 4,
  spyCount: 1,
  chaosMode: false,
  multiExileMode: false,
  pendingJoin: null,
  timerSeconds: 0,
  customMinText: "",
  customSecText: "",
  nameInputs: ["", "", "", ""],
  passRound: null,
  cardFlipped: false,
  remainingSec: 0,
  timerPaused: false,
  timerInterval: null,
  // Online Firebase
  onlineName: localStorage.getItem("spy_online_name") || "",
  showJoinBox: false,
  joinCode: "",
  myPlayerId: "",
  onlineRoom: null,
  onlineError: "",
  onlineLoading: false,
  onlinePollTimer: null,
  onlineInFlightWrites: 0,
  chaosPatchTimer: null,
  onlineTimerTick: null,
  onlineCardFlipped: false,
  copiedCode: false,
  // Deck
  mixDeckCat: "classic_spy",
  deckSearch: "",
  deckSort: "name", // name | elixir | rarity | type
  deckOverlayOpen: false,
};

function currentCat() {
  return CATEGORIES[state.category] || CATEGORIES.clash_royale;
}

function activeCards() {
  if (state.category === "mix") return activeGameCards();
  return state.cardsByCat[state.category] || [];
}

const MIX_CAT_ORDER = ["classic_spy", "gibdd", "clash_royale", "brawl_stars", "hearthstone", "minecraft", "dota2"];
const MIX_CAT_SHORT_LABEL = {
  classic_spy: "Обычный",
  gibdd: "ГИБДД",
  clash_royale: "Clash Royale",
  brawl_stars: "Brawl Stars",
  hearthstone: "Hearthstone",
  minecraft: "Minecraft",
  dota2: "Dota 2",
};

function getMixEnabledCatIds() {
  const mp = state.mixPools || loadMixPools();
  const enabled = MIX_CAT_ORDER.filter((k) => Boolean(mp[k]));
  return enabled.length ? enabled : [...MIX_CAT_ORDER];
}

function activeMixDeckCatId() {
  const enabled = getMixEnabledCatIds();
  if (!enabled.includes(state.mixDeckCat)) {
    state.mixDeckCat = enabled[0];
  }
  return state.mixDeckCat;
}

function deckCat() {
  if (state.category === "mix") {
    return CATEGORIES[activeMixDeckCatId()] || CATEGORIES.classic_spy;
  }
  return currentCat();
}

function deckCardsForCat(cat, poolTab = state.hsPoolTab, dotaPoolTab = state.dotaPoolTab) {
  if (cat.isHearthstone) return activeHsDeckCards(poolTab);
  if (cat.isDota) return activeDotaDeckCards(dotaPoolTab);
  if (cat.isClassicSpy && state.category === "mix") {
    const activeCp = new Set(currentClassicPoolIds());
    return (state.cardsByCat.classic_spy || []).filter((c) => activeCp.has(c.rarity));
  }
  return state.cardsByCat[cat.id] || [];
}

function renderMixCatFilterBarHtml(barId) {
  if (state.category !== "mix") return "";
  const enabled = getMixEnabledCatIds();
  const curId = activeMixDeckCatId();
  return `
    <div style="margin-bottom:10px;">
      <div style="font-size:11.5px;font-weight:800;color:var(--gold);margin-bottom:6px;letter-spacing:0.3px;">🧩 ${tr("Категория микса (выберите 1):", "Mix Category (select 1):")}</div>
      <div id="${barId}" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none;">
        ${enabled
          .map((cid) => {
            const c = CATEGORIES[cid];
            const isAct = cid === curId;
            return `<button type="button" class="chip ${isAct ? "active" : ""}" data-mix-deck-cat="${cid}" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;flex-shrink:0;padding:5px 10px;font-size:12px;">
              ${c?.icon ? `<img src="${c.icon}" alt="" style="width:18px;height:18px;border-radius:5px;object-fit:cover;" />` : ""}
              <span>${esc(MIX_CAT_SHORT_LABEL[cid] || c?.title || cid)}</span>
            </button>`;
          })
          .join("")}
      </div>
    </div>
  `;
}

function bindMixCatFilterBar(barId, onSwitch) {
  const bar = document.getElementById(barId);
  if (!bar) return;
  bar.onclick = (e) => {
    const btn = e.target.closest("[data-mix-deck-cat]");
    if (!btn) return;
    const nextId = btn.dataset.mixDeckCat;
    if (!nextId || nextId === state.mixDeckCat) return;
    state.mixDeckCat = nextId;
    state.deckSort = "name";
    state.classicGroup = null;
    state.crFilterOpen = false;
    state.hsFilterOpen = false;
    state.dotaFilterOpen = false;
    onSwitch();
  };
}

function activeHsTotalCount() {
  return (
    (state.cardsByCat.hearthstone?.length || 0) +
    (state.cardsByCat.hs_bg?.length || 0) +
    (state.cardsByCat.hs_heroes?.length || 0)
  );
}

function activeHsDeckCards(tab = state.hsPoolTab) {
  if (tab === "bg") return state.cardsByCat.hs_bg || [];
  if (tab === "heroes") return state.cardsByCat.hs_heroes || [];
  return state.cardsByCat.hearthstone || [];
}

function activeDotaTotalCount() {
  return (state.cardsByCat.dota2?.length || 0) + (state.cardsByCat.dota2_items?.length || 0);
}

function activeDotaDeckCards(tab = state.dotaPoolTab) {
  return tab === "items" ? (state.cardsByCat.dota2_items || []) : (state.cardsByCat.dota2 || []);
}

function activeGameCards() {
  if (state.category === "hearthstone") {
    const out = [];
    if (state.hsPools.standard) out.push(...(state.cardsByCat.hearthstone || []));
    if (state.hsPools.bg) out.push(...(state.cardsByCat.hs_bg || []));
    if (state.hsPools.heroes) out.push(...(state.cardsByCat.hs_heroes || []));
    return out;
  }
  if (state.category === "dota2") {
    const out = [];
    if (state.dotaPools.heroes) out.push(...(state.cardsByCat.dota2 || []));
    if (state.dotaPools.items) out.push(...(state.cardsByCat.dota2_items || []));
    return out.length > 0 ? out : (state.cardsByCat.dota2 || []);
  }
  if (state.category === "classic_spy") {
    const enabled = new Set(currentClassicPoolIds());
    const out = (state.cardsByCat.classic_spy || []).filter((c) => enabled.has(c.rarity));
    return out.length > 0 ? out : (state.cardsByCat.classic_spy || []);
  }
  if (state.category === "mix") {
    const mp = state.mixPools || loadMixPools();
    const out = [];
    if (mp.classic_spy) {
      const enabled = new Set(currentClassicPoolIds());
      out.push(...(state.cardsByCat.classic_spy || []).filter((c) => enabled.has(c.rarity)));
    }
    if (mp.gibdd) out.push(...(state.cardsByCat.gibdd || []));
    if (mp.clash_royale) out.push(...(state.cardsByCat.clash_royale || []));
    if (mp.brawl_stars) out.push(...(state.cardsByCat.brawl_stars || []));
    if (mp.hearthstone) {
      if (state.hsPools.standard) out.push(...(state.cardsByCat.hearthstone || []));
      if (state.hsPools.bg) out.push(...(state.cardsByCat.hs_bg || []));
      if (state.hsPools.heroes) out.push(...(state.cardsByCat.hs_heroes || []));
    }
    if (mp.minecraft) out.push(...(state.cardsByCat.minecraft || []));
    if (mp.dota2) {
      if (state.dotaPools.heroes) out.push(...(state.cardsByCat.dota2 || []));
      if (state.dotaPools.items) out.push(...(state.cardsByCat.dota2_items || []));
    }
    return out.length > 0 ? out : (state.cardsByCat.classic_spy || []);
  }
  return activeCards();
}

function resetHsFilter(f = state.hsFilter) {
  f.types.clear();
  f.rarities.clear();
  f.sets.clear();
  f.classes.clear();
}

function resetBgFilter(f = state.bgFilter) {
  f.types.clear();
  f.races.clear();
  f.tiers.clear();
  f.atkMin = "";
  f.atkMax = "";
  f.hpMin = "";
  f.hpMax = "";
  f.tavernOnly = false;
  f.tavernCoins.clear();
}

function isBgFilterEmpty(f = state.bgFilter) {
  return (
    f.types.size === 0 &&
    f.races.size === 0 &&
    f.tiers.size === 0 &&
    !f.atkMin &&
    !f.atkMax &&
    !f.hpMin &&
    !f.hpMax &&
    !f.tavernOnly &&
    f.tavernCoins.size === 0
  );
}

function isBgPowerActive(f = state.bgFilter) {
  return Boolean(f.atkMin || f.atkMax || f.hpMin || f.hpMax);
}

function getBgStatRanges() {
  const cards = state.cardsByCat.hs_bg || [];
  let minAtk = Infinity, maxAtk = -Infinity, minHp = Infinity, maxHp = -Infinity;
  cards.forEach((c) => {
    if (typeof c.bgAttack === "number" && c.bgAttack >= 0) {
      if (c.bgAttack < minAtk) minAtk = c.bgAttack;
      if (c.bgAttack > maxAtk) maxAtk = c.bgAttack;
    }
    if (typeof c.bgHealth === "number" && c.bgHealth >= 0) {
      if (c.bgHealth < minHp) minHp = c.bgHealth;
      if (c.bgHealth > maxHp) maxHp = c.bgHealth;
    }
  });
  return {
    minAtk: Number.isFinite(minAtk) ? minAtk : 0,
    maxAtk: Number.isFinite(maxAtk) ? maxAtk : 17,
    minHp: Number.isFinite(minHp) ? minHp : 1,
    maxHp: Number.isFinite(maxHp) ? maxHp : 30,
  };
}

function matchesBgFilter(card, f = state.bgFilter) {
  if (f.tavernOnly || f.tavernCoins.size > 0) {
    if (!card.bgIsTavern) return false;
    if (f.tavernCoins.size > 0 && !f.tavernCoins.has(card.bgCoinCost)) return false;
    return true;
  }
  if (f.types.size > 0 && !f.types.has(card.typeLabel)) return false;
  if (f.races.size > 0 && !(card.bgRaces || []).some((r) => f.races.has(r))) return false;
  if (f.tiers.size > 0 && !f.tiers.has(card.bgTier)) return false;
  if (isBgPowerActive(f)) {
    const aMin = f.atkMin !== "" ? Number(f.atkMin) : null;
    const aMax = f.atkMax !== "" ? Number(f.atkMax) : null;
    const hMin = f.hpMin !== "" ? Number(f.hpMin) : null;
    const hMax = f.hpMax !== "" ? Number(f.hpMax) : null;
    if (aMin !== null || aMax !== null) {
      if (typeof card.bgAttack !== "number" || card.bgAttack < 0) return false;
      if (aMin !== null && card.bgAttack < aMin) return false;
      if (aMax !== null && card.bgAttack > aMax) return false;
    }
    if (hMin !== null || hMax !== null) {
      if (typeof card.bgHealth !== "number" || card.bgHealth < 0) return false;
      if (hMin !== null && card.bgHealth < hMin) return false;
      if (hMax !== null && card.bgHealth > hMax) return false;
    }
  }
  return true;
}

function isHsFilterEmpty(f = state.hsFilter) {
  return f.types.size === 0 && f.rarities.size === 0 && f.sets.size === 0 && f.classes.size === 0;
}

function matchesHsFilter(card, f = state.hsFilter) {
  if (f.types.size > 0 && !f.types.has(card.typeLabel)) return false;
  if (f.rarities.size > 0 && !f.rarities.has(card.rarityLabel)) return false;
  if (f.sets.size > 0 && !f.sets.has(card.hsSet)) return false;
  if (f.classes.size > 0 && !(card.hsClasses || []).some((cl) => f.classes.has(cl))) return false;
  return true;
}

function getMcMobHp(card) {
  if (!card || !Array.isArray(card.stats)) return 0;
  const st = card.stats.find((s) => (s.label || "").toLowerCase().includes("здоров"));
  const val = st ? String(st.value || "") : "";
  if (!val) return 0;
  if (val.toLowerCase().includes("неуязв")) return Number.POSITIVE_INFINITY;
  const m = val.match(/(\d+(?:[.,]\d+)?)/);
  return m ? parseFloat(m[1].replace(",", ".")) : 0;
}

function getSortedDeckCards(
  searchText,
  sortMode,
  hsFilterObj = state.hsFilter,
  poolTab = state.hsPoolTab,
  locGroup = state.classicGroup,
  crElixirs = state.crElixirFilter,
  crArenas = state.crArenaFilter,
  mcTab = state.mcTab,
  dotaAttr = state.dotaAttr,
  dotaFilter = state.dotaFilter,
  dotaPoolTab = state.dotaPoolTab,
  dotaItemCat = state.dotaItemCat,
  dotaItemPrice = state.dotaItemPrice
) {
  const cat = deckCat();
  const q = (searchText || "").trim().toLowerCase();
  const loc = sortLocale();
  const cmpName = (a, b) => locName(a).localeCompare(locName(b), loc);
  const list = deckCardsForCat(cat, poolTab, dotaPoolTab);
  let base = q ? list.filter((c) => matchesSearch(c, q)) : [...list];
  if (cat.isClassicSpy) {
    if (locGroup) base = base.filter((c) => c.typeLabel === locGroup);
    return base.sort(cmpName);
  }
  if (cat.isMinecraft) {
    if (mcTab === "peaceful") base = base.filter((c) => c.cardType === "peaceful");
    else if (mcTab === "hostile") base = base.filter((c) => c.cardType === "hostile");
    if (sortMode === "hp_asc") {
      return base.sort((a, b) => getMcMobHp(a) - getMcMobHp(b) || cmpName(a, b));
    }
    if (sortMode === "hp_desc") {
      return base.sort((a, b) => getMcMobHp(b) - getMcMobHp(a) || cmpName(a, b));
    }
    return base.sort(cmpName);
  }
  if (cat.isDota) {
    if (dotaPoolTab === "items") {
      if (dotaItemCat && dotaItemCat !== "all") base = base.filter((c) => c.cardType === dotaItemCat);
      if (dotaItemPrice) {
        const pMin = dotaItemPrice.min !== "" && dotaItemPrice.min != null ? Number(dotaItemPrice.min) : null;
        const pMax = dotaItemPrice.max !== "" && dotaItemPrice.max != null ? Number(dotaItemPrice.max) : null;
        if (pMin !== null && !Number.isNaN(pMin)) base = base.filter((c) => (c.elixir ?? 0) >= pMin);
        if (pMax !== null && !Number.isNaN(pMax)) base = base.filter((c) => (c.elixir ?? 0) <= pMax);
      }
      if (sortMode === "cost_asc") {
        return base.sort((a, b) => (a.elixir ?? 0) - (b.elixir ?? 0) || cmpName(a, b));
      }
      if (sortMode === "cost_desc") {
        return base.sort((a, b) => (b.elixir ?? 0) - (a.elixir ?? 0) || cmpName(a, b));
      }
      return base.sort(cmpName);
    }
    if (dotaAttr && dotaAttr !== "all") base = base.filter((c) => c.rarity === dotaAttr);
    if (dotaFilter) {
      if (dotaFilter.attacks && dotaFilter.attacks.size > 0) {
        base = base.filter((c) => dotaFilter.attacks.has(c.cardType));
      }
      if (dotaFilter.roles && dotaFilter.roles.size > 0) {
        base = base.filter((c) => {
          const allRoles = [...(Array.isArray(c.roles) ? c.roles : []), ...(Array.isArray(c.rolesEn) ? c.rolesEn : [])];
          return allRoles.some((r) => dotaFilter.roles.has(r));
        });
      }
      if (dotaFilter.complexities && dotaFilter.complexities.size > 0) {
        base = base.filter((c) => dotaFilter.complexities.has(Number(c.complexity || 1)));
      }
    }
    if (sortMode === "rarity") {
      return base.sort((a, b) => (a.rarityRank ?? 0) - (b.rarityRank ?? 0) || cmpName(a, b));
    }
    if (sortMode === "hp_asc") {
      return base.sort((a, b) => (a.elixir ?? 0) - (b.elixir ?? 0) || cmpName(a, b));
    }
    if (sortMode === "hp_desc") {
      return base.sort((a, b) => (b.elixir ?? 0) - (a.elixir ?? 0) || cmpName(a, b));
    }
    return base.sort(cmpName);
  }
  if (cat.isHearthstone) {
    if (poolTab === "bg") {
      base = base.filter((c) => matchesBgFilter(c, state.bgFilter));
      return base.sort((a, b) => (a.bgTier ?? 99) - (b.bgTier ?? 99) || cmpName(a, b));
    }
    if (poolTab === "heroes") {
      if (state.heroArmorFilter.size > 0) {
        base = base.filter((c) => state.heroArmorFilter.has(c.hsArmor));
      }
      return base.sort(cmpName);
    }
    base = base.filter((c) => matchesHsFilter(c, hsFilterObj));
    return base.sort((a, b) => (a.elixir ?? 0) - (b.elixir ?? 0) || cmpName(a, b));
  }
  if (cat.hasElixir && crElixirs && crElixirs.size > 0) {
    base = base.filter((c) => crElixirs.has(String(c.elixirLabel ?? c.elixir ?? "?")));
  }
  if (cat.hasElixir && crArenas && crArenas.size > 0) {
    base = base.filter((c) => crArenas.has(Number(c.arenaNum ?? 99)));
  }
  if (sortMode === "arena" && cat.hasElixir) {
    return base.sort(
      (a, b) =>
        (a.arenaNum ?? 99) - (b.arenaNum ?? 99) ||
        (a.elixir ?? 99) - (b.elixir ?? 99) ||
        (a.rarityRank ?? 0) - (b.rarityRank ?? 0) ||
        cmpName(a, b)
    );
  }
  if (sortMode === "elixir" && cat.hasElixir) {
    return base.sort(
      (a, b) =>
        (a.elixir ?? 99) - (b.elixir ?? 99) ||
        (a.rarityRank ?? 0) - (b.rarityRank ?? 0) ||
        cmpName(a, b)
    );
  }
  if (sortMode === "rarity") {
    return base.sort((a, b) =>
      cat.hasElixir
        ? (a.rarityRank ?? 0) - (b.rarityRank ?? 0) ||
          (a.elixir ?? 99) - (b.elixir ?? 99) ||
          cmpName(a, b)
        : (a.rarityRank ?? 0) - (b.rarityRank ?? 0) ||
          (a.typeRank ?? 0) - (b.typeRank ?? 0) ||
          cmpName(a, b)
    );
  }
  if (sortMode === "type") {
    return base.sort((a, b) =>
      cat.hasElixir
        ? (a.typeRank ?? 0) - (b.typeRank ?? 0) ||
          (a.elixir ?? 99) - (b.elixir ?? 99) ||
          (a.rarityRank ?? 0) - (b.rarityRank ?? 0) ||
          cmpName(a, b)
        : (a.typeRank ?? 0) - (b.typeRank ?? 0) ||
          (a.rarityRank ?? 0) - (b.rarityRank ?? 0) ||
          cmpName(a, b)
    );
  }
  return base.sort(cmpName);
}

function rarityHexCss(rarity, catId = state.category, card = null) {
  switch (rarity) {
    case "cs_city": return "#5c6bc0";
    case "cs_culture": return "#e67e22";
    case "cs_transport": return "#0284c7";
    case "cs_thematic": return "#c62828";
    case "cs_nature": return "#2e7d32";
    case "cs_sport": return "#ea580c";
    case "cs_fantasy": return "#7c3aed";
    case "cs_daily": return "#d97706";
    case "cs_countries_cities": return "#0d9488";
    case "consumable": return "#0ea5e9";
    case "basic": return "#64748b";
    case "upgrade": return "#d97706";
    case "artifact": return "#9333ea";
    case "neutral_t1": return "#94a3b8";
    case "neutral_t2": return "#16a34a";
    case "neutral_t3": return "#2563eb";
    case "neutral_t4": return "#9333ea";
    case "neutral_t5": return "#d97706";
    case "roshan": return "#dc2626";
    case "boss": return "#a855f7";
  }
  if (card && card._folder === "hs_bg") {
    const ct = card.cardType;
    if (ct === "spell" || card.bgIsTavern) return "#0891b2";
    if (ct === "trinket") return "#059669";
    if (ct === "anomaly") return "#db2777";
    if (ct === "quest" || ct === "quest_reward") return "#ea580c";
    const t = Number(card.bgTier || 1);
    if (t >= 7) return "#eab308";
    if (t >= 5) return "#8b5cf6";
    if (t >= 3) return "#2563eb";
    return "#b45309";
  }
  if (card && card._folder === "hs_heroes") {
    const arm = Number(card.hsArmor ?? card.elixir ?? 10);
    if (arm >= 15) return "#10b981";
    if (arm >= 10) return "#f59e0b";
    return "#ef4444";
  }
  switch (rarity) {
    case "common": return catId === "hearthstone" ? "#94a3b8" : "#8fa8b8";
    case "starter": return "#60a5fa";
    case "rare": return catId === "brawl_stars" || catId === "minecraft" ? "#22c55e" : catId === "hearthstone" ? "#3b82f6" : "#f97316";
    case "super_rare": return "#3b82f6";
    case "epic": return "#a855f7";
    case "mythic": return "#ef4444";
    case "legendary": return catId === "brawl_stars" || catId === "minecraft" ? "#eab308" : catId === "hearthstone" ? "#f59e0b" : "#06b6d4";
    case "ultra_legendary": return "#ec4899";
    case "champion": return "#eab308";
    case "strength": return "#dc2626";
    case "agility": return "#16a34a";
    case "intelligence": return "#2563eb";
    case "universal": return "#a855f7";
    default: return "#d4af37";
  }
}

function rarityInkCss(rarity, catId = state.category, card = null) {
  const isLight = typeof document !== "undefined" && document.body.classList.contains("theme-light");
  const raw = rarityHexCss(rarity, catId, card);
  if (!isLight) return raw;
  const lightMap = {
    "#5c6bc0": "#3949ab", "#e67e22": "#b45309", "#0284c7": "#0369a1", "#c62828": "#991b1b",
    "#2e7d32": "#166534", "#ea580c": "#c2410c", "#7c3aed": "#5b21b6", "#d97706": "#92400e",
    "#0d9488": "#0f766e", "#0ea5e9": "#0369a1", "#64748b": "#334155", "#9333ea": "#6b21a8",
    "#94a3b8": "#475569", "#8fa8b8": "#334155", "#16a34a": "#15803d", "#22c55e": "#15803d",
    "#2563eb": "#1d4ed8", "#3b82f6": "#1d4ed8", "#60a5fa": "#1d4ed8", "#a855f7": "#7e22ce",
    "#8b5cf6": "#6d28d9", "#ef4444": "#b91c1c", "#dc2626": "#991b1b", "#eab308": "#92400e",
    "#f59e0b": "#b45309", "#f97316": "#c2410c", "#06b6d4": "#0e7490", "#0891b2": "#0e7490",
    "#059669": "#047857", "#10b981": "#047857", "#ec4899": "#9d174d", "#db2777": "#9d174d",
    "#b45309": "#92400e", "#d4af37": "#92400e",
  };
  return lightMap[raw.toLowerCase()] || "#991b1b";
}

function cardGlowClassAndStyle(card, idx = 0) {
  const delay = (-((idx % 7) * 0.42)).toFixed(2);
  const catId = deckCat().id;
  if (card.rarity === "ultra_legendary" || card.rarity === "universal") {
    return { cls: "deck-item rarity-ultra", style: `--od:${delay}s;` };
  }
  if (card.rarity === "boss" || card.isBoss) {
    return { cls: "deck-item rarity-boss", style: `--rc:#a855f7;--od:${delay}s;` };
  }
  const hex = rarityHexCss(card.rarity, catId, card);
  if (String(card.rarity || "").startsWith("cs_") || catId === "classic_spy") {
    return { cls: "deck-item rarity-dossier", style: `--rc:${hex};--od:${delay}s;` };
  }
  if (catId === "clash_royale" || catId === "hearthstone") {
    return { cls: "deck-item rarity-subtle", style: `--rc:${hex};--od:${delay}s;` };
  }
  return {
    cls: "deck-item rarity-glow",
    style: `--rc:${hex};--od:${delay}s;`,
  };
}

function formatTimerLabel(totalSec) {
  if (!totalSec || totalSec <= 0) return "Без таймера";
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (s === 0) return `${m} мин`;
  if (m === 0) return `${s} сек`;
  return `${m} мин ${s} сек`;
}

function renderDotaCornerBadgesHtml(card) {
  if (!card || card._folder !== "dota2_heroes") return "";
  const hasRu = Array.isArray(card.voiceRuUrls) && card.voiceRuUrls.length > 0;
  const active = hasRu && getHeroVoiceLang(card.id) === "ru" ? "ru" : "en";
  return `
    <div class="dota-card-vcorner" aria-hidden="true">
      <span class="dota-cvb ${active === "en" ? "on" : ""}">EN</span>
      <span class="dota-cvb ${!hasRu ? "off" : active === "ru" ? "on" : ""}">RU</span>
    </div>
  `;
}

function syncDotaGridVoiceBadge(heroId) {
  const card = (state.cardsByCat.dota2 || []).find((c) => c.id === heroId);
  if (!card) return;
  const html = renderDotaCornerBadgesHtml(card);
  document.querySelectorAll(`.deck-item[data-card-id="${CSS.escape(heroId)}"] .dota-card-vcorner`).forEach((el) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html.trim();
    if (tmp.firstElementChild) el.replaceWith(tmp.firstElementChild);
  });
}

function createDeckCardNode(c, idx, isSquare = deckCat().isSquare) {
  const dCat = deckCat();
  const glow = cardGlowClassAndStyle(c, idx);
  const node = document.createElement("div");
  node.className = glow.cls;
  node.dataset.cardId = c.id;
  node.setAttribute("style", glow.style);
  const dispName = locName(c);
  if (c.emoji) {
    node.innerHTML = `<div class="loc-emoji-thumb">${esc(c.emoji)}</div><span>${esc(dispName)}</span>`;
  } else {
    const isDotaItem = c._folder === "dota2_items";
    const isDotaHero = c._folder === "dota2_heroes";
    const isHsBg = c._folder === "hs_bg";
    const isHsHero = c._folder === "hs_heroes";
    const isCr = dCat.hasElixir;
    const isMc = dCat.isMinecraft;
    const isBrawl = dCat.id === "brawl_stars";
    const imgCls = isDotaItem
      ? "dota-item-art"
      : isMc
        ? "mc-art"
        : isDotaHero || dCat.isDota
          ? "dota-art"
          : isSquare
            ? "square-art"
            : "";

    let subTag = "";
    if (isCr && Array.isArray(c.variants) && c.variants.length > 0) {
      const hasEvo = c.variants.some((v) => v.kind === "evo");
      const hasHero = c.variants.some((v) => v.kind === "hero");
      const badges = [];
      if (hasEvo) badges.push(`<span class="cr-tag-evo">EVO</span>`);
      if (hasHero) badges.push(`<span class="cr-tag-hero">HERO</span>`);
      if (badges.length > 0) subTag = `<div class="deck-cr-tags">${badges.join("")}</div>`;
    } else if (isDotaItem) {
      if (c.elixir > 0) subTag = `<div class="deck-micro-sub" style="color:var(--gold);">🪙 ${c.elixir}</div>`;
      else if (String(c.rarity || "").startsWith("neutral_t")) subTag = `<div class="deck-micro-sub">T${c.rarity.slice(-1)}</div>`;
      else if (c.rarity === "roshan") subTag = `<div class="deck-micro-sub">🏆 Roshan</div>`;
    } else if (isMc) {
      const hpVal = getMcMobHp(c);
      subTag = hpVal > 0 ? `<div class="deck-micro-sub">${c.isBoss ? "👑 " : ""}❤️ ${hpVal}</div>` : "";
    } else if (isBrawl) {
      subTag = `<div class="deck-micro-sub">${esc(locType(c))}</div>`;
    } else if (isHsHero && typeof c.hsArmor === "number") {
      subTag = `<div class="deck-micro-sub">🛡️ ${c.hsArmor}</div>`;
    } else if (isHsBg) {
      const tierStr = c.bgTier > 0 ? `★T${c.bgTier}` : locType(c);
      subTag = tierStr ? `<div class="deck-micro-sub">${esc(tierStr)}</div>` : "";
    }

    const gridSrc = isDotaHero && c.fullArtFile ? `assets/dota2_renders/${encodeURIComponent(c.fullArtFile)}` : cardImgUrl(c);
    const extraAttrs = hsImgAttrs(c);
    if (isDotaHero) {
      node.classList.add("dota-hero-card");
      node.innerHTML = `<img class="${imgCls}" src="${gridSrc}" alt="${esc(dispName)}" loading="lazy" decoding="async" /><span>${esc(dispName)}</span>${renderDotaCornerBadgesHtml(c)}`;
    } else {
      node.innerHTML = `<img class="${imgCls}" src="${gridSrc}" alt="${esc(dispName)}" loading="lazy" decoding="async" ${extraAttrs} /><span>${esc(dispName)}</span>${subTag}`;
    }
  }
  return node;
}

function mountSmartDeckGrid(gridEl, cards, scrollContainer = null, chunkSize = 40) {
  if (!gridEl) return;
  if (gridEl._loadObs) { gridEl._loadObs.disconnect(); gridEl._loadObs = null; }
  if (gridEl._sentinelEl) { gridEl._sentinelEl.remove(); gridEl._sentinelEl = null; }

  const isSquare = currentCat().isSquare;
  const useChunking = cards.length > 160;
  gridEl._chunked = useChunking;
  gridEl.innerHTML = "";

  let rendered = 0;
  const appendNextChunk = () => {
    const end = useChunking ? Math.min(cards.length, rendered + chunkSize) : cards.length;
    const frag = document.createDocumentFragment();
    for (let i = rendered; i < end; i++) {
      frag.appendChild(createDeckCardNode(cards[i], i, isSquare));
    }
    gridEl.appendChild(frag);
    rendered = end;
    if (rendered >= cards.length && gridEl._sentinelEl) {
      if (gridEl._loadObs) { gridEl._loadObs.disconnect(); gridEl._loadObs = null; }
      gridEl._sentinelEl.remove();
      gridEl._sentinelEl = null;
    }
  };

  appendNextChunk();

  if (useChunking && rendered < cards.length) {
    const sentinel = document.createElement("div");
    sentinel.className = "deck-load-sentinel";
    sentinel.style.cssText = "height:40px;width:100%;display:grid;place-items:center;color:var(--text-muted);font-size:12px;margin-top:8px;";
    sentinel.textContent = "Загрузка следующих карт...";
    gridEl.parentElement.insertBefore(sentinel, gridEl.nextSibling);
    gridEl._sentinelEl = sentinel;

    if ("IntersectionObserver" in window) {
      const loadObs = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            appendNextChunk();
          }
        },
        { root: scrollContainer || null, rootMargin: "450px 0px" }
      );
      loadObs.observe(sentinel);
      gridEl._loadObs = loadObs;
    } else {
      sentinel.onclick = () => appendNextChunk();
    }
  }
}

function flipReorderDeckGrid(gridEl, sortedCards, sortMode, scrollContainer = null) {
  if (!gridEl) return;
  if (sortedCards.length > 160 || gridEl._chunked) {
    mountSmartDeckGrid(gridEl, sortedCards, scrollContainer);
    return;
  }
  const savedScroll = scrollContainer ? scrollContainer.scrollTop : window.scrollY;
  const firstRects = new Map();
  const existingNodes = new Map();
  gridEl.querySelectorAll(".deck-item").forEach((node) => {
    const id = node.dataset.cardId;
    firstRects.set(id, node.getBoundingClientRect());
    existingNodes.set(id, node);
  });

  const targetIds = new Set(sortedCards.map((c) => c.id));
  existingNodes.forEach((node, id) => {
    if (!targetIds.has(id)) node.remove();
  });

  sortedCards.forEach((c, idx) => {
    let node = existingNodes.get(c.id);
    const glow = cardGlowClassAndStyle(c, idx);
    if (!node) {
      node = createDeckCardNode(c, idx, currentCat().isSquare);
    } else {
      const wasDota = node.classList.contains("dota-hero-card");
      node.className = wasDota ? `${glow.cls} dota-hero-card` : glow.cls;
      node.style.setProperty("--rc", rarityHexCss(c.rarity, state.category, c));
    }
    gridEl.appendChild(node);
  });

  // Сохраняем позицию скролла на том же месте, где был пользователь
  if (scrollContainer) {
    scrollContainer.scrollTop = savedScroll;
  } else {
    window.scrollTo(0, savedScroll);
  }

  // Batched FLIP animation: 1 read pass + 1 write pass (zero layout thrashing!)
  const moves = [];
  gridEl.querySelectorAll(".deck-item").forEach((node) => {
    const id = node.dataset.cardId;
    const first = firstRects.get(id);
    if (!first) return;
    const last = node.getBoundingClientRect();
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) {
      moves.push({ node, dx, dy });
    }
  });
  moves.forEach(({ node, dx, dy }) => {
    node.style.transition = "none";
    node.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  });

  if (moves.length) {
    void gridEl.offsetHeight;
    requestAnimationFrame(() => {
      moves.forEach(({ node }) => {
        node.style.transition = "transform 380ms cubic-bezier(0.22, 1, 0.36, 1)";
        node.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }
}

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

window._hsImgRetry = function (img) {
  if (!img || !img.src) return;
  const tries = Number(img.dataset.hsRetry || 0);
  if (tries >= 3) return;
  img.dataset.hsRetry = String(tries + 1);
  const orig = img.dataset.hsOrigSrc || img.getAttribute("src") || "";
  if (!orig) return;
  img.dataset.hsOrigSrc = orig;
  const delay = tries === 0 ? 700 : tries === 1 ? 1600 : 3200;
  setTimeout(() => {
    if (!img.isConnected) return;
    const sep = orig.includes("?") ? "&" : "?";
    img.src = tries === 0 ? orig : `${orig}${sep}r=${tries}`;
  }, delay);
};

function isHsCardObj(card) {
  return Boolean(
    card &&
      card.imageUrl &&
      (card._folder === "hs_cards" || card._folder === "hs_bg" || card._folder === "hs_heroes" || currentCat().isHearthstone)
  );
}

function hsImgAttrs(card) {
  return isHsCardObj(card) ? `referrerpolicy="no-referrer" onerror="window._hsImgRetry(this)"` : "";
}

function cardImgUrl(card) {
  if (isHsCardObj(card)) {
    return card.imageUrl;
  }
  const folder = card._folder || currentCat().folder;
  const ver = folder === "classic_spy" ? "?v=3" : "";
  return `assets/${folder}/${encodeURIComponent(card.file)}${ver}`;
}

function variantImgUrl(variant) {
  return `assets/variants/${encodeURIComponent(variant.file)}`;
}

function findCardById(id) {
  return (
    activeCards().find((c) => c.id === id) ||
    state.cardsByCat.classic_spy.find((c) => c.id === id) ||
    (state.cardsByCat.gibdd || []).find((c) => c.id === id) ||
    state.cardsByCat.clash_royale.find((c) => c.id === id) ||
    state.cardsByCat.brawl_stars.find((c) => c.id === id) ||
    state.cardsByCat.hearthstone.find((c) => c.id === id) ||
    state.cardsByCat.hs_bg.find((c) => c.id === id) ||
    state.cardsByCat.hs_heroes.find((c) => c.id === id) ||
    state.cardsByCat.minecraft.find((c) => c.id === id) ||
    state.cardsByCat.dota2.find((c) => c.id === id) ||
    state.cardsByCat.dota2_items.find((c) => c.id === id) ||
    null
  );
}

function maxSpiesFor(n) {
  return Math.max(1, Math.floor((n - 1) / 2));
}

function isDefaultName(s) {
  return /^Игрок \d+$/.test((s || "").trim());
}

function loadSavedNames() {
  try {
    const raw = JSON.parse(localStorage.getItem("spy_pass_names") || "[]");
    if (Array.isArray(raw)) return raw.filter((x) => typeof x === "string" && !isDefaultName(x));
  } catch {}
  return [];
}

function saveCustomNames(names) {
  localStorage.setItem("spy_pass_names", JSON.stringify(names));
}

function syncNameInputs(count) {
  const saved = loadSavedNames();
  state.nameInputs = Array.from({ length: count }, (_, i) => {
    const cur = state.nameInputs[i];
    if (cur && cur.trim() && !isDefaultName(cur)) return cur;
    return saved[i] || "";
  });
}

function stopPassTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

function startPassTimer() {
  stopPassTimer();
  if (state.timerSeconds <= 0) return;
  state.timerInterval = setInterval(() => {
    if (state.route === "pass_play" && !state.timerPaused && state.remainingSec > 0) {
      state.remainingSec -= 1;
      const el = document.getElementById("live-timer-val");
      const pill = document.getElementById("live-timer-pill");
      if (el) {
        el.textContent = formatMMSS(state.remainingSec);
        el.classList.toggle("urgent", state.remainingSec <= 60);
      }
      if (pill) {
        pill.classList.toggle("crimson", state.remainingSec <= 60);
        if (state.remainingSec === 0) {
          pill.textContent = "ВРЕМЯ ВЫШЛО!";
          vibrateRoundEnd();
        }
      }
    }
  }, 1000);
}

function formatMMSS(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function createRoundData(playerNames, spyCount, chaosMode = false) {
  const list = activeGameCards();
  const pool = list.length > 0 ? list : activeCards();
  const actualSpies = Math.min(Math.max(1, spyCount), maxSpiesFor(playerNames.length));
  const card = pool[Math.floor(Math.random() * pool.length)];
  const indices = playerNames.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  let spySet;
  let chaosEvent = "";
  if (chaosMode) {
    const roll = Math.random();
    if (roll < 0.2) {
      spySet = new Set(indices);
      chaosEvent = "all_spies";
    } else if (roll < 0.4) {
      spySet = new Set();
      chaosEvent = "no_spies";
    } else {
      spySet = new Set(indices.slice(0, actualSpies));
    }
  } else {
    spySet = new Set(indices.slice(0, actualSpies));
  }
  const players = playerNames.map((name, i) => ({
    id: `p_${i}`,
    name,
    isSpy: spySet.has(i),
  }));
  const firstPlayerName = players[Math.floor(Math.random() * players.length)].name;
  return { card, players, currentIndex: 0, firstPlayerName, chaosEvent };
}

function generateRoomCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

function randomId() {
  return "w_" + Math.random().toString(36).slice(2, 10);
}

// ------------------------------------------------------------------
// Firebase Realtime Database REST (100% совместим с Android-приложением!)
// ------------------------------------------------------------------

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

function stopOnlinePoll() {
  if (state.onlinePollTimer) {
    clearInterval(state.onlinePollTimer);
    state.onlinePollTimer = null;
  }
  if (state.onlineTimerTick) {
    clearInterval(state.onlineTimerTick);
    state.onlineTimerTick = null;
  }
}

function startOnlineCountdownTick() {
  if (state.onlineTimerTick) clearInterval(state.onlineTimerTick);
  state.onlineTimerTick = setInterval(() => {
    const r = state.onlineRoom;
    const pill = document.getElementById("online-live-timer");
    if (!r || r.phase !== "PLAYING" || !r.timerEndsAt || !pill) return;
    const rem = Math.max(0, Math.floor((r.timerEndsAt - Date.now()) / 1000));
    pill.textContent = rem === 0 ? "ВРЕМЯ ВЫШЛО! 00:00" : `ТАЙМЕР: ${formatMMSS(rem)}`;
    pill.classList.toggle("crimson", rem <= 60);
  }, 500);
}

async function onlineCreateRoom(isPublic = false, opts = {}) {
  const user = getCurrentUser();
  if (!user) {
    if (state.route !== "profile") state.prevRouteBeforeProfile = state.route;
    state.route = "profile";
    render();
    return "";
  }
  if (opts.category && CATEGORIES[opts.category]) state.category = opts.category;
  const s = opts.settings || {};
  if (s.spyClassicPools && typeof s.spyClassicPools === "object") {
    state.classicPools = { ...state.classicPools, ...s.spyClassicPools };
    saveClassicPools();
  }
  if (s.spyHsPools && typeof s.spyHsPools === "object") {
    state.hsPools = { ...state.hsPools, ...s.spyHsPools };
    saveHsPools();
  }
  if (s.spyDotaPools && typeof s.spyDotaPools === "object") {
    state.dotaPools = { ...state.dotaPools, ...s.spyDotaPools };
    saveDotaPools();
  }
  const name = user.nick.trim();
  state.onlineError = "";
  state.onlineLoading = true;
  render();

  const pid = randomId();
  const code = generateRoomCode();
  const players = {
    [pid]: {
      id: pid,
      name,
      userId: String(user.id),
      avatarType: user.avatarType || "default",
      avatarValue: user.avatarValue || "real_01.jpg",
      selectedFrame: user.selectedFrame || "default",
      isHost: true,
    },
  };
  if (Array.isArray(opts.seedPlayers)) {
    for (const sp of opts.seedPlayers) {
      const suid = String(sp.userId || sp.id || "");
      if (!suid || suid === String(user.id)) continue;
      const spid = randomId();
      players[spid] = {
        id: spid,
        name: sp.name || "Игрок",
        userId: suid,
        avatarType: sp.avatarType || "default",
        avatarValue: sp.avatarValue || "real_01.jpg",
        selectedFrame: sp.selectedFrame || "default",
        isHost: false,
        isBot: Boolean(sp.isBot),
      };
    }
  }
  const spyCount = Math.max(1, Math.min(3, Number(s.spyCount || 1)));
  const chaosMode = Boolean(s.spyChaosMode);
  const multiExileMode = Boolean(s.spyElimUntilWin) && (spyCount >= 2 || chaosMode);
  const room = {
    code,
    hostId: pid,
    roomName: `Комната ${name}`,
    isPublic: Boolean(isPublic),
    category: state.category,
    phase: "LOBBY",
    spyCount,
    chaosMode,
    multiExileMode,
    chaosEvent: "",
    timerSeconds: Number(s.spyTimerSec || 0),
    timerEndsAt: 0,
    hsPools: state.category === "hearthstone" ? currentHsPoolIds() : [],
    dotaPools: state.category === "dota2" ? currentDotaPoolIds() : [],
    dotaPoolsConfigured: state.category === "dota2",
    classicPools: state.category === "classic_spy" ? currentClassicPoolIds() : [],
    mixPools: state.category === "mix" ? (state.mixPools || loadMixPools()) : null,
    players,
    spyIds: [],
    cardId: "",
    cardName: "",
    firstPlayerName: "",
    votes: {},
    winner: "",
    reason: "",
    updatedAt: Date.now(),
  };

  try {
    await fbReq("PUT", `/rooms/${code}.json`, room);
    if (isPublic) {
      registerPublicRoom({ mode: "spy", code, name: room.roomName, category: state.category, players: Object.keys(players).length });
    }
    state.myPlayerId = pid;
    state.onlineRoom = room;
    state.onlineCardFlipped = false;
    state.copiedCode = false;
    saveActiveRoomSession({ mode: "spy", code, myId: pid, category: state.category });
    state.route = "online_room";
    startOnlinePoll(code);
    if (opts.autoStart && Object.keys(players).length >= 3) {
      await onlineStartRound();
    }
    return code;
  } catch (e) {
    state.onlineError = `Не удалось создать комнату: ${e.message}`;
    return "";
  } finally {
    state.onlineLoading = false;
    render();
  }
}

async function onlineJoinRoom(overrideCode = null) {
  const user = getCurrentUser();
  const code = String(overrideCode || state.joinCode || "").trim().toUpperCase();
  if (!user) {
    if (code.length >= 4) state.pendingJoin = { code, mode: "spy" };
    state.route = "profile";
    render();
    return false;
  }
  const name = user.nick.trim();
  if (!name || code.length < 4) return false;
  state.joinCode = code;
  state.onlineError = "";
  state.onlineLoading = true;
  render();

  const syncSpyRoomPools = (existing) => {
    if (existing.category && CATEGORIES[existing.category]) state.category = existing.category;
    if (existing.category === "hearthstone" && Array.isArray(existing.hsPools)) {
      state.hsPools = {
        standard: existing.hsPools.includes("standard"),
        bg: existing.hsPools.includes("bg"),
        heroes: existing.hsPools.includes("heroes"),
      };
    }
    if (existing.category === "dota2" && (Array.isArray(existing.dotaPools) || existing.dotaPoolsConfigured)) {
      const dp = Array.isArray(existing.dotaPools) ? existing.dotaPools : [];
      state.dotaPools = { heroes: dp.includes("heroes"), items: dp.includes("items") };
    }
    if (existing.category === "classic_spy" && Array.isArray(existing.classicPools) && existing.classicPools.length) {
      const nextCp = {};
      Object.keys(state.classicPools || {}).forEach((k) => { nextCp[k] = existing.classicPools.includes(k); });
      state.classicPools = { ...(state.classicPools || {}), ...nextCp };
    }
    if (existing.category === "mix" && existing.mixPools && typeof existing.mixPools === "object") {
      state.mixPools = existing.mixPools;
    }
  };

  try {
    const existing = await fbReq("GET", `/rooms/${code}.json`);
    if (!existing) {
      state.onlineError = `Комната ${code} не найдена.`;
      return false;
    }
    const myUid = String(user.id || "");
    const existingPlayer = myUid
      ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === myUid)
      : null;
    if (existingPlayer && existingPlayer.id) {
      state.myPlayerId = existingPlayer.id;
      syncSpyRoomPools(existing);
      state.onlineRoom = existing;
      state.onlineCardFlipped = false;
      saveActiveRoomSession({ mode: "spy", code, myId: existingPlayer.id, category: existing.category || state.category, autoResume: true });
      state.route = "online_room";
      startOnlinePoll(code);
      showTopToast("🔄 Вы вошли в комнату!", "emerald");
      return true;
    }
    if (existing.phase !== "LOBBY") {
      state.onlineError = `В комнате ${code} раунд уже начался.`;
      return false;
    }
    const pid = randomId();
    const me = {
      id: pid,
      name,
      userId: String(user.id),
      avatarType: user.avatarType || "default",
      avatarValue: user.avatarValue || "real_01.jpg",
      selectedFrame: user.selectedFrame || "default",
      isHost: false,
    };
    await fbReq("PUT", `/rooms/${code}/players/${pid}.json`, me);
    state.myPlayerId = pid;
    syncSpyRoomPools(existing);
    state.onlineRoom = {
      ...existing,
      players: { ...(existing.players || {}), [pid]: me },
    };
    state.onlineCardFlipped = false;
    saveActiveRoomSession({ mode: "spy", code, myId: pid, category: existing.category || state.category });
    state.route = "online_room";
    startOnlinePoll(code);
    return true;
  } catch (e) {
    state.onlineError = `Ошибка входа: ${e.message}`;
    return false;
  } finally {
    if (state.onlineError && state.route !== "online_hub") {
      showTopToast(state.onlineError, "crimson");
    }
    state.onlineLoading = false;
    render();
  }
}

function startOnlinePoll(code) {
  stopOnlinePoll();
  let pollBusy = false;
  state.onlinePollTimer = setInterval(async () => {
    if (pollBusy) return;
    if (state.route !== "online_room") {
      stopOnlinePoll();
      return;
    }
    pollBusy = true;
    try {
      const latest = await fbReq("GET", `/rooms/${code}.json`);
      if (!latest) {
        stopOnlinePoll();
        clearActiveRoomSession("spy", code);
        state.onlineRoom = null;
        state.onlineError = "Организатор закрыл комнату.";
        if (hubState.room?.code) {
          resumeUnifiedPoll();
          state.route = "unified_server";
        } else {
          state.route = "online_hub";
        }
        showTopToast(state.onlineError, "crimson");
        render();
        return;
      }
      if (
        state.myPlayerId &&
        state.myPlayerId !== latest.hostId &&
        !(latest.players && latest.players[state.myPlayerId])
      ) {
        stopOnlinePoll();
        clearActiveRoomSession("spy", code);
        state.onlineRoom = null;
        state.onlineError = "Вы были исключены из комнаты организатором.";
        if (hubState.room?.code) {
          resumeUnifiedPoll();
          state.route = "unified_server";
        } else {
          state.route = "online_hub";
        }
        showTopToast(state.onlineError, "crimson");
        render();
        return;
      }
      if (state.onlineInFlightWrites > 0) return;
      if (state.onlineRoom && Number(latest.updatedAt || 0) < Number(state.onlineRoom.updatedAt || 0)) return;
      const prevPhase = state.onlineRoom?.phase;
      const prevCardId = state.onlineRoom?.cardId;
      const prevUpdated = state.onlineRoom?.updatedAt;
      const prevPlayerIds = Object.keys(state.onlineRoom?.players || {}).sort().join(",");
      const prevVotes = Object.keys(state.onlineRoom?.votes || {}).length;
      const activeIds = Object.keys(latest.players || {});
      const newPlayerIds = [...activeIds].sort().join(",");
      const newVotes = Object.keys(latest.votes || {}).length;

      if (latest.category && CATEGORIES[latest.category]) {
        state.category = latest.category;
      }
      state.onlineRoom = latest;
      if (prevPhase !== latest.phase) {
        state.onlineCardFlipped = false;
        // Закрываем открытые модалки колоды/угадывания при смене фазы раунда
        const ovRoot = document.getElementById("overlay-root");
        if (ovRoot) ovRoot.innerHTML = "";
        document.querySelectorAll(".modal-backdrop").forEach((m) => m.remove());
        cleanupDeckScrollHelpers();
        const isFreshRoundStart = latest.phase === "PLAYING" && (prevPhase === "LOBBY" || prevPhase === "FINISHED" || prevCardId !== latest.cardId);
        if (isFreshRoundStart) {
          vibrateRoundStart();
          playGameStart();
        }
        if (latest.phase === "FINISHED") {
          vibrateRoundEnd();
          playSpyFinishSfx(latest);
        }
      }

      const exiledSet = new Set(latest.exiledIds || []);
      const activeVoterIds = Object.keys(latest.players || {}).filter((id) => !exiledSet.has(id));
      const activeValidVotes = Object.keys(latest.votes || {}).filter((id) => activeVoterIds.includes(id)).length;
      if (
        latest.hostId === state.myPlayerId &&
        latest.phase === "VOTING" &&
        activeVoterIds.length > 0 &&
        activeValidVotes >= activeVoterIds.length
      ) {
        await onlineFinalizeVoting();
        return;
      }

      if (
        prevPhase !== latest.phase ||
        prevUpdated !== latest.updatedAt ||
        prevPlayerIds !== newPlayerIds ||
        prevVotes !== newVotes
      ) {
        render();
      }
    } catch {} finally {
      pollBusy = false;
    }
  }, 1200);
}

function getOnlinePlayers(room) {
  return Object.values(room?.players || {}).sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return a.name.localeCompare(b.name, "ru");
  });
}

async function onlineSetSpies(count) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId) return;
  r.spyCount = count;
  const allowMulti = count >= 2 || Boolean(r.chaosMode);
  if (!allowMulti && r.multiExileMode) r.multiExileMode = false;
  r.updatedAt = Date.now();
  state.onlineInFlightWrites = (state.onlineInFlightWrites || 0) + 1;
  render();
  try {
    await fbReq("PATCH", `/rooms/${r.code}.json`, { spyCount: count, multiExileMode: Boolean(r.multiExileMode), updatedAt: r.updatedAt });
  } finally {
    state.onlineInFlightWrites = Math.max(0, (state.onlineInFlightWrites || 1) - 1);
  }
}

async function onlineSetTimer(seconds) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || r.phase !== "LOBBY") return;
  const clamped = Math.max(0, Math.min(7200, Math.floor(seconds || 0)));
  r.timerSeconds = clamped;
  r.updatedAt = Date.now();
  state.onlineInFlightWrites = (state.onlineInFlightWrites || 0) + 1;
  try {
    await fbReq("PATCH", `/rooms/${r.code}.json`, { timerSeconds: clamped, updatedAt: r.updatedAt });
  } finally {
    state.onlineInFlightWrites = Math.max(0, (state.onlineInFlightWrites || 1) - 1);
  }
}

async function onlineSetHsPools(poolIds) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || r.phase !== "LOBBY") return;
  r.hsPools = poolIds;
  r.updatedAt = Date.now();
  state.onlineInFlightWrites = (state.onlineInFlightWrites || 0) + 1;
  try {
    await fbReq("PATCH", `/rooms/${r.code}.json`, { hsPools: poolIds, updatedAt: r.updatedAt });
  } finally {
    state.onlineInFlightWrites = Math.max(0, (state.onlineInFlightWrites || 1) - 1);
  }
}

async function onlineSetDotaPools(poolIds) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || r.phase !== "LOBBY") return;
  r.dotaPools = poolIds;
  r.dotaPoolsConfigured = true;
  r.updatedAt = Date.now();
  state.onlineInFlightWrites = (state.onlineInFlightWrites || 0) + 1;
  try {
    await fbReq("PATCH", `/rooms/${r.code}.json`, { dotaPools: poolIds, dotaPoolsConfigured: true, updatedAt: r.updatedAt });
  } finally {
    state.onlineInFlightWrites = Math.max(0, (state.onlineInFlightWrites || 1) - 1);
  }
}

async function onlineSetClassicPools(poolIds) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || r.phase !== "LOBBY") return;
  r.classicPools = poolIds;
  r.updatedAt = Date.now();
  state.onlineInFlightWrites = (state.onlineInFlightWrites || 0) + 1;
  try {
    await fbReq("PATCH", `/rooms/${r.code}.json`, { classicPools: poolIds, updatedAt: r.updatedAt });
  } finally {
    state.onlineInFlightWrites = Math.max(0, (state.onlineInFlightWrites || 1) - 1);
  }
}

async function onlineKickPlayer(targetId) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || targetId === r.hostId) return;
  if (r.players) delete r.players[targetId];
  const remCount = Object.keys(r.players || {}).length;
  const maxS = maxSpiesFor(remCount);
  if ((r.spyCount || 1) > maxS) r.spyCount = maxS;
  r.updatedAt = Date.now();
  render();
  state.onlineInFlightWrites = (state.onlineInFlightWrites || 0) + 1;
  try {
    await fbReq("DELETE", `/rooms/${r.code}/players/${targetId}.json`);
    await fbReq("PATCH", `/rooms/${r.code}.json`, { spyCount: r.spyCount, updatedAt: r.updatedAt });
  } catch {} finally {
    state.onlineInFlightWrites = Math.max(0, (state.onlineInFlightWrites || 1) - 1);
  }
}

function onlineSetChaosMode(val) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || r.phase !== "LOBBY") return;
  const nextVal = Boolean(val);
  const ts = Math.max(Date.now(), Number(r.updatedAt || 0) + 1);
  r.chaosMode = nextVal;
  const allowMulti = Number(r.spyCount || 1) >= 2 || nextVal;
  if (!allowMulti && r.multiExileMode) r.multiExileMode = false;
  r.updatedAt = ts;
  if (state.chaosPatchTimer) clearTimeout(state.chaosPatchTimer);
  const code = r.code;
  const nextMulti = Boolean(r.multiExileMode);
  state.chaosPatchTimer = setTimeout(async () => {
    state.onlineInFlightWrites += 1;
    try {
      await fbReq("PATCH", `/rooms/${code}.json`, { chaosMode: nextVal, multiExileMode: nextMulti, updatedAt: ts });
    } catch {} finally {
      state.onlineInFlightWrites = Math.max(0, state.onlineInFlightWrites - 1);
    }
  }, 110);
}

function onlineSetMultiExileMode(val) {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || r.phase !== "LOBBY") return;
  const allowMulti = Number(r.spyCount || 1) >= 2 || Boolean(r.chaosMode);
  const nextVal = allowMulti ? Boolean(val) : false;
  const ts = Math.max(Date.now(), Number(r.updatedAt || 0) + 1);
  r.multiExileMode = nextVal;
  r.updatedAt = ts;
  if (state.multiExilePatchTimer) clearTimeout(state.multiExilePatchTimer);
  const code = r.code;
  state.multiExilePatchTimer = setTimeout(async () => {
    state.onlineInFlightWrites += 1;
    try {
      await fbReq("PATCH", `/rooms/${code}.json`, { multiExileMode: nextVal, updatedAt: ts });
    } catch {} finally {
      state.onlineInFlightWrites = Math.max(0, state.onlineInFlightWrites - 1);
    }
  }, 110);
}

async function onlineStartRound() {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId) return;
  const players = getOnlinePlayers(r);
  if (players.length < 3) return;

  // Синхронизируем активные пулы из комнаты, чтобы хост после перезахода раздавал ровно из выбранных наборов
  if (r.category === "hearthstone" && Array.isArray(r.hsPools) && r.hsPools.length > 0) {
    state.hsPools = {
      standard: r.hsPools.includes("standard"),
      bg: r.hsPools.includes("bg"),
      heroes: r.hsPools.includes("heroes"),
    };
  }
  if (r.category === "dota2" && Array.isArray(r.dotaPools) && r.dotaPools.length > 0) {
    state.dotaPools = {
      heroes: r.dotaPools.includes("heroes"),
      items: r.dotaPools.includes("items"),
    };
  }
  if (r.category === "classic_spy" && Array.isArray(r.classicPools) && r.classicPools.length > 0) {
    const nextCp = {};
    CLASSIC_SPY_POOLS.forEach(([k]) => { nextCp[k] = r.classicPools.includes(k); });
    state.classicPools = nextCp;
  }
  if (r.category === "mix" && r.mixPools && typeof r.mixPools === "object") {
    state.mixPools = { ...loadMixPools(), ...r.mixPools };
  }

  const actualSpies = Math.min(Math.max(1, r.spyCount || 1), maxSpiesFor(players.length));
  const round = createRoundData(players.map((p) => p.name), actualSpies, Boolean(r.chaosMode));
  const spyIds = players.filter((_, i) => round.players[i].isSpy).map((p) => p.id);

  const now = Math.max(Date.now(), Number(r.updatedAt || 0) + 1);
  const endsAt = (r.timerSeconds || 0) > 0 ? Date.now() + r.timerSeconds * 1000 : 0;
  const updated = {
    ...r,
    phase: "PLAYING",
    spyCount: actualSpies,
    chaosEvent: round.chaosEvent || "",
    timerEndsAt: endsAt,
    spyIds,
    cardId: round.card.id,
    cardName: round.card.name,
    firstPlayerName: round.firstPlayerName,
    votes: {},
    exiledIds: [],
    lastVoteBanner: "",
    winner: "",
    reason: "",
    updatedAt: now,
  };
  state.onlineInFlightWrites += 1;
  try {
    await fbReq("PUT", `/rooms/${r.code}.json`, updated);
    state.onlineRoom = updated;
    state.onlineCardFlipped = false;
    vibrateRoundStart();
    playGameStart();
    render();
    if (r.isPublic) unregisterPublicRoom("spy", r.code);
  } catch (e) {
    showTopToast(`Ошибка старта раунда: ${e.message}`, "crimson");
  } finally {
    state.onlineInFlightWrites = Math.max(0, state.onlineInFlightWrites - 1);
  }
}

async function onlineStartVoting() {
  const r = state.onlineRoom;
  if (!r || r.phase !== "PLAYING") return;
  if ((r.exiledIds || []).includes(state.myPlayerId)) return;
  const updated = { ...r, phase: "VOTING", votes: {}, lastVoteBanner: "", updatedAt: Math.max(Date.now(), Number(r.updatedAt || 0) + 1) };
  state.onlineInFlightWrites += 1;
  try {
    state.onlineRoom = updated;
    render();
    await fbReq("PUT", `/rooms/${r.code}.json`, updated);
  } catch {} finally {
    state.onlineInFlightWrites = Math.max(0, state.onlineInFlightWrites - 1);
  }
}

async function onlineCastVote(targetId) {
  const r = state.onlineRoom;
  if (!r || r.phase !== "VOTING" || targetId === state.myPlayerId) return;
  if ((r.exiledIds || []).includes(state.myPlayerId)) return;
  if (targetId !== "__NO_SPY__" && (r.exiledIds || []).includes(targetId)) return;
  r.votes = { ...(r.votes || {}), [state.myPlayerId]: targetId };
  render();
  state.onlineInFlightWrites += 1;
  try {
    await fbReq("PUT", `/rooms/${r.code}/votes/${state.myPlayerId}.json`, targetId);
  } catch {} finally {
    state.onlineInFlightWrites = Math.max(0, state.onlineInFlightWrites - 1);
  }
}

async function onlineFinalizeVoting() {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId || r.phase !== "VOTING") return;
  const players = getOnlinePlayers(r);
  const playerIdSet = new Set(players.map((p) => p.id));
  const exiledIds = Array.isArray(r.exiledIds) ? [...r.exiledIds] : [];
  const exiledSet = new Set(exiledIds);
  const votes = r.votes || {};
  const counts = {};
  Object.entries(votes).forEach(([voterId, t]) => {
    if (!playerIdSet.has(voterId) || exiledSet.has(voterId)) return;
    if (t !== "__NO_SPY__" && (!playerIdSet.has(t) || exiledSet.has(t))) return;
    counts[t] = (counts[t] || 0) + 1;
  });
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const ts = Math.max(Date.now(), Number(r.updatedAt || 0) + 1);
  const isNoSpiesChaos = r.chaosEvent === "no_spies" || (r.spyIds || []).length === 0;
  const isAllSpiesChaos = r.chaosEvent === "all_spies" || (players.length > 0 && players.every((p) => (r.spyIds || []).includes(p.id)));

  const commitRoom = async (nextRoom, isFinish = false) => {
    state.onlineInFlightWrites += 1;
    try {
      await fbReq("PUT", `/rooms/${r.code}.json`, nextRoom);
      state.onlineRoom = nextRoom;
      if (isFinish) {
        vibrateRoundEnd();
        playSpyFinishSfx(nextRoom);
      }
      render();
    } catch (e) {
      showTopToast(`Ошибка сети при подсчёте голосов: ${e.message}`, "crimson");
    } finally {
      state.onlineInFlightWrites = Math.max(0, state.onlineInFlightWrites - 1);
    }
  };

  if (r.multiExileMode) {
    if (entries.length === 0) {
      await commitRoom({ ...r, phase: "PLAYING", votes: {}, lastVoteBanner: "🤝 Никто не проголосовал - игра продолжается!", updatedAt: ts }, false);
      return;
    }
    const topVotes = entries[0][1];
    const tied = entries.filter((e) => e[1] === topVotes);
    if (tied.length > 1) {
      await commitRoom({ ...r, phase: "PLAYING", votes: {}, lastVoteBanner: "🤝 Ничья на голосовании - никто не изгнан, игра продолжается!", updatedAt: ts }, false);
      return;
    }
    const targetId = tied[0][0];
    if (targetId === "__NO_SPY__") {
      await commitRoom({
        ...r,
        phase: "FINISHED",
        winner: isNoSpiesChaos ? "civilians" : "spies",
        reason: isNoSpiesChaos
          ? "Игроки верно раскусили Хаос - в этом раунде шпионов не было!"
          : "Игроки решили, что шпионов нет, но шпион был среди них!",
        updatedAt: ts,
      }, true);
      return;
    }
    const accused = players.find((p) => p.id === targetId);
    if (!accused) {
      await commitRoom({ ...r, phase: "PLAYING", votes: {}, lastVoteBanner: "🤝 Выбранный игрок уже покинул комнату - игра продолжается!", updatedAt: ts }, false);
      return;
    }
    const nextExiled = !exiledSet.has(accused.id) ? [...exiledIds, accused.id] : exiledIds;
    const nextExiledSet = new Set(nextExiled);
    const remActive = players.filter((p) => !nextExiledSet.has(p.id));
    const remSpies = remActive.filter((p) => (r.spyIds || []).includes(p.id));
    const remCivs = remActive.filter((p) => !(r.spyIds || []).includes(p.id));

    if (isAllSpiesChaos) {
      await commitRoom({
        ...r,
        phase: "FINISHED",
        exiledIds: nextExiled,
        votes: {},
        winner: "chaos",
        reason: `🎲 ХАОС! Вы изгнали ${accused.name}, но на самом деле ВСЕ игроки были шпионами!`,
        updatedAt: ts,
      }, true);
      return;
    }
    if (isNoSpiesChaos) {
      await commitRoom({
        ...r,
        phase: "FINISHED",
        exiledIds: nextExiled,
        votes: {},
        winner: "chaos",
        reason: `🎲 ХАОС! В этом раунде шпионов не было вообще - вы зря изгнали мирного (${accused.name})!`,
        updatedAt: ts,
      }, true);
      return;
    }
    if (remSpies.length === 0) {
      await commitRoom({
        ...r,
        phase: "FINISHED",
        exiledIds: nextExiled,
        votes: {},
        winner: "civilians",
        reason: "Все шпионы изгнаны! Мирные победили!",
        updatedAt: ts,
      }, true);
      return;
    }
    if (remSpies.length >= remCivs.length) {
      await commitRoom({
        ...r,
        phase: "FINISHED",
        exiledIds: nextExiled,
        votes: {},
        winner: "spies",
        reason: "Шпионы захватили большинство среди оставшихся игроков!",
        updatedAt: ts,
      }, true);
      return;
    }
    await commitRoom({
      ...r,
      phase: "PLAYING",
      exiledIds: nextExiled,
      votes: {},
      lastVoteBanner: `🚪 Игрок ${accused.name} изгнан (роль скрыта). Игра продолжается!`,
      updatedAt: ts,
    }, false);
    return;
  }

  let winner = isNoSpiesChaos || isAllSpiesChaos ? "chaos" : "spies";
  let reason = isNoSpiesChaos
    ? "🎲 ХАОС! Никто не проголосовал - а шпионов в этом раунде вообще не было!"
    : isAllSpiesChaos
      ? "🎲 ХАОС! В этом раунде ВСЕ игроки были шпионами!"
      : "Никто не проголосовал - шпионы остались нераскрытыми!";
  if (entries.length > 0) {
    const topVotes = entries[0][1];
    const tied = entries.filter((e) => e[1] === topVotes);
    if (tied.length > 1) {
      reason = isNoSpiesChaos
        ? "🎲 ХАОС! Голоса разделились поровну - а шпионов в этом раунде вообще не было!"
        : isAllSpiesChaos
          ? "🎲 ХАОС! Голоса разделились поровну, но ВСЕ игроки были шпионами!"
          : "Голоса разделились поровну - шпионы ушли от разоблачения!";
    } else if (tied[0][0] === "__NO_SPY__") {
      if (isNoSpiesChaos) {
        winner = "civilians";
        reason = "Игроки верно раскусили Хаос - в этом раунде шпионов не было!";
      } else {
        winner = "spies";
        reason = "Игроки решили, что шпионов нет, но шпион был среди них!";
      }
    } else {
      const accused = players.find((p) => p.id === tied[0][0]);
      if (accused && isAllSpiesChaos) {
        winner = "chaos";
        reason = `🎲 ХАОС! Игроки обвинили ${accused.name}, но на самом деле ВСЕ были шпионами!`;
      } else if (accused && isNoSpiesChaos) {
        winner = "chaos";
        reason = `🎲 ХАОС! Игроки обвинили мирного (${accused.name}), хотя шпионов в раунде не было вообще!`;
      } else if (accused && (r.spyIds || []).includes(accused.id)) {
        winner = "civilians";
        reason = `Игроки разоблачили шпиона (${accused.name})!`;
      } else if (accused) {
        winner = "spies";
        reason = `Игроки ошиблись и обвинили мирного (${accused.name})!`;
      }
    }
  }
  await commitRoom({ ...r, phase: "FINISHED", winner, reason, updatedAt: ts }, true);
}

async function onlineGuessCard(cardId) {
  const r = state.onlineRoom;
  if (!r || (r.phase !== "PLAYING" && r.phase !== "VOTING") || !(r.spyIds || []).includes(state.myPlayerId)) return;
  if ((r.exiledIds || []).includes(state.myPlayerId)) return;
  const spyName = r.players?.[state.myPlayerId]?.name || "Шпион";
  const guessed = findCardById(cardId);
  if (!guessed) return;
  const correct = guessed.id === r.cardId;
  const isAllSpies = r.chaosEvent === "all_spies";
  const updated = {
    ...r,
    phase: "FINISHED",
    winner: isAllSpies ? (correct ? "spies" : "chaos") : (correct ? "spies" : "civilians"),
    reason: isAllSpies
      ? (correct ? `🎲 ХАОС! Все были шпионами, но ${spyName} угадал секретную карту: ${guessed.name}!` : `🎲 ХАОС! ${spyName} назвал «${guessed.name}» и ошибся - но на самом деле ВСЕ были шпионами!`)
      : (correct
          ? `Шпион (${spyName}) угадал карту: ${guessed.name}!`
          : `Шпион (${spyName}) назвал «${guessed.name}» и ошибся! Была карта: ${r.cardName}.`),
    updatedAt: Math.max(Date.now(), Number(r.updatedAt || 0) + 1),
  };
  state.onlineInFlightWrites += 1;
  try {
    await fbReq("PUT", `/rooms/${r.code}.json`, updated);
    state.onlineRoom = updated;
    vibrateRoundEnd();
    playSpyFinishSfx(updated);
    render();
  } catch (e) {
    showTopToast(`Ошибка сети при отправке догадки: ${e.message}`, "crimson");
  } finally {
    state.onlineInFlightWrites = Math.max(0, state.onlineInFlightWrites - 1);
  }
}

async function onlineRevealAll() {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId) return;
  const updated = {
    ...r,
    phase: "FINISHED",
    winner: "none",
    reason: "Организатор раскрыл карты раунда.",
    updatedAt: Math.max(Date.now(), Number(r.updatedAt || 0) + 1),
  };
  state.onlineRoom = updated;
  vibrateRoundEnd();
  playSpyFinishSfx(updated);
  render();
  await fbReq("PUT", `/rooms/${r.code}.json`, updated);
}

async function onlineBackToLobby() {
  const r = state.onlineRoom;
  if (!r || r.hostId !== state.myPlayerId) return;
  const updated = {
    ...r,
    phase: "LOBBY",
    timerEndsAt: 0,
    spyIds: [],
    chaosEvent: "",
    firstPlayerName: "",
    cardId: "",
    cardName: "",
    votes: {},
    exiledIds: [],
    lastVoteBanner: "",
    winner: "",
    reason: "",
    updatedAt: Math.max(Date.now(), Number(r.updatedAt || 0) + 1),
  };
  state.onlineRoom = updated;
  render();
  await fbReq("PUT", `/rooms/${r.code}.json`, updated);
  if (updated.isPublic) {
    registerPublicRoom({
      mode: "spy",
      code: updated.code,
      name: updated.roomName || `Комната ${updated.code}`,
      hostName: updated.players?.[updated.hostId]?.name || state.onlineName || "Игрок",
      players: Object.keys(updated.players || {}).length,
      category: updated.category || state.category,
    });
  }
}

async function onlineResumeRoom(rawCode, savedMyId, savedCat = "") {
  const code = String(rawCode || "").trim().toUpperCase();
  let pid = String(savedMyId || "");
  if (code.length < 4 || !pid) return false;
  try {
    const existing = await fbReq("GET", `/rooms/${code}.json`);
    if (!existing) return false;
    if (!existing.players?.[pid] && existing.hostId !== pid) {
      const uid = String(getCurrentUser()?.id || "");
      const byUid = uid ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === uid) : null;
      if (byUid && byUid.id) pid = byUid.id;
      else return false;
    }
    const cat = existing.category || savedCat;
    if (cat && CATEGORIES[cat]) state.category = cat;
    if (cat === "hearthstone" && Array.isArray(existing.hsPools)) {
      state.hsPools = {
        standard: existing.hsPools.includes("standard"),
        bg: existing.hsPools.includes("bg"),
        heroes: existing.hsPools.includes("heroes"),
      };
    }
    if (cat === "dota2" && (Array.isArray(existing.dotaPools) || existing.dotaPoolsConfigured)) {
      const dp = Array.isArray(existing.dotaPools) ? existing.dotaPools : [];
      state.dotaPools = { heroes: dp.includes("heroes"), items: dp.includes("items") };
    }
    if (existing.phase === "FINISHED") {
      state.lastFinishedStamp = `${existing.code}:${existing.cardId}:${existing.updatedAt}`;
    }
    state.myPlayerId = pid;
    state.onlineRoom = existing;
    state.onlineCardFlipped = false;
    state.copiedCode = false;
    saveActiveRoomSession({ mode: "spy", code, myId: pid, category: state.category, autoResume: true });
    if (existing.isPublic && existing.hostId === pid && existing.phase === "LOBBY") {
      registerPublicRoom({
        mode: "spy",
        code,
        name: existing.roomName || `Комната ${code}`,
        category: state.category,
        players: Object.keys(existing.players || {}).length,
      });
    }
    state.route = "online_room";
    startOnlinePoll(code);
    render();
    return true;
  } catch {
    return false;
  }
}

async function onlineLeaveRoom(targetRoute = "online_hub") {
  stopOnlinePoll();
  if (state.chaosPatchTimer) {
    clearTimeout(state.chaosPatchTimer);
    state.chaosPatchTimer = null;
  }
  if (state.multiExilePatchTimer) {
    clearTimeout(state.multiExilePatchTimer);
    state.multiExilePatchTimer = null;
  }
  const r = state.onlineRoom;
  const pid = state.myPlayerId;
  const isActiveGame = Boolean(r && r.phase && r.phase !== "LOBBY" && r.phase !== "FINISHED");
  state.onlineRoom = null;
  const resolvedTarget = (targetRoute === "online_hub" && hubState.room?.code) ? "unified_server" : targetRoute;
  if (resolvedTarget === "unified_server") resumeUnifiedPoll();
  if (isActiveGame && r && pid) {
    markActiveRoomManualLeave("spy", r.code);
    state.route = resolvedTarget;
    render();
    return;
  }
  clearActiveRoomSession("spy", r?.code || "");
  state.route = resolvedTarget;
  render();
  if (r) {
    try {
      if (r.phase === "FINISHED") {
        // На экране итогов не удаляем комнату, чтобы гости спокойно досмотрели результаты
        if (r.isPublic && r.hostId === pid) unregisterPublicRoom("spy", r.code);
      } else if (r.hostId === pid) {
        await fbReq("DELETE", `/rooms/${r.code}.json`);
        if (r.isPublic) unregisterPublicRoom("spy", r.code);
      } else {
        await fbReq("DELETE", `/rooms/${r.code}/players/${pid}.json`);
      }
    } catch {}
  }
}

// ------------------------------------------------------------------
// Overlays (Deck overlay during game + Large Card Preview + Spy Guess)
// ------------------------------------------------------------------

function showExitConfirmModal(onConfirm) {
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="glass-card gold" style="width:min(88vw,360px);margin:0;text-align:center;padding:22px;">
      <div style="font-size:20px;font-weight:800;color:var(--gold);">Выход в главное меню</div>
      <div style="font-size:15px;color:var(--text);margin:12px 0 20px;line-height:1.4;">
        Вы уверены, что хотите выйти в главное меню?
      </div>
      <div class="grid-2">
        <button class="btn-outline" id="confirm-exit-no">Нет</button>
        <button class="btn-gold" id="confirm-exit-yes" style="height:50px;">Да</button>
      </div>
    </div>
  `;
  modal.onclick = (e) => {
    if (e.target === modal) modal.remove();
  };
  overlayRoot.appendChild(modal);
  modal.querySelector("#confirm-exit-no").onclick = () => modal.remove();
  modal.querySelector("#confirm-exit-yes").onclick = () => {
    modal.remove();
    onConfirm();
  };
}

function placesWord(n) {
  const m100 = n % 100;
  const m10 = n % 10;
  if (m100 >= 11 && m100 <= 14) return "мест";
  if (m10 === 1) return "место";
  if (m10 >= 2 && m10 <= 4) return "места";
  return "мест";
}

function classicGroupEmoji(label) {
  const s = String(label || "").toLowerCase();
  if (s.includes("классик") || s.includes("мегапол") || s.includes("classic")) return "🏙️";
  if (s.includes("стран") || s.includes("город") || s.includes("countr")) return "🌍";
  if (s.includes("дом") || s.includes("повседнев") || s.includes("home")) return "🏠";
  if (s.includes("отдых") || s.includes("культ") || s.includes("cultur")) return "🎭";
  if (s.includes("трансп") || s.includes("экстрим") || s.includes("transp")) return "🚀";
  if (s.includes("природ") || s.includes("географ") || s.includes("natur")) return "🏔️";
  if (s.includes("истор") || s.includes("эпох") || s.includes("фэнтез") || s.includes("histor") || s.includes("fantas")) return "🏰";
  if (s.includes("спорт") || s.includes("развлеч") || s.includes("sport")) return "🏟️";
  if (s.includes("наук") || s.includes("техно")) return "🔬";
  if (s.includes("еда") || s.includes("гастро")) return "🍽️";
  if (s.includes("нестандарт") || s.includes("темат") || s.includes("секрет") || s.includes("secret") || s.includes("themat")) return "🕵️";
  return "📍";
}

function renderClassicCatBarHtml(barId, activeGroup = state.classicGroup) {
  const all = state.cardsByCat.classic_spy || [];
  const groups = [];
  const seen = new Map();
  all.forEach((loc) => {
    if (!seen.has(loc.typeLabel)) {
      const entry = { label: loc.typeLabel, labelEn: loc.typeLabelEn || loc.typeLabel, count: 0, rarity: loc.rarity };
      seen.set(loc.typeLabel, entry);
      groups.push(entry);
    }
    seen.get(loc.typeLabel).count += 1;
  });
  return `
    <div class="loc-cat-bar" id="${barId}">
      <button class="loc-cat-btn ${activeGroup === null ? "active" : ""}" data-locg="" style="--rc:#e8c872;">
        <span>🗺️ ${tr("Все", "All")}</span>
        <span class="loc-cat-count">(${all.length})</span>
      </button>
      ${groups
        .map((g) => {
          const hex = rarityHexCss(g.rarity, "classic_spy");
          const isAct = activeGroup === g.label;
          return `
            <button class="loc-cat-btn ${isAct ? "active" : ""}" data-locg="${esc(g.label)}" style="--rc:${hex};">
              <span>${classicGroupEmoji(g.label)} ${esc(isEn() ? g.labelEn : g.label)}</span>
              <span class="loc-cat-count">(${g.count})</span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderHsPoolSelectorHtml(customPools = null, readOnly = false) {
  const poolsObj = customPools || state.hsPools;
  const anyOn = Boolean(poolsObj.standard || poolsObj.bg || poolsObj.heroes);
  const rows = [
    ["standard", tr("Карты 1 vs 1", "1 vs 1 Cards"), `${state.cardsByCat.hearthstone.length} ${tr("карт", "cards")}`],
    ["bg", tr("Поля сражений", "Battlegrounds"), `${state.cardsByCat.hs_bg.length} ${tr("карт", "cards")}`],
    ["heroes", tr("Список героев", "Heroes List"), `${state.cardsByCat.hs_heroes.length} ${tr("героев", "heroes")}`],
  ];
  return `
    <div class="glass-card ${anyOn ? "gold" : ""} ${readOnly ? "readonly-host-box" : ""}" style="${!anyOn && !readOnly ? "border-color:rgba(229,57,53,0.55);" : ""}">
      <div class="row-between" style="margin-bottom:2px;">
        <div style="font-weight:700;">Списки карт для игры</div>
        ${readOnly ? `<span class="pill" style="font-size:10px;padding:3px 8px;color:var(--text-sec);border-color:rgba(255,255,255,0.2);">🔒 Только хост</span>` : ""}
      </div>
      <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:8px;">
        ${readOnly ? "Списки Hearthstone, выбранные организатором" : "Выберите один или несколько списков Hearthstone (выбор запоминается)"}
      </div>
      <div class="${readOnly ? "readonly-host-controls" : ""}">
        ${rows
          .map(([key, label, sub]) => {
            const isOn = Boolean(poolsObj[key]);
            return `
              <div class="hs-pool-row">
                <div>
                  <div style="font-weight:700;font-size:15px;">${label}</div>
                  <div style="font-size:12px;color:var(--text-muted);">${sub}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="hs-pool-state ${isOn ? "on" : ""}">${isOn ? "ON" : "OFF"}</span>
                  <button class="toggle-switch ${isOn ? "on" : ""}" data-hspool="${key}" ${readOnly ? "disabled" : ""} aria-label="${label}">
                    <span class="toggle-knob"></span>
                  </button>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function bindHsPoolSelector(onChange) {
  appEl.querySelectorAll("[data-hspool]").forEach((btn) => {
    btn.onclick = () => {
      const k = btn.dataset.hspool;
      state.hsPools[k] = !state.hsPools[k];
      saveHsPools();
      onChange();
    };
  });
}

function renderHsSubTabsHtml(barId) {
  const tabs = [
    ["standard", "Карты 1 vs 1"],
    ["bg", "Поля сражений"],
    ["heroes", "Список героев"],
  ];
  return `
    <div class="segmented" style="margin-bottom:10px;" id="${barId}">
      ${tabs
        .map(
          ([id, lbl]) =>
            `<button class="seg-btn ${state.hsPoolTab === id ? "active" : ""}" data-hstab="${id}" style="font-size:12px;padding:0 4px;">${lbl}</button>`
        )
        .join("")}
    </div>
  `;
}

function renderBgFilterBarHtml(barId) {
  const f = state.bgFilter;
  const allActive = isBgFilterEmpty(f);
  const pwrActive = isBgPowerActive(f);
  const tavActive = f.tavernOnly || f.tavernCoins.size > 0;
  return `
    <div class="filter-wrap" id="${barId}">
      <button class="filter-pill-btn ${allActive ? "active" : ""}" data-bgf="all">Все</button>
      <button class="filter-pill-btn ${f.types.size > 0 ? "active" : ""}" data-bgf="types">${f.types.size > 0 ? `Тип (${f.types.size})` : "Тип"}</button>
      <button class="filter-pill-btn ${f.races.size > 0 ? "active" : ""}" data-bgf="races">${f.races.size > 0 ? `Существо (${f.races.size})` : "Тип существа"}</button>
      <button class="filter-pill-btn ${f.tiers.size > 0 ? "active" : ""}" data-bgf="tiers">${f.tiers.size > 0 ? `Таверна ур. (${f.tiers.size})` : "Ур. таверны"}</button>
      <button class="filter-pill-btn ${pwrActive ? "active" : ""}" data-bgf="power">${pwrActive ? "Сила ✓" : "Сила"}</button>
      <button class="filter-pill-btn ${tavActive ? "active" : ""}" data-bgf="tavern">${f.tavernCoins.size > 0 ? `Таверна (${f.tavernCoins.size})` : tavActive ? "Таверна ✓" : "Таверна"}</button>
    </div>
  `;
}

function openBgFilterModal(groupKey, onApplied) {
  const cards = state.cardsByCat.hs_bg || [];
  const f = state.bgFilter;
  const titles = { types: "Тип", races: "Тип существа", tiers: "Уровень таверны" };
  let options = [];
  if (groupKey === "types") {
    options = [...new Set(cards.filter((c) => !c.bgIsTavern).map((c) => c.typeLabel).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "ru")
    );
  } else if (groupKey === "races") {
    options = [...new Set(cards.flatMap((c) => c.bgRaces || []).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "ru")
    );
  } else if (groupKey === "tiers") {
    options = [...new Set(cards.map((c) => c.bgTier).filter((t) => typeof t === "number" && t > 0))].sort((a, b) => a - b);
  }

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    const sel = f[groupKey];
    modal.innerHTML = `
      <div class="glass-card gold" style="width:min(90vw,380px);max-height:80dvh;display:flex;flex-direction:column;margin:0;padding:18px;">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-size:18px;font-weight:800;color:var(--gold);">Фильтр: ${titles[groupKey]}</div>
          ${sel.size > 0 ? `<button id="bgf-clear" style="background:none;border:none;color:var(--crimson);font-weight:700;cursor:pointer;">Сбросить</button>` : ""}
        </div>
        <div style="overflow-y:auto;display:flex;flex-direction:column;gap:6px;flex:1;margin-bottom:12px;">
          ${options
            .map((opt) => {
              const checked = sel.has(opt);
              const label = groupKey === "tiers" ? `Уровень ${opt}` : opt;
              return `
                <div class="hs-check-row ${checked ? "checked" : ""}" data-bgopt="${esc(opt)}">
                  <span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span>
                  <span>${esc(label)}</span>
                </div>
              `;
            })
            .join("")}
        </div>
        <button class="btn-gold" id="bgf-done" style="height:48px;">Готово</button>
      </div>
    `;
    const clr = modal.querySelector("#bgf-clear");
    if (clr) {
      clr.onclick = () => {
        sel.clear();
        draw();
        onApplied();
      };
    }
    modal.querySelectorAll("[data-bgopt]").forEach((row) => {
      row.onclick = () => {
        const val = groupKey === "tiers" ? Number(row.dataset.bgopt) : row.dataset.bgopt;
        f.tavernOnly = false;
        f.tavernCoins.clear();
        if (sel.has(val)) sel.delete(val);
        else sel.add(val);
        draw();
        onApplied();
      };
    });
    modal.querySelector("#bgf-done").onclick = () => modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function openBgPowerModal(onApplied) {
  const f = state.bgFilter;
  const r = getBgStatRanges();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="glass-card gold" style="width:min(90vw,380px);margin:0;padding:18px;">
      <div class="row-between" style="margin-bottom:12px;">
        <div style="font-size:18px;font-weight:800;color:var(--gold);">Фильтр: Сила</div>
        <button id="pwr-clear" style="background:none;border:none;color:var(--crimson);font-weight:700;cursor:pointer;">Сбросить</button>
      </div>
      <div class="power-group">
        <div class="power-group-title">⚔️ Урон</div>
        <div class="power-row">
          <label for="bg-atk-min">Больше</label>
          <input id="bg-atk-min" inputmode="numeric" placeholder="от ${r.minAtk} до ${r.maxAtk}" value="${esc(f.atkMin)}" />
        </div>
        <div class="power-row">
          <label for="bg-atk-max">Меньше</label>
          <input id="bg-atk-max" inputmode="numeric" placeholder="от ${r.minAtk} до ${r.maxAtk}" value="${esc(f.atkMax)}" />
        </div>
      </div>
      <div class="power-group">
        <div class="power-group-title">❤️ ХП</div>
        <div class="power-row">
          <label for="bg-hp-min">Больше</label>
          <input id="bg-hp-min" inputmode="numeric" placeholder="от ${r.minHp} до ${r.maxHp}" value="${esc(f.hpMin)}" />
        </div>
        <div class="power-row">
          <label for="bg-hp-max">Меньше</label>
          <input id="bg-hp-max" inputmode="numeric" placeholder="от ${r.minHp} до ${r.maxHp}" value="${esc(f.hpMax)}" />
        </div>
      </div>
      <button class="btn-gold" id="pwr-done" style="height:48px;margin-top:4px;">Готово</button>
    </div>
  `;
  const bindNum = (id, key) => {
    const el = modal.querySelector(id);
    el.oninput = () => {
      el.value = el.value.replace(/\D/g, "").slice(0, 3);
      f[key] = el.value;
      f.tavernOnly = false;
      f.tavernCoins.clear();
      onApplied();
    };
  };
  bindNum("#bg-atk-min", "atkMin");
  bindNum("#bg-atk-max", "atkMax");
  bindNum("#bg-hp-min", "hpMin");
  bindNum("#bg-hp-max", "hpMax");
  modal.querySelector("#pwr-clear").onclick = () => {
    f.atkMin = "";
    f.atkMax = "";
    f.hpMin = "";
    f.hpMax = "";
    modal.querySelectorAll("input").forEach((i) => (i.value = ""));
    onApplied();
  };
  modal.querySelector("#pwr-done").onclick = () => modal.remove();
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
}

function openBgTavernModal(onApplied) {
  const cards = (state.cardsByCat.hs_bg || []).filter((c) => c.bgIsTavern);
  const f = state.bgFilter;
  const coinOptions = [...new Set(cards.map((c) => c.bgCoinCost).filter((x) => typeof x === "number" && x >= 0))].sort(
    (a, b) => a - b
  );
  const coinWord = (n) => (n === 1 ? "монета" : n >= 2 && n <= 4 ? "монеты" : "монет");

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    modal.innerHTML = `
      <div class="glass-card gold" style="width:min(90vw,380px);max-height:80dvh;display:flex;flex-direction:column;margin:0;padding:18px;">
        <div class="row-between" style="margin-bottom:6px;">
          <div style="font-size:18px;font-weight:800;color:var(--gold);">Таверна • Стоимость</div>
          ${f.tavernOnly || f.tavernCoins.size > 0 ? `<button id="tav-clear" style="background:none;border:none;color:var(--crimson);font-weight:700;cursor:pointer;">Сбросить</button>` : ""}
        </div>
        <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:10px;">
          Карты таверны без типа существа. Выберите стоимость в монетах:
        </div>
        <div style="overflow-y:auto;display:flex;flex-direction:column;gap:6px;flex:1;margin-bottom:12px;">
          <div class="hs-check-row ${f.tavernOnly && f.tavernCoins.size === 0 ? "checked" : ""}" id="tav-all-row">
            <span style="width:18px;text-align:center;">${f.tavernOnly && f.tavernCoins.size === 0 ? "☑" : "☐"}</span>
            <span>Все карты таверны (${cards.length})</span>
          </div>
          ${coinOptions
            .map((cost) => {
              const checked = f.tavernCoins.has(cost);
              return `
                <div class="hs-check-row ${checked ? "checked" : ""}" data-coin="${cost}">
                  <span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span>
                  <span>${cost} ${coinWord(cost)}</span>
                </div>
              `;
            })
            .join("")}
        </div>
        <button class="btn-gold" id="tav-done" style="height:48px;">Готово</button>
      </div>
    `;
    const clr = modal.querySelector("#tav-clear");
    if (clr) {
      clr.onclick = () => {
        f.tavernOnly = false;
        f.tavernCoins.clear();
        draw();
        onApplied();
      };
    }
    modal.querySelector("#tav-all-row").onclick = () => {
      f.types.clear();
      f.races.clear();
      f.tiers.clear();
      f.atkMin = f.atkMax = f.hpMin = f.hpMax = "";
      f.tavernCoins.clear();
      f.tavernOnly = !f.tavernOnly;
      draw();
      onApplied();
    };
    modal.querySelectorAll("[data-coin]").forEach((row) => {
      row.onclick = () => {
        const val = Number(row.dataset.coin);
        f.types.clear();
        f.races.clear();
        f.tiers.clear();
        f.atkMin = f.atkMax = f.hpMin = f.hpMax = "";
        if (f.tavernCoins.has(val)) f.tavernCoins.delete(val);
        else f.tavernCoins.add(val);
        f.tavernOnly = f.tavernCoins.size > 0;
        draw();
        onApplied();
      };
    });
    modal.querySelector("#tav-done").onclick = () => modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function renderHeroFilterBarHtml(barId) {
  const cnt = state.heroArmorFilter.size;
  return `
    <div class="filter-wrap" id="${barId}">
      <button class="filter-pill-btn ${cnt === 0 ? "active" : ""}" data-hf="all">Все</button>
      <button class="filter-pill-btn ${cnt > 0 ? "active" : ""}" data-hf="armor">${cnt > 0 ? `Уровень защиты (${cnt})` : "Уровень защиты"}</button>
    </div>
  `;
}

function openHeroArmorModal(onApplied) {
  const heroes = state.cardsByCat.hs_heroes || [];
  const options = [...new Set(heroes.map((h) => h.hsArmor).filter((x) => typeof x === "number"))].sort((a, b) => a - b);
  const sel = state.heroArmorFilter;
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    modal.innerHTML = `
      <div class="glass-card gold" style="width:min(90vw,380px);max-height:80dvh;display:flex;flex-direction:column;margin:0;padding:18px;">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-size:18px;font-weight:800;color:var(--gold);">Уровень защиты</div>
          ${sel.size > 0 ? `<button id="hf-clear" style="background:none;border:none;color:var(--crimson);font-weight:700;cursor:pointer;">Сбросить</button>` : ""}
        </div>
        <div style="overflow-y:auto;display:flex;flex-direction:column;gap:6px;flex:1;margin-bottom:12px;">
          ${options
            .map((arm) => {
              const checked = sel.has(arm);
              return `
                <div class="hs-check-row ${checked ? "checked" : ""}" data-armor="${arm}">
                  <span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span>
                  <span>🛡️ Броня: ${arm}</span>
                </div>
              `;
            })
            .join("")}
        </div>
        <button class="btn-gold" id="hf-done" style="height:48px;">Готово</button>
      </div>
    `;
    const clr = modal.querySelector("#hf-clear");
    if (clr) {
      clr.onclick = () => {
        sel.clear();
        draw();
        onApplied();
      };
    }
    modal.querySelectorAll("[data-armor]").forEach((row) => {
      row.onclick = () => {
        const val = Number(row.dataset.armor);
        if (sel.has(val)) sel.delete(val);
        else sel.add(val);
        draw();
        onApplied();
      };
    });
    modal.querySelector("#hf-done").onclick = () => modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function renderHsFilterBarHtml(f, barId) {
  const allActive = isHsFilterEmpty(f);
  const groups = [
    ["types", "Тип"],
    ["rarities", "Редкость"],
    ["sets", "Набор"],
    ["classes", "Класс"],
  ];
  return `
    <div class="segmented seg-5" style="margin-top:10px;" id="${barId}">
      <button class="seg-btn ${allActive ? "active" : ""}" data-hsf="all">Все</button>
      ${groups
        .map(([k, lbl]) => {
          const cnt = f[k].size;
          return `<button class="seg-btn ${cnt > 0 ? "active" : ""}" data-hsf="${k}">${cnt > 0 ? `${lbl} (${cnt})` : lbl}</button>`;
        })
        .join("")}
    </div>
  `;
}

function openHsFilterModal(groupKey, f, onApplied) {
  const cards = activeCards();
  const titles = { types: "Тип", rarities: "Редкость", sets: "Набор", classes: "Класс" };
  let options = [];
  if (groupKey === "types") {
    options = [...new Set(cards.map((c) => c.typeLabel).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
  } else if (groupKey === "rarities") {
    const map = new Map();
    cards.forEach((c) => { if (c.rarityLabel && !map.has(c.rarityLabel)) map.set(c.rarityLabel, c.rarityRank ?? 0); });
    options = [...map.entries()].sort((a, b) => a[1] - b[1]).map((e) => e[0]);
  } else if (groupKey === "sets") {
    options = [...new Set(cards.map((c) => c.hsSet).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
  } else if (groupKey === "classes") {
    options = [...new Set(cards.flatMap((c) => c.hsClasses || []).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
  }

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    const sel = f[groupKey];
    modal.innerHTML = `
      <div class="glass-card gold" style="width:min(90vw,380px);max-height:80dvh;display:flex;flex-direction:column;margin:0;padding:18px;">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-size:18px;font-weight:800;color:var(--gold);">Фильтр: ${titles[groupKey]}</div>
          ${sel.size > 0 ? `<button id="hsf-clear" style="background:none;border:none;color:var(--crimson);font-weight:700;cursor:pointer;">Сбросить</button>` : ""}
        </div>
        <div style="overflow-y:auto;display:flex;flex-direction:column;gap:6px;flex:1;margin-bottom:12px;">
          ${options
            .map((opt) => {
              const checked = sel.has(opt);
              return `
                <div class="hs-check-row ${checked ? "checked" : ""}" data-opt="${esc(opt)}">
                  <span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span>
                  <span>${esc(opt)}</span>
                </div>
              `;
            })
            .join("")}
        </div>
        <button class="btn-gold" id="hsf-done" style="height:48px;">Готово</button>
      </div>
    `;
    const clr = modal.querySelector("#hsf-clear");
    if (clr) {
      clr.onclick = () => {
        sel.clear();
        draw();
        onApplied();
      };
    }
    modal.querySelectorAll("[data-opt]").forEach((row) => {
      row.onclick = () => {
        const val = row.dataset.opt;
        if (sel.has(val)) sel.delete(val);
        else sel.add(val);
        draw();
        onApplied();
      };
    });
    modal.querySelector("#hsf-done").onclick = () => modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function syncSegSlider(barEl, animate = false) {
  if (!barEl) return;
  const slider = barEl.querySelector(".seg-slider");
  const active = barEl.querySelector(".seg-btn.active");
  if (!slider || !active) return;
  if (!animate) slider.style.transition = "none";
  slider.style.width = `${active.offsetWidth}px`;
  slider.style.transform = `translateX(${active.offsetLeft}px)`;
  if (!animate) {
    void slider.offsetWidth;
    slider.style.transition = "";
  }
}

function renderSortButtonsHtml(sortModes, activeMode, dataAttr) {
  const segClass =
    sortModes.length === 5
      ? "segmented seg-5 has-slider"
      : sortModes.length === 4
        ? "segmented seg-4 has-slider"
        : "segmented has-slider";
  const iconFor = (id) => {
    switch (id) {
      case "name": return `<span>🔤</span>`;
      case "elixir": return ELIXIR_ICON_HTML;
      case "rarity": return `<span>💎</span>`;
      case "type": return `<span>⚔️</span>`;
      case "arena": return `<span>🏟</span>`;
      case "hp_asc": return `<span>❤️</span>`;
      case "hp_desc": return `<span>❤️</span>`;
      case "cost_asc": return `<span>🪙</span>`;
      case "cost_desc": return `<span>🪙</span>`;
      default: return "";
    }
  };
  return `
    <div class="sort-section-label">↕ ${tr("Сортировка", "Sort")}</div>
    <div class="${segClass}" style="margin-top:10px;" id="${dataAttr}-bar">
      <div class="seg-slider"></div>
      ${sortModes
        .map(
          (m) =>
            `<button class="seg-btn ${activeMode === m.id ? "active" : ""}" data-${dataAttr}="${m.id}">${iconFor(m.id)}<span>${isEn() ? (m.labelEn || m.label) : m.label}</span></button>`
        )
        .join("")}
    </div>
  `;
}

function renderMcTabBarHtml(barId, activeTab = state.mcTab) {
  const all = state.cardsByCat.minecraft || [];
  const peacefulCnt = all.filter((c) => c.cardType === "peaceful").length;
  const hostileCnt = all.filter((c) => c.cardType === "hostile").length;
  const tabs = [
    ["all", `${tr("Все", "All")} (${all.length})`],
    ["peaceful", `${tr("Мирные", "Peaceful")} (${peacefulCnt})`],
    ["hostile", `${tr("Враждебные", "Hostile")} (${hostileCnt})`],
  ];
  return `
    <div class="segmented has-slider" style="margin-top:10px;" id="${barId}">
      <div class="seg-slider"></div>
      ${tabs
        .map(
          ([id, lbl]) =>
            `<button class="seg-btn ${activeTab === id ? "active" : ""}" data-mctab="${id}" style="font-size:12px;padding:0 4px;">${lbl}</button>`
        )
        .join("")}
    </div>
  `;
}

function renderDotaSubTabsHtml(barId, activeTab = state.dotaPoolTab) {
  const hCnt = state.cardsByCat.dota2?.length || 0;
  const iCnt = state.cardsByCat.dota2_items?.length || 0;
  return `
    <div class="segmented" style="grid-template-columns:1fr 1fr;margin-bottom:10px;" id="${barId}">
      <button class="seg-btn ${activeTab === "heroes" ? "active" : ""}" data-dtab="heroes" style="font-size:13px;">⚔️ ${tr("Герои", "Heroes")} (${hCnt})</button>
      <button class="seg-btn ${activeTab === "items" ? "active" : ""}" data-dtab="items" style="font-size:13px;">🛡 ${tr("Предметы", "Items")} (${iCnt})</button>
    </div>
  `;
}

function renderDotaItemCatBarHtml(barId, activeCat = state.dotaItemCat) {
  const all = state.cardsByCat.dota2_items || [];
  const tabs = [
    ["all", `${tr("Все", "All")} (${all.length})`],
    ["basic", tr("Базовые", "Basic")],
    ["upgrade", tr("Улучш.", "Upgr.")],
    ["neutral", tr("Нейтр.", "Neutr.")],
    ["consumable", tr("Расход.", "Cons.")],
  ];
  return `
    <div class="segmented seg-5 has-slider" style="margin-top:10px;" id="${barId}">
      <div class="seg-slider"></div>
      ${tabs
        .map(
          ([id, lbl]) =>
            `<button class="seg-btn ${activeCat === id ? "active" : ""}" data-dicat="${id}" style="font-size:10.5px;padding:0 2px;">${lbl}</button>`
        )
        .join("")}
    </div>
  `;
}

function renderDotaVoiceBarHtml(barId) {
  const vLang = getDotaVoiceLang();
  const ruCount = (state.cardsByCat.dota2 || []).filter((h) => Array.isArray(h.voiceRuUrls) && h.voiceRuUrls.length > 0).length || 70;
  const total = state.cardsByCat.dota2?.length || 128;
  return `
    <div class="dota-voice-bar" id="${barId}">
      <div class="row-between" style="gap:8px;">
        <div style="font-size:12px;font-weight:800;color:var(--gold);">🎙 ${tr("Озвучка героев", "Hero Voices")}</div>
        <div class="segmented" style="grid-template-columns:1fr 1fr;width:196px;padding:3px;">
          <button class="seg-btn ${vLang === "en" ? "active" : ""}" data-dvoice="en" style="height:30px;font-size:11px;">🇬🇧 EN (${total})</button>
          <button class="seg-btn ${vLang === "ru" ? "active" : ""}" data-dvoice="ru" style="height:30px;font-size:11px;">🇷🇺 RU (${ruCount}/${total})</button>
        </div>
      </div>
      <div class="dota-voice-warn">
        ${tr(
          `⚠️ Русская озвучка доступна только для ${ruCount} из ${total} героев - у остальных звучит оригинал (EN).`,
          `⚠️ Russian voices exist only for ${ruCount} of ${total} heroes - others play original EN voices.`
        )}
      </div>
    </div>
  `;
}

function renderDotaPoolSelectorHtml(customPools = null, readOnly = false) {
  const poolsObj = customPools || state.dotaPools;
  const anyOn = Boolean(poolsObj.heroes || poolsObj.items);
  const rows = [
    ["heroes", tr("Герои Dota 2", "Dota 2 Heroes"), `${state.cardsByCat.dota2.length} ${tr("героев", "heroes")}`],
    ["items", tr("Предметы Dota 2", "Dota 2 Items"), `${state.cardsByCat.dota2_items.length} ${tr("предметов", "items")}`],
  ];
  return `
    <div class="glass-card ${anyOn ? "gold" : ""} ${readOnly ? "readonly-host-box" : ""}" style="${!anyOn && !readOnly ? "border-color:rgba(229,57,53,0.55);" : ""}">
      <div class="row-between" style="margin-bottom:2px;">
        <div style="font-weight:700;">${tr("Списки Dota 2 для игры", "Dota 2 Game Pools")}</div>
        ${readOnly ? `<span class="pill" style="font-size:10px;padding:3px 8px;color:var(--text-sec);border-color:rgba(255,255,255,0.2);">🔒 ${tr("Только хост", "Host only")}</span>` : ""}
      </div>
      <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:8px;">
        ${readOnly ? tr("Списки, выбранные организатором", "Pools selected by host") : tr("Выберите героев, предметы или оба списка (запоминается)", "Choose heroes, items, or both (saved automatically)")}
      </div>
      <div class="${readOnly ? "readonly-host-controls" : ""}">
        ${rows
          .map(([key, label, sub]) => {
            const isOn = Boolean(poolsObj[key]);
            return `
              <div class="hs-pool-row">
                <div>
                  <div style="font-weight:700;font-size:15px;">${label}</div>
                  <div style="font-size:12px;color:var(--text-muted);">${sub}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="hs-pool-state ${isOn ? "on" : ""}">${isOn ? "ON" : "OFF"}</span>
                  <button class="toggle-switch ${isOn ? "on" : ""}" data-dotapool="${key}" ${readOnly ? "disabled" : ""} aria-label="${label}">
                    <span class="toggle-knob"></span>
                  </button>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function bindDotaPoolSelector(onChange) {
  appEl.querySelectorAll("[data-dotapool]").forEach((btn) => {
    btn.onclick = () => {
      const k = btn.dataset.dotapool;
      state.dotaPools[k] = !state.dotaPools[k];
      saveDotaPools();
      onChange();
    };
  });
}

function renderClassicPoolSelectorHtml(customPools = null, readOnly = false) {
  const poolsObj = customPools || state.classicPools;
  const allCards = state.cardsByCat.classic_spy || [];
  const anyOn = CLASSIC_SPY_POOLS.some(([k]) => Boolean(poolsObj[k]));
  return `
    <div class="glass-card ${anyOn ? "gold" : ""} ${readOnly ? "readonly-host-box" : ""}" style="${!anyOn && !readOnly ? "border-color:rgba(229,57,53,0.55);" : ""}">
      <div class="row-between" style="margin-bottom:2px;">
        <div style="font-weight:700;">🗺️ ${tr("Наборы локаций Шпиона", "Classic Spy Location Packs")}</div>
        ${readOnly ? `<span class="pill" style="font-size:10px;padding:3px 8px;color:var(--text-sec);border-color:rgba(255,255,255,0.2);">🔒 ${tr("Только хост", "Host only")}</span>` : ""}
      </div>
      <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:8px;">
        ${readOnly ? tr("Категории локаций, выбранные хостом", "Packs chosen by host") : tr("По умолчанию включены все. Отключите лишние (минимум 1)", "All enabled by default. Toggle packs (min 1)")}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;" class="${readOnly ? "readonly-host-controls" : ""}">
        ${CLASSIC_SPY_POOLS.map(([k, label]) => {
          const cnt = allCards.filter((c) => c.rarity === k).length;
          const isOn = Boolean(poolsObj[k]);
          return `<button class="chip ${isOn ? "active" : ""}" data-classicpool="${k}" ${readOnly ? "disabled" : ""} style="font-size:12px;padding:6px 10px;">${label} (${cnt})</button>`;
        }).join("")}
      </div>
    </div>
  `;
}

function bindClassicPoolSelector(onChange) {
  appEl.querySelectorAll("[data-classicpool]").forEach((btn) => {
    btn.onclick = () => {
      const k = btn.dataset.classicpool;
      const enabledCount = CLASSIC_SPY_POOLS.filter(([id]) => Boolean(state.classicPools[id])).length;
      if (state.classicPools[k] && enabledCount <= 1) {
        showTopToast("Нужен хотя бы 1 набор локаций!", "crimson");
        return;
      }
      state.classicPools[k] = !state.classicPools[k];
      saveClassicPools();
      onChange();
    };
  });
}

function renderDotaAttrBarHtml(barId, activeAttr = state.dotaAttr) {
  const all = state.cardsByCat.dota2 || [];
  const tabs = [
    ["all", `${tr("Все", "All")} (${all.length})`],
    ["strength", tr("💪 Сила", "💪 Str")],
    ["agility", tr("⚡ Ловк.", "⚡ Agi")],
    ["intelligence", tr("🧠 Инт.", "🧠 Int")],
    ["universal", tr("✨ Унив.", "✨ Uni")],
  ];
  return `
    <div class="segmented seg-5 has-slider" style="margin-top:10px;" id="${barId}">
      <div class="seg-slider"></div>
      ${tabs
        .map(
          ([id, lbl]) =>
            `<button class="seg-btn ${activeAttr === id ? "active" : ""}" data-dattr="${id}" style="font-size:10.5px;padding:0 2px;">${lbl}</button>`
        )
        .join("")}
    </div>
  `;
}

function dotaActiveFilterCount(f = state.dotaFilter) {
  return (f?.attacks?.size || 0) + (f?.roles?.size || 0) + (f?.complexities?.size || 0);
}

function renderDotaFilterBtnHtml(btnId, f = state.dotaFilter, isOpen = state.dotaFilterOpen) {
  const cnt = dotaActiveFilterCount(f);
  return `
    <button type="button" class="cr-filter-btn ${cnt > 0 || isOpen ? "active" : ""}" id="${btnId}">
      <span>🎛</span><span>${cnt > 0 ? `Фильтр (${cnt})` : "Фильтр"}</span><span style="font-size:10px;">${isOpen ? "▴" : "▾"}</span>
    </button>
  `;
}

function renderDotaFilterDrawerHtml(barId, f = state.dotaFilter) {
  const aCnt = f?.attacks?.size || 0;
  const rCnt = f?.roles?.size || 0;
  const cCnt = f?.complexities?.size || 0;
  const allActive = aCnt + rCnt + cCnt === 0;
  return `
    <div class="hs-filter-drawer">
      <div style="font-size:11px;font-weight:800;letter-spacing:0.9px;text-transform:uppercase;color:var(--gold);">🎛 ${tr("Фильтры Dota 2", "Dota 2 Filters")}</div>
      <div class="segmented seg-4" style="margin-top:8px;" id="${barId}">
        <button class="seg-btn ${allActive ? "active" : ""}" data-df="all">Все</button>
        <button class="seg-btn ${aCnt > 0 ? "active" : ""}" data-df="attack"><span>⚔️</span><span>${aCnt > 0 ? `Атака (${aCnt})` : "Атака"}</span></button>
        <button class="seg-btn ${rCnt > 0 ? "active" : ""}" data-df="role"><span>🎭</span><span>${rCnt > 0 ? `Роль (${rCnt})` : "Роль"}</span></button>
        <button class="seg-btn ${cCnt > 0 ? "active" : ""}" data-df="comp"><span>⭐</span><span>${cCnt > 0 ? `Сложн. (${cCnt})` : "Сложн."}</span></button>
      </div>
    </div>
  `;
}

function openDotaFilterModal(f, onApplied, initialTab = "attack") {
  const heroes = state.cardsByCat.dota2 || [];
  const allRoles = [...new Set(heroes.flatMap((h) => h.roles || []))].sort((a, b) => a.localeCompare(b, "ru"));
  let activeTab = initialTab || "attack";

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    const totalSel = dotaActiveFilterCount(f);
    let body = "";
    if (activeTab === "attack") {
      const opts = [
        ["melee", "⚔️ Ближний бой"],
        ["ranged", "🏹 Дальний бой"],
      ];
      body = `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">${opts
        .map(([val, lbl]) => {
          const checked = f.attacks.has(val);
          return `<div class="hs-check-row ${checked ? "checked" : ""}" data-datk="${val}"><span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span><span style="font-weight:800;">${lbl}</span></div>`;
        })
        .join("")}</div>`;
    } else if (activeTab === "role") {
      body = `<div style="display:flex;flex-direction:column;gap:7px;overflow-y:auto;flex:1;margin-bottom:14px;">${allRoles
        .map((role) => {
          const checked = f.roles.has(role);
          return `<div class="hs-check-row ${checked ? "checked" : ""}" data-drole="${esc(role)}"><span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span><span style="font-weight:700;">${esc(role)}</span></div>`;
        })
        .join("")}</div>`;
    } else {
      const opts = [
        [1, "★☆☆ Лёгкая (1)"],
        [2, "★★☆ Средняя (2)"],
        [3, "★★★ Высокая (3)"],
      ];
      body = `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">${opts
        .map(([val, lbl]) => {
          const checked = f.complexities.has(val);
          return `<div class="hs-check-row ${checked ? "checked" : ""}" data-dcomp="${val}"><span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span><span style="font-weight:800;">${lbl}</span></div>`;
        })
        .join("")}</div>`;
    }

    modal.innerHTML = `
      <div class="glass-card gold" style="width:min(92vw,400px);max-height:82dvh;display:flex;flex-direction:column;margin:0;padding:18px;border-color:rgba(216,118,255,0.65);">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:7px;font-size:18px;font-weight:800;color:var(--gold);">
            <span>🎛</span><span>Фильтр Dota 2</span>
          </div>
          ${totalSel > 0 ? `<button id="df-clear" style="background:none;border:none;color:var(--crimson);font-weight:800;cursor:pointer;">Сбросить</button>` : ""}
        </div>
        <div class="segmented" style="grid-template-columns:1fr 1fr 1fr;margin-bottom:12px;" id="df-tabs">
          <button class="seg-btn ${activeTab === "attack" ? "active" : ""}" data-dftab="attack">⚔️ Атака${f.attacks.size ? ` (${f.attacks.size})` : ""}</button>
          <button class="seg-btn ${activeTab === "role" ? "active" : ""}" data-dftab="role">🎭 Роль${f.roles.size ? ` (${f.roles.size})` : ""}</button>
          <button class="seg-btn ${activeTab === "comp" ? "active" : ""}" data-dftab="comp">⭐ Сложн.${f.complexities.size ? ` (${f.complexities.size})` : ""}</button>
        </div>
        ${body}
        <button class="btn-gold" id="df-done" style="height:48px;">Готово</button>
      </div>
    `;
    modal.querySelectorAll("[data-dftab]").forEach((btn) => {
      btn.onclick = () => { activeTab = btn.dataset.dftab; draw(); };
    });
    const clr = modal.querySelector("#df-clear");
    if (clr) {
      clr.onclick = () => {
        f.attacks.clear();
        f.roles.clear();
        f.complexities.clear();
        draw();
        onApplied(true);
      };
    }
    modal.querySelectorAll("[data-datk]").forEach((row) => {
      row.onclick = () => {
        const v = row.dataset.datk;
        if (f.attacks.has(v)) f.attacks.delete(v);
        else f.attacks.add(v);
        draw();
        onApplied(false);
      };
    });
    modal.querySelectorAll("[data-drole]").forEach((row) => {
      row.onclick = () => {
        const v = row.dataset.drole;
        if (f.roles.has(v)) f.roles.delete(v);
        else f.roles.add(v);
        draw();
        onApplied(false);
      };
    });
    modal.querySelectorAll("[data-dcomp]").forEach((row) => {
      row.onclick = () => {
        const v = Number(row.dataset.dcomp);
        if (f.complexities.has(v)) f.complexities.delete(v);
        else f.complexities.add(v);
        draw();
        onApplied(false);
      };
    });
    modal.querySelector("#df-done").onclick = () => modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function dotaItemPriceActiveCount(p = state.dotaItemPrice) {
  return (p?.min ? 1 : 0) + (p?.max ? 1 : 0);
}

function renderDotaItemPriceBtnHtml(btnId, p = state.dotaItemPrice) {
  const cnt = dotaItemPriceActiveCount(p);
  return `
    <button type="button" class="cr-filter-btn ${cnt > 0 ? "active" : ""}" id="${btnId}">
      <span>🪙</span><span>${cnt > 0 ? `${tr("Цена", "Price")} (${cnt})` : tr("Цена", "Price")}</span>
    </button>
  `;
}

function openDotaItemPriceModal(priceObj, onApplied) {
  const items = state.cardsByCat.dota2_items || [];
  const costs = items.map((i) => Number(i.elixir || 0));
  const minCost = costs.length ? Math.min(...costs) : 0;
  const maxCost = costs.length ? Math.max(...costs) : 6800;
  const presets = [
    { label: tr("Бесплатно (0)", "Free (0)"), min: "0", max: "0" },
    { label: tr("до 1000", "≤ 1000"), min: "", max: "1000" },
    { label: "1000-2500", min: "1000", max: "2500" },
    { label: "2500-4500", min: "2500", max: "4500" },
    { label: "4500+", min: "4500", max: "" },
  ];

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    const activeCnt = dotaItemPriceActiveCount(priceObj);
    modal.innerHTML = `
      <div class="glass-card gold" style="width:min(92vw,390px);margin:0;padding:18px;border-color:rgba(216,118,255,0.65);">
        <div class="row-between" style="margin-bottom:12px;">
          <div style="font-size:18px;font-weight:800;color:var(--gold);">🪙 ${tr("Фильтр по цене", "Price Filter")}</div>
          ${activeCnt > 0 ? `<button id="dip-clear" style="background:none;border:none;color:var(--crimson);font-weight:800;cursor:pointer;">${tr("Сбросить", "Reset")}</button>` : ""}
        </div>
        <div class="dota-price-presets">
          ${presets
            .map((pr, idx) => {
              const isAct = String(priceObj.min || "") === pr.min && String(priceObj.max || "") === pr.max;
              return `<button type="button" class="dota-price-preset ${isAct ? "active" : ""}" data-dipre="${idx}">${esc(pr.label)}</button>`;
            })
            .join("")}
        </div>
        <div class="power-group">
          <div class="power-group-title">🪙 ${tr("Золото", "Gold Cost")}</div>
          <div class="power-row">
            <label for="dip-min">${tr("От", "Min")}</label>
            <input id="dip-min" inputmode="numeric" placeholder="${tr("от", "from")} ${minCost} ${tr("до", "to")} ${maxCost}" value="${esc(priceObj.min || "")}" />
          </div>
          <div class="power-row">
            <label for="dip-max">${tr("До", "Max")}</label>
            <input id="dip-max" inputmode="numeric" placeholder="${tr("от", "from")} ${minCost} ${tr("до", "to")} ${maxCost}" value="${esc(priceObj.max || "")}" />
          </div>
        </div>
        <button class="btn-gold" id="dip-done" style="height:48px;margin-top:4px;">${tr("Готово", "Done")}</button>
      </div>
    `;
    const clr = modal.querySelector("#dip-clear");
    if (clr) {
      clr.onclick = () => {
        priceObj.min = "";
        priceObj.max = "";
        draw();
        onApplied(true);
      };
    }
    modal.querySelectorAll("[data-dipre]").forEach((btn) => {
      btn.onclick = () => {
        const pr = presets[Number(btn.dataset.dipre)];
        if (String(priceObj.min || "") === pr.min && String(priceObj.max || "") === pr.max) {
          priceObj.min = "";
          priceObj.max = "";
        } else {
          priceObj.min = pr.min;
          priceObj.max = pr.max;
        }
        draw();
        onApplied(false);
      };
    });
    const minEl = modal.querySelector("#dip-min");
    const maxEl = modal.querySelector("#dip-max");
    if (minEl) {
      minEl.oninput = () => {
        minEl.value = minEl.value.replace(/\D/g, "").slice(0, 5);
        priceObj.min = minEl.value;
        onApplied(false);
      };
    }
    if (maxEl) {
      maxEl.oninput = () => {
        maxEl.value = maxEl.value.replace(/\D/g, "").slice(0, 5);
        priceObj.max = maxEl.value;
        onApplied(false);
      };
    }
    modal.querySelector("#dip-done").onclick = () => modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function getCrArenaMap() {
  const cards = state.cardsByCat.clash_royale || [];
  const map = new Map();
  cards.forEach((c) => {
    if (typeof c.arenaNum === "number" && c.arena) {
      if (!map.has(c.arenaNum)) map.set(c.arenaNum, c.arena);
    }
  });
  return map;
}

function renderCrFilterBtnHtml(btnId, selElixirs = state.crElixirFilter, selArenas = state.crArenaFilter, isOpen = state.crFilterOpen) {
  const cnt = (selElixirs?.size || 0) + (selArenas?.size || 0);
  return `
    <button type="button" class="cr-filter-btn ${cnt > 0 || isOpen ? "active" : ""}" id="${btnId}">
      <span>🎛</span>${ELIXIR_ICON_HTML}<span>${cnt > 0 ? `Фильтр (${cnt})` : "Фильтр"}</span><span style="font-size:10px;">${isOpen ? "▴" : "▾"}</span>
    </button>
  `;
}

function renderCrFilterDrawerHtml(barId, selElixirs = state.crElixirFilter, selArenas = state.crArenaFilter) {
  const eCnt = selElixirs?.size || 0;
  const aCnt = selArenas?.size || 0;
  const allActive = eCnt === 0 && aCnt === 0;
  return `
    <div class="hs-filter-drawer">
      <div style="font-size:11px;font-weight:800;letter-spacing:0.9px;text-transform:uppercase;color:var(--gold);">🎛 ${tr("Фильтры Clash Royale", "Clash Royale Filters")}</div>
      <div class="segmented" style="margin-top:8px;" id="${barId}">
        <button class="seg-btn ${allActive ? "active" : ""}" data-crf="all">Все</button>
        <button class="seg-btn ${eCnt > 0 ? "active" : ""}" data-crf="elixir">${ELIXIR_ICON_HTML}<span>${eCnt > 0 ? `Эликсир (${eCnt})` : "Эликсир"}</span></button>
        <button class="seg-btn ${aCnt > 0 ? "active" : ""}" data-crf="arena"><span>🏟</span><span>${aCnt > 0 ? `Арена (${aCnt})` : "Арена"}</span></button>
      </div>
    </div>
  `;
}

function hsActiveFilterCount(poolTab = state.hsPoolTab) {
  if (poolTab === "bg") {
    const f = state.bgFilter;
    return (
      f.types.size +
      f.races.size +
      f.tiers.size +
      (f.atkMin ? 1 : 0) +
      (f.atkMax ? 1 : 0) +
      (f.hpMin ? 1 : 0) +
      (f.hpMax ? 1 : 0) +
      (f.tavernCoins.size > 0 ? f.tavernCoins.size : f.tavernOnly ? 1 : 0)
    );
  }
  if (poolTab === "heroes") return state.heroArmorFilter.size;
  const f = state.hsFilter;
  return f.types.size + f.rarities.size + f.sets.size + f.classes.size;
}

function renderHsFilterToggleBtnHtml(btnId, poolTab = state.hsPoolTab, isOpen = state.hsFilterOpen) {
  const cnt = hsActiveFilterCount(poolTab);
  return `
    <button type="button" class="cr-filter-btn ${cnt > 0 || isOpen ? "active" : ""}" id="${btnId}">
      <span>🎛</span><span>${cnt > 0 ? `Фильтр (${cnt})` : "Фильтр"}</span><span style="font-size:10px;">${isOpen ? "▴" : "▾"}</span>
    </button>
  `;
}

function openCrFilterModal(selElixirs, selArenas, onApplied, initialTab = null) {
  const cards = state.cardsByCat.clash_royale || [];
  const valMap = new Map();
  cards.forEach((c) => {
    const lbl = String(c.elixirLabel ?? c.elixir ?? "?");
    const num = typeof c.elixir === "number" ? c.elixir : 99;
    if (!valMap.has(lbl)) valMap.set(lbl, num);
  });
  const elixirOptions = [...valMap.entries()].sort((a, b) => a[1] - b[1]).map((e) => e[0]);
  const arenaOptions = [...getCrArenaMap().entries()].sort((a, b) => a[0] - b[0]);
  let activeTab = initialTab || (selArenas.size > 0 && selElixirs.size === 0 ? "arena" : "elixir");

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    const totalSel = selElixirs.size + selArenas.size;
    modal.innerHTML = `
      <div class="glass-card gold" style="width:min(92vw,400px);max-height:82dvh;display:flex;flex-direction:column;margin:0;padding:18px;border-color:rgba(216,118,255,0.65);">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:7px;font-size:18px;font-weight:800;color:var(--gold);">
            <span>🎛</span><span>${tr("Фильтр Clash Royale", "Clash Royale Filter")}</span>
          </div>
          ${totalSel > 0 ? `<button id="crf-clear" style="background:none;border:none;color:var(--crimson);font-weight:800;cursor:pointer;">Сбросить</button>` : ""}
        </div>
        <div class="segmented" style="grid-template-columns:1fr 1fr;margin-bottom:12px;" id="crf-tabs">
          <button class="seg-btn ${activeTab === "elixir" ? "active" : ""}" data-crftab="elixir">${ELIXIR_ICON_HTML}<span>Эликсир${selElixirs.size ? ` (${selElixirs.size})` : ""}</span></button>
          <button class="seg-btn ${activeTab === "arena" ? "active" : ""}" data-crftab="arena"><span>🏟</span><span>Арена${selArenas.size ? ` (${selArenas.size})` : ""}</span></button>
        </div>
        ${
          activeTab === "elixir"
            ? `
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;overflow-y:auto;margin-bottom:14px;">
            ${elixirOptions
              .map((opt) => {
                const checked = selElixirs.has(opt);
                return `
                  <div class="hs-check-row ${checked ? "checked" : ""}" data-crelx="${esc(opt)}" style="${checked ? "background:rgba(192,38,211,0.22);border-color:#c026d3;color:var(--text);" : ""}">
                    <span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span>
                    ${ELIXIR_ICON_HTML}
                    <span style="font-weight:800;font-size:15px;">${esc(opt)}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        `
            : `
          <div style="display:flex;flex-direction:column;gap:7px;overflow-y:auto;flex:1;margin-bottom:14px;">
            ${arenaOptions
              .map(([num, name]) => {
                const checked = selArenas.has(num);
                return `
                  <div class="hs-check-row ${checked ? "checked" : ""}" data-crar="${num}" style="${checked ? "background:rgba(232,200,114,0.18);border-color:var(--gold);color:var(--text);" : ""}">
                    <span style="width:18px;text-align:center;">${checked ? "☑" : "☐"}</span>
                    <span>🏟</span>
                    <span style="font-weight:800;color:var(--gold);white-space:nowrap;">Арена ${num}</span>
                    <span style="color:var(--text);font-weight:600;overflow:hidden;text-overflow:ellipsis;">- ${esc(name)}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        `
        }
        <button class="btn-gold" id="crf-done" style="height:48px;">Готово</button>
      </div>
    `;
    modal.querySelectorAll("[data-crftab]").forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.dataset.crftab;
        draw();
      };
    });
    const clr = modal.querySelector("#crf-clear");
    if (clr) {
      clr.onclick = () => {
        selElixirs.clear();
        selArenas.clear();
        draw();
        onApplied(true);
      };
    }
    modal.querySelectorAll("[data-crelx]").forEach((row) => {
      row.onclick = () => {
        const val = row.dataset.crelx;
        if (selElixirs.has(val)) selElixirs.delete(val);
        else selElixirs.add(val);
        draw();
        onApplied(false);
      };
    });
    modal.querySelectorAll("[data-crar]").forEach((row) => {
      row.onclick = () => {
        const val = Number(row.dataset.crar);
        if (selArenas.has(val)) selArenas.delete(val);
        else selArenas.add(val);
        draw();
        onApplied(false);
      };
    });
    modal.querySelector("#crf-done").onclick = () => modal.remove();
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function abilityKindHex(kind) {
  switch (kind) {
    case "attack": return "#ff7043";
    case "super": return "#ffd54f";
    case "star_power": return "#ffca28";
    case "gadget": return "#66bb6a";
    case "hypercharge": return "#c06bff";
    case "gear": return "#42a5f5";
    case "buffy": return "#ff6ec7";
    case "innate": return "#c084fc";
    default: return "#e8c872";
  }
}

function getEffectiveVoiceInfo(card) {
  if (!card) return { urls: [], activeLang: "en", hasRu: false, isDotaHero: false };
  const isDotaHero = card._folder === "dota2_heroes";
  if (isDotaHero) {
    const ru = Array.isArray(card.voiceRuUrls) ? card.voiceRuUrls : [];
    const en = Array.isArray(card.voiceUrls) ? card.voiceUrls : [];
    const hasRu = ru.length > 0;
    const savedLang = getHeroVoiceLang(card.id);
    if (savedLang === "ru" && hasRu) {
      return { urls: ru, activeLang: "ru", hasRu: true, isDotaHero: true };
    }
    return { urls: en, activeLang: "en", hasRu, isDotaHero: true };
  }
  const urls = Array.isArray(card.voiceUrls) ? card.voiceUrls : [];
  return { urls, activeLang: "default", hasRu: false, isDotaHero: false };
}

let currentVoiceAudio = null;
let lastVoiceUrl = null;
function playRandomBrawlerVoice(card) {
  if (!isSoundEnabled()) return;
  const { urls } = getEffectiveVoiceInfo(card);
  if (!urls.length) return;
  const pool = urls.length > 1 && lastVoiceUrl ? urls.filter((u) => u !== lastVoiceUrl) : urls;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastVoiceUrl = chosen;
  try {
    if (currentVoiceAudio) {
      currentVoiceAudio.pause();
      currentVoiceAudio = null;
    }
    const audio = new Audio(chosen);
    currentVoiceAudio = audio;
    audio.play().catch(() => {});
  } catch {}
}

function stopBrawlerVoice() {
  if (currentVoiceAudio) {
    try { currentVoiceAudio.pause(); } catch {}
    currentVoiceAudio = null;
  }
}

function showCardPreviewModal(initialCard, appendToOverlay = false, cardList = null, startIndex = -1) {
  const cat = deckCat();
  const list = Array.isArray(cardList) && cardList.length > 0 ? cardList : [initialCard];
  let curIdx = startIndex >= 0 && startIndex < list.length ? startIndex : Math.max(0, list.findIndex((c) => c.id === initialCard.id));
  let card = list[curIdx] || initialCard;
  let activeIdx = -1; // Clash Royale: -1 = Обычная, 0..n = Эво/Герой, 999 = Описание
  let brawlerTab = 0; // Brawl Stars: 0 = Боец, 1 = Способности, 2 = Скины; Minecraft: 0 = Моб, 1 = Яйцо, 2 = Описание, 3 = Дроп
  let expandedAbilityIdx = -1;
  let swipeLock = false;
  let suppressClickUntil = 0;

  const initVoiceInfo = getEffectiveVoiceInfo(card);
  if (initVoiceInfo.urls.length > 0) playRandomBrawlerVoice(card);

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";

  const closeModal = () => {
    stopBrawlerVoice();
    modal.remove();
  };

  const drawContent = (enterFromDir = 0) => {
    card = list[curIdx] || initialCard;
    const variants = Array.isArray(card.variants) ? card.variants : [];
    const abilities = Array.isArray(card.abilities) ? card.abilities : [];
    const isBrawlCat = cat.id === "brawl_stars";
    const brawlKitAbilities = isBrawlCat ? abilities.filter((a) => a.kind === "attack" || a.kind === "super") : [];
    const tabAbilities = isBrawlCat ? abilities.filter((a) => a.kind !== "attack" && a.kind !== "super") : abilities;
    const skins = Array.isArray(card.skins) ? card.skins : [];
    const voiceInfo = getEffectiveVoiceInfo(card);
    const hasVoices = voiceInfo.urls.length > 0;
    const isDotaHero = card._folder === "dota2_heroes";
    const isDotaItem = card._folder === "dota2_items";
    if (activeIdx >= 0 && activeIdx >= variants.length) activeIdx = -1;
    if (cat.id === "brawl_stars") {
      if (brawlerTab === 1 && tabAbilities.length === 0) brawlerTab = 0;
      if (brawlerTab === 2 && skins.length === 0) brawlerTab = 0;
    } else if (cat.isMinecraft && brawlerTab > 2) {
      brawlerTab = 0;
    } else if (cat.isHearthstone) {
      brawlerTab = 0;
    }

    const v = activeIdx >= 0 && activeIdx < variants.length ? variants[activeIdx] : null;
    const imgSrc = v
      ? variantImgUrl(v)
      : isDotaHero && card.fullArtFile
        ? `assets/dota2_renders/${encodeURIComponent(card.fullArtFile)}`
        : cardImgUrl(card);
    const title = v ? (locVarName(v) || locName(card)) : locName(card);
    const rarityHex = rarityHexCss(card.rarity, cat.id, card);
    const inkHex = rarityInkCss(card.rarity, cat.id, card);
    const accent = !v ? inkHex : v.kind === "evo" ? "#9333ea" : "#0891b2";
    const borderHex = !v ? rarityHex : v.kind === "evo" ? "#c06bff" : "#42e2f5";
    const isUltraModal = !v && (card.rarity === "ultra_legendary" || card.rarity === "universal");
    const modalCls = isUltraModal ? "card-preview-modal rarity-modal-ultra" : "card-preview-modal rarity-modal-glow";
    const modalStyle = isUltraModal ? "" : `--rc:${borderHex};`;
    const metaText = cat.hasElixir
      ? `${locType(card) || tr("Воин", "Troop")} • ${locRarity(card)} • ${card.elixirLabel || "?"} ${tr("эл.", "elx")}`
      : cat.isMinecraft
        ? `${locType(card) || tr("Моб", "Mob")}`
        : isDotaHero
          ? `${locRarity(card)} • ${locType(card)} • ${"★".repeat(card.complexity || 1)}${"☆".repeat(3 - (card.complexity || 1))}`
          : isDotaItem
            ? `${locRarity(card)}${card.elixir > 0 ? ` • 🪙 ${card.elixir}` : ""}`
            : `${locType(card)} • ${locRarity(card)}`;
    const swipeHintHtml =
      list.length > 1
        ? `<div class="preview-swipe-hint">${curIdx > 0 ? "‹ " : ""}${curIdx + 1} / ${list.length}${curIdx < list.length - 1 ? " ›" : ""} • ${tr("свайп влево/вправо", "swipe left/right")}</div>`
        : "";

    let topTabsHtml = "";
    if (cat.isMinecraft) {
      topTabsHtml = `
        <div class="variant-tabs">
          <button class="variant-tab ${brawlerTab === 0 ? "active-base" : ""}" style="${brawlerTab === 0 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="0">${tr("Моб", "Mob")}</button>
          <button class="variant-tab ${brawlerTab === 1 ? "active-base" : ""}" style="${brawlerTab === 1 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="1">${tr("Яйцо", "Egg")}</button>
          <button class="variant-tab ${brawlerTab === 2 ? "active-base" : ""}" style="${brawlerTab === 2 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="2">${tr("Дроп", "Drops")}</button>
        </div>
      `;
    } else if (isDotaHero) {
      topTabsHtml = `
        <div class="variant-tabs">
          <button class="variant-tab ${brawlerTab === 0 ? "active-base" : ""}" style="${brawlerTab === 0 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="0">${tr("Герой", "Hero")}</button>
          <button class="variant-tab ${brawlerTab === 1 ? "active-base" : ""}" style="${brawlerTab === 1 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="1">${tr("Способности", "Abilities")}</button>
          <button class="variant-tab ${brawlerTab === 2 ? "active-base" : ""}" style="${brawlerTab === 2 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="2">${tr("Статы", "Stats")}</button>
        </div>
      `;
    } else if (isDotaItem || cat.isHearthstone) {
      topTabsHtml = "";
    } else if (variants.length > 0) {
      topTabsHtml = `
        <div class="variant-tabs">
          <button class="variant-tab ${activeIdx === -1 ? "active-base" : ""}" style="${activeIdx === -1 ? `background:${rarityHex};color:#050507;` : ""}" data-vidx="-1">${tr("Обычная", "Base")}</button>
          ${variants
            .map(
              (item, idx) =>
                `<button class="variant-tab ${activeIdx === idx ? (item.kind === "evo" ? "active-evo" : "active-hero") : ""}" data-vidx="${idx}">${esc(locVarLabel(item))}</button>`
            )
            .join("")}
        </div>
      `;
    } else if (tabAbilities.length > 0 || skins.length > 0) {
      topTabsHtml = `
        <div class="variant-tabs">
          <button class="variant-tab ${brawlerTab === 0 ? "active-base" : ""}" style="${brawlerTab === 0 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="0">${tr("Боец", "Brawler")}</button>
          ${tabAbilities.length > 0 ? `<button class="variant-tab ${brawlerTab === 1 ? "active-base" : ""}" style="${brawlerTab === 1 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="1">${tr("Способности", "Abilities")}</button>` : ""}
          ${skins.length > 0 ? `<button class="variant-tab ${brawlerTab === 2 ? "active-base" : ""}" style="${brawlerTab === 2 ? `background:${rarityHex};color:#050507;` : ""}" data-btab="2">${tr("Скины", "Skins")}</button>` : ""}
        </div>
      `;
    }

    let bodyHtml = "";
    if (cat.isMinecraft && brawlerTab === 1) {
      bodyHtml = `
        <div style="font-size:21px;font-weight:900;color:${inkHex};">${esc(locName(card))}</div>
        <div style="font-size:12.5px;font-weight:700;color:var(--text-sec);margin-top:4px;">${tr("Яйцо призыва", "Spawn Egg")}</div>
        ${
          card.spawnEggFile
            ? `<div class="mc-egg-box"><img src="assets/mc_eggs/${encodeURIComponent(card.spawnEggFile)}" alt="${esc(locName(card))}" /></div>`
            : `<div class="hs-desc-box" style="margin:18px 0;text-align:center;color:var(--text-sec);">${tr("У этого моба нет яйца призыва в обычном Minecraft", "This mob has no spawn egg in vanilla Minecraft")}</div>`
        }
        <div class="preview-close-trigger" style="font-size:13px;font-weight:700;color:var(--text-sec);margin-top:12px;cursor:pointer;">
          ${tr("Закрыть", "Close")}
        </div>
      `;
    } else if (cat.isMinecraft && brawlerTab === 2) {
      const drops = Array.isArray(card.drops) ? card.drops : [];
      bodyHtml = `
        <div style="font-size:20px;font-weight:900;color:${inkHex};">${esc(locName(card))} • ${tr("Дроп", "Drops")}</div>
        <div class="abilities-list">
          ${
            drops.length > 0
              ? drops
                  .map(
                    (dr) => `
                  <div class="mc-drop-row" style="border-color:${rarityHex}44;">
                    ${dr.icon ? `<img class="mc-drop-icon" src="assets/mc_drops/${encodeURIComponent(dr.icon)}" alt="${esc(dr.item)}" loading="lazy" />` : ""}
                    <div class="mc-drop-info">
                      <div class="mc-drop-top">
                        <span class="mc-drop-item">${esc(dr.item)}</span>
                        ${dr.amount ? `<span class="mc-drop-amt">${esc(dr.amount)}</span>` : ""}
                      </div>
                      ${dr.chance ? `<div class="mc-drop-chance">${esc(dr.chance)}</div>` : ""}
                    </div>
                  </div>
                `
                  )
                  .join("")
              : `<div class="hs-desc-box" style="text-align:center;color:var(--text-sec);">${tr("С этого моба не выпадает предметов", "This mob drops no items")}</div>`
          }
        </div>
        <div class="preview-close-trigger" style="font-size:13px;font-weight:700;color:var(--text-sec);margin-top:12px;cursor:pointer;">
          ${tr("Закрыть", "Close")}
        </div>
      `;
    } else if (cat.isHearthstone) {
      const isHero = card._folder === "hs_heroes" || card.cardType === "hero";
      const isBg = card._folder === "hs_bg";
      const hpSrc = card.hsHeroPowerFile
        ? `assets/hs_heropowers/${encodeURIComponent(card.hsHeroPowerFile)}`
        : card.hsHeroPowerUrl || "";
      const hpFallback = `onerror="window._hsImgRetry(this)"`;
      const descText = locDesc(card);
      const metaRows = isHero
        ? [
            [tr("Тип", "Type"), locType(card) || tr("Герой", "Hero")],
            [tr("Уровень защиты", "Armor"), typeof card.hsArmor === "number" ? String(card.hsArmor) : ""],
            [tr("Сила героя", "Hero Power"), locHeroPowerName(card)],
          ].filter(([, val]) => Boolean(val))
        : isBg
          ? [
              [tr("Тип", "Type"), card.bgIsTavern ? tr("Заклинание таверны", "Tavern Spell") : locType(card)],
              [tr("Тип существа", "Minion Type"), locBgRaceLabel(card)],
              [tr("Уровень таверны", "Tavern Tier"), card.bgTier > 0 ? String(card.bgTier) : ""],
              [
                tr("Сила (Урон / ХП)", "Stats (Atk / HP)"),
                card.bgAttack >= 0 && card.bgHealth >= 0 ? `${card.bgAttack} / ${card.bgHealth}` : "",
              ],
              [tr("Стоимость (монет)", "Cost (Gold)"), card.bgCoinCost >= 0 ? String(card.bgCoinCost) : ""],
            ].filter(([, val]) => Boolean(val))
          : [
              [tr("Тип", "Type"), locType(card)],
              [tr("Редкость", "Rarity"), locRarity(card)],
              [tr("Набор", "Set"), locHsSet(card)],
              [tr("Класс", "Class"), locHsClassLabel(card)],
              [tr("Изготовление", "Craft Cost"), isEn() ? (card.hsCraftCostEn || card.hsCraftCost) : card.hsCraftCost],
              [tr("Распыление", "Disenchant"), isEn() ? (card.hsDisenchantEn || card.hsDisenchant) : card.hsDisenchant],
              [tr("Статус", "Status"), isEn() ? (card.hsCollectibleEn || card.hsCollectible) : card.hsCollectible],
            ].filter(([, val]) => Boolean(val));
      bodyHtml = `
        <div class="dota-hero-scroll-body">
          <img src="${imgSrc}" alt="${esc(title)}" class="preview-close-trigger" ${hsImgAttrs(card)} style="cursor:pointer;object-fit:contain;aspect-ratio:404/558;max-width:260px;margin:0 auto;display:block;" />
          <div style="font-size:22px;font-weight:900;color:${inkHex};margin-top:10px;">${esc(title)}</div>
          ${
            descText || metaRows.length > 0 || (isHero && hpSrc)
              ? `<div style="font-size:11px;color:var(--text-muted);margin-top:6px;">↓ ${tr("Листайте вниз для описания и данных", "Scroll down for details")}</div>`
              : ""
          }
          <div style="display:flex;flex-direction:column;gap:7px;margin-top:10px;">
            ${descText ? `<div class="hs-desc-box" style="border-color:${rarityHex}55;">${esc(descText)}</div>` : ""}
            ${
              isHero && hpSrc
                ? `
                  <div class="hs-heropower-wrap">
                    <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;color:var(--gold);text-transform:uppercase;">${tr("Способность героя", "Hero Power")}</div>
                    <img src="${hpSrc}" alt="${esc(locHeroPowerName(card) || "Hero Power")}" referrerpolicy="no-referrer" ${hpFallback} />
                  </div>
                `
                : ""
            }
            ${metaRows
              .map(
                ([k, val]) => `
              <div class="hs-meta-row">
                <span class="hs-meta-label">${k}</span>
                <span style="color:${inkHex};font-weight:800;text-align:right;max-width:62%;">${esc(val)}</span>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="preview-close-trigger" style="font-size:13px;font-weight:700;color:var(--text-sec);margin-top:14px;cursor:pointer;">
            ${tr("Закрыть", "Close")}
          </div>
        </div>
      `;
    } else if (isDotaHero && brawlerTab === 2) {
      const statsList = locStats(card);
      bodyHtml = `
        <div style="font-size:21px;font-weight:900;color:${inkHex};">${esc(locName(card))}</div>
        <div style="margin-top:6px;">
          <span class="pill" style="font-weight:800;color:${inkHex};border-color:${rarityHex}66;">${esc(metaText)}</span>
        </div>
        <div class="abilities-list">
          ${statsList
            .map(
              (st) => `
            <div class="hs-meta-row">
              <span class="hs-meta-label">${esc(st.label)}</span>
              <span style="color:${inkHex};font-weight:800;text-align:right;max-width:62%;">${esc(st.value)}</span>
            </div>
          `
            )
            .join("")}
        </div>
        <div class="preview-close-trigger" style="font-size:13px;font-weight:700;color:var(--text-sec);margin-top:12px;cursor:pointer;">
          ${tr("Закрыть", "Close")}
        </div>
      `;
    } else if (isDotaItem) {
      const statsList = locStats(card);
      const itemDesc = locDesc(card);
      bodyHtml = `
        <div class="dota-hero-scroll-body">
          <img src="${imgSrc}" alt="${esc(title)}" class="dota-item-art preview-close-trigger" style="cursor:pointer;" />
          <div style="font-size:22px;font-weight:900;color:${inkHex};margin-top:12px;">${esc(title)}</div>
          <div style="margin-top:7px;">
            <span class="pill" style="font-weight:800;color:${inkHex};border-color:${rarityHex}66;">${esc(metaText)}</span>
          </div>
          ${itemDesc ? `<div class="hs-desc-box" style="margin-top:12px;border-color:${rarityHex}55;text-align:left;white-space:pre-line;">${esc(itemDesc)}</div>` : ""}
          ${
            statsList.length > 0
              ? `<div style="display:flex;flex-direction:column;gap:7px;margin-top:10px;">
                  ${statsList
                    .map(
                      (st) => `
                    <div class="hs-meta-row">
                      <span class="hs-meta-label">${esc(st.label)}</span>
                      <span style="color:${inkHex};font-weight:800;text-align:right;max-width:62%;">${esc(st.value)}</span>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : ""
          }
          <div class="preview-close-trigger" style="font-size:13px;font-weight:700;color:var(--text-sec);margin-top:14px;cursor:pointer;">
            ${tr("Закрыть", "Close")}
          </div>
        </div>
      `;
    } else if (tabAbilities.length > 0 && brawlerTab === 1) {
      const abFolder = isDotaHero ? "dota2_abilities" : "brawl_abilities";
      bodyHtml = `
          <div style="font-size:20px;font-weight:800;color:${inkHex};">${esc(locName(card))}</div>
          <div style="font-size:11.5px;color:var(--text-sec);margin-top:3px;">${tr("Нажмите на способность, чтобы открыть описание", "Tap an ability to read details")}</div>
          <div class="abilities-list">
            ${tabAbilities
              .map((ab, idx) => {
                const col = abilityKindHex(ab.kind);
                const abDesc = locAbDesc(ab);
                const hasDesc = Boolean(abDesc);
                const isExp = expandedAbilityIdx === idx && hasDesc;
                const iconHtml = ab.icon
                  ? `<img src="assets/${abFolder}/${encodeURIComponent(ab.icon)}" alt="${esc(locAbName(ab))}" loading="lazy" />`
                  : ab.imageUrl
                    ? `<img src="${esc(ab.imageUrl)}" alt="${esc(locAbName(ab))}" referrerpolicy="no-referrer" loading="lazy" />`
                    : isDotaHero
                      ? `<div class="ability-fallback-badge">✦</div>`
                      : "";
                return `
                  <div class="ability-row ${hasDesc ? "clickable" : ""} ${isExp ? "is-expanded" : ""}" data-abidx="${idx}" style="border-color:${isExp ? col : `${col}44`};">
                    <div class="ability-row-head">
                      ${iconHtml}
                      <div style="flex:1;min-width:0;">
                        <div class="ability-kind" style="color:${col};">${esc(locAbKind(ab))}</div>
                        <div class="ability-name">${esc(locAbName(ab))}</div>
                      </div>
                      ${hasDesc ? `<span style="color:${col};font-size:13px;font-weight:800;flex-shrink:0;">${isExp ? "▴" : "▾"}</span>` : ""}
                    </div>
                    ${isExp ? `<div class="ability-desc-body">${esc(abDesc)}</div>` : ""}
                  </div>
                `;
              })
              .join("")}
          </div>
          <div class="preview-close-trigger" style="font-size:13px;font-weight:700;color:var(--text-sec);margin-top:12px;cursor:pointer;">
            ${tr("Закрыть", "Close")}
          </div>
        `;
    } else if (skins.length > 0 && brawlerTab === 2) {
      bodyHtml = `
          <div style="font-size:19px;font-weight:800;color:${inkHex};">${esc(locName(card))} • ${tr("Скины", "Skins")} (${skins.length})</div>
          <div class="abilities-list">
            ${skins
              .map(
                (sk) => `
                  <div class="skin-row" style="border-color:${rarityHex}44;">
                    ${sk.imageUrl ? `<img src="${esc(sk.imageUrl)}" alt="${esc(sk.name)}" referrerpolicy="no-referrer" loading="lazy" />` : ""}
                    <div>
                      <div class="skin-name">${esc(sk.name)}</div>
                      ${sk.obtain ? `<div class="skin-obtain">${esc(sk.obtain)}</div>` : ""}
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>
          <div class="preview-close-trigger" style="font-size:13px;font-weight:700;color:var(--text-sec);margin-top:12px;cursor:pointer;">
            ${tr("Закрыть", "Close")}
          </div>
        `;
    } else if (isDotaHero) {
      const heroDesc = locDesc(card);
      const isRuAct = voiceInfo.activeLang === "ru";
      const voiceBadgeHtml = voiceInfo.hasRu
        ? `
          <div class="dota-voice-badges">
            <button type="button" class="dota-vbadge ${!isRuAct ? "active" : ""}" data-herovoice="en" style="cursor:pointer;">${!isRuAct ? "🔊 EN" : "EN"}</button>
            <button type="button" class="dota-vbadge ${isRuAct ? "active" : ""}" data-herovoice="ru" style="cursor:pointer;">${isRuAct ? "🔊 RU" : "RU"}</button>
          </div>
        `
        : `
          <div class="dota-voice-badges">
            <button type="button" class="dota-vbadge active" data-herovoice="en" style="cursor:pointer;">🔊 EN</button>
            <span class="dota-vbadge unavailable" title="${tr("Нет русской озвучки", "No Russian voice")}">RU</span>
          </div>
        `;
      bodyHtml = `
        <div class="dota-hero-scroll-body">
          <img src="${imgSrc}" alt="${esc(title)}" class="preview-voice-trigger dota-render-art" style="cursor:pointer;" />
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px;">
            <span style="font-size:24px;font-weight:900;color:${accent};">${esc(title)}</span>
            ${hasVoices ? `<span class="preview-voice-trigger" style="font-size:20px;cursor:pointer;" title="${tr("Реплика героя", "Hero voice")}">🔊</span>` : ""}
          </div>
          ${voiceBadgeHtml}
          <div style="margin-top:8px;">
            <span class="pill" style="font-weight:800;">${esc(metaText)}</span>
          </div>
          ${heroDesc ? `<div style="font-size:11px;color:var(--text-muted);margin-top:8px;">↓ ${tr("Пролистайте вниз для описания", "Scroll down for description")}</div><div class="hs-desc-box" style="margin-top:8px;border-color:${rarityHex}44;font-size:13px;text-align:left;white-space:pre-line;">${esc(heroDesc)}</div>` : ""}
          <div class="preview-close-trigger" style="font-size:12.5px;font-weight:600;color:var(--text-sec);margin-top:12px;cursor:pointer;">
            ${tr("Нажмите на героя для реплики • Закрыть", "Tap hero for voice line • Close")}
          </div>
        </div>
      `;
    } else {
      const artCls = cat.isMinecraft ? "mc-art" : cat.isDota ? "dota-art" : cat.isSquare ? "square-art" : "";
      const artHtml = card.emoji
        ? `<div class="loc-emoji-large preview-close-trigger" style="cursor:pointer;">${esc(card.emoji)}</div>`
        : `<img src="${imgSrc}" alt="${esc(title)}" class="${hasVoices ? "preview-voice-trigger" : "preview-close-trigger"} ${artCls}" style="cursor:pointer;" />`;
      const descText = locDesc(card);
      const statsList = locStats(card);
      const arenaText = cat.hasElixir
        ? (locArenaLabel(card) || (typeof card.arenaNum === "number" && locArena(card) ? `${tr("Арена", "Arena")} ${card.arenaNum} • ${locArena(card)}` : locArena(card)))
        : "";
      const classicRoles = cat.isClassicSpy ? (isEn() ? (card.rolesEn || card.roles || []) : (card.roles || [])) : [];
      const hasScrollInfo = Boolean(descText || statsList.length > 0 || brawlKitAbilities.length > 0 || classicRoles.length > 0);
      const brawlKitHtml = brawlKitAbilities
        .map((ab) => {
          const col = abilityKindHex(ab.kind);
          const abDesc = locAbDesc(ab);
          const iconHtml = ab.icon
            ? `<img src="assets/brawl_abilities/${encodeURIComponent(ab.icon)}" alt="${esc(locAbName(ab))}" loading="lazy" />`
            : ab.imageUrl
              ? `<img src="${esc(ab.imageUrl)}" alt="${esc(locAbName(ab))}" referrerpolicy="no-referrer" loading="lazy" />`
              : "";
          return `
            <div class="brawl-kit-card" style="border-color:${col}55;">
              <div class="brawl-kit-head">
                ${iconHtml}
                <div style="flex:1;min-width:0;">
                  <div class="ability-kind" style="color:${col};">${esc(locAbKind(ab))}</div>
                  <div class="ability-name">${esc(locAbName(ab))}</div>
                </div>
              </div>
              ${abDesc ? `<div class="brawl-kit-desc">${esc(abDesc)}</div>` : ""}
            </div>
          `;
        })
        .join("");
      const statsHtml =
        statsList.length > 0
          ? `<div style="display:flex;flex-direction:column;gap:7px;margin-top:10px;">
              ${statsList
                .map(
                  (st) => `
                <div class="hs-meta-row">
                  <span class="hs-meta-label">${esc(st.label)}</span>
                  <span style="color:${inkHex};font-weight:800;text-align:right;max-width:62%;">${esc(st.value)}</span>
                </div>
              `
                )
                .join("")}
            </div>`
          : "";
      bodyHtml = `
        <div class="${hasScrollInfo ? "dota-hero-scroll-body" : ""}">
          ${artHtml}
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:14px;">
            <span style="font-size:24px;font-weight:900;color:${accent};">${esc(title)}</span>
            ${hasVoices ? `<span class="preview-voice-trigger" style="font-size:20px;cursor:pointer;" title="${cat.isMinecraft ? tr("Звук моба", "Mob sound") : cat.hasElixir ? tr("Звук высадки", "Deploy sound") : tr("Реплика", "Voice line")}">🔊</span>` : ""}
          </div>
          <div style="margin-top:8px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
            <span class="pill" style="font-weight:800;">${esc(card.emoji ? locType(card) : metaText)}</span>
            ${arenaText ? `<span class="pill" style="font-weight:800;color:var(--text);border-color:var(--subtle-border);background:rgba(255,255,255,0.06);">🏟 ${esc(arenaText)}</span>` : ""}
          </div>
          ${hasScrollInfo ? `<div style="font-size:11px;color:var(--text-muted);margin-top:8px;">↓ ${tr("Листайте вниз для описания и характеристик", "Scroll down for description & stats")}</div>` : ""}
          ${descText ? `<div class="hs-desc-box" style="margin-top:8px;border-color:${rarityHex}44;font-size:13px;">${esc(descText)}</div>` : ""}
          ${
            classicRoles.length > 0
              ? `<div class="classic-roles-box" style="--rc:${rarityHex};">
                  <div class="classic-roles-title">🎭 ${tr("Возможные роли", "Typical Roles")}</div>
                  <div class="classic-roles-chips">${classicRoles.map((rl) => `<span class="classic-role-chip">${esc(rl)}</span>`).join("")}</div>
                </div>`
              : ""
          }
          ${statsHtml}
          ${brawlKitHtml}
          <div class="preview-close-trigger" style="font-size:12.5px;font-weight:600;color:var(--text-sec);margin-top:12px;cursor:pointer;">
            ${hasVoices ? (cat.isMinecraft ? tr("Нажмите на моба для звука • Закрыть", "Tap mob for sound • Close") : cat.hasElixir ? tr("Нажмите на карту для звука • Закрыть", "Tap card for sound • Close") : tr("Нажмите на бойца для фразы • Закрыть", "Tap brawler for voice • Close")) : tr("Нажмите, чтобы закрыть", "Tap to close")}
          </div>
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="${modalCls}" style="${modalStyle}" id="preview-swipe-card">
        ${topTabsHtml}
        ${bodyHtml}
        ${swipeHintHtml}
      </div>
    `;

    const cardBox = modal.querySelector("#preview-swipe-card");
    if (cardBox && enterFromDir !== 0) {
      cardBox.style.transition = "none";
      cardBox.style.transform = `translateX(${enterFromDir * 58}%) rotate(${enterFromDir * 2.5}deg)`;
      cardBox.style.opacity = "0.22";
      void cardBox.offsetWidth;
      requestAnimationFrame(() => {
        cardBox.style.transition = "transform 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease";
        cardBox.style.transform = "translateX(0) rotate(0deg)";
        cardBox.style.opacity = "1";
      });
    }

    if (cardBox && list.length > 1) {
      let startX = 0, startY = 0, startTime = 0, dx = 0, dragging = false, decided = false, blocked = false;
      const onStart = (x, y) => {
        if (swipeLock) return;
        startX = x; startY = y; startTime = performance.now();
        dx = 0; dragging = false; decided = false; blocked = false;
        cardBox.classList.remove("edge-bounce-shake");
      };
      const onMove = (x, y, ev) => {
        if (swipeLock || blocked) return;
        const rawX = x - startX;
        const rawY = y - startY;
        if (!decided) {
          if (Math.hypot(rawX, rawY) < 9) return;
          decided = true;
          if (Math.abs(rawY) > Math.abs(rawX) * 0.9) {
            blocked = true;
            return;
          }
          dragging = true;
          cardBox.style.transition = "none";
        }
        if (!dragging) return;
        if (ev && ev.cancelable) ev.preventDefault();
        dx = rawX;
        const canGoNext = curIdx < list.length - 1;
        const canGoPrev = curIdx > 0;
        const isEdge = (dx < 0 && !canGoNext) || (dx > 0 && !canGoPrev);
        if (isEdge) {
          const damped = Math.sign(dx) * Math.min(34, Math.abs(dx) * 0.22);
          cardBox.style.transform = `translateX(${damped}px)`;
          cardBox.style.opacity = "1";
        } else {
          cardBox.style.transform = `translateX(${dx}px) rotate(${dx * 0.018}deg)`;
          cardBox.style.opacity = String(Math.max(0.55, 1 - Math.abs(dx) / 520));
        }
      };
      const onEnd = () => {
        if (!dragging) return;
        dragging = false;
        suppressClickUntil = performance.now() + 260;
        const dt = Math.max(1, performance.now() - startTime);
        const velocity = Math.abs(dx) / dt;
        const canGoNext = curIdx < list.length - 1;
        const canGoPrev = curIdx > 0;
        const isEdge = (dx < 0 && !canGoNext) || (dx > 0 && !canGoPrev);

        if (isEdge) {
          cardBox.style.transition = "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)";
          cardBox.style.transform = "translateX(0)";
          if (Math.abs(dx) > 14) {
            vibratePattern([18, 36, 18]);
            setTimeout(() => {
              cardBox.style.transition = "";
              cardBox.classList.remove("edge-bounce-shake");
              void cardBox.offsetWidth;
              cardBox.classList.add("edge-bounce-shake");
            }, 130);
          }
          return;
        }

        if (Math.abs(dx) > 68 || (Math.abs(dx) > 28 && velocity > 0.42)) {
          swipeLock = true;
          const step = dx < 0 ? 1 : -1;
          const outDir = dx < 0 ? -1 : 1;
          cardBox.style.transition = "transform 170ms cubic-bezier(0.4, 0, 1, 1), opacity 160ms ease";
          cardBox.style.transform = `translateX(${outDir * 108}%) rotate(${outDir * 5}deg)`;
          cardBox.style.opacity = "0";
          setTimeout(() => {
            curIdx += step;
            activeIdx = -1;
            expandedAbilityIdx = -1;
            stopBrawlerVoice();
            const nextCard = list[curIdx];
            const vInfo = nextCard ? getEffectiveVoiceInfo(nextCard) : null;
            if (vInfo && vInfo.urls.length > 0) {
              playRandomBrawlerVoice(nextCard);
            }
            swipeLock = false;
            drawContent(-outDir);
          }, 165);
        } else {
          cardBox.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease";
          cardBox.style.transform = "translateX(0) rotate(0deg)";
          cardBox.style.opacity = "1";
        }
      };

      cardBox.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      cardBox.addEventListener("touchmove", (e) => {
        if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, e);
      }, { passive: false });
      cardBox.addEventListener("touchend", onEnd);
      cardBox.addEventListener("touchcancel", onEnd);

      let mouseDown = false;
      cardBox.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || e.target.closest("button")) return;
        mouseDown = true;
        onStart(e.clientX, e.clientY);
      });
      const onWinMove = (e) => { if (mouseDown) onMove(e.clientX, e.clientY, e); };
      const onWinUp = () => { if (mouseDown) { mouseDown = false; onEnd(); } };
      modal._cleanupWinDrag?.();
      window.addEventListener("mousemove", onWinMove);
      window.addEventListener("mouseup", onWinUp);
      modal._cleanupWinDrag = () => {
        window.removeEventListener("mousemove", onWinMove);
        window.removeEventListener("mouseup", onWinUp);
      };
      if (!modal._origRemove) {
        modal._origRemove = modal.remove.bind(modal);
        modal.remove = () => {
          modal._cleanupWinDrag?.();
          modal._origRemove();
        };
      }
    }

    modal.querySelectorAll("[data-vidx]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        activeIdx = Number(btn.dataset.vidx);
        drawContent();
      };
    });
    modal.querySelectorAll("[data-btab]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        brawlerTab = Number(btn.dataset.btab);
        expandedAbilityIdx = -1;
        drawContent();
      };
    });
    modal.querySelectorAll("[data-abidx]").forEach((row) => {
      row.onclick = (e) => {
        if (performance.now() < suppressClickUntil) return;
        e.stopPropagation();
        const idx = Number(row.dataset.abidx);
        const ab = tabAbilities[idx];
        if (!ab || !locAbDesc(ab)) return;
        const listEl = modal.querySelector(".abilities-list");
        const prevTop = listEl ? listEl.scrollTop : 0;
        expandedAbilityIdx = expandedAbilityIdx === idx ? -1 : idx;
        drawContent();
        const newListEl = modal.querySelector(".abilities-list");
        if (newListEl) newListEl.scrollTop = prevTop;
      };
    });
    modal.querySelectorAll("[data-herovoice]").forEach((btn) => {
      btn.onclick = (e) => {
        if (performance.now() < suppressClickUntil) return;
        e.stopPropagation();
        const scrollBody = modal.querySelector(".dota-hero-scroll-body");
        const prevScrollTop = scrollBody ? scrollBody.scrollTop : 0;
        const chosen = btn.dataset.herovoice;
        setHeroVoiceLang(card.id, chosen);
        syncDotaGridVoiceBadge(card.id);
        playRandomBrawlerVoice(card);
        drawContent();
        const newScrollBody = modal.querySelector(".dota-hero-scroll-body");
        if (newScrollBody) newScrollBody.scrollTop = prevScrollTop;
      };
    });
    modal.querySelectorAll(".preview-voice-trigger").forEach((el) => {
      el.onclick = (e) => {
        if (performance.now() < suppressClickUntil) return;
        e.stopPropagation();
        playRandomBrawlerVoice(card);
      };
    });
    modal.querySelectorAll(".preview-close-trigger").forEach((el) => {
      el.onclick = () => {
        if (performance.now() < suppressClickUntil) return;
        closeModal();
      };
    });
  };

  modal.onclick = (e) => {
    if (e.target === modal) closeModal();
  };

  if (!appendToOverlay) overlayRoot.innerHTML = "";
  overlayRoot.appendChild(modal);
  drawContent();
}

function openDeckOverlay() {
  state.deckOverlayOpen = true;
  renderDeckOverlay();
}

let activeScrollCleanup = null;

function cleanupDeckScrollHelpers() {
  if (activeScrollCleanup) {
    activeScrollCleanup();
    activeScrollCleanup = null;
  }
}

function smoothScrollToTop(scrollContainer, durationMs = 360) {
  const start = scrollContainer ? scrollContainer.scrollTop : window.scrollY;
  if (start <= 2) return;
  const startTime = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - startTime) / durationMs);
    const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic - быстрый и плавный
    const nextY = start * (1 - eased);
    if (scrollContainer) scrollContainer.scrollTop = nextY;
    else window.scrollTo(0, nextY);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function collectActiveFilterTags(
  poolTab = state.hsPoolTab,
  locGroup = state.classicGroup,
  onMutate,
  crElixirs = state.crElixirFilter,
  crArenas = state.crArenaFilter
) {
  const cat = deckCat();
  const tags = [];
  if (cat.hasElixir) {
    if (crElixirs && crElixirs.size > 0) {
      [...crElixirs]
        .sort((a, b) => (Number(a) || 99) - (Number(b) || 99))
        .forEach((elx) => {
          tags.push({
            id: `crelx_${elx}`,
            label: `${elx} эл.`,
            isElixir: true,
            remove: () => {
              crElixirs.delete(elx);
              onMutate("elixir");
            },
          });
        });
    }
    if (crArenas && crArenas.size > 0) {
      const aMap = getCrArenaMap();
      [...crArenas]
        .sort((a, b) => a - b)
        .forEach((num) => {
          const nm = aMap.get(num) || "";
          tags.push({
            id: `crar_${num}`,
            label: nm ? `🏟 Арена ${num} • ${nm}` : `🏟 Арена ${num}`,
            remove: () => {
              crArenas.delete(num);
              onMutate("arena");
            },
          });
        });
    }
  } else if (cat.isDota) {
    if (state.dotaPoolTab === "items") {
      const dp = state.dotaItemPrice;
      if (dp.min !== "" && dp.min != null) {
        tags.push({
          id: "dip_min",
          label: `🪙 ${tr("От", "Min")} ${dp.min}`,
          remove: () => { dp.min = ""; onMutate("dota_item"); },
        });
      }
      if (dp.max !== "" && dp.max != null) {
        tags.push({
          id: "dip_max",
          label: `🪙 ${tr("До", "Max")} ${dp.max}`,
          remove: () => { dp.max = ""; onMutate("dota_item"); },
        });
      }
    } else {
      const df = state.dotaFilter;
      if (df.attacks.size > 0) {
        [...df.attacks].forEach((atk) => {
          tags.push({
            id: `datk_${atk}`,
            label: atk === "melee" ? tr("⚔️ Ближний бой", "⚔️ Melee") : tr("🏹 Дальний бой", "🏹 Ranged"),
            remove: () => { df.attacks.delete(atk); onMutate("dota"); },
          });
        });
      }
      if (df.roles.size > 0) {
        [...df.roles].sort((a, b) => a.localeCompare(b, "ru")).forEach((role) => {
          tags.push({
            id: `drole_${role}`,
            label: `🎭 ${role}`,
            remove: () => { df.roles.delete(role); onMutate("dota"); },
          });
        });
      }
      if (df.complexities.size > 0) {
        [...df.complexities].sort((a, b) => a - b).forEach((c) => {
          tags.push({
            id: `dcomp_${c}`,
            label: `⭐ ${"★".repeat(c)}${"☆".repeat(3 - c)}`,
            remove: () => { df.complexities.delete(c); onMutate("dota"); },
          });
        });
      }
    }
  } else if (cat.isClassicSpy) {
    if (locGroup) {
      tags.push({
        id: `loc_${locGroup}`,
        label: locGroup,
        remove: () => {
          state.classicGroup = null;
          onMutate("loc");
        },
      });
    }
  } else if (cat.isHearthstone) {
    if (poolTab === "standard") {
      [
        ["types", "t"],
        ["rarities", "r"],
        ["sets", "s"],
        ["classes", "c"],
      ].forEach(([k, pfx]) => {
        state.hsFilter[k].forEach((val) => {
          tags.push({
            id: `${pfx}_${val}`,
            label: val,
            remove: () => {
              state.hsFilter[k].delete(val);
              onMutate();
            },
          });
        });
      });
    } else if (poolTab === "bg") {
      const f = state.bgFilter;
      if (f.tavernOnly && f.tavernCoins.size === 0) {
        tags.push({
          id: "bgtav_all",
          label: "Таверна: все",
          remove: () => {
            f.tavernOnly = false;
            onMutate();
          },
        });
      }
      [...f.tavernCoins].sort((a, b) => a - b).forEach((c) => {
        tags.push({
          id: `bgtav_${c}`,
          label: `Таверна: ${c} монет`,
          remove: () => {
            f.tavernCoins.delete(c);
            f.tavernOnly = f.tavernCoins.size > 0;
            onMutate();
          },
        });
      });
      f.types.forEach((v) => tags.push({ id: `bgt_${v}`, label: v, remove: () => { f.types.delete(v); onMutate(); } }));
      f.races.forEach((v) => tags.push({ id: `bgr_${v}`, label: v, remove: () => { f.races.delete(v); onMutate(); } }));
      [...f.tiers].sort((a, b) => a - b).forEach((v) =>
        tags.push({ id: `bgtier_${v}`, label: `Ур. таверны ${v}`, remove: () => { f.tiers.delete(v); onMutate(); } })
      );
      if (f.atkMin) tags.push({ id: "bgamin", label: `Урон ≥ ${f.atkMin}`, remove: () => { f.atkMin = ""; onMutate(); } });
      if (f.atkMax) tags.push({ id: "bgamax", label: `Урон ≤ ${f.atkMax}`, remove: () => { f.atkMax = ""; onMutate(); } });
      if (f.hpMin) tags.push({ id: "bghmin", label: `ХП ≥ ${f.hpMin}`, remove: () => { f.hpMin = ""; onMutate(); } });
      if (f.hpMax) tags.push({ id: "bghmax", label: `ХП ≤ ${f.hpMax}`, remove: () => { f.hpMax = ""; onMutate(); } });
    } else if (poolTab === "heroes") {
      [...state.heroArmorFilter].sort((a, b) => a - b).forEach((a) => {
        tags.push({
          id: `ha_${a}`,
          label: `🛡️ Броня: ${a}`,
          remove: () => {
            state.heroArmorFilter.delete(a);
            onMutate();
          },
        });
      });
    }
  }
  return tags;
}

function renderActiveFiltersStripHtml(tags, stripId) {
  if (!tags || tags.length === 0) return "";
  return `
    <div class="active-filters-strip" id="${stripId}">
      ${tags
        .map(
          (t, i) => `
        <button class="active-filter-chip" data-rfidx="${i}">
          ${t.isElixir ? ELIXIR_ICON_HTML : ""}<span>${esc(t.label)}</span>
          <span class="afc-x">✕</span>
        </button>
      `
        )
        .join("")}
    </div>
  `;
}

function bindActiveFiltersStrip(stripId, tags) {
  const el = document.getElementById(stripId);
  if (!el) return;
  el.onclick = (e) => {
    const btn = e.target.closest("[data-rfidx]");
    if (!btn) return;
    const tag = tags[Number(btn.dataset.rfidx)];
    if (tag) tag.remove();
  };
}

function mountDeckScrollHelpers({ scrollContainer, hostParent, tags = [], requireConfirm = false, insideModal = false }) {
  cleanupDeckScrollHelpers();
  const fab = document.createElement("button");
  fab.className = "scroll-top-fab";
  fab.textContent = "↑";
  if (insideModal) {
    fab.style.position = "absolute";
    fab.style.right = "12px";
    fab.style.bottom = "12px";
  }
  hostParent.appendChild(fab);

  let corner = null;
  let expanded = true;
  if (tags.length > 0) {
    corner = document.createElement("div");
    corner.className = "floating-filters-corner";
    if (insideModal) {
      corner.style.position = "absolute";
      corner.style.left = "12px";
      corner.style.bottom = "12px";
    }
    const drawCorner = () => {
      const shown = expanded ? tags.slice(0, 5) : [];
      corner.innerHTML = `
        <div class="floating-filters-title" data-fc-toggle="1">Фильтры (${tags.length}) ${expanded ? "▾" : "▸"}</div>
        ${shown
          .map(
            (t, i) => `
          <div class="floating-filter-pill" data-fc-idx="${i}">
            <span style="display:inline-flex;align-items:center;gap:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${t.isElixir ? ELIXIR_ICON_HTML : ""}${esc(t.label)}</span>
            <span class="afc-x">✕</span>
          </div>
        `
          )
          .join("")}
        ${expanded && tags.length > 5 ? `<div style="font-size:10px;color:var(--text-muted);">и ещё ${tags.length - 5}...</div>` : ""}
      `;
    };
    drawCorner();
    corner.onclick = (e) => {
      if (e.target.closest("[data-fc-toggle]")) {
        expanded = !expanded;
        drawCorner();
        return;
      }
      const pill = e.target.closest("[data-fc-idx]");
      if (pill) {
        const tag = tags[Number(pill.dataset.fcIdx)];
        if (tag) tag.remove();
      }
    };
    hostParent.appendChild(corner);
  }

  let armed = false;
  let armTimer = null;
  const resetArm = () => {
    armed = false;
    if (armTimer) { clearTimeout(armTimer); armTimer = null; }
    fab.classList.remove("armed");
    fab.textContent = "↑";
  };

  fab.onclick = (e) => {
    e.stopPropagation();
    if (requireConfirm && !armed) {
      armed = true;
      fab.classList.add("armed");
      fab.textContent = "↑ Наверх?";
      armTimer = setTimeout(resetArm, 2000);
      return;
    }
    resetArm();
    smoothScrollToTop(scrollContainer, 360);
  };

  const target = scrollContainer || window;
  const onScroll = () => {
    const y = scrollContainer ? scrollContainer.scrollTop : window.scrollY;
    const show = y > 240;
    fab.classList.toggle("visible", show);
    if (!show && armed) resetArm();
    if (corner) corner.classList.toggle("visible", y > 170);
  };
  target.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  activeScrollCleanup = () => {
    target.removeEventListener("scroll", onScroll);
    resetArm();
    fab.remove();
    if (corner) corner.remove();
  };
}

function renderDeckOverlay(scrollToTopAfter = false, prevScrollY = 0) {
  if (!state.deckOverlayOpen) {
    cleanupDeckScrollHelpers();
    overlayRoot.innerHTML = "";
    return;
  }
  const cat = deckCat();
  const isDotaItems = cat.isDota && state.dotaPoolTab === "items";
  const activeSortModes = isDotaItems ? DOTA_ITEM_SORT_MODES : cat.sortModes;
  const total = deckCardsForCat(cat, state.hsPoolTab, state.dotaPoolTab).length;
  if (!cat.isHearthstone && !activeSortModes.some((m) => m.id === state.deckSort)) state.deckSort = "name";
  const list = getSortedDeckCards(state.deckSearch, state.deckSort, state.hsFilter, state.hsPoolTab);
  const rerenderOverlayTop = () => {
    const sc = document.getElementById("deck-overlay-scroll");
    const y = sc ? sc.scrollTop : 0;
    renderDeckOverlay(true, y);
  };
  const activeTags = collectActiveFilterTags(state.hsPoolTab, state.classicGroup, rerenderOverlayTop, state.crElixirFilter, state.crArenaFilter);
  const hsFilterBar = cat.isClassicSpy
    ? renderClassicCatBarHtml("ov-locg-bar", state.classicGroup)
    : cat.isMinecraft
      ? `${renderMcTabBarHtml("ov-mctab-bar", state.mcTab)}${renderSortButtonsHtml(cat.sortModes, state.deckSort, "ovsort")}`
      : cat.isDota
        ? isDotaItems
          ? `${renderDotaItemCatBarHtml("ov-dicat-bar", state.dotaItemCat)}${renderSortButtonsHtml(DOTA_ITEM_SORT_MODES, state.deckSort, "ovsort")}`
          : `${renderDotaAttrBarHtml("ov-dattr-bar", state.dotaAttr)}${renderSortButtonsHtml(cat.sortModes, state.deckSort, "ovsort")}`
        : !cat.isHearthstone
        ? renderSortButtonsHtml(cat.sortModes, state.deckSort, "ovsort")
        : state.hsPoolTab === "bg"
          ? renderBgFilterBarHtml("ov-bgf-bar")
          : state.hsPoolTab === "heroes"
            ? renderHeroFilterBarHtml("ov-hf-bar")
            : renderHsFilterBarHtml(state.hsFilter, "ov-hsf-bar");
  const countWord =
    cat.isHearthstone && state.hsPoolTab === "heroes"
      ? tr("героев", "heroes")
      : isDotaItems
        ? tr("предметов", "items")
        : catItemWord(cat);
  const searchPh = isDotaItems ? tr("Поиск предмета...", "Search item...") : catSearchPh(cat);

  let ovHost = document.getElementById("deck-overlay-host");
  if (!ovHost) {
    ovHost = document.createElement("div");
    ovHost.id = "deck-overlay-host";
    overlayRoot.prepend(ovHost);
  }
  ovHost.innerHTML = `
    <div class="overlay-screen" id="deck-overlay-scroll">
      <div class="app-shell">
        <div class="screen">
          <div class="topbar">
            <button class="back-btn" id="deck-overlay-back">←</button>
            <div>
              <div class="topbar-sub" id="deck-overlay-count">${list.length} ${tr("из", "of")} ${total} ${countWord}</div>
              <div class="topbar-title">${state.category === "mix" ? `🧩 ${tr("Микс", "Mix")} • ${esc(cat.title)}` : esc(catDeckTitle(cat))}</div>
            </div>
          </div>
          ${renderMixCatFilterBarHtml("mix-ov-bar")}
          ${cat.isHearthstone ? renderHsSubTabsHtml("ov-hstab-bar") : ""}
          ${cat.isDota ? renderDotaSubTabsHtml("ov-dtab-bar", state.dotaPoolTab) : ""}
          ${
            cat.hasElixir
              ? `<div class="search-filter-row"><input class="input" id="deck-overlay-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderCrFilterBtnHtml("ov-cr-filter-btn", state.crElixirFilter, state.crArenaFilter, state.crFilterOpen)}</div>`
              : cat.isHearthstone
                ? `<div class="search-filter-row"><input class="input" id="deck-overlay-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderHsFilterToggleBtnHtml("ov-hs-filter-btn", state.hsPoolTab, state.hsFilterOpen)}</div>`
                : cat.isDota && !isDotaItems
                  ? `<div class="search-filter-row"><input class="input" id="deck-overlay-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderDotaFilterBtnHtml("ov-dota-filter-btn", state.dotaFilter, state.dotaFilterOpen)}</div>`
                  : cat.isDota && isDotaItems
                    ? `<div class="search-filter-row"><input class="input" id="deck-overlay-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderDotaItemPriceBtnHtml("ov-dota-price-btn", state.dotaItemPrice)}</div>`
                    : `<input class="input" id="deck-overlay-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />`
          }
          ${cat.hasElixir && state.crFilterOpen ? renderCrFilterDrawerHtml("ov-crf-bar", state.crElixirFilter, state.crArenaFilter) : ""}
          ${cat.isDota && !isDotaItems && state.dotaFilterOpen ? renderDotaFilterDrawerHtml("ov-df-bar", state.dotaFilter) : ""}
          ${
            cat.isHearthstone
              ? state.hsFilterOpen
                ? `<div class="hs-filter-drawer"><div style="font-size:11px;font-weight:800;letter-spacing:0.9px;text-transform:uppercase;color:var(--gold);">🎛 ${tr("Фильтры Hearthstone", "Hearthstone Filters")}</div>${hsFilterBar}</div>`
                : ""
              : hsFilterBar
          }
          ${renderActiveFiltersStripHtml(activeTags, "ov-active-filters")}
          ${
            list.length === 0
              ? `<div id="ov-empty" style="text-align:center;color:var(--gold);font-weight:700;padding:48px 16px;">${tr("Нет карт по вашим фильтрам", "No cards match your filters")}</div>`
              : ""
          }
          <div class="deck-grid ${cat.isHearthstone ? "hs-grid" : ""}" id="deck-overlay-grid"></div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("deck-overlay-back").onclick = () => {
    cleanupDeckScrollHelpers();
    state.deckOverlayOpen = false;
    state.deckSearch = "";
    overlayRoot.innerHTML = "";
  };

  bindActiveFiltersStrip("ov-active-filters", activeTags);
  const scrollEl = document.getElementById("deck-overlay-scroll");
  const gridEl = document.getElementById("deck-overlay-grid");
  let currentOverlayList = list;
  mountSmartDeckGrid(gridEl, currentOverlayList, scrollEl);
  mountDeckScrollHelpers({ scrollContainer: scrollEl, hostParent: scrollEl, tags: activeTags, requireConfirm: false });
  if (scrollToTopAfter && scrollEl && prevScrollY > 2) {
    scrollEl.scrollTop = prevScrollY;
    smoothScrollToTop(scrollEl, 340);
  }
  const countEl = document.getElementById("deck-overlay-count");
  const applyOverlayUpdate = () => {
    const sorted = getSortedDeckCards(state.deckSearch, state.deckSort, state.hsFilter, state.hsPoolTab);
    currentOverlayList = sorted;
    if (countEl) countEl.textContent = `${sorted.length} из ${total} ${countWord}`;
    const existingEmpty = document.getElementById("ov-empty");
    if (sorted.length === 0 && !existingEmpty) {
      const div = document.createElement("div");
      div.id = "ov-empty";
      div.style.cssText = "text-align:center;color:var(--gold);font-weight:700;padding:48px 16px;";
      div.textContent = "Нет карт по вашим фильтрам";
      gridEl.parentElement.insertBefore(div, gridEl);
    } else if (sorted.length > 0 && existingEmpty) {
      existingEmpty.remove();
    }
    flipReorderDeckGrid(gridEl, sorted, state.deckSort, scrollEl);
  };

  document.getElementById("deck-overlay-search").oninput = (e) => {
    state.deckSearch = e.target.value;
    applyOverlayUpdate();
  };
  bindMixCatFilterBar("mix-ov-bar", () => renderDeckOverlay());

  if (cat.isClassicSpy) {
    const locBar = document.getElementById("ov-locg-bar");
    if (locBar) {
      locBar.onclick = (e) => {
        const btn = e.target.closest("[data-locg]");
        if (!btn) return;
        const g = btn.dataset.locg || null;
        state.classicGroup = state.classicGroup === g ? null : g;
        renderDeckOverlay();
      };
    }
  } else if (cat.isMinecraft) {
    const mcBar = document.getElementById("ov-mctab-bar");
    if (mcBar) {
      requestAnimationFrame(() => syncSegSlider(mcBar, false));
      mcBar.onclick = (e) => {
        const btn = e.target.closest("[data-mctab]");
        if (!btn) return;
        state.mcTab = btn.dataset.mctab;
        mcBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.mctab === state.mcTab));
        syncSegSlider(mcBar, true);
        applyOverlayUpdate();
      };
    }
    const ovSortBar = document.getElementById("ovsort-bar");
    if (ovSortBar) {
      requestAnimationFrame(() => syncSegSlider(ovSortBar, false));
      ovSortBar.onclick = (e) => {
        const btn = e.target.closest("[data-ovsort]");
        if (!btn) return;
        state.deckSort = btn.dataset.ovsort;
        ovSortBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.ovsort === state.deckSort));
        syncSegSlider(ovSortBar, true);
        applyOverlayUpdate();
      };
    }
  } else if (cat.isDota) {
    const ovDtab = document.getElementById("ov-dtab-bar");
    if (ovDtab) {
      ovDtab.onclick = (e) => {
        const btn = e.target.closest("[data-dtab]");
        if (!btn) return;
        state.dotaPoolTab = btn.dataset.dtab;
        state.deckSort = "name";
        renderDeckOverlay();
      };
    }
    const ovDotaPriceBtn = document.getElementById("ov-dota-price-btn");
    if (ovDotaPriceBtn) {
      ovDotaPriceBtn.onclick = () => {
        openDotaItemPriceModal(state.dotaItemPrice, (reset) => (reset ? rerenderOverlayTop() : renderDeckOverlay()));
      };
    }
    const ovDicatBar = document.getElementById("ov-dicat-bar");
    if (ovDicatBar) {
      requestAnimationFrame(() => syncSegSlider(ovDicatBar, false));
      ovDicatBar.onclick = (e) => {
        const btn = e.target.closest("[data-dicat]");
        if (!btn) return;
        state.dotaItemCat = btn.dataset.dicat;
        ovDicatBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dicat === state.dotaItemCat));
        syncSegSlider(ovDicatBar, true);
        applyOverlayUpdate();
      };
    }
    const dAttrBar = document.getElementById("ov-dattr-bar");
    if (dAttrBar) {
      requestAnimationFrame(() => syncSegSlider(dAttrBar, false));
      dAttrBar.onclick = (e) => {
        const btn = e.target.closest("[data-dattr]");
        if (!btn) return;
        state.dotaAttr = btn.dataset.dattr;
        dAttrBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dattr === state.dotaAttr));
        syncSegSlider(dAttrBar, true);
        applyOverlayUpdate();
      };
    }
    const ovSortBar = document.getElementById("ovsort-bar");
    if (ovSortBar) {
      requestAnimationFrame(() => syncSegSlider(ovSortBar, false));
      ovSortBar.onclick = (e) => {
        const btn = e.target.closest("[data-ovsort]");
        if (!btn) return;
        state.deckSort = btn.dataset.ovsort;
        ovSortBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.ovsort === state.deckSort));
        syncSegSlider(ovSortBar, true);
        applyOverlayUpdate();
      };
    }
    const ovDotaBtn = document.getElementById("ov-dota-filter-btn");
    if (ovDotaBtn) {
      ovDotaBtn.onclick = () => {
        state.dotaFilterOpen = !state.dotaFilterOpen;
        renderDeckOverlay();
      };
    }
    const ovDfBar = document.getElementById("ov-df-bar");
    if (ovDfBar) {
      ovDfBar.onclick = (e) => {
        const btn = e.target.closest("[data-df]");
        if (!btn) return;
        const g = btn.dataset.df;
        if (g === "all") {
          state.dotaFilter.attacks.clear();
          state.dotaFilter.roles.clear();
          state.dotaFilter.complexities.clear();
          rerenderOverlayTop();
        } else {
          openDotaFilterModal(state.dotaFilter, (reset) => (reset ? rerenderOverlayTop() : renderDeckOverlay()), g);
        }
      };
    }
  } else if (cat.isHearthstone) {
    const ovHsToggle = document.getElementById("ov-hs-filter-btn");
    if (ovHsToggle) {
      ovHsToggle.onclick = () => {
        state.hsFilterOpen = !state.hsFilterOpen;
        renderDeckOverlay();
      };
    }
    document.getElementById("ov-hstab-bar").onclick = (e) => {
      const btn = e.target.closest("[data-hstab]");
      if (!btn) return;
      state.hsPoolTab = btn.dataset.hstab;
      renderDeckOverlay();
    };
    const hsfBar = document.getElementById("ov-hsf-bar");
    if (hsfBar) {
      hsfBar.onclick = (e) => {
        const btn = e.target.closest("[data-hsf]");
        if (!btn) return;
        if (btn.dataset.hsf === "all") {
          resetHsFilter();
          rerenderOverlayTop();
        } else {
          openHsFilterModal(btn.dataset.hsf, state.hsFilter, () => renderDeckOverlay());
        }
      };
    }
    const bgfBar = document.getElementById("ov-bgf-bar");
    if (bgfBar) {
      bgfBar.onclick = (e) => {
        const btn = e.target.closest("[data-bgf]");
        if (!btn) return;
        const g = btn.dataset.bgf;
        if (g === "all") { resetBgFilter(); rerenderOverlayTop(); }
        else if (g === "power") openBgPowerModal(() => renderDeckOverlay());
        else if (g === "tavern") openBgTavernModal(() => renderDeckOverlay());
        else openBgFilterModal(g, () => renderDeckOverlay());
      };
    }
    const hfBar = document.getElementById("ov-hf-bar");
    if (hfBar) {
      hfBar.onclick = (e) => {
        const btn = e.target.closest("[data-hf]");
        if (!btn) return;
        if (btn.dataset.hf === "all") { state.heroArmorFilter.clear(); rerenderOverlayTop(); }
        else openHeroArmorModal(() => renderDeckOverlay());
      };
    }
  } else {
    const ovSortBar = document.getElementById("ovsort-bar");
    if (ovSortBar) {
      requestAnimationFrame(() => syncSegSlider(ovSortBar, false));
      ovSortBar.onclick = (e) => {
        const btn = e.target.closest("[data-ovsort]");
        if (!btn) return;
        state.deckSort = btn.dataset.ovsort;
        ovSortBar.querySelectorAll(".seg-btn").forEach((b) =>
          b.classList.toggle("active", b.dataset.ovsort === state.deckSort)
        );
        syncSegSlider(ovSortBar, true);
        applyOverlayUpdate();
      };
    }
    const ovCrBtn = document.getElementById("ov-cr-filter-btn");
    if (ovCrBtn) {
      ovCrBtn.onclick = () => {
        state.crFilterOpen = !state.crFilterOpen;
        renderDeckOverlay();
      };
    }
    const ovCrfBar = document.getElementById("ov-crf-bar");
    if (ovCrfBar) {
      ovCrfBar.onclick = (e) => {
        const btn = e.target.closest("[data-crf]");
        if (!btn) return;
        const g = btn.dataset.crf;
        if (g === "all") {
          state.crElixirFilter.clear();
          state.crArenaFilter.clear();
          rerenderOverlayTop();
        } else {
          openCrFilterModal(state.crElixirFilter, state.crArenaFilter, (reset) => (reset ? rerenderOverlayTop() : renderDeckOverlay()), g);
        }
      };
    }
  }

  gridEl.onclick = (e) => {
    const item = e.target.closest(".deck-item");
    if (!item) return;
    const idx = currentOverlayList.findIndex((c) => c.id === item.dataset.cardId);
    const card = idx >= 0 ? currentOverlayList[idx] : findCardById(item.dataset.cardId);
    if (card) showCardPreviewModal(card, true, currentOverlayList, idx);
  };
}

function openSpyGuessModal() {
  const room = state.onlineRoom;
  let query = "";
  let sortMode = "name";
  let guessTab = state.hsPoolTab || "standard";
  let guessLocGroup = null;
  let guessMcTab = "all";
  let guessDotaTab = state.dotaPoolTab || "heroes";
  let guessDotaItemCat = "all";
  const guessDotaItemPrice = { min: "", max: "" };
  let guessDotaAttr = "all";
  let guessDotaFilterOpen = false;
  const guessDotaFilter = { attacks: new Set(), roles: new Set(), complexities: new Set() };
  let guessHsFilterOpen = false;
  let guessCrFilterOpen = false;
  const guessCrElixirs = new Set();
  const guessCrArenas = new Set();
  let pendingConfirmId = "";

  const drawGuessModal = (scrollToTopAfter = false, prevY = 0) => {
    const cat = deckCat();
    const roomHsPools = cat.isHearthstone && Array.isArray(room?.hsPools) && room.hsPools.length > 0 ? room.hsPools : ["standard", "bg", "heroes"];
    const roomDotaPools = cat.isDota && Array.isArray(room?.dotaPools) && room.dotaPools.length > 0 ? room.dotaPools : ["heroes", "items"];
    if (cat.isHearthstone && !roomHsPools.includes(guessTab)) guessTab = roomHsPools[0];
    if (cat.isDota && !roomDotaPools.includes(guessDotaTab)) guessDotaTab = roomDotaPools[0];
    const isGuessDotaItems = cat.isDota && guessDotaTab === "items";
    const gSortModes = isGuessDotaItems ? DOTA_ITEM_SORT_MODES : cat.sortModes;
    if (!cat.isHearthstone && !gSortModes.some((m) => m.id === sortMode)) sortMode = "name";
    const initialList = getSortedDeckCards(query, sortMode, state.hsFilter, guessTab, guessLocGroup, guessCrElixirs, guessCrArenas, guessMcTab, guessDotaAttr, guessDotaFilter, guessDotaTab, guessDotaItemCat, guessDotaItemPrice);
    const guessHsBar =
      guessTab === "bg"
        ? renderBgFilterBarHtml("gbgf-bar")
        : guessTab === "heroes"
          ? renderHeroFilterBarHtml("ghf-bar")
          : renderHsFilterBarHtml(state.hsFilter, "ghsf-bar");
    const gSearchPh = isGuessDotaItems ? tr("Поиск предмета...", "Search item...") : catSearchPh(cat);
    let gHost = document.getElementById("spy-guess-host");
    if (!gHost) {
      gHost = document.createElement("div");
      gHost.id = "spy-guess-host";
      overlayRoot.prepend(gHost);
    }
    gHost.innerHTML = `
      <div class="modal-backdrop" id="guess-backdrop">
        <div class="glass-card" id="guess-card-host" style="position:relative;width:min(94vw,440px);height:84dvh;display:flex;flex-direction:column;border-color:rgba(229,57,53,0.55);margin:0;padding:14px;">
          <div class="row-between" style="margin-bottom:8px;">
            <div style="font-size:18px;font-weight:700;color:var(--gold);">${cat.isClassicSpy ? tr("Угадать локацию", "Guess Location") : cat.id === "gibdd" ? tr("Угадать знак", "Guess Road Sign") : cat.isMinecraft ? tr("Угадать моба", "Guess Mob") : cat.isDota ? tr("Угадать героя / предмет", "Guess Hero / Item") : cat.isHearthstone ? tr("Угадать карту / героя", "Guess Card / Hero") : cat.hasElixir ? tr("Угадать карту", "Guess Card") : tr("Угадать персонажа", "Guess Brawler")}</div>
            <button class="back-btn" id="guess-close" style="width:34px;height:34px;font-size:16px;">✕</button>
          </div>
          ${renderMixCatFilterBarHtml("mix-guess-bar")}
          ${
            cat.isHearthstone && roomHsPools.length > 1
              ? `<div class="segmented" style="margin-bottom:8px;" id="gtab-bar">
                  ${roomHsPools.includes("standard") ? `<button class="seg-btn ${guessTab === "standard" ? "active" : ""}" data-gtab="standard" style="font-size:11px;padding:0 4px;">1 vs 1</button>` : ""}
                  ${roomHsPools.includes("bg") ? `<button class="seg-btn ${guessTab === "bg" ? "active" : ""}" data-gtab="bg" style="font-size:11px;padding:0 4px;">${tr("Поля сражений", "Battlegrounds")}</button>` : ""}
                  ${roomHsPools.includes("heroes") ? `<button class="seg-btn ${guessTab === "heroes" ? "active" : ""}" data-gtab="heroes" style="font-size:11px;padding:0 4px;">${tr("Герои", "Heroes")}</button>` : ""}
                </div>`
              : cat.isDota && roomDotaPools.length > 1
                ? renderDotaSubTabsHtml("gdtab-bar", guessDotaTab)
                : ""
          }
          ${
            cat.hasElixir
              ? `<div class="search-filter-row"><input class="input" id="guess-search" placeholder="${esc(gSearchPh)}" value="${esc(query)}" style="height:44px;margin-bottom:0;" />${renderCrFilterBtnHtml("guess-cr-filter-btn", guessCrElixirs, guessCrArenas, guessCrFilterOpen)}</div>`
              : cat.isHearthstone
                ? `<div class="search-filter-row"><input class="input" id="guess-search" placeholder="${esc(gSearchPh)}" value="${esc(query)}" style="height:44px;margin-bottom:0;" />${renderHsFilterToggleBtnHtml("guess-hs-filter-btn", guessTab, guessHsFilterOpen)}</div>`
                : cat.isDota && !isGuessDotaItems
                  ? `<div class="search-filter-row"><input class="input" id="guess-search" placeholder="${esc(gSearchPh)}" value="${esc(query)}" style="height:44px;margin-bottom:0;" />${renderDotaFilterBtnHtml("guess-dota-filter-btn", guessDotaFilter, guessDotaFilterOpen)}</div>`
                  : cat.isDota && isGuessDotaItems
                    ? `<div class="search-filter-row"><input class="input" id="guess-search" placeholder="${esc(gSearchPh)}" value="${esc(query)}" style="height:44px;margin-bottom:0;" />${renderDotaItemPriceBtnHtml("guess-dota-price-btn", guessDotaItemPrice)}</div>`
                    : `<input class="input" id="guess-search" placeholder="${esc(gSearchPh)}" value="${esc(query)}" style="height:44px;margin-bottom:0;" />`
          }
          ${cat.hasElixir && guessCrFilterOpen ? renderCrFilterDrawerHtml("gcrf-bar", guessCrElixirs, guessCrArenas) : ""}
          ${cat.isDota && !isGuessDotaItems && guessDotaFilterOpen ? renderDotaFilterDrawerHtml("gdf-bar", guessDotaFilter) : ""}
          ${
            cat.isClassicSpy
              ? renderClassicCatBarHtml("glocg-bar", guessLocGroup)
              : cat.isMinecraft
                ? `${renderMcTabBarHtml("gmctab-bar", guessMcTab)}${renderSortButtonsHtml(cat.sortModes, sortMode, "gsort")}`
                : cat.isDota
                  ? isGuessDotaItems
                    ? `${renderDotaItemCatBarHtml("gdicat-bar", guessDotaItemCat)}${renderSortButtonsHtml(DOTA_ITEM_SORT_MODES, sortMode, "gsort")}`
                    : `${renderDotaAttrBarHtml("gdattr-bar", guessDotaAttr)}${renderSortButtonsHtml(cat.sortModes, sortMode, "gsort")}`
                  : cat.isHearthstone
                  ? guessHsFilterOpen
                    ? `<div class="hs-filter-drawer">${guessHsBar}</div>`
                    : ""
                  : renderSortButtonsHtml(cat.sortModes, sortMode, "gsort")
          }
          <div style="overflow-y:auto;flex:1;margin-top:8px;" id="guess-scroll">
            <div class="deck-grid ${cat.isHearthstone ? "hs-grid" : ""}" id="guess-grid" style="margin-top:0;gap:8px;"></div>
          </div>
        </div>
      </div>
    `;

    const closeGuess = () => {
      cleanupDeckScrollHelpers();
      overlayRoot.innerHTML = "";
    };
    document.getElementById("guess-close").onclick = closeGuess;
    document.getElementById("guess-backdrop").onclick = (e) => {
      if (e.target.id === "guess-backdrop") closeGuess();
    };
    bindMixCatFilterBar("mix-guess-bar", () => {
      query = "";
      sortMode = "name";
      guessLocGroup = null;
      guessCrFilterOpen = false;
      guessHsFilterOpen = false;
      guessDotaFilterOpen = false;
      drawGuessModal();
    });

    const scrollEl = document.getElementById("guess-scroll");
    const gridEl = document.getElementById("guess-grid");
    const cardHost = document.getElementById("guess-card-host");
    mountSmartDeckGrid(gridEl, initialList, scrollEl);
    const guessTags = [];
    if (cat.isClassicSpy && guessLocGroup) {
      guessTags.push({ id: `gloc_${guessLocGroup}`, label: guessLocGroup, remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessLocGroup = null; drawGuessModal(true, y); } });
    }
    if (cat.hasElixir && guessCrElixirs.size > 0) {
      [...guessCrElixirs].sort((a, b) => (Number(a) || 99) - (Number(b) || 99)).forEach((elx) => {
        guessTags.push({
          id: `gcrelx_${elx}`,
          label: `${elx} эл.`,
          isElixir: true,
          remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessCrElixirs.delete(elx); drawGuessModal(true, y); },
        });
      });
    }
    if (cat.hasElixir && guessCrArenas.size > 0) {
      const aMap = getCrArenaMap();
      [...guessCrArenas].sort((a, b) => a - b).forEach((num) => {
        const nm = aMap.get(num) || "";
        guessTags.push({
          id: `gcrar_${num}`,
          label: nm ? `🏟 Арена ${num} • ${nm}` : `🏟 Арена ${num}`,
          remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessCrArenas.delete(num); drawGuessModal(true, y); },
        });
      });
    }
    if (cat.isDota) {
      if (isGuessDotaItems) {
        if (guessDotaItemPrice.min !== "") {
          guessTags.push({
            id: "gdip_min",
            label: `🪙 ${tr("От", "Min")} ${guessDotaItemPrice.min}`,
            remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessDotaItemPrice.min = ""; drawGuessModal(true, y); },
          });
        }
        if (guessDotaItemPrice.max !== "") {
          guessTags.push({
            id: "gdip_max",
            label: `🪙 ${tr("До", "Max")} ${guessDotaItemPrice.max}`,
            remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessDotaItemPrice.max = ""; drawGuessModal(true, y); },
          });
        }
      } else {
        [...guessDotaFilter.attacks].forEach((atk) => {
          guessTags.push({
            id: `gdatk_${atk}`,
            label: atk === "melee" ? tr("⚔️ Ближний бой", "⚔️ Melee") : tr("🏹 Дальний бой", "🏹 Ranged"),
            remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessDotaFilter.attacks.delete(atk); drawGuessModal(true, y); },
          });
        });
        [...guessDotaFilter.roles].sort((a, b) => a.localeCompare(b, "ru")).forEach((role) => {
          guessTags.push({
            id: `gdrole_${role}`,
            label: `🎭 ${role}`,
            remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessDotaFilter.roles.delete(role); drawGuessModal(true, y); },
          });
        });
        [...guessDotaFilter.complexities].sort((a, b) => a - b).forEach((c) => {
          guessTags.push({
            id: `gdcomp_${c}`,
            label: `⭐ ${"★".repeat(c)}${"☆".repeat(3 - c)}`,
            remove: () => { const y = scrollEl ? scrollEl.scrollTop : 0; guessDotaFilter.complexities.delete(c); drawGuessModal(true, y); },
          });
        });
      }
    }
    mountDeckScrollHelpers({ scrollContainer: scrollEl, hostParent: cardHost, tags: guessTags, requireConfirm: false, insideModal: true });
    if (scrollToTopAfter && scrollEl && prevY > 2) {
      scrollEl.scrollTop = prevY;
      smoothScrollToTop(scrollEl, 340);
    }
    const applyGuessUpdate = () => {
      const sorted = getSortedDeckCards(query, sortMode, state.hsFilter, guessTab, guessLocGroup, guessCrElixirs, guessCrArenas, guessMcTab, guessDotaAttr, guessDotaFilter, guessDotaTab, guessDotaItemCat, guessDotaItemPrice);
      flipReorderDeckGrid(gridEl, sorted, sortMode, scrollEl);
    };
    const gDotaPriceBtn = document.getElementById("guess-dota-price-btn");
    if (gDotaPriceBtn) {
      gDotaPriceBtn.onclick = () => {
        const y = scrollEl ? scrollEl.scrollTop : 0;
        openDotaItemPriceModal(guessDotaItemPrice, (reset) => drawGuessModal(reset, y));
      };
    }
    const gdTabBar = document.getElementById("gdtab-bar");
    if (gdTabBar) {
      gdTabBar.onclick = (e) => {
        const btn = e.target.closest("[data-dtab]");
        if (!btn) return;
        guessDotaTab = btn.dataset.dtab;
        sortMode = "name";
        drawGuessModal();
      };
    }
    const gdicatBar = document.getElementById("gdicat-bar");
    if (gdicatBar) {
      requestAnimationFrame(() => syncSegSlider(gdicatBar, false));
      gdicatBar.onclick = (e) => {
        const btn = e.target.closest("[data-dicat]");
        if (!btn) return;
        guessDotaItemCat = btn.dataset.dicat;
        gdicatBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dicat === guessDotaItemCat));
        syncSegSlider(gdicatBar, true);
        applyGuessUpdate();
      };
    }
    const gDotaBtn = document.getElementById("guess-dota-filter-btn");
    if (gDotaBtn) {
      gDotaBtn.onclick = () => {
        guessDotaFilterOpen = !guessDotaFilterOpen;
        drawGuessModal();
      };
    }
    const gDfBar = document.getElementById("gdf-bar");
    if (gDfBar) {
      gDfBar.onclick = (e) => {
        const btn = e.target.closest("[data-df]");
        if (!btn) return;
        const g = btn.dataset.df;
        const y = scrollEl ? scrollEl.scrollTop : 0;
        if (g === "all") {
          guessDotaFilter.attacks.clear();
          guessDotaFilter.roles.clear();
          guessDotaFilter.complexities.clear();
          drawGuessModal(true, y);
        } else {
          openDotaFilterModal(guessDotaFilter, (reset) => drawGuessModal(reset, y), g);
        }
      };
    }
    const gdAttrBar = document.getElementById("gdattr-bar");
    if (gdAttrBar) {
      requestAnimationFrame(() => syncSegSlider(gdAttrBar, false));
      gdAttrBar.onclick = (e) => {
        const btn = e.target.closest("[data-dattr]");
        if (!btn) return;
        guessDotaAttr = btn.dataset.dattr;
        gdAttrBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dattr === guessDotaAttr));
        syncSegSlider(gdAttrBar, true);
        applyGuessUpdate();
      };
    }
    const gCrBtn = document.getElementById("guess-cr-filter-btn");
    if (gCrBtn) {
      gCrBtn.onclick = () => {
        guessCrFilterOpen = !guessCrFilterOpen;
        drawGuessModal();
      };
    }
    const gCrfBar = document.getElementById("gcrf-bar");
    if (gCrfBar) {
      gCrfBar.onclick = (e) => {
        const btn = e.target.closest("[data-crf]");
        if (!btn) return;
        const g = btn.dataset.crf;
        const y = scrollEl ? scrollEl.scrollTop : 0;
        if (g === "all") {
          guessCrElixirs.clear();
          guessCrArenas.clear();
          drawGuessModal(true, y);
        } else {
          openCrFilterModal(guessCrElixirs, guessCrArenas, (reset) => drawGuessModal(reset, y), g);
        }
      };
    }
    const gmcBar = document.getElementById("gmctab-bar");
    if (gmcBar) {
      requestAnimationFrame(() => syncSegSlider(gmcBar, false));
      gmcBar.onclick = (e) => {
        const btn = e.target.closest("[data-mctab]");
        if (!btn) return;
        guessMcTab = btn.dataset.mctab;
        gmcBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.mctab === guessMcTab));
        syncSegSlider(gmcBar, true);
        applyGuessUpdate();
      };
    }

    const glocBar = document.getElementById("glocg-bar");
    if (glocBar) {
      glocBar.onclick = (e) => {
        const btn = e.target.closest("[data-locg]");
        if (!btn) return;
        const g = btn.dataset.locg || null;
        guessLocGroup = guessLocGroup === g ? null : g;
        drawGuessModal();
      };
    }

    document.getElementById("guess-search").oninput = (e) => {
      query = e.target.value;
      applyGuessUpdate();
    };

    const gtabBar = document.getElementById("gtab-bar");
    if (gtabBar) {
      gtabBar.onclick = (e) => {
        const btn = e.target.closest("[data-gtab]");
        if (!btn) return;
        guessTab = btn.dataset.gtab;
        drawGuessModal();
      };
    }
    const gHsToggle = document.getElementById("guess-hs-filter-btn");
    if (gHsToggle) {
      gHsToggle.onclick = () => {
        guessHsFilterOpen = !guessHsFilterOpen;
        drawGuessModal();
      };
    }
    const ghsfBar = document.getElementById("ghsf-bar");
    if (ghsfBar) {
      ghsfBar.onclick = (e) => {
        const btn = e.target.closest("[data-hsf]");
        if (!btn) return;
        if (btn.dataset.hsf === "all") { resetHsFilter(); drawGuessModal(true, scrollEl ? scrollEl.scrollTop : 0); }
        else openHsFilterModal(btn.dataset.hsf, state.hsFilter, () => drawGuessModal());
      };
    }
    const gbgfBar = document.getElementById("gbgf-bar");
    if (gbgfBar) {
      gbgfBar.onclick = (e) => {
        const btn = e.target.closest("[data-bgf]");
        if (!btn) return;
        const g = btn.dataset.bgf;
        if (g === "all") { resetBgFilter(); drawGuessModal(true, scrollEl ? scrollEl.scrollTop : 0); }
        else if (g === "power") openBgPowerModal(() => drawGuessModal());
        else if (g === "tavern") openBgTavernModal(() => drawGuessModal());
        else openBgFilterModal(g, () => drawGuessModal());
      };
    }
    const ghfBar = document.getElementById("ghf-bar");
    if (ghfBar) {
      ghfBar.onclick = (e) => {
        const btn = e.target.closest("[data-hf]");
        if (!btn) return;
        if (btn.dataset.hf === "all") { state.heroArmorFilter.clear(); drawGuessModal(true, scrollEl ? scrollEl.scrollTop : 0); }
        else openHeroArmorModal(() => drawGuessModal());
      };
    }

    const gsortBar = document.getElementById("gsort-bar");
    if (gsortBar) {
      requestAnimationFrame(() => syncSegSlider(gsortBar, false));
      gsortBar.onclick = (e) => {
        const btn = e.target.closest("[data-gsort]");
        if (!btn) return;
        sortMode = btn.dataset.gsort;
        gsortBar.querySelectorAll(".seg-btn").forEach((b) =>
          b.classList.toggle("active", b.dataset.gsort === sortMode)
        );
        syncSegSlider(gsortBar, true);
        applyGuessUpdate();
      };
    }

    gridEl.onclick = (e) => {
      const item = e.target.closest(".deck-item");
      if (!item) return;
      const cid = item.dataset.cardId;
      if (!cid) return;
      if (pendingConfirmId !== cid) {
        pendingConfirmId = cid;
        gridEl.querySelectorAll(".deck-item").forEach((el) => {
          el.style.outline = el === item ? "2.5px solid #e53935" : "";
          el.style.boxShadow = el === item ? "0 0 14px rgba(229,57,53,0.55)" : "";
        });
        const cardObj = findCardById(cid);
        showTopToast(`🎯 Нажмите ещё раз, чтобы назвать: ${cardObj ? locName(cardObj) : cid}`, "gold");
        return;
      }
      pendingConfirmId = "";
      cleanupDeckScrollHelpers();
      overlayRoot.innerHTML = "";
      onlineGuessCard(cid);
    };
  };

  drawGuessModal();
}

// ------------------------------------------------------------------
// Render Views + Smooth Screen Transitions & Water-Drop Ripple Reveal
// ------------------------------------------------------------------

const ROUTE_DEPTH = {
  start: 0,
  settings: 1,
  profile: 1,
  unified_server: 1,
  games: 2,
  categories: 2,
  mafia_hub: 2,
  mafia_cards: 3,
  mafia_rules: 3,
  mafia_room: 3,
  bunker_hub: 2,
  bunker_cards: 3,
  bunker_rules: 3,
  bunker_room: 3,
  whoami_hub: 2,
  whoami_offline: 3,
  whoami_room: 3,
  crocodile_hub: 2,
  crocodile_offline: 3,
  crocodile_room: 3,
  alias_hub: 2,
  alias_offline: 3,
  alias_room: 3,
  activity_hub: 2,
  activity_room: 3,
  home: 3,
  deck: 4,
  rules: 4,
  pass_count: 4,
  online_hub: 4,
  pass_names: 5,
  online_room: 5,
  pass_reveal: 6,
  pass_play: 7,
  pass_result: 8,
};

let lastRenderedRoute = "";
let waterDropInFlight = false;

function triggerWaterDropTransition(ev, actionFn) {
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (ev && typeof ev.clientX === "number" && (ev.clientX !== 0 || ev.clientY !== 0)) {
    x = ev.clientX;
    y = ev.clientY;
  } else if (ev?.currentTarget?.getBoundingClientRect) {
    const rect = ev.currentTarget.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }
  const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 24;

  if (typeof document.startViewTransition === "function") {
    waterDropInFlight = true;
    document.documentElement.classList.remove("vt-forward", "vt-back");
    document.documentElement.classList.add("vt-waterdrop");
    const vt = document.startViewTransition(() => {
      actionFn();
    });
    vt.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`],
          },
          {
            duration: 1100,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {});
    vt.finished
      .finally(() => {
        document.documentElement.classList.remove("vt-waterdrop");
        waterDropInFlight = false;
      });
    return;
  }

  // Fallback для браузеров без View Transitions API: один чистый круг без обводки
  waterDropInFlight = true;
  const underlay = document.createElement("div");
  underlay.className = "water-drop-fallback-underlay";
  const clone = appEl.cloneNode(true);
  clone.removeAttribute("id");
  underlay.appendChild(clone);
  document.body.appendChild(underlay);

  appEl.style.position = "relative";
  appEl.style.zIndex = "9995";
  actionFn();
  const anim = appEl.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)` },
      { clipPath: `circle(${maxR}px at ${x}px ${y}px)` },
    ],
    { duration: 1100, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
  );
  const finishDrop = () => {
    underlay.remove();
    appEl.style.position = "";
    appEl.style.zIndex = "";
    waterDropInFlight = false;
  };
  anim.onfinish = finishDrop;
  anim.oncancel = finishDrop;
}

const ACTIVE_ROOM_ROUTES = new Set(["unified_server", "online_room", "mafia_room", "bunker_room", "whoami_room", "crocodile_room", "alias_room", "activity_room"]);

async function triggerRejoinSavedRoom(saved) {
  if (!saved) return false;
  let resumed = false;
  try {
    if (saved.mode === "hub") resumed = await resumeUnifiedRoom(saved.code);
    else if (saved.mode === "mafia") resumed = await mafiaResumeRoom(saved.code, saved.myId);
    else if (saved.mode === "bunker") resumed = await bunkerResumeRoom(saved.code, saved.myId);
    else if (saved.mode === "whoami") resumed = await whoAmIResumeRoom(saved.code, saved.myId);
    else if (saved.mode === "crocodile") resumed = await resumeCrocodileRoom(saved.code, saved.myId);
    else if (saved.mode === "alias") resumed = await resumeAliasRoom(saved.code, saved.myId);
    else if (saved.mode === "activity") resumed = await resumeActivityRoom(saved.code, saved.myId, saved.isSpectator);
    else if (saved.mode === "spy") resumed = await onlineResumeRoom(saved.code, saved.myId, saved.category);
  } catch {}
  if (resumed) {
    showTopToast("🔄 Вы вернулись в активную игру!", "emerald");
    return true;
  }
  clearActiveRoomSession(saved.mode, saved.code);
  syncRejoinTopBanner();
  showTopToast("Комната уже закрыта или партия завершена.", "crimson");
  return false;
}

function syncRejoinTopBanner() {
  const existing = document.getElementById("variety-rejoin-banner");
  const saved = loadActiveRoomSession();
  const shouldShow = Boolean(saved && !ACTIVE_ROOM_ROUTES.has(state.route));
  if (!shouldShow) {
    if (existing) existing.remove();
    document.body.classList.remove("has-rejoin-banner");
    return;
  }
  document.body.classList.add("has-rejoin-banner");
  const modeLabel = ACTIVE_ROOM_MODE_LABELS[saved.mode] || "Игра";
  let bar = existing;
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "variety-rejoin-banner";
    bar.className = "rejoin-top-banner";
    document.body.appendChild(bar);
  }
  bar.innerHTML = `
    <button type="button" class="rejoin-top-main" id="rejoin-top-go">
      <span>🔄 Вернуться в игру</span>
      <span class="rejoin-top-meta">${modeLabel} • ${saved.code}</span>
    </button>
    <button type="button" class="rejoin-top-close" id="rejoin-top-dismiss" title="Скрыть">✕</button>
  `;
  const goBtn = bar.querySelector("#rejoin-top-go");
  if (goBtn) {
    goBtn.onclick = async () => {
      goBtn.disabled = true;
      goBtn.style.opacity = "0.7";
      await triggerRejoinSavedRoom(saved);
    };
  }
  const closeBtn = bar.querySelector("#rejoin-top-dismiss");
  if (closeBtn) {
    closeBtn.onclick = () => {
      clearActiveRoomSession(saved.mode, saved.code);
      syncRejoinTopBanner();
    };
  }
}

async function handleDeepLinkJoin(joinCode, joinMode) {
  const code = String(joinCode || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const mode = String(joinMode || "spy").toLowerCase();
  if (code.length < 4) return false;
  if (!isLoggedIn()) {
    state.pendingJoin = { code, mode };
    state.route = "profile";
    render();
    return false;
  }
  try {
    if (mode === "hub") { await joinUnifiedRoom(code); return true; }
    if (mode === "mafia") return Boolean(await mafiaJoinByCode(code));
    if (mode === "bunker") return Boolean(await bunkerJoinByCode(code));
    if (mode === "whoami") return Boolean(await whoAmIJoinByCode(code));
    if (mode === "crocodile") return Boolean(await joinCrocodileByCode(code));
    if (mode === "alias") { await joinAliasByCode(code); return true; }
    if (mode === "activity") return Boolean(await joinActivityByCode(code));
    return Boolean(await onlineJoinRoom(code));
  } catch (e) {
    showTopToast(e.message || "Не удалось войти в комнату", "crimson");
    return false;
  }
}

function renderImmediate() {
  cleanupDeckScrollHelpers();
  syncRejoinTopBanner();
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.setKeepScreenOn === "function") {
      window.AndroidBridge.setKeepScreenOn(ACTIVE_ROOM_ROUTES.has(state.route));
    }
  } catch {}
  document.body.classList.toggle("bunker-wide-mode", state.route === "bunker_room" && bunkerState.room && bunkerState.room.phase !== "LOBBY");
  switch (state.route) {
    case "start":
      renderStart();
      break;
    case "games":
      renderGamesMenu();
      break;
    case "categories":
      renderCategories();
      break;
    case "settings":
      renderSettings();
      break;
    case "profile":
      renderProfileScreen(
        appEl,
        () => {
          state.route = state.prevRouteBeforeProfile || "start";
          render();
        },
        async () => {
          const pj = state.pendingJoin;
          state.pendingJoin = null;
          if (pj && pj.code) {
            const ok = await handleDeepLinkJoin(pj.code, pj.mode);
            if (!ok) {
              state.route = state.prevRouteBeforeProfile || "start";
              render();
            }
          } else {
            state.route = state.prevRouteBeforeProfile || "start";
            render();
          }
        }
      );
      break;
    case "home":
      renderHome();
      break;
    case "pass_count":
      renderPassCount();
      break;
    case "pass_names":
      renderPassNames();
      break;
    case "pass_reveal":
      renderPassReveal();
      break;
    case "pass_play":
      renderPassPlay();
      break;
    case "pass_result":
      renderPassResult();
      break;
    case "online_hub":
      renderOnlineHub();
      break;
    case "online_room":
      renderOnlineRoom();
      break;
    case "deck":
      renderDeck();
      break;
    case "rules":
      renderRules();
      break;
    case "mafia_hub":
      renderMafiaHub(appEl);
      break;
    case "mafia_room":
      renderMafiaRoom(appEl);
      break;
    case "mafia_rules":
      renderMafiaRules(appEl);
      break;
    case "mafia_cards":
      renderMafiaCards(appEl);
      break;
    case "bunker_hub":
      renderBunkerHub(appEl);
      break;
    case "bunker_cards":
      renderBunkerCards(appEl);
      break;
    case "bunker_rules":
      renderBunkerRules(appEl);
      break;
    case "bunker_room":
      renderBunkerRoom(appEl);
      break;
    case "whoami_hub":
      renderWhoAmIHub(appEl);
      break;
    case "whoami_offline":
      renderWhoAmIOffline(appEl);
      break;
    case "whoami_room":
      renderWhoAmIRoom(appEl);
      break;
    case "crocodile_hub":
      renderCrocodileHub(appEl);
      break;
    case "crocodile_offline":
      renderCrocodileOffline(appEl);
      break;
    case "crocodile_room":
      renderCrocodileRoom(appEl);
      break;
    case "activity_hub":
      renderActivityHub(appEl);
      break;
    case "alias_hub":
      renderAliasHub(appEl);
      break;
    case "alias_offline":
      renderAliasOffline(appEl);
      break;
    case "alias_room":
      renderAliasRoom(appEl);
      break;
    case "unified_server":
      renderUnifiedServerScreen(appEl);
      break;
    case "activity_room":
      renderActivityRoom(appEl);
      break;
  }
}

function updateActivePublicHeartbeat() {
  let meta = null;
  if (state.route === "online_room" && state.onlineRoom?.isPublic && state.onlineRoom.hostId === state.myPlayerId && state.onlineRoom.phase === "LOBBY") {
    meta = { mode: "spy", code: state.onlineRoom.code, players: Object.keys(state.onlineRoom.players || {}).length };
  } else if (state.route === "mafia_room" && mafiaState.room?.isPublic && mafiaState.room.hostId === mafiaState.myId && mafiaState.room.phase !== "FINISHED") {
    meta = { mode: "mafia", code: mafiaState.room.code, players: Object.keys(mafiaState.room.players || {}).length };
  } else if (state.route === "bunker_room" && bunkerState.room?.isPublic && bunkerState.room.hostId === bunkerState.myPlayerId && bunkerState.room.phase !== "FINISHED") {
    meta = { mode: "bunker", code: bunkerState.room.code, players: Object.keys(bunkerState.room.players || {}).length };
  } else if (state.route === "whoami_room" && whoAmIState.room?.isPublic && whoAmIState.room.hostId === whoAmIState.myId && whoAmIState.room.phase === "LOBBY") {
    meta = { mode: "whoami", code: whoAmIState.room.code, players: Object.keys(whoAmIState.room.players || {}).length };
  } else if (state.route === "crocodile_room" && crocodileState.room?.isPublic && crocodileState.room.hostId === crocodileState.myId && crocodileState.room.phase === "LOBBY") {
    meta = { mode: "crocodile", code: crocodileState.room.code, players: Object.keys(crocodileState.room.players || {}).length };
  } else if (state.route === "alias_room" && aliasState.room?.isPublic && aliasState.room.hostId === aliasState.myId && aliasState.room.phase === "LOBBY") {
    meta = { mode: "alias", code: aliasState.room.code, players: Object.keys(aliasState.room.players || {}).length };
  } else if (state.route === "unified_server" && hubState.room?.isPublic && String(hubState.room.hostId) === String(hubState.myId)) {
    meta = { mode: "hub", code: hubState.room.code, players: Object.keys(hubState.room.players || {}).length };
  } else if (state.route === "activity_room" && activityState.room?.isPublic && activityState.room.hostId === activityState.myId && activityState.room.phase !== "FINISHED") {
    meta = { mode: "activity", code: activityState.room.code, players: Object.keys(activityState.room.players || {}).length };
  }
  syncPublicRoomHeartbeat(meta);
}

function render() {
  updateActivePublicHeartbeat();
  syncAdminOverlay();
  syncRouteMusic(state.route, mafiaState.room?.phase || "");
  const prevRoute = lastRenderedRoute;
  const nextRoute = state.route;
  const routeChanged = Boolean(prevRoute) && prevRoute !== nextRoute;
  if (routeChanged) {
    const ovRoot = document.getElementById("overlay-root");
    if (ovRoot) ovRoot.innerHTML = "";
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.remove());
  }
  lastRenderedRoute = nextRoute;

  if (!routeChanged || waterDropInFlight) {
    renderImmediate();
    return;
  }

  const isBack = (ROUTE_DEPTH[nextRoute] ?? 0) < (ROUTE_DEPTH[prevRoute] ?? 0);
  if (typeof document.startViewTransition === "function") {
    const cls = isBack ? "vt-back" : "vt-forward";
    document.documentElement.classList.remove("vt-forward", "vt-back", "vt-waterdrop");
    document.documentElement.classList.add(cls);
    const vt = document.startViewTransition(() => {
      renderImmediate();
      window.scrollTo(0, 0);
    });
    vt.finished.finally(() => {
      document.documentElement.classList.remove("vt-forward", "vt-back");
    });
  } else {
    renderImmediate();
    window.scrollTo(0, 0);
    const scr = appEl.querySelector(".screen");
    if (scr) scr.classList.add(isBack ? "nav-back" : "nav-forward");
  }
}

function renderStart() {
  stopPassTimer();
  const reqCount = getIncomingRequestCount();
  appEl.innerHTML = `
    <div class="screen start-center-screen">
      ${renderNewYearCountdownHtml(isEn())}

      <div style="display:flex;flex-direction:column;align-items:center;">
        <span class="pill">${tr("ИГРЫ ДЛЯ КОМПАНИИ", "PARTY GAMES")}</span>
        <img src="icon-512.png?v=11" alt="Variety" class="start-hero-icon" style="margin:14px 0 14px;" />
        <h1 class="hero-title" style="margin:0 0 8px;font-size:34px;letter-spacing:3px;">VARIETY</h1>
        <p class="hero-sub" style="margin:0;max-width:300px;">
          ${tr("На одном телефоне или онлайн по коду с друзьями.", "Pass & Play on one phone or Online by room code with friends.")}
        </p>
      </div>

      <div class="start-actions-col">
        <button class="start-play-btn" id="btn-start-play">${tr("ИГРАТЬ", "PLAY")}</button>
        <button class="start-settings-btn" id="btn-start-profile" style="position:relative;">
          👤 ${isLoggedIn() ? esc(getCurrentUser().nick) : tr("ПРОФИЛЬ", "PROFILE")}
          ${reqCount > 0 ? `<span class="red-count-badge start-btn-badge">${reqCount}</span>` : ""}
        </button>
        <button class="start-settings-btn" id="btn-start-settings">⚙️ ${tr("НАСТРОЙКИ", "SETTINGS")}</button>
      </div>
    </div>
  `;

  startNewYearCountdownTick(() => playNewYearUra(), isEn());

  document.getElementById("btn-start-play").onclick = () => {
    stopNewYearCountdownTick();
    hubState.error = "";
    state.route = "unified_server";
    render();
  };
  document.getElementById("btn-start-profile").onclick = () => {
    stopNewYearCountdownTick();
    state.prevRouteBeforeProfile = "start";
    state.route = "profile";
    render();
  };
  document.getElementById("btn-start-settings").onclick = () => {
    stopNewYearCountdownTick();
    state.route = "settings";
    render();
  };
}

function renderGamesMenu() {
  stopPassTimer();
  const catCount = Object.keys(CATEGORIES).length;
  const catWord = isEn()
    ? (catCount === 1 ? "category" : "categories")
    : (catCount % 100 >= 11 && catCount % 100 <= 14 ? "категорий" : catCount % 10 === 1 ? "категория" : catCount % 10 >= 2 && catCount % 10 <= 4 ? "категории" : "категорий");
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="games-back">←</button>
        <div>
          <div class="topbar-sub">${tr("На одном устройстве", "Pass & Play")}</div>
          <div class="topbar-title">📱 ${tr("Оффлайн-режимы", "Offline Modes")}</div>
        </div>
      </div>

      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;padding-bottom:36px;">
        <div class="glass-card gold clickable card-3d-hover" id="btn-start-categories" style="margin:0;padding:16px 18px;text-align:left;">
          <div class="row-between">
            <div style="display:flex;align-items:center;gap:14px;">
              <img src="assets/3d/icon_spy_3d.jpg?v=88" alt="Шпион" class="game-3d-icon" />
              <div>
                <div style="font-weight:900;font-size:20px;color:var(--gold);">${tr("Шпион", "Spy")}</div>
                <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">${catCount} ${catWord} • ${tr("Выбор категории → сразу игра", "Pick category → play")}</div>
              </div>
            </div>
            <span style="color:var(--gold);font-size:24px;font-weight:900;">›</span>
          </div>
        </div>

        <div class="glass-card gold clickable card-3d-hover" id="btn-start-whoami" style="margin:0;padding:16px 18px;text-align:left;">
          <div class="row-between">
            <div style="display:flex;align-items:center;gap:14px;">
              <img src="assets/3d/icon_whoami_3d.jpg?v=88" alt="Кто я?" class="game-3d-icon" />
              <div>
                <div style="font-weight:900;font-size:20px;color:var(--gold);">${tr("Кто я?", "Who Am I?")}</div>
                <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">${tr("Стикер на лоб • 1 устройство • 230 слов", "Forehead sticker • Pass & Play • 230 words")}</div>
              </div>
            </div>
            <span style="color:var(--gold);font-size:24px;font-weight:900;">›</span>
          </div>
        </div>

        <div class="glass-card gold clickable card-3d-hover" id="btn-start-crocodile" style="margin:0;padding:16px 18px;text-align:left;">
          <div class="row-between">
            <div style="display:flex;align-items:center;gap:14px;">
              <img src="assets/3d/icon_crocodile_3d.jpg?v=88" alt="Крокодил" class="game-3d-icon" />
              <div>
                <div style="font-weight:900;font-size:20px;color:var(--gold);">${tr("Крокодил", "Crocodile")}</div>
                <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">${tr("Только жесты • 1 слово за раунд", "Gestures only • 1 word per round")}</div>
              </div>
            </div>
            <span style="color:var(--gold);font-size:24px;font-weight:900;">›</span>
          </div>
        </div>

        <div class="glass-card gold clickable card-3d-hover" id="btn-start-alias" style="margin:0;padding:16px 18px;text-align:left;">
          <div class="row-between">
            <div style="display:flex;align-items:center;gap:14px;">
              <img src="assets/3d/alias_circle_3d.png?v=156" alt="Элиас" class="game-3d-icon" style="background:#0f172a;padding:2px;" />
              <div>
                <div style="font-weight:900;font-size:20px;color:var(--gold);">${tr("Элиас (Alias)", "Alias")}</div>
                <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">${tr("Объясняй словами • Свайп-круг (+1 / пропуск)", "Explain with words • Swipe circle")}</div>
              </div>
            </div>
            <span style="color:var(--gold);font-size:24px;font-weight:900;">›</span>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("games-back").onclick = () => {
    state.route = "unified_server";
    render();
  };
  document.getElementById("btn-start-categories").onclick = () => {
    state.offlineDirectPlay = true;
    state.route = "categories";
    render();
  };
  document.getElementById("btn-start-whoami").onclick = () => {
    whoAmIState.error = "";
    whoAmIState.offlinePhase = "setup";
    state.route = "whoami_offline";
    render();
  };
  document.getElementById("btn-start-crocodile").onclick = () => {
    crocodileState.error = "";
    crocodileState.offlinePhase = "setup";
    state.route = "crocodile_offline";
    render();
  };
  document.getElementById("btn-start-alias").onclick = () => {
    aliasState.error = "";
    aliasState.offlinePhase = "setup";
    state.route = "alias_offline";
    render();
  };
}

function loadMixPools() {
  const def = { classic_spy: true, gibdd: true, clash_royale: false, brawl_stars: false, hearthstone: false, minecraft: false, dota2: false };
  try {
    const saved = JSON.parse(localStorage.getItem("spy_mix_pools") || "null");
    if (saved && typeof saved === "object") Object.keys(def).forEach((k) => { if (typeof saved[k] === "boolean") def[k] = saved[k]; });
  } catch {}
  return def;
}
function saveMixPools() {
  try { localStorage.setItem("spy_mix_pools", JSON.stringify(state.mixPools)); } catch {}
}

function openMixConfigModal(stayInRoute = false) {
  state.mixPools = state.mixPools || loadMixPools();
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const draw = () => {
    const mp = state.mixPools;
    modal.innerHTML = `
      <div class="modal-card" style="max-height:85vh;overflow-y:auto;">
        <div style="font-size:19px;font-weight:900;color:var(--gold);text-align:center;margin-bottom:6px;">🧩 Микс категорий</div>
        <div style="font-size:12px;color:var(--text-sec);text-align:center;margin-bottom:12px;">Отметь нужные категории и подсписки внутри них</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${[
            ["classic_spy", "🕶️ Обычный Шпион", state.cardsByCat.classic_spy?.length || 0],
            ["gibdd", "🛑 Знаки ГИБДД", state.cardsByCat.gibdd?.length || 0],
            ["clash_royale", "👑 Clash Royale", state.cardsByCat.clash_royale?.length || 0],
            ["brawl_stars", "⭐ Brawl Stars", state.cardsByCat.brawl_stars?.length || 0],
            ["hearthstone", "🃏 Hearthstone", activeHsTotalCount()],
            ["minecraft", "🟩 Minecraft", state.cardsByCat.minecraft?.length || 0],
            ["dota2", "⚔️ Dota 2", activeDotaTotalCount()],
          ].map(([k, label, cnt]) => `
            <div class="glass-card" style="margin:0;padding:10px 12px;">
              <div class="row-between">
                <div style="font-weight:800;font-size:14px;">${label} <span style="color:var(--text-muted);font-weight:600;">(${cnt})</span></div>
                <button class="toggle-switch ${mp[k] ? "on" : ""}" data-mix-cat="${k}"><span class="toggle-knob"></span></button>
              </div>
              ${k === "classic_spy" && mp.classic_spy ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">${CLASSIC_SPY_POOLS.map(([pk, pl]) => `<button class="chip ${state.classicPools[pk] ? "active" : ""}" data-mix-cs="${pk}" style="font-size:11px;padding:4px 8px;">${pl}</button>`).join("")}</div>` : ""}
              ${k === "hearthstone" && mp.hearthstone ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">
                <button class="chip ${state.hsPools.standard ? "active" : ""}" data-mix-hs="standard" style="font-size:11px;padding:4px 8px;">1 vs 1</button>
                <button class="chip ${state.hsPools.bg ? "active" : ""}" data-mix-hs="bg" style="font-size:11px;padding:4px 8px;">Поля сражений</button>
                <button class="chip ${state.hsPools.heroes ? "active" : ""}" data-mix-hs="heroes" style="font-size:11px;padding:4px 8px;">Герои</button>
              </div>` : ""}
              ${k === "dota2" && mp.dota2 ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">
                <button class="chip ${state.dotaPools.heroes ? "active" : ""}" data-mix-dota="heroes" style="font-size:11px;padding:4px 8px;">Герои</button>
                <button class="chip ${state.dotaPools.items ? "active" : ""}" data-mix-dota="items" style="font-size:11px;padding:4px 8px;">Предметы</button>
              </div>` : ""}
            </div>
          `).join("")}
        </div>
        <button class="btn-gold" id="mix-apply-btn" style="margin-top:12px;">${stayInRoute ? "✓ Сохранить выбор" : "▶ Играть с выбранными"}</button>
      </div>
    `;
    modal.querySelectorAll("[data-mix-cat]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.mixCat;
        mp[k] = !mp[k];
        if (k === "hearthstone" && mp[k] && !hasAnyHsPool()) { state.hsPools.standard = true; saveHsPools(); }
        if (k === "dota2" && mp[k] && !hasAnyDotaPool()) { state.dotaPools.heroes = true; saveDotaPools(); }
        saveMixPools();
        draw();
      };
    });
    modal.querySelectorAll("[data-mix-cs]").forEach((btn) => {
      btn.onclick = () => {
        const pk = btn.dataset.mixCs;
        const activeCnt = CLASSIC_SPY_POOLS.filter(([k]) => (k === pk ? !state.classicPools[k] : state.classicPools[k])).length;
        if (activeCnt === 0) { showTopToast("Оставьте хотя бы 1 подсписок!", "crimson"); return; }
        state.classicPools[pk] = !state.classicPools[pk];
        saveClassicPools();
        draw();
      };
    });
    modal.querySelectorAll("[data-mix-hs]").forEach((btn) => {
      btn.onclick = () => { const pk = btn.dataset.mixHs; state.hsPools[pk] = !state.hsPools[pk]; saveHsPools(); draw(); };
    });
    modal.querySelectorAll("[data-mix-dota]").forEach((btn) => {
      btn.onclick = () => { const pk = btn.dataset.mixDota; state.dotaPools[pk] = !state.dotaPools[pk]; saveDotaPools(); draw(); };
    });
    modal.querySelector("#mix-apply-btn").onclick = () => {
      const anySelected = Object.values(mp).some(Boolean);
      if (!anySelected) {
        showTopToast("Выберите хотя бы одну категорию!", "crimson");
        return;
      }
      modal.remove();
      if (!stayInRoute) {
        state.category = "mix";
        state.route = state.offlineDirectPlay ? "pass_count" : "home";
      }
      render();
    };
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function renderCategories() {
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="cat-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Выберите игру", "Choose a Universe")}</div>
          <div class="topbar-title">${tr("Категории", "Categories")}</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-classic">
        <div class="mode-row">
          <img src="icon-512.png?v=11" alt="${tr("Обычный Шпион", "Classic Spy")}" class="cat-icon" style="background:#fff;" />
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;">${tr("Обычный Шпион", "Classic Spy")}</div>
            <div class="mode-desc">${state.cardsByCat.classic_spy.length} ${tr("локаций • 9 категорий мест", "locations • 9 place categories")}</div>
          </div>
          <div style="color:var(--gold);font-size:22px;">›</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-clash">
        <div class="mode-row">
          <img src="assets/cat_clash.png" alt="Clash Royale" class="cat-icon" />
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;">Clash Royale</div>
            <div class="mode-desc">${state.cardsByCat.clash_royale.length} ${tr("карт • Эволюции и Герои", "cards • Evolutions & Heroes")}</div>
          </div>
          <div style="color:var(--gold);font-size:22px;">›</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-brawl">
        <div class="mode-row">
          <img src="assets/cat_brawl.png" alt="Brawl Stars" class="cat-icon" />
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;">Brawl Stars</div>
            <div class="mode-desc">${state.cardsByCat.brawl_stars.length} ${tr("бойцов • Все классы и редкости", "brawlers • All classes & rarities")}</div>
          </div>
          <div style="color:var(--gold);font-size:22px;">›</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-hs">
        <div class="mode-row">
          <img src="assets/cat_hearthstone.png" alt="Hearthstone" class="cat-icon" />
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;">Hearthstone</div>
            <div class="mode-desc">${activeHsTotalCount()} ${tr("карт и героев • 1 vs 1, Поля сражений", "cards & heroes • 1 vs 1, Battlegrounds")}</div>
          </div>
          <div style="color:var(--gold);font-size:22px;">›</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-mc">
        <div class="mode-row">
          <img src="assets/cat_minecraft.png" alt="Minecraft" class="cat-icon" />
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;">Minecraft</div>
            <div class="mode-desc">${state.cardsByCat.minecraft.length} ${tr("мобов • Мирные, враждебные и боссы", "mobs • Peaceful, hostile & bosses")}</div>
          </div>
          <div style="color:var(--gold);font-size:22px;">›</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-dota">
        <div class="mode-row">
          <img src="assets/cat_dota2.png" alt="Dota 2" class="cat-icon" />
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;">Dota 2</div>
            <div class="mode-desc">${state.cardsByCat.dota2.length} ${tr("героев", "heroes")} • ${state.cardsByCat.dota2_items.length} ${tr("предметов • Озвучка RU/EN", "items • RU/EN voices")}</div>
          </div>
          <div style="color:var(--gold);font-size:22px;">›</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-gibdd">
        <div class="mode-row">
          <img src="assets/gibdd/stop.svg" alt="Знаки ГИБДД" class="cat-icon" style="background:transparent;" />
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;">🛑 ${tr("Знаки ГИБДД", "Road Signs")}</div>
            <div class="mode-desc">${(state.cardsByCat.gibdd || []).length} ${tr("дорожных знаков РФ с описанием", "Russian traffic signs")}</div>
          </div>
          <div style="color:var(--gold);font-size:22px;">›</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="cat-mix" style="border:1.5px solid #2dd4bf;">
        <div class="mode-row">
          <div class="cat-icon" style="display:grid;place-items:center;font-size:28px;background:rgba(45,212,191,0.18);border-radius:14px;">🧩</div>
          <div style="flex:1;">
            <div class="mode-title" style="font-size:19px;color:#2dd4bf;">${tr("Микс категорий", "Mix Categories")}</div>
            <div class="mode-desc">${tr("Объединяй любые категории и подсписки внутри них", "Combine any categories & sub-decks")}</div>
          </div>
          <div style="color:#2dd4bf;font-size:22px;">›</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("cat-back").onclick = () => {
    state.route = state.offlineDirectPlay ? "games" : "unified_server";
    render();
  };
  document.getElementById("cat-classic").onclick = () => {
    state.category = "classic_spy";
    state.classicGroup = null;
    state.route = state.offlineDirectPlay ? "pass_count" : "home";
    render();
  };
  document.getElementById("cat-clash").onclick = () => {
    state.category = "clash_royale";
    state.crElixirFilter.clear();
    state.crArenaFilter.clear();
    state.crFilterOpen = false;
    state.deckSort = "name";
    state.route = state.offlineDirectPlay ? "pass_count" : "home";
    render();
  };
  document.getElementById("cat-brawl").onclick = () => {
    state.category = "brawl_stars";
    state.deckSort = "name";
    state.route = state.offlineDirectPlay ? "pass_count" : "home";
    render();
  };
  document.getElementById("cat-hs").onclick = () => {
    state.category = "hearthstone";
    resetHsFilter();
    state.hsPoolTab = "standard";
    state.hsFilterOpen = false;
    state.route = state.offlineDirectPlay ? "pass_count" : "home";
    render();
  };
  document.getElementById("cat-mc").onclick = () => {
    state.category = "minecraft";
    state.mcTab = "all";
    state.deckSort = "name";
    state.route = state.offlineDirectPlay ? "pass_count" : "home";
    render();
  };
  document.getElementById("cat-gibdd").onclick = () => {
    state.category = "gibdd";
    state.deckSort = "name";
    state.route = state.offlineDirectPlay ? "pass_count" : "home";
    render();
  };
  document.getElementById("cat-mix").onclick = () => openMixConfigModal(false);
  document.getElementById("cat-dota").onclick = () => {
    state.category = "dota2";
    state.dotaPoolTab = "heroes";
    state.dotaItemCat = "all";
    state.dotaItemPrice = { min: "", max: "" };
    state.dotaAttr = "all";
    state.dotaFilterOpen = false;
    state.dotaFilter.attacks.clear();
    state.dotaFilter.roles.clear();
    state.dotaFilter.complexities.clear();
    state.deckSort = "name";
    state.route = state.offlineDirectPlay ? "pass_count" : "home";
    render();
  };
}

function getAppTheme() {
  return localStorage.getItem("variety_theme") || "light";
}
function setAppTheme(theme) {
  const clean = theme === "dark" ? "dark" : "light";
  localStorage.setItem("variety_theme", clean);
  document.body.classList.toggle("theme-light", clean === "light");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", clean === "light" ? "#fff8f8" : "#050507");
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.setTheme === "function") {
      window.AndroidBridge.setTheme(clean === "light");
    }
  } catch {}
}
setAppTheme(getAppTheme());

function renderSettings() {
  const sndOn = isSoundEnabled();
  const lang = getAppLang();
  const theme = getAppTheme();
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="set-back">←</button>
        <div>
          <div class="topbar-sub">${tr("Параметры игры", "App Preferences")}</div>
          <div class="topbar-title">${tr("Настройки", "Settings")}</div>
        </div>
      </div>

      <div class="glass-card gold">
        <div style="font-size:17px;font-weight:700;margin-bottom:4px;">🎨 ${tr("Тема оформления", "App Theme")}</div>
        <div style="font-size:13px;color:var(--text-sec);margin-bottom:10px;">
          ${tr("Светлая тема стоит по умолчанию, можно переключить на тёмную", "Light theme is default; switch to dark anytime")}
        </div>
        <div class="segmented" style="grid-template-columns:1fr 1fr;" id="theme-switch-bar">
          <button class="seg-btn ${theme === "light" ? "active" : ""}" data-theme="light">☀️ ${tr("Светлая", "Light")}</button>
          <button class="seg-btn ${theme === "dark" ? "active" : ""}" data-theme="dark">🌙 ${tr("Тёмная", "Dark")}</button>
        </div>
      </div>

      <div class="glass-card gold">
        <div style="font-size:17px;font-weight:700;margin-bottom:4px;">🌐 ${tr("Язык интерфейса и игр", "App & Game Language")}</div>
        <div style="font-size:13px;color:var(--text-sec);margin-bottom:10px;">
          ${tr("Официальные названия из игр на выбранном языке", "Authentic in-game names in the chosen language")}
        </div>
        <div class="segmented" style="grid-template-columns:1fr 1fr;" id="lang-switch-bar">
          <button class="seg-btn ${lang === "ru" ? "active" : ""}" data-lang="ru">🇷🇺 Русский</button>
          <button class="seg-btn ${lang === "en" ? "active" : ""}" data-lang="en">🇬🇧 English</button>
        </div>
      </div>

      <div class="glass-card gold">
        <div class="row-between">
          <div>
            <div style="font-size:17px;font-weight:700;">🔊 ${tr("Звуковые эффекты", "Sound Effects")}</div>
            <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">
              ${tr("Нажатия кнопок, переворот карты, старт игры, победа и поражение", "Button drops, card flip, game start, victory and defeat")}
            </div>
          </div>
          <button class="toggle-switch ${sndOn ? "on" : ""}" id="toggle-sound" aria-label="${tr("Звуки", "Sounds")}">
            <span class="toggle-knob"></span>
          </button>
        </div>
      </div>

      <div class="glass-card gold">
        <div class="row-between">
          <div>
            <div style="font-size:17px;font-weight:700;">🎵 ${tr("Музыка в меню", "Menu Music")}</div>
            <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">
              ${tr("Выберите мелодию для главного меню и лобби", "Choose background music for menu and lobby")}
            </div>
          </div>
          <button class="toggle-switch ${isMenuMusicEnabled() ? "on" : ""}" id="toggle-menu-music" aria-label="${tr("Музыка в меню", "Menu Music")}">
            <span class="toggle-knob"></span>
          </button>
        </div>
        ${
          isMenuMusicEnabled()
            ? `<div style="display:flex;flex-direction:column;gap:6px;margin-top:12px;padding-top:10px;border-top:1px solid var(--subtle-border);">
                ${MENU_MUSIC_TRACKS.map((t) => {
                  const act = getMenuMusicTrackId() === t.id;
                  return `<button type="button" data-menu-track="${t.id}" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:12px;border:1.5px solid ${act ? "var(--gold)" : "var(--subtle-border)"};background:${act ? "rgba(251,191,36,0.14)" : "transparent"};color:var(--text);cursor:pointer;text-align:left;width:100%;">
                    <span style="display:flex;align-items:center;gap:9px;min-width:0;">
                      <span style="font-size:18px;">${t.emoji}</span>
                      <span>
                        <div style="font-weight:800;font-size:13.5px;color:${act ? "var(--gold)" : "var(--text)"};">${t.label}</div>
                        <div style="font-size:11.5px;color:var(--text-sec);">${t.desc}</div>
                      </span>
                    </span>
                    <span style="font-weight:900;color:var(--gold);font-size:13px;">${act ? "🔊 Играет" : "▶"}</span>
                  </button>`;
                }).join("")}
              </div>`
            : ""
        }
      </div>

      <div class="glass-card gold">
        <div class="row-between">
          <div>
            <div style="font-size:17px;font-weight:700;">🎧 ${tr("Музыка в режимах игр", "In-Game Music")}</div>
            <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">
              ${tr("Своя атмосферная музыка для Бункера, Шпиона, Мафии, Кто я?, Крокодила, Элиаса и Активити", "Dedicated soundtrack for each game mode")}
            </div>
          </div>
          <button class="toggle-switch ${isGameMusicEnabled() ? "on" : ""}" id="toggle-game-music" aria-label="${tr("Музыка в играх", "Game Music")}">
            <span class="toggle-knob"></span>
          </button>
        </div>
      </div>

      <div class="glass-card gold">
        <div class="row-between">
          <div>
            <div style="font-size:17px;font-weight:700;">📳 ${tr("Вибрация", "Vibration")}</div>
            <div style="font-size:13px;color:var(--text-sec);margin-top:3px;">
              ${tr("Отклик при начале и завершении раунда", "Haptic feedback on round start and end")}
            </div>
          </div>
          <button class="toggle-switch ${state.vibrationEnabled ? "on" : ""}" id="toggle-vibration" aria-label="${tr("Вибрация", "Vibration")}">
            <span class="toggle-knob"></span>
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("set-back").onclick = () => {
    state.route = "start";
    render();
  };
  appEl.querySelectorAll("#theme-switch-bar .seg-btn").forEach((btn) => {
    btn.onclick = () => {
      setAppTheme(btn.dataset.theme);
      render();
    };
  });
  document.getElementById("lang-switch-bar").onclick = (e) => {
    const btn = e.target.closest("[data-lang]");
    if (!btn) return;
    setAppLang(btn.dataset.lang);
    document.documentElement.lang = getAppLang();
    document.title = tr("Variety - Игры для компании", "Variety - Party Games");
    renderSettings();
  };
  document.getElementById("toggle-sound").onclick = () => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    if (next) playGameStart();
    renderSettings();
  };
  document.getElementById("toggle-menu-music").onclick = () => {
    const next = !isMenuMusicEnabled();
    setMenuMusicEnabled(next);
    renderSettings();
  };
  appEl.querySelectorAll("[data-menu-track]").forEach((btn) => {
    btn.onclick = () => {
      setMenuMusicTrackId(btn.dataset.menuTrack);
      renderSettings();
    };
  });
  document.getElementById("toggle-game-music").onclick = () => {
    setGameMusicEnabled(!isGameMusicEnabled());
    renderSettings();
  };
  document.getElementById("toggle-vibration").onclick = () => {
    state.vibrationEnabled = !state.vibrationEnabled;
    localStorage.setItem("spy_vibration_enabled", String(state.vibrationEnabled));
    if (state.vibrationEnabled) vibrateRoundStart();
    renderSettings();
  };
}

function renderHome() {
  stopPassTimer();
  const cat = currentCat();
  const user = getCurrentUser();
  const total = cat.isHearthstone ? activeHsTotalCount() : cat.isDota ? activeDotaTotalCount() : activeCards().length;
  const cTitle = catTitle(cat);
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="home-to-cats">←</button>
        <div>
          <div class="topbar-sub">${tr("Шпион • Категория", "Spy • Category")}</div>
          <div class="topbar-title">${esc(cTitle)}</div>
        </div>
      </div>

      ${state.onlineError ? `<div class="error-box">${esc(state.onlineError)}</div>` : ""}

      ${
        !user
          ? `
          <div class="glass-card gold" style="text-align:center;padding:24px 18px;">
            <div style="font-size:34px;margin-bottom:8px;">👤</div>
            <div style="font-size:19px;font-weight:800;margin-bottom:6px;">${tr("Войдите в аккаунт", "Sign In Required")}</div>
            <div style="font-size:13.5px;color:var(--text-sec);margin-bottom:16px;">
              ${tr("Для онлайн-игры в Шпиона войдите или создайте профиль - ник и аватар подтянутся автоматически.", "Sign in or create a profile to play Spy online.")}
            </div>
            <button class="btn-gold" id="home-go-profile">👤 ${tr("Войти / Создать аккаунт", "Sign In / Create Account")}</button>
          </div>
        `
          : `
          <div class="glass-card gold clickable" id="home-open-profile" style="padding:14px 16px;">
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

          <button class="btn-gold" id="home-create-room" ${state.onlineLoading ? "disabled" : ""}>
            ${state.onlineLoading ? tr("Загрузка...", "Loading...") : tr("＋ Создать комнату", "＋ Create Room")}
          </button>

          <button class="btn-outline" id="home-public-rooms" style="margin-top:10px;border-color:rgba(74,222,128,0.55);color:#4ade80;">
            🌐 ${tr("Публичные комнаты", "Public Rooms")}
          </button>

          <fieldset class="join-code-fieldset">
            <legend class="join-code-legend">${tr("Вход по коду", "Join by Code")}</legend>
            <div class="code-input-row">
              <input class="input code-input" id="home-join-code" maxlength="8" placeholder="A1B2C3" value="${esc(state.joinCode)}" />
              <button type="button" class="paste-code-btn" id="home-paste-code" title="${tr("Вставить код из буфера обмена", "Paste room code")}">
                <span>📋</span><span>${tr("Вставить", "Paste")}</span>
              </button>
            </div>
            <div class="code-err-hint" id="home-code-err">${tr("Введите код комнаты (например, A1B2C3)", "Enter room code (e.g. A1B2C3)")}</div>
            <button class="btn-gold" id="home-join-btn" style="margin-top:12px;" ${state.onlineLoading ? "disabled" : ""}>
              ${state.onlineLoading ? tr("Подключение...", "Connecting...") : tr("🔑 Войти в комнату", "🔑 Join Room")}
            </button>
          </fieldset>
        `
      }

      <button class="btn-outline" id="btn-mode-pass" style="margin-top:14px;">📱 ${tr("Играть на одном устройстве", "Play Pass & Play")}</button>
      <button class="btn-outline" id="btn-deck" style="margin-top:10px;">🃏 ${esc(catDeckShort(cat))} (${total})</button>
      <button class="btn-outline" id="btn-rules" style="margin-top:10px;">📖 ${tr("Правила", "Rules")}</button>
    </div>
  `;

  const profBtn = document.getElementById("home-go-profile") || document.getElementById("home-open-profile");
  if (profBtn) profBtn.onclick = () => { state.prevRouteBeforeProfile = "home"; state.route = "profile"; render(); };
  const crBtn = document.getElementById("home-create-room");
  if (crBtn) crBtn.onclick = () => openRoomPrivacyChoiceModal((isPub) => onlineCreateRoom(isPub));
  const pubBtn = document.getElementById("home-public-rooms");
  if (pubBtn) pubBtn.onclick = () => openPublicRoomsModal("spy", (code) => { state.joinCode = code; onlineJoinRoom(); }, state.category);
  const codeInp = document.getElementById("home-join-code");
  const errEl = document.getElementById("home-code-err");
  const jBtn = document.getElementById("home-join-btn");
  if (codeInp) {
    codeInp.oninput = (e) => {
      state.joinCode = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      codeInp.value = state.joinCode;
      codeInp.classList.remove("code-input-err");
      codeInp.placeholder = "A1B2C3";
      errEl?.classList.remove("show");
    };
  }
  const pBtn = document.getElementById("home-paste-code");
  if (pBtn) {
    pBtn.onclick = async () => {
      const raw = await readClipboardSafe();
      const txt = raw.trim().replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      if (txt) {
        state.joinCode = txt;
        if (codeInp) { codeInp.value = txt; codeInp.classList.remove("code-input-err"); }
        errEl?.classList.remove("show");
        showTopToast("Код вставлен!", "emerald");
      } else {
        showTopToast("Буфер обмена пуст", "crimson");
      }
    };
  }
  if (jBtn) {
    jBtn.onclick = () => {
      if ((state.joinCode || "").trim().length < 4) {
        codeInp?.classList.add("code-input-err");
        if (codeInp) codeInp.placeholder = tr("Введите код", "Enter code");
        errEl?.classList.add("show");
        jBtn.classList.remove("code-shake");
        void jBtn.offsetWidth;
        jBtn.classList.add("code-shake");
        codeInp?.focus();
        return;
      }
      onlineJoinRoom();
    };
  }

  document.getElementById("home-to-cats").onclick = () => {
    state.route = "categories";
    render();
  };
  document.getElementById("btn-mode-pass").onclick = () => {
    state.route = "pass_count";
    render();
  };
  const btnModeOnline = document.getElementById("btn-mode-online");
  if (btnModeOnline) btnModeOnline.onclick = () => {
    state.onlineError = "";
    state.route = "online_hub";
    render();
  };
  document.getElementById("btn-deck").onclick = () => {
    state.deckSearch = "";
    state.route = "deck";
    render();
  };
  document.getElementById("btn-rules").onclick = () => {
    state.route = "rules";
    render();
  };
}

function renderPassCount() {
  const cat = currentCat();
  const maxS = maxSpiesFor(state.playerCount);
  if (state.spyCount > maxS) state.spyCount = maxS;

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="back-home">←</button>
        <div>
          <div class="topbar-sub">Шпион • ${esc(cat.title)} • Шаг 1</div>
          <div class="topbar-title">На одном телефоне</div>
        </div>
      </div>

      <div class="lobby-game-banner">
        <img src="${cat.icon}" alt="${esc(cat.title)}" style="${cat.isClassicSpy ? "background:#fff;" : ""}" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:var(--gold);">Выбранная категория</div>
          <div style="font-size:17px;font-weight:800;color:var(--text);margin-top:2px;">Шпион • ${esc(cat.title)}</div>
        </div>
      </div>

      <div class="glass-card gold" style="text-align:center;">
        <div class="eyebrow">Количество игроков</div>
        <div class="stepper">
          <button class="stepper-btn" id="cnt-minus" ${state.playerCount <= 3 ? "disabled" : ""}>−</button>
          <div class="stepper-val">${state.playerCount}</div>
          <button class="stepper-btn" id="cnt-plus">+</button>
        </div>
        <div class="chips" style="justify-content:center;">
          ${[3, 4, 5, 6, 7, 8, 10, 12]
            .map((n) => `<button class="chip ${state.playerCount === n ? "active" : ""}" data-cnt="${n}">${n}</button>`)
            .join("")}
        </div>
      </div>

      <div class="glass-card">
        <div style="font-weight:600;margin-bottom:10px;">Количество шпионов</div>
        <div class="segmented">
          ${[1, 2, 3]
            .map(
              (s) =>
                `<button class="seg-btn ${state.spyCount === s ? "active" : ""}" data-spy="${s}" ${s > maxS ? "disabled" : ""}>${s}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="glass-card">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-weight:600;">⏱ Таймер раунда</div>
          <div id="pass-timer-label" style="color:var(--gold);font-weight:700;font-size:13px;">${formatTimerLabel(state.timerSeconds)}</div>
        </div>
        <div class="chips">
          ${[0, 3, 5, 8, 10, 15]
            .map(
              (m) =>
                `<button class="chip ${state.timerSeconds === m * 60 && !state.customMinText && !state.customSecText ? "active" : ""}" data-time="${m}">${m === 0 ? "Без таймера" : m + " мин"}</button>`
            )
            .join("")}
        </div>
        <div class="compact-time-row">
          <span style="font-size:13px;color:var(--text-sec);">Своё время</span>
          <div class="compact-time-boxes">
            <div class="time-box">
              <input id="pass-custom-min" inputmode="numeric" maxlength="3" placeholder="00" value="${esc(state.customMinText)}" />
              <span>мин</span>
            </div>
            <span class="time-colon">:</span>
            <div class="time-box">
              <input id="pass-custom-sec" inputmode="numeric" maxlength="2" placeholder="00" value="${esc(state.customSecText)}" />
              <span>сек</span>
            </div>
          </div>
        </div>
      </div>

      <div class="glass-card">
        <div class="row-between">
          <div>
            <div style="font-weight:700;">🎲 ${tr("Режим «Хаос»", "Chaos Mode")}</div>
            <div style="font-size:12.5px;color:var(--text-sec);margin-top:2px;">
              ${tr("20% все шпионы, 20% все мирные, 60% обычный раунд", "20% all spies, 20% all civilians, 60% normal")}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="hs-pool-state ${state.chaosMode ? "on" : ""}">${state.chaosMode ? "ON" : "OFF"}</span>
            <button class="toggle-switch ${state.chaosMode ? "on" : ""}" id="toggle-pass-chaos" aria-label="Chaos Mode">
              <span class="toggle-knob"></span>
            </button>
          </div>
        </div>
      </div>

      <div class="glass-card" style="${state.spyCount >= 2 || state.chaosMode ? "" : "opacity:0.5;"}">
        <div class="row-between">
          <div style="padding-right:8px;">
            <div style="font-weight:700;">⚖️ ${tr("Изгнание до победы", "Multi-Exile Mode")}</div>
            <div style="font-size:12.5px;color:var(--text-sec);margin-top:2px;">
              ${state.spyCount >= 2 || state.chaosMode
                ? tr("Роль изгнанного скрыта - изгоняйте игроков, пока не выгоните всех шпионов", "Exiled role stays hidden until all spies are exiled")
                : tr("Доступно при 2+ шпионах или в Режиме «Хаос»", "Available with 2+ spies or in Chaos Mode")}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="hs-pool-state ${state.multiExileMode && (state.spyCount >= 2 || state.chaosMode) ? "on" : ""}">${state.multiExileMode && (state.spyCount >= 2 || state.chaosMode) ? "ON" : "OFF"}</span>
            <button class="toggle-switch ${state.multiExileMode && (state.spyCount >= 2 || state.chaosMode) ? "on" : ""}" id="toggle-pass-multiexile" ${state.spyCount >= 2 || state.chaosMode ? "" : "disabled"}>
              <span class="toggle-knob"></span>
            </button>
          </div>
        </div>
      </div>

      ${currentCat().isHearthstone ? renderHsPoolSelectorHtml() : ""}
      ${currentCat().isDota ? renderDotaPoolSelectorHtml() : ""}
      ${currentCat().isClassicSpy ? renderClassicPoolSelectorHtml() : ""}
      ${state.category === "mix" ? `<button class="btn-outline" id="btn-pass-mix-cfg" style="margin-bottom:8px;">🧩 Настроить категории и подсписки микса (${activeGameCards().length} карт)</button>` : ""}

      ${(() => {
        const poolMissing = (currentCat().isHearthstone && !hasAnyHsPool()) || (currentCat().isDota && !hasAnyDotaPool());
        return `
          <button class="btn-gold ${poolMissing ? "btn-soft-disabled" : ""}" id="btn-next-names" style="margin-top:8px;">
            ${tr("Далее - имена игроков →", "Next - Player Names →")}
          </button>
          <div id="pass-pool-error" class="pool-error-hint" style="display:none;">
            ${tr("Нужно выбрать хотя бы один набор карточек!", "Select at least one card pool!")}
          </div>
        `;
      })()}
    </div>
  `;

  if (currentCat().isHearthstone) {
    bindHsPoolSelector(() => renderPassCount());
  }
  if (currentCat().isDota) {
    bindDotaPoolSelector(() => renderPassCount());
  }
  if (currentCat().isClassicSpy) {
    bindClassicPoolSelector(() => renderPassCount());
  }

  document.getElementById("back-home").onclick = () => {
    state.route = state.offlineDirectPlay ? "categories" : "home";
    render();
  };
  const mixCfgBtn = document.getElementById("btn-pass-mix-cfg");
  if (mixCfgBtn) mixCfgBtn.onclick = () => openMixConfigModal(true);
  const multiExBtn = document.getElementById("toggle-pass-multiexile");
  if (multiExBtn) {
    multiExBtn.onclick = () => {
      if (state.spyCount < 2 && !state.chaosMode) return;
      state.multiExileMode = !state.multiExileMode;
      renderPassCount();
    };
  }
  document.getElementById("cnt-minus").onclick = () => {
    if (state.playerCount > 3) {
      state.playerCount -= 1;
      render();
    }
  };
  document.getElementById("cnt-plus").onclick = () => {
    if (state.playerCount < 30) {
      state.playerCount += 1;
      render();
    }
  };
  appEl.querySelectorAll("[data-cnt]").forEach((btn) => {
    btn.onclick = () => {
      state.playerCount = Number(btn.dataset.cnt);
      render();
    };
  });
  appEl.querySelectorAll("[data-spy]").forEach((btn) => {
    btn.onclick = () => {
      state.spyCount = Number(btn.dataset.spy);
      if (state.spyCount < 2 && !state.chaosMode) state.multiExileMode = false;
      render();
    };
  });
  appEl.querySelectorAll("[data-time]").forEach((btn) => {
    btn.onclick = () => {
      state.timerSeconds = Number(btn.dataset.time) * 60;
      state.customMinText = "";
      state.customSecText = "";
      render();
    };
  });
  const syncCustomPassTimer = () => {
    const m = Math.min(120, Number(state.customMinText || 0));
    const s = Math.min(59, Number(state.customSecText || 0));
    state.timerSeconds = m * 60 + s;
    const lbl = document.getElementById("pass-timer-label");
    if (lbl) lbl.textContent = formatTimerLabel(state.timerSeconds);
    appEl.querySelectorAll("[data-time]").forEach((b) => b.classList.remove("active"));
  };
  document.getElementById("pass-custom-min").oninput = (e) => {
    const d = e.target.value.replace(/\D/g, "").slice(0, 3);
    state.customMinText = d;
    e.target.value = d;
    syncCustomPassTimer();
  };
  document.getElementById("pass-custom-sec").oninput = (e) => {
    let d = e.target.value.replace(/\D/g, "").slice(0, 2);
    if (d && Number(d) > 59) d = "59";
    state.customSecText = d;
    e.target.value = d;
    syncCustomPassTimer();
  };
  const passChaosBtn = document.getElementById("toggle-pass-chaos");
  if (passChaosBtn) {
    passChaosBtn.onclick = () => {
      state.chaosMode = !state.chaosMode;
      if (!state.chaosMode && state.spyCount < 2) state.multiExileMode = false;
      renderPassCount();
    };
  }
  document.getElementById("btn-next-names").onclick = () => {
    const poolMissing = (currentCat().isHearthstone && !hasAnyHsPool()) || (currentCat().isDota && !hasAnyDotaPool());
    if (poolMissing) {
      vibratePattern([28, 36, 28]);
      const btn = document.getElementById("btn-next-names");
      const err = document.getElementById("pass-pool-error");
      if (err) err.style.display = "block";
      if (btn) {
        btn.classList.remove("shake-anim");
        void btn.offsetWidth;
        btn.classList.add("shake-anim");
      }
      return;
    }
    syncNameInputs(state.playerCount);
    state.route = "pass_names";
    render();
  };
}

function renderPassNames() {
  const cat = currentCat();
  const filledCount = state.nameInputs.filter((s) => s.trim().length > 0).length;
  const noneFilled = filledCount === 0;
  const allFilled = filledCount === state.nameInputs.length;
  const canStart = noneFilled || allFilled;

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="back-count">←</button>
        <div>
          <div class="topbar-sub">Шпион • ${esc(cat.title)} • Шаг 2 (${state.playerCount} чел.)</div>
          <div class="topbar-title">На одном телефоне</div>
        </div>
      </div>

      <div class="lobby-game-banner">
        <img src="${cat.icon}" alt="${esc(cat.title)}" style="${cat.isClassicSpy ? "background:#fff;" : ""}" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:var(--gold);">Выбранная категория</div>
          <div style="font-size:17px;font-weight:800;color:var(--text);margin-top:2px;">Шпион • ${esc(cat.title)}</div>
        </div>
      </div>

      <div class="glass-card gold">
        <div style="font-weight:600;margin-bottom:4px;">Введите имена игроков</div>
        <div style="font-size:13px;color:var(--text-sec);margin-bottom:14px;">
          Оставьте все поля пустыми для игры с именами «Игрок 1..${state.playerCount}» или заполните каждое поле.
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${state.nameInputs
            .map(
              (val, idx) =>
                `<input class="input" data-name-idx="${idx}" placeholder="Игрок ${idx + 1}" value="${esc(val)}" />`
            )
            .join("")}
        </div>
      </div>

      <button class="btn-gold" id="btn-start-pass" ${canStart ? "" : "disabled"}>
        ${canStart ? "▶ Начать игру" : `Заполните все имена (${filledCount}/${state.nameInputs.length})`}
      </button>

      ${
        filledCount > 0
          ? `<button class="btn-outline crimson" id="btn-clear-names" style="margin-top:10px;">🗑 Очистить имена</button>`
          : ""
      }
    </div>
  `;

  document.getElementById("back-count").onclick = () => {
    state.route = "pass_count";
    render();
  };

  appEl.querySelectorAll("[data-name-idx]").forEach((inp) => {
    inp.oninput = (e) => {
      const idx = Number(inp.dataset.nameIdx);
      state.nameInputs[idx] = e.target.value;
      const fc = state.nameInputs.filter((s) => s.trim().length > 0).length;
      const ok = fc === 0 || fc === state.nameInputs.length;
      const btn = document.getElementById("btn-start-pass");
      if (btn) {
        btn.disabled = !ok;
        btn.textContent = ok ? "▶ Начать игру" : `Заполните все имена (${fc}/${state.nameInputs.length})`;
      }
      if ((fc > 0) !== Boolean(document.getElementById("btn-clear-names"))) {
        const pos = e.target.selectionStart;
        renderPassNames();
        const again = appEl.querySelector(`[data-name-idx="${idx}"]`);
        if (again) {
          again.focus();
          again.setSelectionRange(pos, pos);
        }
      }
    };
  });

  const clearBtn = document.getElementById("btn-clear-names");
  if (clearBtn) {
    clearBtn.onclick = () => {
      state.nameInputs = Array(state.playerCount).fill("");
      saveCustomNames([]);
      renderPassNames();
    };
  }

  document.getElementById("btn-start-pass").onclick = (ev) => {
    const fc = state.nameInputs.filter((s) => s.trim().length > 0).length;
    if (fc > 0 && fc < state.nameInputs.length) return;
    triggerWaterDropTransition(ev, () => {
      const names =
        fc === 0
          ? Array.from({ length: state.playerCount }, (_, i) => `Игрок ${i + 1}`)
          : state.nameInputs.map((s) => s.trim());
      if (fc > 0) saveCustomNames(names);

      state.passRound = createRoundData(names, state.spyCount, state.chaosMode);
      state.cardFlipped = false;
      state.remainingSec = state.timerSeconds;
      state.timerPaused = false;
      state.route = "pass_reveal";
      vibrateRoundStart();
      playGameStart();
      render();
    });
  };
}

function renderPassReveal() {
  const r = state.passRound;
  if (!r) return;
  const p = r.players[r.currentIndex];
  const isLast = r.currentIndex + 1 >= r.players.length;
  const allies = p.isSpy && r.chaosEvent !== "all_spies"
    ? r.players.filter((x) => x.isSpy && x.id !== p.id).map((x) => x.name)
    : [];

  appEl.innerHTML = `
    <div class="screen" style="align-items:center;">
      <div class="topbar" style="width:100%;">
        <button class="back-btn" id="back-names">←</button>
        <div>
          <div class="topbar-sub">Шпион • ${esc(currentCat().title)} • Раздача карт</div>
          <div class="topbar-title">Игрок ${r.currentIndex + 1} из ${r.players.length}</div>
        </div>
      </div>

      <div class="flip-scene" id="flip-scene">
        <div class="flip-card ${state.cardFlipped ? "flipped" : ""}" id="flip-card">
          <div class="flip-face flip-front">
            <span class="pill">СЕКРЕТНАЯ КАРТА</span>
            <div style="width:86px;height:86px;border-radius:50%;margin:24px 0;background:rgba(232,200,114,0.12);border:1.5px solid rgba(212,175,55,0.5);display:grid;place-items:center;font-size:34px;">👁</div>
            <div style="font-size:26px;font-weight:800;">${esc(p.name)}</div>
            <div style="font-size:13px;color:var(--text-sec);margin-top:8px;line-height:1.4;">
              Убедитесь, что никто не смотрит в экран,<br/>и нажмите на карту
            </div>
          </div>
          <div class="flip-face flip-back ${p.isSpy ? "spy" : ""}" style="${!p.isSpy ? `border-color:${rarityHexCss(r.card.rarity, currentCat().id, r.card)};` : ""}">
            <span class="pill ${p.isSpy ? "crimson" : ""}">${p.isSpy ? "ВЫ - ШПИОН" : "МИРНЫЙ ИГРОК"}</span>
            ${
              p.isSpy
                ? `
                <img class="spy-art-large" src="assets/spy.jpg" alt="Шпион" style="margin:18px 0 14px;" />
                <div style="font-size:26px;font-weight:900;color:var(--crimson);letter-spacing:2px;">ШПИОН</div>
                <div style="font-size:13px;color:var(--text-sec);margin-top:6px;">
                  ${allies.length ? `Напарник: ${esc(allies.join(", "))}<br/>` : ""}${currentCat().isClassicSpy ? "Вы не знаете загаданную локацию. Маскируйтесь!" : currentCat().id === "gibdd" ? "Вы не знаете загаданный знак ГИБДД. Маскируйтесь!" : currentCat().id === "mix" ? "Вы не знаете загаданную карту из микса. Маскируйтесь!" : currentCat().isMinecraft ? "Вы не знаете загаданного моба Minecraft. Маскируйтесь!" : currentCat().isDota ? (state.dotaPools.items ? "Вы не знаете загаданную карту Dota 2. Маскируйтесь!" : "Вы не знаете загаданного героя Dota 2. Маскируйтесь!") : currentCat().isHearthstone ? "Вы не знаете карту/героя Hearthstone. Маскируйтесь!" : currentCat().hasElixir ? "Вы не знаете карту Clash Royale. Маскируйтесь!" : "Вы не знаете персонажа Brawl Stars. Маскируйтесь!"}
                </div>
              `
                : `
                ${r.card.emoji ? `<div class="loc-emoji-large">${esc(r.card.emoji)}</div>` : `<img class="card-art-large" src="${r.card._folder === "dota2_heroes" && r.card.fullArtFile ? `assets/dota2_renders/${encodeURIComponent(r.card.fullArtFile)}` : cardImgUrl(r.card)}" alt="${esc(locName(r.card))}" ${hsImgAttrs(r.card)} style="margin:14px 0 12px;${r.card._folder === "mc_mobs" || currentCat().isMinecraft ? "aspect-ratio:1/1;object-fit:contain;padding:10px;background:rgba(5,5,7,0.55);" : r.card._folder === "dota2_items" ? "width:76%;max-width:220px;aspect-ratio:11/8;object-fit:cover;border-radius:16px;" : r.card._folder === "dota2_heroes" || currentCat().isDota ? "width:82%;max-width:250px;aspect-ratio:1/1;object-fit:contain;padding:6px;background:radial-gradient(circle at 50% 56%, rgba(232,200,114,0.18), rgba(5,5,7,0.88) 76%);border-radius:18px;" : r.card._folder === "gibdd" ? "aspect-ratio:1/1;object-fit:contain;padding:12px;background:#fff;border-radius:18px;" : r.card._folder === "cards" || r.card._folder === "hs_cards" ? "" : currentCat().isSquare ? "aspect-ratio:1/1;object-fit:cover;" : ""}" />`}
                <div style="font-size:24px;font-weight:900;color:var(--gold);">${esc(locName(r.card))}</div>
                <div style="font-size:13.5px;font-weight:600;color:var(--text-sec);margin-top:4px;">${currentCat().isClassicSpy ? `${esc(locType(r.card))} • ${tr("Вычислите шпиона, не называя локацию", "Find the spy without naming the location")}` : currentCat().isMinecraft ? `${esc(locType(r.card))} • ${tr("Вычислите шпиона, не называя моба", "Find the spy without naming the mob")}` : currentCat().isDota ? `${esc(locRarity(r.card))} • ${esc(locType(r.card))} • ${tr("Не называйте напрямую", "Don't name it directly")}` : tr("Вычислите шпиона, не называя карту", "Find the spy without naming the card")}</div>
              `
            }
          </div>
        </div>
      </div>

      <div style="margin-top:auto;width:100%;padding-top:18px;">
        <button class="btn-gold" id="btn-next-player" style="${state.cardFlipped ? "" : "display:none;"}">
          ${isLast ? "Скрыть и начать раунд" : "Скрыть и передать дальше"}
        </button>
        <div id="pass-hint" style="text-align:center;color:var(--text-sec);font-size:14px;padding:12px 0;${state.cardFlipped ? "display:none;" : ""}">
          Передайте телефон игроку <b>${esc(p.name)}</b>
        </div>
      </div>
    </div>
  `;

  document.getElementById("back-names").onclick = () => {
    showExitConfirmModal(() => {
      state.passRound = null;
      state.route = state.offlineDirectPlay ? "games" : "start";
      render();
    });
  };

  let revealedOnce = Boolean(state.cardFlipped);
  document.getElementById("flip-scene").onclick = () => {
    state.cardFlipped = !state.cardFlipped;
    if (state.cardFlipped) revealedOnce = true;
    vibratePattern(20);
    playCardFlip();
    document.getElementById("flip-card").classList.toggle("flipped", state.cardFlipped);
    document.getElementById("btn-next-player").style.display = revealedOnce ? "inline-flex" : "none";
    document.getElementById("pass-hint").style.display = revealedOnce ? "none" : "block";
  };

  document.getElementById("btn-next-player").onclick = () => {
    playCardToDeck();
    state.cardFlipped = false;
    if (isLast) {
      state.route = "pass_play";
      startPassTimer();
      vibrateRoundStart();
    } else {
      r.currentIndex += 1;
    }
    render();
  };
}

function renderPassPlay() {
  const r = state.passRound;
  if (!r) return;
  const spiesCount = r.players.filter((p) => p.isSpy).length;
  const displaySpies = state.chaosMode ? `${state.spyCount} 🎲` : String(spiesCount);

  const hsHint = currentCat().isHearthstone
    ? formatHsPoolsShort(currentHsPoolIds())
    : currentCat().isDota
      ? formatDotaPoolsShort(currentDotaPoolIds())
      : "";
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="back-setup">←</button>
        <div>
          <div class="topbar-sub">Шпион • ${esc(currentCat().title)} • Обсуждение</div>
          <div class="topbar-title">На одном телефоне</div>
        </div>
        <div class="topbar-settings-badge">
          <div>⚙ Шпионов: ${displaySpies}</div>
          <div>⏱ ${esc(formatTimerLabel(state.timerSeconds))}${hsHint ? ` • ${esc(hsHint)}` : ""}</div>
        </div>
      </div>

      <div class="glass-card gold" style="text-align:center;padding:24px 18px;">
        ${
          state.timerSeconds > 0
            ? `
            <span class="pill ${state.remainingSec <= 60 ? "crimson" : ""}" id="live-timer-pill">
              ${state.remainingSec === 0 ? "ВРЕМЯ ВЫШЛО!" : "ТАЙМЕР"}
            </span>
            <div class="timer-display ${state.remainingSec <= 60 ? "urgent" : ""}" id="live-timer-val">
              ${formatMMSS(state.remainingSec)}
            </div>
            <button class="chip" id="btn-pause-timer" style="margin-bottom:18px;">
              ${state.timerPaused ? "▶ Продолжить" : "⏸ Пауза"}
            </button>
          `
            : `<span class="pill" style="margin-bottom:16px;">РАУНД ИДЁТ • БЕЗ ТАЙМЕРА</span>`
        }
        <div style="font-size:13px;color:var(--text-sec);margin-top:6px;">Первым задаёт вопрос</div>
        <div style="font-size:28px;font-weight:800;color:var(--gold);margin:6px 0 12px;">${esc(r.firstPlayerName)}</div>
        <div style="font-size:13px;color:var(--text-sec);">Шпионов: ${displaySpies} • Игроков: ${r.players.length}</div>
      </div>

      <button class="btn-outline" id="btn-open-deck-overlay">🃏 Открыть ${esc(currentCat().deckTitle.toLowerCase())} (${activeGameCards().length})</button>

      ${(() => {
        if (!state.multiExileMode || (state.spyCount < 2 && !state.chaosMode)) return "";
        r.exiledIdx = r.exiledIdx || [];
        const exiledSet = new Set(r.exiledIdx);
        const aliveList = r.players.map((p, i) => ({ ...p, idx: i })).filter((p) => !exiledSet.has(p.idx));
        const exiledNames = r.exiledIdx.map((i) => r.players[i]?.name).filter(Boolean);
        return `
          <div class="glass-card" style="margin-top:12px;">
            <div style="font-weight:800;font-size:13.5px;color:var(--gold);margin-bottom:6px;">⚖️ Изгнание до победы (роли скрыты)</div>
            ${exiledNames.length ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">🚪 Изгнаны: ${esc(exiledNames.join(", "))}</div>` : ""}
            <div style="font-size:12px;color:var(--text-sec);margin-bottom:8px;">Нажмите на игрока, которого решили изгнать на голосовании:</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${aliveList.map((p) => `<button class="chip" data-pass-exile="${p.idx}">🚪 ${esc(p.name)}</button>`).join("")}
            </div>
          </div>
        `;
      })()}

      <div style="margin-top:auto;padding-top:20px;">
        <button class="btn-gold" id="btn-reveal-round">👁 ${currentCat().isClassicSpy ? "Раскрыть шпиона и локацию" : currentCat().id === "gibdd" ? "Раскрыть шпиона и знак" : currentCat().id === "mix" ? "Раскрыть шпиона и карту" : currentCat().isMinecraft ? "Раскрыть шпиона и моба" : currentCat().isDota ? (state.dotaPools.items ? "Раскрыть шпиона и карту" : "Раскрыть шпиона и героя") : currentCat().hasElixir || currentCat().isHearthstone ? "Раскрыть шпиона и карту" : "Раскрыть шпиона и бойца"}</button>
      </div>
    </div>
  `;

  document.getElementById("back-setup").onclick = () => {
    showExitConfirmModal(() => {
      stopPassTimer();
      state.passRound = null;
      state.route = state.offlineDirectPlay ? "games" : "start";
      render();
    });
  };
  appEl.querySelectorAll("[data-pass-exile]").forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.passExile);
      r.exiledIdx = r.exiledIdx || [];
      if (r.exiledIdx.includes(idx)) return;
      r.exiledIdx.push(idx);
      const exSet = new Set(r.exiledIdx);
      const alive = r.players.filter((_, i) => !exSet.has(i));
      const aliveSpies = alive.filter((p) => p.isSpy).length;
      const aliveCivs = alive.filter((p) => !p.isSpy).length;
      const totalSpies = r.players.filter((p) => p.isSpy).length;
      if ((totalSpies > 0 && aliveSpies === 0) || aliveSpies >= aliveCivs || alive.length <= 2) {
        r.exileEndBanner =
          totalSpies > 0 && aliveSpies === 0
            ? "🎉 Все шпионы изгнаны! Победа мирных!"
            : "🔪 Шпионы взяли верх! Победа шпионов!";
        stopPassTimer();
        vibrateRoundEnd();
        playVictory();
        state.route = "pass_result";
        render();
        return;
      }
      showTopToast(`🚪 ${r.players[idx]?.name} изгнан! Роль скрыта — игра продолжается.`, "gold");
      renderPassPlay();
    };
  });
  const pauseBtn = document.getElementById("btn-pause-timer");
  if (pauseBtn) {
    pauseBtn.onclick = () => {
      state.timerPaused = !state.timerPaused;
      renderPassPlay();
    };
  }
  document.getElementById("btn-open-deck-overlay").onclick = () => openDeckOverlay();
  document.getElementById("btn-reveal-round").onclick = () => {
    stopPassTimer();
    vibrateRoundEnd();
    playVictory();
    state.route = "pass_result";
    render();
  };
}

function renderPassResult() {
  const r = state.passRound;
  if (!r) return;

  triggerVictoryConfetti();
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="back-home-res">←</button>
        <div>
          <div class="topbar-sub">Шпион • ${esc(currentCat().title)} • Итоги раунда</div>
          <div class="topbar-title">На одном телефоне</div>
        </div>
      </div>

      <div class="glass-card gold" style="text-align:center;padding:20px;">
        ${
          r.chaosEvent === "all_spies"
            ? `<div style="margin-bottom:8px;"><span class="pill crimson">🎲 ХАОС: ВСЕ БЫЛИ ШПИОНАМИ!</span></div>`
            : r.chaosEvent === "no_spies"
              ? `<div style="margin-bottom:8px;"><span class="pill emerald">🎲 ХАОС: ШПИОНОВ НЕ БЫЛО!</span></div>`
              : ""
        }
        ${r.exileEndBanner ? `<div style="margin-bottom:8px;"><span class="pill emerald">${esc(r.exileEndBanner)}</span></div>` : ""}
        <span class="pill">${currentCat().isClassicSpy ? tr("ЗАГАДАННАЯ ЛОКАЦИЯ", "SECRET LOCATION") : currentCat().id === "gibdd" ? tr("ЗАГАДАННЫЙ ЗНАК ГИБДД", "SECRET ROAD SIGN") : currentCat().id === "mix" ? tr("ЗАГАДАННАЯ КАРТА", "SECRET CARD") : currentCat().isMinecraft ? tr("ЗАГАДАННЫЙ МОБ", "SECRET MOB") : currentCat().isDota ? (r.card._folder === "dota2_items" ? tr("ЗАГАДАННЫЙ ПРЕДМЕТ", "SECRET ITEM") : tr("ЗАГАДАННЫЙ ГЕРОЙ", "SECRET HERO")) : currentCat().hasElixir || currentCat().isHearthstone ? tr("ЗАГАДАННАЯ КАРТА", "SECRET CARD") : tr("ЗАГАДАННЫЙ ПЕРСОНАЖ", "SECRET BRAWLER")}</span>
        ${
          r.card.emoji
            ? `<div class="loc-emoji-large">${esc(r.card.emoji)}</div>`
            : `<div style="margin:16px auto 12px;width:${r.card._folder === "dota2_items" ? "76%" : r.card._folder === "dota2_heroes" || currentCat().isDota ? "90%" : "78%"};max-width:${r.card._folder === "dota2_items" ? "240px" : r.card._folder === "dota2_heroes" || currentCat().isDota ? "320px" : "280px"};">
                <img src="${r.card._folder === "dota2_heroes" && r.card.fullArtFile ? `assets/dota2_renders/${encodeURIComponent(r.card.fullArtFile)}` : cardImgUrl(r.card)}" alt="${esc(locName(r.card))}" ${hsImgAttrs(r.card)} style="width:100%;aspect-ratio:${r.card._folder === "dota2_items" ? "11/8" : r.card._folder === "hs_cards" || currentCat().isHearthstone ? "404/558" : r.card._folder === "dota2_heroes" || currentCat().isDota ? "1/1" : r.card._folder === "cards" ? "97/120" : currentCat().isSquare ? "1/1" : "97/120"};object-fit:${r.card._folder === "hs_cards" || r.card._folder === "mc_mobs" || r.card._folder === "gibdd" || currentCat().isHearthstone || currentCat().isMinecraft || ((r.card._folder === "dota2_heroes" || currentCat().isDota) && r.card._folder !== "dota2_items") ? "contain" : currentCat().isSquare || currentCat().isDota ? "cover" : "fill"};${r.card._folder === "gibdd" ? "padding:14px;background:#fff;" : r.card._folder === "mc_mobs" || currentCat().isMinecraft ? "padding:12px;background:rgba(5,5,7,0.55);" : r.card._folder === "dota2_heroes" || (currentCat().isDota && r.card._folder !== "dota2_items") ? "padding:8px;background:radial-gradient(circle at 50% 56%, rgba(232,200,114,0.18), rgba(5,5,7,0.88) 76%);" : ""}border-radius:18px;display:block;" />
              </div>`
        }
        <div style="font-size:26px;font-weight:800;color:var(--gold);">${esc(locName(r.card))}</div>
      </div>

      <div class="glass-card">
        <div style="font-weight:700;margin-bottom:10px;">Роли игроков</div>
        ${r.players
          .map(
            (p) => `
          <div class="row-between" style="padding:6px 0;">
            <span style="font-weight:${p.isSpy ? "700" : "400"};">${esc(p.name)}</span>
            <span class="pill ${p.isSpy ? "crimson" : ""}">${p.isSpy ? "ШПИОН" : "МИРНЫЙ"}</span>
          </div>
        `
          )
          .join("")}
      </div>

      <button class="btn-gold" id="btn-again">🔄 Новый раунд с теми же игроками</button>
      <button class="btn-outline" id="btn-change-params" style="margin-top:10px;">Изменить параметры / игроков</button>
    </div>
  `;

  document.getElementById("back-home-res").onclick = () => {
    showExitConfirmModal(() => {
      state.route = state.offlineDirectPlay ? "games" : "start";
      render();
    });
  };
  document.getElementById("btn-again").onclick = (ev) => {
    triggerWaterDropTransition(ev, () => {
      state.passRound = createRoundData(r.players.map((p) => p.name), state.spyCount, state.chaosMode);
      state.cardFlipped = false;
      state.remainingSec = state.timerSeconds;
      state.timerPaused = false;
      state.route = "pass_reveal";
      vibrateRoundStart();
      playGameStart();
      render();
    });
  };
  document.getElementById("btn-change-params").onclick = () => {
    state.passRound = null;
    state.route = "pass_count";
    render();
  };
}

function renderOnlineHub() {
  const cat = currentCat();
  const user = getCurrentUser();
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="back-home">←</button>
        <div>
          <div class="topbar-sub">Шпион • ${esc(cat.title)}</div>
          <div class="topbar-title">${tr("Онлайн по коду", "Online by Code")}</div>
        </div>
      </div>

      <div class="lobby-game-banner">
        <img src="${cat.icon}" alt="${esc(cat.title)}" style="${cat.isClassicSpy ? "background:#fff;" : ""}" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:var(--gold);">${tr("Выбранный режим", "Selected Mode")}</div>
          <div style="font-size:17px;font-weight:800;color:var(--text);margin-top:2px;">Шпион • ${esc(cat.title)}</div>
        </div>
      </div>

      ${state.onlineError ? `<div class="error-box">${esc(state.onlineError)}</div>` : ""}

      ${
        !user
          ? `
          <div class="glass-card gold" style="text-align:center;padding:24px 18px;">
            <div style="font-size:34px;margin-bottom:8px;">👤</div>
            <div style="font-size:19px;font-weight:800;margin-bottom:6px;">${tr("Войдите в аккаунт", "Sign In Required")}</div>
            <div style="font-size:13.5px;color:var(--text-sec);margin-bottom:16px;">
              ${tr("Для онлайн-игры создайте или войдите в свой профиль - ник и аватар подтянутся автоматически.", "Sign in or create an account to play online - your nickname and avatar are used automatically.")}
            </div>
            <button class="btn-gold" id="btn-online-go-profile">👤 ${tr("Войти / Создать аккаунт", "Sign In / Create Account")}</button>
          </div>
        `
          : `
          <div class="glass-card gold clickable" id="btn-online-open-profile" style="padding:14px 16px;">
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

          <button class="btn-gold" id="btn-create-room" ${state.onlineLoading ? "disabled" : ""}>
            ${state.onlineLoading ? tr("Загрузка...", "Loading...") : tr("＋ Создать комнату", "＋ Create Room")}
          </button>

          <button class="btn-outline" id="btn-spy-public-rooms" style="border-color:rgba(74,222,128,0.55);color:#4ade80;">
            🌐 ${tr("Публичные комнаты", "Public Rooms")}
          </button>

          <fieldset class="join-code-fieldset">
            <legend class="join-code-legend">${tr("Вход по коду", "Join by Code")}</legend>
            <div class="code-input-row">
              <input class="input code-input" id="online-code" maxlength="8" placeholder="A1B2C3" value="${esc(state.joinCode)}" />
              <button type="button" class="paste-code-btn" id="btn-paste-online-code" title="${tr("Вставить код из буфера обмена", "Paste room code")}">
                <span>📋</span><span>${tr("Вставить", "Paste")}</span>
              </button>
            </div>
            <div class="code-err-hint" id="online-code-err">${tr("Введите код комнаты (например, A1B2C3)", "Enter room code (e.g. A1B2C3)")}</div>
            <button class="btn-gold" id="btn-join-room" style="margin-top:12px;" ${state.onlineLoading ? "disabled" : ""}>
              ${state.onlineLoading ? tr("Подключение...", "Connecting...") : tr("🔑 Войти в комнату", "🔑 Join Room")}
            </button>
          </fieldset>
        `
      }
    </div>
  `;

  document.getElementById("back-home").onclick = () => {
    state.route = state.offlineDirectPlay ? "categories" : "home";
    render();
  };
  const mixCfgBtn = document.getElementById("btn-pass-mix-cfg");
  if (mixCfgBtn) mixCfgBtn.onclick = () => openMixConfigModal(true);
  const multiExBtn = document.getElementById("toggle-pass-multiexile");
  if (multiExBtn) {
    multiExBtn.onclick = () => {
      if (state.spyCount < 2 && !state.chaosMode) return;
      state.multiExileMode = !state.multiExileMode;
      renderPassCount();
    };
  }

  if (!user) {
    document.getElementById("btn-online-go-profile").onclick = () => {
      state.prevRouteBeforeProfile = "online_hub";
      state.route = "profile";
      render();
    };
    return;
  }

  document.getElementById("btn-online-open-profile").onclick = () => {
    state.prevRouteBeforeProfile = "online_hub";
    state.route = "profile";
    render();
  };
  document.getElementById("btn-create-room").onclick = () =>
    openRoomPrivacyChoiceModal((isPub) => onlineCreateRoom(isPub));
  const spyPubBtn = document.getElementById("btn-spy-public-rooms");
  if (spyPubBtn) {
    spyPubBtn.onclick = () =>
      openPublicRoomsModal("spy", (code) => {
        state.joinCode = code;
        onlineJoinRoom();
      }, state.category);
  }
  const codeInp = document.getElementById("online-code");
  const codeErr = document.getElementById("online-code-err");
  const joinBtn = document.getElementById("btn-join-room");
  const syncCodeUi = () => {
    if (codeInp) {
      codeInp.value = state.joinCode;
      codeInp.classList.remove("code-input-err");
      codeInp.placeholder = "A1B2C3";
    }
    codeErr?.classList.remove("show");
    if (joinBtn) joinBtn.disabled = state.onlineLoading;
  };
  if (codeInp) {
    codeInp.oninput = (e) => {
      state.joinCode = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      syncCodeUi();
    };
  }
  const pasteBtn = document.getElementById("btn-paste-online-code");
  if (pasteBtn) {
    pasteBtn.onclick = async () => {
      const text = await readClipboardSafe();
      const cleaned = (text || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      if (cleaned) {
        state.joinCode = cleaned;
        syncCodeUi();
        pasteBtn.classList.add("pasted");
        pasteBtn.innerHTML = `<span>✓</span><span>${tr("Готово", "Done")}</span>`;
        setTimeout(() => {
          pasteBtn.classList.remove("pasted");
          pasteBtn.innerHTML = `<span>📋</span><span>${tr("Вставить", "Paste")}</span>`;
        }, 1200);
        return;
      }
      showTopToast("Буфер обмена пуст", "crimson");
      codeInp?.focus();
    };
  }
  if (joinBtn) {
    joinBtn.onclick = () => {
      if (state.joinCode.trim().length < 4) {
        codeInp?.classList.add("code-input-err");
        if (codeInp) codeInp.placeholder = tr("Введите код", "Enter code");
        codeErr?.classList.add("show");
        joinBtn.classList.remove("code-shake");
        void joinBtn.offsetWidth;
        joinBtn.classList.add("code-shake");
        codeInp?.focus();
        return;
      }
      onlineJoinRoom();
    };
  }
}

function renderOnlineRoom() {
  const r = state.onlineRoom;
  if (!r) return;
  const players = getOnlinePlayers(r);
  const isHost = r.hostId === state.myPlayerId;
  const isSpy = (r.spyIds || []).includes(state.myPlayerId);

  const roomCat = CATEGORIES[r.category] || currentCat();
  let bodyHtml = "";
  if (r.phase === "LOBBY") {
    const maxS = maxSpiesFor(Math.max(players.length, 3));
    bodyHtml = `
      <div class="lobby-game-banner">
        <img src="${roomCat.icon}" alt="${esc(roomCat.title)}" style="${roomCat.isClassicSpy ? "background:#fff;" : ""}" />
        <div style="flex:1;min-width:0;">
          <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:var(--gold);">Ожидание игры</div>
          <div style="font-size:17px;font-weight:800;color:var(--text);margin-top:2px;">Шпион • ${esc(roomCat.title)}</div>
        </div>
      </div>

      <div class="glass-card gold clickable" id="copy-code-card" style="text-align:center;">
        <div class="eyebrow">${tr("Код комнаты", "Room Code")}</div>
        <div class="code-banner">${esc(r.code)}</div>
        <div style="font-size:13px;color:${state.copiedCode ? "var(--emerald)" : "var(--gold)"};">
          ${state.copiedCode ? tr("✓ Код скопирован!", "✓ Code copied!") : tr("📋 Нажмите, чтобы скопировать код", "📋 Tap to copy code")}
        </div>
      </div>

      <button class="btn-outline" id="btn-online-qr" style="margin-bottom:10px;height:44px;">📱 ${tr("Показать QR-код для входа", "Show Join QR Code")}</button>

      <div class="glass-card">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-weight:700;">${tr("Игроки", "Players")}</div>
          <span class="pill ${players.length >= 3 ? "emerald" : ""}" style="font-size:12px;padding:4px 10px;">
            ${players.length}/3 ${players.length >= 3 ? tr("✓ Готово", "✓ Ready") : tr("мин.", "min")}
          </span>
        </div>
        ${players
          .map(
            (p, i) => `
          <div class="row-between lobby-player-row" data-lobby-player-id="${esc(p.id)}">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
              <img src="${avatarImgSrc(p)}" class="profile-avatar-xs" alt="" />
              <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${esc(p.name)}</span>
              ${isFriendUserId(p.userId) ? `<span class="pill emerald" style="font-size:10px;padding:2px 7px;flex-shrink:0;">🤝 ${tr("Друг", "Friend")}</span>` : ""}
            </div>
            ${
              p.isHost
                ? `<span class="pill">ХОСТ</span>`
                : isHost
                  ? `<button class="back-btn" data-kick-id="${esc(p.id)}" title="Исключить" style="width:32px;height:32px;font-size:14px;color:var(--crimson);border-color:rgba(229,57,53,0.4);">✕</button>`
                  : ""
            }
          </div>
        `
          )
          .join("")}
      </div>

      ${renderLobbyFriendsInviteHtml({ lobbyUserIds: players.map((p) => p.userId) })}

      ${(() => {
        const roBox = isHost ? "" : "readonly-host-box";
        const roCtrl = isHost ? "" : "readonly-host-controls";
        const lockBadge = isHost ? "" : `<span class="pill" style="font-size:10px;padding:3px 8px;color:var(--text-sec);border-color:rgba(255,255,255,0.2);">🔒 Только хост</span>`;
        const guestPoolIds = Array.isArray(r.hsPools) ? r.hsPools : [];
        const guestPoolsObj = {
          standard: guestPoolIds.includes("standard"),
          bg: guestPoolIds.includes("bg"),
          heroes: guestPoolIds.includes("heroes"),
        };
        const guestDotaIds = Array.isArray(r.dotaPools) ? r.dotaPools : r.dotaPoolsConfigured ? [] : ["heroes"];
        const guestDotaObj = {
          heroes: guestDotaIds.includes("heroes"),
          items: guestDotaIds.includes("items"),
        };
        const onlinePoolMissing = (roomCat.isHearthstone && !hasAnyHsPool()) || (roomCat.isDota && !hasAnyDotaPool());
        const effectiveSpyCount = Math.min(Math.max(1, r.spyCount || 1), maxS);
        return `
          <div class="glass-card ${roBox}">
            <div class="row-between" style="margin-bottom:10px;">
              <div style="font-weight:600;">Количество шпионов</div>
              ${lockBadge}
            </div>
            <div class="segmented ${roCtrl}">
              ${[1, 2, 3]
                .map(
                  (s) =>
                    `<button class="seg-btn ${effectiveSpyCount === s ? "active" : ""}" data-ospy="${s}" ${!isHost || s > maxS ? "disabled" : ""}>${s}</button>`
                )
                .join("")}
            </div>
          </div>
          <div class="glass-card ${roBox}">
            <div class="row-between" style="margin-bottom:10px;">
              <div style="font-weight:600;">⏱ Таймер раунда</div>
              <div style="display:flex;align-items:center;gap:8px;">
                <div id="online-timer-label" style="color:var(--gold);font-weight:700;font-size:13px;">${formatTimerLabel(r.timerSeconds || 0)}</div>
                ${lockBadge}
              </div>
            </div>
            ${
              isHost
                ? `
                <div class="chips">
                  ${[0, 3, 5, 8, 10, 15]
                    .map(
                      (m) =>
                        `<button class="chip ${(r.timerSeconds || 0) === m * 60 ? "active" : ""}" data-otime="${m}">${m === 0 ? "Без таймера" : m + " мин"}</button>`
                    )
                    .join("")}
                </div>
                <div class="compact-time-row">
                  <span style="font-size:13px;color:var(--text-sec);">Своё время</span>
                  <div class="compact-time-boxes">
                    <div class="time-box">
                      <input id="online-custom-min" inputmode="numeric" maxlength="3" placeholder="00" value="${(r.timerSeconds || 0) > 0 && ![180, 300, 480, 600, 900].includes(r.timerSeconds) ? Math.floor(r.timerSeconds / 60) : ""}" />
                      <span>мин</span>
                    </div>
                    <span class="time-colon">:</span>
                    <div class="time-box">
                      <input id="online-custom-sec" inputmode="numeric" maxlength="2" placeholder="00" value="${(r.timerSeconds || 0) > 0 && ![180, 300, 480, 600, 900].includes(r.timerSeconds) ? String(r.timerSeconds % 60).padStart(2, "0") : ""}" />
                      <span>сек</span>
                    </div>
                  </div>
                </div>
              `
                : `<div class="chips ${roCtrl}">${[0, 3, 5, 8, 10, 15].map((m) => `<button class="chip ${(r.timerSeconds || 0) === m * 60 ? "active" : ""}" disabled>${m === 0 ? "Без таймера" : m + " мин"}</button>`).join("")}</div>`
            }
          </div>
          <div class="glass-card ${roBox}">
            <div class="row-between">
              <div>
                <div style="font-weight:700;">🎲 ${tr("Режим «Хаос»", "Chaos Mode")}</div>
                <div style="font-size:12px;color:var(--text-sec);margin-top:2px;">
                  ${tr("20% все шпионы, 20% все мирные, 60% обычный", "20% all spies, 20% all civilians, 60% normal")}
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                ${lockBadge}
                <span class="hs-pool-state ${r.chaosMode ? "on" : ""}">${r.chaosMode ? "ON" : "OFF"}</span>
                <button class="toggle-switch ${r.chaosMode ? "on" : ""}" id="toggle-online-chaos" ${isHost ? "" : "disabled"}>
                  <span class="toggle-knob"></span>
                </button>
              </div>
            </div>
          </div>
          <div class="glass-card ${roBox}">
            <div class="row-between">
              <div>
                <div style="font-weight:700;">⚖️ ${tr("Изгнание до победы", "Multi-Exile Mode")}</div>
                <div style="font-size:12px;color:var(--text-sec);margin-top:2px;">
                  ${(Number(r.spyCount || 1) >= 2 || r.chaosMode)
                    ? tr("Роль изгнанного скрыта - игра идёт пока не выгонят всех шпионов или шпион не угадает", "Exiled role stays hidden - game continues until all spies are exiled or a spy guesses")
                    : tr("Доступно при 2+ шпионах или в Режиме Хаоса", "Available with 2+ spies or in Chaos Mode")}
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                ${lockBadge}
                <span class="hs-pool-state ${r.multiExileMode ? "on" : ""}">${r.multiExileMode ? "ON" : "OFF"}</span>
                <button class="toggle-switch ${r.multiExileMode ? "on" : ""}" id="toggle-online-multi-exile" ${(isHost && (Number(r.spyCount || 1) >= 2 || r.chaosMode)) ? "" : "disabled"}>
                  <span class="toggle-knob"></span>
                </button>
              </div>
            </div>
          </div>
          ${roomCat.isHearthstone ? renderHsPoolSelectorHtml(isHost ? state.hsPools : guestPoolsObj, !isHost) : ""}
          ${roomCat.isDota ? renderDotaPoolSelectorHtml(isHost ? state.dotaPools : guestDotaObj, !isHost) : ""}
          ${roomCat.isClassicSpy ? (() => {
            const gClassic = {};
            const arr = Array.isArray(r.classicPools) && r.classicPools.length ? r.classicPools : CLASSIC_SPY_POOLS.map(([k]) => k);
            CLASSIC_SPY_POOLS.forEach(([k]) => { gClassic[k] = arr.includes(k); });
            return renderClassicPoolSelectorHtml(isHost ? state.classicPools : gClassic, !isHost);
          })() : ""}
          ${
            isHost
              ? `<button class="btn-gold ${onlinePoolMissing ? "btn-soft-disabled" : ""}" id="btn-online-start" ${!onlinePoolMissing && players.length < 3 ? "disabled" : ""}>
                  ${players.length < 3 ? `${tr("Ожидание игроков", "Waiting for players")} (${players.length}/3)` : `▶ ${tr("Начать раунд", "Start Round")}`}
                </button>
                <div id="online-pool-error" class="pool-error-hint" style="display:none;">
                  ${tr("Нужно выбрать хотя бы один набор карточек!", "Select at least one card pool!")}
                </div>`
              : `<div class="glass-card" style="text-align:center;">
                  <div style="margin-bottom:8px;">
                    <span class="pill ${players.length >= 3 ? "emerald" : ""}" style="font-size:13px;padding:5px 12px;">
                      Участников: ${players.length}/3 ${players.length >= 3 ? "✓" : ""}
                    </span>
                  </div>
                  <div style="color:var(--text-sec);font-size:14px;">
                    ${players.length >= 3 ? `Минимум набран! Ожидаем старт «Шпион • ${esc(roomCat.title)}» от организатора...` : `Ожидаем игроков и старт «Шпион • ${esc(roomCat.title)}» от организатора...`}
                  </div>
                </div>`
          }
        `;
      })()}
    `;
  } else if (r.phase === "PLAYING") {
    const exiledSet = new Set(r.exiledIds || []);
    const amExiled = exiledSet.has(state.myPlayerId);
    const exiledNames = players.filter((p) => exiledSet.has(p.id)).map((p) => p.name);
    const card = isSpy ? null : findCardById(r.cardId);
    const allies = isSpy && r.chaosEvent !== "all_spies"
      ? players.filter((p) => (r.spyIds || []).includes(p.id) && p.id !== state.myPlayerId).map((p) => p.name)
      : [];
    const remSec = r.timerEndsAt > 0 ? Math.max(0, Math.floor((r.timerEndsAt - Date.now()) / 1000)) : 0;
    bodyHtml = `
      ${r.lastVoteBanner ? `<div class="glass-card gold" style="padding:10px 12px;margin-bottom:10px;text-align:center;font-size:13.5px;font-weight:800;color:var(--gold);">${esc(r.lastVoteBanner)}</div>` : ""}
      ${amExiled ? `<div class="glass-card" style="padding:10px 12px;margin-bottom:10px;text-align:center;border-color:var(--crimson);color:#ff8a80;font-size:13px;font-weight:800;">🚪 Вы были изгнаны в этом раунде. Ожидайте окончания игры (ваша роль скрыта от остальных).</div>` : ""}
      ${exiledNames.length ? `<div style="text-align:center;margin-bottom:8px;font-size:12px;color:var(--text-muted);font-weight:700;">🚪 Изгнаны: ${esc(exiledNames.join(", "))}</div>` : ""}
      <div style="text-align:center;margin-bottom:14px;display:flex;flex-direction:column;align-items:center;gap:8px;">
        <span class="pill">ПЕРВЫМ ХОДИТ: ${esc(r.firstPlayerName)}</span>
        ${
          (r.timerSeconds || 0) > 0 && r.timerEndsAt > 0
            ? `<span class="pill ${remSec <= 60 ? "crimson" : ""}" id="online-live-timer">${remSec === 0 ? "ВРЕМЯ ВЫШЛО! 00:00" : `ТАЙМЕР: ${formatMMSS(remSec)}`}</span>`
            : ""
        }
      </div>
      <div class="flip-scene" id="online-flip-scene">
        <div class="flip-card ${state.onlineCardFlipped ? "flipped" : ""}" id="online-flip-card">
          <div class="flip-face flip-front">
            <span class="pill">СЕКРЕТНАЯ КАРТА</span>
            <div style="width:86px;height:86px;border-radius:50%;margin:24px 0;background:rgba(232,200,114,0.12);border:1.5px solid rgba(212,175,55,0.5);display:grid;place-items:center;font-size:34px;">👁</div>
            <div style="font-size:22px;font-weight:700;">Нажмите, чтобы открыть</div>
            <div style="font-size:13px;color:var(--text-sec);margin-top:8px;">Повторное нажатие скроет карту</div>
          </div>
          <div class="flip-face flip-back ${isSpy ? "spy" : ""}">
            <span class="pill ${isSpy ? "crimson" : ""}">${isSpy ? "ВЫ - ШПИОН" : "МИРНЫЙ ИГРОК"}</span>
            ${
              isSpy
                ? `
                <img class="spy-art-large" src="assets/spy.jpg" alt="Шпион" style="margin:18px 0 14px;" />
                <div style="font-size:26px;font-weight:900;color:var(--crimson);letter-spacing:2px;">ШПИОН</div>
                <div style="font-size:13px;color:var(--text-sec);margin-top:6px;">
                  ${allies.length ? `Напарник: ${esc(allies.join(", "))}<br/>` : ""}${roomCat.isClassicSpy ? "Слушайте подсказки и угадайте загаданную локацию!" : roomCat.id === "gibdd" ? "Слушайте подсказки и угадайте загаданный знак ГИБДД!" : roomCat.id === "mix" ? "Слушайте подсказки и угадайте загаданную карту из микса!" : roomCat.isMinecraft ? "Слушайте подсказки и угадайте загаданного моба Minecraft!" : roomCat.isDota ? ((r.dotaPools || []).includes("items") ? "Слушайте подсказки и угадайте загаданную карту Dota 2!" : "Слушайте подсказки и угадайте загаданного героя Dota 2!") : roomCat.isHearthstone ? "Слушайте подсказки и угадайте карту/героя Hearthstone!" : roomCat.hasElixir ? "Слушайте подсказки и угадайте карту Clash Royale!" : "Слушайте подсказки и угадайте персонажа Brawl Stars!"}
                </div>
              `
                : `
                ${card ? (card.emoji ? `<div class="loc-emoji-large">${esc(card.emoji)}</div>` : `<img class="card-art-large" src="${card._folder === "dota2_heroes" && card.fullArtFile ? `assets/dota2_renders/${encodeURIComponent(card.fullArtFile)}` : cardImgUrl(card)}" alt="${esc(locName(card))}" ${hsImgAttrs(card)} style="margin:14px 0 12px;${card._folder === "gibdd" ? "aspect-ratio:1/1;object-fit:contain;padding:12px;background:#fff;border-radius:18px;" : card._folder === "mc_mobs" || roomCat.isMinecraft ? "aspect-ratio:1/1;object-fit:contain;padding:10px;background:rgba(5,5,7,0.55);" : card._folder === "dota2_items" ? "width:76%;max-width:220px;aspect-ratio:11/8;object-fit:cover;border-radius:16px;" : card._folder === "dota2_heroes" || roomCat.isDota ? "width:82%;max-width:250px;aspect-ratio:1/1;object-fit:contain;padding:6px;background:radial-gradient(circle at 50% 56%, rgba(232,200,114,0.18), rgba(5,5,7,0.88) 76%);border-radius:18px;" : card._folder === "cards" || card._folder === "hs_cards" ? "" : roomCat.isSquare ? "aspect-ratio:1/1;object-fit:cover;" : ""}" />`) : ""}
                <div style="font-size:24px;font-weight:800;color:var(--gold);">${esc(card ? locName(card) : r.cardName)}</div>
              `
            }
          </div>
        </div>
      </div>

      ${!amExiled ? `<button class="btn-gold" id="btn-online-vote" style="margin-top:18px;">🗳 Начать голосование</button>` : ""}
      ${isSpy && !amExiled ? `<button class="btn-outline crimson" id="btn-online-guess" style="margin-top:10px;">🎯 ${roomCat.isClassicSpy ? "Угадать локацию" : roomCat.id === "gibdd" ? "Угадать знак" : roomCat.id === "mix" ? "Угадать карту" : roomCat.isMinecraft ? "Угадать моба" : roomCat.isDota ? ((r.dotaPools || []).includes("items") ? "Угадать карту" : "Угадать героя") : roomCat.hasElixir || roomCat.isHearthstone ? "Угадать карту" : "Угадать персонажа"} (Шпион)</button>` : ""}
      <button class="btn-outline" id="btn-online-deck" style="margin-top:10px;">🃏 Открыть ${esc(roomCat.deckTitle.toLowerCase())}</button>
      ${isHost ? `<button class="btn-outline" id="btn-online-reveal" style="margin-top:10px;">👁 Завершить и раскрыть карты</button>` : ""}
    `;
  } else if (r.phase === "VOTING") {
    const exiledSet = new Set(r.exiledIds || []);
    const amExiled = exiledSet.has(state.myPlayerId);
    const activePlayers = players.filter((p) => !exiledSet.has(p.id));
    const activeIdSet = new Set(activePlayers.map((p) => p.id));
    const votes = r.votes || {};
    const votedCount = Object.keys(votes).filter((id) => activeIdSet.has(id)).length;
    const alreadyVoted = Boolean(votes[state.myPlayerId]);
    bodyHtml = `
      <div style="text-align:center;margin-bottom:14px;">
        <span class="pill">ГОЛОСОВАНИЕ (${votedCount}/${activePlayers.length})</span>
        <div style="font-size:16px;font-weight:600;margin-top:12px;">
          ${amExiled ? "🚪 Вы изгнаны и не участвуете в голосовании. Ожидайте итогов..." : alreadyVoted ? "Ваш голос учтён. Ожидаем остальных..." : "Выберите подозреваемого:"}
        </div>
      </div>
      ${
        amExiled
          ? ""
          : `<div style="display:flex;flex-direction:column;gap:10px;">
              ${activePlayers
                .filter((p) => p.id !== state.myPlayerId)
                .map(
                  (p) =>
                    `<button class="btn-outline" data-vote-id="${esc(p.id)}" ${alreadyVoted ? "disabled" : ""}>${esc(p.name)}</button>`
                )
                .join("")}
              ${r.chaosMode ? `<button class="btn-outline" data-vote-id="__NO_SPY__" ${alreadyVoted ? "disabled" : ""} style="border-color:rgba(74,222,128,0.55);color:#4ade80;">🎲 Шпионов нет! (Хаос)</button>` : ""}
            </div>`
      }
      ${isHost ? `<button class="btn-gold" id="btn-online-end-vote" style="margin-top:18px;">Подвести итоги сейчас</button>` : ""}
    `;
  } else if (r.phase === "FINISHED") {
    const card = findCardById(r.cardId);
    const pillClass = r.winner === "civilians" ? "emerald" : r.winner === "spies" ? "crimson" : "";
    const banner =
      r.winner === "civilians"
        ? "ПОБЕДА МИРНЫХ"
        : r.winner === "spies"
          ? "ПОБЕДА ШПИОНОВ"
          : r.winner === "chaos"
            ? "🎲 РАУНД ХАОСА"
            : "РАУНД ЗАВЕРШЁН";
    const spyNames = players.filter((p) => (r.spyIds || []).includes(p.id)).map((p) => p.name);
    bodyHtml = `
      <div class="glass-card gold" style="text-align:center;padding:20px;">
        ${
          r.chaosEvent === "all_spies"
            ? `<div style="margin-bottom:8px;"><span class="pill crimson">🎲 ХАОС: ВСЕ БЫЛИ ШПИОНАМИ!</span></div>`
            : r.chaosEvent === "no_spies"
              ? `<div style="margin-bottom:8px;"><span class="pill emerald">🎲 ХАОС: ШПИОНОВ НЕ БЫЛО!</span></div>`
              : ""
        }
        <span class="pill ${pillClass}">${banner}</span>
        <div style="margin:12px 0;font-size:15px;">${esc(r.reason)}</div>
        ${
          card
            ? card.emoji
              ? `<div class="loc-emoji-large">${esc(card.emoji)}</div>`
              : `<div style="margin:14px auto 12px;width:${card._folder === "dota2_items" ? "76%" : roomCat.isDota ? "82%" : "78%"};max-width:${card._folder === "dota2_items" ? "240px" : roomCat.isDota ? "260px" : "280px"};"><img src="${card._folder === "dota2_heroes" && card.fullArtFile ? `assets/dota2_renders/${encodeURIComponent(card.fullArtFile)}` : cardImgUrl(card)}" ${hsImgAttrs(card)} style="width:100%;aspect-ratio:${card._folder === "dota2_items" ? "11/8" : roomCat.isHearthstone ? "404/558" : roomCat.isDota ? "1/1" : roomCat.isSquare ? "1/1" : "97/120"};object-fit:${roomCat.isHearthstone || roomCat.isMinecraft || (roomCat.isDota && card._folder !== "dota2_items") ? "contain" : roomCat.isSquare || roomCat.isDota ? "cover" : "fill"};${roomCat.isMinecraft ? "padding:12px;background:rgba(5,5,7,0.55);" : roomCat.isDota && card._folder !== "dota2_items" ? "padding:8px;background:radial-gradient(circle at 50% 56%, rgba(232,200,114,0.18), rgba(5,5,7,0.88) 76%);" : ""}border-radius:18px;display:block;" /></div>`
            : ""
        }
        <div style="font-size:26px;font-weight:800;color:var(--gold);">${esc(card ? locName(card) : r.cardName)}</div>
        ${spyNames.length ? `<div style="color:var(--crimson);font-weight:700;margin-top:8px;">${spyNames.length === 1 ? "Шпион" : "Шпионы"}: ${esc(spyNames.join(", "))}</div>` : ""}
      </div>
      ${
        isHost
          ? `
          <button class="btn-gold" id="btn-online-restart">🔄 Новый раунд</button>
          <button class="btn-outline" id="btn-online-lobby" style="margin-top:10px;">Вернуться в лобби</button>
        `
          : `<div style="text-align:center;color:var(--text-sec);margin-top:12px;">Ожидаем решения организатора...</div>`
      }
    `;
  }

  const onlineTopCornerHtml =
    r.phase === "PLAYING" || r.phase === "VOTING"
      ? (() => {
          const hsHint = roomCat.isHearthstone
            ? formatHsPoolsShort(r.hsPools || currentHsPoolIds())
            : roomCat.isDota
              ? formatDotaPoolsShort(r.dotaPools || currentDotaPoolIds())
              : "";
          return `
            <div class="topbar-settings-badge">
              <div>⚙ Шпионов: ${r.spyCount || 1}</div>
              <div>⏱ ${esc(formatTimerLabel(r.timerSeconds || 0))}${hsHint ? ` • ${esc(hsHint)}` : ""}</div>
            </div>
          `;
        })()
      : "";

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="online-leave">←</button>
        <div>
          <div class="topbar-sub">Шпион • ${esc(roomCat.title)}</div>
          <div class="topbar-title">Код: ${esc(r.code)}</div>
        </div>
        ${onlineTopCornerHtml}
      </div>
      ${bodyHtml}
    </div>
  `;

  document.getElementById("online-leave").onclick = () => {
    showExitConfirmModal(() => {
      onlineLeaveRoom((hubState.room?.code || r.phase === "LOBBY") ? "online_hub" : "start");
    });
  };

  if (r.phase === "PLAYING" && r.timerEndsAt > 0) {
    startOnlineCountdownTick();
  }

  const copyCard = document.getElementById("copy-code-card");
  if (copyCard) {
    copyCard.onclick = async () => {
      const ok = await copyTextSafe(r.code);
      if (ok) {
        state.copiedCode = true;
        renderOnlineRoom();
      } else {
        showTopToast("Не удалось скопировать", "crimson");
      }
    };
  }
  appEl.querySelectorAll("[data-ospy]").forEach((btn) => {
    btn.onclick = () => onlineSetSpies(Number(btn.dataset.ospy));
  });
  appEl.querySelectorAll("[data-otime]").forEach((btn) => {
    btn.onclick = () => {
      const sec = Number(btn.dataset.otime) * 60;
      onlineSetTimer(sec);
      renderOnlineRoom();
    };
  });
  const oMin = document.getElementById("online-custom-min");
  const oSec = document.getElementById("online-custom-sec");
  if (oMin && oSec) {
    const syncOnlineCustom = () => {
      const m = Math.min(120, Number(oMin.value || 0));
      const s = Math.min(59, Number(oSec.value || 0));
      const total = m * 60 + s;
      const lbl = document.getElementById("online-timer-label");
      if (lbl) lbl.textContent = formatTimerLabel(total);
      appEl.querySelectorAll("[data-otime]").forEach((b) => b.classList.remove("active"));
      onlineSetTimer(total);
    };
    oMin.oninput = () => {
      oMin.value = oMin.value.replace(/\D/g, "").slice(0, 3);
      syncOnlineCustom();
    };
    oSec.oninput = () => {
      let d = oSec.value.replace(/\D/g, "").slice(0, 2);
      if (d && Number(d) > 59) d = "59";
      oSec.value = d;
      syncOnlineCustom();
    };
  }
  const qrBtn = document.getElementById("btn-online-qr");
  if (qrBtn) qrBtn.onclick = () => openQrRoomModal(r.code, "spy");
  appEl.querySelectorAll("[data-lobby-player-id]").forEach((row) => {
    row.onclick = (e) => {
      if (e.target.closest("[data-kick-id]")) return;
      const p = players.find((pl) => pl.id === row.dataset.lobbyPlayerId);
      if (p) openLobbyPlayerActionsModal(p);
    };
  });
  if (r.phase === "LOBBY") {
    bindLobbyFriendsInvite(appEl, { code: r.code, mode: "spy", category: r.category });
  }
  const onlineChaosBtn = document.getElementById("toggle-online-chaos");
  if (onlineChaosBtn && isHost) {
    onlineChaosBtn.onclick = () => {
      onlineSetChaosMode(!r.chaosMode);
      renderOnlineRoom();
    };
  }
  const onlineMultiExileBtn = document.getElementById("toggle-online-multi-exile");
  if (onlineMultiExileBtn && isHost) {
    onlineMultiExileBtn.onclick = () => {
      onlineSetMultiExileMode(!r.multiExileMode);
      renderOnlineRoom();
    };
  }
  appEl.querySelectorAll("[data-kick-id]").forEach((btn) => {
    btn.onclick = () => onlineKickPlayer(btn.dataset.kickId);
  });
  if (roomCat.isHearthstone && isHost && r.phase === "LOBBY") {
    bindHsPoolSelector(() => {
      onlineSetHsPools(currentHsPoolIds());
      renderOnlineRoom();
    });
  }
  if (roomCat.isDota && isHost && r.phase === "LOBBY") {
    bindDotaPoolSelector(() => {
      onlineSetDotaPools(currentDotaPoolIds());
      renderOnlineRoom();
    });
  }
  if (isHost && roomCat.isClassicSpy) {
    bindClassicPoolSelector(() => {
      onlineSetClassicPools(currentClassicPoolIds());
      renderOnlineRoom();
    });
  }
  const startBtn = document.getElementById("btn-online-start");
  if (startBtn) {
    startBtn.onclick = (ev) => {
      const onlinePoolMissing = (roomCat.isHearthstone && !hasAnyHsPool()) || (roomCat.isDota && !hasAnyDotaPool());
      if (onlinePoolMissing) {
        vibratePattern([28, 36, 28]);
        const err = document.getElementById("online-pool-error");
        if (err) err.style.display = "block";
        startBtn.classList.remove("shake-anim");
        void startBtn.offsetWidth;
        startBtn.classList.add("shake-anim");
        return;
      }
      triggerWaterDropTransition(ev, () => onlineStartRound());
    };
  }

  const flipScene = document.getElementById("online-flip-scene");
  if (flipScene) {
    flipScene.onclick = () => {
      state.onlineCardFlipped = !state.onlineCardFlipped;
      vibratePattern(20);
      playCardFlip();
      document.getElementById("online-flip-card").classList.toggle("flipped", state.onlineCardFlipped);
    };
  }
  const voteBtn = document.getElementById("btn-online-vote");
  if (voteBtn) voteBtn.onclick = () => onlineStartVoting();

  const guessBtn = document.getElementById("btn-online-guess");
  if (guessBtn) guessBtn.onclick = () => openSpyGuessModal();

  const deckBtn = document.getElementById("btn-online-deck");
  if (deckBtn) deckBtn.onclick = () => openDeckOverlay();

  const revealBtn = document.getElementById("btn-online-reveal");
  if (revealBtn) revealBtn.onclick = () => onlineRevealAll();

  appEl.querySelectorAll("[data-vote-id]").forEach((btn) => {
    btn.onclick = () => onlineCastVote(btn.dataset.voteId);
  });
  const endVoteBtn = document.getElementById("btn-online-end-vote");
  if (endVoteBtn) endVoteBtn.onclick = () => onlineFinalizeVoting();

  const restartBtn = document.getElementById("btn-online-restart");
  if (restartBtn) {
    restartBtn.onclick = (ev) => {
      const curPlayers = getOnlinePlayers(state.onlineRoom);
      if (curPlayers.length < 3) {
        showTopToast("Нужно минимум 3 игрока в комнате!", "crimson");
        return;
      }
      triggerWaterDropTransition(ev, () => onlineStartRound());
    };
  }

  const lobbyBtn = document.getElementById("btn-online-lobby");
  if (lobbyBtn) lobbyBtn.onclick = () => onlineBackToLobby();
}

function renderDeck(scrollToTopAfter = false, prevScrollY = 0) {
  const cat = deckCat();
  const isDotaItems = cat.isDota && state.dotaPoolTab === "items";
  const activeSortModes = isDotaItems ? DOTA_ITEM_SORT_MODES : cat.sortModes;
  const total = deckCardsForCat(cat, state.hsPoolTab, state.dotaPoolTab).length;
  if (!cat.isHearthstone && !activeSortModes.some((m) => m.id === state.deckSort)) state.deckSort = "name";
  const list = getSortedDeckCards(state.deckSearch, state.deckSort, state.hsFilter, state.hsPoolTab);
  const countWord =
    cat.isHearthstone && state.hsPoolTab === "heroes"
      ? tr("героев", "heroes")
      : isDotaItems
        ? tr("предметов", "items")
        : catItemWord(cat);
  const rerenderDeckTop = () => {
    const y = window.scrollY;
    renderDeck(true, y);
  };
  const activeTags = collectActiveFilterTags(state.hsPoolTab, state.classicGroup, rerenderDeckTop, state.crElixirFilter, state.crArenaFilter);
  const filterOrSortHtml = cat.isClassicSpy
    ? renderClassicCatBarHtml("locg-deck-bar", state.classicGroup)
    : cat.isMinecraft
      ? `${renderMcTabBarHtml("mctab-deck-bar", state.mcTab)}${renderSortButtonsHtml(cat.sortModes, state.deckSort, "dsort")}`
      : cat.isDota
        ? isDotaItems
          ? `${renderDotaItemCatBarHtml("dicat-deck-bar", state.dotaItemCat)}${renderSortButtonsHtml(DOTA_ITEM_SORT_MODES, state.deckSort, "dsort")}`
          : `${renderDotaAttrBarHtml("dattr-deck-bar", state.dotaAttr)}${renderSortButtonsHtml(cat.sortModes, state.deckSort, "dsort")}`
        : !cat.isHearthstone
        ? renderSortButtonsHtml(cat.sortModes, state.deckSort, "dsort")
        : state.hsPoolTab === "bg"
          ? renderBgFilterBarHtml("bgf-deck-bar")
          : state.hsPoolTab === "heroes"
            ? renderHeroFilterBarHtml("hf-deck-bar")
            : renderHsFilterBarHtml(state.hsFilter, "hsf-deck-bar");
  const searchPh = isDotaItems ? tr("Поиск предмета...", "Search item...") : catSearchPh(cat);

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="deck-back">←</button>
        <div>
          <div class="topbar-sub" id="deck-count">${list.length} ${tr("из", "of")} ${total} ${countWord}</div>
          <div class="topbar-title">${state.category === "mix" ? `🧩 ${tr("Микс", "Mix")} • ${esc(cat.title)}` : esc(catDeckTitle(cat))}</div>
        </div>
      </div>
      ${renderMixCatFilterBarHtml("mix-deck-bar")}
      ${cat.isHearthstone ? renderHsSubTabsHtml("hstab-deck-bar") : ""}
      ${cat.isDota ? renderDotaSubTabsHtml("dtab-deck-bar", state.dotaPoolTab) : ""}
      ${
        cat.hasElixir
          ? `<div class="search-filter-row"><input class="input" id="deck-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderCrFilterBtnHtml("deck-cr-filter-btn", state.crElixirFilter, state.crArenaFilter, state.crFilterOpen)}</div>`
          : cat.isHearthstone
            ? `<div class="search-filter-row"><input class="input" id="deck-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderHsFilterToggleBtnHtml("deck-hs-filter-btn", state.hsPoolTab, state.hsFilterOpen)}</div>`
            : cat.isDota && !isDotaItems
              ? `<div class="search-filter-row"><input class="input" id="deck-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderDotaFilterBtnHtml("deck-dota-filter-btn", state.dotaFilter, state.dotaFilterOpen)}</div>`
              : cat.isDota && isDotaItems
                ? `<div class="search-filter-row"><input class="input" id="deck-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />${renderDotaItemPriceBtnHtml("deck-dota-price-btn", state.dotaItemPrice)}</div>`
                : `<input class="input" id="deck-search" placeholder="${esc(searchPh)}" value="${esc(state.deckSearch)}" />`
      }
      ${cat.hasElixir && state.crFilterOpen ? renderCrFilterDrawerHtml("deck-crf-bar", state.crElixirFilter, state.crArenaFilter) : ""}
      ${cat.isDota && !isDotaItems && state.dotaFilterOpen ? renderDotaFilterDrawerHtml("deck-df-bar", state.dotaFilter) : ""}
      ${
        cat.isHearthstone
          ? state.hsFilterOpen
            ? `<div class="hs-filter-drawer"><div style="font-size:11px;font-weight:800;letter-spacing:0.9px;text-transform:uppercase;color:var(--gold);">🎛 ${tr("Фильтры Hearthstone", "Hearthstone Filters")}</div>${filterOrSortHtml}</div>`
            : ""
          : filterOrSortHtml
      }
      ${renderActiveFiltersStripHtml(activeTags, "deck-active-filters")}
      ${
        list.length === 0
          ? `<div id="deck-empty" style="text-align:center;color:var(--gold);font-weight:700;padding:48px 16px;">${tr("Нет карт по вашим фильтрам", "No cards match your filters")}</div>`
          : ""
      }
      <div class="deck-grid ${cat.isHearthstone ? "hs-grid" : ""}" id="deck-grid"></div>
    </div>
  `;

  document.getElementById("deck-back").onclick = () => {
    if (state.hubReturnRoute) {
      const rt = state.hubReturnRoute;
      state.hubReturnRoute = "";
      state.route = rt;
    } else {
      state.route = "home";
    }
    render();
  };

  bindActiveFiltersStrip("deck-active-filters", activeTags);
  const gridEl = document.getElementById("deck-grid");
  let currentDeckList = list;
  mountSmartDeckGrid(gridEl, currentDeckList, null);
  mountDeckScrollHelpers({ scrollContainer: null, hostParent: document.body, tags: activeTags, requireConfirm: false });
  if (scrollToTopAfter && prevScrollY > 2) {
    window.scrollTo(0, prevScrollY);
    smoothScrollToTop(null, 340);
  }
  const countEl = document.getElementById("deck-count");
  const applyDeckUpdate = () => {
    const sorted = getSortedDeckCards(state.deckSearch, state.deckSort, state.hsFilter, state.hsPoolTab);
    currentDeckList = sorted;
    if (countEl) countEl.textContent = `${sorted.length} ${tr("из", "of")} ${total} ${countWord}`;
    const existingEmpty = document.getElementById("deck-empty");
    if (sorted.length === 0 && !existingEmpty) {
      const div = document.createElement("div");
      div.id = "deck-empty";
      div.style.cssText = "text-align:center;color:var(--gold);font-weight:700;padding:48px 16px;";
      div.textContent = tr("Нет карт по вашим фильтрам", "No cards match your filters");
      gridEl.parentElement.insertBefore(div, gridEl);
    } else if (sorted.length > 0 && existingEmpty) {
      existingEmpty.remove();
    }
    flipReorderDeckGrid(gridEl, sorted, state.deckSort);
  };

  document.getElementById("deck-search").oninput = (e) => {
    state.deckSearch = e.target.value;
    applyDeckUpdate();
  };
  bindMixCatFilterBar("mix-deck-bar", () => renderDeck());

  if (cat.isClassicSpy) {
    const locBar = document.getElementById("locg-deck-bar");
    if (locBar) {
      locBar.onclick = (e) => {
        const btn = e.target.closest("[data-locg]");
        if (!btn) return;
        const g = btn.dataset.locg || null;
        state.classicGroup = state.classicGroup === g ? null : g;
        window.scrollTo(0, 0);
        renderDeck();
      };
    }
  } else if (cat.isMinecraft) {
    const mcBar = document.getElementById("mctab-deck-bar");
    if (mcBar) {
      requestAnimationFrame(() => syncSegSlider(mcBar, false));
      mcBar.onclick = (e) => {
        const btn = e.target.closest("[data-mctab]");
        if (!btn) return;
        state.mcTab = btn.dataset.mctab;
        mcBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.mctab === state.mcTab));
        syncSegSlider(mcBar, true);
        applyDeckUpdate();
      };
    }
    const dSortBar = document.getElementById("dsort-bar");
    if (dSortBar) {
      requestAnimationFrame(() => syncSegSlider(dSortBar, false));
      dSortBar.onclick = (e) => {
        const btn = e.target.closest("[data-dsort]");
        if (!btn) return;
        state.deckSort = btn.dataset.dsort;
        dSortBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dsort === state.deckSort));
        syncSegSlider(dSortBar, true);
        applyDeckUpdate();
      };
    }
  } else if (cat.isDota) {
    const dtabBar = document.getElementById("dtab-deck-bar");
    if (dtabBar) {
      dtabBar.onclick = (e) => {
        const btn = e.target.closest("[data-dtab]");
        if (!btn) return;
        state.dotaPoolTab = btn.dataset.dtab;
        state.deckSort = "name";
        window.scrollTo(0, 0);
        renderDeck();
      };
    }
    const deckDotaPriceBtn = document.getElementById("deck-dota-price-btn");
    if (deckDotaPriceBtn) {
      deckDotaPriceBtn.onclick = () => {
        openDotaItemPriceModal(state.dotaItemPrice, (reset) => (reset ? rerenderDeckTop() : renderDeck()));
      };
    }
    const dicatBar = document.getElementById("dicat-deck-bar");
    if (dicatBar) {
      requestAnimationFrame(() => syncSegSlider(dicatBar, false));
      dicatBar.onclick = (e) => {
        const btn = e.target.closest("[data-dicat]");
        if (!btn) return;
        state.dotaItemCat = btn.dataset.dicat;
        dicatBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dicat === state.dotaItemCat));
        syncSegSlider(dicatBar, true);
        applyDeckUpdate();
      };
    }
    const dAttrBar = document.getElementById("dattr-deck-bar");
    if (dAttrBar) {
      requestAnimationFrame(() => syncSegSlider(dAttrBar, false));
      dAttrBar.onclick = (e) => {
        const btn = e.target.closest("[data-dattr]");
        if (!btn) return;
        state.dotaAttr = btn.dataset.dattr;
        dAttrBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dattr === state.dotaAttr));
        syncSegSlider(dAttrBar, true);
        applyDeckUpdate();
      };
    }
    const dSortBar = document.getElementById("dsort-bar");
    if (dSortBar) {
      requestAnimationFrame(() => syncSegSlider(dSortBar, false));
      dSortBar.onclick = (e) => {
        const btn = e.target.closest("[data-dsort]");
        if (!btn) return;
        state.deckSort = btn.dataset.dsort;
        dSortBar.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.dsort === state.deckSort));
        syncSegSlider(dSortBar, true);
        applyDeckUpdate();
      };
    }
    const dotaFilterBtn = document.getElementById("deck-dota-filter-btn");
    if (dotaFilterBtn) {
      dotaFilterBtn.onclick = () => {
        state.dotaFilterOpen = !state.dotaFilterOpen;
        renderDeck();
      };
    }
    const deckDfBar = document.getElementById("deck-df-bar");
    if (deckDfBar) {
      deckDfBar.onclick = (e) => {
        const btn = e.target.closest("[data-df]");
        if (!btn) return;
        const g = btn.dataset.df;
        if (g === "all") {
          state.dotaFilter.attacks.clear();
          state.dotaFilter.roles.clear();
          state.dotaFilter.complexities.clear();
          rerenderDeckTop();
        } else {
          openDotaFilterModal(state.dotaFilter, (reset) => (reset ? rerenderDeckTop() : renderDeck()), g);
        }
      };
    }
  } else if (cat.isHearthstone) {
    const hsToggleBtn = document.getElementById("deck-hs-filter-btn");
    if (hsToggleBtn) {
      hsToggleBtn.onclick = () => {
        state.hsFilterOpen = !state.hsFilterOpen;
        renderDeck();
      };
    }
    document.getElementById("hstab-deck-bar").onclick = (e) => {
      const btn = e.target.closest("[data-hstab]");
      if (!btn) return;
      state.hsPoolTab = btn.dataset.hstab;
      renderDeck();
    };
    const bar = document.getElementById("hsf-deck-bar");
    if (bar) {
      bar.onclick = (e) => {
        const btn = e.target.closest("[data-hsf]");
        if (!btn) return;
        const g = btn.dataset.hsf;
        if (g === "all") {
          resetHsFilter();
          rerenderDeckTop();
        } else {
          openHsFilterModal(g, state.hsFilter, () => renderDeck());
        }
      };
    }
    const bgBar = document.getElementById("bgf-deck-bar");
    if (bgBar) {
      bgBar.onclick = (e) => {
        const btn = e.target.closest("[data-bgf]");
        if (!btn) return;
        const g = btn.dataset.bgf;
        if (g === "all") {
          resetBgFilter();
          rerenderDeckTop();
        } else if (g === "power") {
          openBgPowerModal(() => renderDeck());
        } else if (g === "tavern") {
          openBgTavernModal(() => renderDeck());
        } else {
          openBgFilterModal(g, () => renderDeck());
        }
      };
    }
    const hBar = document.getElementById("hf-deck-bar");
    if (hBar) {
      hBar.onclick = (e) => {
        const btn = e.target.closest("[data-hf]");
        if (!btn) return;
        if (btn.dataset.hf === "all") {
          state.heroArmorFilter.clear();
          rerenderDeckTop();
        } else {
          openHeroArmorModal(() => renderDeck());
        }
      };
    }
  } else {
    const dSortBar = document.getElementById("dsort-bar");
    if (dSortBar) {
      requestAnimationFrame(() => syncSegSlider(dSortBar, false));
      dSortBar.onclick = (e) => {
        const btn = e.target.closest("[data-dsort]");
        if (!btn) return;
        state.deckSort = btn.dataset.dsort;
        dSortBar.querySelectorAll(".seg-btn").forEach((b) =>
          b.classList.toggle("active", b.dataset.dsort === state.deckSort)
        );
        syncSegSlider(dSortBar, true);
        applyDeckUpdate();
      };
    }
    const crFilterBtn = document.getElementById("deck-cr-filter-btn");
    if (crFilterBtn) {
      crFilterBtn.onclick = () => {
        state.crFilterOpen = !state.crFilterOpen;
        renderDeck();
      };
    }
    const deckCrfBar = document.getElementById("deck-crf-bar");
    if (deckCrfBar) {
      deckCrfBar.onclick = (e) => {
        const btn = e.target.closest("[data-crf]");
        if (!btn) return;
        const g = btn.dataset.crf;
        if (g === "all") {
          state.crElixirFilter.clear();
          state.crArenaFilter.clear();
          rerenderDeckTop();
        } else {
          openCrFilterModal(state.crElixirFilter, state.crArenaFilter, (reset) => (reset ? rerenderDeckTop() : renderDeck()), g);
        }
      };
    }
  }

  gridEl.onclick = (e) => {
    const item = e.target.closest(".deck-item");
    if (!item) return;
    const idx = currentDeckList.findIndex((c) => c.id === item.dataset.cardId);
    const card = idx >= 0 ? currentDeckList[idx] : findCardById(item.dataset.cardId);
    if (card) showCardPreviewModal(card, false, currentDeckList, idx);
  };
}

function renderRules() {
  const cat = currentCat();
  const isClassic = cat.id === "classic_spy";
  const isBrawl = cat.id === "brawl_stars";
  const isHs = cat.id === "hearthstone";
  const isMc = cat.id === "minecraft";
  const isDota = cat.id === "dota2";
  const en = isEn();
  const blocks = isClassic
    ? (en
        ? [
            ["Step 01", "Dealing Locations", "All civilians receive the same secret location (from 270 places & cities). The spy doesn't know the location and must blend in."],
            ["Step 02", "Questions & Hints", "Players take turns asking about the location: dress code, sounds, atmosphere, indoor or outdoor. Never name the place directly!"],
            ["Step 03", "Civilian Victory", "Spot the spy from vague or off answers and vote them out."],
            ["Step 04", "Spy Victory", "Survive the vote OR risk guessing the exact secret location from the list at any time."],
          ]
        : [
            ["Шаг 01", "Раздача локаций", "Все мирные игроки получают одну и ту же секретную локацию (из 270 мест). Шпион локацию не знает и должен скрывать это."],
            ["Шаг 02", "Вопросы и намёки", "Игроки по очереди задают вопросы о локации: какая там одежда, чем люди занимаются, какие звуки слышны, дорого ли туда попасть, в помещении это или на улице. Называть место напрямую нельзя!"],
            ["Шаг 03", "Победа мирных", "Вычислите шпиона по странным или слишком общим ответам и проголосуйте против него."],
            ["Шаг 04", "Победа шпиона", "Не выдайте себя на голосовании ИЛИ в любой момент рискните и точно назовите загаданную локацию из списка."],
          ])
    : isDota
    ? (en
        ? [
            ["Step 01", "Dealing Dota 2 Heroes & Items", "All civilians receive the same Dota 2 hero (128 heroes) or item (226 items, if enabled). The spy doesn't know it and must bluff."],
            ["Step 02", "Questions & Hints", "Ask about attribute (Strength, Agility, Intelligence, Universal), Melee or Ranged, role (Carry, Support, Initiator, Disabler, Pusher), stun/invis/blink, or item cost & active effect. Never name it directly!"],
            ["Step 03", "Civilian Victory", "Catch the spy through inaccurate or vague answers and vote them out."],
            ["Step 04", "Spy Victory", "Avoid getting caught OR guess the exact hero/item from the list using filters at any moment."],
          ]
        : [
            ["Шаг 01", "Раздача героев и предметов Dota 2", "Все мирные игроки получают одного и того же героя (из 128) или предмет (из 226, если включены). Шпион не знает карточку и должен маскироваться."],
            ["Шаг 02", "Вопросы и намёки", "Игроки по очереди задают вопросы: основной атрибут (Сила, Ловкость, Интеллект или Универсал), ближний или дальний бой, роль (керри, поддержка, инициация, контроль, осада), есть ли стан, невидимость, блинк, или стоимость/активка предмета. Называть напрямую нельзя!"],
            ["Шаг 03", "Победа мирных", "Вычислите шпиона по неточным или слишком общим ответам и проголосуйте против него."],
            ["Шаг 04", "Победа шпиона", "Останьтесь незамеченным на голосовании ИЛИ рискните в любой момент и точно выберите загаданного героя/предмет из списка с помощью фильтров."],
          ])
    : isMc
    ? (en
        ? [
            ["Step 01", "Dealing Minecraft Mobs", "All civilians receive the same Minecraft mob. The spy doesn't know which mob it is and must blend in."],
            ["Step 02", "Questions & Hints", "Ask whether it's peaceful or hostile, which dimension/biome it spawns in, its health, drops, spawn egg, or taming. Never name the mob directly!"],
            ["Step 03", "Civilian Victory", "Spot the spy by vague or wrong answers and vote them out."],
            ["Step 04", "Spy Victory", "Stay hidden during the vote OR guess the exact Minecraft mob from the list at any moment."],
          ]
        : [
            ["Шаг 01", "Раздача мобов Minecraft", "Все мирные игроки получают одного и того же моба из оригинального Minecraft. Шпион моба не знает и должен маскироваться."],
            ["Шаг 02", "Вопросы и намёки", "Игроки по очереди задают вопросы о мобе: мирный он, нейтральный или враждебный, в каком измерении и биоме спаунится (Обычный мир, Незер, Край), сколько у него здоровья, какой дроп с него падает, есть ли яйцо призыва или приручение. Называть моба напрямую нельзя!"],
            ["Шаг 03", "Победа мирных", "Вычислите шпиона по неточным или слишком общим ответам и проголосуйте против него."],
            ["Шаг 04", "Победа шпиона", "Останьтесь незамеченным на голосовании ИЛИ рискните в любой момент и точно выберите загаданного моба из списка."],
          ])
    : isHs
    ? (en
        ? [
            ["Step 01", "Dealing Hearthstone Cards", "All civilians receive the same Hearthstone card, Battlegrounds minion, or Hero. The spy doesn't know it."],
            ["Step 02", "Questions & Hints", "Ask about class, card type (Minion, Spell, Weapon, Location, Hero), mana cost, rarity, expansion set, or keyword (Battlecry, Deathrattle, Taunt). Never name the card directly!"],
            ["Step 03", "Civilian Victory", "Catch the spy through inaccurate answers and vote them out."],
            ["Step 04", "Spy Victory", "Survive the vote OR pick the exact Hearthstone card from the filtered gallery."],
          ]
        : [
            ["Шаг 01", "Раздача карт Hearthstone", "Все мирные игроки получают одну и ту же карту Hearthstone. Шпион карту не знает и должен скрывать это."],
            ["Шаг 02", "Вопросы и намёки", "Игроки по очереди задают вопросы о карте: класс (Маг, Воин, Общая и т. д.), тип (существо, заклинание, оружие, область или герой), стоимость маны, редкость, набор или механика (Боевой клич, Предсмертный хрип, Провокация). Называть карту напрямую нельзя!"],
            ["Шаг 03", "Победа мирных", "Вычислите шпиона по неточным ответам и проголосуйте против него."],
            ["Шаг 04", "Победа шпиона", "Не выдайте себя на голосовании ИЛИ в любой момент рискните и выберите точную загаданную карту Hearthstone с помощью фильтров."],
          ])
    : isBrawl
    ? (en
        ? [
            ["Step 01", "Dealing Brawlers", "All civilians get the same Brawl Stars brawler. The spy doesn't know who it is."],
            ["Step 02", "Questions & Hints", "Ask about class (Artillery, Marksman, Damage Dealer, Controller, Support, Assassin, Tank), rarity, range, Super, Gadgets, Star Powers, or best modes. Never name the brawler directly!"],
            ["Step 03", "Civilian Victory", "Spot the spy from vague answers and vote them out."],
            ["Step 04", "Spy Victory", "Survive the vote OR guess the exact brawler from the list."],
          ]
        : [
            ["Шаг 01", "Раздача бойцов", "Все мирные игроки получают одного и того же бойца Brawl Stars. Шпион бойца не знает и должен скрывать это."],
            ["Шаг 02", "Вопросы и намёки", "Игроки по очереди задают вопросы о персонаже: класс (Метатель, Стрелок, Урон, Контроль, Помощник, Убийца или Танк), редкость, дальность атаки, Супер (ульта), гаджеты, звёздные силы или лучшие режимы. Называть имя бойца напрямую нельзя!"],
            ["Шаг 03", "Победа мирных", "Вычислите шпиона по неточным или слишком общим ответам и проголосуйте против него."],
            ["Шаг 04", "Победа шпиона", "Останьтесь незамеченным на голосовании ИЛИ рискните в любой момент и точно угадайте загаданного бойца Brawl Stars из списка персонажей."],
          ])
    : (en
        ? [
            ["Step 01", "Dealing Cards", "All civilians see the same Clash Royale card. The spy doesn't know it and must bluff."],
            ["Step 02", "Questions & Hints", "Ask about elixir cost, rarity, type (Troop, Building, Spell), air/ground, Evolution or Hero, or counters. Never name the card directly!"],
            ["Step 03", "Civilian Victory", "Catch the spy by vague answers and vote them out."],
            ["Step 04", "Spy Victory", "Survive the vote OR guess the exact Clash Royale card."],
          ]
        : [
            ["Шаг 01", "Раздача карт", "Все мирные игроки получают фото одной и той же карты Clash Royale. Шпион карту не знает и должен маскироваться."],
            ["Шаг 02", "Вопросы и подсказки", "Задавайте вопросы о карте: стоимость эликсира, редкость, тип (воин, здание или заклинание), воздух/земля, эволюция или герой, контр-карты. Называть карту напрямую нельзя!"],
            ["Шаг 03", "Победа мирных", "Вычислите шпиона по расплывчатым ответам и проголосуйте против него."],
            ["Шаг 04", "Победа шпиона", "Не выдайте себя на голосовании ИЛИ в любой момент рискните и назовите точную загаданную карту Clash Royale."],
          ]);

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="rules-back">←</button>
        <div>
          <div class="topbar-sub">Шпион: ${esc(cat.title)}</div>
          <div class="topbar-title">Правила игры</div>
        </div>
      </div>

      ${blocks
        .map(
          ([step, title, body]) => `
        <div class="glass-card gold">
          <div class="eyebrow">${step}</div>
          <div style="font-size:18px;font-weight:700;margin-bottom:6px;">${title}</div>
          <div style="color:var(--text-sec);line-height:1.45;">${body}</div>
        </div>
      `
        )
        .join("")}
    </div>
  `;
  document.getElementById("rules-back").onclick = () => {
    if (state.hubReturnRoute) {
      const rt = state.hubReturnRoute;
      state.hubReturnRoute = "";
      state.route = rt;
    } else {
      state.route = "home";
    }
    render();
  };
}

async function init() {
  const LEGACY_HUB_ROUTES = new Set(["online_hub", "mafia_hub", "bunker_hub", "whoami_hub", "crocodile_hub", "alias_hub", "activity_hub"]);
  const resolveHubRoute = (r) => {
    if (LEGACY_HUB_ROUTES.has(r) && (state.hubReturnRoute || hubState.room?.code)) {
      const target = state.hubReturnRoute || "unified_server";
      state.hubReturnRoute = "";
      if (target === "unified_server") resumeUnifiedPoll();
      return target;
    }
    return r;
  };
  const setRouteSafe = (r) => {
    const resolved = resolveHubRoute(r);
    if (resolved === "unified_server" || resolved === "start") state.offlineDirectPlay = false;
    if (resolved === "profile" && state.route !== "profile") {
      state.prevRouteBeforeProfile = state.route;
    }
    state.route = resolved;
  };
  initMafiaModule({
    overlayRoot,
    render,
    getRoute: () => state.route,
    setRoute: setRouteSafe,
    hasActiveHub: () => Boolean(hubState.room?.code),
    getPlayerName: () => state.onlineName,
    savePlayerName: (n) => {
      state.onlineName = n;
      localStorage.setItem("spy_online_name", n.trim());
    },
    vibratePattern,
    vibrateRoundStart,
    vibrateRoundEnd,
    playGameStart,
    playVictory,
    playDefeat,
    playBunkerDrum,
    triggerVictoryConfetti,
    openQrRoomModal,
    showExitConfirmModal,
    triggerWaterDropTransition,
  });
  initBunkerModule({
    render,
    getRoute: () => state.route,
    setRoute: setRouteSafe,
    hasActiveHub: () => Boolean(hubState.room?.code),
    vibrateRoundStart,
    vibrateRoundEnd,
    playCardFlip,
    playGameStart,
    playVictory,
    playDefeat,
    playBunkerDrum,
    playDiceBounce,
    triggerVictoryConfetti,
    openQrRoomModal,
    showExitConfirmModal,
  });
  initWhoAmIModule({
    render,
    getRoute: () => state.route,
    setRoute: setRouteSafe,
    hasActiveHub: () => Boolean(hubState.room?.code),
    playGameStart,
    playVictory,
    playUiDrop,
    triggerVictoryConfetti,
    openQrRoomModal,
    showExitConfirmModal,
  });
  const sharedGameDeps = {
    render,
    getRoute: () => state.route,
    hasActiveHub: () => Boolean(hubState.room?.code),
    goTo: (r) => {
      setRouteSafe(r);
      render();
    },
    getPlayerName: () => state.onlineName || "Игрок",
    playSfx: (kind) => {
      if (kind === "start") playGameStart();
      else if (kind === "win") playVictory();
      else if (kind === "lose") playDefeat();
    },
    triggerVictoryConfetti,
    openQrRoomModal,
    showExitConfirmModal,
  };
  initCrocodileModule(sharedGameDeps);
  initActivityModule(sharedGameDeps);
  initAliasModule({
    getRoute: () => state.route,
    goRoute: (rt) => { setRouteSafe(rt); render(); },
    rerender: () => render(),
    playSfx: sharedGameDeps.playSfx,
    triggerVictoryConfetti,
    openQrRoomModal,
    showExitConfirmModal,
  });
  initUnifiedServer({
    goRoute: (rt) => { setRouteSafe(rt); render(); },
    getRoute: () => state.route,
    rerender: () => render(),
    openQrRoomModal,
    showExitConfirmModal,
    openMixModal: () => openMixConfigModal(true),
    openCardsForHub: async (gameId, catId) => {
      state.hubReturnRoute = "unified_server";
      if (gameId === "spy") {
        state.category = catId || "classic_spy";
        state.route = "deck";
        render();
      } else if (gameId === "mafia") {
        state.route = "mafia_cards";
        render();
      } else if (gameId === "bunker") {
        try { await loadBunkerCardsDb(); } catch {}
        state.route = "bunker_cards";
        render();
      }
    },
    openRulesForHub: (gameId) => {
      state.hubReturnRoute = "unified_server";
      if (gameId === "mafia") { state.route = "mafia_rules"; render(); }
      else if (gameId === "bunker") { state.route = "bunker_rules"; render(); }
    },
    createGameForHub: async (gameId, catId, settings, seedPlayers) => {
      state.offlineDirectPlay = false;
      if (gameId === "spy") {
        return await onlineCreateRoom(false, { category: catId || "classic_spy", settings, seedPlayers, autoStart: true });
      }
      if (gameId === "mafia") {
        return await mafiaCreateRoom(false, { settings, seedPlayers, autoStart: true });
      }
      if (gameId === "bunker") {
        return await bunkerCreateRoom(false, { category: catId, settings, seedPlayers, autoStart: true });
      }
      if (gameId === "whoami") {
        return await whoAmICreateRoom(false, { settings, seedPlayers, autoStart: true });
      }
      if (gameId === "crocodile") {
        return await createCrocodileRoom(false, { settings, seedPlayers, autoStart: true });
      }
      if (gameId === "alias") {
        return await createAliasRoom({ isPublic: false, settings, seedPlayers, autoStart: true });
      }
      if (gameId === "activity") {
        return await createActivityRoom(false, { category: catId, settings, seedPlayers, autoStart: true });
      }
      return "";
    },
    joinLaunchedGame: async (gameId, code, catId) => {
      try {
        state.offlineDirectPlay = false;
        if (gameId === "spy") {
          if (catId && CATEGORIES[catId]) state.category = catId;
          return Boolean(await onlineJoinRoom(code));
        } else if (gameId === "alias") {
          await joinAliasByCode(code);
          return true;
        }
        else if (gameId === "mafia") return Boolean(await mafiaJoinByCode(code));
        else if (gameId === "bunker") return Boolean(await bunkerJoinByCode(code));
        else if (gameId === "whoami") return Boolean(await whoAmIJoinByCode(code));
        else if (gameId === "crocodile") return Boolean(await joinCrocodileByCode(code));
        else if (gameId === "activity") return Boolean(await joinActivityByCode(code));
        return false;
      } catch (e) {
        showTopToast(e.message || "Не удалось подключиться", "crimson");
        return false;
      }
    },
  });
  initAdminModule({
    getCurrentUser,
    getRoute: () => state.route,
    render,
    fbReq,
    getHubCtx: () => ({
      room: hubState.room,
      getMyId: () => hubState.myId,
      setMyId: (id) => { hubState.myId = id; },
    }),
    getAliasCtx: () => ({
      room: aliasState.room,
      getMyId: () => aliasState.myId,
      setMyId: (id) => { aliasState.myId = id; },
    }),
    getSpyCtx: () => ({
      room: state.onlineRoom,
      getMyId: () => state.myPlayerId,
      setMyId: (id) => { state.myPlayerId = id; },
      runBotStep: async (botIds) => {
        const r = state.onlineRoom;
        if (!r || r.phase !== "VOTING") return null;
        const exiled = new Set(r.exiledIds || []);
        const alive = Object.values(r.players || {}).filter((p) => !exiled.has(p.id));
        const pendingBot = botIds.find((bid) => !exiled.has(bid) && !r.votes?.[bid]);
        if (!pendingBot) return null;
        const pool = alive.filter((p) => p.id !== pendingBot);
        if (!pool.length) return null;
        const target = pool[Math.floor(Math.random() * pool.length)];
        const prevId = state.myPlayerId;
        state.myPlayerId = pendingBot;
        try {
          await onlineCastVote(target.id);
        } finally {
          state.myPlayerId = prevId;
        }
        return `🤖 ${r.players?.[pendingBot]?.name} проголосовал против ${target.name}`;
      },
    }),
    getMafiaCtx: () => ({
      room: mafiaState.room,
      getMyId: () => mafiaState.myId,
      setMyId: (id) => { mafiaState.myId = id; },
      runBotStep: mafiaAdminBotStep,
    }),
    getBunkerCtx: () => ({
      room: bunkerState.room,
      getMyId: () => bunkerState.myPlayerId,
      setMyId: (id) => { bunkerState.myPlayerId = id; },
      runBotStep: bunkerAdminBotStep,
    }),
    getWhoAmICtx: () => ({
      room: whoAmIState.room,
      getMyId: () => whoAmIState.myId,
      setMyId: (id) => { whoAmIState.myId = id; },
      runBotStep: whoAmIAdminBotStep,
    }),
    getCrocodileCtx: () => ({
      room: crocodileState.room,
      getMyId: () => crocodileState.myId,
      setMyId: (id) => { crocodileState.myId = id; },
      runBotStep: crocodileAdminBotStep,
    }),
    getActivityCtx: () => ({
      room: activityState.room,
      getMyId: () => activityState.myId,
      setMyId: (id) => { activityState.myId = id; },
      runBotStep: activityAdminBotStep,
    }),
  });
  const isAndroidWebView =
    window.location.hostname === "appassets.androidplatform.net" ||
    Boolean(window.AndroidBridge);
  if ("serviceWorker" in navigator && !isAndroidWebView) {
    let swReloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (swReloading || ACTIVE_ROOM_ROUTES.has(state.route)) return;
      swReloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.register("./sw.js?v=156", { updateViaCache: "none" })
      .then((reg) => { try { reg.update(); } catch {} })
      .catch(() => {});
  }
  // Единый обработчик аппаратной кнопки «Назад» для Android APK
  window.__VARIETY_HANDLE_BACK__ = () => {
    const adminBack = document.getElementById("sc-admin-backdrop");
    if (adminBack) {
      const cls = adminBack.querySelector("#sc-admin-close");
      if (cls) cls.click();
      else adminBack.remove();
      return "handled";
    }
    const bkPrev = document.getElementById("bunker-card-preview-overlay");
    if (bkPrev) {
      const cls = bkPrev.querySelector("#bk-prev-close, .back-btn");
      if (cls) cls.click();
      else bkPrev.remove();
      return "handled";
    }
    const modals = document.querySelectorAll(".modal-backdrop");
    if (modals.length > 0) {
      stopBrawlerVoice();
      const last = modals[modals.length - 1];
      const closeBtn = last.querySelector(
        ".preview-close-trigger, #qr-modal-close, #confirm-exit-no, #guess-close, #self-cf-no, #mh-close, #m-nb-close, #mr-close, #bk-pmodal-close, #adisc-close, #apawn-close, #wa-cf-no, #hub-rules-ok, #rpc-cancel, #pr-close, #mh-detail-close, #bh-detail-close, #av-lb-close, #pub-prof-close, #lpa-close, #tp-cancel, #av-close, #logout-cancel, #bgf-done, #pwr-done, #tav-done, #hf-done, #hsf-done, #dip-done, .back-btn"
      );
      if (closeBtn) closeBtn.click();
      else last.remove();
      if (document.querySelectorAll(".modal-backdrop").length === 0) {
        cleanupDeckScrollHelpers();
      }
      return "handled";
    }
    const deckBack = document.getElementById("deck-overlay-back");
    if (deckBack && deckBack.offsetParent !== null) {
      deckBack.click();
      return "handled";
    }
    const backBtn = document.querySelector(
      "button.back-btn:not([data-kick-id]):not([data-cr-kick]):not([data-mkick]):not([data-wa-kick])"
    );
    if (backBtn && backBtn.offsetParent !== null) {
      backBtn.click();
      return "handled";
    }
    return "exit";
  };
  const safeFetchJson = async (url) => {
    try {
      const res = await fetch(url);
      if (!res.ok) return [];
      const parsed = await res.json();
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  const [loc, cr, bs, hs, bg, heroes, mc, dota, dotaItems, gibdd] = await Promise.all([
    safeFetchJson("assets/classic_spy.json?v=88"),
    safeFetchJson("assets/cards.json?v=88"),
    safeFetchJson("assets/brawlers.json?v=88"),
    safeFetchJson("assets/hearthstone.json?v=88"),
    safeFetchJson("assets/hs_bg.json?v=88"),
    safeFetchJson("assets/hs_heroes.json?v=88"),
    safeFetchJson("assets/minecraft.json?v=88"),
    safeFetchJson("assets/dota2.json?v=88"),
    safeFetchJson("assets/dota2_items.json?v=88"),
    safeFetchJson("assets/gibdd_cards.json?v=156"),
  ]);
  state.cardsByCat.classic_spy = loc.map((c) => ({ ...c, _folder: "classic_spy" }));
  state.cardsByCat.gibdd = gibdd.map((c) => ({ ...c, _folder: "gibdd", file: c.imageFile }));
  state.cardsByCat.clash_royale = cr.map((c) => ({ ...c, _folder: "cards" }));
  state.cardsByCat.brawl_stars = bs.map((c) => ({ ...c, _folder: "brawlers" }));
  state.cardsByCat.hearthstone = hs.map((c) => ({ ...c, _folder: "hs_cards" }));
  state.cardsByCat.hs_bg = bg.map((c) => ({ ...c, _folder: "hs_bg" }));
  state.cardsByCat.hs_heroes = heroes.map((c) => ({ ...c, _folder: "hs_heroes" }));
  state.cardsByCat.minecraft = mc.map((c) => ({ ...c, _folder: "mc_mobs" }));
  state.cardsByCat.dota2 = dota.map((c) => ({ ...c, _folder: "dota2_heroes" }));
  state.cardsByCat.dota2_items = dotaItems.map((c) => ({ ...c, _folder: "dota2_items" }));
  document.documentElement.lang = getAppLang();
  document.title = tr("Variety - Игры для компании", "Variety - Party Games");
  // Global soft water-droplet sound on any active interactive UI button
  document.addEventListener("click", (e) => {
    const target = e.target && e.target.closest
      ? e.target.closest(
          ".start-play-btn, .start-settings-btn, .btn-gold, .btn-outline, .back-btn, .glass-card.clickable, .chip, .seg-btn, .toggle-switch, .stepper-btn, .cr-filter-btn, .variant-tab, .scroll-top-fab"
        )
      : null;
    if (!target) return;
    if (target.disabled || target.classList.contains("btn-soft-disabled")) return;
    if (target.id === "btn-online-start" || target.id === "btn-online-restart") return;
    playUiDrop();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const modals = document.querySelectorAll(".modal-backdrop");
      if (modals.length > 0) {
        stopBrawlerVoice();
        modals[modals.length - 1].remove();
        if (document.querySelectorAll(".modal-backdrop").length === 0) {
          cleanupDeckScrollHelpers();
        }
      }
    }
  });
  initNewYearTheme(appEl);
  onProfileChanged(() => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
    if (
      state.route === "start" ||
      state.route === "profile" ||
      state.route === "unified_server" ||
      state.route === "online_room" ||
      state.route === "mafia_room" ||
      state.route === "bunker_room" ||
      state.route === "whoami_room" ||
      state.route === "crocodile_room" ||
      state.route === "alias_room" ||
      state.route === "activity_room"
    ) {
      render();
    }
  });
  await initProfileModule({
    onJoinInvite: async (inv) => {
      const targetCode = String(inv.code || "").trim().toUpperCase();
      const targetMode = String(inv.mode || "spy").toLowerCase();
      // Не удаляем свою же комнату, если приглашение в ту же комнату, где игрок уже находится!
      const alreadyInSame =
        (targetMode === "hub" && hubState.room?.code === targetCode) ||
        (targetMode === "spy" && state.onlineRoom?.code === targetCode) ||
        (targetMode === "mafia" && mafiaState.room?.code === targetCode) ||
        (targetMode === "bunker" && bunkerState.room?.code === targetCode) ||
        (targetMode === "whoami" && whoAmIState.room?.code === targetCode) ||
        (targetMode === "crocodile" && crocodileState.room?.code === targetCode) ||
        (targetMode === "alias" && aliasState.room?.code === targetCode) ||
        (targetMode === "activity" && activityState.room?.code === targetCode);
      if (alreadyInSame) {
        showTopToast("Вы уже в этой комнате!", "emerald");
        return;
      }
      // Всегда корректно выходим из любых активных комнат перед входом по приглашению!
      if (hubState.room) await leaveUnifiedServer(true);
      if (state.onlineRoom) await onlineLeaveRoom();
      if (mafiaState.room) await mafiaLeaveRoom(false);
      if (bunkerState.room) await bunkerLeaveRoom();
      if (whoAmIState.room) await whoAmILeaveRoom();
      if (crocodileState.room) await leaveCrocodileRoom();
      if (aliasState.room) await leaveAliasRoom(true);
      if (activityState.room) await leaveActivityRoom();
      try {
        if (targetMode === "hub") {
          await joinUnifiedRoom(targetCode);
        } else if (targetMode === "mafia") {
          await mafiaJoinByCode(targetCode);
        } else if (targetMode === "bunker") {
          await bunkerJoinByCode(targetCode);
        } else if (targetMode === "whoami") {
          await whoAmIJoinByCode(targetCode);
        } else if (targetMode === "crocodile") {
          await joinCrocodileByCode(targetCode);
        } else if (targetMode === "alias") {
          await joinAliasByCode(targetCode);
        } else if (targetMode === "activity") {
          await joinActivityByCode(targetCode);
        } else {
          if (inv.category && CATEGORIES[inv.category]) state.category = inv.category;
          await onlineJoinRoom(targetCode);
        }
      } catch (e) {
        showTopToast(e.message || "Не удалось войти по приглашению", "crimson");
      }
    },
    onOpenRequests: () => {
      if (state.route !== "profile" && !ACTIVE_ROOM_ROUTES.has(state.route)) {
        state.prevRouteBeforeProfile = state.route;
      }
      state.route = "profile";
      render();
    },
  });

  window.__VARIETY_HANDLE_DEEP_LINK__ = (code, mode) => {
    handleDeepLinkJoin(code, mode).then((ok) => {
      if (!ok) render();
    });
  };

  // Handle direct QR code join link (?join=CODE&mode=hub|spy|mafia|bunker|whoami|crocodile|alias|activity)
  try {
    const params = new URLSearchParams(window.location.search);
    const joinCode = (params.get("join") || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    const joinMode = (params.get("mode") || "spy").toLowerCase();
    if (joinCode.length >= 4) {
      window.history.replaceState({}, "", window.location.pathname);
      const joinedOk = await handleDeepLinkJoin(joinCode, joinMode);
      if (joinedOk) return;
    }
  } catch {}

  // Авто-возврат в активную онлайн-комнату после перезагрузки страницы (если не выходили вручную кнопкой «Выйти»)
  if (state.route === "start") {
    const saved = loadActiveRoomSession();
    if (saved && saved.autoResume !== false) {
      const resumed = await triggerRejoinSavedRoom(saved);
      if (resumed) return;
    }
  }

  render();
}

init();
