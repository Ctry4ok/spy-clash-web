// Панель Админа / Тестера (доступна только для ID -1 при включённом тумблере в Профиле)
export const ADMIN_USER_ID = "-1";
const ADMIN_STORAGE_KEY = "sc_admin_mode_v1";

const BOT_AVATARS = [
  "real_01.jpg", "real_02.jpg", "real_03.jpg", "real_04.jpg",
  "real_05.jpg", "real_06.jpg", "real_07.jpg", "real_08.jpg",
  "real_09.jpg", "real_10.jpg", "real_11.jpg", "real_12.jpg",
];

const BOT_NAMES = [
  "Бот Альфа", "Бот Бета", "Бот Гамма", "Бот Дельта",
  "Бот Эпсилон", "Бот Зета", "Бот Омега", "Бот Нова",
  "Бот Вектор", "Бот Пульс", "Бот Квантум", "Бот Зенит",
  "Бот Титан", "Бот Спарк", "Бот Комета",
];

let deps = null;
let autoBotTimer = null;
let botBusy = false;

export const adminState = {
  enabled: false,
  autoBot: false,
  panelOpen: false,
  showSecrets: false,
  statusMsg: "",
  impersonation: null, // { mode, code, realMyId, targetId, targetName }
};

function loadPersisted() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    adminState.enabled = Boolean(parsed.enabled);
    adminState.autoBot = Boolean(parsed.autoBot);
  } catch { /* ignore */ }
}

function savePersisted() {
  try {
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify({
      enabled: adminState.enabled,
      autoBot: adminState.autoBot,
    }));
  } catch { /* ignore */ }
}

export function isAdminUser(user) {
  return Boolean(user && String(user.id) === ADMIN_USER_ID);
}

export function isAdminModeActive() {
  const user = deps?.getCurrentUser?.();
  return isAdminUser(user) && adminState.enabled;
}

export function setAdminModeEnabled(val) {
  const user = deps?.getCurrentUser?.();
  if (!isAdminUser(user)) {
    adminState.enabled = false;
    return;
  }
  adminState.enabled = Boolean(val);
  if (!adminState.enabled) {
    adminState.panelOpen = false;
    adminState.autoBot = false;
    restoreRealIdentity(false);
    stopAutoBotLoop();
  }
  savePersisted();
  syncAdminOverlay();
}

