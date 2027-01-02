// Общий сервер (мультиигровое лобби): одна комната с друзьями, где хост выбирает любую игру из выпадающего списка!
import { tr } from "./i18n.js?v=88";
import { getCurrentUser, avatarImgSrc, renderLobbyFriendsInviteHtml, bindLobbyFriendsInvite, showTopToast } from "./profile.js?v=138";
import { openPublicRoomsModal, registerPublicRoom } from "./public_rooms.js?v=96";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const UNIFIED_GAMES = [
  { id: "spy", label: "🕶️ Шпион" },
  { id: "mafia", label: "🕵️ Мафия" },
  { id: "bunker", label: "☢️ Бункер" },
  { id: "whoami", label: "❓ Кто я?" },
  { id: "crocodile", label: "🐊 Крокодил (жесты)" },
  { id: "alias", label: "💬 Элиас (словами)" },
  { id: "activity", label: "🎲 Активити" },
];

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

async function createUnifiedRoom() {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль", "Sign in first"));
  const code = genCode();
  const pid = String(user.id);
  const room = {
    code,
    hostId: pid,
    selectedGame: "mafia",
    launchNonce: 0,
    launchCode: "",
    players: {
      [pid]: {
        id: pid,
        userId: pid,
        name: user.nick || "Игрок",
        avatarType: user.avatarType || "default",
        avatarValue: user.avatarValue || "m01.svg",
      },
    },
    updatedAt: Date.now(),
  };
  await fbReq("PUT", `/rooms/hub_${code}.json`, room);
  registerPublicRoom({ mode: "hub", code, name: `Общий сервер • ${user.nick}`, players: 1 });
  hubState.room = room;
  hubState.myId = pid;
  hubState.lastLaunchNonce = 0;
  startPoll();
  deps?.goRoute("unified_server");
}

