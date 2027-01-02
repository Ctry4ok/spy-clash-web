// Онлайн-режим «Бункер 2.0» (v6.0.0) - единая база Firebase RTDB (/rooms/bunker_<CODE>.json)
// Полная синхронизация между Веб/iPhone PWA и Android APK!
import { tr } from "./i18n.js?v=88";
import { BUNKER_SOUNDBOARD_ITEMS, playSoundboardEffect } from "./sfx.js?v=156";
import { openRoomPrivacyChoiceModal, openPublicRoomsModal, registerPublicRoom, unregisterPublicRoom, saveActiveRoomSession, markActiveRoomManualLeave, clearActiveRoomSession, copyTextSafe, readClipboardSafe } from "./public_rooms.js?v=156";
import {
  isLoggedIn,
  getCurrentUser,
  avatarImgSrc,
  frameClassFor,
  openLobbyPlayerActionsModal,
  renderLobbyFriendsInviteHtml,
  bindLobbyFriendsInvite,
  isFriendUserId,
  recordBunkerResult,
  incrementAchievement,
  showTopToast,
} from "./profile.js?v=156";
import {
  BUNKER_PACK_BADGES,
  renderBunkerTraitBackHtml,
  renderBunkerTraitFaceHtml,
  renderBunkerEventCardHtml,
} from "./bunker_art.js?v=156";
import { RECAP_METRIC_META, computeBunkerRecap } from "./bunker_recap.js?v=156";

const ALL_PACK_IDS = ["classic", "dark", "alpha", "fantasy"];

const BUNKER_REACTIONS = ["💩", "🔥", "😂", "🤔", "👎", "❤️", "😱", "👏"];

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const BUNKER_SLOT_META = [
  { key: "profession", label: "Профессия", emoji: "💼", color: "#38bdf8", bg: "linear-gradient(155deg,#132a3e,#0b1724)" },
  { key: "race", label: "Раса и пол", emoji: "🧬", color: "#c084fc", bg: "linear-gradient(155deg,#2a163e,#150b22)" },
  { key: "health", label: "Здоровье", emoji: "❤️", color: "#4ade80", bg: "linear-gradient(155deg,#113320,#091b11)" },
  { key: "character", label: "Характер", emoji: "🎭", color: "#fbbf24", bg: "linear-gradient(155deg,#382a0e,#1c1507)" },
  { key: "hobby", label: "Хобби", emoji: "🎯", color: "#fb923c", bg: "linear-gradient(155deg,#3b200d,#1d1007)" },
  { key: "phobia", label: "Фобия", emoji: "😱", color: "#f87171", bg: "linear-gradient(155deg,#3c1418,#1f0a0c)" },
  { key: "luggage", label: "Багаж", emoji: "🎒", color: "#2dd4bf", bg: "linear-gradient(155deg,#0f3330,#081b1a)" },
  { key: "fact", label: "Факт", emoji: "📌", color: "#818cf8", bg: "linear-gradient(155deg,#1c1f42,#0d0f22)" },
];

export const BUNKER_DECK_TABS = [
  { key: "catastrophes", label: "Катастрофы", emoji: "☄️", color: "#ef4444", slot: "catastrophe" },
  { key: "bunkerFindings", label: "Находки", emoji: "🛡️", color: "#eab308", slot: "finding" },
  { key: "bunkerThreats", label: "Угрозы", emoji: "⚡", color: "#f97316", slot: "threat" },
  { key: "professions", label: "Профессии", emoji: "💼", color: "#38bdf8", slot: "profession" },
  { key: "races", label: "Биология", emoji: "🧬", color: "#f97316", slot: "race" },
  { key: "health", label: "Здоровье", emoji: "❤️", color: "#ef4444", slot: "health" },
  { key: "characters", label: "Характер", emoji: "🎭", color: "#eab308", slot: "character" },
  { key: "hobbies", label: "Хобби", emoji: "🎯", color: "#65a30d", slot: "hobby" },
  { key: "phobias", label: "Фобии", emoji: "😱", color: "#a855f7", slot: "phobia" },
  { key: "luggage", label: "Багаж", emoji: "🎒", color: "#2563eb", slot: "luggage" },
  { key: "facts", label: "Факты", emoji: "📌", color: "#06b6d4", slot: "fact" },
  { key: "specials", label: "Особые", emoji: "⚡", color: "#f59e0b", slot: "special" },
];

export const bunkerState = {
  cardsDb: null,
  room: null,
  myPlayerId: "",
  error: "",
  loading: false,
  pollTimer: null,
  joinCode: "",
  copiedCode: false,
  inFlightWrites: 0,
  deckTab: "catastrophes",
  deckPack: "all",
  deckSearch: "",
  lastAnimatedRound: 0,
  lastFinishedStamp: 0,
  lastSpecialStamp: 0,
  lastDiceStamp: 0,
  lastSoundboardStamp: 0,
  lastSoundboardSendMs: 0,
  soundboardOpen: false,
  soundboardWarnText: "",
  soundboardWarnTimer: null,
  activeDiceEvent: null,
  localFlipped: {}, // { [slot]: true }
  seenRevealedKeys: new Set(), // "playerId:slot" already seen open on table
  compactTable: null, // null = auto (>=10 игроков), boolean = ручной выбор
};

let deps = null;

export function initBunkerModule(d) {
  deps = d;
}

export async function loadBunkerCardsDb() {
  if (bunkerState.cardsDb) return bunkerState.cardsDb;
  const res = await fetch("assets/bunker_cards.json?v=103");
  if (!res.ok) throw new Error("Не удалось загрузить колоду Бункера");
  bunkerState.cardsDb = await res.json();
  return bunkerState.cardsDb;
}

function ruPlural(n, one, few, many) {
  const abs = Math.abs(Math.trunc(Number(n) || 0));
  const m100 = abs % 100;
  const m10 = abs % 10;
  if (m100 >= 11 && m100 <= 14) return many;
  if (m10 === 1) return one;
  if (m10 >= 2 && m10 <= 4) return few;
  return many;
}

function formatYears(n) {
  return `${n} ${ruPlural(n, "год", "года", "лет")}`;
}

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function nextTs(prev) {
  return Math.max(Date.now(), Number(prev || 0) + 1);
}

function genCode() {
  let out = "";
  for (let i = 0; i < 6; i++) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return out;
}

