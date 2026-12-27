const LANG_KEY = "spy_app_lang";
const DOTA_VOICE_KEY = "spy_dota_voice_lang";
const DOTA_HERO_VOICES_KEY = "spy_dota_hero_voices";

let heroVoiceMap = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(DOTA_HERO_VOICES_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
})();

export function getHeroVoiceLang(heroId) {
  if (!heroId) return "en";
  return heroVoiceMap[heroId] === "ru" ? "ru" : "en";
}

export function setHeroVoiceLang(heroId, lang) {
  if (!heroId) return;
  heroVoiceMap[heroId] = lang === "ru" ? "ru" : "en";
  try {
    localStorage.setItem(DOTA_HERO_VOICES_KEY, JSON.stringify(heroVoiceMap));
  } catch {}
}

let currentLang = (() => {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === "en" ? "en" : "ru";
  } catch {
    return "ru";
  }
})();

let currentDotaVoiceLang = (() => {
  try {
    const saved = localStorage.getItem(DOTA_VOICE_KEY);
    return saved === "ru" ? "ru" : "en";
  } catch {
    return "en";
  }
})();

export function getAppLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === "en";
}

export function setAppLang(lang) {
  currentLang = lang === "en" ? "en" : "ru";
  try {
    localStorage.setItem(LANG_KEY, currentLang);
  } catch {}
}

export function getDotaVoiceLang() {
  return currentDotaVoiceLang;
}

export function setDotaVoiceLang(lang) {
  currentDotaVoiceLang = lang === "ru" ? "ru" : "en";
  try {
    localStorage.setItem(DOTA_VOICE_KEY, currentDotaVoiceLang);
  } catch {}
}

export function tr(ru, en) {
  return currentLang === "en" ? en : ru;
}

export function locName(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.nameEn || c.name || "") : (c.name || "");
}

export function locType(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.typeLabelEn || c.typeLabel || "") : (c.typeLabel || "");
}

export function locRarity(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.rarityLabelEn || c.rarityLabel || "") : (c.rarityLabel || "");
}

export function locDesc(c) {
  if (!c) return "";
  if (currentLang === "en") {
    return c.descriptionEn || c.hsDescriptionEn || c.description || c.hsDescription || "";
  }
  return c.description || c.hsDescription || "";
}

export function locStats(c) {
  if (!c) return [];
  if (currentLang === "en" && Array.isArray(c.statsEn) && c.statsEn.length > 0) return c.statsEn;
  return Array.isArray(c.stats) ? c.stats : [];
}

export function locArena(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.arenaEn || c.arena || "") : (c.arena || "");
}

export function locArenaLabel(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.arenaLabelEn || c.arenaLabel || "") : (c.arenaLabel || "");
}

export function locRoles(c) {
  if (!c) return [];
  if (currentLang === "en" && Array.isArray(c.rolesEn) && c.rolesEn.length > 0) return c.rolesEn;
  return Array.isArray(c.roles) ? c.roles : [];
}

export function locAbName(a) {
  if (!a) return "";
  return currentLang === "en" ? (a.nameEn || a.name || "") : (a.name || "");
}

export function locAbKind(a) {
  if (!a) return "";
  return currentLang === "en" ? (a.kindLabelEn || a.kindLabel || "") : (a.kindLabel || "");
}

export function locAbDesc(a) {
  if (!a) return "";
  return currentLang === "en" ? (a.descriptionEn || a.description || "") : (a.description || "");
}

export function locVarLabel(v) {
  if (!v) return "";
  return currentLang === "en" ? (v.labelEn || v.label || "") : (v.label || "");
}

export function locVarName(v) {
  if (!v) return "";
  return currentLang === "en" ? (v.nameEn || v.name || "") : (v.name || "");
}

export function locHsSet(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.hsSetEn || c.hsSet || "") : (c.hsSet || "");
}

export function locHsClassLabel(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.hsClassLabelEn || c.hsClassLabel || "") : (c.hsClassLabel || "");
}

export function locHsClasses(c) {
  if (!c) return [];
  if (currentLang === "en" && Array.isArray(c.hsClassesEn) && c.hsClassesEn.length > 0) return c.hsClassesEn;
  return Array.isArray(c.hsClasses) ? c.hsClasses : [];
}

export function locBgRaceLabel(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.bgRaceLabelEn || c.bgRaceLabel || "") : (c.bgRaceLabel || "");
}

export function locBgRaces(c) {
  if (!c) return [];
  if (currentLang === "en" && Array.isArray(c.bgRacesEn) && c.bgRacesEn.length > 0) return c.bgRacesEn;
  return Array.isArray(c.bgRaces) ? c.bgRaces : [];
}

export function locHeroPowerName(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.hsHeroPowerNameEn || c.hsHeroPowerName || "") : (c.hsHeroPowerName || "");
}

export function locHeroPowerText(c) {
  if (!c) return "";
  return currentLang === "en" ? (c.hsHeroPowerTextEn || c.hsHeroPowerText || "") : (c.hsHeroPowerText || "");
}

export function matchesSearch(c, q) {
  if (!q) return true;
  const n1 = (c.name || "").toLowerCase();
  const n2 = (c.nameEn || "").toLowerCase();
  return n1.includes(q) || n2.includes(q);
}

export function sortLocale() {
  return currentLang === "en" ? "en" : "ru";
}
