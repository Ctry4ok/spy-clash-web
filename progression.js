// Progression system: Levels, XP, Unlockable Funny Frames & Titles, Tiered Achievements (Bronze/Silver/Gold)

export const AVATAR_FRAMES = [
  { id: "default", minLevel: 1, emoji: "⭕", name: "Обычная", cssClass: "frame-default" },
  { id: "turquoise_crystals", minLevel: 1, exclusiveUserIds: ["-1", "55555"], emoji: "👒", name: "Пятый гир", cssClass: "frame-turquoise" },
  { id: "tape", minLevel: 2, emoji: "🧻", name: "Бумажный скотч", cssClass: "frame-tape" },
  { id: "poop", minLevel: 3, emoji: "💩", name: "Коричневый люкс", cssClass: "frame-poop" },
  { id: "fire", minLevel: 5, emoji: "🔥", name: "Огненная", cssClass: "frame-fire" },
  { id: "rad", minLevel: 7, emoji: "☢️", name: "Радиация", cssClass: "frame-rad" },
  { id: "neon", minLevel: 10, emoji: "🕵️", name: "Неон-шпион", cssClass: "frame-neon" },
  { id: "velvet", minLevel: 12, emoji: "🎩", name: "Бархат мафии", cssClass: "frame-velvet" },
  { id: "ice", minLevel: 15, emoji: "❄️", name: "Ледяной кристалл", cssClass: "frame-ice" },
  { id: "crown", minLevel: 20, emoji: "👑", name: "Золотая корона", cssClass: "frame-crown" },
  { id: "rainbow", minLevel: 25, emoji: "🌈", name: "Переливающаяся легенда", cssClass: "frame-rainbow" },
];

export const PLAYER_TITLES = [
  { id: "t_look", minLevel: 1, text: "Просто зашел посмотреть" },
  { id: "t_novice", minLevel: 1, text: "Неутомимый наблюдатель" },
  { id: "t_tea", minLevel: 1, text: "Пьёт чай, пока всё горит" },
  { id: "t_quiet", minLevel: 2, text: "Подозрительно молчит" },
  { id: "t_meme", minLevel: 2, text: "Главный мем-дилер" },
  { id: "t_poop", minLevel: 3, text: "Кидает какашки первым" },
  { id: "t_luck", minLevel: 3, text: "Везучий по случайности" },
  { id: "t_vibe", minLevel: 4, text: "На чилле, на расслабоне" },
  { id: "t_peace", minLevel: 5, text: "Клянусь, я мирный!" },
  { id: "t_trust", minLevel: 5, text: "Мне можно верить (нет)" },
  { id: "t_sigma", minLevel: 6, text: "Тихий сигма за столом" },
  { id: "t_r1", minLevel: 7, text: "Выгнали в 1-м раунде" },
  { id: "t_bluff", minLevel: 8, text: "Блефует даже во сне" },
  { id: "t_drama", minLevel: 9, text: "Король драмы и споров" },
  { id: "t_flip", minLevel: 10, text: "Мастер переобувания" },
  { id: "t_gigachad", minLevel: 11, text: "Абсолютный гигачад" },
  { id: "t_eyes", minLevel: 12, text: "Спит с открытыми глазами" },
  { id: "t_mind", minLevel: 13, text: "Читает мысли по мимике" },
  { id: "t_clutch", minLevel: 14, text: "Король клатчей 1 в 5" },
  { id: "t_sofa", minLevel: 15, text: "Пережил апокалипсис на диване" },
  { id: "t_chaos", minLevel: 16, text: "Агент чистого хаоса" },
  { id: "t_oracle", minLevel: 18, text: "Знал всё с первой минуты" },
  { id: "t_dir", minLevel: 20, text: "Директор бункера" },
  { id: "t_boss", minLevel: 22, text: "Финальный босс компании" },
  { id: "t_liar", minLevel: 25, text: "Главный обманщик компании" },
  { id: "t_goat", minLevel: 28, text: "Живая легенда тусовки" },
  { id: "t_g5", minLevel: 30, text: "Пятый гир за столом" },
  { id: "t_immortal", minLevel: 35, text: "Неубиваемый ветеран" },
];

