// Public Rooms browser & Room Privacy Choice modal (Spy, Mafia, Bunker)
// Uses /rooms/_public/{mode}_{code}.json (readable with HTTP 200 under /rooms/$roomId rules)
import { tr } from "./i18n.js?v=83";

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
  clash_royale: "Clash Royale",
  brawl_stars: "Brawl Stars",
  hearthstone: "Hearthstone",
  minecraft: "Minecraft",
  dota2: "Dota 2",
};

export async function registerPublicRoom({ mode, code, name, category = "", players = 1 }) {
  if (!mode || !code) return;
  const key = `${mode}_${String(code).toUpperCase()}`;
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
        updatedAt: Date.now(),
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

export function openRoomPrivacyChoiceModal(onChoose) {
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
  const res = await fetch(`${FIREBASE_DB_URL}/rooms/_public.json`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data || typeof data !== "object") return [];
  const now = Date.now();
  const maxAgeMs = 3 * 60 * 60 * 1000;
  const candidates = [];

  for (const [key, item] of Object.entries(data)) {
    if (!item || typeof item !== "object") continue;
    if (item.mode !== mode) continue;
    if (mode === "spy" && category && item.category && item.category !== category) continue;
    const upd = Number(item.updatedAt || 0);
    if (upd > 0 && now - upd > maxAgeMs) {
      unregisterPublicRoom(mode, item.code);
      continue;
    }
    candidates.push({ key, ...item });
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
                : mode === "activity"
                  ? `activity_${it.code}`
                  : it.code;
      try {
        const rr = await fetch(`${FIREBASE_DB_URL}/rooms/${roomPath}.json`);
        if (!rr.ok) return null;
        const room = await rr.json();
        const allowSpectate = mode === "mafia" || mode === "bunker" || mode === "activity";
        if (!room || room.phase === "FINISHED" || (!allowSpectate && room.phase !== "LOBBY")) {
          unregisterPublicRoom(mode, it.code);
          return null;
        }
        const inProgress = room.phase !== "LOBBY";
        const liveCat = room.category || it.category || "";
        if (mode === "spy" && category && liveCat !== category) return null;
        const pCount = Object.keys(room.players || {}).length;
        if (pCount <= 0) {
          unregisterPublicRoom(mode, it.code);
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
