// Авторская векторная графика и оформление карт Бункера 2.0 (индустриальный постерный стиль)
// 100% офлайн SVG без внешних ссылок - чётко на любом экране iPhone/ПК!

export const BUNKER_PACK_BADGES = {
  classic: { badge: "К", title: "Классика 3.3", emoji: "🛡️", color: "#e8c872" },
  dark:    { badge: "Б", title: "Бункер-Б",     emoji: "💀", color: "#ef4444" },
  alpha:   { badge: "А", title: "Поколение Альфа", emoji: "📱", color: "#38bdf8" },
  fantasy: { badge: "Ф", title: "Фэнтези и расы", emoji: "🧬", color: "#c084fc" },
};

export const BUNKER_FRAME_THEMES = {
  profession: { label: "ПРОФЕССИЯ", frame: "#e2e8f0", frameDark: "#94a3b8", headerBg: "#1f242c", textAccent: "#facc15", plate1: "#f5cc27", plate2: "#d89e0c" },
  race:       { label: "БИОЛОГИЯ",  frame: "#f97316", frameDark: "#9a3412", headerBg: "#271a12", textAccent: "#fdba74", plate1: "#f5cc27", plate2: "#d99b0e" },
  health:     { label: "ЗДОРОВЬЕ",  frame: "#ef4444", frameDark: "#991b1b", headerBg: "#291416", textAccent: "#fca5a5", plate1: "#f5cc27", plate2: "#d89e0c" },
  hobby:      { label: "ХОББИ",     frame: "#65a30d", frameDark: "#365314", headerBg: "#182414", textAccent: "#bef264", plate1: "#f5cc27", plate2: "#d89e0c" },
  luggage:    { label: "БАГАЖ",     frame: "#2563eb", frameDark: "#1e3a8a", headerBg: "#131c2e", textAccent: "#93c5fd", plate1: "#f5cc27", plate2: "#d89e0c" },
  fact:       { label: "ФАКТЫ",     frame: "#06b6d4", frameDark: "#155e75", headerBg: "#11242b", textAccent: "#67e8f9", plate1: "#f5cc27", plate2: "#d89e0c" },
  character:  { label: "ХАРАКТЕР",  frame: "#eab308", frameDark: "#854d0e", headerBg: "#262010", textAccent: "#fde047", plate1: "#f5cc27", plate2: "#d89e0c" },
  phobia:     { label: "ФОБИЯ",     frame: "#a855f7", frameDark: "#581c87", headerBg: "#21152c", textAccent: "#d8b4fe", plate1: "#f5cc27", plate2: "#d89e0c" },
  special:    { label: "ОСОБОЕ",    frame: "#f59e0b", frameDark: "#92400e", headerBg: "#291d0e", textAccent: "#fde68a", plate1: "#1f1810", plate2: "#120e09" },
};

