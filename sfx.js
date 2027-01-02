// Web Audio API procedural SFX + Modular New Year festive audio
import { isNewYearEnabled, isNewYearMusicEnabled, setNewYearMusicEnabled } from "./newyear.js?v=154";

let ctx = null;
let sfxEnabled = (() => {
  const saved = localStorage.getItem("spy_sound_enabled");
  return saved === null ? true : saved === "true";
})();

export const MENU_MUSIC_TRACKS = [
  { id: "menu_newyear", emoji: "🎄", label: "Новогодняя", desc: "Уютная праздничная классика", url: "assets/sfx/ny_music.m4a" },
  { id: "menu_lofi",    emoji: "☕", label: "Лоу-фай Чилл", desc: "Мягкий уютный лаунж", url: "assets/music/menu_lofi.m4a" },
  { id: "menu_synth",   emoji: "🌌", label: "Ретро Синтвейв", desc: "Неоновый бит 80-х", url: "assets/music/menu_synth.m4a" },
  { id: "menu_jazz",    emoji: "🎷", label: "Вечерний Джаз", desc: "Стильный клубный саксофон", url: "assets/music/menu_jazz.m4a" },
  { id: "menu_epic",    emoji: "✨", label: "Кино-Атмосфера", desc: "Глубокий атмосферный эмбиент", url: "assets/music/menu_epic.m4a" },
];

const GAME_MUSIC_URLS = {
  spy:       { url: "assets/music/game_spy.m4a", vol: 0.22 },
  mafia:     { url: "assets/music/game_mafia.m4a", vol: 0.20 },
  bunker:    { url: "assets/music/game_bunker.m4a", vol: 0.20 },
  whoami:    { url: "assets/music/game_whoami.m4a", vol: 0.22 },
  crocodile: { url: "assets/music/game_crocodile.m4a", vol: 0.22 },
  alias:     { url: "assets/music/game_alias.m4a", vol: 0.22 },
  activity:  { url: "assets/music/game_activity.m4a", vol: 0.22 },
};

let bgmAudio = null;
let bgmCurrentUrl = "";
let bgmUnlocked = false;
let currentRouteForMusic = "start";
let currentMafiaPhaseForMusic = "";

let selectedMenuTrackId = (() => {
  const saved = localStorage.getItem("variety_menu_music_track");
  if (saved && MENU_MUSIC_TRACKS.some((t) => t.id === saved)) return saved;
  return "menu_lofi";
})();

let gameMusicEnabled = (() => {
  const saved = localStorage.getItem("variety_game_music_enabled");
  return saved === null ? true : saved === "true";
})();

export function getMenuMusicTrackId() {
  return selectedMenuTrackId;
}

export function setMenuMusicTrackId(id) {
  if (!MENU_MUSIC_TRACKS.some((t) => t.id === id)) return;
  selectedMenuTrackId = id;
  localStorage.setItem("variety_menu_music_track", id);
  bgmUnlocked = true;
  if (!isMenuMusicEnabled()) setNewYearMusicEnabled(true);
  syncRouteMusic(currentRouteForMusic, currentMafiaPhaseForMusic);
}

export function isGameMusicEnabled() {
  return gameMusicEnabled;
}

export function setGameMusicEnabled(val) {
  gameMusicEnabled = Boolean(val);
  localStorage.setItem("variety_game_music_enabled", String(gameMusicEnabled));
  bgmUnlocked = true;
  syncRouteMusic(currentRouteForMusic, currentMafiaPhaseForMusic);
}

