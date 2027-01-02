// User Profile, Accounts (Firebase RTDB with SHA-256 + admin recoveryCode),
// 20 Default Avatars (10M/10F) + Gallery Upload, Friends, Requests, Live Lobby Invites,
// XP / Levels, Funny Frames & Titles, Tiered Achievements, Detailed Match History
import { tr } from "./i18n.js?v=88";
import { playAchievementUnlock } from "./sfx.js?v=88";
import { isAdminUser, adminState, setAdminModeEnabled } from "./admin.js?v=114";
import {
  AVATAR_FRAMES,
  PLAYER_TITLES,
  ACHIEVEMENTS,
  TIER_META,
  levelInfoFromXp,
  getFrameById,
  getTitleById,
  frameClassFor,
  titleTextFor,
  computeSpyXp,
  computeMafiaXp,
  computeBunkerXp,
  getAchievementTier,
  findNewlyUnlockedTiers,
} from "./progression.js?v=130";

export { frameClassFor, titleTextFor, levelInfoFromXp, getFrameById, getTitleById };

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com/rooms/_accounts";
const SESSION_KEY = "spy_profile_session_v1";

export const MALE_AVATARS = Array.from({ length: 10 }, (_, i) => `av_m${String(i + 1).padStart(2, "0")}.png`);
export const FEMALE_AVATARS = Array.from({ length: 10 }, (_, i) => `av_f${String(i + 1).padStart(2, "0")}.png`);

const state = (window.__VARIETY_PROFILE_STATE__ = window.__VARIETY_PROFILE_STATE__ || {
  user: null, // full user object synced with Firebase
  friendsData: {}, // { [uid]: { id, nick, avatarType, avatarValue, gender, birthday } }
  incomingRequests: [], // [{ fromId, fromNick, createdAt }]
  seenRequestIds: new Set(),
  seenInviteIds: new Set(),
  activeInvite: null,
  pollTimer: null,
  onUpdateCallbacks: new Set(),
  onJoinInviteCallback: null,
  onOpenRequestsCallback: null,
  profileSubView: "main", // main | friends | add_friend | requests
  authTab: "login", // login | register | recover
  authError: "",
  authSuccess: "",
  authLoading: false,
  draft: null, // { nick, gender, birthday, avatarType, avatarValue }
  draftDirty: false,
  saveMsg: "",
});

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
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

function nickIndexKey(nick) {
  const norm = String(nick || "").trim().toLowerCase();
  return Array.from(new TextEncoder().encode(norm))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomHex(len = 12) {
  const arr = new Uint8Array(Math.ceil(len / 2));
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, len);
}

function generateRecoveryCode() {
  const alpha = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = (n) => Array.from({ length: n }, () => alpha[Math.floor(Math.random() * alpha.length)]).join("");
  return `RC-${part(4)}-${part(4)}`;
}

// Pure-JS SHA-256 fallback if crypto.subtle is unavailable
function sha256Fallback(ascii) {
  const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
  const maxWord = Math.pow(2, 32);
  let result = "";
  const words = [];
  const bytes = new TextEncoder().encode(ascii);
  const bitLen = bytes.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  const padded = Array.from(bytes);
  padded.push(0x80);
  while (padded.length % 64 !== 56) padded.push(0);
  for (let i = 0; i < padded.length; i++) {
    words[i >> 2] |= padded[i] << (((3 - i) % 4) * 8);
  }
  words[words.length] = (bitLen / maxWord) | 0;
  words[words.length] = bitLen | 0;
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const a = hash[0], e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6]; hash[6] = hash[5]; hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2]; hash[2] = hash[1]; hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

export async function sha256Hex(str) {
  try {
    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch {}
  return sha256Fallback(str);
}

export function avatarImgSrc(userObj) {
  if (!userObj) return `assets/avatars/${MALE_AVATARS[0]}`;
  if (userObj.avatarType === "custom" && typeof userObj.avatarValue === "string" && userObj.avatarValue.startsWith("data:image/")) {
    return userObj.avatarValue;
  }
  const file = userObj.avatarValue && userObj.avatarValue.endsWith(".png") ? userObj.avatarValue : MALE_AVATARS[0];
  return `assets/avatars/${encodeURIComponent(file)}`;
}

export function getCurrentUser() {
  return state.user;
}

export function isLoggedIn() {
  return Boolean(state.user && state.user.id);
}

export function getIncomingRequestCount() {
  return state.incomingRequests.length;
}

export function getFriendIds() {
  return state.user && state.user.friends ? Object.keys(state.user.friends).filter((k) => state.user.friends[k]) : [];
}

export function isFriend(uid) {
  if (!uid || !state.user || !state.user.friends) return false;
  return Boolean(state.user.friends[String(uid)]);
}

export function onProfileChanged(cb) {
  state.onUpdateCallbacks.add(cb);
}

function notifyProfileChanged() {
  state.onUpdateCallbacks.forEach((cb) => {
    try { cb(); } catch {}
  });
}

function saveSession(uid, passwordHash) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ uid, passwordHash }));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// ===== Top floating toast (slides up & fades out cleanly) =====
export function showTopToast(text, accent = "emerald") {
  const el = document.createElement("div");
  el.className = `top-toast ${accent}`;
  el.textContent = text;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    el.classList.add("hide-up");
    setTimeout(() => el.remove(), 420);
  }, 2400);
}

export function showAchievementBanner(ach, tierMeta) {
  playAchievementUnlock();
  const el = document.createElement("div");
  el.className = "top-notif-banner ach-unlock";
  el.innerHTML = `
    <div style="font-size:28px;line-height:1;">${ach.emoji}</div>
    <div style="flex:1;min-width:0;">
      <div style="font-size:10.5px;font-weight:900;color:${tierMeta.color};letter-spacing:0.8px;text-transform:uppercase;">
        ${tierMeta.icon} ДОСТИЖЕНИЕ (${tierMeta.label}) • +${tierMeta.xpBonus} XP
      </div>
      <div style="font-size:14px;font-weight:900;color:var(--text);margin-top:2px;">${esc(ach.title)}</div>
      <div style="font-size:11.5px;color:var(--text-sec);">${esc(ach.desc)}</div>
    </div>
  `;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 360);
  }, 4200);
}

export function showXpRewardToast(xpEarned, leveledUpTo = 0) {
  if (!xpEarned) return;
  const msg = leveledUpTo > 0
    ? `🎉 +${xpEarned} XP! НОВЫЙ УРОВЕНЬ: ${leveledUpTo}!`
    : `⭐ +${xpEarned} XP получено!`;
  showTopToast(msg, "gold");
}

function showFriendRequestBanner(req) {
  const existing = document.getElementById("ny-req-banner");
  if (existing) existing.remove();
  const el = document.createElement("div");
  el.id = "ny-req-banner";
  el.className = "top-notif-banner";
  el.innerHTML = `
    <div style="flex:1;min-width:0;">
      <div style="font-size:11px;font-weight:800;color:var(--gold);letter-spacing:0.6px;text-transform:uppercase;">${tr("Новый запрос в друзья", "New Friend Request")}</div>
      <div style="font-size:13.5px;font-weight:700;color:var(--text);margin-top:2px;">👤 ${esc(req.fromNick)} ${tr("кинул(а) запрос в друзья", "sent you a friend request")}</div>
    </div>
    <button class="notif-btn-go" id="req-banner-open">${tr("Открыть", "Open")}</button>
    <button class="notif-btn-x" id="req-banner-close">✕</button>
  `;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  const close = () => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 320);
  };
  el.querySelector("#req-banner-open").onclick = () => {
    close();
    state.profileSubView = "requests";
    if (state.onOpenRequestsCallback) state.onOpenRequestsCallback();
  };
  el.querySelector("#req-banner-close").onclick = close;
  setTimeout(close, 6500);
}

function showLobbyInviteBanner(inv) {
  const existing = document.getElementById("ny-invite-banner");
  if (existing) existing.remove();
  const modeLabel =
    inv.mode === "mafia" ? tr("Мафия", "Mafia")
    : inv.mode === "bunker" ? tr("Бункер", "Bunker")
    : inv.mode === "whoami" ? tr("Кто я?", "Who Am I?")
    : inv.mode === "crocodile" ? tr("Крокодил", "Crocodile")
    : inv.mode === "activity" ? tr("Активити", "Activity")
    : tr("Шпион", "Spy");
  const el = document.createElement("div");
  el.id = "ny-invite-banner";
  el.className = "top-notif-banner invite";
  el.innerHTML = `
    <div style="flex:1;min-width:0;">
      <div style="font-size:11px;font-weight:800;color:#4ade80;letter-spacing:0.6px;text-transform:uppercase;">🎮 ${tr("Приглашение в игру", "Game Invite")}</div>
      <div style="font-size:13.5px;font-weight:700;color:var(--text);margin-top:2px;">${esc(inv.fromNick)} ${tr("приглашает в", "invites you to")} ${modeLabel} (${esc(inv.code)})</div>
    </div>
    <button class="notif-btn-go" id="inv-banner-join">${tr("Войти", "Join")}</button>
    <button class="notif-btn-x" id="inv-banner-close">✕</button>
  `;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  const close = () => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 320);
  };
  el.querySelector("#inv-banner-join").onclick = async () => {
    close();
    await dismissInvite(inv.id);
    if (state.onJoinInviteCallback) state.onJoinInviteCallback(inv);
  };
  el.querySelector("#inv-banner-close").onclick = async () => {
    close();
    await dismissInvite(inv.id);
  };
}

export async function dismissInvite(inviteId) {
  if (!state.user || !inviteId) return;
  try {
    await fbReq("DELETE", `/invites/${state.user.id}/${inviteId}.json`);
  } catch {}
}

async function refreshFriendsProfiles() {
  const fids = getFriendIds();
  await Promise.all(
    fids.map(async (fid) => {
      try {
        const u = await fbReq("GET", `/users/${fid}.json`);
        if (u && u.id) {
          state.friendsData[fid] = {
            id: String(u.id),
            nick: u.nick || `ID ${fid}`,
            avatarType: u.avatarType || "default",
            avatarValue: u.avatarValue || MALE_AVATARS[0],
            gender: u.gender || "",
            birthday: u.birthday || "",
          };
        }
      } catch {}
    })
  );
}

async function pollUserSocial(initial = false) {
  if (!state.user || !state.user.id) return;
  if (!initial && typeof document !== "undefined" && document.hidden) return;
  const uid = state.user.id;
  try {
    const fresh = await fbReq("GET", `/users/${uid}.json`);
    if (fresh && fresh.id) {
      const prevFriendCount = getFriendIds().length;
      const prevReqCount = state.incomingRequests.length;
      state.user = fresh;
      const reqObj = fresh.friendRequests || {};
      const list = Object.values(reqObj).filter((r) => r && r.fromId);
      state.incomingRequests = list;

      for (const r of list) {
        if (!state.seenRequestIds.has(r.fromId)) {
          state.seenRequestIds.add(r.fromId);
          if (!initial) showFriendRequestBanner(r);
        }
      }

      if (getFriendIds().length !== prevFriendCount || initial) {
        await refreshFriendsProfiles();
      }
      if (list.length !== prevReqCount || getFriendIds().length !== prevFriendCount) {
        notifyProfileChanged();
      }
    }

    // Poll lobby invites (ignore invites older than 10 minutes)
    const invMap = await fbReq("GET", `/invites/${uid}.json`);
    if (invMap && typeof invMap === "object") {
      const now = Date.now();
      for (const [invId, inv] of Object.entries(invMap)) {
        if (!inv || !inv.code) continue;
        if (now - (inv.createdAt || 0) > 10 * 60 * 1000) {
          dismissInvite(invId);
          continue;
        }
        if (!state.seenInviteIds.has(invId)) {
          state.seenInviteIds.add(invId);
          showLobbyInviteBanner({ ...inv, id: invId });
        }
      }
    }
  } catch {}
}

function startSocialPolling() {
  stopSocialPolling();
  pollUserSocial(true);
  state.pollTimer = setInterval(() => pollUserSocial(false), 3800);
}