export function initAdminModule(d) {
  deps = d;
  loadPersisted();
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getActiveContext() {
  if (!deps) return null;
  const route = deps.getRoute?.();
  if (route === "unified_server") {
    const ctx = deps.getHubCtx?.();
    if (!ctx?.room) return null;
    const g = ctx.room.selectedGame || "spy";
    const s = ctx.room.settings || {};
    const minP =
      g === "spy" ? 3
      : g === "mafia" ? (s.mafiaAutoHost && !s.mafiaHostIsMod ? 5 : 4)
      : g === "bunker" ? ((s.bunkerReproduction ? 8 : 6) + (s.bunkerModPlays === false ? 1 : 0))
      : g === "activity" ? (ctx.room.selectedCategory === "circle" ? 3 : Math.max(4, Number(s.activityTeamCount || 2) * 2))
      : 2;
    return {
      mode: "hub",
      label: "Общее лобби",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/hub_${ctx.room.code}`,
      minPlayers: minP,
      runBotStep: null,
    };
  }
  if (route === "alias_room") {
    const ctx = deps.getAliasCtx?.();
    if (!ctx?.room) return null;
    return {
      mode: "alias",
      label: "Элиас",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/alias_${ctx.room.code}`,
      minPlayers: 2,
      runBotStep: null,
    };
  }
  if (route === "online_room") {
    const ctx = deps.getSpyCtx?.();
    if (!ctx?.room) return null;
    return {
      mode: "spy",
      label: "Шпион",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/${ctx.room.code}`,
      minPlayers: 3,
      runBotStep: ctx.runBotStep,
    };
  }
  if (route === "mafia_room") {
    const ctx = deps.getMafiaCtx?.();
    if (!ctx?.room) return null;
    return {
      mode: "mafia",
      label: "Мафия",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/mafia_${ctx.room.code}`,
      minPlayers: 4,
      runBotStep: ctx.runBotStep,
    };
  }
  if (route === "bunker_room") {
    const ctx = deps.getBunkerCtx?.();
    if (!ctx?.room) return null;
    const minP = (ctx.room.reproductionMode ? 8 : 6) + (ctx.room.moderatorPlays === false ? 1 : 0);
    return {
      mode: "bunker",
      label: "Бункер",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/bunker_${ctx.room.code}`,
      minPlayers: minP,
      runBotStep: ctx.runBotStep,
    };
  }
  if (route === "whoami_room") {
    const ctx = deps.getWhoAmICtx?.();
    if (!ctx?.room) return null;
    return {
      mode: "whoami",
      label: "Кто я?",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/whoami_${ctx.room.code}`,
      minPlayers: 2,
      runBotStep: ctx.runBotStep,
    };
  }
  if (route === "crocodile_room") {
    const ctx = deps.getCrocodileCtx?.();
    if (!ctx?.room) return null;
    return {
      mode: "crocodile",
      label: "Крокодил",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/crocodile_${ctx.room.code}`,
      minPlayers: 2,
      runBotStep: ctx.runBotStep,
    };
  }
  if (route === "activity_room") {
    const ctx = deps.getActivityCtx?.();
    if (!ctx?.room) return null;
    const minP = ctx.room.circularMode ? 3 : Math.max(4, Number(ctx.room.teamCount || 2) * 2);
    return {
      mode: "activity",
      label: "Активити",
      room: ctx.room,
      code: ctx.room.code,
      myId: ctx.getMyId(),
      setMyId: ctx.setMyId,
      fbPath: `/rooms/activity_${ctx.room.code}`,
      minPlayers: minP,
      runBotStep: ctx.runBotStep,
    };
  }
  return null;
}

export function isBotPlayer(p) {
  if (!p) return false;
  return Boolean(p.isBot || String(p.id || "").startsWith("bot_") || String(p.userId || "").startsWith("bot_"));
}

export function restoreRealIdentity(shouldRender = true) {
  const imp = adminState.impersonation;
  if (!imp) return;
  const ctx = getActiveContext();
  if (ctx && ctx.mode === imp.mode && ctx.code === imp.code) {
    ctx.setMyId(imp.realMyId);
  }
  adminState.impersonation = null;
  if (shouldRender) {
    deps?.render?.();
  }
}

export function switchToPlayer(targetId) {
  const ctx = getActiveContext();
  if (!ctx?.room) return;
  const target = ctx.room.players?.[targetId];
  if (!target) return;

  const imp = adminState.impersonation;
  const realMyId = (imp && imp.mode === ctx.mode && imp.code === ctx.code) ? imp.realMyId : ctx.myId;

  if (targetId === realMyId) {
    ctx.setMyId(realMyId);
    adminState.impersonation = null;
    adminState.statusMsg = "Вы вернулись в свой аккаунт";
  } else {
    ctx.setMyId(targetId);
    adminState.impersonation = {
      mode: ctx.mode,
      code: ctx.code,
      realMyId,
      targetId,
      targetName: target.name || "Клон",
    };
    adminState.statusMsg = `Управление переключено: ${target.name}`;
  }
  adminState.panelOpen = false;
  deps?.render?.();
}

function buildBotPlayer(mode, room, idx) {
  const botId = `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}_${idx}`;
  const existingNames = new Set(Object.values(room.players || {}).map((p) => p.name));
  let botName = `🤖 ${BOT_NAMES[idx % BOT_NAMES.length]}`;
  let suffix = idx + 1;
  while (existingNames.has(botName)) {
    botName = `🤖 Бот ${suffix++}`;
  }
  const avatarValue = BOT_AVATARS[idx % BOT_AVATARS.length];
  const base = {
    id: botId,
    name: botName,
    userId: botId,
    avatarType: "default",
    avatarValue,
    selectedFrame: "default",
    isHost: false,
    isBot: true,
  };
  if (mode === "spy") return base;
  if (mode === "mafia") {
    return { ...base, role: "", alive: true };
  }
  if (mode === "bunker") {
    return {
      ...base,
      isSpectatorMod: false,
      alive: true,
      exiledRound: 0,
      revealedThisRound: false,
      cards: [],
      specials: [],
    };
  }
  if (mode === "whoami") {
    return { ...base, word: "", guessed: false, submitted: false };
  }
  if (mode === "crocodile" || mode === "alias") {
    return { ...base, score: 0 };
  }
  if (mode === "hub") {
    return { ...base, voiceName: "" };
  }
  if (mode === "activity") {
    const teamCount = Math.max(2, room.teamCount || 2);
    const counts = Array.from({ length: teamCount }, () => 0);
    Object.values(room.players || {}).forEach((p) => {
      const ti = Math.max(0, Math.min(teamCount - 1, p.teamIdx || 0));
      counts[ti]++;
    });
    let bestTeam = 0;
    for (let i = 1; i < teamCount; i++) {
      if (counts[i] < counts[bestTeam]) bestTeam = i;
    }
    return { ...base, teamIdx: bestTeam };
  }
  return base;
}

async function addBots(count) {
  const ctx = getActiveContext();
  if (!ctx?.room) return;
  if (ctx.room.phase !== "LOBBY") {
    adminState.statusMsg = "Добавлять клонов можно только в лобби";
    syncAdminOverlay();
    return;
  }
  const existingCount = Object.keys(ctx.room.players || {}).length;
  const maxAllowed = ctx.mode === "bunker" ? 15 : 16;
  const toAdd = Math.max(0, Math.min(count, maxAllowed - existingCount));
  if (toAdd <= 0) {
    adminState.statusMsg = "Достигнут лимит игроков в комнате";
    syncAdminOverlay();
    return;
  }
  try {
    const nextPlayers = { ...(ctx.room.players || {}) };
    const ts = Date.now();
    for (let i = 0; i < toAdd; i++) {
      const bot = buildBotPlayer(ctx.mode, { ...ctx.room, players: nextPlayers }, existingCount + i);
      nextPlayers[bot.id] = bot;
      await deps.fbReq("PUT", `${ctx.fbPath}/players/${bot.id}.json`, bot);
    }
    await deps.fbReq("PATCH", `${ctx.fbPath}.json`, { updatedAt: ts });
    ctx.room.players = nextPlayers;
    ctx.room.updatedAt = ts;
    adminState.statusMsg = `Добавлено клонов: +${toAdd}`;
    deps?.render?.();
  } catch (e) {
    adminState.statusMsg = `Ошибка добавления: ${e.message}`;
    syncAdminOverlay();
  }
}

async function clearBots() {
  const ctx = getActiveContext();
  if (!ctx?.room) return;
  if (ctx.room.phase !== "LOBBY") {
    adminState.statusMsg = "Удалять ботов можно только в лобби";
    syncAdminOverlay();
    return;
  }
  const bots = Object.values(ctx.room.players || {}).filter(isBotPlayer);
  if (!bots.length) {
    adminState.statusMsg = "В комнате нет ботов";
    syncAdminOverlay();
    return;
  }
  if (adminState.impersonation && bots.some((b) => b.id === adminState.impersonation.targetId)) {
    restoreRealIdentity(false);
  }
  try {
    const nextPlayers = { ...(ctx.room.players || {}) };
    for (const b of bots) {
      delete nextPlayers[b.id];
      await deps.fbReq("DELETE", `${ctx.fbPath}/players/${b.id}.json`);
    }
    const ts = Date.now();
    await deps.fbReq("PATCH", `${ctx.fbPath}.json`, { updatedAt: ts });
    ctx.room.players = nextPlayers;
    ctx.room.updatedAt = ts;
    adminState.statusMsg = `Удалено ботов: ${bots.length}`;
    deps?.render?.();
  } catch (e) {
    adminState.statusMsg = `Ошибка удаления: ${e.message}`;
    syncAdminOverlay();
  }
}

export async function triggerBotStep(manual = false) {
  if (botBusy) return;
  const ctx = getActiveContext();
  if (!ctx?.room || typeof ctx.runBotStep !== "function") return;
  const bots = Object.values(ctx.room.players || {}).filter(isBotPlayer);
  if (!bots.length) {
    if (manual) {
      adminState.statusMsg = "Нет ботов в комнате для хода";
      syncAdminOverlay();
    }
    return;
  }
  botBusy = true;
  try {
    const msg = await ctx.runBotStep(bots.map((b) => b.id), manual);
    if (msg) {
      adminState.statusMsg = msg;
      deps?.render?.();
    } else if (manual) {
      adminState.statusMsg = "Сейчас нет доступного хода для ботов";
      syncAdminOverlay();
    }
  } catch (e) {
    if (manual) {
      adminState.statusMsg = `Ошибка хода бота: ${e.message}`;
      syncAdminOverlay();
    }
  } finally {
    botBusy = false;
  }
}

function startAutoBotLoop() {
  if (autoBotTimer) return;
  autoBotTimer = setInterval(() => {
    if (!isAdminModeActive() || !adminState.autoBot) {
      stopAutoBotLoop();
      return;
    }
    const ctx = getActiveContext();
    if (!ctx?.room || ctx.room.phase === "LOBBY" || ctx.room.phase === "FINISHED") return;
    triggerBotStep(false);
  }, 1900);
}

function stopAutoBotLoop() {
  if (autoBotTimer) {
    clearInterval(autoBotTimer);
    autoBotTimer = null;
  }
}

function buildSecretsHtml(ctx) {
  const r = ctx.room;
  if (!r) return "";
  const players = Object.values(r.players || {});
  if (ctx.mode === "spy") {
    const spies = (r.spyIds || []).map((id) => r.players?.[id]?.name || id).join(", ") || "нет";
    return `
      <div><b>Карта:</b> ${esc(r.cardName || "—")}</div>
      <div><b>Шпионы:</b> <span style="color:#f87171;">${esc(spies)}</span></div>
      ${r.chaosMode ? `<div><b>Хаос:</b> все шпионы = ${r.chaosAllSpies ? "да" : "нет"}</div>` : ""}
    `;
  }
  if (ctx.mode === "mafia") {
    return players.map((p) => {
      const modTag = p.id === r.moderatorId ? " (Ведущий)" : "";
      const deadTag = p.alive === false ? " 💀" : "";
      return `<div><b>${esc(p.name)}</b>${modTag}${deadTag}: <span style="color:var(--gold);">${esc(p.role || "—")}</span></div>`;
    }).join("");
  }
  if (ctx.mode === "bunker") {
    return players.filter((p) => !p.isSpectatorMod).map((p) => {
      const openCnt = (p.cards || []).filter((c) => c.revealed).length;
      const summary = (p.cards || []).map((c) => `${c.revealed ? "✓" : "🔒"}${c.title || c.value || ""}`).join(" · ");
      return `<div style="margin-bottom:4px;"><b>${esc(p.name)}</b> (${openCnt}/${(p.cards || []).length}${p.alive ? "" : " 💀"}): <span style="opacity:0.85;">${esc(summary)}</span></div>`;
    }).join("");
  }
  if (ctx.mode === "whoami") {
    return players.map((p) =>
      `<div><b>${esc(p.name)}</b>: <span style="color:var(--gold);">${esc(p.word || "—")}</span> ${p.guessed ? "✅" : ""}</div>`
    ).join("");
  }
  if (ctx.mode === "crocodile") {
    return `
      <div><b>Текущее слово:</b> <span style="color:var(--gold);">${esc(r.currentWord || "—")}</span></div>
      <div><b>Показывает:</b> ${esc(r.players?.[r.activePlayerId]?.name || "—")}</div>
    `;
  }
  if (ctx.mode === "activity") {
    const c = r.currentCard;
    return `
      <div><b>Активный:</b> ${esc(r.players?.[r.activePlayerId]?.name || "—")}</div>
      <div><b>Слово/Карточка:</b> <span style="color:var(--gold);">${esc(c?.title || c?.words?.[r.selectedColor] || "—")}</span></div>
    `;
  }
  return "";
}

export function syncAdminOverlay() {
  const existingRoot = document.getElementById("sc-admin-root");
  if (!isAdminModeActive()) {
    stopAutoBotLoop();
    if (existingRoot) existingRoot.remove();
    return;
  }

  const ctx = getActiveContext();
  if (!ctx) {
    // Вышли из комнаты - сбрасываем impersonation
    if (adminState.impersonation) adminState.impersonation = null;
    adminState.panelOpen = false;
    stopAutoBotLoop();
    if (existingRoot) existingRoot.remove();
    return;
  }

  // Если сменили комнату - сбрасываем старый impersonation
  if (adminState.impersonation && (adminState.impersonation.mode !== ctx.mode || adminState.impersonation.code !== ctx.code)) {
    adminState.impersonation = null;
  }

  if (adminState.autoBot) startAutoBotLoop();
  else stopAutoBotLoop();

  let root = existingRoot;
  if (!root) {
    root = document.createElement("div");
    root.id = "sc-admin-root";
    document.body.appendChild(root);
  }

  const imp = adminState.impersonation;
  const players = Object.values(ctx.room.players || {});
  const botCount = players.filter(isBotPlayer).length;
  const needToMin = Math.max(0, ctx.minPlayers - players.length);
  const realMyId = imp ? imp.realMyId : ctx.myId;

  const bannerHtml = imp ? `
    <div id="sc-admin-imp-banner" style="position:fixed;top:0;left:0;right:0;z-index:9550;background:linear-gradient(90deg,#92400e,#d97706,#92400e);color:#fff;padding:6px 12px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:12.5px;font-weight:800;box-shadow:0 3px 12px rgba(0,0,0,0.45);">
      <span>🎭 Управление: ${esc(imp.targetName)}</span>
      <button id="sc-admin-return-self" style="background:#111827;color:#fbbf24;border:1px solid #fbbf24;border-radius:8px;padding:3px 9px;font-size:11.5px;font-weight:800;cursor:pointer;">↩️ К себе</button>
    </div>
  ` : "";

  const fabHtml = `
    <button id="sc-admin-fab" title="Панель Админа" style="position:fixed;right:14px;bottom:18px;z-index:9500;height:46px;padding:0 14px;border-radius:24px;border:2px solid #fbbf24;background:linear-gradient(135deg,#1e1b4b,#312e81);color:#fde68a;font-weight:900;font-size:13.5px;display:flex;align-items:center;gap:6px;box-shadow:0 6px 20px rgba(0,0,0,0.5);cursor:pointer;">
      <span>${imp ? "🎭" : "👑"}</span>
      <span>${imp ? esc(imp.targetName.slice(0, 10)) : "Админ"}</span>
      ${adminState.autoBot ? `<span style="width:8px;height:8px;border-radius:50%;background:#4ade80;display:inline-block;"></span>` : ""}
    </button>
  `;

  const modalHtml = adminState.panelOpen ? `
    <div id="sc-admin-backdrop" style="position:fixed;inset:0;z-index:9600;background:rgba(5,7,18,0.72);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:14px;">
      <div id="sc-admin-panel" style="width:100%;max-width:430px;max-height:86vh;overflow-y:auto;background:var(--bg-card,#12172a);border:1.5px solid #fbbf24;border-radius:20px;padding:16px;color:var(--text,#fff);box-shadow:0 18px 48px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <div>
            <div style="font-weight:900;font-size:16px;color:#fbbf24;">👑 Панель Админа · ${esc(ctx.label)}</div>
            <div style="font-size:11.5px;color:var(--text-sec,#94a3b8);">Комната ${esc(ctx.code)} · Фаза: ${esc(ctx.room.phase)} · Ботов: ${botCount}</div>
          </div>
          <button id="sc-admin-close" style="background:rgba(255,255,255,0.1);border:none;color:#fff;width:32px;height:32px;border-radius:10px;font-size:16px;cursor:pointer;">✕</button>
        </div>

        ${adminState.statusMsg ? `<div style="font-size:12px;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.35);color:#fde68a;padding:7px 10px;border-radius:10px;font-weight:700;">${esc(adminState.statusMsg)}</div>` : ""}

        <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;">
          <div style="font-weight:800;font-size:13px;">🤖 Клоны / Боты в лобби</div>
          ${ctx.room.phase === "LOBBY" ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button id="sc-adm-add-1" class="btn-gold" style="padding:9px;font-size:12.5px;">➕ +1 Бот</button>
              <button id="sc-adm-add-min" class="btn-gold" style="padding:9px;font-size:12.5px;" ${needToMin <= 0 ? "disabled" : ""}>⚡ До мин. (${needToMin > 0 ? `+${needToMin}` : "OK"})</button>
            </div>
            <button id="sc-adm-clear-bots" class="btn-outline" style="padding:7px;font-size:12px;border-color:rgba(248,113,113,0.45);color:#f87171;" ${botCount === 0 ? "disabled" : ""}>🗑 Убрать всех ботов (${botCount})</button>
          ` : `<div style="font-size:12px;color:var(--text-sec,#94a3b8);">Игра уже идёт - добавление/удаление ботов доступно в лобби.</div>`}
        </div>

        <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div style="font-weight:800;font-size:13px;">🎭 Управление игроком</div>
            ${imp ? `<button id="sc-adm-back-self" style="background:#fbbf24;color:#111;border:none;border-radius:8px;padding:3px 8px;font-size:11.5px;font-weight:900;cursor:pointer;">↩️ К себе</button>` : ""}
          </div>
          <div style="font-size:11.5px;color:var(--text-sec,#94a3b8);">Нажми на любого игрока, чтобы видеть экран его глазами и ходить за него:</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${players.map((p) => {
              const isCur = p.id === ctx.myId;
              const isReal = p.id === realMyId;
              const bg = isCur ? "linear-gradient(135deg,#d97706,#f59e0b)" : "rgba(255,255,255,0.08)";
              const fg = isCur ? "#111827" : "var(--text,#fff)";
              return `<button class="sc-adm-takeover" data-pid="${esc(p.id)}" style="background:${bg};color:${fg};border:1px solid ${isCur ? "#fde68a" : "rgba(255,255,255,0.14)"};border-radius:10px;padding:6px 10px;font-size:12px;font-weight:800;cursor:pointer;">${isReal ? "👑 " : ""}${esc(p.name)}${isCur ? " ✓" : ""}</button>`;
            }).join("")}
          </div>
        </div>

        <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div style="font-weight:800;font-size:13px;">🧠 Авто-игра ботов (ИИ)</div>
              <div style="font-size:11.5px;color:var(--text-sec,#94a3b8);">Боты сами делают ходы, когда наступает их очередь</div>
            </div>
            <label class="switch" style="flex-shrink:0;">
              <input type="checkbox" id="sc-adm-autobot" ${adminState.autoBot ? "checked" : ""} />
              <span class="slider"></span>
            </label>
          </div>
          <button id="sc-adm-bot-step" class="btn-outline" style="padding:8px;font-size:12.5px;border-color:#fbbf24;color:#fde68a;">▶️ Сделать ход за ботов сейчас</button>
        </div>

        <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;">
          <button id="sc-adm-toggle-secrets" class="btn-outline" style="padding:7px;font-size:12px;">
            ${adminState.showSecrets ? "🙈 Скрыть роли и слова" : "👁 Показать все роли / слова (шпаргалка)"}
          </button>
          ${adminState.showSecrets ? `<div style="font-size:12px;line-height:1.45;padding:6px 4px;max-height:180px;overflow-y:auto;">${buildSecretsHtml(ctx)}</div>` : ""}
        </div>
      </div>
    </div>
  ` : "";

  root.innerHTML = bannerHtml + fabHtml + modalHtml;

  document.getElementById("sc-admin-fab")?.addEventListener("click", () => {
    adminState.panelOpen = !adminState.panelOpen;
    adminState.statusMsg = "";
    syncAdminOverlay();
  });
  document.getElementById("sc-admin-return-self")?.addEventListener("click", () => restoreRealIdentity(true));
  document.getElementById("sc-adm-back-self")?.addEventListener("click", () => restoreRealIdentity(true));
  document.getElementById("sc-admin-close")?.addEventListener("click", () => {
    adminState.panelOpen = false;
    syncAdminOverlay();
  });
  document.getElementById("sc-admin-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "sc-admin-backdrop") {
      adminState.panelOpen = false;
      syncAdminOverlay();
    }
  });
  document.getElementById("sc-adm-add-1")?.addEventListener("click", () => addBots(1));
  document.getElementById("sc-adm-add-min")?.addEventListener("click", () => addBots(needToMin));
  document.getElementById("sc-adm-clear-bots")?.addEventListener("click", () => clearBots());
  document.querySelectorAll(".sc-adm-takeover").forEach((btn) => {
    btn.addEventListener("click", () => switchToPlayer(btn.dataset.pid));
  });
  document.getElementById("sc-adm-autobot")?.addEventListener("change", (e) => {
    adminState.autoBot = Boolean(e.target.checked);
    savePersisted();
    if (adminState.autoBot) startAutoBotLoop();
    else stopAutoBotLoop();
    syncAdminOverlay();
  });
  document.getElementById("sc-adm-bot-step")?.addEventListener("click", () => triggerBotStep(true));
  document.getElementById("sc-adm-toggle-secrets")?.addEventListener("click", () => {
    adminState.showSecrets = !adminState.showSecrets;
    syncAdminOverlay();
  });
}