function resolveMusicForRoute(route, mafiaPhase = "") {
  if (route === "online_room" || route === "pass_count" || route === "pass_names" || route === "pass_reveal" || route === "pass_play" || route === "pass_result") {
    return gameMusicEnabled ? GAME_MUSIC_URLS.spy : null;
  }
  if (route === "mafia_room") {
    // В Мафии во время ночи/голосования играет собственная фазовая музыка
    if (["NIGHT", "VOTING", "NOMINATION", "EXILE_CHOICE", "VOTE_TIE"].includes(mafiaPhase)) return null;
    return gameMusicEnabled ? GAME_MUSIC_URLS.mafia : null;
  }
  if (route === "bunker_room") return gameMusicEnabled ? GAME_MUSIC_URLS.bunker : null;
  if (route === "whoami_room" || route === "whoami_offline") return gameMusicEnabled ? GAME_MUSIC_URLS.whoami : null;
  if (route === "crocodile_room" || route === "crocodile_offline") return gameMusicEnabled ? GAME_MUSIC_URLS.crocodile : null;
  if (route === "alias_room" || route === "alias_offline") return gameMusicEnabled ? GAME_MUSIC_URLS.alias : null;
  if (route === "activity_room") return gameMusicEnabled ? GAME_MUSIC_URLS.activity : null;

  // Меню / Лобби / Настройки / Профиль
  if (!isNewYearMusicEnabled()) return null;
  const track = MENU_MUSIC_TRACKS.find((t) => t.id === selectedMenuTrackId) || MENU_MUSIC_TRACKS[0];
  return { url: track.url, vol: 0.24 };
}

export function syncRouteMusic(route = currentRouteForMusic, mafiaPhase = "") {
  currentRouteForMusic = route || "start";
  currentMafiaPhaseForMusic = mafiaPhase || "";
  if (document.hidden) {
    if (bgmAudio && !bgmAudio.paused) {
      try { bgmAudio.pause(); } catch {}
    }
    return;
  }
  const target = resolveMusicForRoute(currentRouteForMusic, currentMafiaPhaseForMusic);
  if (!target) {
    if (bgmAudio && !bgmAudio.paused) {
      try { bgmAudio.pause(); } catch {}
    }
    return;
  }
  if (!bgmUnlocked) return;
  try {
    if (!bgmAudio || bgmCurrentUrl !== target.url) {
      if (bgmAudio) {
        try { bgmAudio.pause(); } catch {}
      }
      bgmCurrentUrl = target.url;
      bgmAudio = new Audio(target.url);
      bgmAudio.loop = true;
      bgmAudio.volume = target.vol;
      bgmAudio.play().catch(() => {});
    } else {
      bgmAudio.volume = target.vol;
      if (bgmAudio.paused) bgmAudio.play().catch(() => {});
    }
  } catch {}
}

export function syncNewYearMusic() {
  syncRouteMusic(currentRouteForMusic, currentMafiaPhaseForMusic);
}

const nyClipUrls = {
  start: "assets/sfx/ny_start.m4a",
  victory: "assets/sfx/ny_victory.m4a",
  defeat: "assets/sfx/ny_defeat.m4a",
  ura: "assets/sfx/ny_ura.m4a",
};

function playNyClip(kind, volume = 0.92, fallbackFn = null) {
  try {
    const a = new Audio(nyClipUrls[kind]);
    a.volume = volume;
    const p = a.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (fallbackFn) fallbackFn();
      });
    }
    return true;
  } catch {
    if (fallbackFn) fallbackFn();
    return false;
  }
}

document.addEventListener("visibilitychange", () => {
  syncRouteMusic(currentRouteForMusic, currentMafiaPhaseForMusic);
});

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

// Auto-unlock audio on first user gesture (required by iOS Safari)
function unlockOnce() {
  const c = getCtx();
  if (c && c.state === "suspended") c.resume().catch(() => {});
  if (!bgmUnlocked) {
    bgmUnlocked = true;
    syncRouteMusic(currentRouteForMusic, currentMafiaPhaseForMusic);
  }
}
["pointerdown", "touchstart", "click"].forEach((ev) => {
  window.addEventListener(ev, unlockOnce, { passive: true, once: true });
});

export function isSoundEnabled() {
  return sfxEnabled;
}