export const ACHIEVEMENTS = [
  {
    id: "commissar_n1",
    emoji: "🕵️",
    title: "Комиссар от бога",
    desc: "Найти мафию в 1-ю ночь",
    tiers: [1, 3, 10],
  },
  {
    id: "spy_wins",
    emoji: "🔪",
    title: "Неуловимый шпион",
    desc: "Победить за Шпиона",
    tiers: [1, 5, 15],
  },
  {
    id: "sherlock_wins",
    emoji: "🔍",
    title: "Шерлок",
    desc: "Победить за мирного в Шпионе",
    tiers: [3, 10, 25],
  },
  {
    id: "mafia_wins",
    emoji: "🎩",
    title: "Крестный отец",
    desc: "Победить за Мафию",
    tiers: [1, 5, 15],
  },
  {
    id: "doctor_saves",
    emoji: "🩺",
    title: "Ангел-хранитель",
    desc: "Спасти игрока за Доктора ночью",
    tiers: [1, 3, 10],
  },
  {
    id: "bunker_wins",
    emoji: "☢️",
    title: "Выживший",
    desc: "Попасть в Бункер и победить",
    tiers: [1, 5, 15],
  },
  {
    id: "bunker_specials",
    emoji: "⚡",
    title: "Тактик бункера",
    desc: "Применить карты Особых условий",
    tiers: [3, 10, 25],
  },
  {
    id: "bunker_reactions",
    emoji: "💩",
    title: "Король реакций",
    desc: "Отправить реакции за столом Бункера",
    tiers: [10, 50, 150],
  },
  {
    id: "total_games",
    emoji: "🎮",
    title: "Ветеран Variety",
    desc: "Сыграть партий всего",
    tiers: [5, 20, 50],
  },
];

export const TIER_META = [
  { tier: 1, key: "bronze", label: "Бронза", icon: "🥉", color: "#cd7f32", xpBonus: 25 },
  { tier: 2, key: "silver", label: "Серебро", icon: "🥈", color: "#cbd5e1", xpBonus: 50 },
  { tier: 3, key: "gold", label: "Золото", icon: "🥇", color: "#facc15", xpBonus: 100 },
];

export function xpNeededForLevel(level) {
  const n = Math.max(0, level - 1);
  return 100 + n * 60 + n * n * 25;
}

export function levelInfoFromXp(totalXp) {
  let rem = Math.max(0, Math.floor(Number(totalXp || 0)));
  let level = 1;
  while (rem >= xpNeededForLevel(level) && level < 100) {
    rem -= xpNeededForLevel(level);
    level += 1;
  }
  const nextXp = xpNeededForLevel(level);
  const pct = Math.min(100, Math.round((rem / Math.max(1, nextXp)) * 100));
  return { level, currentXp: rem, nextXp, pct, totalXp: Math.max(0, Math.floor(Number(totalXp || 0))) };
}

export function getFrameById(id) {
  return AVATAR_FRAMES.find((f) => f.id === id) || AVATAR_FRAMES[0];
}

export function getTitleById(id) {
  if (!id) return null;
  return PLAYER_TITLES.find((t) => t.id === id) || null;
}

export function frameClassFor(userObj) {
  const f = getFrameById(userObj?.selectedFrame);
  return f ? f.cssClass : "frame-default";
}

export function titleTextFor(userObj) {
  if (!userObj?.selectedTitle) return "";
  const t = PLAYER_TITLES.find((x) => x.id === userObj.selectedTitle);
  return t ? t.text : "";
}

export function computeSpyXp(wasSpy, won) {
  if (!won) return 15;
  return wasSpy ? 55 : 35;
}

export function computeMafiaXp(roleId, won) {
  if (!won) return 20;
  if (roleId === "maniac") return 90;
  if (roleId === "mafia") return 70;
  if (roleId === "commissar" || roleId === "doctor" || roleId === "butterfly") return 65;
  return 55;
}

export function computeBunkerXp(won) {
  return won ? 85 : 25;
}

export function getAchievementTier(ach, count) {
  const c = Number(count || 0);
  if (c >= ach.tiers[2]) return 3;
  if (c >= ach.tiers[1]) return 2;
  if (c >= ach.tiers[0]) return 1;
  return 0;
}

export function findNewlyUnlockedTiers(prevCounters, nextCounters) {
  const unlocked = [];
  for (const ach of ACHIEVEMENTS) {
    const prevT = getAchievementTier(ach, prevCounters?.[ach.id] || 0);
    const nextT = getAchievementTier(ach, nextCounters?.[ach.id] || 0);
    if (nextT > prevT) {
      for (let t = prevT + 1; t <= nextT; t++) {
        const tm = TIER_META[t - 1];
        unlocked.push({ ach, tier: t, tierMeta: tm });
      }
    }
  }
  return unlocked;
}