async function joinUnifiedRoom(rawCode) {
  const user = getCurrentUser();
  if (!user) throw new Error(tr("Войдите в профиль", "Sign in first"));
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw new Error(tr("Введите код сервера", "Enter server code"));
  const room = await fbReq("GET", `/rooms/hub_${code}.json`);
  if (!room || !room.code) throw new Error(tr("Сервер не найден", "Server not found"));
  const pid = String(user.id);
  room.players = room.players || {};
  room.players[pid] = {
    id: pid,
    userId: pid,
    name: user.nick || "Игрок",
    avatarType: user.avatarType || "default",
    avatarValue: user.avatarValue || "m01.svg",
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
      hubState.room = fresh;
      if (fresh.launchNonce && fresh.launchNonce > prevNonce && fresh.launchCode && fresh.selectedGame) {
        hubState.lastLaunchNonce = fresh.launchNonce;
        stopPoll();
        deps?.joinLaunchedGame(fresh.selectedGame, fresh.launchCode);
        return;
      }
      deps?.rerender();
    } catch {}
  }, 2200);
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
            <div class="topbar-sub">${tr("Единая комната для друзей", "Single room for friends")}</div>
            <div class="topbar-title">🌐 ${tr("Общий сервер", "Shared Server")}</div>
          </div>
        </div>
        ${hubState.error ? `<div class="error-box">${esc(hubState.error)}</div>` : ""}
        <div class="glass-card gold" style="text-align:center;">
          <div style="font-size:44px;margin-bottom:6px;">🌐</div>
          <div style="font-weight:900;font-size:19px;color:var(--gold);margin-bottom:6px;">Одна комната — любая игра!</div>
          <div style="font-size:13px;color:var(--text-sec);line-height:1.45;">
            Зайдите с друзьями в один общий сервер, выберите игру из выпадающего списка и запускайте без повторных приглашений.
          </div>
        </div>
        ${
          user
            ? `
          <button class="btn-gold" id="hub-create">✨ Создать общий сервер</button>
          <button class="btn-outline" id="hub-public">🔎 Публичные серверы</button>
          <div class="glass-card">
            <div style="font-size:13px;font-weight:700;margin-bottom:6px;">Вход по коду сервера</div>
            <div style="display:flex;gap:8px;">
              <input class="input" id="hub-code-inp" placeholder="A1B2C3" value="${esc(hubState.joinCode)}" maxlength="8" style="text-transform:uppercase;" />
              <button class="btn-gold" id="hub-join-btn" style="width:auto;padding:0 18px;">Войти</button>
            </div>
          </div>
        `
            : `<button class="btn-outline" id="hub-login">👤 Войти в профиль</button>`
        }
      </div>
    `;
    document.getElementById("hub-back").onclick = () => deps?.goRoute("games");
    const cBtn = document.getElementById("hub-create");
    if (cBtn) cBtn.onclick = async () => { try { await createUnifiedRoom(); } catch (e) { hubState.error = e.message; deps?.rerender(); } };
    const pBtn = document.getElementById("hub-public");
    if (pBtn) pBtn.onclick = () => openPublicRoomsModal("hub", (c) => joinUnifiedRoom(c));
    const jBtn = document.getElementById("hub-join-btn");
    if (jBtn) jBtn.onclick = async () => { try { await joinUnifiedRoom(document.getElementById("hub-code-inp")?.value); } catch (e) { hubState.error = e.message; deps?.rerender(); } };
    const lBtn = document.getElementById("hub-login");
    if (lBtn) lBtn.onclick = () => deps?.goRoute("profile");
    return;
  }

  const players = Object.values(r.players || {});
  const isHost = String(hubState.myId) === String(r.hostId);

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="hub-leave">←</button>
        <div>
          <div class="topbar-sub">Общий сервер</div>
          <div class="topbar-title">Код: ${esc(r.code)}</div>
        </div>
        <button class="chip" id="hub-copy">📋</button>
      </div>

      <div class="glass-card gold">
        <div style="font-weight:800;margin-bottom:8px;">🎮 Выбор игры</div>
        <select class="input" id="hub-game-select" ${isHost ? "" : "disabled"} style="font-size:15px;font-weight:800;">
          ${UNIFIED_GAMES.map((g) => `<option value="${g.id}" ${r.selectedGame === g.id ? "selected" : ""}>${esc(g.label)}</option>`).join("")}
        </select>
        <div style="font-size:12px;color:var(--text-sec);margin-top:6px;">
          ${isHost ? "Выберите игру и нажмите «Запустить» — все участники автоматически перейдут в неё!" : "Хост выбирает игру для всей компании…"}
        </div>
      </div>

      <div class="glass-card gold">
        <div style="font-weight:800;margin-bottom:8px;">👥 Участники на сервере (${players.length})</div>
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

      ${isHost ? `<button class="btn-gold" id="hub-launch">🚀 Запустить: ${esc((UNIFIED_GAMES.find((g) => g.id === r.selectedGame) || UNIFIED_GAMES[0]).label)}</button>` : ""}
    </div>
  `;

  document.getElementById("hub-leave").onclick = () => { leaveUnifiedServer(); deps?.goRoute("games"); };
  document.getElementById("hub-copy").onclick = async () => { try { await navigator.clipboard.writeText(r.code); } catch {} showTopToast(`Код ${r.code} скопирован!`); };
  bindLobbyFriendsInvite(appEl, { code: r.code, mode: "hub" });

  const sel = document.getElementById("hub-game-select");
  if (sel && isHost) {
    sel.onchange = async () => {
      const g = sel.value;
      r.selectedGame = g;
      await fbReq("PATCH", `/rooms/hub_${r.code}.json`, { selectedGame: g, updatedAt: Date.now() });
      deps?.rerender();
    };
  }
  const launchBtn = document.getElementById("hub-launch");
  if (launchBtn && isHost) {
    launchBtn.onclick = async () => {
      const g = r.selectedGame || "mafia";
      const targetCode = await deps?.createGameForHub(g, r);
      if (targetCode) {
        const nonce = (r.launchNonce || 0) + 1;
        hubState.lastLaunchNonce = nonce;
        await fbReq("PATCH", `/rooms/hub_${r.code}.json`, { selectedGame: g, launchCode: targetCode, launchNonce: nonce, updatedAt: Date.now() });
      }
    };
  }
}