export function setSoundEnabled(val) {
  sfxEnabled = Boolean(val);
  localStorage.setItem("spy_sound_enabled", String(sfxEnabled));
}

export function isMenuMusicEnabled() {
  return isNewYearMusicEnabled();
}

export function setMenuMusicEnabled(val) {
  setNewYearMusicEnabled(Boolean(val));
  bgmUnlocked = true;
  syncRouteMusic(currentRouteForMusic, currentMafiaPhaseForMusic);
}

function playRichNote(ac, startAt, freq, dur, gainPeak, darker = false) {
  const master = ac.createGain();
  master.gain.setValueAtTime(0.0001, startAt);
  master.gain.linearRampToValueAtTime(gainPeak, startAt + 0.012);
  master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  master.connect(ac.destination);

  const partials = darker
    ? [
        [1.0, 0.72, "triangle"],
        [2.0, 0.18, "sine"],
        [1.5, 0.08, "sine"],
      ]
    : [
        [1.0, 0.65, "triangle"],
        [2.0, 0.24, "sine"],
        [3.0, 0.08, "sine"],
      ];

  partials.forEach(([mult, amp, type]) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * mult, startAt);
    g.gain.setValueAtTime(amp, startAt);
    osc.connect(g);
    g.connect(master);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.02);
  });
}

export function playUiDrop() {
  if (!sfxEnabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const g = ac.createGain();
    const g2 = ac.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(410, now);
    osc.frequency.exponentialRampToValueAtTime(1060, now + 0.068);

    osc2.type = "sine";
    osc2.frequency.setValueAtTime(830, now);
    osc2.frequency.exponentialRampToValueAtTime(2140, now + 0.055);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(0.032, now + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.058);

    osc.connect(g);
    osc2.connect(g2);
    g.connect(ac.destination);
    g2.connect(ac.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.095);
    osc2.stop(now + 0.065);
  } catch {}
}

export function playCardFlip() {
  if (!sfxEnabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    // Soft paper whoosh (bandpass noise)
    const len = Math.floor(ac.sampleRate * 0.14);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(Math.sin((Math.PI * i) / len), 1.4);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + 0.13);
    filter.Q.value = 1.1;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.32, now);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);

    // Soft snap click
    const snap = ac.createOscillator();
    const sg = ac.createGain();
    snap.type = "triangle";
    snap.frequency.setValueAtTime(520, now + 0.035);
    snap.frequency.exponentialRampToValueAtTime(190, now + 0.095);
    sg.gain.setValueAtTime(0.0001, now + 0.035);
    sg.gain.linearRampToValueAtTime(0.16, now + 0.042);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    snap.connect(sg);
    sg.connect(ac.destination);
    snap.start(now + 0.035);
    snap.stop(now + 0.11);
  } catch {}
}

export function playCardToDeck() {
  if (!sfxEnabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    // 1) Soft paper slide onto card stack
    const len = Math.floor(ac.sampleRate * 0.14);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(Math.sin((Math.PI * i) / len), 1.2);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.13);
    bp.Q.value = 1.4;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.38, now);
    src.connect(bp);
    bp.connect(g);
    g.connect(ac.destination);
    src.start(now);

    // 2) Muted deck stack thud at 88ms
    const thud = ac.createOscillator();
    const tg = ac.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(165, now + 0.088);
    thud.frequency.exponentialRampToValueAtTime(85, now + 0.18);
    tg.gain.setValueAtTime(0.0001, now + 0.088);
    tg.gain.linearRampToValueAtTime(0.28, now + 0.095);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    thud.connect(tg);
    tg.connect(ac.destination);
    thud.start(now + 0.088);
    thud.stop(now + 0.20);

    // 3) Subtle crisp card-edge alignment tap at 112ms
    const edge = ac.createOscillator();
    const eg = ac.createGain();
    edge.type = "triangle";
    edge.frequency.setValueAtTime(880, now + 0.112);
    eg.gain.setValueAtTime(0.0001, now + 0.112);
    eg.gain.linearRampToValueAtTime(0.07, now + 0.116);
    eg.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
    edge.connect(eg);
    eg.connect(ac.destination);
    edge.start(now + 0.112);
    edge.stop(now + 0.16);
  } catch {}
}