function stopSocialPolling() {
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

export async function initProfileModule({ onJoinInvite, onOpenRequests } = {}) {
  state.onJoinInviteCallback = onJoinInvite || null;
  state.onOpenRequestsCallback = onOpenRequests || null;
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (raw && raw.uid && raw.passwordHash) {
      const u = await fbReq("GET", `/users/${raw.uid}.json`);
      if (u && u.id && u.passwordHash === raw.passwordHash) {
        state.user = u;
        syncDraftFromUser();
        startSocialPolling();
        notifyProfileChanged();
      } else {
        clearSession();
      }
    }
  } catch {}
}

function syncDraftFromUser() {
  if (!state.user) {
    state.draft = null;
    state.draftDirty = false;
    return;
  }
  state.draft = {
    nick: state.user.nick || "",
    gender: state.user.gender || "",
    birthday: state.user.birthday || "",
    avatarType: state.user.avatarType || "default",
    avatarValue: state.user.avatarValue || MALE_AVATARS[0],
    selectedFrame: state.user.selectedFrame || "default",
    selectedTitle: state.user.selectedTitle || "",
  };
  state.draftDirty = false;
}

async function generateUniqueNumericId() {
  for (let i = 0; i < 15; i++) {
    const candidate = String(100000 + Math.floor(Math.random() * 900000));
    const exists = await fbReq("GET", `/users/${candidate}/id.json`);
    if (!exists) return candidate;
  }
  return String(Date.now()).slice(-7);
}

export async function registerAccount(nick, password) {
  const cleanNick = String(nick || "").trim();
  const cleanPass = String(password || "");
  if (cleanNick.length < 2 || cleanNick.length > 20) {
    throw new Error(tr("Ник должен быть от 2 до 20 символов", "Nickname must be 2-20 characters"));
  }
  if (cleanPass.length < 4) {
    throw new Error(tr("Пароль должен быть не короче 4 символов", "Password must be at least 4 characters"));
  }
  const nKey = nickIndexKey(cleanNick);
  const existingUid = await fbReq("GET", `/nickIndex/${nKey}.json`);
  if (existingUid) {
    throw new Error(tr("Этот ник уже занят", "This nickname is already taken"));
  }

  const uid = await generateUniqueNumericId();
  const salt = randomHex(16);
  const passwordHash = await sha256Hex(`${salt}:${cleanPass}`);
  const recoveryCode = generateRecoveryCode();
  const userObj = {
    id: uid,
    nick: cleanNick,
    nickLower: cleanNick.toLowerCase(),
    salt,
    passwordHash,
    recoveryCode,
    gender: "",
    birthday: "",
    avatarType: "default",
    avatarValue: MALE_AVATARS[Math.floor(Math.random() * MALE_AVATARS.length)],
    xp: 0,
    selectedFrame: "default",
    selectedTitle: "",
    achievements: {},
    createdAt: Date.now(),
    friends: {},
    friendRequests: {},
  };

  await fbReq("PUT", `/users/${uid}.json`, userObj);
  await fbReq("PUT", `/nickIndex/${nKey}.json`, uid);
  state.user = userObj;
  saveSession(uid, passwordHash);
  syncDraftFromUser();
  startSocialPolling();
  notifyProfileChanged();
  return userObj;
}

export async function loginAccount(nick, password) {
  const cleanNick = String(nick || "").trim();
  const cleanPass = String(password || "");
  if (!cleanNick || !cleanPass) {
    throw new Error(tr("Введите ник и пароль", "Enter nickname and password"));
  }
  const nKey = nickIndexKey(cleanNick);
  const uid = await fbReq("GET", `/nickIndex/${nKey}.json`);
  if (!uid) {
    throw new Error(tr("Аккаунт с таким ником не найден", "Account not found"));
  }
  const u = await fbReq("GET", `/users/${uid}.json`);
  if (!u || !u.id) {
    throw new Error(tr("Аккаунт не найден", "Account not found"));
  }
  const checkHash = await sha256Hex(`${u.salt || ""}:${cleanPass}`);
  if (checkHash !== u.passwordHash) {
    throw new Error(tr("Неверный пароль", "Incorrect password"));
  }
  state.user = u;
  saveSession(u.id, u.passwordHash);
  syncDraftFromUser();
  startSocialPolling();
  notifyProfileChanged();
  return u;
}

export async function recoverAccount(nick, recoveryCode, newPassword) {
  const cleanNick = String(nick || "").trim();
  const cleanCode = String(recoveryCode || "").trim().toUpperCase();
  const cleanPass = String(newPassword || "");
  if (!cleanNick || !cleanCode || cleanPass.length < 4) {
    throw new Error(tr("Заполните ник, код восстановления и новый пароль (от 4 симв.)", "Fill nickname, recovery code & new password (min 4 chars)"));
  }
  const uid = await fbReq("GET", `/nickIndex/${nickIndexKey(cleanNick)}.json`);
  if (!uid) throw new Error(tr("Аккаунт не найден", "Account not found"));
  const u = await fbReq("GET", `/users/${uid}.json`);
  if (!u || String(u.recoveryCode || "").toUpperCase() !== cleanCode) {
    throw new Error(tr("Неверный код восстановления", "Invalid recovery code"));
  }
  const newSalt = randomHex(16);
  const newHash = await sha256Hex(`${newSalt}:${cleanPass}`);
  const nextCode = generateRecoveryCode();
  await fbReq("PATCH", `/users/${uid}.json`, { salt: newSalt, passwordHash: newHash, recoveryCode: nextCode });
  u.salt = newSalt;
  u.passwordHash = newHash;
  u.recoveryCode = nextCode;
  state.user = u;
  saveSession(u.id, newHash);
  syncDraftFromUser();
  startSocialPolling();
  notifyProfileChanged();
  return u;
}

export function logoutAccount() {
  stopSocialPolling();
  clearSession();
  state.user = null;
  state.friendsData = {};
  state.incomingRequests = [];
  state.seenRequestIds.clear();
  state.seenInviteIds.clear();
  state.draft = null;
  state.draftDirty = false;
  state.profileSubView = "main";
  notifyProfileChanged();
}

export async function saveProfileDraft() {
  if (!state.user || !state.draft) return;
  const uid = state.user.id;
  const newNick = state.draft.nick.trim();
  if (newNick.length < 2 || newNick.length > 20) {
    throw new Error(tr("Ник должен быть от 2 до 20 символов", "Nickname must be 2-20 characters"));
  }
  const oldKey = nickIndexKey(state.user.nick);
  const newKey = nickIndexKey(newNick);
  if (newKey !== oldKey) {
    const taken = await fbReq("GET", `/nickIndex/${newKey}.json`);
    if (taken && String(taken) !== String(uid)) {
      throw new Error(tr("Этот ник уже занят другим игроком", "This nickname is already taken"));
    }
    await fbReq("PUT", `/nickIndex/${newKey}.json`, uid);
    await fbReq("DELETE", `/nickIndex/${oldKey}.json`).catch(() => {});
  }

  const patch = {
    nick: newNick,
    nickLower: newNick.toLowerCase(),
    gender: state.draft.gender || "",
    birthday: state.draft.birthday || "",
    avatarType: state.draft.avatarType || "default",
    avatarValue: state.draft.avatarValue || MALE_AVATARS[0],
    selectedFrame: state.draft.selectedFrame || "default",
    selectedTitle: state.draft.selectedTitle || "",
  };
  await fbReq("PATCH", `/users/${uid}.json`, patch);
  state.user = { ...state.user, ...patch };
  state.draftDirty = false;
  state.saveMsg = tr("Профиль сохранён!", "Profile saved!");
  notifyProfileChanged();
}

export async function sendFriendRequestById(targetId) {
  if (!state.user) throw new Error(tr("Сначала войдите в аккаунт", "Sign in first"));
  const tid = String(targetId || "").replace(/\D/g, "");
  if (!tid) throw new Error(tr("Введите числовой ID игрока", "Enter numeric player ID"));
  if (tid === String(state.user.id)) throw new Error(tr("Нельзя добавить самого себя", "You cannot add yourself"));
  if (isFriend(tid)) throw new Error(tr("Игрок уже в друзьях", "Already in your friends list"));
  const target = await fbReq("GET", `/users/${tid}.json`);
  if (!target || !target.id) throw new Error(tr("Игрок с таким ID не найден", "Player with this ID not found"));

  // Если этот игрок уже отправил нам запрос - сразу принимаем дружбу!
  const myIncoming = state.user.friendRequests && state.user.friendRequests[tid];
  if (myIncoming) {
    await acceptFriendRequest(tid);
    return `${target.nick || `ID ${tid}`} (${tr("принят встречный запрос!", "mutual request accepted!")})`;
  }
  // Проверяем, не отправляли ли уже запрос
  if (target.friendRequests && target.friendRequests[String(state.user.id)]) {
    throw new Error(tr("Запрос этому игроку уже отправлен", "Friend request already sent"));
  }

  await fbReq("PUT", `/users/${tid}/friendRequests/${state.user.id}.json`, {
    fromId: String(state.user.id),
    fromNick: state.user.nick,
    createdAt: Date.now(),
  });
  return target.nick || `ID ${tid}`;
}

export async function acceptFriendRequest(fromId) {
  if (!state.user) return;
  const uid = String(state.user.id);
  const fid = String(fromId);
  await Promise.all([
    fbReq("PUT", `/users/${uid}/friends/${fid}.json`, true),
    fbReq("PUT", `/users/${fid}/friends/${uid}.json`, true),
    fbReq("DELETE", `/users/${uid}/friendRequests/${fid}.json`),
    fbReq("DELETE", `/users/${fid}/friendRequests/${uid}.json`).catch(() => {}),
  ]);
  await pollUserSocial(false);
  await refreshFriendsProfiles();
  notifyProfileChanged();
}

export async function declineFriendRequest(fromId) {
  if (!state.user) return;
  await fbReq("DELETE", `/users/${state.user.id}/friendRequests/${fromId}.json`);
  await pollUserSocial(false);
  notifyProfileChanged();
}

export async function removeFriend(friendId) {
  if (!state.user) return;
  const uid = String(state.user.id);
  const fid = String(friendId);
  await Promise.all([
    fbReq("DELETE", `/users/${uid}/friends/${fid}.json`),
    fbReq("DELETE", `/users/${fid}/friends/${uid}.json`).catch(() => {}),
  ]);
  delete state.friendsData[fid];
  await pollUserSocial(false);
  notifyProfileChanged();
}