// Набор готовых цельных Nano Banana WebP-карт (остальные без 404 рисуются в постерном стиле)
export const BUNKER_READY_CARD_IDS = new Set([
  "bk_3d_printer", "bk_3dprint", "bk_apiary", "bk_armory", "bk_camera", "bk_coffee", "bk_cold", "bk_comm", "bk_cryo", "bk_distillery", "bk_door", "bk_farm", "bk_filter", "bk_fire", "bk_food", "bk_food_book", "bk_gym", "bk_hydro", "bk_jammed_door", "bk_lab", "bk_leak", "bk_lib", "bk_med", "bk_med_empty", "bk_mold", "bk_mystic_room", "bk_noise", "bk_power", "bk_raiders", "bk_rats", "bk_robot_psych", "bk_rover", "bk_sewage", "bk_shortcircuit", "bk_solar", "bk_th_arcade", "bk_th_ball_lightning", "bk_th_chores", "bk_th_cyber_lock", "bk_th_flood_wing", "bk_th_mushrooms", "bk_th_raiders", "bk_th_stress_virus", "bk_throne", "bk_tight", "bk_underground_river", "bk_vent", "bk_water", "bk_workshop", "cat_acid_rain", "cat_ai", "cat_alien_trial", "cat_aliens", "cat_amnesia", "cat_asteroid", "cat_cryo_fog", "cat_cyber_blackout", "cat_darkness", "cat_drought", "cat_dust_storm", "cat_earth_stop", "cat_flood", "cat_fungi", "cat_ice", "cat_insects", "cat_magic", "cat_magnetic", "cat_moon_fall", "cat_nanobots", "cat_nature_revolt", "cat_nuclear", "cat_ocean", "cat_pandemic_dark", "cat_sun", "cat_time", "cat_volcano", "cat_zombie", "ch_adventurer", "ch_aggressive", "ch_altruist", "ch_brave", "ch_calm", "ch_coward", "ch_cunning", "ch_curious", "ch_cynic", "ch_debater", "ch_diplomatic", "ch_dreamer", "ch_egoist", "ch_empath", "ch_fatalist", "ch_gambler", "ch_gossip", "ch_greedy", "ch_honest", "ch_humorous", "ch_kind", "ch_lazy", "ch_leader", "ch_loner", "ch_observer", "ch_optimist", "ch_paranoid", "ch_pedantic", "ch_perfectionist", "ch_prankster", "ch_protective", "ch_schemer", "ch_stoic", "ch_strategist", "ch_strict", "ch_stubborn", "ch_vengeful", "ch_workaholic", "fc_7_langs", "fc_all_hands", "fc_bad_cook", "fc_black_belt", "fc_bunker_owner", "fc_calm_voice", "fc_plane_crash", "fc_secret_stash", "fc_taiga", "hb_archery", "hb_astronomy", "hb_beekeeping", "hb_boardgames", "hb_brewing", "hb_calligraphy", "hb_candles", "hb_cardtricks", "hb_carpentry", "hb_chat_flood", "hb_cheese", "hb_chemistry", "hb_chess", "hb_collecting", "hb_cooking", "hb_diving", "hb_dogs", "hb_drawing", "hb_drones", "hb_dumplings", "hb_electronics", "hb_fencing", "hb_firstaid", "hb_fishing", "hb_garden", "hb_guitar", "hb_herbal", "hb_knitting", "hb_languages", "hb_lockpick", "hb_martial", "hb_massage", "hb_mechanics", "hb_moonshine", "hb_nails", "hb_origami", "hb_parkour", "hb_pottery", "hb_sewing", "hb_speedcube", "hb_standup", "hb_survival", "hb_tarot", "hb_tiktok", "hb_ventriloq", "hb_woodcarving", "hb_yoga", "hl_adrenaline", "hl_ageless", "hl_anemia", "hl_anosmia", "hl_arthritis", "hl_asexual", "hl_asthma", "hl_back_pain", "hl_bad_hearing", "hl_bad_knee", "hl_cold_res", "hl_colorblind", "hl_diabetes", "hl_double_lungs", "hl_dust_allergy", "hl_epilepsy", "hl_gluten", "hl_hemophilia", "hl_high_fert", "hl_immune_weak", "hl_infertile", "hl_insomnia", "hl_iron_immune", "hl_low_food", "hl_metal_allergy", "hl_migraine", "hl_mute", "hl_nearsight", "hl_night_vision", "hl_nightvision", "hl_no_pain", "hl_obesity", "hl_perfect", "hl_photophobia", "hl_pregnant", "hl_prosthetic", "hl_rad_immune", "hl_rad_sick", "hl_regen", "hl_sclerosis", "hl_sleepwalk", "hl_spitting", "hl_sterile_mut", "hl_strong_lungs", "hl_supervision", "hl_two_hearts", "hl_two_hearts_kidneys", "hl_ulcer", "hl_universal_blood", "hl_weak_heart", "ph_alone", "ph_blood", "ph_claustro", "ph_crowds", "ph_dark", "ph_doctors", "ph_fire", "ph_germs", "ph_heights", "ph_noise", "ph_none", "ph_open", "ph_poison", "ph_rats", "ph_robots", "ph_silence", "ph_spiders", "ph_water", "pr_actor", "pr_agronomist", "pr_alchemist", "pr_antiquarian", "pr_archaeologist", "pr_astronomer", "pr_athlete", "pr_barista", "pr_bartender", "pr_beekeeper", "pr_bioengineer", "pr_biologist", "pr_blogger", "pr_builder", "pr_chemist", "pr_collector", "pr_cook", "pr_cryptographer", "pr_cybersec", "pr_dentist", "pr_detective", "pr_dispatcher", "pr_driver", "pr_drone_op", "pr_ecologist", "pr_electrician", "pr_engineer", "pr_firefighter", "pr_forester", "pr_gamer", "pr_geologist", "pr_glassblower", "pr_hunter", "pr_illusionist", "pr_k9", "pr_lawyer", "pr_librarian", "pr_masseur", "pr_miner", "pr_musician", "pr_perfumer", "pr_pharmacist", "pr_pilot", "pr_plumber", "pr_politician", "pr_priest", "pr_proctologist", "pr_programmer", "pr_psychologist", "pr_robber", "pr_seamstress_med", "pr_seismologist", "pr_smith", "pr_soldier", "pr_speleologist", "pr_stableman", "pr_stalker", "pr_streamer", "pr_stuntman", "pr_submariner", "pr_surgeon", "pr_tailor", "pr_tamer", "pr_tattoo", "pr_teacher", "pr_thief", "pr_unemployed", "pr_vet", "pr_virologist", "pr_watchmaker", "rc_android", "rc_angel", "rc_cat_mutant", "rc_catfolk", "rc_centaur", "rc_cyborg", "rc_demon", "rc_dragonborn", "rc_drow", "rc_dryad", "rc_dwarf", "rc_elf", "rc_fairy", "rc_gargoyle", "rc_goblin", "rc_golem", "rc_human", "rc_human_elder", "rc_human_genz", "rc_human_mature", "rc_human_sterile", "rc_human_young", "rc_humanoid", "rc_lizardfolk", "rc_merfolk", "rc_minotaur", "rc_myconid", "rc_naga", "rc_orc", "rc_phoenix", "rc_shade", "rc_shapeshifter", "rc_siren", "rc_slime", "rc_symbiote", "rc_troll", "rc_vampire", "rc_werewolf"
]);