function playClassicGameStart() {
  const ac = getCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    playRichNote(ac, t + 0.0, 293.66, 0.55, 0.22); // D4
    playRichNote(ac, t + 0.09, 440.0, 0.50, 0.24); // A4
    playRichNote(ac, t + 0.18, 587.33, 0.44, 0.28); // D5
    playRichNote(ac, t + 0.28, 739.99, 0.38, 0.26); // F#5
  } catch {}
}

function playClassicVictory() {
  const ac = getCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    playRichNote(ac, t + 0.0, 523.25, 0.42, 0.22); // C5
    playRichNote(ac, t + 0.10, 659.25, 0.42, 0.24); // E5
    playRichNote(ac, t + 0.20, 783.99, 0.46, 0.26); // G5
    playRichNote(ac, t + 0.32, 1046.5, 0.62, 0.30); // C6
    playRichNote(ac, t + 0.32, 523.25, 0.62, 0.15);
    playRichNote(ac, t + 0.32, 659.25, 0.62, 0.13);
    playRichNote(ac, t + 0.32, 783.99, 0.62, 0.14);
  } catch {}
}

function playClassicDefeat() {
  const ac = getCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    playRichNote(ac, t + 0.0, 311.13, 0.28, 0.24, true); // Eb4
    playRichNote(ac, t + 0.18, 293.66, 0.28, 0.23, true); // D4
    playRichNote(ac, t + 0.36, 261.63, 0.32, 0.22, true); // C4
    playRichNote(ac, t + 0.54, 196.0, 0.45, 0.28, true); // G3
    playRichNote(ac, t + 0.54, 155.56, 0.45, 0.18, true); // Eb3
  } catch {}
}

export function playGameStart() {
  if (!sfxEnabled) return;
  if (isNewYearEnabled()) {
    playNyClip("start", 0.94, playClassicGameStart);
    return;
  }
  playClassicGameStart();
}

export function playVictory() {
  if (!sfxEnabled) return;
  if (isNewYearEnabled()) {
    playNyClip("victory", 0.94, playClassicVictory);
    return;
  }
  playClassicVictory();
}

export function playNewYearUra() {
  if (!sfxEnabled) return;
  playNyClip("ura", 1.0, playClassicVictory);
}

export function playBunkerDrum() {
  if (!sfxEnabled) return;
  try {
    const a = new Audio("assets/sfx/bunker_drum.m4a?v=88");
    a.volume = 0.95;
    a.play().catch(() => {});
  } catch {}
}

export function playDiceBounce(bounce = 1) {
  if (!sfxEnabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    const strength = bounce === 1 ? 1.0 : bounce === 2 ? 0.68 : 0.44;
    const pitchMul = bounce === 1 ? 1.0 : bounce === 2 ? 1.14 : 1.28;

    // 1) Crisp ivory/resin high click
    const click = ac.createOscillator();
    const cg = ac.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(1650 * pitchMul, now);
    click.frequency.exponentialRampToValueAtTime(420 * pitchMul, now + 0.048);
    cg.gain.setValueAtTime(0.0001, now);
    cg.gain.linearRampToValueAtTime(0.28 * strength, now + 0.003);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    click.connect(cg);
    cg.connect(ac.destination);
    click.start(now);
    click.stop(now + 0.06);

    // 2) Armored steel tabletop low resonant thud
    const thud = ac.createOscillator();
    const tg = ac.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(215 * pitchMul, now);
    thud.frequency.exponentialRampToValueAtTime(78, now + 0.09);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.32 * strength, now + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    thud.connect(tg);
    tg.connect(ac.destination);
    thud.start(now);
    thud.stop(now + 0.10);

    // 3) Micro transient clack noise
    const len = Math.floor(ac.sampleRate * 0.032);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const nsrc = ac.createBufferSource();
    nsrc.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400 * pitchMul;
    bp.Q.value = 1.6;
    const ng = ac.createGain();
    ng.gain.value = 0.24 * strength;
    nsrc.connect(bp);
    bp.connect(ng);
    ng.connect(ac.destination);
    nsrc.start(now);
  } catch {}
}