export async function sendLobbyInvite(friendId, { code, mode, category = "" }) {
  if (!state.user || !friendId || !code) return;
  const invId = `inv_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  await fbReq("PUT", `/invites/${friendId}/${invId}.json`, {
    id: invId,
    fromId: String(state.user.id),
    fromNick: state.user.nick,
    mode,
    category,
    code,
    createdAt: Date.now(),
  });
}

export async function fetchPublicProfile(uid) {
  if (!uid) return null;
  try {
    const u = await fbReq("GET", `/users/${uid}.json`);
    if (!u || !u.id) return null;
    return {
      id: String(u.id),
      nick: u.nick || `ID ${uid}`,
      gender: u.gender || "",
      birthday: u.birthday || "",
      avatarType: u.avatarType || "default",
      avatarValue: u.avatarValue || MALE_AVATARS[0],
      xp: Number(u.xp || 0),
      selectedFrame: u.selectedFrame || "default",
      selectedTitle: u.selectedTitle || "",
      achievements: u.achievements || {},
      stats: u.stats || null,
    };
  } catch {
    return null;
  }
}

function compressGalleryFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function normalizeStats(raw) {
  const s = raw && typeof raw === "object" ? raw : {};
  const spy = s.spy || {};
  const mafia = s.mafia || {};
  const bunker = s.bunker || {};
  const roleKeys = ["mafia", "commissar", "doctor", "butterfly", "maniac", "civilian", "host_mod"];
  const mafiaNorm = {};
  roleKeys.forEach((k) => {
    const r = mafia[k] || {};
    mafiaNorm[k] = { wins: Number(r.wins || 0), losses: Number(r.losses || 0) };
  });
  return {
    spy: {
      spyWins: Number(spy.spyWins || 0),
      spyLosses: Number(spy.spyLosses || 0),
      civWins: Number(spy.civWins || 0),
      civLosses: Number(spy.civLosses || 0),
    },
    mafia: mafiaNorm,
    mafiaHistory: Array.isArray(s.mafiaHistory) ? s.mafiaHistory : [],
    bunker: {
      wins: Number(bunker.wins || 0),
      losses: Number(bunker.losses || 0),
      winBuilds: Array.isArray(bunker.winBuilds) ? bunker.winBuilds : [],
      history: Array.isArray(bunker.history) ? bunker.history : [],
    },
  };
}

export async function grantXpAndAchievements(xpDelta = 0, counterDeltas = {}, showXpToastFlag = true) {
  if (!state.user) return { xpEarned: 0, leveledUpTo: 0, unlocked: [] };
  const uid = String(state.user.id);
  let curXp = Number(state.user.xp || 0);
  let curAch = { ...(state.user.achievements || {}) };
  try {
    const [rXp, rAch] = await Promise.all([
      fbReq("GET", `/users/${uid}/xp.json`).catch(() => null),
      fbReq("GET", `/users/${uid}/achievements.json`).catch(() => null),
    ]);
    if (typeof rXp === "number") curXp = rXp;
    if (rAch && typeof rAch === "object") curAch = { ...rAch };
  } catch {}

  const prevLvl = levelInfoFromXp(curXp).level;
  const nextAch = { ...curAch };
  Object.entries(counterDeltas || {}).forEach(([k, v]) => {
    if (v > 0) nextAch[k] = Number(nextAch[k] || 0) + Number(v);
  });

  const unlocked = findNewlyUnlockedTiers(curAch, nextAch);
  let bonusXp = 0;
  unlocked.forEach((u) => { bonusXp += u.tierMeta.xpBonus; });
  const totalAdd = Math.max(0, Math.floor(xpDelta)) + bonusXp;
  const nextXp = curXp + totalAdd;
  const nextLvl = levelInfoFromXp(nextXp).level;
  const leveledUpTo = nextLvl > prevLvl ? nextLvl : 0;

  state.user.xp = nextXp;
  state.user.achievements = nextAch;
  try {
    await fbReq("PATCH", `/users/${uid}.json`, { xp: nextXp, achievements: nextAch });
  } catch {}

  if (showXpToastFlag && totalAdd > 0) {
    showXpRewardToast(totalAdd, leveledUpTo);
  }
  unlocked.forEach((u, idx) => {
    setTimeout(() => showAchievementBanner(u.ach, u.tierMeta), idx * 1100);
  });
  notifyProfileChanged();
  return { xpEarned: totalAdd, leveledUpTo, unlocked };
}

export async function incrementAchievement(key, delta = 1) {
  if (!state.user || !key) return;
  return grantXpAndAchievements(0, { [key]: delta }, false);
}

async function loadFreshStats(uid) {
  try {
    const remote = await fbReq("GET", `/users/${uid}/stats.json`);
    if (remote && typeof remote === "object") return normalizeStats(remote);
  } catch {}
  return normalizeStats(state.user?.stats);
}

export async function recordSpyResult(wasSpy, won) {
  if (!state.user) return { xpEarned: 0, leveledUpTo: 0 };
  const uid = String(state.user.id);
  const st = await loadFreshStats(uid);
  if (wasSpy) {
    if (won) st.spy.spyWins += 1;
    else st.spy.spyLosses += 1;
  } else {
    if (won) st.spy.civWins += 1;
    else st.spy.civLosses += 1;
  }
  state.user.stats = st;
  try {
    await fbReq("PUT", `/users/${uid}/stats.json`, st);
  } catch {}
  const xp = computeSpyXp(wasSpy, won);
  const counters = { total_games: 1 };
  if (won && wasSpy) counters.spy_wins = 1;
  if (won && !wasSpy) counters.sherlock_wins = 1;
  return grantXpAndAchievements(xp, counters, true);
}

export async function recordMafiaResult(roleId, won, winner = "", playersList = []) {
  if (!state.user) return { xpEarned: 0, leveledUpTo: 0 };
  const uid = String(state.user.id);
  const st = await loadFreshStats(uid);
  const key = st.mafia[roleId] ? roleId : "civilian";
  if (won) st.mafia[key].wins += 1;
  else st.mafia[key].losses += 1;
  if (Array.isArray(playersList) && playersList.length) {
    const today = new Date().toISOString().slice(0, 10);
    st.mafiaHistory = [
      {
        date: today,
        winner: String(winner || ""),
        myRole: key,
        won: Boolean(won),
        players: playersList.map((p) => ({
          name: String(p.name || "?"),
          role: String(p.role || "civilian"),
          alive: Boolean(p.alive),
          elimNote: String(p.elimNote || ""),
        })),
      },
      ...(st.mafiaHistory || []),
    ].slice(0, 20);
  }
  state.user.stats = st;
  try {
    await fbReq("PUT", `/users/${uid}/stats.json`, st);
  } catch {}
  const xp = computeMafiaXp(key, won);
  const counters = { total_games: 1 };
  if (won && key === "mafia") counters.mafia_wins = 1;
  return grantXpAndAchievements(xp, counters, true);
}

const MAFIA_ROLE_LABELS = {
  mafia: ["🔫", "Мафия", "#e53935"],
  commissar: ["🕵️", "Комиссар", "#42a5f5"],
  doctor: ["🩺", "Доктор", "#2ecc71"],
  butterfly: ["🦋", "Ночная бабочка", "#e066ff"],
  maniac: ["🔪", "Маньяк", "#ff9800"],
  civilian: ["🧑", "Мирный", "#90a4ae"],
  host_mod: ["🎩", "Ведущий", "#e8c872"],
};

function openMafiaHistoryDetailModal(match) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot || !match) return;
  const winTitle =
    match.winner === "mafia"
      ? "ПОБЕДА МАФИИ"
      : match.winner === "maniac"
        ? "ПОБЕДА МАНЬЯКА"
        : match.winner === "draw"
          ? "🏚️ ГОРОД ОПУСТЕЛ..."
          : "ПОБЕДА МИРНЫХ";
  const winColor =
    match.winner === "mafia"
      ? "#e53935"
      : match.winner === "maniac"
        ? "#ff9800"
        : match.winner === "draw"
          ? "#94a3b8"
          : "#2ecc71";
  const myOutcomeText =
    match.myRole === "host_mod"
      ? "🎩 Вы провели игру как ведущий"
      : match.won
        ? "✅ Вы победили"
        : "❌ Вы проиграли";
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card" style="max-height:82vh;overflow-y:auto;">
      <div style="text-align:center;margin-bottom:12px;">
        <span class="pill" style="color:${winColor};border-color:${winColor};">${winTitle}</span>
        <div style="font-size:12px;color:var(--text-muted);margin-top:6px;">
          ${esc(match.date || "")} • ${myOutcomeText}
        </div>
      </div>
      <div style="font-size:12px;font-weight:800;color:var(--gold);margin-bottom:8px;letter-spacing:0.6px;">РОЛИ ИГРОКОВ В НАЧАЛЕ ИГРЫ</div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${(match.players || [])
          .map((p) => {
            const [em, title, col] = MAFIA_ROLE_LABELS[p.role] || MAFIA_ROLE_LABELS.civilian;
            const statusTxt = p.alive ? "Выжил" : (p.elimNote ? `Выбыл: ${p.elimNote}` : "Выбыл");
            return `
              <div class="row-between" style="padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid var(--subtle-border);gap:8px;">
                <div style="min-width:0;">
                  <div style="font-weight:700;color:${p.alive ? "var(--text)" : "var(--text-muted)"};">${p.alive ? "" : "☠️ "}${esc(p.name)}</div>
                  <div style="font-size:10.5px;color:${p.alive ? "#4ade80" : "#ff8a80"};font-weight:700;">${esc(statusTxt)}</div>
                </div>
                <span class="pill" style="color:${col};border-color:${col}66;font-size:11px;padding:3px 8px;flex-shrink:0;">${em} ${title}</span>
              </div>
            `;
          })
          .join("")}
      </div>
      <button class="btn-outline" id="mh-detail-close" style="margin-top:14px;">Закрыть</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#mh-detail-close").onclick = () => modal.remove();
  overlayRoot.appendChild(modal);
}

function openBunkerHistoryDetailModal(match) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot || !match) return;
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card" style="max-height:84vh;overflow-y:auto;">
      <div style="text-align:center;margin-bottom:12px;">
        <span class="pill ${match.survived ? "emerald" : "crimson"}">${match.survived ? "👑 БУНКЕР ВЫЖИЛ" : "☠️ БУНКЕР НЕ ВЫЖИЛ"}</span>
        <div style="font-size:16px;font-weight:900;color:var(--gold);margin-top:8px;">☄️ ${esc(match.catastrophe || "Бункер")}</div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">
          ${esc(match.date || "")} • ${match.mySurvived ? "✅ Вы попали в бункер" : "❌ Вы не прошли"} • Мест: ${match.seats || "?"}
        </div>
      </div>
      <div style="font-size:12px;font-weight:800;color:var(--gold);margin-bottom:8px;letter-spacing:0.6px;">ИГРОКИ, КАРТЫ И ВЫЛЕТЫ</div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${(match.players || [])
          .map((p) => {
            const stTxt = p.alive ? "👑 Попал в бункер" : (p.exiledRound > 0 ? `❌ Изгнан в раунде ${p.exiledRound}` : "❌ Изгнан");
            return `
              <div style="padding:8px 10px;border-radius:11px;background:rgba(255,255,255,0.03);border:1px solid ${p.alive ? "rgba(74,222,128,0.4)" : "var(--subtle-border)"};">
                <div class="row-between" style="margin-bottom:5px;">
                  <span style="font-weight:800;font-size:13.5px;color:${p.alive ? "var(--text)" : "var(--text-muted)"};">${esc(p.name)}</span>
                  <span style="font-size:11px;font-weight:800;color:${p.alive ? "#4ade80" : "#ff8a80"};">${stTxt}</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:4px;">
                  ${(p.cards || []).map((c) => `<span style="font-size:10.5px;padding:2px 6px;border-radius:7px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:var(--text-sec);">${esc(c)}</span>`).join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
      <button class="btn-outline" id="bh-detail-close" style="margin-top:14px;">Закрыть</button>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#bh-detail-close").onclick = () => modal.remove();
  overlayRoot.appendChild(modal);
}

function bindMafiaHistoryClicks(containerEl, rawStats) {
  const st = normalizeStats(rawStats);
  const hist = st.mafiaHistory || [];
  containerEl.querySelectorAll("[data-mafia-hist-idx]").forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.mafiaHistIdx);
      if (hist[idx]) openMafiaHistoryDetailModal(hist[idx]);
    };
  });
  const bHist = st.bunker?.history || [];
  containerEl.querySelectorAll("[data-bunker-hist-idx]").forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.bunkerHistIdx);
      if (bHist[idx]) openBunkerHistoryDetailModal(bHist[idx]);
    };
  });
}

export async function recordBunkerResult(won, catastrophe = "", traits = [], matchDetails = null) {
  if (!state.user) return { xpEarned: 0, leveledUpTo: 0 };
  const uid = String(state.user.id);
  const st = await loadFreshStats(uid);
  const today = new Date().toISOString().slice(0, 10);
  if (won) {
    st.bunker.wins += 1;
  } else {
    st.bunker.losses += 1;
  }
  if (traits && traits.length) {
    st.bunker.winBuilds = [
      { catastrophe: String(catastrophe || ""), date: today, won: Boolean(won), traits: traits.map((x) => String(x)) },
      ...(st.bunker.winBuilds || []),
    ].slice(0, 20);
  }
  if (matchDetails && Array.isArray(matchDetails.players) && matchDetails.players.length) {
    st.bunker.history = [
      {
        date: today,
        catastrophe: String(catastrophe || ""),
        survived: Boolean(matchDetails.survived),
        mySurvived: Boolean(won),
        seats: Number(matchDetails.seats || 0),
        players: matchDetails.players.map((p) => ({
          name: String(p.name || "?"),
          alive: Boolean(p.alive),
          exiledRound: Number(p.exiledRound || 0),
          cards: Array.isArray(p.cards) ? p.cards.map((x) => String(x)) : [],
        })),
      },
      ...(st.bunker.history || []),
    ].slice(0, 20);
  }
  state.user.stats = st;
  try {
    await fbReq("PUT", `/users/${uid}/stats.json`, st);
  } catch {}
  const xp = computeBunkerXp(won);
  const counters = { total_games: 1 };
  if (won) counters.bunker_wins = 1;
  return grantXpAndAchievements(xp, counters, true);
}

