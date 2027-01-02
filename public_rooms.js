// Public Rooms browser & Room Privacy Choice modal (Spy, Mafia, Bunker)
// Uses /rooms/_public/{mode}_{code}.json (readable with HTTP 200 under /rooms/$roomId rules)
import { tr } from "./i18n.js?v=88";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const SPY_CAT_NAMES = {
  classic_spy: "Обычный Шпион",
  gibdd: "Знаки ГИБДД",
  mix: "Микс категорий",
  clash_royale: "Clash Royale",
  brawl_stars: "Brawl Stars",
  hearthstone: "Hearthstone",
  minecraft: "Minecraft",
  dota2: "Dota 2",
};

export async function copyTextSafe(text) {
  const value = String(text ?? "");
  if (!value) return false;
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.copyText === "function") {
      if (window.AndroidBridge.copyText(value)) return true;
    }
  } catch {}
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

export async function readClipboardSafe() {
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.readClipboard === "function") {
      const txt = window.AndroidBridge.readClipboard();
      if (txt) return String(txt);
    }
  } catch {}
  try {
    if (navigator.clipboard && typeof navigator.clipboard.readText === "function") {
      const txt = await navigator.clipboard.readText();
      if (txt) return String(txt);
    }
  } catch {}
  return "";
}

export async function registerPublicRoom({ mode, code, name, category = "", players = 1 }) {
  if (!mode || !code) return;
  const key = `${mode}_${String(code).toUpperCase()}`;
  const now = Date.now();
  try {
    await fetch(`${FIREBASE_DB_URL}/rooms/_public/${key}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        code: String(code).toUpperCase(),
        name: String(name || code),
        category: String(category || ""),
        players: Number(players || 1),
        updatedAt: now,
        lastActiveAt: now,
      }),
    });
  } catch {}
}

export async function unregisterPublicRoom(mode, code) {
  if (!mode || !code) return;
  const key = `${mode}_${String(code).toUpperCase()}`;
  try {
    await fetch(`${FIREBASE_DB_URL}/rooms/_public/${key}.json`, { method: "DELETE" });
  } catch {}
}

// ===== Public Room Heartbeat (45s ping -> auto-expire abandoned rooms after 2.5 min) =====
const HEARTBEAT_INTERVAL_MS = 45 * 1000;
const ABANDONED_TTL_MS = 150 * 1000; // 2.5 minutes without any active player

let _hbKey = "";
let _hbMeta = null;
let _hbTimer = null;
let _hbListenersBound = false;

async function sendPublicHeartbeat(meta) {
  if (!meta || !meta.mode || !meta.code) return;
  if (typeof document !== "undefined" && document.hidden) return;
  const key = `${meta.mode}_${String(meta.code).toUpperCase()}`;
  const now = Date.now();
  try {
    const check = await fetch(`${FIREBASE_DB_URL}/rooms/_public/${key}.json`, { cache: "no-store" });
    if (!check.ok) return;
    const cur = await check.json();
    if (!cur || !cur.mode || !cur.code) return;
    await fetch(`${FIREBASE_DB_URL}/rooms/_public/${key}.json`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lastActiveAt: now,
        updatedAt: now,
        players: Number(meta.players || 1),
      }),
    });
  } catch {}
}

export function syncPublicRoomHeartbeat(meta) {
  if (!_hbListenersBound && typeof window !== "undefined") {
    _hbListenersBound = true;
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && _hbMeta) sendPublicHeartbeat(_hbMeta);
    });
    window.addEventListener("pagehide", () => {
      if (_hbMeta && Number(_hbMeta.players || 0) <= 1) {
        const key = `${_hbMeta.mode}_${String(_hbMeta.code).toUpperCase()}`;
        try {
          fetch(`${FIREBASE_DB_URL}/rooms/_public/${key}.json`, {
            method: "DELETE",
            keepalive: true,
          });
        } catch {}
      }
    });
  }

  const nextKey = meta && meta.mode && meta.code ? `${meta.mode}_${String(meta.code).toUpperCase()}` : "";
  _hbMeta = nextKey ? meta : null;
  if (nextKey === _hbKey) return;

  if (_hbTimer) {
    clearInterval(_hbTimer);
    _hbTimer = null;
  }
  _hbKey = nextKey;
  if (!nextKey) return;

  sendPublicHeartbeat(_hbMeta);
  _hbTimer = setInterval(() => {
    if (_hbMeta) sendPublicHeartbeat(_hbMeta);
  }, HEARTBEAT_INTERVAL_MS);
}

const ACTIVE_ROOM_SESSION_KEY = "variety_active_room_v1";
const ACTIVE_ROOM_MAX_AGE_MS = 6 * 60 * 60 * 1000;

export const ACTIVE_ROOM_MODE_LABELS = {
  bunker: "☢️ Бункер",
  mafia: "🕵️ Мафия",
  spy: "🕶️ Шпион",
  whoami: "❓ Кто я?",
  crocodile: "🐊 Крокодил",
  alias: "💬 Элиас",
  activity: "🎲 Активити",
  hub: "🌐 Общий сервер",
};

export function saveActiveRoomSession(info) {
  if (!info || !info.mode || !info.code || !info.myId) return;
  try {
    localStorage.setItem(
      ACTIVE_ROOM_SESSION_KEY,
      JSON.stringify({
        mode: String(info.mode),
        code: String(info.code).trim().toUpperCase(),
        myId: String(info.myId),
        category: String(info.category || ""),
        isSpectator: Boolean(info.isSpectator),
        autoResume: info.autoResume !== false,
        savedAt: Date.now(),
      })
    );
  } catch {}
}

export function markActiveRoomManualLeave(mode, code) {
  try {
    const cur = JSON.parse(localStorage.getItem(ACTIVE_ROOM_SESSION_KEY) || "null");
    if (!cur) return;
    if (mode && cur.mode !== mode) return;
    if (code && String(cur.code || "").toUpperCase() !== String(code).toUpperCase()) return;
    localStorage.setItem(
      ACTIVE_ROOM_SESSION_KEY,
      JSON.stringify({ ...cur, autoResume: false, savedAt: Date.now() })
    );
  } catch {}
}

export function loadActiveRoomSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACTIVE_ROOM_SESSION_KEY) || "null");
    if (!raw || !raw.mode || !raw.code || !raw.myId) return null;
    if (Date.now() - Number(raw.savedAt || 0) > ACTIVE_ROOM_MAX_AGE_MS) {
      localStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

export function clearActiveRoomSession(mode = "", code = "") {
  try {
    if (mode || code) {
      const cur = JSON.parse(localStorage.getItem(ACTIVE_ROOM_SESSION_KEY) || "null");
      if (!cur) return;
      if (mode && cur.mode !== mode) return;
      if (code && String(cur.code || "").toUpperCase() !== String(code).toUpperCase()) return;
    }
    localStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
  } catch {}
}

export function openRoomPrivacyChoiceModal(onChooseOrOpts) {
  const onChoose = typeof onChooseOrOpts === "function" ? onChooseOrOpts : (onChooseOrOpts?.onPick || (() => {}));
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) {
    onChoose(false);
    return;
  }
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card pop-from-point" style="text-align:center;">
      <div style="font-size:19px;font-weight:900;color:var(--gold);margin-bottom:6px;">${tr("Тип комнаты", "Room Visibility")}</div>
      <div style="font-size:13px;color:var(--text-sec);margin-bottom:14px;">
        ${tr("Выберите, кто сможет зайти в ваше лобби:", "Choose who can join your lobby:")}
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button class="btn-gold" id="rpc-private">
          🔒 ${tr("Закрытая комната (по коду)", "Private Room (by code)")}
        </button>
        <button class="btn-outline" id="rpc-public" style="border-color:rgba(74,222,128,0.65);color:#4ade80;">
          🌐 ${tr("Публичная комната (для всех)", "Public Room (open to all)")}
        </button>
        <button class="btn-outline crimson" id="rpc-cancel" style="height:42px;">
          ${tr("Отмена", "Cancel")}
        </button>
      </div>
    </div>
  `;
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  modal.querySelector("#rpc-cancel").onclick = () => modal.remove();
  modal.querySelector("#rpc-private").onclick = () => { modal.remove(); onChoose(false); };
  modal.querySelector("#rpc-public").onclick = () => { modal.remove(); onChoose(true); };
  overlayRoot.appendChild(modal);
}

export async function fetchPublicRooms(mode, category = "") {
  const res = await fetch(`${FIREBASE_DB_URL}/rooms/_public.json`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data || typeof data !== "object") return [];
  const now = Date.now();
  const candidates = [];

  for (const [key, item] of Object.entries(data)) {
    if (!item || typeof item !== "object") continue;
    if (!item.mode || !item.code) {
      fetch(`${FIREBASE_DB_URL}/rooms/_public/${key}.json`, { method: "DELETE" }).catch(() => {});
      continue;
    }
    if (item.mode !== mode) continue;
    if (mode === "spy" && category && item.category && item.category !== category) continue;
    const lastSeen = Math.max(Number(item.lastActiveAt || 0), Number(item.updatedAt || 0));
    if (lastSeen > 0 && now - lastSeen > ABANDONED_TTL_MS) {
      // Hide stale rooms locally (never delete remotely on viewer clock skew!)
      continue;
    }
    candidates.push({ key, ...item, _lastSeen: lastSeen });
  }

  // Verify live room state & player count directly per room (all under /rooms/$roomId => HTTP 200)
  const verified = await Promise.all(
    candidates.map(async (it) => {
      const roomPath =
        mode === "bunker"
          ? `bunker_${it.code}`
          : mode === "mafia"
            ? `mafia_${it.code}`
            : mode === "whoami"
              ? `whoami_${it.code}`
              : mode === "crocodile"
                ? `crocodile_${it.code}`
                : mode === "alias"
                  ? `alias_${it.code}`
                  : mode === "hub"
                    ? `hub_${it.code}`
                    : mode === "activity"
                      ? `activity_${it.code}`
                      : it.code;
      try {
        const rr = await fetch(`${FIREBASE_DB_URL}/rooms/${roomPath}.json`, { cache: "no-store" });
        if (!rr.ok) return null;
        const room = await rr.json();
        const allowSpectate = mode === "mafia" || mode === "bunker" || mode === "activity" || mode === "hub";
        if (!room || room.phase === "FINISHED" || (!allowSpectate && room.phase !== "LOBBY")) {
          unregisterPublicRoom(mode, it.code);
          return null;
        }
        const inProgress = room.phase !== "LOBBY";
        const liveCat = room.category || it.category || "";
        if (mode === "spy" && category && liveCat !== category) return null;
        const pCount = Object.keys(room.players || {}).length;
        const freshTs = Math.max(Number(it._lastSeen || 0), Number(room.updatedAt || 0));
        if (pCount <= 0) {
          unregisterPublicRoom(mode, it.code);
          return null;
        }
        if (freshTs > 0 && now - freshTs > ABANDONED_TTL_MS) {
          return null;
        }
        const catLbl = SPY_CAT_NAMES[liveCat] || "Шпион";
        const subtitle =
          mode === "bunker"
            ? `☢️ Бункер • ${pCount} игр.${inProgress ? " • Идёт игра" : ""}`
            : mode === "mafia"
              ? `🎩 Мафия • ${pCount} игр.${inProgress ? " • Идёт игра" : ""}`
              : mode === "whoami"
                ? `🎭 Кто я? • ${pCount} игр.`
                : mode === "crocodile"
                  ? `🐊 Крокодил • ${pCount} игр.`
                  : mode === "alias"
                    ? `💬 Элиас • ${pCount} игр.`
                    : mode === "hub"
                      ? `🌐 Общее лобби • ${pCount} игр.`
                      : mode === "activity"
                        ? `🎨 Активити • ${pCount} игр.${inProgress ? " • Идёт игра" : ""}`
                        : `🕵️ ${catLbl} • ${pCount} игр.`;
        return {
          code: it.code,
          name: room.roomName || it.name || it.code,
          subtitle,
          players: pCount,
          inProgress,
          updatedAt: Number(room.updatedAt || it.updatedAt || 0),
        };
      } catch {
        return null;
      }
    })
  );

  return verified.filter(Boolean).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function openPublicRoomsModal(mode, onJoinCode, category = "") {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  const modeTitle =
    mode === "mafia"
      ? "Мафия"
      : mode === "bunker"
        ? "Бункер"
        : mode === "whoami"
          ? "Кто я?"
          : mode === "crocodile"
            ? "Крокодил"
            : mode === "alias"
              ? "Элиас"
              : mode === "hub"
                ? "Общее лобби"
                : mode === "activity"
                  ? "Активити"
              : category && SPY_CAT_NAMES[category]
                ? SPY_CAT_NAMES[category]
                : "Шпион";
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";

  const loadAndDraw = async () => {
    modal.innerHTML = `
      <div class="modal-card pop-from-point" style="max-height:82vh;overflow-y:auto;">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="font-size:18px;font-weight:900;color:var(--gold);">🌐 Публичные комнаты (${modeTitle})</div>
          <button class="chip" id="pr-refresh" style="padding:5px 9px;font-size:12px;">🔄</button>
        </div>
        <div id="pr-body" style="text-align:center;color:var(--text-sec);padding:20px 0;">Загрузка комнат...</div>
        <button class="btn-outline" id="pr-close" style="margin-top:12px;">Закрыть</button>
      </div>
    `;
    modal.querySelector("#pr-close").onclick = () => modal.remove();
    modal.querySelector("#pr-refresh").onclick = () => loadAndDraw();

    const bodyEl = modal.querySelector("#pr-body");
    try {
      const list = await fetchPublicRooms(mode, category);
      if (!list.length) {
        bodyEl.innerHTML = `<div style="padding:18px 0;color:var(--text-muted);font-size:13.5px;">Открытых комнат пока нет.<br/>Создайте публичную комнату, чтобы другие могли войти!</div>`;
      } else {
        bodyEl.style.textAlign = "left";
        bodyEl.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${list
              .map(
                (rm) => `
              <div class="row-between" style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid var(--gold-border);gap:10px;">
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:800;font-size:14px;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(rm.name)}</div>
                  <div style="font-size:11.5px;color:var(--gold);font-weight:700;margin-top:2px;">${esc(rm.subtitle)} • Код: ${esc(rm.code)}</div>
                </div>
                <button class="${rm.inProgress ? "btn-gold" : "btn-save-green"}" data-pr-join="${esc(rm.code)}" style="padding:7px 14px;font-size:13px;border-radius:10px;width:auto;height:auto;">${rm.inProgress ? "👁 Смотреть" : "Войти"}</button>
              </div>
            `
              )
              .join("")}
          </div>
        `;
        bodyEl.querySelectorAll("[data-pr-join]").forEach((btn) => {
          btn.onclick = () => {
            const c = btn.dataset.prJoin;
            modal.remove();
            onJoinCode(c);
          };
        });
      }
    } catch (e) {
      bodyEl.innerHTML = `<div style="color:#ff8a80;font-size:13px;">Ошибка загрузки: ${esc(e.message)}</div>`;
    }
  };

  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  overlayRoot.appendChild(modal);
  loadAndDraw();
}