function formatAgeYearsRu(n) {
  const abs = Math.abs(Math.trunc(Number(n) || 0));
  const m100 = abs % 100;
  const m10 = abs % 10;
  const word = m100 >= 11 && m100 <= 14 ? "лет" : m10 === 1 ? "год" : m10 >= 2 && m10 <= 4 ? "года" : "лет";
  return `${abs} ${word}`;
}

function esc(s) {
  return String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

// 46+ уникальных авторских векторных иллюстраций (контрастный постерный стиль)
export function getBunkerArtSvg(artKey, darkScene = false) {
  const ink = darkScene ? "#f8fafc" : "#18181b";
  const hi  = darkScene ? "#facc15" : "#ffffff";
  const acc = darkScene ? "#ef4444" : "#27272a";
  const sub = darkScene ? "#38bdf8" : "#404040";
  const shapes = {
    radiation: `
      <circle cx="50" cy="50" r="10" fill="${ink}"/>
      <path d="M50 36 L34 12 A42 42 0 0 1 66 12 Z" fill="${ink}"/>
      <path d="M62 57 L88 57 A42 42 0 0 1 72 86 Z" fill="${ink}"/>
      <path d="M38 57 L12 57 A42 42 0 0 0 28 86 Z" fill="${ink}"/>
      <circle cx="50" cy="50" r="14" fill="none" stroke="${hi}" stroke-width="3.5"/>
    `,
    biohazard: `
      <circle cx="50" cy="34" r="16" fill="none" stroke="${ink}" stroke-width="7"/>
      <circle cx="35" cy="60" r="16" fill="none" stroke="${ink}" stroke-width="7"/>
      <circle cx="65" cy="60" r="16" fill="none" stroke="${ink}" stroke-width="7"/>
      <circle cx="50" cy="51" r="8" fill="${hi}" stroke="${ink}" stroke-width="3"/>
    `,
    medical: `
      <rect x="20" y="24" width="60" height="54" rx="10" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M38 24 V16 A4 4 0 0 1 42 12 H58 A4 4 0 0 1 62 16 V24" fill="none" stroke="${ink}" stroke-width="4.5"/>
      <rect x="44" y="34" width="12" height="34" rx="2" fill="${ink}"/>
      <rect x="33" y="45" width="34" height="12" rx="2" fill="${ink}"/>
    `,
    wrench: `
      <path d="M68 18 A18 18 0 0 0 46 40 L20 66 A7 7 0 0 0 30 76 L56 50 A18 18 0 0 0 78 28 L66 36 L58 28 Z" fill="${hi}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="26" cy="70" r="3" fill="${ink}"/>
      <path d="M22 22 L42 42 M58 58 L78 78" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
    `,
    sprout: `
      <path d="M50 84 V44" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M50 52 C26 52 18 34 22 18 C40 18 52 30 50 52 Z" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M50 44 C74 44 82 26 78 14 C60 14 48 26 50 44 Z" fill="${ink}"/>
      <path d="M28 84 Q50 74 72 84" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
    `,
    laptop: `
      <rect x="18" y="22" width="64" height="44" rx="5" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <rect x="24" y="28" width="52" height="32" fill="${ink}"/>
      <path d="M34 44 L44 37 M34 44 L44 51 M66 44 L56 37 M66 44 L56 51 M53 35 L47 53" stroke="${hi}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M10 68 H90 L84 78 H16 Z" fill="${ink}"/>
    `,
    food: `
      <path d="M22 52 H78 A28 24 0 0 1 22 52 Z" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M16 52 H84" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M36 38 C32 28 40 24 36 16 M50 36 C46 26 54 22 50 14 M64 38 C60 28 68 24 64 16" fill="none" stroke="${ink}" stroke-width="3.8" stroke-linecap="round"/>
      <rect x="34" y="75" width="32" height="7" rx="3" fill="${ink}"/>
    `,
    coffee: `
      <rect x="24" y="34" width="44" height="42" rx="8" fill="${hi}" stroke="${ink}" stroke-width="4.2"/>
      <path d="M68 42 H76 A8 8 0 0 1 76 62 H68" fill="none" stroke="${ink}" stroke-width="4.5"/>
      <path d="M36 26 Q40 18 36 12 M48 26 Q52 18 48 12 M60 26 Q64 18 60 12" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="18" y="78" width="58" height="6" rx="3" fill="${ink}"/>
    `,
    book: `
      <path d="M16 24 Q34 18 50 28 Q66 18 84 24 V74 Q66 68 50 78 Q34 68 16 74 Z" fill="${hi}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M50 28 V78" stroke="${ink}" stroke-width="4"/>
      <path d="M24 36 H42 M24 46 H42 M24 56 H38 M58 36 H76 M58 46 H76 M58 56 H72" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
    `,
    shield: `
      <path d="M50 12 L82 24 V48 C82 68 68 82 50 88 C32 82 18 68 18 48 V24 Z" fill="${hi}" stroke="${ink}" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M50 20 L74 29 V48 C74 63 63 74 50 80 V20 Z" fill="${ink}"/>
      <circle cx="50" cy="48" r="9" fill="${hi}" stroke="${ink}" stroke-width="3"/>
    `,
    sword: `
      <path d="M76 16 L84 24 L42 66 L34 58 Z" fill="${hi}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M28 50 L50 72" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M36 64 L20 80" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="18" cy="82" r="5" fill="${hi}" stroke="${ink}" stroke-width="3"/>
    `,
    gasmask: `
      <path d="M24 42 C24 22 76 22 76 42 V58 C76 74 64 82 50 82 C36 82 24 74 24 58 Z" fill="${ink}"/>
      <circle cx="38" cy="45" r="10" fill="${hi}" stroke="${ink}" stroke-width="3"/>
      <circle cx="62" cy="45" r="10" fill="${hi}" stroke="${ink}" stroke-width="3"/>
      <circle cx="50" cy="68" r="10" fill="${hi}" stroke="${ink}" stroke-width="3.5"/>
      <path d="M44 68 H56 M50 62 V74" stroke="${ink}" stroke-width="2.5"/>
    `,
    water_drop: `
      <path d="M50 12 C50 12 22 46 22 62 A28 28 0 0 0 78 62 C78 46 50 12 50 12 Z" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M36 62 A14 14 0 0 0 50 76" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M18 82 Q34 76 50 82 T82 82" fill="none" stroke="${ink}" stroke-width="3.8" stroke-linecap="round"/>
    `,
    alien_head: `
      <path d="M50 14 C72 14 82 32 76 54 C71 72 60 84 50 86 C40 84 29 72 24 54 C18 32 28 14 50 14 Z" fill="${ink}"/>
      <ellipse cx="37" cy="48" rx="9" ry="14" transform="rotate(-24 37 48)" fill="${hi}"/>
      <ellipse cx="63" cy="48" rx="9" ry="14" transform="rotate(24 63 48)" fill="${hi}"/>
      <path d="M44 72 Q50 76 56 72" fill="none" stroke="${hi}" stroke-width="3" stroke-linecap="round"/>
    `,
    robot: `
      <line x1="50" y1="12" x2="50" y2="26" stroke="${ink}" stroke-width="4.5"/>
      <circle cx="50" cy="11" r="5" fill="${hi}" stroke="${ink}" stroke-width="3"/>
      <rect x="20" y="26" width="60" height="46" rx="10" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <circle cx="37" cy="46" r="7" fill="${ink}"/>
      <circle cx="63" cy="46" r="7" fill="${ink}"/>
      <rect x="33" y="59" width="34" height="7" rx="3" fill="${ink}"/>
      <rect x="11" y="40" width="8" height="18" rx="3" fill="${ink}"/>
      <rect x="81" y="40" width="8" height="18" rx="3" fill="${ink}"/>
    `,
    paw: `
      <ellipse cx="50" cy="64" rx="20" ry="16" fill="${ink}"/>
      <ellipse cx="26" cy="42" rx="8" ry="11" transform="rotate(-18 26 42)" fill="${ink}"/>
      <ellipse cx="42" cy="30" rx="8" ry="11" transform="rotate(-6 42 30)" fill="${ink}"/>
      <ellipse cx="58" cy="30" rx="8" ry="11" transform="rotate(6 58 30)" fill="${ink}"/>
      <ellipse cx="74" cy="42" rx="8" ry="11" transform="rotate(18 74 42)" fill="${ink}"/>
    `,
    double_heart: `
      <path d="M36 74 C14 58 12 36 24 28 C32 23 40 28 42 35 C44 28 52 23 60 28 C72 36 70 58 48 74 L42 79 Z" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M62 72 C46 60 44 43 54 37 C60 33 66 37 68 42 C70 37 76 33 82 37 C91 43 89 60 73 72 L68 76 Z" fill="${ink}"/>
    `,
    brain_glitch: `
      <path d="M48 22 C30 22 20 34 22 48 C18 60 28 74 42 74 H48 V22 Z" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M52 22 C70 22 80 34 78 48 C82 60 72 74 58 74 H52 V22 Z" fill="${ink}"/>
      <path d="M30 40 Q38 36 42 44 M28 56 Q36 52 42 60" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M58 40 L68 48 L60 56 L70 64" fill="none" stroke="${hi}" stroke-width="3.2" stroke-linecap="round"/>
    `,
    eye: `
      <path d="M10 50 Q50 16 90 50 Q50 84 10 50 Z" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <circle cx="50" cy="50" r="16" fill="${ink}"/>
      <circle cx="55" cy="44" r="5" fill="${hi}"/>
    `,
    blood: `
      <path d="M50 14 C50 14 24 46 24 62 A26 26 0 0 0 76 62 C76 46 50 14 50 14 Z" fill="${ink}"/>
      <path d="M38 62 A12 12 0 0 0 50 74" fill="none" stroke="${hi}" stroke-width="4" stroke-linecap="round"/>
    `,
    radar: `
      <circle cx="50" cy="50" r="34" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <circle cx="50" cy="50" r="22" fill="none" stroke="${ink}" stroke-width="2.5"/>
      <circle cx="50" cy="50" r="10" fill="none" stroke="${ink}" stroke-width="2.5"/>
      <line x1="50" y1="50" x2="74" y2="26" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="64" cy="36" r="4.5" fill="${ink}"/>
    `,
    lightning: `
      <polygon points="56,10 24,54 48,54 42,90 76,44 52,44" fill="${hi}" stroke="${ink}" stroke-width="4.2" stroke-linejoin="round"/>
    `,
    flask: `
      <path d="M40 16 H60 M44 16 V38 L22 76 A6 6 0 0 0 27 84 H73 A6 6 0 0 0 78 76 L56 38 V16" fill="${hi}" stroke="${ink}" stroke-width="4.2" stroke-linejoin="round"/>
      <path d="M30 64 H70 L76 76 A4 4 0 0 1 72 80 H28 A4 4 0 0 1 24 76 Z" fill="${ink}"/>
      <circle cx="44" cy="54" r="3.5" fill="${ink}"/>
      <circle cx="56" cy="48" r="2.8" fill="${ink}"/>
    `,
    compass: `
      <circle cx="50" cy="50" r="34" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <polygon points="50,22 60,50 50,78 40,50" fill="${ink}"/>
      <polygon points="50,22 58,50 42,50" fill="${hi}" stroke="${ink}" stroke-width="2.5"/>
      <circle cx="50" cy="50" r="4" fill="${hi}"/>
    `,
    crown: `
      <polygon points="14,72 20,30 38,48 50,22 62,48 80,30 86,72" fill="${hi}" stroke="${ink}" stroke-width="4.5" stroke-linejoin="round"/>
      <rect x="14" y="72" width="72" height="10" rx="3" fill="${ink}"/>
      <circle cx="50" cy="58" r="4.5" fill="${ink}"/>
    `,
    crystal: `
      <circle cx="50" cy="44" r="26" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M38 36 Q46 28 56 32" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M28 76 H72 L66 66 H34 Z" fill="${ink}"/>
      <rect x="22" y="76" width="56" height="8" rx="3" fill="${ink}"/>
    `,
    mushroom: `
      <path d="M16 52 C16 24 84 24 84 52 Z" fill="${ink}"/>
      <circle cx="36" cy="38" r="5" fill="${hi}"/>
      <circle cx="56" cy="32" r="6" fill="${hi}"/>
      <circle cx="68" cy="44" r="4" fill="${hi}"/>
      <path d="M40 52 V82 H60 V52" fill="${hi}" stroke="${ink}" stroke-width="4.2"/>
    `,
    meteor: `
      <path d="M78 16 L46 48 M84 30 L58 56 M66 14 L40 40" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="38" cy="62" r="20" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <circle cx="32" cy="58" r="5" fill="${ink}"/>
      <circle cx="46" cy="68" r="3.5" fill="${ink}"/>
    `,
    sun: `
      <circle cx="50" cy="50" r="18" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M50 12 V24 M50 76 V88 M12 50 H24 M76 50 H88 M23 23 L32 32 M68 68 L77 77 M77 23 L68 32 M32 68 L23 77" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
    `,
    snowflake: `
      <path d="M50 12 V88 M16 31 L84 69 M84 31 L16 69" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="10" fill="${hi}" stroke="${ink}" stroke-width="4"/>
    `,
    volcano: `
      <polygon points="12,84 38,34 62,34 88,84" fill="${ink}"/>
      <path d="M40 34 Q50 48 60 34 L54 54 L46 46 Z" fill="${hi}"/>
      <path d="M42 26 Q38 14 50 14 Q62 14 58 26" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
    `,
    planet_crack: `
      <circle cx="50" cy="50" r="32" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M36 20 L48 44 L38 56 L58 80" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
      <ellipse cx="50" cy="50" rx="44" ry="12" transform="rotate(-18 50 50)" fill="none" stroke="${ink}" stroke-width="3.5"/>
    `,
    bug: `
      <ellipse cx="50" cy="54" rx="18" ry="24" fill="${ink}"/>
      <circle cx="50" cy="26" r="10" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M32 44 L14 36 M32 56 L12 58 M34 68 L18 78 M68 44 L86 36 M68 56 L88 58 M66 68 L82 78" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
    `,
    helmet: `
      <path d="M22 56 A28 28 0 0 1 78 56 V70 H22 Z" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M50 28 V70 M22 56 H78" stroke="${ink}" stroke-width="4.5"/>
      <path d="M22 44 Q10 34 14 20 M78 44 Q90 34 86 20" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
    `,
    mic: `
      <rect x="38" y="16" width="24" height="38" rx="12" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M26 44 A24 24 0 0 0 74 44" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
      <line x1="50" y1="68" x2="50" y2="84" stroke="${ink}" stroke-width="5"/>
      <line x1="34" y1="84" x2="66" y2="84" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
    `,
    moon: `
      <path d="M62 18 A32 32 0 1 0 82 68 A24 24 0 1 1 62 18 Z" fill="${ink}"/>
      <circle cx="68" cy="34" r="4" fill="${hi}"/>
    `,
    flame: `
      <path d="M52 12 C68 30 78 44 74 64 C71 78 62 86 50 86 C36 86 24 76 26 58 C28 42 40 34 44 24 C46 32 52 34 52 12 Z" fill="${ink}"/>
      <path d="M50 48 C58 56 60 66 56 74 C53 79 47 79 44 74 C40 66 44 56 50 48 Z" fill="${hi}"/>
    `,
    conflict: `
      <polygon points="48,14 38,44 52,44 44,70 64,38 50,38" fill="${ink}"/>
      <circle cx="24" cy="56" r="11" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <circle cx="76" cy="56" r="11" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M12 82 A14 12 0 0 1 36 82 M64 82 A14 12 0 0 1 88 82" fill="${ink}"/>
    `,
    dna: `
      <path d="M30 14 C30 36 70 36 70 50 C70 64 30 64 30 86" fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M70 14 C70 36 30 36 30 50 C30 64 70 64 70 86" fill="none" stroke="${hi}" stroke-width="5.5" stroke-linecap="round"/>
      <line x1="36" y1="26" x2="64" y2="26" stroke="${ink}" stroke-width="3.5"/>
      <line x1="36" y1="74" x2="64" y2="74" stroke="${ink}" stroke-width="3.5"/>
    `,
    incubator: `
      <rect x="16" y="42" width="68" height="38" rx="8" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <ellipse cx="34" cy="38" rx="9" ry="12" fill="${hi}" stroke="${ink}" stroke-width="3.8"/>
      <ellipse cx="50" cy="36" rx="9" ry="12" fill="${hi}" stroke="${ink}" stroke-width="3.8"/>
      <ellipse cx="66" cy="38" rx="9" ry="12" fill="${hi}" stroke="${ink}" stroke-width="3.8"/>
      <rect x="24" y="54" width="52" height="16" rx="4" fill="${ink}"/>
    `,
    sunglasses: `
      <circle cx="50" cy="36" r="18" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <rect x="31" y="30" width="16" height="11" rx="3" fill="${ink}"/>
      <rect x="53" y="30" width="16" height="11" rx="3" fill="${ink}"/>
      <line x1="47" y1="34" x2="53" y2="34" stroke="${ink}" stroke-width="3.5"/>
      <path d="M22 84 C24 62 76 62 78 84 Z" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <polygon points="50,62 45,76 50,82 55,76" fill="${ink}"/>
    `,
    person: `
      <circle cx="50" cy="32" r="16" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M20 84 C22 58 78 58 80 84 Z" fill="${ink}"/>
    `,
    briefcase: `
      <rect x="16" y="32" width="68" height="48" rx="8" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M36 32 V22 A4 4 0 0 1 40 18 H60 A4 4 0 0 1 64 22 V32" fill="none" stroke="${ink}" stroke-width="4.5"/>
      <line x1="16" y1="52" x2="84" y2="52" stroke="${ink}" stroke-width="4"/>
      <rect x="44" y="46" width="12" height="12" rx="2" fill="${ink}"/>
    `,
    pulse: `
      <path d="M10 52 H28 L38 24 L52 78 L64 42 L72 52 H90" fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    spark: `
      <polygon points="50,12 58,38 86,44 60,56 50,88 40,56 14,44 42,38" fill="${hi}" stroke="${ink}" stroke-width="4.2" stroke-linejoin="round"/>
    `,
    backpack: `
      <rect x="24" y="26" width="52" height="58" rx="14" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <path d="M38 26 V18 A12 10 0 0 1 62 18 V26" fill="none" stroke="${ink}" stroke-width="4.5"/>
      <rect x="32" y="48" width="36" height="24" rx="6" fill="${ink}"/>
      <line x1="38" y1="56" x2="62" y2="56" stroke="${hi}" stroke-width="3.5" stroke-linecap="round"/>
    `,
    pin: `
      <path d="M50 14 A22 22 0 0 0 28 36 C28 54 50 84 50 84 C50 84 72 54 72 36 A22 22 0 0 0 50 14 Z" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <circle cx="50" cy="36" r="9" fill="${ink}"/>
    `,
    mask: `
      <path d="M18 32 C18 22 82 22 82 32 V52 C82 72 64 84 50 84 C36 84 18 72 18 52 Z" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <ellipse cx="36" cy="46" rx="8" ry="5" fill="${ink}"/>
      <ellipse cx="64" cy="46" rx="8" ry="5" fill="${ink}"/>
      <path d="M36 66 Q50 74 64 66" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
    `,
    skull_screen: `
      <rect x="16" y="18" width="68" height="62" rx="8" fill="${ink}"/>
      <rect x="23" y="25" width="54" height="40" rx="4" fill="${hi}"/>
      <circle cx="50" cy="42" r="11" fill="${ink}"/>
      <circle cx="46" cy="40" r="2.8" fill="${hi}"/>
      <circle cx="54" cy="40" r="2.8" fill="${hi}"/>
      <rect x="44" y="51" width="12" height="7" rx="2" fill="${ink}"/>
    `,
    hands: `
      <circle cx="50" cy="30" r="14" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M18 68 C22 50 38 52 46 62 L50 66 L54 62 C62 52 78 50 82 68 L74 82 H26 Z" fill="${ink}"/>
    `,
    chat: `
      <rect x="14" y="22" width="54" height="30" rx="8" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <rect x="32" y="52" width="54" height="28" rx="8" fill="${ink}"/>
      <line x1="24" y1="36" x2="54" y2="36" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="42" y1="66" x2="72" y2="66" stroke="${hi}" stroke-width="3.5" stroke-linecap="round"/>
    `,
    martial: `
      <circle cx="50" cy="22" r="9" fill="${hi}" stroke="${ink}" stroke-width="4"/>
      <path d="M50 31 V54 M50 38 L26 48 M50 38 L76 30 M50 54 L32 82 M50 54 L80 60" stroke="${ink}" stroke-width="6.5" stroke-linecap="round"/>
    `,
    pills: `
      <rect x="20" y="24" width="60" height="54" rx="8" fill="${hi}" stroke="${ink}" stroke-width="4.2"/>
      <circle cx="35" cy="39" r="6" fill="${ink}"/>
      <circle cx="50" cy="39" r="6" fill="${ink}"/>
      <circle cx="65" cy="39" r="6" fill="${ink}"/>
      <circle cx="35" cy="61" r="6" fill="${ink}"/>
      <circle cx="50" cy="61" r="6" fill="${ink}"/>
      <circle cx="65" cy="61" r="6" fill="${ink}"/>
    `,
    battery: `
      <rect x="24" y="24" width="52" height="62" rx="7" fill="${hi}" stroke="${ink}" stroke-width="4.5"/>
      <rect x="38" y="14" width="24" height="10" rx="3" fill="${ink}"/>
      <polygon points="54,34 38,56 50,56 46,76 62,52 50,52" fill="${ink}"/>
    `,
  };
  const body = shapes[artKey] || shapes.shield;
  return `<svg viewBox="0 0 100 100" class="bk-art-svg" aria-hidden="true">${body}</svg>`;
}

export function renderBunkerTraitBackHtml(slotKey, opts = {}) {
  const th = BUNKER_FRAME_THEMES[slotKey] || BUNKER_FRAME_THEMES.profession;
  const mini = opts.mini ? "mini" : "";
  const dim = opts.dim ? "dim" : "";
  const imgSrc = `assets/bunker_cards/back_${encodeURIComponent(slotKey || "profession")}.webp?v=110`;
  return `
    <div class="bk-poster-card bk-img-card back ${mini} ${dim}" style="--bk-frame:${th.frame};--bk-frame-dark:${th.frameDark};--bk-hdr:${th.headerBg};--bk-acc:${th.textAccent};">
      <img src="${imgSrc}" class="bk-fullcard-img" loading="lazy" decoding="async" alt="${esc(th.label)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
      <div class="bk-fallback-inner" style="display:none;flex-direction:column;width:100%;height:100%;">
        <div class="bk-poster-hdr">${esc(opts.headerOverride || th.label)}</div>
        <div class="bk-poster-back-body">
          <div class="bk-poster-back-emblem">
            <svg viewBox="0 0 100 100" class="bk-art-svg" aria-hidden="true">
              <polygon points="50,10 86,30 86,70 50,90 14,70 14,30" fill="none" stroke="currentColor" stroke-width="5"/>
              <polygon points="50,24 72,36 72,64 50,76 28,64 28,36" fill="currentColor" opacity="0.18"/>
              <path d="M50 32 L64 58 H36 Z" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"/>
              <circle cx="50" cy="51" r="4.5" fill="currentColor"/>
            </svg>
          </div>
        </div>
      </div>
      ${opts.subLabel ? `<div class="bk-fullcard-subpill">${esc(opts.subLabel)}</div>` : ""}
    </div>
  `;
}

export function renderBunkerTraitFaceHtml(card, slotKey, opts = {}) {
  const th = BUNKER_FRAME_THEMES[slotKey] || BUNKER_FRAME_THEMES.profession;
  const packMeta = BUNKER_PACK_BADGES[card?.pack || "classic"] || BUNKER_PACK_BADGES.classic;
  const mini = opts.mini ? "mini" : "";
  const dim = opts.dim ? "dim" : "";
  const openBadge = opts.openBadge ? `<div class="bk-poster-open-tag">ОТКРЫТА</div>` : "";
  const isSpecial = slotKey === "special";
  const cardId = String(card?.id || "").trim();
  let extraPill = "";
  if (slotKey === "health" && Number(card?.age || 0) > 0) {
    extraPill = `<div class="bk-fullcard-extra-pill">${formatAgeYearsRu(card.age)}</div>`;
  } else if (slotKey === "race" && card?.gender) {
    const gTxt = card.gender === "male" ? "♂ М" : card.gender === "female" ? "♀ Ж" : card.gender === "both" ? "⚥ Оба" : "⚪ Бесп.";
    extraPill = `<div class="bk-fullcard-extra-pill">${gTxt}</div>`;
  }
  if (cardId && BUNKER_READY_CARD_IDS.has(cardId)) {
    const imgSrc = `assets/bunker_cards/${encodeURIComponent(cardId)}.webp?v=110`;
    return `
      <div class="bk-poster-card bk-img-card face ${mini} ${dim} ${isSpecial ? "special" : ""}" style="--bk-frame:${th.frame};--bk-frame-dark:${th.frameDark};--bk-hdr:${th.headerBg};--bk-acc:${th.textAccent};--bk-p1:${th.plate1};--bk-p2:${th.plate2};">
        ${openBadge}
        ${extraPill}
        <img src="${imgSrc}" class="bk-fullcard-img" loading="lazy" decoding="async" alt="${esc(card?.title || "")}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <div class="bk-fallback-inner" style="display:none;flex-direction:column;width:100%;height:100%;">
          <div class="bk-poster-hdr">${esc(opts.headerOverride || th.label)}</div>
          <div class="bk-poster-plate">
            ${getBunkerArtSvg(card?.art || (isSpecial ? "lightning" : "shield"), isSpecial)}
            <span class="bk-pack-stamp" title="${esc(packMeta.title)}">${packMeta.badge}</span>
          </div>
          <div class="bk-poster-cap">${esc(card?.title || "")}</div>
        </div>
      </div>
    `;
  }
  return `
    <div class="bk-poster-card face ${mini} ${dim} ${isSpecial ? "special" : ""}" style="--bk-frame:${th.frame};--bk-frame-dark:${th.frameDark};--bk-hdr:${th.headerBg};--bk-acc:${th.textAccent};--bk-p1:${th.plate1};--bk-p2:${th.plate2};">
      ${openBadge}
      ${extraPill}
      <div class="bk-poster-hdr">${esc(opts.headerOverride || th.label)}</div>
      <div class="bk-poster-plate">
        ${getBunkerArtSvg(card?.art || (isSpecial ? "lightning" : "shield"), isSpecial)}
        <span class="bk-pack-stamp" title="${esc(packMeta.title)}">${packMeta.badge}</span>
      </div>
      <div class="bk-poster-cap">${esc(card?.title || "")}</div>
    </div>
  `;
}

export function renderBunkerEventCardHtml(item, kind, opts = {}) {
  // kind: "catastrophe" | "finding" | "threat"
  const revealed = opts.revealed !== false;
  const ready = Boolean(opts.readyToOpen);
  const badgeText =
    kind === "catastrophe"
      ? "☢️ КАТАСТРОФА"
      : kind === "threat"
        ? "⚡ УГРОЗА"
        : "🛡️ БУНКЕР";
  const accent =
    kind === "catastrophe"
      ? "#ef4444"
      : kind === "threat"
        ? "#f97316"
        : "#eab308";
  const packMeta = BUNKER_PACK_BADGES[item?.pack || "classic"] || BUNKER_PACK_BADGES.classic;
  const compact = opts.compact ? "compact" : "";
  if (!revealed) {
    const backSrc = `assets/bunker_cards/back_${encodeURIComponent(kind || "finding")}.webp?v=110`;
    return `
      <div class="bk-event-card bk-event-img-card closed ${kind} ${compact} ${ready ? "glow-ready" : ""}" style="--bk-ev-acc:${accent};">
        <img src="${backSrc}" class="bk-fullcard-img" loading="lazy" decoding="async" alt="${badgeText}" onerror="this.style.display='none';" />
        <div class="bk-ev-closed-overlay">
          <div style="font-size:${opts.compact ? "20px" : "26px"};">${ready ? "✨" : "🔒"}</div>
          <div class="bk-ev-title" style="padding:2px 6px;">${esc(opts.closedTitle || (ready ? "ОТКРЫТЬ!" : "СКРЫТО"))}</div>
          ${opts.closedSub ? `<div class="bk-ev-sub">${esc(opts.closedSub)}</div>` : ""}
        </div>
      </div>
    `;
  }
  const cardId = String(item?.id || "").trim();
  if (cardId && BUNKER_READY_CARD_IDS.has(cardId)) {
    const imgSrc = `assets/bunker_cards/${encodeURIComponent(cardId)}.webp?v=110`;
    return `
      <div class="bk-event-card bk-event-img-card open ${kind} ${compact}" style="--bk-ev-acc:${accent};">
        <img src="${imgSrc}" class="bk-fullcard-img" loading="lazy" decoding="async" alt="${esc(item?.title || "")}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <div class="bk-fallback-inner" style="display:none;flex-direction:column;align-items:center;width:100%;height:100%;">
          <div class="bk-hazard-bar"></div>
          <div class="bk-ev-top-row">
            <span class="bk-ev-badge">${badgeText}</span>
            <span class="bk-pack-stamp dark">${packMeta.badge}</span>
          </div>
          <div class="bk-ev-art-wrap">${getBunkerArtSvg(item?.art || (kind === "threat" ? "biohazard" : "shield"), true)}</div>
          <div class="bk-ev-title">${esc(item?.title || "")}</div>
          <div class="bk-hazard-bar"></div>
        </div>
      </div>
    `;
  }
  return `
    <div class="bk-event-card open ${kind} ${compact}" style="--bk-ev-acc:${accent};">
      <div class="bk-hazard-bar"></div>
      <div class="bk-ev-top-row">
        <span class="bk-ev-badge">${badgeText}</span>
        <span class="bk-pack-stamp dark">${packMeta.badge}</span>
      </div>
      <div class="bk-ev-art-wrap">
        ${getBunkerArtSvg(item?.art || (kind === "threat" ? "biohazard" : "shield"), true)}
      </div>
      <div class="bk-ev-title">${esc(item?.title || "")}</div>
      ${item?.duration ? `<div class="bk-ev-dur">${esc(item.duration)}</div>` : ""}
      ${opts.showDesc && item?.desc ? `<div class="bk-ev-desc">${esc(item.desc)}</div>` : ""}
      <div class="bk-hazard-bar"></div>
    </div>
  `;
}