function renderProfileStatsHtml(rawStats) {
  const st = normalizeStats(rawStats);
  const mafiaMeta = [
    ["mafia", "🔫", tr("Мафия", "Mafia")],
    ["commissar", "🕵️", tr("Комиссар", "Detective")],
    ["doctor", "🩺", tr("Доктор", "Doctor")],
    ["butterfly", "🦋", tr("Ночная бабочка", "Escort")],
    ["maniac", "🔪", tr("Маньяк", "Serial Killer")],
    ["civilian", "🧑", tr("Мирный", "Civilian")],
    ["host_mod", "🎩", tr("Ведущий", "Moderator")],
  ];
  const builds = st.bunker.winBuilds || [];
  return `
    <div class="glass-card" style="text-align:left;display:flex;flex-direction:column;gap:12px;">
      <div style="font-size:15px;font-weight:900;color:var(--gold);letter-spacing:0.6px;">🏆 ${tr("СТАТИСТИКА ИГР", "GAME STATS")}</div>

      <div style="background:rgba(255,255,255,0.03);border:1px solid var(--subtle-border);border-radius:12px;padding:10px 12px;">
        <div style="font-weight:800;font-size:13.5px;margin-bottom:6px;">🕵️ ${tr("Шпион", "Spy")}</div>
        <div class="hs-meta-row"><span>${tr("За Шпиона", "As Spy")}</span><span><b style="color:#4ade80;">${st.spy.spyWins}В</b> / <b style="color:#ff8a80;">${st.spy.spyLosses}П</b></span></div>
        <div class="hs-meta-row"><span>${tr("За Участника", "As Civilian")}</span><span><b style="color:#4ade80;">${st.spy.civWins}В</b> / <b style="color:#ff8a80;">${st.spy.civLosses}П</b></span></div>
      </div>

      <div style="background:rgba(255,255,255,0.03);border:1px solid var(--subtle-border);border-radius:12px;padding:10px 12px;">
        <div style="font-weight:800;font-size:13.5px;margin-bottom:6px;">🎩 ${tr("Мафия (по ролям)", "Mafia (by role)")}</div>
        ${mafiaMeta
          .map(([k, em, label]) => {
            const r = st.mafia[k] || { wins: 0, losses: 0 };
            if (k === "host_mod") {
              const totalHosted = (r.wins || 0) + (r.losses || 0);
              return `<div class="hs-meta-row"><span>${em} ${esc(label)}</span><span><b style="color:var(--gold);">${tr("Проведено игр", "Hosted")}: ${totalHosted}</b></span></div>`;
            }
            return `<div class="hs-meta-row"><span>${em} ${esc(label)}</span><span><b style="color:#4ade80;">${r.wins}В</b> / <b style="color:#ff8a80;">${r.losses}П</b></span></div>`;
          })
          .join("")}
        ${
          (st.mafiaHistory || []).length > 0
            ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--subtle-border);display:flex;flex-direction:column;gap:6px;">
                <div style="font-size:11.5px;font-weight:800;color:var(--gold);">📜 ${tr("История игр", "Match History")} (${st.mafiaHistory.length})</div>
                ${st.mafiaHistory
                  .slice(0, 6)
                  .map((m, idx) => {
                    const [em, rTitle] = MAFIA_ROLE_LABELS[m.myRole] || MAFIA_ROLE_LABELS.civilian;
                    const badgeIcon = m.myRole === "host_mod" ? "🎩" : m.won ? "✅" : "❌";
                    return `
                      <button class="row-between" data-mafia-hist-idx="${idx}" style="width:100%;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:var(--text);cursor:pointer;text-align:left;">
                        <span style="font-size:12px;font-weight:700;">${badgeIcon} ${m.myRole === "host_mod" ? "" : em + " "}${esc(rTitle)} • ${(m.players || []).length} игр.</span>
                        <span style="font-size:11px;color:var(--gold);font-weight:800;">${esc(m.date || "")} ›</span>
                      </button>
                    `;
                  })
                  .join("")}
              </div>`
            : ""
        }
      </div>

      <div style="background:rgba(255,255,255,0.03);border:1px solid var(--subtle-border);border-radius:12px;padding:10px 12px;">
        <div class="row-between" style="margin-bottom:6px;">
          <div style="font-weight:800;font-size:13.5px;">☢️ ${tr("Бункер", "Bunker")}</div>
          <div><b style="color:#4ade80;">${st.bunker.wins}В</b> / <b style="color:#ff8a80;">${st.bunker.losses}П</b></div>
        </div>
        ${
          (st.bunker.history || []).length > 0
            ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--subtle-border);display:flex;flex-direction:column;gap:6px;">
                <div style="font-size:11.5px;font-weight:800;color:var(--gold);">📜 ${tr("История игр Бункера", "Bunker Match History")} (${st.bunker.history.length})</div>
                ${st.bunker.history
                  .slice(0, 6)
                  .map(
                    (bm, idx) => `
                  <button class="row-between" data-bunker-hist-idx="${idx}" style="width:100%;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:var(--text);cursor:pointer;text-align:left;gap:8px;">
                    <span style="font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${bm.mySurvived ? "✅" : "❌"} ☄️ ${esc(bm.catastrophe || "Бункер")} • ${(bm.players || []).length} игр.</span>
                    <span style="font-size:11px;color:var(--gold);font-weight:800;flex-shrink:0;">${esc(bm.date || "")} ›</span>
                  </button>
                `
                  )
                  .join("")}
              </div>`
            : ""
        }
        ${
          builds.length === 0
            ? `<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${tr("Победных наборов пока нет", "No winning builds yet")}</div>`
            : `<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;">
                ${builds
                  .slice(0, 5)
                  .map(
                    (b) => `
                  <div style="background:rgba(212,175,55,0.07);border:1px solid rgba(212,175,55,0.28);border-radius:10px;padding:8px 10px;">
                    <div style="font-size:12px;font-weight:800;color:var(--gold);">👑 ${esc(b.catastrophe || tr("Бункер", "Bunker"))} ${b.date ? `<span style="color:var(--text-muted);font-weight:600;">(${esc(b.date)})</span>` : ""}</div>
                    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">
                      ${(b.traits || []).map((t) => `<span style="font-size:11px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:var(--text);">${esc(t)}</span>`).join("")}
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </div>
    </div>
  `;
}

// ===== Public Profile Modal (for viewing other players) =====
export function openFullscreenAvatarLightbox(src, title = "") {
  const overlayRoot = document.getElementById("overlay-root") || document.body;
  const ov = document.createElement("div");
  ov.className = "modal-backdrop";
  ov.style.zIndex = "9900";
  ov.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;gap:14px;max-width:94vw;animation:crocCirclePopIn 0.2s ease;">
      ${title ? `<div style="font-size:17px;font-weight:900;color:var(--gold);text-shadow:0 2px 10px rgba(0,0,0,0.7);">${esc(title)}</div>` : ""}
      <img src="${src}" alt="${esc(title)}" style="width:min(88vw,420px);height:min(88vw,420px);object-fit:cover;border-radius:24px;border:3px solid var(--gold);box-shadow:0 20px 60px rgba(0,0,0,0.85);" />
      <button class="btn-outline" id="av-lb-close" style="width:auto;padding:0 24px;height:40px;">✕ ${tr("Закрыть", "Close")}</button>
    </div>
  `;
  ov.onclick = (e) => { if (e.target === ov || e.target.id === "av-lb-close") ov.remove(); };
  overlayRoot.appendChild(ov);
}

export async function openPublicProfileModal(userId, fallbackName = "") {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `<div class="modal-card" style="text-align:center;"><div style="color:var(--text-sec);">${tr("Загрузка профиля...", "Loading profile...")}</div></div>`;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);

  const prof = await fetchPublicProfile(userId);
  if (!prof) {
    modal.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div style="font-size:18px;font-weight:800;margin-bottom:8px;">${esc(fallbackName || tr("Игрок", "Player"))}</div>
        <div style="color:var(--text-sec);font-size:13px;margin-bottom:14px;">${tr("Профиль недоступен", "Profile unavailable")}</div>
        <button class="btn-outline" id="pub-prof-close">${tr("Закрыть", "Close")}</button>
      </div>
    `;
    modal.querySelector("#pub-prof-close").onclick = () => modal.remove();
  const togStats = modal.querySelector("#pub-toggle-stats");
  const statsBox = modal.querySelector("#pub-stats-box");
  if (togStats && statsBox) {
    togStats.onclick = () => {
      const open = statsBox.style.display !== "none";
      statsBox.style.display = open ? "none" : "block";
      togStats.textContent = open
        ? `📊 ${tr("Показать статистику", "Show Stats")} ▼`
        : `📊 ${tr("Скрыть статистику", "Hide Stats")} ▲`;
    };
  }
    return;
  }

  const genderText = prof.gender === "male" ? `♂ ${tr("Мужской", "Male")}` : prof.gender === "female" ? `♀ ${tr("Женский", "Female")}` : tr("Не указан", "Not set");
  const isMe = state.user && String(state.user.id) === String(prof.id);
  const alreadyFriend = isFriend(prof.id);
  const lvl = levelInfoFromXp(prof.xp || 0);
  const pTitle = titleTextFor(prof);

  modal.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <div class="level-bar-card" style="margin-bottom:10px;">
        <div class="row-between" style="font-size:11.5px;font-weight:900;">
          <span style="color:var(--gold);">⭐ Уровень ${lvl.level}</span>
          <span style="color:var(--text-sec);">${lvl.currentXp}/${lvl.nextXp} XP</span>
        </div>
        <div class="level-bar-track"><div class="level-bar-fill" style="width:${lvl.pct}%;"></div></div>
      </div>
      ${renderFramedAvatarHtml(avatarImgSrc(prof), prof.selectedFrame, { sizeClass: "profile-avatar-lg", imgId: "pub-prof-avatar-zoom", style: "cursor:zoom-in;", alt: prof.nick })}
      <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">🔍 Нажмите на фото, чтобы увеличить</div>
      <div style="font-size:22px;font-weight:900;color:var(--gold);margin-top:10px;">${esc(prof.nick)}</div>
      ${pTitle ? `<div class="player-title-pill" style="margin-top:4px;">«${esc(pTitle)}»</div>` : ""}
      <div style="font-size:12.5px;color:var(--text-sec);margin-top:4px;">ID: ${esc(prof.id)}</div>
      <div style="display:flex;flex-direction:column;gap:7px;margin-top:14px;text-align:left;">
        <div class="hs-meta-row"><span>${tr("Пол", "Gender")}</span><span style="color:var(--text);font-weight:700;">${genderText}</span></div>
        ${prof.birthday ? `<div class="hs-meta-row"><span>${tr("День рождения", "Birthday")}</span><span style="color:var(--text);font-weight:700;">🎂 ${esc(prof.birthday)}</span></div>` : ""}
      </div>
      <button class="btn-outline" id="pub-toggle-stats" style="margin-top:12px;height:40px;font-size:13px;">📊 ${tr("Показать статистику", "Show Stats")} ▼</button>
      <div id="pub-stats-box" style="display:none;margin-top:10px;max-height:240px;overflow-y:auto;">${renderProfileStatsHtml(prof.stats)}</div>
      ${
        !isMe && isLoggedIn()
          ? alreadyFriend
            ? `<button class="btn-friend-gray" style="margin-top:14px;width:100%;" disabled>✓ ${tr("В друзьях", "Friends")}</button>`
            : `<button class="btn-friend-green" id="pub-add-friend" style="margin-top:14px;width:100%;">➕ ${tr("Добавить в друзья", "Add Friend")}</button>`
          : ""
      }
      <button class="btn-outline" id="pub-prof-close" style="margin-top:10px;">${tr("Закрыть", "Close")}</button>
    </div>
  `;
  modal.querySelector("#pub-prof-close").onclick = () => modal.remove();
  const togStats = modal.querySelector("#pub-toggle-stats");
  const statsBox = modal.querySelector("#pub-stats-box");
  if (togStats && statsBox) {
    togStats.onclick = () => {
      const open = statsBox.style.display !== "none";
      statsBox.style.display = open ? "none" : "block";
      togStats.textContent = open
        ? `📊 ${tr("Показать статистику", "Show Stats")} ▼`
        : `📊 ${tr("Скрыть статистику", "Hide Stats")} ▲`;
    };
  }
  const zoomAv = modal.querySelector("#pub-prof-avatar-zoom");
  if (zoomAv) zoomAv.onclick = () => openFullscreenAvatarLightbox(avatarImgSrc(prof), prof.nick);
  bindMafiaHistoryClicks(modal, prof.stats);
  const addBtn = modal.querySelector("#pub-add-friend");
  if (addBtn) {
    addBtn.onclick = async () => {
      addBtn.disabled = true;
      try {
        await sendFriendRequestById(prof.id);
        addBtn.textContent = `✓ ${tr("Запрос отправлен", "Request Sent")}`;
        addBtn.className = "btn-friend-gray";
        showTopToast(`${tr("Запрос отправлен игроку", "Friend request sent to")} ${prof.nick}`);
      } catch (e) {
        addBtn.disabled = false;
        showTopToast(e.message, "crimson");
      }
    };
  }
}

// ===== Lobby Player Actions Modal (Profile + Add Friend / In Friends) =====
export function openLobbyPlayerActionsModal(player) {
  if (!player) return;
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  const uid = player.userId || "";
  const isMe = state.user && uid && String(state.user.id) === String(uid);
  const alreadyFriend = uid && isFriend(uid);

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card" style="text-align:center;">
      <img src="${avatarImgSrc(player)}" class="profile-avatar-md" alt="${esc(player.name)}" />
      <div style="font-size:20px;font-weight:800;color:var(--gold);margin-top:8px;">${esc(player.name)}</div>
      ${uid ? `<div style="font-size:12px;color:var(--text-sec);margin-top:2px;">ID: ${esc(uid)}</div>` : ""}
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px;">
        ${uid ? `<button class="btn-outline" id="lpa-profile">👤 ${tr("Профиль", "Profile")}</button>` : ""}
        ${
          uid && !isMe && isLoggedIn()
            ? alreadyFriend
              ? `<button class="btn-friend-gray" disabled>✓ ${tr("В друзьях", "Friends")}</button>`
              : `<button class="btn-friend-green" id="lpa-add-friend">➕ ${tr("Добавить в друзья", "Add Friend")}</button>`
            : ""
        }
        <button class="btn-outline" id="lpa-close" style="border-color:var(--subtle-border);color:var(--text-sec);">${tr("Закрыть", "Close")}</button>
      </div>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#lpa-close").onclick = () => modal.remove();
  const profBtn = modal.querySelector("#lpa-profile");
  if (profBtn) {
    profBtn.onclick = () => {
      modal.remove();
      openPublicProfileModal(uid, player.name);
    };
  }
  const addBtn = modal.querySelector("#lpa-add-friend");
  if (addBtn) {
    addBtn.onclick = async () => {
      addBtn.disabled = true;
      try {
        await sendFriendRequestById(uid);
        addBtn.textContent = `✓ ${tr("Запрос отправлен", "Request Sent")}`;
        addBtn.className = "btn-friend-gray";
        showTopToast(`${tr("Запрос отправлен игроку", "Request sent to")} ${player.name}`);
      } catch (e) {
        addBtn.disabled = false;
        showTopToast(e.message, "crimson");
      }
    };
  }
  overlayRoot.appendChild(modal);
}

// ===== Lobby Friends Invite Section =====
export function isFriendUserId(userId) {
  if (!userId || !isLoggedIn()) return false;
  return getFriendIds().includes(String(userId));
}

export function renderLobbyFriendsInviteHtml(opts = {}) {
  if (!isLoggedIn()) return "";
  const fids = getFriendIds();
  if (!fids.length) return "";
  const inLobbySet = new Set(
    (Array.isArray(opts?.lobbyUserIds) ? opts.lobbyUserIds : [])
      .map((id) => String(id || ""))
      .filter(Boolean)
  );
  return `
    <div class="glass-card" style="margin-top:10px;">
      <div style="font-weight:700;margin-bottom:8px;">👥 ${tr("Пригласить друзей", "Invite Friends")} (${fids.length})</div>
      <div style="display:flex;flex-direction:column;gap:8px;max-height:190px;overflow-y:auto;">
        ${fids
          .map((fid) => {
            const f = state.friendsData[fid] || { id: fid, nick: `ID ${fid}`, avatarType: "default", avatarValue: MALE_AVATARS[0] };
            const alreadyInLobby = inLobbySet.has(String(fid));
            return `
              <div class="row-between" style="padding:4px 0;">
                <div class="clickable" data-lobby-friend-prof="${esc(f.id)}" data-lobby-friend-nick="${esc(f.nick)}" style="display:flex;align-items:center;gap:10px;min-width:0;cursor:pointer;">
                  <img src="${avatarImgSrc(f)}" class="profile-avatar-xs" alt="" />
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.nick)}</div>
                    <div style="font-size:11px;color:var(--text-muted);">ID: ${esc(f.id)}</div>
                  </div>
                </div>
                ${
                  alreadyInLobby
                    ? `<span class="pill emerald" style="font-size:11px;padding:4px 10px;white-space:nowrap;">✓ ${tr("В лобби", "In lobby")}</span>`
                    : `<button class="friend-invite-plus" data-invite-fid="${esc(f.id)}" data-invite-nick="${esc(f.nick)}" aria-label="${tr("Пригласить", "Invite")}">+</button>`
                }
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

export function bindLobbyFriendsInvite(container, { code, mode, category = "" }) {
  if (!container) return;
  container.querySelectorAll("[data-lobby-friend-prof]").forEach((el) => {
    el.onclick = () => openPublicProfileModal(el.dataset.lobbyFriendProf, el.dataset.lobbyFriendNick || "");
  });
  container.querySelectorAll("[data-invite-fid]").forEach((btn) => {
    btn.onclick = async () => {
      const fid = btn.dataset.inviteFid;
      const fnick = btn.dataset.inviteNick || `ID ${fid}`;
      btn.disabled = true;
      btn.textContent = "✓";
      try {
        await sendLobbyInvite(fid, { code, mode, category });
        showTopToast(`${tr("Игрок", "Player")} ${fnick} ${tr("приглашён!", "invited!")}`);
      } catch (e) {
        btn.disabled = false;
        btn.textContent = "+";
        showTopToast(e.message, "crimson");
      }
    };
  });
}

function renderFramedAvatarHtml(src, frameId, { sizeClass = "profile-avatar-lg", mini = false, imgId = "", style = "", alt = "" } = {}) {
  const fr = getFrameById(frameId || "default");
  const fid = fr.id || "default";
  let backDecor = "";
  let decor = "";
  if (fid === "turquoise_crystals") {
    // Gear 5 Hagoromo cloud passing BEHIND avatar (anime-outlined white cloud with white <-> turquoise shimmer)
    // + White Luffy straw hat with turquoise ribbon tilted slightly to the right & levitating
    const uid = Math.random().toString(36).slice(2, 7);
    backDecor = `
      <svg class="av-g5-cloud-back" viewBox="0 0 220 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g5w_${uid}" x1="20" y1="30" x2="200" y2="155" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="72%" stop-color="#f8fafc"/>
            <stop offset="100%" stop-color="#e2e8f0"/>
          </linearGradient>
          <linearGradient id="g5sh_${uid}" x1="0" y1="40" x2="220" y2="140" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="30%" stop-color="#5eead4" stop-opacity="0.72"/>
            <stop offset="50%" stop-color="#00f5d4" stop-opacity="0.88"/>
            <stop offset="70%" stop-color="#2dd4bf" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </linearGradient>
          <clipPath id="g5clip_${uid}">
            <path d="M56 62 C38 56, 18 66, 14 84 C10 100, 22 114, 34 120 C24 134, 24 150, 38 164 C44 170, 52 172, 56 168 C47 161, 47 150, 54 140 C60 132, 64 124, 58 114 C46 111, 36 104, 38 92 C40 81, 50 77, 64 80 L156 80 C170 77, 180 81, 182 92 C184 104, 174 111, 162 114 C156 124, 160 132, 166 140 C173 150, 173 161, 164 168 C168 172, 176 170, 182 164 C196 150, 196 134, 186 120 C198 114, 210 100, 206 84 C202 66, 182 56, 164 62 C152 54, 136 55, 110 56 C84 55, 68 54, 56 62 Z"/>
          </clipPath>
        </defs>
        <!-- Crisp white anime hagoromo scarf passing behind the avatar head -->
        <path d="M56 62 C38 56, 18 66, 14 84 C10 100, 22 114, 34 120 C24 134, 24 150, 38 164 C44 170, 52 172, 56 168 C47 161, 47 150, 54 140 C60 132, 64 124, 58 114 C46 111, 36 104, 38 92 C40 81, 50 77, 64 80 L156 80 C170 77, 180 81, 182 92 C184 104, 174 111, 162 114 C156 124, 160 132, 166 140 C173 150, 173 161, 164 168 C168 172, 176 170, 182 164 C196 150, 196 134, 186 120 C198 114, 210 100, 206 84 C202 66, 182 56, 164 62 C152 54, 136 55, 110 56 C84 55, 68 54, 56 62 Z" fill="url(#g5w_${uid})"/>
        <!-- Animated turquoise shimmer moments flowing across the white cloud -->
        <g clip-path="url(#g5clip_${uid})">
          <rect class="av-g5-shimmer-band" x="-110" y="36" width="220" height="145" fill="url(#g5sh_${uid})"/>
        </g>
        <!-- Crisp anime outer contour -->
        <path d="M56 62 C38 56, 18 66, 14 84 C10 100, 22 114, 34 120 C24 134, 24 150, 38 164 C44 170, 52 172, 56 168 C47 161, 47 150, 54 140 C60 132, 64 124, 58 114 C46 111, 36 104, 38 92 C40 81, 50 77, 64 80 L156 80 C170 77, 180 81, 182 92 C184 104, 174 111, 162 114 C156 124, 160 132, 166 140 C173 150, 173 161, 164 168 C168 172, 176 170, 182 164 C196 150, 196 134, 186 120 C198 114, 210 100, 206 84 C202 66, 182 56, 164 62 C152 54, 136 55, 110 56 C84 55, 68 54, 56 62 Z" fill="none" stroke="#242b42" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Anime inner cloud curl lines (left & right loops) -->
        <path d="M36 74 C26 76, 22 86, 28 94 C33 100, 41 97, 40 91" stroke="#242b42" stroke-width="1.7" stroke-linecap="round" fill="none"/>
        <path d="M40 124 C32 132, 34 144, 44 148" stroke="#242b42" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.8"/>
        <path d="M184 74 C194 76, 198 86, 192 94 C187 100, 179 97, 180 91" stroke="#242b42" stroke-width="1.7" stroke-linecap="round" fill="none"/>
        <path d="M180 124 C188 132, 186 144, 176 148" stroke="#242b42" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.8"/>
      </svg>
    `;
    decor = `
      <svg class="av-g5-hat" viewBox="0 0 140 72" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g5hatBody_${uid}" x1="20" y1="8" x2="115" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="68%" stop-color="#f1f5f9"/>
            <stop offset="100%" stop-color="#cbd5e1"/>
          </linearGradient>
          <linearGradient id="g5hatBand_${uid}" x1="36" y1="36" x2="104" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#5eead4"/>
            <stop offset="50%" stop-color="#00f5d4"/>
            <stop offset="100%" stop-color="#0d9488"/>
          </linearGradient>
        </defs>
        <!-- Wide straw hat brim -->
        <path d="M8 48 C18 39, 44 37, 70 37 C96 37, 122 39, 132 48 C136 53, 126 60, 104 63 C82 66, 54 66, 32 62 C14 59, 4 53, 8 48 Z" fill="url(#g5hatBody_${uid})" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Brim shadow underside -->
        <path d="M98 44 C118 45, 130 49, 126 54 C118 60, 96 63, 74 63 C92 59, 104 52, 98 44 Z" fill="#94a3b8" opacity="0.38"/>
        <!-- Crown dome -->
        <path d="M38 43 C39 20, 52 9, 70 9 C88 9, 101 20, 102 43 C90 48, 50 48, 38 43 Z" fill="url(#g5hatBody_${uid})" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- Crown right shading -->
        <path d="M84 13 C95 19, 100 30, 101 42 C96 44, 92 45, 88 45 C92 33, 91 21, 84 13 Z" fill="#94a3b8" opacity="0.34"/>
        <!-- Subtle straw stitch lines -->
        <path d="M48 30 L49 38 M54 27 L55 37 M86 27 L85 37 M92 31 L91 38 M26 51 L34 52 M106 52 L114 51" stroke="#64748b" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
        <!-- Turquoise ribbon band -->
        <path d="M37 37 C54 43, 86 43, 103 37 L104 45 C86 51, 54 51, 36 45 Z" fill="url(#g5hatBand_${uid})" stroke="#0f766e" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M42 40 C58 44, 82 44, 98 40" stroke="#ccfbf1" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
      </svg>
    `;
  } else if (fid === "tape") {
    decor = `<span class="av-tape-strip s1"></span><span class="av-tape-strip s2"></span>`;
  } else if (fid === "poop") {
    decor = `<span class="av-top-emblem bob">💩</span><span class="av-poop-steam st1">~</span><span class="av-poop-steam st2">~</span><span class="av-poop-fly f1">🪰</span><span class="av-poop-fly f2">🪰</span>`;
  } else if (fid === "fire") {
    decor = `<span class="av-top-emblem bob">🔥</span><span class="av-corner-spark tl">🔥</span><span class="av-corner-spark br">🔥</span>`;
  } else if (fid === "rad") {
    decor = `<span class="av-top-emblem">☢️</span>`;
  } else if (fid === "neon") {
    decor = `<span class="av-top-emblem">🕵️</span><span class="av-corner-spark br">⚡</span>`;
  } else if (fid === "velvet") {
    decor = `<span class="av-top-emblem bob">🎩</span>`;
  } else if (fid === "ice") {
    decor = `<span class="av-top-emblem">❄️</span><span class="av-corner-spark tl">❄️</span><span class="av-corner-spark br">💎</span>`;
  } else if (fid === "crown") {
    decor = `<span class="av-top-emblem bob">👑</span><span class="av-corner-spark tl">✨</span><span class="av-corner-spark br">✨</span>`;
  } else if (fid === "rainbow") {
    decor = `<span class="av-top-emblem bob">🌈</span><span class="av-corner-spark tl">✨</span><span class="av-corner-spark br">⭐</span>`;
  }
  const idAttr = imgId ? `id="${imgId}"` : "";
  const styleAttr = style ? `style="${style}"` : "";
  return `
    <div class="av-frame-wrap ${fr.cssClass} ${mini ? "av-mini" : ""}">
      ${backDecor ? `<span class="av-fx-back">${backDecor}</span>` : ""}
      <span class="av-fx-ring"></span>
      <img src="${src}" class="${sizeClass} ${fr.cssClass}" ${idAttr} ${styleAttr} alt="${esc(alt)}" />
      ${decor ? `<span class="av-fx-decor">${decor}</span>` : ""}
    </div>
  `;
}

function openFramePickerModal(userObj, lvlInfo, initialFrame, onSave) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  let picked = initialFrame || "default";
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";

  const FRAME_HINTS = {
    default: "Классический золотой контур",
    turquoise_crystals: "Бирюзовая рамка, белая шляпа с бирюзовой лентой и 3D-облачко",
    tape: "Приклеено полосками малярного скотча",
    poop: "Шоколадный люкс с мушками и ароматом",
    fire: "Пылающее вращающееся кольцо пламени",
    rad: "Ядерная чёрно-кислотная штриховка",
    neon: "Кибер-радар с неоновым лучом",
    velvet: "Бордовый бархат и цилиндр мафиози",
    ice: "Морозный кристалл со снежинками",
    crown: "Двойное золото и королевская корона",
    rainbow: "360° радужная призма легенды",
  };

  const draw = () => {
    const frObj = getFrameById(picked);
    const avSrc = avatarImgSrc(userObj);
    modal.innerHTML = `
      <div class="modal-card pop-from-point" style="text-align:center;max-height:86vh;overflow-y:auto;">
        <div style="font-size:18px;font-weight:900;color:var(--gold);margin-bottom:10px;">🖼️ Выбор рамки аватара</div>
        <div style="margin:10px 0 8px;">
          ${renderFramedAvatarHtml(avSrc, picked, { sizeClass: "profile-avatar-lg" })}
        </div>
        <div style="font-size:14px;font-weight:900;color:var(--gold);">${frObj.emoji} ${esc(frObj.name)}</div>
        <div style="font-size:12px;color:var(--text-sec);margin:2px 0 12px;">${esc(FRAME_HINTS[frObj.id] || "")}</div>
        <div class="frame-picker-grid">
          ${(() => {
            const curUid = String(userObj?.id || state.user?.id || "");
            return AVATAR_FRAMES.filter((fr) => !fr.exclusiveUserId || curUid === String(fr.exclusiveUserId)).map((fr) => {
              const unlocked = fr.exclusiveUserId ? curUid === String(fr.exclusiveUserId) : lvlInfo.level >= fr.minLevel;
              const active = picked === fr.id;
              return `
                <button class="frame-picker-tile ${active ? "active" : ""}" data-fp-id="${fr.id}" ${unlocked ? "" : "disabled"}>
                  ${renderFramedAvatarHtml(avSrc, fr.id, { sizeClass: "profile-avatar-sm", mini: true })}
                  <div style="font-size:11.5px;font-weight:800;line-height:1.2;">${fr.emoji} ${esc(fr.name)}</div>
                  <div style="font-size:10px;color:${fr.exclusiveUserId ? "#2dd4bf" : "var(--text-muted)"};">${unlocked ? (active ? "Выбрано ✓" : fr.exclusiveUserId ? "Бесплатно • VIP" : "Доступно") : `🔒 Уровень ${fr.minLevel}`}</div>
                </button>
              `;
            }).join("");
          })()}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="btn-cancel-red" id="fp-cancel">✕ Отмена</button>
          <button class="btn-save-green" id="fp-save" style="height:44px;font-size:14px;">✓ Сохранить</button>
        </div>
      </div>
    `;
    modal.querySelector("#fp-cancel").onclick = () => modal.remove();
    modal.querySelector("#fp-save").onclick = async () => {
      modal.remove();
      await onSave(picked);
    };
    modal.querySelectorAll("[data-fp-id]").forEach((btn) => {
      btn.onclick = () => {
        if (btn.disabled) return;
        picked = btn.dataset.fpId;
        draw();
      };
    });
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

function openTitlePickerModal(lvlInfo, initialTitle, onSave) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  let picked = initialTitle || "";
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";

  const draw = () => {
    const tObj = getTitleById(picked);
    modal.innerHTML = `
      <div class="modal-card pop-from-point" style="text-align:center;max-height:84vh;overflow-y:auto;">
        <div style="font-size:18px;font-weight:900;color:var(--gold);margin-bottom:8px;">🏷️ Подпись профиля</div>
        <div style="margin:6px 0 12px;">
          ${
            tObj
              ? `<span class="player-title-pill" style="font-size:13px;padding:5px 14px;">«${esc(tObj.text)}»</span>`
              : `<span style="font-size:12.5px;color:var(--text-muted);font-style:italic;">Без подписи</span>`
          }
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:14px;">
          <button class="chip ${picked === "" ? "active" : ""}" data-tp-id="" style="font-size:12px;padding:6px 10px;">✕ Без подписи</button>
          ${PLAYER_TITLES.map((tl) => {
            const unlocked = lvlInfo.level >= tl.minLevel;
            const active = picked === tl.id;
            return `<button class="chip ${active ? "active" : ""}" data-tp-id="${tl.id}" ${unlocked ? "" : "disabled"} style="font-size:12px;padding:6px 10px;${unlocked ? "" : "opacity:0.4;"}">${unlocked ? "🏷️" : "🔒"} ${esc(tl.text)}${unlocked ? "" : ` (Ур.${tl.minLevel})`}</button>`;
          }).join("")}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="btn-cancel-red" id="tp-cancel">✕ Отмена</button>
          <button class="btn-save-green" id="tp-save" style="height:44px;font-size:14px;">✓ Сохранить</button>
        </div>
      </div>
    `;
    modal.querySelector("#tp-cancel").onclick = () => modal.remove();
    modal.querySelector("#tp-save").onclick = async () => {
      modal.remove();
      await onSave(picked);
    };
    modal.querySelectorAll("[data-tp-id]").forEach((btn) => {
      btn.onclick = () => {
        if (btn.disabled) return;
        picked = btn.dataset.tpId;
        draw();
      };
    });
  };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

// ===== Avatar Picker Modal (Gallery + 10M + 10F) =====
function openAvatarPickerModal(onPick) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  let genderTab = state.draft?.gender === "female" ? "female" : "male";

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";

  const draw = () => {
    const list = genderTab === "female" ? FEMALE_AVATARS : MALE_AVATARS;
    modal.innerHTML = `
      <div class="modal-card" style="max-height:85vh;overflow-y:auto;">
        <div style="font-size:19px;font-weight:800;color:var(--gold);margin-bottom:10px;text-align:center;">${tr("Выбор аватара", "Choose Avatar")}</div>
        <label class="btn-gold" style="margin-bottom:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
          📷 ${tr("Выбрать фото из галереи", "Choose from Gallery")}
          <input type="file" accept="image/*" id="av-gallery-input" style="display:none;" />
        </label>
        <div class="segmented" style="grid-template-columns:1fr 1fr;margin-bottom:12px;">
          <button class="seg-btn ${genderTab === "male" ? "active" : ""}" id="av-tab-m">♂ ${tr("Мужские (10)", "Male (10)")}</button>
          <button class="seg-btn ${genderTab === "female" ? "active" : ""}" id="av-tab-f">♀ ${tr("Женские (10)", "Female (10)")}</button>
        </div>
        <div class="avatar-picker-grid">
          ${list
            .map(
              (fn) => `
            <button class="avatar-pick-cell ${state.draft?.avatarType === "default" && state.draft?.avatarValue === fn ? "selected" : ""}" data-avfile="${fn}">
              <img src="assets/avatars/${fn}" alt="" />
            </button>
          `
            )
            .join("")}
        </div>
        <button class="btn-outline" id="av-close" style="margin-top:12px;">${tr("Отмена", "Cancel")}</button>
      </div>
    `;
    modal.querySelector("#av-tab-m").onclick = () => { genderTab = "male"; draw(); };
    modal.querySelector("#av-tab-f").onclick = () => { genderTab = "female"; draw(); };
    modal.querySelector("#av-close").onclick = () => modal.remove();
    modal.querySelector("#av-gallery-input").onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const dataUrl = await compressGalleryFile(file);
        onPick("custom", dataUrl);
        modal.remove();
      } catch {
        showTopToast(tr("Не удалось загрузить фото", "Failed to load image"), "crimson");
      }
    };
    modal.querySelectorAll("[data-avfile]").forEach((btn) => {
      btn.onclick = () => {
        onPick("default", btn.dataset.avfile);
        modal.remove();
      };
    });
  };

  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  draw();
}

// ===== Main Profile Screen Renderer =====
export function renderProfileScreen(appEl, onBack, onAuthDone = null) {
  if (!isLoggedIn()) {
    const tab = state.authTab;
    appEl.innerHTML = `
      <div class="screen">
        <div class="topbar">
          <button class="back-btn" id="prof-back">←</button>
          <div>
            <div class="topbar-sub">${tr("Аккаунт игрока", "Player Account")}</div>
            <div class="topbar-title">${tr("Профиль", "Profile")}</div>
          </div>
        </div>

        <div class="segmented" style="grid-template-columns:1fr 1fr;margin-bottom:14px;">
          <button class="seg-btn ${tab === "login" ? "active" : ""}" id="auth-tab-login">${tr("Войти в аккаунт", "Sign In")}</button>
          <button class="seg-btn ${tab === "register" ? "active" : ""}" id="auth-tab-reg">${tr("Создать аккаунт", "Create Account")}</button>
        </div>

        <div class="glass-card gold">
          <div style="font-size:18px;font-weight:800;margin-bottom:10px;">
            ${tab === "login" ? tr("Вход в аккаунт", "Sign In") : tab === "register" ? tr("Создание аккаунта", "Create Account") : tr("Восстановление пароля", "Recover Account")}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <input class="input" id="auth-nick" value="${esc(state.authNickDraft || "")}" placeholder="${tr("Никнейм", "Nickname")}" maxlength="20" autocomplete="username" />
            ${
              tab === "recover"
                ? `<input class="input" id="auth-code" value="${esc(state.authCodeDraft || "")}" placeholder="${tr("Код восстановления (RC-XXXX-XXXX)", "Recovery code (RC-XXXX-XXXX)")}" />
                   <input class="input" type="password" id="auth-pass" placeholder="${tr("Новый пароль (от 4 символов)", "New password (min 4 chars)")}" />`
                : `<input class="input" type="password" id="auth-pass" placeholder="${tr("Пароль (от 4 символов)", "Password (min 4 chars)")}" autocomplete="${tab === "login" ? "current-password" : "new-password"}" />`
            }
          </div>
          ${state.authError ? `<div class="pool-error-hint" style="margin-top:10px;">${esc(state.authError)}</div>` : ""}
          ${state.authSuccess ? `<div style="margin-top:10px;color:#4ade80;font-weight:700;font-size:13px;text-align:center;">${esc(state.authSuccess)}</div>` : ""}

          <button class="btn-gold" id="auth-submit" style="margin-top:14px;" ${state.authLoading ? "disabled" : ""}>
            ${state.authLoading ? tr("Подождите...", "Please wait...") : tab === "login" ? tr("Войти", "Sign In") : tab === "register" ? tr("Создать аккаунт", "Create Account") : tr("Сбросить пароль и войти", "Reset Password & Sign In")}
          </button>

          ${
            tab !== "recover"
              ? `<button class="btn-outline" id="auth-go-recover" style="margin-top:10px;font-size:13px;height:44px;">🔑 ${tr("Забыли пароль? Войти по коду восстановления", "Forgot password? Use recovery code")}</button>`
              : `<button class="btn-outline" id="auth-back-login" style="margin-top:10px;font-size:13px;height:44px;">← ${tr("Вернуться ко входу", "Back to Sign In")}</button>`
          }
        </div>
      </div>
    `;

    document.getElementById("prof-back").onclick = onBack;
    document.getElementById("auth-tab-login").onclick = () => { state.authTab = "login"; state.authError = ""; renderProfileScreen(appEl, onBack, onAuthDone); };
    document.getElementById("auth-tab-reg").onclick = () => { state.authTab = "register"; state.authError = ""; renderProfileScreen(appEl, onBack, onAuthDone); };
    const recBtn = document.getElementById("auth-go-recover");
    if (recBtn) recBtn.onclick = () => { state.authTab = "recover"; state.authError = ""; renderProfileScreen(appEl, onBack, onAuthDone); };
    const blBtn = document.getElementById("auth-back-login");
    if (blBtn) blBtn.onclick = () => { state.authTab = "login"; state.authError = ""; renderProfileScreen(appEl, onBack, onAuthDone); };

    document.getElementById("auth-submit").onclick = async () => {
      const nick = document.getElementById("auth-nick").value;
      const pass = document.getElementById("auth-pass").value;
      const codeEl = document.getElementById("auth-code");
      state.authNickDraft = nick;
      if (codeEl) state.authCodeDraft = codeEl.value;
      state.authError = "";
      state.authSuccess = "";
      state.authLoading = true;
      renderProfileScreen(appEl, onBack, onAuthDone);
      try {
        if (tab === "login") await loginAccount(nick, pass);
        else if (tab === "register") await registerAccount(nick, pass);
        else await recoverAccount(nick, state.authCodeDraft || "", pass);
        state.authNickDraft = "";
        state.authCodeDraft = "";
        state.authLoading = false;
        if (onAuthDone) onAuthDone();
        else renderProfileScreen(appEl, onBack, onAuthDone);
      } catch (e) {
        state.authLoading = false;
        state.authError = e.message || "Error";
        renderProfileScreen(appEl, onBack, onAuthDone);
      }
    };
    return;
  }

  // Logged-in Profile!
  if (!state.draft) syncDraftFromUser();
  const u = state.user;
  const d = state.draft;
  const fids = getFriendIds();
  const reqs = state.incomingRequests;
  const sub = state.profileSubView;

  let bodyHtml = "";
  if (sub === "friends") {
    bodyHtml = `
      <div class="glass-card gold">
        <div style="font-size:18px;font-weight:800;margin-bottom:10px;">👥 ${tr("Список друзей", "Friends List")} (${fids.length})</div>
        ${
          fids.length === 0
            ? `<div style="color:var(--text-sec);text-align:center;padding:18px 0;">${tr("Пока нет друзей. Добавьте по ID!", "No friends yet. Add one by ID!")}</div>`
            : `<div style="display:flex;flex-direction:column;gap:10px;">
                ${fids
                  .map((fid) => {
                    const f = state.friendsData[fid] || { id: fid, nick: `ID ${fid}`, avatarType: "default", avatarValue: MALE_AVATARS[0] };
                    return `
                      <div class="row-between" style="padding:6px 0;border-bottom:1px solid var(--subtle-border);">
                        <div style="display:flex;align-items:center;gap:10px;cursor:pointer;" data-view-prof="${esc(f.id)}" data-view-nick="${esc(f.nick)}">
                          <img src="${avatarImgSrc(f)}" class="profile-avatar-sm" alt="" />
                          <div>
                            <div style="font-weight:800;font-size:15px;">${esc(f.nick)}</div>
                            <div style="font-size:11.5px;color:var(--text-muted);">ID: ${esc(f.id)}</div>
                          </div>
                        </div>
                        <button class="chip" style="color:var(--crimson);border-color:rgba(229,57,53,0.45);" data-rm-friend="${esc(f.id)}">✕</button>
                      </div>
                    `;
                  })
                  .join("")}
              </div>`
        }
      </div>
    `;
  } else if (sub === "add_friend") {
    bodyHtml = `
      <div class="glass-card gold">
        <div style="font-size:18px;font-weight:800;margin-bottom:10px;">➕ ${tr("Добавить друга по ID", "Add Friend by ID")}</div>
        <div style="font-size:13px;color:var(--text-sec);margin-bottom:10px;">
          ${tr("Ваш личный ID:", "Your Personal ID:")} <b style="color:var(--gold);">${esc(u.id)}</b>
        </div>
        <input class="input" id="add-friend-id-input" inputmode="numeric" placeholder="${tr("Введите ID игрока (например 482915)", "Enter player ID (e.g. 482915)")}" />
        <div id="add-friend-status" style="margin-top:8px;font-size:13px;font-weight:700;"></div>
        <button class="btn-friend-green" id="btn-send-friend-req" style="margin-top:12px;width:100%;">➕ ${tr("Отправить запрос в друзья", "Send Friend Request")}</button>
      </div>
    `;
  } else if (sub === "requests") {
    bodyHtml = `
      <div class="glass-card gold">
        <div style="font-size:18px;font-weight:800;margin-bottom:10px;">🔔 ${tr("Запросы в друзья", "Friend Requests")} (${reqs.length})</div>
        ${
          reqs.length === 0
            ? `<div style="color:var(--text-sec);text-align:center;padding:18px 0;">${tr("Входящих запросов пока нет", "No incoming friend requests")}</div>`
            : `<div style="display:flex;flex-direction:column;gap:10px;">
                ${reqs
                  .map(
                    (r) => `
                  <div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--subtle-border);">
                    <div>
                      <div style="font-weight:800;font-size:15px;">${esc(r.fromNick)}</div>
                      <div style="font-size:11.5px;color:var(--text-muted);">ID: ${esc(r.fromId)}</div>
                    </div>
                    <div style="display:flex;gap:8px;">
                      <button class="req-action-accept" data-acc-req="${esc(r.fromId)}" aria-label="${tr("Принять", "Accept")}">✓</button>
                      <button class="req-action-decline" data-dec-req="${esc(r.fromId)}" aria-label="${tr("Отклонить", "Decline")}">✕</button>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </div>
    `;
  } else if (sub === "achievements") {
    const achCounts = u.achievements || {};
    const totalUnlocked = ACHIEVEMENTS.reduce((acc, a) => acc + getAchievementTier(a, achCounts[a.id] || 0), 0);
    bodyHtml = `
      <div class="glass-card gold">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-size:18px;font-weight:900;color:var(--gold);">🏅 ${tr("Достижения", "Achievements")}</div>
          <span class="pill" style="color:var(--gold);border-color:var(--gold);">${totalUnlocked}/${ACHIEVEMENTS.length * 3}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${ACHIEVEMENTS.map((a) => {
            const cnt = Number(achCounts[a.id] || 0);
            const tier = getAchievementTier(a, cnt);
            const nextGoal = tier >= 3 ? a.tiers[2] : a.tiers[tier];
            const pct = Math.min(100, Math.round((cnt / Math.max(1, nextGoal)) * 100));
            const tierBadges = TIER_META.map((tm, i) => {
              const done = tier >= tm.tier;
              return `<span class="ach-tier-chip ${done ? "done" : ""}" style="${done ? `border-color:${tm.color};color:${tm.color};` : ""}">${tm.icon} ${a.tiers[i]}</span>`;
            }).join("");
            return `
              <div style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.03);border:1px solid ${tier > 0 ? TIER_META[tier - 1].color + "88" : "var(--subtle-border)"};">
                <div class="row-between" style="gap:8px;">
                  <div style="font-weight:900;font-size:14.5px;color:var(--text);">${a.emoji} ${esc(a.title)}</div>
                  <span style="font-size:12px;font-weight:800;color:${tier > 0 ? TIER_META[tier - 1].color : "var(--text-muted)"};">${tier > 0 ? TIER_META[tier - 1].icon + " " + TIER_META[tier - 1].label : "Не получено"}</span>
                </div>
                <div style="font-size:12px;color:var(--text-sec);margin-top:3px;">${esc(a.desc)} (${cnt}/${nextGoal})</div>
                <div class="level-bar-track" style="margin-top:6px;"><div class="level-bar-fill" style="width:${pct}%;background:${tier > 0 ? TIER_META[tier - 1].color : "var(--gold)"};"></div></div>
                <div style="display:flex;gap:6px;margin-top:7px;">${tierBadges}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  } else if (sub === "stats") {
    bodyHtml = renderProfileStatsHtml(u.stats);
  } else {
    const lvlInfo = levelInfoFromXp(u.xp || 0);
    const curTitleObj = getTitleById(d.selectedTitle);
    const achCounts = u.achievements || {};
    const totalUnlocked = ACHIEVEMENTS.reduce((acc, a) => acc + getAchievementTier(a, achCounts[a.id] || 0), 0);
    bodyHtml = `
      <div class="glass-card gold" style="text-align:center;">
        <div class="level-bar-card" style="margin-bottom:12px;">
          <div class="row-between" style="font-size:12.5px;font-weight:900;">
            <span style="color:var(--gold);">⭐ Уровень ${lvlInfo.level}</span>
            <span style="color:var(--text-sec);">${lvlInfo.currentXp} / ${lvlInfo.nextXp} XP</span>
          </div>
          <div class="level-bar-track"><div class="level-bar-fill" style="width:${lvlInfo.pct}%;"></div></div>
        </div>

        <div style="position:relative;display:inline-block;">
          ${renderFramedAvatarHtml(avatarImgSrc(d), d.selectedFrame, { sizeClass: "profile-avatar-lg", imgId: "prof-avatar-trigger", style: "cursor:pointer;", alt: d.nick })}
          <div class="profile-avatar-frame-pill" id="prof-frame-trigger" title="Выбрать рамку">🖼️</div>
          <div class="profile-avatar-edit-pill" id="prof-avatar-cam-trigger" style="cursor:pointer;" title="Сменить фото">📷</div>
        </div>

        <div style="margin-top:10px;">
          <button class="player-title-hint-btn ${curTitleObj ? "has-title" : ""}" id="prof-title-trigger">
            ${curTitleObj ? `«${esc(curTitleObj.text)}» ✏️` : `🏷️ + Выбрать подпись`}
          </button>
        </div>

        <div style="margin-top:8px;">
          <button class="chip" id="prof-copy-id">ID: ${esc(u.id)} 📋</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px;text-align:left;">
          <div>
            <div style="font-size:12px;color:var(--text-sec);margin-bottom:4px;font-weight:700;">${tr("Никнейм (используется во всех режимах)", "Nickname (used in all modes)")}</div>
            <input class="input" id="prof-nick-input" maxlength="20" value="${esc(d.nick)}" />
          </div>
          <div>
            <div style="font-size:12px;color:var(--text-sec);margin-bottom:4px;font-weight:700;">${tr("День рождения", "Birthday")}</div>
            <input class="input" type="date" id="prof-bday-input" value="${esc(d.birthday || "")}" />
          </div>
          <div>
            <div style="font-size:12px;color:var(--text-sec);margin-bottom:6px;font-weight:700;">${tr("Пол", "Gender")}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button class="gender-btn ${d.gender === "male" ? "active-male" : ""}" id="prof-gender-m">♂ ${tr("Мужской", "Male")}</button>
              <button class="gender-btn ${d.gender === "female" ? "active-female" : ""}" id="prof-gender-f">♀ ${tr("Женский", "Female")}</button>
            </div>
          </div>
        </div>

        ${state.saveMsg ? `<div style="margin-top:10px;color:#4ade80;font-weight:700;font-size:13px;">✓ ${esc(state.saveMsg)}</div>` : ""}
        <button class="btn-save-green" id="prof-save-btn" style="margin-top:14px;width:100%;${state.draftDirty ? "" : "opacity:0.55;"}">
          ✓ ${tr("Сохранить", "Save")}
        </button>
      </div>

      <div class="grid-2">
        <button class="btn-gold" id="prof-open-stats" style="font-size:14px;">📊 ${tr("Статистика", "Stats")}</button>
        <button class="btn-gold" id="prof-open-ach" style="font-size:14px;">🏅 ${tr("Достижения", "Achievements")} (${totalUnlocked}/${ACHIEVEMENTS.length * 3})</button>
      </div>

      <div class="glass-card" style="display:flex;flex-direction:column;gap:10px;">
        <button class="btn-outline" id="prof-open-friends">👥 ${tr("Список друзей", "Friends List")} (${fids.length})</button>
        <button class="btn-outline" id="prof-open-add">➕ ${tr("Добавить друга по ID", "Add Friend by ID")}</button>
        <button class="btn-outline" id="prof-open-reqs" style="position:relative;">
          🔔 ${tr("Запросы в друзья", "Friend Requests")} (${reqs.length})
          ${reqs.length > 0 ? `<span class="red-count-badge" style="margin-left:8px;">${reqs.length}</span>` : ""}
        </button>
      </div>

      ${isAdminUser(u) ? `
      <div class="glass-card gold" style="border:1.5px solid #fbbf24;background:linear-gradient(135deg,rgba(251,191,36,0.12),rgba(17,24,39,0.5));">
        <div class="row-between" style="gap:12px;">
          <div>
            <div style="font-weight:900;font-size:14.5px;color:#fbbf24;">👑 ${tr("Режим Админа (Тестирование)", "Admin Mode (Testing)")}</div>
            <div style="font-size:12px;color:var(--text-sec);margin-top:3px;">${tr("Клоны/боты в лобби, переключение управления на любого игрока, авто-ход ИИ и просмотр скрытых ролей.", "Bots/clones in lobby, player takeover, AI auto-play, and secret roles viewer.")}</div>
          </div>
          <label class="switch" style="flex-shrink:0;">
            <input type="checkbox" id="prof-admin-toggle" ${adminState.enabled ? "checked" : ""} />
            <span class="slider"></span>
          </label>
        </div>
      </div>
      ` : ""}

      <button class="btn-outline crimson" id="prof-logout" style="margin-top:4px;">${tr("Выйти из аккаунта", "Sign Out")}</button>
    `;
  }

  appEl.innerHTML = `
    <div class="screen">
      <div class="topbar">
        <button class="back-btn" id="prof-back">←</button>
        <div>
          <div class="topbar-sub">ID: ${esc(u.id)}</div>
          <div class="topbar-title">${tr("Профиль", "Profile")}</div>
        </div>
      </div>
      ${bodyHtml}
    </div>
  `;

  const goSubView = (nextSub) => {
    state.profileSubView = nextSub;
    renderProfileScreen(appEl, onBack, onAuthDone);
    window.scrollTo({ top: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  document.getElementById("prof-back").onclick = () => {
    if (state.profileSubView !== "main") {
      goSubView("main");
    } else {
      onBack();
    }
  };

  const subBack = document.getElementById("prof-sub-back");
  if (subBack) {
    subBack.onclick = () => goSubView("main");
  }

  if (sub === "stats") {
    bindMafiaHistoryClicks(appEl, u.stats);
  } else if (sub === "main") {
    const lvlInfo = levelInfoFromXp(u.xp || 0);
    const openAvPicker = () => {
      openAvatarPickerModal((type, val) => {
        state.draft.avatarType = type;
        state.draft.avatarValue = val;
        state.draftDirty = true;
        state.saveMsg = "";
        renderProfileScreen(appEl, onBack, onAuthDone);
      });
    };
    document.getElementById("prof-avatar-trigger").onclick = openAvPicker;
    const camBtn = document.getElementById("prof-avatar-cam-trigger");
    if (camBtn) camBtn.onclick = openAvPicker;
    const frameBtn = document.getElementById("prof-frame-trigger");
    if (frameBtn) {
      frameBtn.onclick = () => {
        openFramePickerModal(d, lvlInfo, d.selectedFrame, async (newFrame) => {
          state.draft.selectedFrame = newFrame;
          state.user.selectedFrame = newFrame;
          try {
            await fbReq("PATCH", `/users/${u.id}.json`, { selectedFrame: newFrame });
            showTopToast("Рамка сохранена!");
          } catch {}
          renderProfileScreen(appEl, onBack, onAuthDone);
        });
      };
    }
    const titleBtn = document.getElementById("prof-title-trigger");
    if (titleBtn) {
      titleBtn.onclick = () => {
        openTitlePickerModal(lvlInfo, d.selectedTitle, async (newTitle) => {
          state.draft.selectedTitle = newTitle;
          state.user.selectedTitle = newTitle;
          try {
            await fbReq("PATCH", `/users/${u.id}.json`, { selectedTitle: newTitle });
            showTopToast(newTitle ? "Подпись сохранена!" : "Подпись убрана!");
          } catch {}
          renderProfileScreen(appEl, onBack, onAuthDone);
        });
      };
    }
    const statsBtn = document.getElementById("prof-open-stats");
    if (statsBtn) statsBtn.onclick = () => goSubView("stats");
    const achBtn = document.getElementById("prof-open-ach");
    if (achBtn) achBtn.onclick = () => goSubView("achievements");
    document.getElementById("prof-copy-id").onclick = async () => {
      try { await navigator.clipboard.writeText(String(u.id)); } catch {}
      showTopToast(`ID ${u.id} ${tr("скопирован!", "copied!")}`);
    };
    document.getElementById("prof-nick-input").oninput = (e) => {
      state.draft.nick = e.target.value;
      state.draftDirty = true;
      state.saveMsg = "";
      const sb = document.getElementById("prof-save-btn");
      if (sb) sb.style.opacity = "1";
    };
    document.getElementById("prof-bday-input").onchange = (e) => {
      state.draft.birthday = e.target.value;
      state.draftDirty = true;
      state.saveMsg = "";
      const sb = document.getElementById("prof-save-btn");
      if (sb) sb.style.opacity = "1";
    };
    document.getElementById("prof-gender-m").onclick = () => {
      state.draft.gender = "male";
      state.draftDirty = true;
      state.saveMsg = "";
      renderProfileScreen(appEl, onBack, onAuthDone);
    };
    document.getElementById("prof-gender-f").onclick = () => {
      state.draft.gender = "female";
      state.draftDirty = true;
      state.saveMsg = "";
      renderProfileScreen(appEl, onBack, onAuthDone);
    };
    document.getElementById("prof-save-btn").onclick = async () => {
      try {
        await saveProfileDraft();
        renderProfileScreen(appEl, onBack, onAuthDone);
      } catch (e) {
        showTopToast(e.message, "crimson");
      }
    };
    document.getElementById("prof-open-friends").onclick = async () => {
      await refreshFriendsProfiles();
      goSubView("friends");
    };
    document.getElementById("prof-open-add").onclick = () => {
      goSubView("add_friend");
    };
    document.getElementById("prof-open-reqs").onclick = async () => {
      await pollUserSocial(false);
      goSubView("requests");
    };
    const adminToggle = document.getElementById("prof-admin-toggle");
    if (adminToggle) {
      adminToggle.onchange = (e) => {
        setAdminModeEnabled(Boolean(e.target.checked));
        showTopToast(adminState.enabled ? "👑 Режим Админа включён" : "Режим Админа выключен");
      };
    }
    document.getElementById("prof-logout").onclick = () => {
      const overlayRoot = document.getElementById("overlay-root") || document.body;
      const ov = document.createElement("div");
      ov.className = "modal-backdrop";
      ov.innerHTML = `
        <div class="modal-card" style="text-align:center;max-width:360px;">
          <div style="font-size:34px;">🚪</div>
          <div style="font-size:18px;font-weight:900;color:var(--gold);margin-top:6px;">${tr("Выйти из аккаунта?", "Sign out?")}</div>
          <div style="font-size:13px;color:var(--text-sec);margin-top:6px;line-height:1.45;">
            ${tr("Вы точно хотите выйти из текущего аккаунта?", "Are you sure you want to sign out of this account?")}
          </div>
          <div class="grid-2" style="margin-top:16px;gap:10px;">
            <button class="btn-outline" id="logout-cancel">${tr("Отмена", "Cancel")}</button>
            <button class="btn-outline crimson" id="logout-confirm" style="background:rgba(229,57,53,0.18);font-weight:800;">${tr("Выйти", "Sign Out")}</button>
          </div>
        </div>
      `;
      ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
      ov.querySelector("#logout-cancel").onclick = () => ov.remove();
      ov.querySelector("#logout-confirm").onclick = () => {
        ov.remove();
        setAdminModeEnabled(false);
        logoutAccount();
        renderProfileScreen(appEl, onBack, onAuthDone);
      };
      overlayRoot.appendChild(ov);
    };
  } else if (sub === "friends") {
    appEl.querySelectorAll("[data-view-prof]").forEach((el) => {
      el.onclick = () => openPublicProfileModal(el.dataset.viewProf, el.dataset.viewNick);
    });
    appEl.querySelectorAll("[data-rm-friend]").forEach((btn) => {
      btn.onclick = async () => {
        await removeFriend(btn.dataset.rmFriend);
        renderProfileScreen(appEl, onBack, onAuthDone);
      };
    });
  } else if (sub === "add_friend") {
    document.getElementById("btn-send-friend-req").onclick = async () => {
      const val = document.getElementById("add-friend-id-input").value;
      const stEl = document.getElementById("add-friend-status");
      try {
        const nick = await sendFriendRequestById(val);
        if (stEl) { stEl.style.color = "#4ade80"; stEl.textContent = `✓ ${tr("Запрос отправлен игроку", "Request sent to")} ${nick}!`; }
        document.getElementById("add-friend-id-input").value = "";
      } catch (e) {
        if (stEl) { stEl.style.color = "#ff8a80"; stEl.textContent = e.message; }
      }
    };
  } else if (sub === "requests") {
    appEl.querySelectorAll("[data-acc-req]").forEach((btn) => {
      btn.onclick = async () => {
        await acceptFriendRequest(btn.dataset.accReq);
        showTopToast(tr("Добавлен в друзья!", "Friend added!"));
        renderProfileScreen(appEl, onBack, onAuthDone);
      };
    });
    appEl.querySelectorAll("[data-dec-req]").forEach((btn) => {
      btn.onclick = async () => {
        await declineFriendRequest(btn.dataset.decReq);
        renderProfileScreen(appEl, onBack, onAuthDone);
      };
    });
  }
}