export function playAchievementUnlock() {
  if (!sfxEnabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    playRichNote(ac, t + 0.0, 659.25, 0.24, 0.22); // E5
    playRichNote(ac, t + 0.09, 830.61, 0.24, 0.24); // G#5
    playRichNote(ac, t + 0.18, 987.77, 0.28, 0.26); // B5
    playRichNote(ac, t + 0.28, 1318.51, 0.68, 0.30); // E6
    playRichNote(ac, t + 0.28, 659.25, 0.62, 0.13);
    playRichNote(ac, t + 0.40, 1661.22, 0.50, 0.14); // G#6 sparkle
    playRichNote(ac, t + 0.50, 1975.53, 0.46, 0.10); // B6 sparkle
  } catch {}
}

export function playDefeat() {
  if (!sfxEnabled) return;
  if (isNewYearEnabled()) {
    playNyClip("defeat", 0.94, playClassicDefeat);
    return;
  }
  playClassicDefeat();
}

// ============================================================
// TIMER TICK (ACCELERATING) & PHASE CHIME FOR MAFIA AUTO-HOST
// ============================================================
export function playTimerTick(urgency = 0) {
  // urgency: 0 = normal (>10s), 1 = medium (5..10s), 2 = urgent (<=5s)
  if (!sfxEnabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    const freq = urgency >= 2 ? 1280 : urgency === 1 ? 980 : 760;
    const vol = urgency >= 2 ? 0.24 : urgency === 1 ? 0.17 : 0.11;
    osc.type = urgency >= 2 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.045);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {}
}

export function playTimerEndBell() {
  if (!sfxEnabled) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    playRichNote(ac, now, 523.25, 0.55, 0.22);
    playRichNote(ac, now + 0.08, 392.0, 0.72, 0.24, true);
  } catch {}
}

// ============================================================
// BUNKER SOUNDBOARD (8 PROCEDURAL PARTY EFFECTS)
// ============================================================
export const BUNKER_SOUNDBOARD_ITEMS = [
  { id: "drumroll", emoji: "🥁", label: "Дробь" },
  { id: "trombone", emoji: "🎺", label: "Провал" },
  { id: "gong", emoji: "🥊", label: "Гонг" },
  { id: "applause", emoji: "👏", label: "Браво" },
  { id: "siren", emoji: "🚨", label: "Сирена" },
  { id: "seagull", emoji: "🐦", label: "Чайка" },
  { id: "boom", emoji: "💥", label: "Бабах" },
  { id: "fart", emoji: "💩", label: "Пук" },
];

const sbAudioCache = {};
export function playSoundboardEffect(soundId) {
  if (!sfxEnabled) return;
  const known = BUNKER_SOUNDBOARD_ITEMS.some((x) => x.id === soundId);
  if (known) {
    try {
      let audio = sbAudioCache[soundId];
      if (!audio) {
        audio = new Audio(`assets/sfx/sb_${encodeURIComponent(soundId)}.mp3?v=154`);
        audio.preload = "auto";
        sbAudioCache[soundId] = audio;
      }
      audio.volume = 0.95;
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => playSoundboardSynthFallback(soundId));
      }
      return;
    } catch {}
  }
  playSoundboardSynthFallback(soundId);
}