function genId() {
  return "b_" + Math.random().toString(36).slice(2, 10);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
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

export function getBunkerPlayers(room) {
  return Object.values(room?.players || {}).sort((a, b) => {
    if (Boolean(a.isHost) !== Boolean(b.isHost)) return a.isHost ? -1 : 1;
    return String(a.name || "").localeCompare(String(b.name || ""), "ru");
  });
}

export function getMinPlayersForRoom(room) {
  const base = room?.reproductionMode ? 8 : 6;
  return room?.moderatorPlays === false ? base + 1 : base;
}

export function getDefaultSeats(playingCount) {
  return Math.max(2, Math.floor(playingCount / 2));
}

// Официальная таблица изгнаний по раундам (всего 5 раундов, в 1-м раунде изгнания нет)
export function exilesScheduleFor(playingCount, seatsInBunker) {
  const toExile = Math.max(1, playingCount - seatsInBunker);
  const sched = [0, 0, 0, 0, 0]; // индекс 0 = Раунд 1 .. индекс 4 = Раунд 5
  if (toExile === 3) {
    sched[2] = 1; sched[3] = 1; sched[4] = 1;
    return sched;
  }
  // Распределяем по раундам 2..5 с конца вперёд (как в официальной таблице)
  let left = toExile;
  // Сначала по 1 в раунды 2, 3, 4, 5
  for (let r = 1; r <= 4 && left > 0; r++) {
    sched[r] += 1;
    left -= 1;
  }
  // Оставшиеся добавляем с 5-го раунда назад ко 2-му
  while (left > 0) {
    for (let r = 4; r >= 1 && left > 0; r--) {
      sched[r] += 1;
      left -= 1;
    }
  }
  return sched;
}

function filterByPacks(list, selectedPacks) {
  const safe = Array.isArray(list) ? list : [];
  if (!Array.isArray(selectedPacks) || !selectedPacks.length) return safe;
  const packSet = new Set(selectedPacks);
  const filtered = safe.filter((c) => packSet.has(c.pack || "classic"));
  return filtered.length ? filtered : safe;
}

function buildPlayerHand(db, usedIds, opts = {}) {
  const extendedMode = opts.extendedMode !== false;
  const selectedPacks = opts.selectedPacks || ALL_PACK_IDS;
  const takeUnique = (list, key) => {
    const base = filterByPacks(list, selectedPacks);
    const pool = base.filter((c) => !usedIds[key].has(c.id));
    const chosen = pickRandom(pool.length ? pool : base);
    usedIds[key].add(chosen.id);
    return chosen;
  };

  const prof = takeUnique(db.professions, "professions");
  const race = takeUnique(db.races, "races");
  const hl = takeUnique(db.health, "health");
  const hb = takeUnique(db.hobbies, "hobbies");
  const lg = takeUnique(db.luggage, "luggage");
  const fc = takeUnique(db.facts, "facts");

  // Пол по правилам расы
  const gPick = pickRandom(race.allowedGenders || ["male", "female"]);
  const genderLabel =
    gPick === "male" ? "Мужской" : gPick === "female" ? "Женский" : gPick === "both" ? "Оба пола (гермафродит)" : "Бесполый";

  // Возраст по продолжительности жизни расы
  const minAge = Number(race.lifespanMin || 18);
  const maxAge = Number(race.lifespanMax || 80);
  const age = Math.floor(minAge + Math.random() * Math.max(1, maxAge - minAge));
  const tooOld = gPick !== "none" && age > maxAge * 0.82;
  const fertile = Boolean(hl.fertile) && gPick !== "none" && !tooOld;

  const sp1 = takeUnique(db.specials, "specials");
  const sp2 = takeUnique(db.specials, "specials");

  const mk = (slot, src, extra = {}) => ({
    id: src.id || "",
    slot,
    emoji: src.emoji,
    title: src.title,
    desc: src.desc,
    art: src.art || "",
    pack: src.pack || "classic",
    stats: src.stats || {},
    tags: src.tags || [],
    revealed: false,
    ...extra,
  });

  const cards = [
    mk("profession", prof),
    mk("race", race, { title: `${race.title} (${genderLabel})`, gender: gPick, reproType: gPick, age }),
    mk("health", hl, {
      title: `${formatYears(age)} - ${hl.title}`,
      desc: `${hl.desc}${tooOld ? " (Пожилой возраст для этой расы снижает шанс продолжения рода.)" : ""}`,
      age,
      fertile,
      kind: hl.kind || "neutral",
    }),
  ];

  if (extendedMode) {
    const ch = takeUnique(db.characters, "characters");
    cards.push(mk("character", ch));
  }
  cards.push(mk("hobby", hb));
  if (extendedMode) {
    const ph = takeUnique(db.phobias, "phobias");
    cards.push(mk("phobia", ph));
  }
  cards.push(mk("luggage", lg));
  cards.push(mk("fact", fc));

  const specials = [sp1, sp2].map((sp) => ({
    id: sp.id,
    emoji: sp.emoji,
    title: sp.title,
    timing: sp.timing,
    effectKey: sp.effectKey,
    desc: sp.desc,
    art: sp.art || "lightning",
    pack: sp.pack || "classic",
    used: false,
  }));

  return { cards, specials };
}

function checkReproduction(survivors) {
  let fertileMales = 0;
  let fertileFemales = 0;
  let fertileBoth = 0;
  for (const p of survivors) {
    const raceCard = (p.cards || []).find((c) => c.slot === "race");
    const healthCard = (p.cards || []).find((c) => c.slot === "health");
    if (!healthCard || healthCard.fertile === false) continue;
    const g = raceCard?.reproType || raceCard?.gender || "none";
    if (g === "male") fertileMales += 1;
    else if (g === "female") fertileFemales += 1;
    else if (g === "both") fertileBoth += 1;
  }
  const ok = (fertileMales >= 1 && fertileFemales >= 1) || fertileBoth >= 1;
  if (ok) {
    return {
      passed: true,
      msg: `Условие продолжения рода выполнено (М: ${fertileMales}, Ж: ${fertileFemales}${fertileBoth ? `, Гермафродитов: ${fertileBoth}` : ""})!`,
    };
  }
  return {
    passed: false,
    msg: `Продолжение рода невозможно (плодовитых М: ${fertileMales}, Ж: ${fertileFemales}, Гермафродитов: ${fertileBoth}) - автоматическое поражение!`,
  };
}

function triggerRoundSplash(roundNum) {
  if (!roundNum || roundNum === bunkerState.lastAnimatedRound) return;
  bunkerState.lastAnimatedRound = roundNum;
  const existing = document.getElementById("bunker-round-splash");
  if (existing) existing.remove();
  const el = document.createElement("div");
  el.id = "bunker-round-splash";
  el.className = "bunker-round-splash";
  el.innerHTML = `<div class="bunker-round-splash-text">РАУНД ${roundNum}</div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.add("fly-top");
    setTimeout(() => el.remove(), 750);
  }, 1500);
}

function handleBunkerPhaseFx(prevRoom, nextRoom) {
  if (!nextRoom) return;
  const prevPhase = prevRoom?.phase;
  const prevRound = Number(prevRoom?.roundNumber || 0);
  if (nextRoom.phase === "LOBBY" && prevPhase && prevPhase !== "LOBBY") {
    bunkerState.localFlipped = {};
    bunkerState.lastAnimatedRound = 0;
  }
  if (nextRoom.phase !== "LOBBY" && nextRoom.roundNumber && nextRoom.roundNumber !== prevRound) {
    if (nextRoom.roundNumber === 1) bunkerState.localFlipped = {};
    triggerRoundSplash(nextRoom.roundNumber);
    deps?.vibrateRoundStart?.();
    if (nextRoom.roundNumber === 1) deps?.playGameStart?.();
  }
  const isFreshMount = !prevRoom;
  const spTs = Number(nextRoom.lastSpecialEvent?.ts || 0);
  if (spTs > 0 && spTs !== bunkerState.lastSpecialStamp) {
    bunkerState.lastSpecialStamp = spTs;
    if (!isFreshMount || Date.now() - spTs < 12000) {
      deps?.playBunkerDrum?.();
    }
  }
  const diceTs = Number(nextRoom.diceEvent?.ts || 0);
  if (diceTs > 0 && diceTs !== bunkerState.lastDiceStamp) {
    bunkerState.lastDiceStamp = diceTs;
    if (!isFreshMount || Date.now() - diceTs < 12000) {
      triggerBunkerDiceAnimation(nextRoom.diceEvent);
    }
  }
  const sbTs = Number(nextRoom.soundboardEvent?.ts || 0);
  if (sbTs > 0 && sbTs !== bunkerState.lastSoundboardStamp) {
    bunkerState.lastSoundboardStamp = sbTs;
    if (!isFreshMount && Date.now() - sbTs < 10000) {
      playSoundboardEffect(nextRoom.soundboardEvent.soundId);
    }
  }
  if (prevPhase !== "FINISHED" && nextRoom.phase === "FINISHED" && nextRoom.updatedAt !== bunkerState.lastFinishedStamp) {
    bunkerState.lastFinishedStamp = nextRoom.updatedAt;
    deps?.vibrateRoundEnd?.();
    const me = nextRoom.players?.[bunkerState.myPlayerId];
    const iSurvived = Boolean(me && !me.isSpectatorMod && me.alive && nextRoom.survived);
    const iAmSpec = Boolean(me && me.isSpectatorMod);
    if (me && !me.isSpectatorMod) {
      const traits = (me.cards || []).map((c) => `${c.emoji} ${c.title}`);
      const allPlaying = Object.values(nextRoom.players || {}).filter((p) => !p.isSpectatorMod);
      recordBunkerResult(iSurvived, nextRoom.catastrophe?.title || "", traits, {
        survived: Boolean(nextRoom.survived),
        seats: Number(nextRoom.seatsInBunker || 0),
        players: allPlaying.map((p) => ({
          name: p.name,
          alive: Boolean(p.alive),
          exiledRound: Number(p.exiledRound || 0),
          cards: (p.cards || []).map((c) => `${c.emoji || ""} ${c.title}`),
        })),
      });
    }
    if (iSurvived || (iAmSpec && nextRoom.survived)) {
      deps?.playVictory?.();
      deps?.triggerVictoryConfetti?.();
    } else {
      deps?.playDefeat?.();
    }
  }
}

async function putBunkerRoom(room) {
  const prev = bunkerState.room;
  const maxPrev = Math.max(Number(room.updatedAt || 0), Number(bunkerState.room?.updatedAt || 0));
  const stamped = { ...room, updatedAt: nextTs(maxPrev) };
  bunkerState.writeEpoch = (bunkerState.writeEpoch || 0) + 1;
  bunkerState.inFlightWrites += 1;
  bunkerState.room = stamped;
  handleBunkerPhaseFx(prev, stamped);
  deps?.render?.();
  try {
    await fbReq("PUT", `/rooms/bunker_${stamped.code}.json`, stamped);
  } finally {
    bunkerState.inFlightWrites = Math.max(0, bunkerState.inFlightWrites - 1);
  }
}

async function patchBunkerRoom(patchObj) {
  const cur = bunkerState.room;
  if (!cur) return;
  const ts = nextTs(cur.updatedAt);
  const full = { ...patchObj, updatedAt: ts };
  bunkerState.writeEpoch = (bunkerState.writeEpoch || 0) + 1;
  bunkerState.inFlightWrites += 1;
  bunkerState.room = { ...cur, ...full };
  deps?.render?.();
  try {
    await fbReq("PATCH", `/rooms/bunker_${cur.code}.json`, full);
  } finally {
    bunkerState.inFlightWrites = Math.max(0, bunkerState.inFlightWrites - 1);
  }
}

let _bkPollBusy = false;

function startBunkerPoll(code) {
  stopBunkerPoll();
  bunkerState.pollTimer = setInterval(async () => {
    if (_bkPollBusy || bunkerState.inFlightWrites > 0) return;
    if (deps?.getRoute && deps.getRoute() !== "bunker_room") {
      stopBunkerPoll();
      return;
    }
    _bkPollBusy = true;
    try {
      const epochAtStart = bunkerState.writeEpoch || 0;
      const latest = await fbReq("GET", `/rooms/bunker_${code}.json`);
      if (bunkerState.inFlightWrites > 0 || (bunkerState.writeEpoch || 0) !== epochAtStart) return;
      if (!latest) {
        stopBunkerPoll();
        clearActiveRoomSession("bunker", code);
        disposeBunker3D();
        bunkerState.room = null;
        bunkerState.error = "Организатор закрыл комнату.";
        deps?.setRoute?.("bunker_hub");
        deps?.render?.();
        return;
      }
      const me = bunkerState.myPlayerId;
      const isSpec = String(me || "").startsWith("spec_");
      if (me && !isSpec && me !== latest.hostId && !(latest.players && latest.players[me])) {
        stopBunkerPoll();
        clearActiveRoomSession("bunker", code);
        disposeBunker3D();
        bunkerState.room = null;
        bunkerState.error = "Вы были исключены из комнаты организатором.";
        deps?.setRoute?.("bunker_hub");
        deps?.render?.();
        return;
      }
      const cur = bunkerState.room;
      if (cur && Number(latest.updatedAt || 0) < Number(cur.updatedAt || 0)) return;
      const prev = bunkerState.room;
      if (prev?.phase && prev.phase !== "LOBBY" && latest.phase === "LOBBY") {
        disposeBunker3D();
      }
      const stripReactions = (obj) => {
        if (!obj) return "";
        const { reactions, ...rest } = obj;
        return JSON.stringify(rest);
      };
      const coreChanged = stripReactions(prev) !== stripReactions(latest);
      const reactChanged = !coreChanged && JSON.stringify(prev?.reactions || {}) !== JSON.stringify(latest?.reactions || {});
      bunkerState.room = latest;
      if (coreChanged) {
        handleBunkerPhaseFx(prev, latest);
        deps?.render?.();
      } else if (reactChanged) {
        patchBunkerReactionsFast(latest);
      }
    } catch {} finally {
      _bkPollBusy = false;
    }
  }, 1000);
}

export function stopBunkerPoll() {
  if (bunkerState.pollTimer) {
    clearInterval(bunkerState.pollTimer);
    bunkerState.pollTimer = null;
  }
  _bkPollBusy = false;
}

export async function bunkerCreateRoom(isPublic = false, opts = {}) {
  const user = getCurrentUser();
  if (!user) return "";
  bunkerState.loading = true;
  bunkerState.error = "";
  deps?.render?.();
  try {
    await loadBunkerCardsDb();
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
        isSpectatorMod: false,
        alive: true,
        exiledRound: 0,
        revealedThisRound: false,
        cards: [],
        specials: [],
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
          isSpectatorMod: false,
          alive: true,
          exiledRound: 0,
          revealedThisRound: false,
          cards: [],
          specials: [],
        };
      }
    }
    const packs = Array.isArray(s.bunkerPacks) && s.bunkerPacks.length ? s.bunkerPacks : [...ALL_PACK_IDS];
    const room = {
      code,
      hostId: pid,
      roomName: `Бункер • ${user.nick}`,
      isPublic: Boolean(isPublic),
      phase: "LOBBY",
      moderatorPlays: s.bunkerModPlays !== false,
      reproductionMode: Boolean(s.bunkerReproduction),
      extendedMode: true,
      exiledCanVote: Boolean(s.bunkerExiledCanVote),
      selectedPacks: packs,
      seatsOverride: Number(s.bunkerSeatsOverride || 0),
      seatsInBunker: 3,
      moderatorId: pid,
      roundNumber: 0,
      maxRounds: 5,
      exilesThisRound: 0,
      exilesDoneThisRound: 0,
      catastrophe: null,
      catastropheRevealed: false,
      bunkerCards: [],
      reactions: {},
      players,
      turnOrder: [],
      turnIndex: 0,
      activeEffects: [],
      nominees: [],
      voteQueue: [],
      voteTurnIndex: 0,
      votes: {},
      lastVoteTally: {},
      exiledPlayerId: "",
      tieCandidates: [],
      banner: "",
      reproductionCheckPassed: true,
      reproductionCheckMsg: "",
      survived: false,
      winnerReason: "",
      recap: null,
      updatedAt: Date.now(),
    };
    bunkerState.myPlayerId = pid;
    bunkerState.lastAnimatedRound = 0;
    bunkerState.lastFinishedStamp = 0;
    bunkerState.localFlipped = {};
    await putBunkerRoom(room);
    if (isPublic) {
      registerPublicRoom({ mode: "bunker", code, name: room.roomName, players: Object.keys(players).length });
    }
    saveActiveRoomSession({ mode: "bunker", code, myId: pid });
    startBunkerPoll(code);
    deps?.setRoute?.("bunker_room");
    if (opts.autoStart) {
      await bunkerStartGame();
    }
    return code;
  } catch (e) {
    bunkerState.error = `Не удалось создать комнату: ${e.message}`;
    return "";
  } finally {
    bunkerState.loading = false;
    deps?.render?.();
  }
}

export async function bunkerJoinByCode(rawCode) {
  const user = getCurrentUser();
  const code = String(rawCode || "").trim().toUpperCase();
  if (!user || code.length < 4) return false;
  bunkerState.loading = true;
  bunkerState.error = "";
  deps?.render?.();
  try {
    await loadBunkerCardsDb();
    const existing = await fbReq("GET", `/rooms/bunker_${code}.json`);
    if (!existing) {
      bunkerState.error = `Комната ${code} не найдена.`;
      showTopToast(bunkerState.error, "crimson");
      return false;
    }
    if (existing.phase !== "LOBBY") {
      if (existing.phase === "FINISHED") {
        bunkerState.error = `В комнате ${code} партия уже завершилась.`;
        showTopToast(bunkerState.error, "crimson");
        return false;
      }
      // Сначала проверяем, был ли этот игрок уже в партии (по userId) -> возвращаем на его место с картами!
      const myUid = String(user.id || "");
      const existingPlayer = myUid
        ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === myUid)
        : null;
      if (existingPlayer && existingPlayer.id) {
        bunkerState.myPlayerId = existingPlayer.id;
        bunkerState.lastAnimatedRound = existing.roundNumber || 0;
        bunkerState.lastFinishedStamp = 0;
        bunkerState.localFlipped = {};
        bunkerState.room = existing;
        saveActiveRoomSession({ mode: "bunker", code, myId: existingPlayer.id, autoResume: true });
        startBunkerPoll(code);
        showTopToast("🔄 Вы вошли в игру!", "emerald");
        deps?.setRoute?.("bunker_room");
        return true;
      }
      // Вход в идущую партию в режиме Наблюдателя!
      const specId = "spec_" + genId();
      bunkerState.myPlayerId = specId;
      bunkerState.lastAnimatedRound = existing.roundNumber || 0;
      bunkerState.lastFinishedStamp = 0;
      bunkerState.localFlipped = {};
      bunkerState.room = existing;
      saveActiveRoomSession({ mode: "bunker", code, myId: specId, isSpectator: true, autoResume: true });
      startBunkerPoll(code);
      showTopToast("👁 Вы вошли как наблюдатель!", "emerald");
      deps?.setRoute?.("bunker_room");
      return true;
    }
    const myUidLobby = String(user.id || "");
    const existingInLobby = myUidLobby
      ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === myUidLobby)
      : null;
    if (existingInLobby && existingInLobby.id) {
      bunkerState.myPlayerId = existingInLobby.id;
      bunkerState.lastAnimatedRound = 0;
      bunkerState.lastFinishedStamp = 0;
      bunkerState.localFlipped = {};
      bunkerState.room = existing;
      saveActiveRoomSession({ mode: "bunker", code, myId: existingInLobby.id });
      startBunkerPoll(code);
      deps?.setRoute?.("bunker_room");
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
      isSpectatorMod: false,
      alive: true,
      exiledRound: 0,
      revealedThisRound: false,
      cards: [],
      specials: [],
    };
    await fbReq("PUT", `/rooms/bunker_${code}/players/${pid}.json`, me);
    const ts = nextTs(existing.updatedAt);
    await fbReq("PUT", `/rooms/bunker_${code}/updatedAt.json`, ts).catch(() => {});
    bunkerState.myPlayerId = pid;
    bunkerState.lastAnimatedRound = 0;
    bunkerState.lastFinishedStamp = 0;
    bunkerState.localFlipped = {};
    bunkerState.room = { ...existing, updatedAt: ts, players: { ...(existing.players || {}), [pid]: me } };
    saveActiveRoomSession({ mode: "bunker", code, myId: pid });
    startBunkerPoll(code);
    deps?.setRoute?.("bunker_room");
    return true;
  } catch (e) {
    bunkerState.error = `Ошибка входа: ${e.message}`;
    showTopToast(bunkerState.error, "crimson");
    return false;
  } finally {
    bunkerState.loading = false;
    deps?.render?.();
  }
}

let _bkDiceOverlayEl = null;
let _bkDicePopupInst = null;
let _bkDiceClearTimer = null;

function closeStandalone3DDicePopup() {
  if (_bkDicePopupInst) {
    try { _bkDicePopupInst.dispose(); } catch {}
    _bkDicePopupInst = null;
  }
  if (_bkDiceOverlayEl) {
    try { _bkDiceOverlayEl.remove(); } catch {}
    _bkDiceOverlayEl = null;
  }
  const old = document.getElementById("bunker-dice-overlay");
  if (old) old.remove();
}

function disposeBunker3D() {
  closeStandalone3DDicePopup();
}

function attachActiveDiceOverlayToTable() {
  if (!_bkDiceOverlayEl || !_bkDicePopupInst) return;
  const tableEl = document.querySelector(".bunker-table-wrap");
  if (tableEl) {
    if (_bkDiceOverlayEl.parentElement !== tableEl) {
      _bkDiceOverlayEl.className = "bunker-table-dice-overlay";
      _bkDiceOverlayEl.style.cssText = "";
      tableEl.appendChild(_bkDiceOverlayEl);
      window.dispatchEvent(new Event("resize"));
    }
  }
}

export async function bunkerResumeRoom(rawCode, savedMyId) {
  const code = String(rawCode || "").trim().toUpperCase();
  let pid = String(savedMyId || "");
  if (code.length < 4 || !pid) return false;
  try {
    await loadBunkerCardsDb();
    const existing = await fbReq("GET", `/rooms/bunker_${code}.json`);
    if (!existing) return false;
    const isSpec = pid.startsWith("spec_");
    if (isSpec) {
      if (existing.phase === "FINISHED") return false;
    } else if (!existing.players?.[pid] && existing.hostId !== pid) {
      const uid = String(getCurrentUser()?.id || "");
      const byUid = uid ? Object.values(existing.players || {}).find((p) => p && String(p.userId || "") === uid) : null;
      if (byUid && byUid.id) pid = byUid.id;
      else return false;
    }
    bunkerState.myPlayerId = pid;
    bunkerState.lastAnimatedRound = existing.roundNumber || 0;
    bunkerState.lastFinishedStamp = existing.phase === "FINISHED" ? Number(existing.updatedAt || Date.now()) : 0;
    bunkerState.localFlipped = {};
    bunkerState.room = existing;
    saveActiveRoomSession({ mode: "bunker", code, myId: pid, isSpectator: pid.startsWith("spec_"), autoResume: true });
    if (existing.isPublic && existing.hostId === pid && existing.phase !== "FINISHED") {
      registerPublicRoom({ mode: "bunker", code, name: existing.roomName || "Бункер", players: Object.keys(existing.players || {}).length });
    }
    startBunkerPoll(code);
    deps?.setRoute?.("bunker_room");
    deps?.render?.();
    return true;
  } catch {
    return false;
  }
}

export async function bunkerLeaveRoom() {
  disposeBunker3D();
  stopBunkerPoll();
  if (_bkDiceClearTimer) { clearTimeout(_bkDiceClearTimer); _bkDiceClearTimer = null; }
  const r = bunkerState.room;
  const pid = bunkerState.myPlayerId;
  const isSpec = String(pid || "").startsWith("spec_");
  const isActiveGame = Boolean(r && r.phase && r.phase !== "LOBBY" && r.phase !== "FINISHED");
  bunkerState.room = null;
  bunkerState.activeDiceEvent = null;
  bunkerState.localFlipped = {};
  if (isActiveGame && !isSpec && r && pid) {
    // Во время активной партии НЕ удаляем комнату и игрока, чтобы можно было вернуться кнопкой сверху!
    markActiveRoomManualLeave("bunker", r.code);
    return;
  }
  clearActiveRoomSession("bunker", r?.code || "");
  if (r && pid && !isSpec) {
    try {
      if (r.phase === "FINISHED") {
        // На экране итогов не удаляем комнату, чтобы остальные спокойно дочитали историю выживания
        if (r.isPublic && r.hostId === pid) unregisterPublicRoom("bunker", r.code);
      } else if (r.hostId === pid) {
        await fbReq("DELETE", `/rooms/bunker_${r.code}.json`);
        if (r.isPublic) unregisterPublicRoom("bunker", r.code);
      } else {
        await fbReq("DELETE", `/rooms/bunker_${r.code}/players/${pid}.json`);
      }
    } catch {}
  }
}

async function bunkerStartGame() {
  const r = bunkerState.room;
  if (!r || r.hostId !== bunkerState.myPlayerId) return;
  const all = getBunkerPlayers(r);
  const minP = getMinPlayersForRoom(r);
  if (all.length < minP) return;
  const selectedPacks = Array.isArray(r.selectedPacks) ? r.selectedPacks : ALL_PACK_IDS;
  if (selectedPacks.length === 0) return;
  const db = await loadBunkerCardsDb();

  const usedIds = {
    professions: new Set(),
    races: new Set(),
    health: new Set(),
    characters: new Set(),
    hobbies: new Set(),
    phobias: new Set(),
    luggage: new Set(),
    facts: new Set(),
    specials: new Set(),
  };

  const catastrophe = pickRandom(filterByPacks(db.catastrophes, selectedPacks));
  const goodPool = filterByPacks(db.bunkerCards.filter((c) => c.kind === "good"), selectedPacks);
  const badPool = filterByPacks(db.bunkerCards.filter((c) => c.kind === "bad"), selectedPacks);
  const fillFive = (pool, fallback) => {
    const picked = shuffle(pool).slice(0, 5);
    if (picked.length < 5) {
      const seen = new Set(picked.map((x) => x.id));
      for (const extra of shuffle(fallback)) {
        if (!seen.has(extra.id)) {
          picked.push(extra);
          seen.add(extra.id);
          if (picked.length >= 5) break;
        }
      }
    }
    return picked;
  };
  const findings = fillFive(goodPool, db.bunkerCards.filter((c) => c.kind === "good"));
  const threats = fillFive(badPool, db.bunkerCards.filter((c) => c.kind === "bad"));
  // Каждый раунд 1..5 открывается пара: 1 Находка (🛡️) + 1 Угроза (⚡)!
  const bunkerCards = [];
  for (let i = 0; i < 5; i++) {
    if (findings[i]) bunkerCards.push({ ...findings[i], revealed: false, roundUnlock: i + 1 });
    if (threats[i]) bunkerCards.push({ ...threats[i], revealed: false, roundUnlock: i + 1 });
  }

  const players = {};
  const playingIds = [];
  const extendedMode = r.extendedMode !== false;
  all.forEach((p) => {
    const isSpec = !r.moderatorPlays && p.id === r.hostId;
    if (isSpec) {
      players[p.id] = { ...p, isSpectatorMod: true, alive: false, exiledRound: 0, revealedThisRound: false, cards: [], specials: [] };
    } else {
      const hand = buildPlayerHand(db, usedIds, { extendedMode, selectedPacks });
      players[p.id] = { ...p, isSpectatorMod: false, alive: true, exiledRound: 0, revealedThisRound: false, cards: hand.cards, specials: hand.specials };
      playingIds.push(p.id);
    }
  });

  const seats = r.seatsOverride > 0 ? Math.min(playingIds.length - 1, Math.max(2, r.seatsOverride)) : getDefaultSeats(playingIds.length);
  const sched = exilesScheduleFor(playingIds.length, seats);

  await putBunkerRoom({
    ...r,
    phase: "CATASTROPHE_REVEAL",
    moderatorId: r.hostId,
    seatsInBunker: seats,
    roundNumber: 1,
    maxRounds: 5,
    exilesThisRound: sched[0],
    exilesDoneThisRound: 0,
    catastrophe,
    catastropheRevealed: false,
    bunkerCards,
    players,
    turnOrder: shuffle(playingIds),
    turnIndex: 0,
    activeEffects: [],
    lastSpecialEvent: null,
    diceEvent: null,
    nominees: [],
    voteQueue: [],
    voteTurnIndex: 0,
    votes: {},
    lastVoteTally: {},
    exiledPlayerId: "",
    tieCandidates: [],
    banner: "Ведущий читает и открывает карту Катастрофы!",
    reproductionCheckPassed: true,
    reproductionCheckMsg: "",
    survived: false,
    winnerReason: "",
    recap: null,
  });
}

async function bunkerOpenCatastrophe() {
  const r = bunkerState.room;
  if (!r || r.moderatorId !== bunkerState.myPlayerId || r.phase !== "CATASTROPHE_REVEAL") return;
  await putBunkerRoom({
    ...r,
    phase: "BUNKER_REVEAL",
    catastropheRevealed: true,
    banner: "Катастрофа раскрыта! Ведущий открывает Находку и Угрозу 1-го раунда.",
  });
}

async function bunkerOpenRoundCard() {
  const r = bunkerState.room;
  if (!r || r.moderatorId !== bunkerState.myPlayerId || r.phase !== "BUNKER_REVEAL") return;
  const rn = Number(r.roundNumber || 1);
  const hasRoundUnlock = (r.bunkerCards || []).some((c) => Number(c.roundUnlock || 0) === rn);
  const nextBunker = (r.bunkerCards || []).map((c, i) => {
    const match = hasRoundUnlock ? Number(c.roundUnlock || 0) === rn : i === rn - 1;
    return match ? { ...c, revealed: true } : c;
  });
  const aliveSet = new Set(
    Object.values(r.players || {})
      .filter((p) => !p.isSpectatorMod && p.alive)
      .map((p) => p.id)
  );
  // Сохраняем перемешанный порядок из startGame и сдвигаем на 1 каждый новый раунд!
  let ordered = (r.turnOrder || []).filter((id) => aliveSet.has(id));
  aliveSet.forEach((id) => { if (!ordered.includes(id)) ordered.push(id); });
  if (r.roundNumber > 1 && ordered.length > 1) {
    ordered = [...ordered.slice(1), ordered[0]];
  }
  const resetPlayers = {};
  Object.entries(r.players || {}).forEach(([id, p]) => {
    resetPlayers[id] = { ...p, revealedThisRound: false };
  });
  await putBunkerRoom({
    ...r,
    phase: "TURNS",
    bunkerCards: nextBunker,
    players: resetPlayers,
    turnOrder: ordered,
    turnIndex: 0,
    banner:
      r.roundNumber === 1
        ? "Раунд 1: каждый игрок по очереди открывает свою Профессию и представляется!"
        : `Раунд ${r.roundNumber}: каждый игрок по очереди открывает 1 любую карту и защищается!`,
  });
}

function hasEligibleCardToReveal(room, player) {
  if (!room || !player) return false;
  const cards = player.cards || [];
  if (room.roundNumber === 1) {
    const prof = cards.find((c) => c.slot === "profession");
    if (prof && !prof.revealed) return true;
  }
  return cards.some((c) => !c.revealed);
}

function buildVoteQueueWithFallback(room, aliveList) {
  const votersPool = room?.exiledCanVote
    ? Object.values(room.players || {}).filter((p) => !p.isSpectatorMod)
    : aliveList;
  const filtered = votersPool.filter((p) => canPlayerVoteNow(room, p)).map((p) => p.id);
  if (filtered.length > 0) return { queue: filtered, fallbackUsed: false };
  return { queue: votersPool.map((p) => p.id), fallbackUsed: true };
}

async function bunkerRevealMyCard(slot) {
  const r = bunkerState.room;
  const me = r?.players?.[bunkerState.myPlayerId];
  if (!r || !me || !me.alive || r.phase !== "TURNS") return;
  const activeId = (r.turnOrder || [])[r.turnIndex];
  if (activeId !== me.id) return;
  if (me.revealedThisRound) return;
  const profAlreadyOpen = (me.cards || []).find((c) => c.slot === "profession")?.revealed;
  if (r.roundNumber === 1 && !profAlreadyOpen && slot !== "profession") return;
  const cards = (me.cards || []).map((c) => (c.slot === slot ? { ...c, revealed: true } : c));
  const nextPlayers = { ...r.players, [me.id]: { ...me, cards, revealedThisRound: true } };
  deps?.playCardFlip?.();
  await putBunkerRoom({
    ...r,
    players: nextPlayers,
    lastRevealedKey: `${me.id}:${slot}`,
    lastRevealedAt: Date.now(),
  });
}

async function bunkerNextTurn(forceSkipDisconnected = false) {
  const r = bunkerState.room;
  const meId = bunkerState.myPlayerId;
  if (!r || r.phase !== "TURNS") return;
  const curId = (r.turnOrder || [])[r.turnIndex];
  const curPlayer = curId ? r.players?.[curId] : null;
  if (forceSkipDisconnected) {
    if (r.moderatorId !== meId) return;
    if (curPlayer && curPlayer.alive) return;
  } else {
    if (curId !== meId) return;
    const nothingToReveal = !hasEligibleCardToReveal(r, curPlayer);
    if (!curPlayer || !curPlayer.alive || (!curPlayer.revealedThisRound && !nothingToReveal)) return;
  }
  const nextIdx = (r.turnIndex || 0) + 1;
  if (nextIdx < (r.turnOrder || []).length) {
    await putBunkerRoom({ ...r, turnIndex: nextIdx });
    return;
  }
  // Все игроки высказались в этом раунде!
  const aliveList = Object.values(r.players || {}).filter((p) => !p.isSpectatorMod && p.alive);
  const aliveCount = aliveList.length;
  const cancelFx = (r.activeEffects || []).some((e) => e.effectKey === "cancel_vote");
  const mustVoteFinal = r.roundNumber >= r.maxRounds && aliveCount > r.seatsInBunker;
  const plannedExiles = mustVoteFinal ? Math.max(r.exilesThisRound || 0, aliveCount - r.seatsInBunker) : (r.exilesThisRound || 0);
  if (plannedExiles > 0 && (!cancelFx || mustVoteFinal) && aliveCount > r.seatsInBunker) {
    const { queue, fallbackUsed } = buildVoteQueueWithFallback(r, aliveList);
    await putBunkerRoom({
      ...r,
      phase: "NOMINATION",
      exilesThisRound: plannedExiles,
      nominees: [],
      voteQueue: queue,
      voteTurnIndex: 0,
      votes: {},
      lastVoteTally: {},
      exiledPlayerId: "",
      tieCandidates: [],
      banner: fallbackUsed
        ? "Ограничение по полу снято (не осталось подходящих голосующих). Игроки выставляют кандидатов!"
        : "Выставление на голосование! Игроки по очереди называют кандидатов на изгнание.",
    });
  } else {
    await advanceToNextRoundOrFinale(r);
  }
}

async function advanceToNextRoundOrFinale(r) {
  const alivePlayers = Object.values(r.players || {}).filter((p) => !p.isSpectatorMod && p.alive);
  if (alivePlayers.length <= r.seatsInBunker) {
    // Финал! Раскрываем все карты всех игроков и автоматически рассчитываем баллы, % и хронологию!
    let repro = { passed: true, msg: "" };
    if (r.reproductionMode) {
      repro = checkReproduction(alivePlayers);
    }
    const finalPlayers = {};
    Object.entries(r.players || {}).forEach(([id, p]) => {
      if (!p.isSpectatorMod) {
        finalPlayers[id] = { ...p, cards: (p.cards || []).map((c) => ({ ...c, revealed: true })) };
      } else {
        finalPlayers[id] = p;
      }
    });
    const draftFinal = {
      ...r,
      players: finalPlayers,
      reproductionCheckPassed: repro.passed,
      reproductionCheckMsg: repro.msg,
    };
    const recap = computeBunkerRecap(draftFinal);
    await putBunkerRoom({
      ...draftFinal,
      phase: "FINISHED",
      survived: Boolean(recap.inside.survived),
      winnerReason: recap.verdict,
      recap,
      banner: recap.inside.survived
        ? `👑 Бункер выжил! Шанс выживания внутри: ${recap.inside.percent}%`
        : r.exiledCanVote && recap.outside
          ? `☠️ Бункер не выстоял (${recap.inside.percent}% внутри, ${recap.outside.percent}% снаружи)`
          : `☠️ Бункер не выстоял (${recap.inside.percent}% внутри)`,
    });
    return;
  }

  // Если уже последний раунд, но в живых больше мест в бункере - обязательно проводим финальное голосование!
  if (r.roundNumber >= r.maxRounds) {
    const { queue } = buildVoteQueueWithFallback(r, alivePlayers);
    await putBunkerRoom({
      ...r,
      phase: "NOMINATION",
      exilesThisRound: alivePlayers.length - r.seatsInBunker,
      exilesDoneThisRound: 0,
      nominees: [],
      voteQueue: queue,
      voteTurnIndex: 0,
      votes: {},
      lastVoteTally: {},
      exiledPlayerId: "",
      tieCandidates: [],
      banner: `Финальное голосование! Нужно оставить ровно ${r.seatsInBunker} ${ruPlural(r.seatsInBunker, "место", "места", "мест")} в бункере.`,
    });
    return;
  }

  const nextRound = r.roundNumber + 1;
  const totalPlaying = Object.values(r.players || {}).filter((p) => !p.isSpectatorMod).length;
  const sched = exilesScheduleFor(totalPlaying, r.seatsInBunker);
  await putBunkerRoom({
    ...r,
    phase: "BUNKER_REVEAL",
    roundNumber: nextRound,
    exilesThisRound: sched[nextRound - 1] || 0,
    exilesDoneThisRound: 0,
    activeEffects: [],
    nominees: [],
    voteQueue: [],
    voteTurnIndex: 0,
    votes: {},
    lastVoteTally: {},
    exiledPlayerId: "",
    tieCandidates: [],
    banner: `Раунд ${nextRound}: ведущий открывает следующую карту Бункера!`,
  });
}

function canPlayerVoteNow(room, player) {
  if (!player || player.isSpectatorMod) return false;
  if (!player.alive && !room?.exiledCanVote) return false;
  const fx = room.activeEffects || [];
  const raceCard = (player.cards || []).find((c) => c.slot === "race");
  // Карты Особых условий по полу действуют ТОЛЬКО на игроков с раскрытой картой «Раса и пол»!
  if (!raceCard?.revealed) return true;
  const g = raceCard.reproType || raceCard.gender || "none";
  if (fx.some((e) => e.effectKey === "only_males_vote")) {
    if (g !== "male" && g !== "both") return false;
  }
  if (fx.some((e) => e.effectKey === "only_females_vote")) {
    if (g !== "female" && g !== "both") return false;
  }
  return true;
}

function voteWeightFor(room, player) {
  let w = 1;
  const fx = room.activeEffects || [];
  const raceCard = (player.cards || []).find((c) => c.slot === "race");
  if (fx.some((e) => e.effectKey === "double_my_vote" && e.actorId === player.id)) w *= 2;
  // Удвоение голосов по полу работает только если карта «Раса и пол» уже раскрыта!
  if (raceCard?.revealed) {
    const g = raceCard.reproType || raceCard.gender || "none";
    if (fx.some((e) => e.effectKey === "female_double_vote") && (g === "female" || g === "both")) w *= 2;
    if (fx.some((e) => e.effectKey === "male_double_vote") && (g === "male" || g === "both")) w *= 2;
  }
  return w;
}

async function bunkerSubmitNomination(targetId) {
  const r = bunkerState.room;
  const me = r?.players?.[bunkerState.myPlayerId];
  if (!r || !me || r.phase !== "NOMINATION") return;
  if ((r.voteQueue || [])[r.voteTurnIndex] !== me.id) return;
  const nextNominees = targetId && !(r.nominees || []).includes(targetId) ? [...(r.nominees || []), targetId] : [...(r.nominees || [])];
  const nextIdx = (r.voteTurnIndex || 0) + 1;
  if (nextIdx < (r.voteQueue || []).length) {
    await putBunkerRoom({ ...r, nominees: nextNominees, voteTurnIndex: nextIdx });
    return;
  }
  const immuneIds = new Set((r.activeEffects || []).filter((e) => e.effectKey === "immunity").map((e) => e.actorId));
  const finalNominees = nextNominees.length
    ? nextNominees
    : Object.values(r.players || {}).filter((p) => !p.isSpectatorMod && p.alive && !immuneIds.has(p.id)).map((p) => p.id);
  await putBunkerRoom({
    ...r,
    phase: "VOTING",
    nominees: finalNominees,
    voteTurnIndex: 0,
    votes: {},
    lastVoteTally: {},
    banner: "Голосование по очереди! Выберите, кто покинет очередь в бункер.",
  });
}

async function bunkerCastVote(targetId) {
  const r = bunkerState.room;
  const me = r?.players?.[bunkerState.myPlayerId];
  if (!r || !me || r.phase !== "VOTING") return;
  if ((r.voteQueue || [])[r.voteTurnIndex] !== me.id) return;
  if (!canPlayerVoteNow(r, me)) return;
  const nextVotes = { ...(r.votes || {}), [me.id]: targetId };
  const nextIdx = (r.voteTurnIndex || 0) + 1;
  const updated = { ...r, votes: nextVotes, voteTurnIndex: nextIdx };
  if (nextIdx >= (r.voteQueue || []).length) {
    await resolveBunkerVotes(updated);
  } else {
    await putBunkerRoom(updated);
  }
}

function computeLiveVoteCounts(r) {
  const fx = r.activeEffects || [];
  const immuneIds = new Set(fx.filter((e) => e.effectKey === "immunity").map((e) => e.actorId));
  const retaliators = new Set(fx.filter((e) => e.effectKey === "retaliation").map((e) => e.actorId));
  const counts = {};
  (r.nominees || []).forEach((id) => { counts[id] = 0; });
  Object.entries(r.votes || {}).forEach(([voterId, targetId]) => {
    const voter = r.players?.[voterId];
    if (!voter || !canPlayerVoteNow(r, voter) || immuneIds.has(targetId)) return;
    const w = voteWeightFor(r, voter);
    counts[targetId] = (counts[targetId] || 0) + w;
    if (retaliators.has(targetId) && !immuneIds.has(voterId)) {
      counts[voterId] = (counts[voterId] || 0) + 1;
    }
  });
  return counts;
}

async function resolveBunkerVotes(r) {
  const fx = r.activeEffects || [];
  const counts = computeLiveVoteCounts(r);
  const entries = Object.entries(counts).filter(([, v]) => v > 0);
  if (!entries.length) {
    await advanceToNextRoundOrFinale(r);
    return;
  }
  const maxV = Math.max(...entries.map(([, v]) => v));
  const leaders = entries.filter(([, v]) => v === maxV).map(([id]) => id);

  if (leaders.length > 1) {
    const tieSurvives = fx.some((e) => e.effectKey === "tie_survives") && r.roundNumber < r.maxRounds;
    if (tieSurvives) {
      await advanceToNextRoundOrFinale({ ...r, lastVoteTally: counts, banner: "Ничья + карта «Тихий час» - никто не выбывает!" });
      return;
    }
    const names = leaders.map((id) => r.players?.[id]?.name || "?").join(", ");
    await putBunkerRoom({
      ...r,
      phase: "VOTE_TIE",
      tieCandidates: leaders,
      lastVoteTally: counts,
      banner: `Ничья по голосам (${names} - по 👍 ${maxV}). Ведущий запускает переголосование.`,
    });
    return;
  }

  const exiledId = leaders[0];
  const exiled = r.players[exiledId];
  const nextPlayers = {
    ...r.players,
    [exiledId]: { ...exiled, alive: false, exiledRound: Number(r.roundNumber || 1) },
  };
  const exDone = (r.exilesDoneThisRound || 0) + 1;
  await putBunkerRoom({
    ...r,
    phase: "EXILE_CHOICE",
    players: nextPlayers,
    exilesDoneThisRound: exDone,
    exiledPlayerId: exiledId,
    lastVoteTally: counts,
    votes: {},
    tieCandidates: [],
    banner: `❌ По итогам голосования изгнан(а) ${exiled.name} (👍 ${maxV})!`,
  });
}

function getTieDiceConfig(cands) {
  const n = (cands || []).length;
  const sides = n === 2 || n === 3 || n === 6 ? 6 : 20;
  const per = Math.max(1, Math.floor(sides / Math.max(1, n)));
  const maxRoll = Math.min(sides, per * n);
  const ranges = (cands || []).map((id, i) => {
    const from = i * per + 1;
    const to = Math.min(sides, (i + 1) * per);
    const label = from === to ? `${from}` : `${from}-${to}`;
    return { id, from, to, label };
  });
  return { sides, per, maxRoll, ranges };
}

function triggerBunkerDiceAnimation(ev) {
  if (!ev) return;
  bunkerState.activeDiceEvent = ev;
  if (_bkDiceClearTimer) clearTimeout(_bkDiceClearTimer);
  _bkDiceClearTimer = setTimeout(() => {
    if (bunkerState.activeDiceEvent?.ts === ev.ts) {
      bunkerState.activeDiceEvent = null;
    }
  }, 5400);

  deps?.playBunkerDrum?.();

  // Прозрачный 3D-кубик Three.js (D6 / D20) падает прямо НА реальный игровой стол с картами!
  closeStandalone3DDicePopup();
  if (!window.Variety3D || typeof window.Variety3D.mountDicePopup3D !== "function") return;

  const tableEl = document.querySelector(".bunker-table-wrap");
  const overlay = document.createElement("div");
  overlay.id = "bunker-dice-overlay";
  if (tableEl) {
    overlay.className = "bunker-table-dice-overlay";
    tableEl.appendChild(overlay);
    requestAnimationFrame(() => {
      try {
        tableEl.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch {}
    });
  } else {
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:9999;pointer-events:none;background:transparent;";
    document.body.appendChild(overlay);
  }
  _bkDiceOverlayEl = overlay;

  _bkDicePopupInst = window.Variety3D.mountDicePopup3D(overlay, ev, (payload) => {
    if (!payload) return;
    if (payload.kind === "diceBounce") {
      deps?.vibrateRoundStart?.();
      deps?.playDiceBounce?.(payload.bounce || 1);
    } else if (payload.kind === "diceDone") {
      closeStandalone3DDicePopup();
    }
  });

  setTimeout(() => {
    if (_bkDiceOverlayEl === overlay) {
      closeStandalone3DDicePopup();
    }
  }, 5400);
}

async function bunkerRollTieDice() {
  const r = bunkerState.room;
  if (!r || r.moderatorId !== bunkerState.myPlayerId || r.phase !== "VOTE_TIE") return;
  if (bunkerState.rollingDice || (r.diceEvent?.ts && Date.now() - r.diceEvent.ts < 3500)) return;
  const cands = (r.tieCandidates || []).filter((id) => r.players?.[id]?.alive);
  if (cands.length < 2) return;
  bunkerState.rollingDice = true;
  const cfg = getTieDiceConfig(cands);
  const result = 1 + Math.floor(Math.random() * cfg.maxRoll);
  const matched = cfg.ranges.find((rng) => result >= rng.from && result <= rng.to) || cfg.ranges[0];
  const exiledId = matched.id;
  const exiledName = r.players?.[exiledId]?.name || "?";
  const diceEvent = {
    ts: Date.now(),
    sides: cfg.sides,
    result,
    exiledId,
    exiledName,
    candidates: cands,
  };
  await putBunkerRoom({
    ...r,
    diceEvent,
    banner: `🎲 Ведущий бросает кубик D${cfg.sides} на стол...`,
  });
  // После завершения анимации физики (~2.9с) переходим к выбору изгнанного (показать/скрыть карты)
  setTimeout(async () => {
    bunkerState.rollingDice = false;
    const cur = bunkerState.room;
    if (!cur || cur.code !== r.code || cur.phase !== "VOTE_TIE") return;
    if (cur.diceEvent?.ts !== diceEvent.ts) return;
    const exiled = cur.players?.[exiledId];
    if (!exiled) return;
    const nextPlayers = {
      ...cur.players,
      [exiledId]: { ...exiled, alive: false, exiledRound: Number(cur.roundNumber || 1) },
    };
    await putBunkerRoom({
      ...cur,
      phase: "EXILE_CHOICE",
      players: nextPlayers,
      exilesDoneThisRound: (cur.exilesDoneThisRound || 0) + 1,
      exiledPlayerId: exiledId,
      votes: {},
      tieCandidates: [],
      banner: `🎲 На кубике D${cfg.sides} выпало ${result} - изгнан(а) ${exiledName}!`,
    });
  }, 2900);
}

async function bunkerRespondExileReveal(showCards) {
  const r = bunkerState.room;
  const meId = bunkerState.myPlayerId;
  if (!r || r.phase !== "EXILE_CHOICE") return;
  if (meId !== r.exiledPlayerId && meId !== r.moderatorId) return;
  const exiled = r.players?.[r.exiledPlayerId];
  let nextPlayers = { ...(r.players || {}) };
  if (showCards && exiled) {
    nextPlayers[exiled.id] = {
      ...exiled,
      cards: (exiled.cards || []).map((c) => ({ ...c, revealed: true })),
    };
  }
  const aliveList = Object.values(nextPlayers).filter((p) => !p.isSpectatorMod && p.alive);
  const nextRoom = {
    ...r,
    players: nextPlayers,
    exiledPlayerId: "",
    banner: showCards
      ? `👁 ${exiled?.name || "Игрок"} открыл(а) все оставшиеся карты!`
      : `🔒 ${exiled?.name || "Игрок"} оставил(а) карты закрытыми.`,
  };
  if (aliveList.length <= r.seatsInBunker) {
    await advanceToNextRoundOrFinale(nextRoom);
  } else if (r.exilesDoneThisRound < r.exilesThisRound) {
    const { queue } = buildVoteQueueWithFallback(nextRoom, aliveList);
    await putBunkerRoom({
      ...nextRoom,
      phase: "NOMINATION",
      nominees: [],
      voteQueue: queue,
      voteTurnIndex: 0,
      votes: {},
      lastVoteTally: {},
      banner: "Следующее изгнание в этом раунде! Игроки выставляют кандидатов.",
    });
  } else {
    await advanceToNextRoundOrFinale(nextRoom);
  }
}

function isSpecialUsableNow(room, sp, myId = bunkerState.myPlayerId) {
  if (!room || !sp || sp.used) return false;
  if (room.phase !== "TURNS") return false;
  const activeId = (room.turnOrder || [])[room.turnIndex];
  if (!activeId || activeId !== myId) return false;
  if (sp.timing === "before_vote") {
    const aliveCount = Object.values(room.players || {}).filter((p) => !p.isSpectatorMod && p.alive).length;
    const hasVoteThisRound = (room.exilesThisRound || 0) > 0 || (room.roundNumber >= room.maxRounds && aliveCount > room.seatsInBunker);
    if (!hasVoteThisRound) return false;
  }
  if ((sp.effectKey === "cancel_vote" || sp.effectKey === "tie_survives") && room.roundNumber >= room.maxRounds) {
    return false;
  }
  return true;
}

async function bunkerUseSpecial(specialIdx) {
  const r = bunkerState.room;
  const me = r?.players?.[bunkerState.myPlayerId];
  if (!r || !me || !me.alive) return;
  const sp = (me.specials || [])[specialIdx];
  if (!isSpecialUsableNow(r, sp)) return;

  const db = await loadBunkerCardsDb();
  let nextPlayers = { ...r.players };
  let nextEffects = [...(r.activeEffects || [])];
  let nextSeats = r.seatsInBunker;
  let nextBunkerCards = [...(r.bunkerCards || [])];
  let banner = `⚡ ${me.name} применил(а) Особое условие: «${sp.title}»!`;

  const mySpecials = (me.specials || []).map((s, i) => (i === specialIdx ? { ...s, used: true } : s));
  let myCards = [...(me.cards || [])];
  const aliveOthers = Object.values(nextPlayers).filter((p) => !p.isSpectatorMod && p.alive && p.id !== me.id);

  switch (sp.effectKey) {
    case "retaliation":
    case "only_males_vote":
    case "only_females_vote":
    case "female_double_vote":
    case "male_double_vote":
    case "double_my_vote":
    case "immunity":
    case "cancel_vote":
    case "tie_survives":
      nextEffects.push({ effectKey: sp.effectKey, actorId: me.id, actorName: me.name, title: sp.title, emoji: sp.emoji, desc: sp.desc, round: r.roundNumber });
      break;
    case "heal_self":
      myCards = myCards.map((c) =>
        c.slot === "health"
          ? { ...c, id: "hl_perfect", emoji: "💚", title: `${formatYears(c.age || 28)} - Идеально здоров`, desc: "Вылечено Чудо-сывороткой!", art: "pulse", stats: { phys: 6, longterm: 4 }, tags: ["healthy"], fertile: true, kind: "good" }
          : c
      );
      break;
    case "cure_phobia":
      myCards = myCards.map((c) =>
        c.slot === "phobia" ? { ...c, id: "ph_none", emoji: "😎", title: "Нет фобий", desc: "Страхи сняты сеансом гипноза!", art: "shield", stats: { psych: 3 }, tags: ["calm"] } : c
      );
      break;
    case "rejuvenate": {
      const raceCard = myCards.find((c) => c.slot === "race") || {};
      const canHaveKids = raceCard.gender !== "none";
      myCards = myCards.map((c) => {
        if (c.slot !== "health") return c;
        const curAge = c.age || 36;
        const newAge = Math.min(curAge, Math.max(18, Math.floor(curAge / 2)));
        const suffix = String(c.title || "").split(" - ").slice(1).join(" - ") || "Здоров";
        const isInfertileCond = /бесплод/i.test(suffix);
        return { ...c, age: newAge, fertile: canHaveKids && !isInfertileCond, title: `${formatYears(newAge)} - ${suffix}` };
      });
      break;
    }
    case "reroll_profession": {
      const curTitle = (myCards.find((c) => c.slot === "profession") || {}).title;
      const base = filterByPacks(db.professions, r.selectedPacks);
      const pool = base.filter((p) => p.title !== curTitle);
      const np = pickRandom(pool.length ? pool : base);
      myCards = myCards.map((c) => (c.slot === "profession" ? { ...c, id: np.id || "", emoji: np.emoji, title: np.title, desc: np.desc, art: np.art || "", pack: np.pack || "classic", stats: np.stats || {}, tags: np.tags || [] } : c));
      break;
    }
    case "reroll_character": {
      const curTitle = (myCards.find((c) => c.slot === "character") || {}).title;
      const base = filterByPacks(db.characters, r.selectedPacks);
      const pool = base.filter((ch) => ch.title !== curTitle);
      const nc = pickRandom(pool.length ? pool : base);
      myCards = myCards.map((c) => (c.slot === "character" ? { ...c, id: nc.id || "", emoji: nc.emoji, title: nc.title, desc: nc.desc, art: nc.art || "", pack: nc.pack || "classic", stats: nc.stats || {}, tags: nc.tags || [] } : c));
      break;
    }
    case "reroll_luggage": {
      const curTitle = (myCards.find((c) => c.slot === "luggage") || {}).title;
      const base = filterByPacks(db.luggage, r.selectedPacks);
      const pool = base.filter((x) => x.title !== curTitle);
      const nl = pickRandom(pool.length ? pool : base);
      myCards = myCards.map((c) => (c.slot === "luggage" ? { ...c, id: nl.id || "", emoji: nl.emoji, title: nl.title, desc: nl.desc, art: nl.art || "", pack: nl.pack || "classic", stats: nl.stats || {}, tags: nl.tags || [] } : c));
      break;
    }
    case "reroll_hobby": {
      const curTitle = (myCards.find((c) => c.slot === "hobby") || {}).title;
      const base = filterByPacks(db.hobbies, r.selectedPacks);
      const pool = base.filter((x) => x.title !== curTitle);
      const nh = pickRandom(pool.length ? pool : base);
      myCards = myCards.map((c) => (c.slot === "hobby" ? { ...c, id: nh.id || "", emoji: nh.emoji, title: nh.title, desc: nh.desc, art: nh.art || "", pack: nh.pack || "classic", stats: nh.stats || {}, tags: nh.tags || [] } : c));
      break;
    }
    case "reroll_fact": {
      const curTitle = (myCards.find((c) => c.slot === "fact") || {}).title;
      const base = filterByPacks(db.facts, r.selectedPacks);
      const pool = base.filter((x) => x.title !== curTitle);
      const nf = pickRandom(pool.length ? pool : base);
      myCards = myCards.map((c) => (c.slot === "fact" ? { ...c, id: nf.id || "", emoji: nf.emoji, title: nf.title, desc: nf.desc, art: nf.art || "", pack: nf.pack || "classic", stats: nf.stats || {}, tags: nf.tags || [] } : c));
      break;
    }
    case "reroll_health": {
      const curCard = myCards.find((c) => c.slot === "health") || {};
      const raceCard = myCards.find((c) => c.slot === "race") || {};
      const maxFertileAge = Math.round((raceCard.lifespanMax || 80) * 0.82);
      const curSuffix = String(curCard.title || "").split(" - ").slice(1).join(" - ");
      const base = filterByPacks(db.health, r.selectedPacks);
      const pool = base.filter((h) => h.title !== curSuffix);
      const nh = pickRandom(pool.length ? pool : base);
      const age = curCard.age || 28;
      myCards = myCards.map((c) =>
        c.slot === "health"
          ? { ...c, id: nh.id || "", emoji: nh.emoji, title: `${formatYears(age)} - ${nh.title}`, desc: nh.desc, art: nh.art || "", pack: nh.pack || "classic", stats: nh.stats || {}, tags: nh.tags || [], fertile: raceCard.gender !== "none" && nh.fertile !== false && age <= maxFertileAge, kind: nh.kind || "neutral" }
          : c
      );
      break;
    }
    case "swap_luggage":
    case "swap_health":
    case "swap_profession":
    case "swap_hobby":
    case "swap_phobia":
    case "swap_character":
    case "swap_fact":
    case "swap_race": {
      const slot = sp.effectKey.replace("swap_", "");
      if (aliveOthers.length) {
        const target = pickRandom(aliveOthers);
        const myC = myCards.find((c) => c.slot === slot);
        const tgC = (target.cards || []).find((c) => c.slot === slot);
        if (myC && tgC) {
          myCards = myCards.map((c) => (c.slot === slot ? { ...tgC, revealed: myC.revealed } : c));
          nextPlayers[target.id] = {
            ...target,
            cards: (target.cards || []).map((c) => (c.slot === slot ? { ...myC, revealed: tgC.revealed } : c)),
          };
          banner = `⚡ ${me.name} обменялся картой с игроком ${target.name} («${sp.title}»)!`;
        }
      }
      break;
    }
    case "steal_luggage": {
      if (aliveOthers.length) {
        const withBag = aliveOthers.filter((p) => {
          const lc = (p.cards || []).find((c) => c.slot === "luggage");
          return lc && lc.title !== "Пустой рюкзак";
        });
        const target = pickRandom(withBag.length ? withBag : aliveOthers);
        const tgBag = (target.cards || []).find((c) => c.slot === "luggage");
        if (tgBag) {
          myCards = myCards.map((c) => (c.slot === "luggage" ? { ...c, emoji: tgBag.emoji, title: tgBag.title, desc: tgBag.desc } : c));
          nextPlayers[target.id] = {
            ...target,
            cards: (target.cards || []).map((c) =>
              c.slot === "luggage" ? { ...c, emoji: "🕳️", title: "Пустой рюкзак", desc: "Багаж был конфискован другим игроком!" } : c
            ),
          };
          banner = `⚡ ${me.name} забрал(а) багаж у игрока ${target.name} («${sp.title}»)!`;
        }
      }
      break;
    }
    case "force_reveal": {
      if (aliveOthers.length) {
        const target = pickRandom(aliveOthers);
        // В 1-м раунде не открываем Профессию у игрока, который ещё не сходил, чтобы не сломать его ход
        const hidden = (target.cards || []).filter(
          (c) => !c.revealed && !(r.roundNumber === 1 && !target.revealedThisRound && c.slot === "profession")
        );
        if (hidden.length) {
          const pick = pickRandom(hidden);
          nextPlayers[target.id] = {
            ...target,
            cards: (target.cards || []).map((c) => (c.slot === pick.slot ? { ...c, revealed: true } : c)),
          };
          banner = `⚡ Допрос! ${target.name} вынужден(а) открыть карту: ${pick.emoji} ${pick.title}!`;
        }
      }
      break;
    }
    case "reveal_all_luggage":
    case "reveal_all_health":
    case "reveal_all_phobias":
    case "reveal_all_races": {
      const slotMap = {
        reveal_all_luggage: "luggage",
        reveal_all_health: "health",
        reveal_all_phobias: "phobia",
        reveal_all_races: "race",
      };
      const slot = slotMap[sp.effectKey];
      Object.entries(nextPlayers).forEach(([id, p]) => {
        if (!p.isSpectatorMod && p.alive) {
          nextPlayers[id] = { ...p, cards: (p.cards || []).map((c) => (c.slot === slot ? { ...c, revealed: true } : c)) };
        }
      });
      myCards = myCards.map((c) => (c.slot === slot ? { ...c, revealed: true } : c));
      break;
    }
    case "extra_seat":
      nextSeats += 1;
      break;
    case "reduce_seat":
      nextSeats = Math.max(2, nextSeats - 1);
      break;
    case "add_good_bunker": {
      const existingIds = new Set(nextBunkerCards.map((c) => c.id));
      const pool = db.bunkerCards.filter((c) => c.kind === "good" && !existingIds.has(c.id));
      if (pool.length) {
        const bonus = pickRandom(pool);
        nextBunkerCards.push({ ...bonus, revealed: true, roundUnlock: r.roundNumber });
      }
      break;
    }
    case "add_bad_bunker": {
      const existingIds = new Set(nextBunkerCards.map((c) => c.id));
      const pool = db.bunkerCards.filter((c) => c.kind === "bad" && !existingIds.has(c.id));
      if (pool.length) {
        const defect = pickRandom(pool);
        nextBunkerCards.push({ ...defect, revealed: true, roundUnlock: r.roundNumber });
        banner = `⚡ В бункере обнаружена новая проблема: ${defect.emoji} ${defect.title}!`;
      }
      break;
    }
    case "destroy_bad_bunker": {
      let badIdx = nextBunkerCards.findIndex((c) => c.revealed && c.kind === "bad");
      if (badIdx < 0) badIdx = nextBunkerCards.findIndex((c) => c.kind === "bad");
      if (badIdx >= 0) {
        const old = nextBunkerCards[badIdx];
        nextBunkerCards[badIdx] = {
          ...old,
          kind: "good",
          emoji: "🔧",
          title: "Отремонтировано",
          desc: `Проблема «${old.title}» полностью устранена картой «${sp.title}»!`,
        };
        banner = `⚡ ${me.name} устранил(а) поломку бункера («${old.title}»)!`;
      }
      break;
    }
  }

  nextPlayers[me.id] = { ...me, cards: myCards, specials: mySpecials };
  incrementAchievement("bunker_specials", 1);
  await putBunkerRoom({
    ...r,
    players: nextPlayers,
    activeEffects: nextEffects,
    seatsInBunker: nextSeats,
    bunkerCards: nextBunkerCards,
    lastSpecialEvent: {
      id: sp.id,
      actorName: me.name,
      title: sp.title,
      emoji: sp.emoji,
      desc: sp.desc,
      ts: Date.now(),
    },
    banner,
  });
}

let _bkReactExpireTimer = null;
let _bkReactAchCount = 0;
let _bkReactAchTimer = null;

function buildActiveReactionsMap(room) {
  const out = {};
  const now = Date.now();
  Object.entries(room?.reactions || {}).forEach(([pid, rec]) => {
    if (rec && rec.emoji && now - Number(rec.ts || 0) < 4600) {
      out[pid] = rec.emoji;
    }
  });
  return out;
}

function patchBunkerReactionsFast(room) {
  const activeMap = buildActiveReactionsMap(room);
  // 1) Мгновенное обновление в 2D-таблице (без полной перерисовки DOM!)
  document.querySelectorAll("[data-seat-id]").forEach((seatEl) => {
    const pid = seatEl.dataset.seatId;
    const avWrap = seatEl.querySelector(".bunker-seat-av-wrap, .bunker-cseat-av-wrap");
    if (!avWrap) return;
    const em = activeMap[pid] || "";
    let bubble = avWrap.querySelector(".bunker-react-bubble");
    if (em) {
      if (!bubble) {
        bubble = document.createElement("div");
        bubble.className = "bunker-react-bubble";
        avWrap.insertBefore(bubble, avWrap.firstChild);
      }
      if (bubble.textContent !== em) {
        bubble.textContent = em;
      }
      // Перезапуск короткой анимации появления без layout thrash
      bubble.style.animation = "none";
      void bubble.offsetWidth;
      bubble.style.animation = "";
    } else if (bubble) {
      bubble.remove();
    }
  });
  // 2) Одноразовый таймер авто-скрытия истёкших смайликов
  if (_bkReactExpireTimer) clearTimeout(_bkReactExpireTimer);
  if (Object.keys(activeMap).length > 0) {
    _bkReactExpireTimer = setTimeout(() => {
      if (bunkerState.room) patchBunkerReactionsFast(bunkerState.room);
    }, 1600);
  }
}

async function bunkerSendReaction(emoji) {
  const r = bunkerState.room;
  const pid = bunkerState.myPlayerId;
  if (!r || !pid || !emoji) return;
  const now = Date.now();
  if (bunkerState.lastReactSent && now - bunkerState.lastReactSent < 450) return;
  bunkerState.lastReactSent = now;
  const payload = { emoji, ts: now };
  bunkerState.room = { ...r, reactions: { ...(r.reactions || {}), [pid]: payload } };
  deps?.playUiDrop?.();
  patchBunkerReactionsFast(bunkerState.room);
  _bkReactAchCount += 1;
  if (!_bkReactAchTimer) {
    _bkReactAchTimer = setTimeout(() => {
      const cnt = _bkReactAchCount;
      _bkReactAchCount = 0;
      _bkReactAchTimer = null;
      if (cnt > 0) incrementAchievement("bunker_reactions", cnt);
    }, 4500);
  }
  try {
    await fbReq("PUT", `/rooms/bunker_${r.code}/reactions/${pid}.json`, payload);
  } catch {}
}

// ===== Модалка просмотра карт игрока за столом =====
function openPlayerCardsModal(player, revealAllForSpectator = false) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot || !player) return;
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  const cards = player.cards || [];
  modal.innerHTML = `
    <div class="modal-card" style="max-height:84vh;overflow-y:auto;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
        <img src="${avatarImgSrc(player)}" class="profile-avatar-sm" style="width:46px;height:46px;${player.alive ? "" : "filter:grayscale(1);opacity:0.6;"}" alt="" />
        <div>
          <div style="font-size:18px;font-weight:900;color:var(--gold);">${esc(player.name)}</div>
          <div style="font-size:12px;color:${player.alive ? "#4ade80" : "#ff8a80"};font-weight:700;">
            ${player.isSpectatorMod ? "🎩 Ведущий" : player.alive ? "✓ В очереди в бункер" : "✕ Изгнан"}
          </div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${cards
          .map((c) => {
            const meta = BUNKER_SLOT_META.find((m) => m.key === c.slot) || BUNKER_SLOT_META[0];
            if (!c.revealed && !revealAllForSpectator) {
              return `<div style="padding:9px 12px;border-radius:12px;background:rgba(255,255,255,0.03);border:1px solid var(--subtle-border);color:var(--text-muted);font-size:13px;">🔒 ${meta.emoji} ${meta.label} - скрыто</div>`;
            }
            const hiddenTag = !c.revealed ? `<span style="font-size:10px;color:var(--text-muted);margin-left:6px;">(скрыто от игроков)</span>` : "";
            return `
              <div style="display:flex;gap:10px;align-items:stretch;padding:9px 10px;border-radius:14px;background:${meta.bg};border:1.5px solid ${meta.color}88;${!c.revealed ? "opacity:0.86;" : ""}">
                <div style="width:76px;flex-shrink:0;">
                  ${renderBunkerTraitFaceHtml(c, c.slot, { mini: true })}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:10.5px;font-weight:800;color:${meta.color};text-transform:uppercase;">${meta.emoji} ${meta.label}${hiddenTag}</div>
                  <div style="font-size:14.5px;font-weight:800;color:#f6f6f9;margin-top:2px;">${esc(c.title)}</div>
                  <div style="font-size:12px;color:#cbd5e1;margin-top:4px;line-height:1.4;">${esc(c.desc)}</div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
      <button class="btn-outline" id="bk-pmodal-close" style="margin-top:14px;">Закрыть</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#bk-pmodal-close").onclick = () => modal.remove();
  overlayRoot.appendChild(modal);
}

// ===== Полноэкранный просмотр карты (при удержании пальца / клике на катастрофу/бункер/колоду) =====
function showFullCardPreview(card, accentColor, subtitle, actionHtml = "", onAction = null, visualKind = "") {
  let el = document.getElementById("bunker-card-preview-overlay");
  if (!el) {
    el = document.createElement("div");
    el.id = "bunker-card-preview-overlay";
    el.className = "bunker-preview-backdrop";
    document.body.appendChild(el);
  }
  const slotKey = visualKind || card?.slot || "";
  const packMeta = BUNKER_PACK_BADGES[card?.pack || "classic"] || BUNKER_PACK_BADGES.classic;
  let visualHtml = "";
  if (slotKey === "catastrophe" || slotKey === "finding" || slotKey === "threat") {
    visualHtml = `<div style="max-width:250px;margin:0 auto 12px;">${renderBunkerEventCardHtml(card, slotKey, { revealed: true })}</div>`;
  } else if (slotKey) {
    visualHtml = `<div class="bk-preview-poster-wrap">${renderBunkerTraitFaceHtml(card, slotKey)}</div>`;
  } else {
    visualHtml = `<div style="font-size:52px;margin:10px 0 6px;">${card?.emoji || "🃏"}</div>`;
  }
  const extraLife = card?.lifespanMax
    ? `<div style="margin-top:6px;font-size:12px;color:${accentColor};font-weight:800;">⏳ Возраст: ${card.lifespanMin}-${formatYears(card.lifespanMax)} • Пол: ${(card.allowedGenders || []).includes("both") ? "Оба пола (гермафродит)" : (card.allowedGenders || []).includes("none") ? "Бесполый" : "Мужской / Женский"}</div>`
    : "";
  el.innerHTML = `
    <div class="bunker-preview-card" style="border-color:${accentColor};max-height:88vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-size:11px;font-weight:900;letter-spacing:1.1px;color:${accentColor};text-transform:uppercase;">${esc(subtitle)}</span>
        <span class="pill" style="font-size:10px;padding:2px 7px;color:${packMeta.color};border-color:${packMeta.color};">${packMeta.emoji} ${esc(packMeta.title)}</span>
      </div>
      ${visualHtml}
      <div style="font-size:19px;font-weight:900;color:var(--text);">${esc(card?.title || "")}</div>
      ${card?.duration ? `<div style="margin-top:6px;"><span class="pill" style="color:${accentColor};border-color:${accentColor};">${esc(card.duration)}</span></div>` : ""}
      ${extraLife}
      <div style="font-size:13.5px;color:var(--text-sec);line-height:1.5;margin-top:10px;text-align:left;white-space:pre-line;">${esc(card?.desc || "")}</div>
      ${actionHtml}
    </div>
  `;
  if (onAction) {
    el.onclick = (e) => { if (e.target === el) hideFullCardPreview(); };
    onAction(el);
  }
}

function hideFullCardPreview() {
  const el = document.getElementById("bunker-card-preview-overlay");
  if (el) el.remove();
}

// ===== ЭКРАН 1: ХАБ БУНКЕРА =====
export function renderBunkerHub(appEl) {
  const user = getCurrentUser();
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="bk-hub-back">←</button>
        <div>
          <div class="topbar-sub">Онлайн по коду • от 6 игроков</div>
          <div class="topbar-title">☢️ Бункер</div>
        </div>
      </div>

      ${bunkerState.error ? `<div class="glass-card" style="border-color:rgba(229,57,53,0.6);color:#ff8a80;font-weight:700;">${esc(bunkerState.error)}</div>` : ""}

      ${
        !user
          ? `
            <div class="glass-card gold" style="text-align:center;">
              <div style="font-size:17px;font-weight:900;color:var(--gold);">👤 Войдите в аккаунт</div>
              <div style="font-size:13.5px;color:var(--text-sec);margin:8px 0 14px;">Для игры в Бункер, аватарок за столом, статистики и приглашений нужен профиль.</div>
              <button class="btn-gold" id="bk-open-profile">👤 Войти / Создать аккаунт</button>
            </div>
          `
          : `
            <div class="glass-card gold clickable" id="bk-profile-card" style="padding:14px 16px;">
              <div class="row-between">
                <div style="display:flex;align-items:center;gap:12px;">
                  <img src="${avatarImgSrc(user)}" class="profile-avatar-sm" alt="" />
                  <div>
                    <div style="font-weight:800;font-size:16px;color:var(--gold);">${esc(user.nick)}</div>
                    <div style="font-size:12px;color:var(--text-sec);">ID: ${esc(user.id)}</div>
                  </div>
                </div>
                <span class="pill" style="font-size:11px;">Профиль ›</span>
              </div>
            </div>

            <p class="eyebrow" style="margin-top:10px;">Выберите действие</p>

            <button class="btn-gold" id="bk-create" ${bunkerState.loading ? "disabled" : ""}>
              ${bunkerState.loading ? "Загрузка..." : "＋ Создать комнату"}
            </button>

            <button class="btn-outline" id="bk-public-rooms" style="border-color:rgba(74,222,128,0.55);color:#4ade80;">
              🌐 Публичные комнаты
            </button>

            <fieldset class="join-code-fieldset">
              <legend class="join-code-legend">Вход по коду</legend>
              <div class="code-input-row">
                <input class="input code-input" id="bk-join-code" maxlength="8" placeholder="A1B2C3" value="${esc(bunkerState.joinCode)}" />
                <button type="button" class="paste-code-btn" id="bk-paste-code"><span>📋</span><span>Вставить</span></button>
              </div>
              <div class="code-err-hint" id="bk-code-err">Введите код комнаты (например, A1B2C3)</div>
              <button class="btn-gold" id="bk-join-btn" style="margin-top:12px;" ${bunkerState.loading ? "disabled" : ""}>🔑 Войти в комнату</button>
            </fieldset>
          `
      }

      <button class="btn-outline" id="bk-open-cards">🃏 Список всех карточек Бункера (501 • 4 сборника)</button>
      <button class="btn-outline" id="bk-open-rules">📖 Правила Бункера</button>
    </div>
  `;

  document.getElementById("bk-hub-back").onclick = () => { bunkerState.error = ""; deps?.setRoute?.("games"); deps?.render?.(); };
  document.getElementById("bk-open-cards").onclick = async () => { await loadBunkerCardsDb(); deps?.setRoute?.("bunker_cards"); deps?.render?.(); };
  document.getElementById("bk-open-rules").onclick = () => { deps?.setRoute?.("bunker_rules"); deps?.render?.(); };

  const profBtn = document.getElementById("bk-open-profile") || document.getElementById("bk-profile-card");
  if (profBtn) profBtn.onclick = () => { deps?.setRoute?.("profile"); deps?.render?.(); };

  const createBtn = document.getElementById("bk-create");
  if (createBtn) createBtn.onclick = () => openRoomPrivacyChoiceModal((isPub) => bunkerCreateRoom(isPub));
  const bkPubBtn = document.getElementById("bk-public-rooms");
  if (bkPubBtn) bkPubBtn.onclick = () => openPublicRoomsModal("bunker", (code) => bunkerJoinByCode(code));

  const codeInp = document.getElementById("bk-join-code");
  const bkErr = document.getElementById("bk-code-err");
  if (codeInp) codeInp.oninput = (e) => {
    bunkerState.joinCode = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
    codeInp.value = bunkerState.joinCode;
    codeInp.classList.remove("code-input-err");
    codeInp.placeholder = "A1B2C3";
    bkErr?.classList.remove("show");
  };
  const pasteBtn = document.getElementById("bk-paste-code");
  if (pasteBtn) {
    pasteBtn.onclick = async () => {
      const raw = await readClipboardSafe();
      const txt = raw.trim().replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8);
      if (txt) {
        bunkerState.joinCode = txt;
        if (codeInp) { codeInp.value = txt; codeInp.classList.remove("code-input-err"); }
        bkErr?.classList.remove("show");
        showTopToast("Код вставлен!", "emerald");
      } else {
        showTopToast("Буфер обмена пуст", "crimson");
      }
    };
  }
  const joinBtn = document.getElementById("bk-join-btn");
  if (joinBtn) joinBtn.onclick = () => {
    if (bunkerState.joinCode.trim().length < 4) {
      codeInp?.classList.add("code-input-err");
      if (codeInp) codeInp.placeholder = "Введите код";
      bkErr?.classList.add("show");
      joinBtn.classList.remove("code-shake");
      void joinBtn.offsetWidth;
      joinBtn.classList.add("code-shake");
      codeInp?.focus();
      return;
    }
    bunkerJoinByCode(bunkerState.joinCode);
  };
}

// ===== ЭКРАН 2: СПИСОК КАРТОЧЕК БУНКЕРА (СБОРНИКИ КАК В HEARTHSTONE + КАТЕГОРИИ) =====
function getDeckTabRawList(db, tabKey) {
  if (tabKey === "bunkerFindings") return (db.bunkerCards || []).filter((c) => c.kind !== "bad");
  if (tabKey === "bunkerThreats") return (db.bunkerCards || []).filter((c) => c.kind === "bad");
  return db[tabKey] || [];
}

export function renderBunkerCards(appEl) {
  const db = bunkerState.cardsDb;
  if (!db) {
    loadBunkerCardsDb().then(() => deps?.render?.());
    appEl.innerHTML = `<div class="screen"><div style="text-align:center;padding:40px;color:var(--text-sec);">Загрузка колоды Бункера...</div></div>`;
    return;
  }
  const activeTab = BUNKER_DECK_TABS.find((t) => t.key === bunkerState.deckTab) || BUNKER_DECK_TABS[0];
  const activePack = bunkerState.deckPack || "all";
  const tabRaw = getDeckTabRawList(db, activeTab.key);
  const packFiltered = activePack === "all" ? tabRaw : tabRaw.filter((c) => (c.pack || "classic") === activePack);
  const q = bunkerState.deckSearch.trim().toLowerCase();
  const list = q ? packFiltered.filter((c) => `${c.title} ${c.desc}`.toLowerCase().includes(q)) : packFiltered;

  const packChips = [
    { id: "all", emoji: "📚", title: "Все сборники", color: "#e8c872" },
    ...ALL_PACK_IDS.map((id) => ({ id, ...BUNKER_PACK_BADGES[id] })),
  ];

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="bk-cards-back">←</button>
        <div>
          <div class="topbar-sub">Бункер 2.0 • ${list.length} из ${tabRaw.length} карт</div>
          <div class="topbar-title">🃏 Список карточек</div>
        </div>
      </div>

      <div style="font-size:11px;font-weight:800;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:4px;">Сборники (как в Hearthstone)</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        ${packChips
          .map(
            (pk) => `
          <button class="chip ${pk.id === activePack ? "active" : ""}" data-bk-pack="${pk.id}">
            ${pk.emoji} ${pk.title}
          </button>
        `
          )
          .join("")}
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        ${BUNKER_DECK_TABS.map((t) => {
          const base = getDeckTabRawList(db, t.key);
          const cnt = activePack === "all" ? base.length : base.filter((c) => (c.pack || "classic") === activePack).length;
          return `
            <button class="chip ${t.key === activeTab.key ? "active" : ""}" data-bk-tab="${t.key}">
              ${t.emoji} ${t.label} (${cnt})
            </button>
          `;
        }).join("")}
      </div>

      <input class="input" id="bk-cards-search" placeholder="Поиск по названию или описанию..." value="${esc(bunkerState.deckSearch)}" />

      ${
        list.length === 0
          ? `<div style="text-align:center;color:var(--text-muted);padding:24px;">В этом сборнике по выбранной категории карт нет</div>`
          : activeTab.slot === "catastrophe" || activeTab.slot === "finding" || activeTab.slot === "threat"
            ? `<div class="bk-deck-events-grid">
                ${list
                  .map(
                    (c, idx) => `
                  <div data-bk-deck-idx="${idx}">
                    ${renderBunkerEventCardHtml(c, activeTab.slot, { revealed: true, compact: false })}
                  </div>
                `
                  )
                  .join("")}
              </div>`
            : `<div class="bk-deck-poster-grid">
                ${list
                  .map(
                    (c, idx) => `
                  <div data-bk-deck-idx="${idx}" style="cursor:pointer;">
                    ${renderBunkerTraitFaceHtml(c, activeTab.slot)}
                  </div>
                `
                  )
                  .join("")}
              </div>`
      }
    </div>
  `;

  document.getElementById("bk-cards-back").onclick = () => { deps?.setRoute?.("bunker_hub"); deps?.render?.(); };
  appEl.querySelectorAll("[data-bk-pack]").forEach((btn) => {
    btn.onclick = () => { bunkerState.deckPack = btn.dataset.bkPack; deps?.render?.(); window.scrollTo({ top: 0, behavior: "instant" }); };
  });
  appEl.querySelectorAll("[data-bk-tab]").forEach((btn) => {
    btn.onclick = () => { bunkerState.deckTab = btn.dataset.bkTab; deps?.render?.(); window.scrollTo({ top: 0, behavior: "instant" }); };
  });
  appEl.querySelectorAll("[data-bk-deck-idx]").forEach((cardEl) => {
    cardEl.onclick = () => {
      const c = list[Number(cardEl.dataset.bkDeckIdx)];
      if (!c) return;
      showFullCardPreview(
        c,
        activeTab.color,
        `${activeTab.emoji} ${activeTab.label}`,
        `<button class="btn-outline" id="bk-prev-close" style="margin-top:14px;">Закрыть</button>`,
        (ov) => { ov.querySelector("#bk-prev-close").onclick = hideFullCardPreview; },
        activeTab.slot
      );
    };
  });
  const sInp = document.getElementById("bk-cards-search");
  if (sInp) {
    sInp.oninput = (e) => {
      bunkerState.deckSearch = e.target.value;
      const pos = e.target.selectionStart;
      deps?.render?.();
      const next = document.getElementById("bk-cards-search");
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
  }
}

// ===== ЭКРАН 3: ПРАВИЛА БУНКЕРА =====
export function renderBunkerRules(appEl) {
  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="bk-rules-back">←</button>
        <div>
          <div class="topbar-sub">Как играть в Бункер 2.0</div>
          <div class="topbar-title">📖 Правила Бункера</div>
        </div>
      </div>
      <div class="glass-card gold">
        <div style="font-weight:800;color:var(--gold);margin-bottom:6px;">☄️ Цель игры</div>
        <div style="font-size:13.5px;color:var(--text-sec);line-height:1.5;">
          Наступила глобальная катастрофа, и мест в бункере хватит лишь половине игроков. Убеди остальных в своей полезности, переживи 5 раундов голосований и попади в бункер!
        </div>
      </div>
      <div class="glass-card">
        <div style="font-weight:800;color:var(--gold);margin-bottom:6px;">🃏 Обычный (6) и Расширенный (8) режимы + Сборники</div>
        <div style="font-size:13.5px;color:var(--text-sec);line-height:1.5;">
          Хост в лобби выбирает формат колоды: <b>Обычный (6 карт)</b> - Профессия, Биология, Здоровье, Хобби, Багаж, Факт + 2 Особых условия; или <b>Расширенный (8 карт)</b> - добавляются Характер и Фобия. Можно свободно включать любые из 4 сборников: Классика 3.3, Бункер-Б, Поколение Альфа и Фэнтези.
        </div>
      </div>
      <div class="glass-card">
        <div style="font-weight:800;color:var(--gold);margin-bottom:6px;">🛡️ Находки и ⚡ Угрозы бункера</div>
        <div style="font-size:13.5px;color:var(--text-sec);line-height:1.5;">
          В каждом из 5 раундов ведущий открывает пару карт бункера: 1 полезную <b>Находку</b> и 1 опасную <b>Угрозу</b>. Если среди выживших есть специалисты или вещи, перекрывающие угрозу - команда получает бонус в финале!
        </div>
      </div>
      <div class="glass-card">
        <div style="font-weight:800;color:var(--gold);margin-bottom:6px;">🔄 Ход раунда и голосование «у костра»</div>
        <div style="font-size:13.5px;color:var(--text-sec);line-height:1.5;">
          1. Ведущий открывает Находку и Угрозу текущего раунда.<br/>
          2. Игроки по очереди открывают по 1 карте (в 1-м раунде обязательно Профессию) и передают ход.<br/>
          3. Начиная со 2-го раунда проходит голосование на изгнание. Хост может включить тумблер «Изгнанные голосуют» - тогда выбывшие игроки «у костра» тоже участвуют в голосовании.
        </div>
      </div>
      <div class="glass-card">
        <div style="font-weight:800;color:var(--gold);margin-bottom:6px;">📊 Автоматический финал и хронология</div>
        <div style="font-size:13.5px;color:var(--text-sec);line-height:1.5;">
          Как только в очереди остаётся ровно столько людей, сколько мест в бункере, система автоматически оценивает 7 критериев выживания, рассчитывает проценты шанса выжить <b>В бункере</b> и <b>Снаружи у костра</b> и строит хронику проживания на 3, 6, 9 месяцев и 1 год с участием ваших реальных карт!
        </div>
      </div>
    </div>
  `;
  document.getElementById("bk-rules-back").onclick = () => { deps?.setRoute?.("bunker_hub"); deps?.render?.(); };
}

// ===== ЭКРАН 4: КОМНАТА И СТОЛ БУНКЕРА =====
export function renderBunkerRoom(appEl) {
  const r = bunkerState.room;
  if (!r) {
    deps?.setRoute?.("bunker_hub");
    deps?.render?.();
    return;
  }
  const players = getBunkerPlayers(r);
  const isHost = r.hostId === bunkerState.myPlayerId;
  const isMod = r.moderatorId === bunkerState.myPlayerId;
  const me = r.players?.[bunkerState.myPlayerId];

  // ===== ЛОББИ =====
  if (r.phase === "LOBBY") {
    const minP = getMinPlayersForRoom(r);
    const selectedPacks = Array.isArray(r.selectedPacks) ? r.selectedPacks : ALL_PACK_IDS;
    const hasPacks = selectedPacks.length > 0;
    const ready = players.length >= minP && hasPacks;
    const playingCount = r.moderatorPlays ? players.length : Math.max(0, players.length - 1);
    const seatsPreview = r.seatsOverride > 0 ? r.seatsOverride : getDefaultSeats(Math.max(minP, playingCount));
    const lockStyle = isHost ? "" : "opacity:0.55;pointer-events:none;";
    const isExtended = r.extendedMode !== false;
    const exiledCanVote = Boolean(r.exiledCanVote);

    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="bk-leave">←</button>
          <div>
            <div class="topbar-sub">Бункер 2.0 • Лобби</div>
            <div class="topbar-title">Код: ${esc(r.code)}</div>
          </div>
        </div>

        <div class="glass-card gold" id="bk-copy-code" style="text-align:center;cursor:pointer;">
          <div style="font-size:11px;font-weight:800;color:var(--gold);letter-spacing:1.5px;">КОД КОМНАТЫ</div>
          <div style="font-size:32px;font-weight:900;color:var(--gold);letter-spacing:6px;margin:4px 0;">${esc(r.code)}</div>
          <div style="font-size:13px;color:${bunkerState.copiedCode ? "#4ade80" : "var(--gold)"};">
            ${bunkerState.copiedCode ? "✓ Код скопирован!" : "Нажмите, чтобы скопировать код"}
          </div>
        </div>

        <button class="btn-outline" id="bk-qr-btn">📱 Показать QR-код для входа</button>

        <div class="glass-card">
          <div class="row-between" style="margin-bottom:8px;">
            <div style="font-weight:800;">Игроки</div>
            <span class="pill ${players.length >= minP ? "emerald" : ""}">${players.length}/${minP} ${players.length >= minP ? "✓ Готово" : "мин."}</span>
          </div>
          ${players
            .map(
              (p, i) => `
            <div class="row-between" data-bk-player="${esc(p.id)}" style="padding:7px 4px;cursor:pointer;border-bottom:1px solid var(--subtle-border);">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
                <img src="${avatarImgSrc(p)}" class="profile-avatar-sm" alt="" />
                <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${i + 1}. ${esc(p.name)}</span>
                ${isFriendUserId(p.userId) ? `<span class="pill emerald" style="font-size:10px;padding:2px 7px;flex-shrink:0;">🤝 Друг</span>` : ""}
              </div>
              ${
                p.isHost
                  ? `<span class="pill">ХОСТ</span>`
                  : isHost
                    ? `<button class="chip" data-bk-kick="${esc(p.id)}" style="color:var(--crimson);border-color:rgba(229,57,53,0.45);">✕</button>`
                    : ""
              }
            </div>
          `
            )
            .join("")}
        </div>

        ${renderLobbyFriendsInviteHtml({ code: r.code, mode: "bunker", lobbyUserIds: players.map((p) => p.userId) })}

        <div class="glass-card" style="${lockStyle}">
          <div style="font-weight:800;color:var(--gold);margin-bottom:10px;">⚙ Настройки Бункера ${isHost ? "" : "(только хост)"}</div>
          <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--subtle-border);">
            <div style="padding-right:10px;">
              <div style="font-weight:800;font-size:14px;">🔥 Изгнанные у костра</div>
              <div style="font-size:12px;color:var(--text-sec);">${exiledCanVote ? "ON: выбывшие голосуют и получают вторую историю выживания снаружи" : "OFF: выбывшие не голосуют, история за бункером не рассматривается"}</div>
            </div>
            <button class="chip ${exiledCanVote ? "active" : ""}" id="bk-toggle-exvote">${exiledCanVote ? "ON" : "OFF"}</button>
          </div>
          <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--subtle-border);">
            <div style="padding-right:10px;">
              <div style="font-weight:800;font-size:14px;">🎩 Ведущий играет как участник</div>
              <div style="font-size:12px;color:var(--text-sec);">${r.moderatorPlays ? "ON: хост получает карты и играет со всеми" : "OFF: хост только ведёт игру без карт"}</div>
            </div>
            <button class="chip ${r.moderatorPlays ? "active" : ""}" id="bk-toggle-modplays">${r.moderatorPlays ? "ON" : "OFF"}</button>
          </div>
          <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--subtle-border);">
            <div style="padding-right:10px;">
              <div style="font-weight:800;font-size:14px;">👶 Игра с продолжением рода</div>
              <div style="font-size:12px;color:var(--text-sec);">${r.reproductionMode ? "ON: мин. 8 игроков, нужна плодовитая пара или гермафродит" : "OFF: мин. 6 игроков, без проверки пола"}</div>
            </div>
            <button class="chip ${r.reproductionMode ? "active" : ""}" id="bk-toggle-repro">${r.reproductionMode ? "ON" : "OFF"}</button>
          </div>
          <div style="padding:10px 0;border-bottom:1px solid var(--subtle-border);">
            <div style="font-weight:800;font-size:14px;">📦 Сборники карт (${selectedPacks.length}/4)</div>
            <div style="font-size:12px;color:var(--text-sec);">Выберите, какие сборники участвуют в раздаче</div>
            <div class="bk-pack-grid">
              ${ALL_PACK_IDS.map((pid) => {
                const pk = BUNKER_PACK_BADGES[pid];
                const on = selectedPacks.includes(pid);
                return `
                  <button class="bk-pack-btn ${on ? "active" : ""}" data-bk-lobby-pack="${pid}" style="--pk-col:${pk.color};">
                    <span>${pk.emoji} ${esc(pk.title)}</span>
                    <span style="font-size:11px;color:${on ? "#4ade80" : "var(--text-muted)"};">${on ? "ON" : "OFF"}</span>
                  </button>
                `;
              }).join("")}
            </div>
            <div class="code-err-hint ${!hasPacks ? "show" : ""}" id="bk-packs-err" style="margin-top:6px;">Нужно выбрать хотя бы один сборник карт!</div>
          </div>
          <div class="row-between" style="padding-top:10px;">
            <div>
              <div style="font-weight:800;font-size:14px;">🏛️ Мест в бункере</div>
              <div style="font-size:12px;color:var(--text-sec);">По умолчанию половина игроков (${seatsPreview})</div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button class="chip" id="bk-seats-minus">−</button>
              <span style="font-weight:900;min-width:28px;text-align:center;color:var(--gold);">${r.seatsOverride > 0 ? r.seatsOverride : "Авто"}</span>
              <button class="chip" id="bk-seats-plus">+</button>
            </div>
          </div>
        </div>

        ${
          isHost
            ? `<button class="${ready ? "btn-gold" : "btn-friend-gray"}" id="bk-start" style="width:100%;">
                ${!hasPacks ? "Выберите хотя бы 1 сборник карт" : players.length >= minP ? "▶ Начать игру Бункер" : `Нужно минимум ${minP} игроков (${players.length}/${minP})`}
              </button>`
            : `<div class="glass-card" style="text-align:center;color:var(--text-sec);">Ожидаем старт от организатора (${players.length}/${minP})...</div>`
        }
      </div>
    `;

    document.getElementById("bk-leave").onclick = () => {
      deps?.showExitConfirmModal?.(async () => {
        await bunkerLeaveRoom();
        deps?.setRoute?.("bunker_hub");
        deps?.render?.();
      });
    };
    document.getElementById("bk-copy-code").onclick = async () => {
      const ok = await copyTextSafe(r.code);
      if (ok) {
        bunkerState.copiedCode = true;
        deps?.render?.();
      } else {
        showTopToast("Не удалось скопировать", "crimson");
      }
    };
    document.getElementById("bk-qr-btn").onclick = () => deps?.openQrRoomModal?.(r.code, "bunker");
    appEl.querySelectorAll("[data-bk-player]").forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest("[data-bk-kick]")) return;
        const p = players.find((pl) => pl.id === row.dataset.bkPlayer);
        if (p) openLobbyPlayerActionsModal(p);
      };
    });
    appEl.querySelectorAll("[data-bk-kick]").forEach((btn) => {
      btn.onclick = async () => {
        const tid = btn.dataset.bkKick;
        const nextP = { ...(r.players || {}) };
        delete nextP[tid];
        const ts = nextTs(r.updatedAt);
        bunkerState.writeEpoch = (bunkerState.writeEpoch || 0) + 1;
        bunkerState.inFlightWrites += 1;
        bunkerState.room = { ...r, players: nextP, updatedAt: ts };
        deps?.render?.();
        try {
          await fbReq("DELETE", `/rooms/bunker_${r.code}/players/${tid}.json`);
          await fbReq("PUT", `/rooms/bunker_${r.code}/updatedAt.json`, ts);
        } catch {} finally {
          bunkerState.inFlightWrites = Math.max(0, bunkerState.inFlightWrites - 1);
        }
      };
    });
    bindLobbyFriendsInvite(appEl, { code: r.code, mode: "bunker" });

    if (isHost) {
      document.getElementById("bk-toggle-exvote").onclick = () => patchBunkerRoom({ exiledCanVote: !exiledCanVote });
      document.getElementById("bk-toggle-modplays").onclick = () => patchBunkerRoom({ moderatorPlays: !r.moderatorPlays });
      document.getElementById("bk-toggle-repro").onclick = () => patchBunkerRoom({ reproductionMode: !r.reproductionMode });
      appEl.querySelectorAll("[data-bk-lobby-pack]").forEach((btn) => {
        btn.onclick = () => {
          const pid = btn.dataset.bkLobbyPack;
          const cur = Array.isArray(r.selectedPacks) ? r.selectedPacks : ALL_PACK_IDS;
          const next = cur.includes(pid) ? cur.filter((x) => x !== pid) : [...cur, pid];
          patchBunkerRoom({ selectedPacks: next });
        };
      });
      document.getElementById("bk-seats-minus").onclick = () => {
        const cur = r.seatsOverride > 0 ? r.seatsOverride : seatsPreview;
        patchBunkerRoom({ seatsOverride: cur <= 2 ? 0 : cur - 1 });
      };
      document.getElementById("bk-seats-plus").onclick = () => {
        const cur = r.seatsOverride > 0 ? r.seatsOverride : seatsPreview;
        patchBunkerRoom({ seatsOverride: Math.min(12, cur + 1) });
      };
      const stBtn = document.getElementById("bk-start");
      if (stBtn) stBtn.onclick = () => {
        if (!hasPacks) {
          document.getElementById("bk-packs-err")?.classList.add("show");
          stBtn.classList.remove("code-shake");
          void stBtn.offsetWidth;
          stBtn.classList.add("code-shake");
          return;
        }
        if (players.length < minP) {
          stBtn.classList.remove("code-shake");
          void stBtn.offsetWidth;
          stBtn.classList.add("code-shake");
          return;
        }
        bunkerStartGame();
      };
    }
    return;
  }

  // ===== ИГРОВОЙ СТОЛ БУНКЕРА =====
  const rawPlaying = players.filter((p) => !p.isSpectatorMod);
  const turnIdxMap = new Map((r.turnOrder || []).map((id, i) => [id, i]));
  const playingList = [...rawPlaying].sort((a, b) => {
    const ia = turnIdxMap.has(a.id) ? turnIdxMap.get(a.id) : 999;
    const ib = turnIdxMap.has(b.id) ? turnIdxMap.get(b.id) : 999;
    if (ia !== ib) return ia - ib;
    return (a.exiledRound || 99) - (b.exiledRound || 99);
  });
  const aliveList = playingList.filter((p) => p.alive);
  const activeTurnId = r.phase === "TURNS" ? (r.turnOrder || [])[r.turnIndex] : null;
  const activeTurnPlayer = activeTurnId ? r.players?.[activeTurnId] : null;
  const isMyTurn = Boolean(me && me.alive && activeTurnId === me.id);
  const currentRoundCardIdx = Math.max(0, (r.roundNumber || 1) - 1);

  // Компактный стол для больших лобби (авто при 10+ игроках, но можно переключить вручную)
  const isCompactTable = bunkerState.compactTable !== null ? bunkerState.compactTable : playingList.length >= 10;

  // Рассадка вокруг стола в порядке очереди ходов: левый столбец (1..half) + правый столбец (half+1..N)
  const half = Math.ceil(playingList.length / 2);
  const leftSeats = playingList.slice(0, half);
  const rightSeats = playingList.slice(half);

  const nowTs = Date.now();
  const activeReactionFor = (pid) => {
    const rec = r.reactions?.[pid];
    if (!rec || !rec.emoji) return null;
    return nowTs - Number(rec.ts || 0) < 4600 ? rec : null;
  };

  const renderTableCardsGridHtml = (p) => {
    const cards = p.cards || [];
    if (!cards.length) return `<span class="bunker-seat-sub">${!p.alive ? "Изгнан" : "0/8 карт"}</span>`;
    const lastKey = String(r.lastRevealedKey || "");
    return `
      <div class="bk-table-cards-grid">
        ${cards
          .map((c) => {
            const key = `${p.id}:${c.slot}`;
            const isOpen = Boolean(c.revealed);
            const isNewlyOpened = isOpen && !bunkerState.seenRevealedKeys.has(key);
            const isLast = isOpen && lastKey === key;
            const m = BUNKER_SLOT_META.find((x) => x.key === c.slot) || BUNKER_SLOT_META[0];
            return `
              <div class="bk-tcard-scene ${isLast ? "is-last-revealed" : ""}" data-tcard-key="${esc(key)}" title="${isOpen ? esc(`${m.label}: ${c.title}`) : esc(`${m.label} (скрыто)`)}">
                <div class="bk-tcard-3d ${isOpen && !isNewlyOpened ? "is-flipped" : ""}" ${isNewlyOpened ? `data-tcard-animate="1"` : ""}>
                  <div class="bk-tcard-face bk-tcard-back">
                    ${renderBunkerTraitBackHtml(c.slot, { mini: true })}
                  </div>
                  <div class="bk-tcard-face bk-tcard-front">
                    ${renderBunkerTraitFaceHtml(c, c.slot, { mini: true })}
                  </div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  };

  const renderCompactSeatHtml = (p) => {
    const isTurn = activeTurnId === p.id;
    const isWinner = r.phase === "FINISHED" && r.survived && p.alive;
    const isExiled = !p.alive;
    const revealedCards = (p.cards || []).filter((c) => c.revealed);
    const react = activeReactionFor(p.id);
    return `
      <div class="bunker-cseat ${isTurn ? "active-turn" : ""} ${isExiled ? "exiled" : ""}" data-seat-id="${esc(p.id)}">
        <div class="bunker-cseat-head">
          <div class="bunker-cseat-av-wrap">
            ${react ? `<div class="bunker-react-bubble">${react.emoji}</div>` : ""}
            ${isWinner ? `<div class="bunker-crown sm">👑</div>` : ""}
            <img src="${avatarImgSrc(p)}" class="bunker-cseat-av ${frameClassFor(p)}" alt="" />
            ${isExiled ? `<div class="bunker-red-x sm">✕</div>` : ""}
          </div>
          <div style="min-width:0;flex:1;">
            <div class="bunker-cseat-name">${turnIdxMap.has(p.id) ? `<span style="color:var(--gold);margin-right:3px;">#${turnIdxMap.get(p.id) + 1}</span>` : ""}${esc(p.name)}</div>
            <div class="bunker-cseat-meta">${isExiled ? "Изгнан" : `${revealedCards.length}/${(p.cards || []).length || 8} карт`}</div>
          </div>
        </div>
        ${renderTableCardsGridHtml(p)}
      </div>
    `;
  };

  const renderSeatHtml = (p) => {
    const isTurn = activeTurnId === p.id;
    const isWinner = r.phase === "FINISHED" && r.survived && p.alive;
    const isExiled = !p.alive;
    const revealedCards = (p.cards || []).filter((c) => c.revealed);
    const react = activeReactionFor(p.id);
    return `
      <div class="bunker-seat ${isTurn ? "active-turn" : ""} ${isExiled ? "exiled" : ""}" data-seat-id="${esc(p.id)}">
        <div class="bunker-seat-av-wrap">
          ${react ? `<div class="bunker-react-bubble">${react.emoji}</div>` : ""}
          ${isWinner ? `<div class="bunker-crown">👑</div>` : ""}
          <img src="${avatarImgSrc(p)}" class="bunker-seat-av ${frameClassFor(p)}" alt="" />
          ${isExiled ? `<div class="bunker-red-x">✕</div>` : ""}
        </div>
        <div class="bunker-seat-name">${turnIdxMap.has(p.id) ? `<span style="color:var(--gold);margin-right:2px;">#${turnIdxMap.get(p.id) + 1}</span>` : ""}${esc(p.name)}</div>
        <div class="bunker-seat-meta">${isExiled ? "Изгнан" : `${revealedCards.length}/${(p.cards || []).length || 8}`}</div>
        ${renderTableCardsGridHtml(p)}
      </div>
    `;
  };

  const renderVoteTallyHtml = (countsMap) => {
    const rows = Object.entries(countsMap || {}).sort((a, b) => b[1] - a[1]);
    if (!rows.length) return "";
    return `
      <div style="display:flex;flex-direction:column;gap:5px;margin:8px 0;">
        ${rows
          .map(([id, cnt]) => {
            const nm = r.players?.[id]?.name || "?";
            return `
              <div class="row-between" style="padding:6px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid var(--subtle-border);">
                <span style="font-weight:700;font-size:13px;">${esc(nm)}</span>
                <span style="font-weight:900;color:var(--gold);font-size:13.5px;">👍 ${cnt}</span>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  };

  // Центральная зона действий
  let actionPanelHtml = "";
  if (r.phase === "CATASTROPHE_REVEAL") {
    actionPanelHtml = isMod
      ? `<button class="btn-gold" id="bk-open-cat-btn">☄️ Посмотреть Катастрофу и открыть всем</button>`
      : `<div style="text-align:center;color:var(--gold);font-weight:700;font-size:13.5px;">Ведущий читает и открывает карту Катастрофы...</div>`;
  } else if (r.phase === "BUNKER_REVEAL") {
    actionPanelHtml = isMod
      ? `<button class="btn-gold" id="bk-open-round-card">🛡️ Открыть Находку и ⚡ Угрозу раунда #${r.roundNumber}</button>`
      : `<div style="text-align:center;color:var(--gold);font-weight:700;font-size:13.5px;">Ведущий изучает Находку и Угрозу раунда #${r.roundNumber}...</div>`;
  } else if (r.phase === "TURNS") {
    const myRevealed = Boolean(me?.revealedThisRound) || (isMyTurn && !hasEligibleCardToReveal(r, me));
    const activeMissing = !activeTurnPlayer || !activeTurnPlayer.alive;
    actionPanelHtml = `
      <div style="text-align:center;font-size:13.5px;color:var(--text-sec);">
        Сейчас ходит: <b style="color:var(--gold);">${esc(activeTurnPlayer?.name || "Вышедший игрок")}</b>
        ${isMyTurn && !myRevealed ? `<div style="color:#4ade80;font-weight:800;margin-top:4px;">${r.roundNumber === 1 && !(me?.cards || []).find((c) => c.slot === "profession")?.revealed ? "Нажми на карту «Профессия» в руке, чтобы открыть её!" : "Нажми на 1 закрытую карту в руке, чтобы открыть её!"}</div>` : ""}
      </div>
      ${
        isMyTurn
          ? `<button class="${myRevealed ? "btn-gold" : "btn-friend-gray"}" id="bk-next-turn" ${myRevealed ? "" : "disabled"} style="margin-top:10px;width:100%;">
              ${myRevealed ? `▶ Следующий игрок (${(r.turnIndex || 0) + 1}/${(r.turnOrder || []).length})` : "⏳ Сначала откройте карту из руки"}
            </button>`
          : isMod && activeMissing
            ? `<button class="btn-outline" id="bk-mod-skip-turn" style="margin-top:10px;width:100%;">⏭ Пропустить вышедшего игрока</button>`
            : ""
      }
    `;
  } else if (r.phase === "NOMINATION") {
    const nomTurnId = (r.voteQueue || [])[r.voteTurnIndex];
    const nomTurnPlayer = nomTurnId ? r.players?.[nomTurnId] : null;
    const isMyNomTurn = Boolean(me && nomTurnId === me.id);
    const immuneIds = new Set((r.activeEffects || []).filter((e) => e.effectKey === "immunity").map((e) => e.actorId));
    const curNomNames = (r.nominees || []).map((id) => r.players?.[id]?.name || "?");
    actionPanelHtml = `
      <div style="text-align:center;margin-bottom:8px;">
        <span class="pill" style="color:var(--gold);border-color:var(--gold);">📢 ВЫСТАВЛЕНИЕ (${(r.voteTurnIndex || 0) + 1}/${(r.voteQueue || []).length})</span>
        <div style="font-size:13px;color:var(--text-sec);margin-top:6px;">
          Выставляет: <b style="color:var(--gold);">${esc(nomTurnPlayer?.name || "?")}</b>
        </div>
        ${curNomNames.length ? `<div style="font-size:12px;color:#ff8a80;margin-top:4px;">На голосовании: ${esc(curNomNames.join(", "))}</div>` : ""}
      </div>
      ${
        isMyNomTurn
          ? `<div style="display:flex;flex-direction:column;gap:7px;">
              ${aliveList
                .map((c) => {
                  const imm = immuneIds.has(c.id);
                  const alreadyNom = (r.nominees || []).includes(c.id);
                  return `<button class="btn-outline" data-bk-nom="${esc(c.id)}" ${imm ? "disabled" : ""} style="height:40px;font-size:13px;">${imm ? "🛡️ " : alreadyNom ? "✓ " : ""}${esc(c.name)}${imm ? " (Иммунитет)" : ""}</button>`;
                })
                .join("")}
              <button class="btn-outline" data-bk-nom="" style="height:40px;font-size:13px;color:var(--text-sec);">Пропустить выставление</button>
            </div>`
          : ""
      }
    `;
  } else if (r.phase === "VOTING") {
    const vTurnId = (r.voteQueue || [])[r.voteTurnIndex];
    const vTurnPlayer = vTurnId ? r.players?.[vTurnId] : null;
    const isMyVoteTurn = Boolean(me && vTurnId === me.id);
    const immuneIds = new Set((r.activeEffects || []).filter((e) => e.effectKey === "immunity").map((e) => e.actorId));
    const liveCounts = computeLiveVoteCounts(r);
    const candidates = (r.tieCandidates && r.tieCandidates.length ? r.tieCandidates : (r.nominees && r.nominees.length ? r.nominees : aliveList.map((p) => p.id)))
      .map((id) => r.players?.[id])
      .filter((p) => p && p.alive);
    actionPanelHtml = `
      <div style="text-align:center;margin-bottom:6px;">
        <span class="pill crimson">🗳 ГОЛОСОВАНИЕ (${Object.keys(r.votes || {}).length}/${(r.voteQueue || []).length})</span>
        <div style="font-size:13px;color:var(--text-sec);margin-top:5px;">
          Голосует: <b style="color:var(--gold);">${esc(vTurnPlayer?.name || "?")}</b>
        </div>
      </div>
      ${renderVoteTallyHtml(liveCounts)}
      ${
        isMyVoteTurn
          ? `<div style="display:flex;flex-direction:column;gap:7px;margin-top:8px;">
              ${candidates
                .map((c) => {
                  const imm = immuneIds.has(c.id);
                  return `<button class="btn-outline" data-bk-vote="${esc(c.id)}" ${imm ? "disabled" : ""} style="height:42px;font-size:13.5px;">👍 Проголосовать против ${esc(c.name)}</button>`;
                })
                .join("")}
            </div>`
          : `<div style="text-align:center;color:var(--text-muted);font-size:12.5px;margin-top:6px;">${!me?.alive ? (r.exiledCanVote ? "🔥 Вы у костра - ждём вашей очереди голосовать!" : "Вы изгнаны и не можете голосовать.") : "Ждём хода текущего голосующего..."}</div>`
      }
      ${isMod ? `<button class="btn-gold" id="bk-force-vote" style="margin-top:10px;">Подвести итог сейчас</button>` : ""}
    `;
  } else if (r.phase === "VOTE_TIE") {
    const mustExileNow = r.roundNumber >= r.maxRounds && aliveList.length > r.seatsInBunker;
    const tieCands = (r.tieCandidates || []).filter((id) => r.players?.[id]?.alive);
    const diceCfg = getTieDiceConfig(tieCands);
    const diceRangesHtml = `
      <div style="margin:6px 0 10px;padding:8px 10px;border-radius:12px;background:rgba(232,200,114,0.08);border:1px solid rgba(232,200,114,0.35);">
        <div style="font-size:11px;font-weight:900;color:var(--gold);letter-spacing:0.8px;margin-bottom:6px;text-align:center;">
          🎲 ЧИСЛА НА ИЗГНАНИЕ (КУБИК D${diceCfg.sides})
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;">
          ${diceCfg.ranges
            .map((rng) => {
              const nm = r.players?.[rng.id]?.name || "?";
              const votesCnt = (r.lastVoteTally || {})[rng.id] || 0;
              return `
                <div class="row-between" style="padding:5px 8px;border-radius:8px;background:rgba(255,255,255,0.04);">
                  <span style="font-weight:800;font-size:13px;">${esc(nm)} <span style="color:var(--text-muted);font-weight:600;">(👍 ${votesCnt})</span></span>
                  <span class="pill" style="color:var(--gold);border-color:var(--gold);font-size:11.5px;padding:2px 8px;">🎲 ${rng.label}</span>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
    actionPanelHtml = `
      ${diceRangesHtml}
      ${
        isMod
          ? `
            <button class="btn-gold" id="bk-dice-roll">🎲 Кинуть кубик D${diceCfg.sides} на стол (жребий)</button>
            <button class="btn-outline" id="bk-revote" style="margin-top:8px;">🔄 Запустить переголосование</button>
            ${!mustExileNow ? `<button class="btn-outline" id="bk-skip-tie" style="margin-top:8px;">Пропустить и перейти к след. раунду</button>` : ""}
          `
          : `<div style="text-align:center;color:var(--gold);font-size:13px;">Ведущий решает: бросить кубик D${diceCfg.sides} или переголосовать...</div>`
      }
    `;
  } else if (r.phase === "EXILE_CHOICE") {
    const exiledP = r.players?.[r.exiledPlayerId];
    const isExiledMe = Boolean(me && me.id === r.exiledPlayerId);
    actionPanelHtml = `
      <div style="text-align:center;margin-bottom:6px;">
        <span class="pill crimson">❌ ИЗГНАН(А): ${esc(exiledP?.name || "?")}</span>
      </div>
      ${renderVoteTallyHtml(r.lastVoteTally)}
      ${
        isExiledMe
          ? `<div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
              <div style="text-align:center;font-size:13px;color:var(--gold);font-weight:700;">
                Показать ваши оставшиеся карты всем игрокам?
              </div>
              <button class="btn-gold" id="bk-exile-show">👁 Показать остальные карты</button>
              <button class="btn-outline" id="bk-exile-hide">🔒 Оставить карты скрытыми</button>
            </div>`
          : `<div style="text-align:center;color:var(--text-sec);font-size:13px;margin-top:8px;">${esc(exiledP?.name || "Игрок")} решает, показывать ли свои остальные карты...</div>`
      }
    `;
  } else if (r.phase === "FINALE_CHECK") {
    actionPanelHtml = `
      <div style="text-align:center;">
        <div style="font-size:16px;font-weight:900;color:var(--gold);">🏛️ ФИНАЛЬНЫЙ СОСТАВ БУНКЕРА (${aliveList.length})</div>
        ${r.reproductionMode ? `<div style="color:#4ade80;font-size:12.5px;font-weight:700;margin-top:4px;">✓ ${esc(r.reproductionCheckMsg)}</div>` : ""}
        <div style="font-size:13px;color:var(--text-sec);margin:8px 0;">Обсудите, справятся ли оставшиеся игроки с катастрофой «${esc(r.catastrophe?.title)}»!</div>
        ${
          isMod
            ? `
              <button class="btn-save-green" id="bk-final-win" style="width:100%;">👑 Справились с катастрофой (ПОБЕДА)</button>
              <button class="btn-outline crimson" id="bk-final-lose" style="margin-top:8px;">☠️ Не выжили (ПОРАЖЕНИЕ)</button>
            `
            : `<div style="color:var(--gold);font-weight:700;">Ожидаем финальное решение ведущего...</div>`
        }
      </div>
    `;
  } else if (r.phase === "FINISHED") {
    const recap = r.recap || computeBunkerRecap(r);
    const renderRecapGroupHtml = (grp, isOutside) => {
      const grpPlayers = (grp.playerIds || []).map((id) => r.players?.[id]).filter(Boolean);
      const pctColor = grp.survived ? "#4ade80" : grp.percent >= 40 ? "#fbbf24" : "#f87171";
      return `
        <div class="bk-recap-card ${isOutside ? "outside" : ""}" style="text-align:left;">
          <div class="row-between" style="align-items:flex-start;gap:10px;">
            <div>
              <div style="font-size:11px;font-weight:900;letter-spacing:1px;color:${isOutside ? "#fca5a5" : "#86efac"};">
                ${isOutside ? "🔥 СНАРУЖИ У КОСТРА" : "🛡️ ВНУТРИ БУНКЕРА"}
              </div>
              <div style="font-size:16px;font-weight:900;color:#fff;margin-top:2px;">
                ${grp.survived ? (isOutside ? "Выжили в пустошах!" : "Бункер выстоял!") : (isOutside ? "Не пережили стихию" : "Бункер не справился")}
              </div>
            </div>
            <div style="text-align:right;">
              <div class="bk-recap-pct" style="color:${pctColor};">${grp.percent}%</div>
              <div style="font-size:10.5px;color:#cbd5e1;font-weight:700;">шанс выживания</div>
            </div>
          </div>

          ${
            grpPlayers.length
              ? `<div class="bk-recap-players-row">
                  ${grpPlayers
                    .map(
                      (p) => `
                    <span class="bk-recap-pchip" data-seat-id="${esc(p.id)}" style="cursor:pointer;">
                      <img src="${avatarImgSrc(p)}" alt="" />
                      <span>${esc(p.name)}</span>
                    </span>
                  `
                    )
                    .join("")}
                </div>`
              : `<div style="font-size:12px;color:#94a3b8;margin:8px 0;">В этой группе никого нет</div>`
          }

          <div style="margin:10px 0;padding:8px 10px;border-radius:12px;background:rgba(0,0,0,0.28);border:1px solid rgba(255,255,255,0.08);">
            ${RECAP_METRIC_META.map((m) => {
              const v = Number((grp.metrics || {})[m.key] || 0);
              const col = v > 0 ? "#4ade80" : v < 0 ? "#f87171" : "#94a3b8";
              const sign = v > 0 ? `+${v}` : `${v}`;
              return `
                <div class="bk-metric-row">
                  <span class="bk-metric-val" style="color:${col};">${sign}</span>
                  <span style="color:#e2e8f0;font-weight:700;">${esc(m.label)}</span>
                </div>
              `;
            }).join("")}
          </div>

          <div style="font-size:11px;font-weight:900;color:var(--gold);letter-spacing:0.8px;margin:10px 0 6px;">📜 ХРОНИКА ПРОЖИВАНИЯ</div>
          ${(grp.timeline || [])
            .map((step) => {
              const stCol = step.status === "alive" ? "#4ade80" : step.status === "risk" ? "#fbbf24" : "#f87171";
              const stLbl = step.status === "alive" ? "Живы" : step.status === "risk" ? "Под угрозой" : "Погибли";
              return `
                <div class="bk-timeline-item">
                  <div class="row-between" style="gap:6px;margin-bottom:3px;">
                    <span style="font-size:12px;font-weight:900;color:#facc15;">${esc(step.period)} • ${esc(step.title)}</span>
                    <span class="pill" style="font-size:10px;padding:1px 7px;color:${stCol};border-color:${stCol};">${stLbl}</span>
                  </div>
                  <div style="font-size:12.5px;color:#cbd5e1;line-height:1.45;">${esc(step.text)}</div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    };
    actionPanelHtml = `
      <div style="text-align:center;">
        <span class="pill ${r.survived ? "emerald" : "crimson"}" style="font-size:12.5px;">${r.survived ? "👑 БУНКЕР ВЫЖИЛ - ПОБЕДА!" : "☠️ БУНКЕР НЕ СПРАВИЛСЯ"}</span>
        <div style="font-size:13.5px;color:var(--text);margin:10px 0 14px;line-height:1.45;">${esc(recap.verdict || r.winnerReason)}</div>
        ${r.reproductionMode && r.reproductionCheckMsg ? `<div style="font-size:12px;font-weight:800;color:${r.reproductionCheckPassed ? "#4ade80" : "#f87171"};margin-bottom:10px;">👶 ${esc(r.reproductionCheckMsg)}</div>` : ""}
        ${renderRecapGroupHtml(recap.inside, false)}
        ${r.exiledCanVote && recap.outside ? renderRecapGroupHtml(recap.outside, true) : ""}
        ${isMod ? `<button class="btn-gold" id="bk-back-lobby" style="margin-top:6px;">🔄 Вернуться в лобби</button>` : ""}
      </div>
    `;
  }

  // Веерная рука игрока в постерном стиле Бункера 2.0
  const handHtml =
    me && !me.isSpectatorMod
      ? (() => {
          const allHand = [
            ...(me.cards || []).map((c, idx) => {
              const meta = BUNKER_SLOT_META.find((m) => m.key === c.slot) || BUNKER_SLOT_META[0];
              const canFlipNow = isMyTurn && !me.revealedThisRound && !c.revealed && (r.roundNumber > 1 || c.slot === "profession");
              return { type: "trait", idx, card: c, meta, canFlipNow };
            }),
            ...(me.specials || []).map((sp, idx) => ({
              type: "special",
              idx,
              card: sp,
              meta: { label: "Особое", emoji: "⚡", color: "#f59e0b", bg: "linear-gradient(155deg,#3b2408,#1d1104)" },
              usable: isSpecialUsableNow(r, sp),
            })),
          ];
          const renderHandCard = (item, i, rowLen) => {
            const spread = rowLen > 1 ? (i - (rowLen - 1) / 2) / ((rowLen - 1) / 2) : 0;
            const angle = spread * 3.5;
            const liftY = Math.abs(spread) * 4;
            const isSp = item.type === "special";
            const dimmed = isSp && !item.usable;
            const isRevealed = !isSp && item.card.revealed;
            const flipped = isRevealed || Boolean(bunkerState.localFlipped[item.card.slot]) || isSp;
            const innerCardHtml = isSp
              ? renderBunkerTraitFaceHtml(item.card, "special", { dim: dimmed, openBadge: false })
              : `
                <div class="bk-flip3d-scene">
                  <div class="bk-flip3d-card ${flipped ? "is-flipped" : ""}">
                    <div class="bk-flip3d-face bk-flip3d-back">
                      ${renderBunkerTraitBackHtml(item.card.slot, { subLabel: "Нажми" })}
                    </div>
                    <div class="bk-flip3d-face bk-flip3d-front">
                      ${renderBunkerTraitFaceHtml(item.card, item.card.slot, { openBadge: isRevealed })}
                    </div>
                  </div>
                </div>
              `;
            return `
              <div class="bunker-fan-card poster-shell ${flipped ? "face-up" : "face-down"} ${item.canFlipNow ? "pulse-playable" : ""} ${dimmed ? "dimmed" : ""} ${isRevealed ? "revealed-public" : ""}"
                   data-hand-type="${item.type}"
                   data-hand-slot="${esc(isSp ? String(item.idx) : item.card.slot)}"
                   style="--ang:${angle.toFixed(1)}deg;--ly:${liftY.toFixed(1)}px;">
                ${innerCardHtml}
              </div>
            `;
          };
          const traitItems = allHand.filter((x) => x.type === "trait");
          const specialItems = allHand.filter((x) => x.type === "special");
          const row1 = traitItems.slice(0, 4);
          const row2 = traitItems.slice(4, 8);
          return `
            <div class="bunker-hand-section">
              <div style="font-size:11.5px;font-weight:800;color:var(--text-muted);text-align:center;margin-bottom:4px;">
                Нажми на карту, чтобы перевернуть
              </div>
              <div class="bunker-hand-fan" id="bk-hand-fan">
                <div class="bunker-hand-row cols-4">${row1.map((it, idx) => renderHandCard(it, idx, row1.length)).join("")}</div>
                ${row2.length ? `<div class="bunker-hand-row cols-4">${row2.map((it, idx) => renderHandCard(it, idx, row2.length)).join("")}</div>` : ""}
                ${specialItems.length ? `<div class="bunker-hand-row specials-row">${specialItems.map((it, idx) => renderHandCard(it, idx, specialItems.length)).join("")}</div>` : ""}
              </div>
            </div>
          `;
        })()
      : "";

  const renderTableCenterHtml = () => {
    const allFac = r.bunkerCards || [];
    const rounds = [1, 2, 3, 4, 5];
    const hasPairs = allFac.length > 5;
    const catReady = !r.catastropheRevealed && r.phase === "CATASTROPHE_REVEAL";
    const catHtml = `
      <div id="bk-cat-card" style="width:100%;max-width:240px;margin:0 auto 10px;">
        ${renderBunkerEventCardHtml(r.catastrophe, "catastrophe", {
          revealed: !!r.catastropheRevealed,
          readyToOpen: catReady,
          closedTitle: isMod ? "НАЖМИТЕ, ЧТОБЫ ОТКРЫТЬ" : "СКРЫТО",
          closedSub: isMod ? "Прочитать и показать всем" : "Ведущий читает катастрофу",
        })}
      </div>
    `;
    const pairsHtml = hasPairs
      ? `<div class="bk-pairs-grid" style="width:100%;">
          ${rounds
            .map((rn) => {
              const pair = allFac
                .map((bc, idx) => ({ bc, idx }))
                .filter((x) => Number(x.bc.roundUnlock || 0) === rn);
              if (!pair.length) return "";
              const isRoundReady = r.phase === "BUNKER_REVEAL" && rn === Number(r.roundNumber || 1) && pair.some((x) => !x.bc.revealed);
              return `
                <div class="bk-pair-box" style="${isRoundReady ? "border-color:#eab308;box-shadow:0 0 12px rgba(234,179,8,0.28);" : ""}">
                  <div style="font-size:9.5px;font-weight:900;color:${isRoundReady ? "#facc15" : "var(--text-muted)"};text-align:center;margin-bottom:4px;">РАУНД ${rn}</div>
                  <div class="bk-pair-cards">
                    ${pair
                      .map(({ bc, idx }) => {
                        const kind = bc.kind === "bad" ? "threat" : "finding";
                        return `<div data-fac-idx="${idx}">${renderBunkerEventCardHtml(bc, kind, {
                          revealed: !!bc.revealed,
                          readyToOpen: isRoundReady && !bc.revealed,
                          compact: true,
                          closedTitle: isRoundReady ? "ОТКРЫТЬ" : kind === "threat" ? "УГРОЗА" : "БУНКЕР",
                        })}</div>`;
                      })
                      .join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>`
      : `<div class="bunker-facilities-row">
          ${allFac
            .map((bc, idx) => {
              const isReadyToOpen = r.phase === "BUNKER_REVEAL" && idx === currentRoundCardIdx && !bc.revealed;
              const kind = bc.kind === "bad" ? "threat" : "finding";
              return `<div data-fac-idx="${idx}">${renderBunkerEventCardHtml(bc, kind, {
                revealed: !!bc.revealed,
                readyToOpen: isReadyToOpen,
                compact: true,
                closedTitle: `Р${idx + 1}`,
              })}</div>`;
            })
            .join("")}
        </div>`;
    return `${catHtml}${pairsHtml}`;
  };

  appEl.innerHTML = `
    <div class="screen bunker-screen">
      <div class="topbar">
        <button class="back-btn" id="bk-exit-btn">←</button>
        <div style="flex:1;">
          <div class="topbar-sub">Код: ${esc(r.code)} • Мест: ${r.seatsInBunker} • Живых: ${aliveList.length}</div>
          <div class="topbar-title">☢️ Бункер</div>
        </div>
        <div class="bunker-round-pill">РАУНД ${r.roundNumber}/${r.maxRounds}</div>
      </div>

      ${String(bunkerState.myPlayerId || "").startsWith("spec_") ? `<div class="glass-card gold" style="padding:8px 12px;font-size:12.5px;font-weight:800;color:var(--gold);text-align:center;">👁 РЕЖИМ НАБЛЮДАТЕЛЯ - нажмите на любого игрока, чтобы увидеть все его 8 карт</div>` : ""}
      ${r.banner ? `<div class="glass-card" style="padding:10px 12px;font-size:13px;font-weight:700;color:var(--gold);text-align:center;">${esc(r.banner)}</div>` : ""}

      ${
        r.lastSpecialEvent
          ? `<div class="bunker-special-banner" id="bk-special-banner">
              <div style="font-size:10.5px;font-weight:900;color:#fbbf24;letter-spacing:1px;">⚡ ОСОБОЕ УСЛОВИЕ ПРИМЕНЕНО (НАЖМИ ДЛЯ ОПИСАНИЯ)</div>
              <div style="font-size:14px;font-weight:900;color:var(--text);margin-top:2px;">${r.lastSpecialEvent.emoji || "⚡"} ${esc(r.lastSpecialEvent.actorName)}: «${esc(r.lastSpecialEvent.title)}»</div>
            </div>`
          : ""
      }

      ${
        (r.activeEffects || []).length
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
              ${r.activeEffects.map((e, i) => `<button class="pill" data-fx-idx="${i}" style="color:#f59e0b;border-color:#f59e0b;font-size:11px;background:rgba(245,158,11,0.12);cursor:pointer;">⚡ ${esc(e.title)} (${esc(e.actorName)})</button>`).join("")}
            </div>`
          : ""
      }

      <div class="bunker-table-toolbar">
        <span style="font-size:11.5px;color:var(--text-muted);font-weight:700;">
          👥 За столом: ${playingList.length} (живых: ${aliveList.length})
        </span>
        <div style="display:flex;gap:6px;">
          <button class="chip bunker-compact-toggle" id="bk-toggle-compact" style="padding:5px 10px;font-size:11.5px;">${isCompactTable ? "🏛️ Полный стол" : "📋 Компактный"}</button>
        </div>
      </div>

      ${
        isCompactTable
          ? `
            <div class="bunker-table-wrap compact">
              <div class="bunker-table-center">
                ${renderTableCenterHtml()}
              </div>

              <div class="bunker-compact-grid">
                ${playingList.map(renderCompactSeatHtml).join("")}
              </div>
            </div>
          `
          : `
            <div class="bunker-table-wrap">
              <div class="bunker-seats-col">${leftSeats.map(renderSeatHtml).join("")}</div>

              <div class="bunker-table-center">
                ${renderTableCenterHtml()}
              </div>

              <div class="bunker-seats-col">${rightSeats.map(renderSeatHtml).join("")}</div>
            </div>
          `
      }

      <div class="bunker-react-bar">
        ${BUNKER_REACTIONS.map((em) => `<button class="bunker-react-btn" data-bk-react="${em}" title="Реакция ${em}">${em}</button>`).join("")}
      </div>

      ${(() => {
        const sbEv = r.soundboardEvent;
        const sbRecent = sbEv && sbEv.ts && Date.now() - Number(sbEv.ts) < 4500;
        const sbItem = sbRecent ? BUNKER_SOUNDBOARD_ITEMS.find((x) => x.id === sbEv.soundId) : null;
        return `
          <div class="bk-soundboard-card">
            <div class="row-between" style="cursor:pointer;" id="bk-sb-toggle">
              <span style="font-size:12.5px;font-weight:800;color:var(--gold);">🔊 Саундборд Бункера</span>
              <span style="font-size:11.5px;color:var(--text-sec);font-weight:700;">${bunkerState.soundboardOpen ? "Свернуть ▲" : "Открыть ▼"}</span>
            </div>
            ${sbItem ? `<div class="bk-sb-live">🔊 ${esc(sbEv.senderName || "Игрок")}: ${sbItem.emoji} ${sbItem.label}</div>` : ""}
            ${bunkerState.soundboardWarnText ? `<div class="bk-sb-warn" id="bk-sb-warn">${esc(bunkerState.soundboardWarnText)}</div>` : ""}
            ${
              bunkerState.soundboardOpen
                ? `<div class="bk-soundboard-grid">
                    ${BUNKER_SOUNDBOARD_ITEMS.map(
                      (it) => `<button type="button" class="bk-sb-btn" data-bk-sb="${it.id}"><span class="em">${it.emoji}</span><span>${it.label}</span></button>`
                    ).join("")}
                  </div>`
                : ""
            }
          </div>
        `;
      })()}

      <div class="glass-card" style="padding:12px 14px;">${actionPanelHtml}</div>

      ${handHtml}
    </div>
  `;

  // Навигация / выход
  const sbToggle = document.getElementById("bk-sb-toggle");
  if (sbToggle) {
    sbToggle.onclick = () => {
      bunkerState.soundboardOpen = !bunkerState.soundboardOpen;
      deps?.render?.();
    };
  }
  appEl.querySelectorAll("[data-bk-sb]").forEach((btn) => {
    btn.onclick = async () => {
      const soundId = btn.dataset.bkSb;
      if (!soundId) return;
      const now = Date.now();
      const elapsed = now - Number(bunkerState.lastSoundboardSendMs || 0);
      if (elapsed < 5000) {
        const leftSec = Math.max(1, Math.ceil((5000 - elapsed) / 1000));
        bunkerState.soundboardWarnText = `⏳ Подожди ещё ${leftSec} сек. перед следующим звуком!`;
        btn.classList.remove("shake-anim", "bk-sb-err");
        void btn.offsetWidth;
        btn.classList.add("shake-anim", "bk-sb-err");
        setTimeout(() => btn.classList.remove("bk-sb-err"), 650);
        let warnEl = document.getElementById("bk-sb-warn");
        if (!warnEl) {
          warnEl = document.createElement("div");
          warnEl.id = "bk-sb-warn";
          warnEl.className = "bk-sb-warn";
          const sbCard = btn.closest(".bk-soundboard-card");
          const grid = sbCard?.querySelector(".bk-soundboard-grid");
          if (sbCard && grid) sbCard.insertBefore(warnEl, grid);
        }
        if (warnEl) warnEl.textContent = bunkerState.soundboardWarnText;
        if (bunkerState.soundboardWarnTimer) clearTimeout(bunkerState.soundboardWarnTimer);
        bunkerState.soundboardWarnTimer = setTimeout(() => {
          bunkerState.soundboardWarnText = "";
          const w = document.getElementById("bk-sb-warn");
          if (w) w.remove();
        }, 2200);
        return;
      }
      bunkerState.lastSoundboardSendMs = now;
      bunkerState.soundboardWarnText = "";
      bunkerState.lastSoundboardStamp = now;
      playSoundboardEffect(soundId);
      const cur = bunkerState.room;
      if (!cur) return;
      const senderName = cur.players?.[bunkerState.myPlayerId]?.name || getCurrentUser()?.nick || "Игрок";
      const ev = { soundId, senderId: bunkerState.myPlayerId, senderName, ts: now };
      const ts = nextTs(cur.updatedAt);
      bunkerState.writeEpoch = (bunkerState.writeEpoch || 0) + 1;
      bunkerState.inFlightWrites += 1;
      bunkerState.room = { ...cur, soundboardEvent: ev, updatedAt: ts };
      deps?.render?.();
      try {
        await fbReq("PUT", `/rooms/bunker_${cur.code}/soundboardEvent.json`, ev);
        await fbReq("PUT", `/rooms/bunker_${cur.code}/updatedAt.json`, ts);
      } catch {} finally {
        bunkerState.inFlightWrites = Math.max(0, bunkerState.inFlightWrites - 1);
      }
    };
  });
  document.getElementById("bk-exit-btn").onclick = () => {
    deps?.showExitConfirmModal?.(async () => {
      await bunkerLeaveRoom();
      deps?.setRoute?.(deps?.hasActiveHub?.() ? "bunker_hub" : "start");
      deps?.render?.();
    });
  };

  // Клик по баннеру или плашке Особого условия -> описание эффекта
  const spBannerEl = document.getElementById("bk-special-banner");
  if (spBannerEl && r.lastSpecialEvent) {
    spBannerEl.onclick = () => {
      showFullCardPreview(r.lastSpecialEvent, "#f59e0b", `ОСОБОЕ УСЛОВИЕ • ${r.lastSpecialEvent.actorName}`, `<button class="btn-outline" id="bk-prev-close" style="margin-top:14px;">Закрыть</button>`, (ov) => {
        ov.querySelector("#bk-prev-close").onclick = hideFullCardPreview;
      });
    };
  }
  appEl.querySelectorAll("[data-fx-idx]").forEach((btn) => {
    btn.onclick = () => {
      const fx = (r.activeEffects || [])[Number(btn.dataset.fxIdx)];
      if (!fx) return;
      const fallback = (bunkerState.cardsDb?.specials || []).find((s) => s.effectKey === fx.effectKey);
      showFullCardPreview(
        { emoji: fx.emoji || fallback?.emoji || "⚡", title: fx.title, desc: fx.desc || fallback?.desc || "" },
        "#f59e0b",
        `ОСОБОЕ УСЛОВИЕ • ${fx.actorName}`,
        `<button class="btn-outline" id="bk-prev-close" style="margin-top:14px;">Закрыть</button>`,
        (ov) => { ov.querySelector("#bk-prev-close").onclick = hideFullCardPreview; }
      );
    };
  });

  const openModCatastrophePreview = () => {
    if (!r.catastrophe) return;
    const publish = () => { hideFullCardPreview(); bunkerOpenCatastrophe(); };
    showFullCardPreview(
      r.catastrophe,
      "#ef4444",
      "КАТАСТРОФА",
      `<button class="btn-gold" id="bk-mod-publish-cat" style="margin-top:14px;">📢 Открыть Катастрофу всем</button>`,
      (ov) => {
        ov.onclick = (e) => { if (e.target === ov) publish(); };
        ov.querySelector("#bk-mod-publish-cat").onclick = publish;
      },
      "catastrophe"
    );
  };

  // Клик по Катастрофе -> у ведущего приватный просмотр до открытия, после открытия - всем
  const catEl = document.getElementById("bk-cat-card");
  if (catEl && r.catastrophe) {
    catEl.onclick = () => {
      if (!r.catastropheRevealed) {
        if (isMod && r.phase === "CATASTROPHE_REVEAL") openModCatastrophePreview();
        return;
      }
      showFullCardPreview(r.catastrophe, "#ef4444", "КАТАСТРОФА", `<button class="btn-outline" id="bk-prev-close" style="margin-top:14px;">Закрыть</button>`, (ov) => {
        ov.querySelector("#bk-prev-close").onclick = hideFullCardPreview;
      }, "catastrophe");
    };
  }
  const openCatBtn = document.getElementById("bk-open-cat-btn");
  if (openCatBtn) openCatBtn.onclick = () => openModCatastrophePreview();

  const openModBunkerCardPreview = () => {
    const rn = Number(r.roundNumber || 1);
    const roundCards = (r.bunkerCards || []).filter((c) => Number(c.roundUnlock || 0) === rn);
    const cardsToShow = roundCards.length ? roundCards : [(r.bunkerCards || [])[currentRoundCardIdx]].filter(Boolean);
    if (!cardsToShow.length) return;
    const publish = () => { hideFullCardPreview(); bunkerOpenRoundCard(); };
    let el = document.getElementById("bunker-card-preview-overlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "bunker-card-preview-overlay";
      el.className = "bunker-preview-backdrop";
      document.body.appendChild(el);
    }
    el.innerHTML = `
      <div class="bunker-preview-card" style="border-color:#eab308;max-height:90vh;overflow-y:auto;width:min(680px,95vw);">
        <div style="font-size:11.5px;font-weight:900;letter-spacing:1.1px;color:#facc15;text-transform:uppercase;margin-bottom:12px;">
          РАУНД ${rn} • НАХОДКА И УГРОЗА БУНКЕРА
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;align-items:start;text-align:left;">
          ${cardsToShow
            .map((bc) => {
              const kind = bc.kind === "bad" ? "threat" : "finding";
              const badgeColor = kind === "threat" ? "#f97316" : "#eab308";
              const badgeLabel = kind === "threat" ? "⚡ УГРОЗА" : "🛡️ НАХОДКА";
              return `
                <div style="display:flex;flex-direction:column;gap:8px;background:rgba(255,255,255,0.04);border:1px solid ${badgeColor}55;border-radius:16px;padding:10px;">
                  ${renderBunkerEventCardHtml(bc, kind, { revealed: true, showDesc: false })}
                  <div style="font-size:11px;font-weight:900;color:${badgeColor};letter-spacing:0.6px;">${badgeLabel} • ${esc(bc.title || "")}</div>
                  <div style="font-size:12.5px;line-height:1.45;color:var(--text-sec);">${esc(bc.desc || "")}</div>
                </div>
              `;
            })
            .join("")}
        </div>
        <button class="btn-gold" id="bk-mod-publish-fac" style="margin-top:14px;">📢 Открыть всем и начать раунд</button>
      </div>
    `;
    el.onclick = (e) => { if (e.target === el) publish(); };
    el.querySelector("#bk-mod-publish-fac").onclick = publish;
  };

  // Клик по картам Бункера на столе
  appEl.querySelectorAll("[data-fac-idx]").forEach((el) => {
    el.onclick = () => {
      const idx = Number(el.dataset.facIdx);
      const bc = (r.bunkerCards || [])[idx];
      if (!bc) return;
      const isRoundMatch = Number(bc.roundUnlock || 0) === Number(r.roundNumber || 1) || idx === currentRoundCardIdx;
      if (r.phase === "BUNKER_REVEAL" && isRoundMatch && !bc.revealed && isMod) {
        openModBunkerCardPreview();
        return;
      }
      if (bc.revealed) {
        const kind = bc.kind === "bad" ? "threat" : "finding";
        showFullCardPreview(
          bc,
          kind === "threat" ? "#f97316" : "#eab308",
          kind === "threat" ? "⚡ УГРОЗА БУНКЕРА" : "🛡️ НАХОДКА БУНКЕРА",
          `<button class="btn-outline" id="bk-prev-close" style="margin-top:14px;">Закрыть</button>`,
          (ov) => { ov.querySelector("#bk-prev-close").onclick = hideFullCardPreview; },
          kind
        );
      }
    };
  });

  // Сохраняем активный 3D-кубик поверх стола, если DOM перерисовался во время броска
  attachActiveDiceOverlayToTable();

  const toggleCompactBtn = document.getElementById("bk-toggle-compact");
  if (toggleCompactBtn) {
    toggleCompactBtn.onclick = () => {
      bunkerState.compactTable = !isCompactTable;
      deps?.render?.();
    };
  }

  // Реакции за столом Бункера
  appEl.querySelectorAll("[data-bk-react]").forEach((btn) => {
    btn.onclick = () => bunkerSendReaction(btn.dataset.bkReact);
  });

  // Клик по аватарке игрока за столом -> просмотр его открытых карт (наблюдатель видит все 8!)
  const isSpecViewer = String(bunkerState.myPlayerId || "").startsWith("spec_");
  appEl.querySelectorAll("[data-seat-id]").forEach((el) => {
    el.onclick = () => {
      const p = r.players?.[el.dataset.seatId];
      if (p) openPlayerCardsModal(p, isSpecViewer || r.phase === "FINISHED");
    };
  });

  // Кнопки ведущего, ходов и голосования
  const openCardBtn = document.getElementById("bk-open-round-card");
  if (openCardBtn) openCardBtn.onclick = () => openModBunkerCardPreview();
  const nextTurnBtn = document.getElementById("bk-next-turn");
  if (nextTurnBtn) nextTurnBtn.onclick = () => bunkerNextTurn(false);
  const modSkipBtn = document.getElementById("bk-mod-skip-turn");
  if (modSkipBtn) modSkipBtn.onclick = () => bunkerNextTurn(true);
  appEl.querySelectorAll("[data-bk-nom]").forEach((btn) => {
    btn.onclick = () => bunkerSubmitNomination(btn.dataset.bkNom || null);
  });
  appEl.querySelectorAll("[data-bk-vote]").forEach((btn) => {
    btn.onclick = () => bunkerCastVote(btn.dataset.bkVote);
  });
  const forceVoteBtn = document.getElementById("bk-force-vote");
  if (forceVoteBtn) forceVoteBtn.onclick = () => resolveBunkerVotes(r);
  const diceBtn = document.getElementById("bk-dice-roll");
  if (diceBtn) diceBtn.onclick = () => bunkerRollTieDice();
  const revoteBtn = document.getElementById("bk-revote");
  if (revoteBtn) {
    revoteBtn.onclick = () => {
      const { queue } = buildVoteQueueWithFallback(r, aliveList);
      putBunkerRoom({ ...r, phase: "VOTING", nominees: r.tieCandidates || [], voteQueue: queue, voteTurnIndex: 0, votes: {}, banner: "Переголосование между лидерами!" });
    };
  }
  const skipTieBtn = document.getElementById("bk-skip-tie");
  if (skipTieBtn) skipTieBtn.onclick = () => advanceToNextRoundOrFinale({ ...r, tieCandidates: [], banner: "Ничья - никто не выбыл." });
  const exShowBtn = document.getElementById("bk-exile-show");
  if (exShowBtn) exShowBtn.onclick = () => bunkerRespondExileReveal(true);
  const exHideBtn = document.getElementById("bk-exile-hide");
  if (exHideBtn) exHideBtn.onclick = () => bunkerRespondExileReveal(false);
  const winBtn = document.getElementById("bk-final-win");
  if (winBtn) {
    winBtn.onclick = () => putBunkerRoom({
      ...r,
      phase: "FINISHED",
      survived: true,
      winnerReason: `Выжившие (${aliveList.map((p) => p.name).join(", ")}) успешно справились с катастрофой «${r.catastrophe?.title}»!`,
    });
  }
  const loseBtn = document.getElementById("bk-final-lose");
  if (loseBtn) {
    loseBtn.onclick = () => putBunkerRoom({
      ...r,
      phase: "FINISHED",
      survived: false,
      winnerReason: `Команда бункера не смогла пережить катастрофу «${r.catastrophe?.title}».`,
    });
  }
  const backLobbyBtn = document.getElementById("bk-back-lobby");
  if (backLobbyBtn) {
    backLobbyBtn.onclick = () => {
      const resetP = {};
      Object.entries(r.players || {}).forEach(([id, p]) => {
        resetP[id] = { ...p, isSpectatorMod: false, alive: true, exiledRound: 0, revealedThisRound: false, cards: [], specials: [] };
      });
      bunkerState.localFlipped = {};
      bunkerState.lastAnimatedRound = 0;
      if (r.isPublic) {
        registerPublicRoom({ mode: "bunker", code: r.code, name: r.roomName || r.code, players: Object.keys(resetP).length });
      }
      putBunkerRoom({
        ...r,
        phase: "LOBBY",
        roundNumber: 0,
        players: resetP,
        reactions: {},
        catastrophe: null,
        catastropheRevealed: false,
        bunkerCards: [],
        turnOrder: [],
        turnIndex: 0,
        activeEffects: [],
        lastSpecialEvent: null,
        diceEvent: null,
        nominees: [],
        voteQueue: [],
        voteTurnIndex: 0,
        votes: {},
        lastVoteTally: {},
        exiledPlayerId: "",
        tieCandidates: [],
        survived: false,
        winnerReason: "",
        recap: null,
        banner: "",
      });
    };
  }

  // Интерактивный веер карт: удержание + перетаскивание пальцем (scrubbing) + клик для переворота/применения
  const fan = document.getElementById("bk-hand-fan");
  if (fan && me && !me.isSpectatorMod) {
    let holdTimer = null;
    let scrubbing = false;
    let activeCardEl = null;

    const previewEl = (cardEl) => {
      if (!cardEl || cardEl === activeCardEl) return;
      if (activeCardEl) activeCardEl.classList.remove("scrub-lifted");
      activeCardEl = cardEl;
      cardEl.classList.add("scrub-lifted");
      const type = cardEl.dataset.handType;
      const slot = cardEl.dataset.handSlot;
      if (type === "special") {
        const sp = (me.specials || [])[Number(slot)];
        if (sp) showFullCardPreview(sp, "#f59e0b", "ОСОБОЕ УСЛОВИЕ", "", null, "special");
      } else {
        const c = (me.cards || []).find((x) => x.slot === slot);
        const meta = BUNKER_SLOT_META.find((m) => m.key === slot) || BUNKER_SLOT_META[0];
        if (c) showFullCardPreview(c, meta.color, meta.label, "", null, slot);
      }
    };

    let suppressNextClickUntil = 0;
    const endScrub = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (activeCardEl) { activeCardEl.classList.remove("scrub-lifted"); activeCardEl = null; }
      if (scrubbing) {
        scrubbing = false;
        suppressNextClickUntil = Date.now() + 260;
        hideFullCardPreview();
      }
    };

    fan.addEventListener("pointerdown", (e) => {
      const cardEl = e.target.closest(".bunker-fan-card");
      if (!cardEl) return;
      holdTimer = setTimeout(() => {
        scrubbing = true;
        previewEl(cardEl);
      }, 240);
    });

    fan.addEventListener("pointermove", (e) => {
      if (!scrubbing) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".bunker-fan-card");
      if (hit) previewEl(hit);
    });

    if (bunkerState._endScrubCleanup) {
      window.removeEventListener("pointerup", bunkerState._endScrubCleanup);
    }
    bunkerState._endScrubCleanup = endScrub;
    window.addEventListener("pointerup", endScrub, { once: false });
    fan.addEventListener("pointercancel", endScrub);

    fan.querySelectorAll(".bunker-fan-card").forEach((cardEl) => {
      cardEl.onclick = () => {
        if (scrubbing || Date.now() < suppressNextClickUntil) return;
        const type = cardEl.dataset.handType;
        const slot = cardEl.dataset.handSlot;
        if (type === "special") {
          const spIdx = Number(slot);
          const sp = (me.specials || [])[spIdx];
          if (!sp) return;
          const usable = isSpecialUsableNow(r, sp);
          showFullCardPreview(
            sp,
            "#f59e0b",
            "ОСОБОЕ УСЛОВИЕ",
            `${usable ? `<button class="btn-gold" id="bk-use-sp" style="margin-top:14px;">⚡ Применить карту</button>` : `<div style="margin-top:12px;color:var(--text-muted);font-size:12.5px;">${sp.used ? "Уже использована" : "Сейчас нельзя применить"}</div>`}
             <button class="btn-outline" id="bk-prev-close" style="margin-top:8px;">Закрыть</button>`,
            (ov) => {
              ov.querySelector("#bk-prev-close").onclick = hideFullCardPreview;
              const useBtn = ov.querySelector("#bk-use-sp");
              if (useBtn) useBtn.onclick = async () => { hideFullCardPreview(); await bunkerUseSpecial(spIdx); };
            },
            "special"
          );
        } else {
          const openTraitFullModal = () => {
            const latestR = bunkerState.room || r;
            const latestMe = latestR.players?.[bunkerState.myPlayerId] || me;
            const c = (latestMe.cards || []).find((x) => x.slot === slot);
            const meta = BUNKER_SLOT_META.find((m) => m.key === slot) || BUNKER_SLOT_META[0];
            if (!c) return;
            const profAlreadyOpen = (latestMe.cards || []).find((x) => x.slot === "profession")?.revealed;
            const canPublicReveal =
              latestR.phase === "TURNS" &&
              (latestR.turnOrder || [])[latestR.turnIndex] === latestMe.id &&
              !latestMe.revealedThisRound &&
              !c.revealed &&
              (latestR.roundNumber > 1 || profAlreadyOpen || slot === "profession");
            showFullCardPreview(
              c,
              meta.color,
              meta.label,
              `${canPublicReveal ? `<button class="btn-gold" id="bk-reveal-pub" style="margin-top:14px;">👁 Открыть эту карту всем</button>` : ""}
               <button class="btn-outline" id="bk-prev-close" style="margin-top:8px;">Закрыть</button>`,
              (ov) => {
                ov.querySelector("#bk-prev-close").onclick = hideFullCardPreview;
                const revBtn = ov.querySelector("#bk-reveal-pub");
                if (revBtn) revBtn.onclick = async () => { hideFullCardPreview(); await bunkerRevealMyCard(slot); };
              },
              slot
            );
          };

          // Плавный ручной 3D-переворот (~0.68с), а когда почти перевернулась - открываем полную карту!
          if (!bunkerState.localFlipped[slot]) {
            bunkerState.localFlipped[slot] = true;
            deps?.playCardFlip?.();
            cardEl.classList.remove("face-down");
            cardEl.classList.add("face-up", "flipping-hand");
            const card3d = cardEl.querySelector(".bk-flip3d-card");
            if (card3d) card3d.classList.add("is-flipped");
            setTimeout(() => {
              cardEl.classList.remove("flipping-hand");
              openTraitFullModal();
            }, 560);
            return;
          }
          openTraitFullModal();
        }
      };
    });
  }

  // Плавный 3D-переворот только что открытых карт других игроков на столе
  const newlyAnimCards = appEl.querySelectorAll("[data-tcard-animate='1']");
  if (newlyAnimCards.length > 0) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        newlyAnimCards.forEach((node) => {
          node.classList.add("is-flipped");
          node.removeAttribute("data-tcard-animate");
        });
      });
    });
  }
  // Записываем все открытые на столе карты в seenRevealedKeys
  playingList.forEach((pl) => {
    (pl.cards || []).forEach((c) => {
      if (c.revealed) bunkerState.seenRevealedKeys.add(`${pl.id}:${c.slot}`);
    });
  });
}

export async function bunkerAdminBotStep(botIds) {
  const r = bunkerState.room;
  if (!r) return null;
  const botSet = new Set(botIds || []);
  const prevMyId = bunkerState.myPlayerId;

  if (r.phase === "TURNS") {
    const curId = (r.turnOrder || [])[r.turnIndex];
    if (!curId || !botSet.has(curId)) return null;
    const bot = r.players?.[curId];
    if (!bot) return null;
    bunkerState.myPlayerId = curId;
    try {
      if (!bot.revealedThisRound) {
        const profCard = (bot.cards || []).find((c) => c.slot === "profession" && !c.revealed);
        const closedCard = (r.roundNumber === 1 && profCard)
          ? profCard
          : (bot.cards || []).find((c) => !c.revealed);
        if (closedCard) {
          await bunkerRevealMyCard(closedCard.slot);
          return `🤖 ${bot.name} открыл карту: ${closedCard.title || closedCard.slot}`;
        }
      }
      await bunkerNextTurn(false);
      return `🤖 ${bot.name} завершил свой ход`;
    } finally {
      bunkerState.myPlayerId = prevMyId;
    }
  }

  if (r.phase === "NOMINATION") {
    const curId = (r.voteQueue || [])[r.voteTurnIndex];
    if (!curId || !botSet.has(curId)) return null;
    const bot = r.players?.[curId];
    const alive = Object.values(r.players || {}).filter((p) => !p.isSpectatorMod && p.alive && p.id !== curId);
    const pick = alive.length ? alive[Math.floor(Math.random() * alive.length)] : null;
    bunkerState.myPlayerId = curId;
    try {
      await bunkerSubmitNomination(pick ? pick.id : "");
      return pick ? `🤖 ${bot?.name} выставил: ${pick.name}` : `🤖 ${bot?.name} пропустил выставление`;
    } finally {
      bunkerState.myPlayerId = prevMyId;
    }
  }

  if (r.phase === "VOTING") {
    const curId = (r.voteQueue || [])[r.voteTurnIndex];
    if (!curId || !botSet.has(curId)) return null;
    const bot = r.players?.[curId];
    const noms = (r.nominees || []).filter((id) => id !== curId);
    const pool = noms.length ? noms : (r.nominees || []);
    if (!pool.length) return null;
    const pickId = pool[Math.floor(Math.random() * pool.length)];
    bunkerState.myPlayerId = curId;
    try {
      await bunkerCastVote(pickId);
      return `🤖 ${bot?.name} проголосовал против: ${r.players?.[pickId]?.name || pickId}`;
    } finally {
      bunkerState.myPlayerId = prevMyId;
    }
  }

  if (r.phase === "EXILE_REVEAL" && r.pendingExilePlayerId && botSet.has(r.pendingExilePlayerId)) {
    const bot = r.players?.[r.pendingExilePlayerId];
    bunkerState.myPlayerId = r.pendingExilePlayerId;
    try {
      await bunkerRespondExileReveal(true);
      return `🤖 ${bot?.name} раскрыл оставшиеся карты при изгнании`;
    } finally {
      bunkerState.myPlayerId = prevMyId;
    }
  }

  return null;
}