function playSoundboardSynthFallback(soundId) {
  const ac = getCtx();
  if (!ac) return;
  try {
    const now = ac.currentTime;
    if (soundId === "drumroll") {
      for (let i = 0; i < 16; i++) {
        const t = now + i * 0.075;
        const len = Math.floor(ac.sampleRate * 0.055);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 2.2);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const bp = ac.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1100 + (i % 2) * 260;
        const g = ac.createGain();
        g.gain.value = 0.14 + (i / 16) * 0.22;
        src.connect(bp);
        bp.connect(g);
        g.connect(ac.destination);
        src.start(t);
      }
      playRichNote(ac, now + 1.24, 196, 0.55, 0.30, true);
    } else if (soundId === "trombone") {
      const notes = [
        [293.66, 0.0, 0.34],
        [277.18, 0.36, 0.34],
        [261.63, 0.72, 0.34],
        [246.94, 1.08, 0.85],
      ];
      notes.forEach(([freq, off, dur], idx) => {
        const osc = ac.createOscillator();
        const filt = ac.createBiquadFilter();
        const g = ac.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + off);
        if (idx === 3) {
          osc.frequency.linearRampToValueAtTime(freq * 0.90, now + off + dur);
        }
        filt.type = "lowpass";
        filt.frequency.value = 920;
        g.gain.setValueAtTime(0.0001, now + off);
        g.gain.linearRampToValueAtTime(0.22, now + off + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + off + dur);
        osc.connect(filt);
        filt.connect(g);
        g.connect(ac.destination);
        osc.start(now + off);
        osc.stop(now + off + dur + 0.04);
      });
    } else if (soundId === "gong") {
      [110, 165, 233, 311, 466].forEach((f, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.97, now + 1.8);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.26 / (i + 1), now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 1.95);
      });
    } else if (soundId === "applause") {
      for (let i = 0; i < 18; i++) {
        const t = now + i * 0.065 + Math.random() * 0.025;
        const len = Math.floor(ac.sampleRate * 0.08);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 1.8);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const bp = ac.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1400 + Math.random() * 900;
        bp.Q.value = 0.8;
        const g = ac.createGain();
        g.gain.value = 0.22 * (1 - i / 22);
        src.connect(bp);
        bp.connect(g);
        g.connect(ac.destination);
        src.start(t);
      }
    } else if (soundId === "siren") {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sawtooth";
      const filt = ac.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 1400;
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.45);
      osc.frequency.linearRampToValueAtTime(440, now + 0.90);
      osc.frequency.linearRampToValueAtTime(880, now + 1.35);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      osc.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 1.6);
    } else if (soundId === "seagull") {
      [0, 0.36].forEach((off) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1600, now + off);
        osc.frequency.exponentialRampToValueAtTime(2400, now + off + 0.09);
        osc.frequency.exponentialRampToValueAtTime(1050, now + off + 0.28);
        g.gain.setValueAtTime(0.0001, now + off);
        g.gain.linearRampToValueAtTime(0.24, now + off + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.30);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.32);
      });
    } else if (soundId === "boom") {
      const len = Math.floor(ac.sampleRate * 0.75);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 1.5);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(420, now);
      lp.frequency.exponentialRampToValueAtTime(65, now + 0.7);
      const g = ac.createGain();
      g.gain.value = 0.55;
      src.connect(lp);
      lp.connect(g);
      g.connect(ac.destination);
      src.start(now);
      const sub = ac.createOscillator();
      const sg = ac.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(120, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 0.6);
      sg.gain.setValueAtTime(0.36, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      sub.connect(sg);
      sg.connect(ac.destination);
      sub.start(now);
      sub.stop(now + 0.68);
    } else if (soundId === "fart") {
      const osc = ac.createOscillator();
      const lfo = ac.createOscillator();
      const lfoG = ac.createGain();
      const lp = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.52);
      lfo.frequency.value = 26;
      lfoG.gain.value = 28;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      lp.type = "lowpass";
      lp.frequency.value = 340;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ac.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.58);
      osc.stop(now + 0.58);
    }
  } catch {}
}
