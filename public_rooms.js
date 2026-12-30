// Public Rooms browser & Room Privacy Choice modal (Spy, Mafia, Bunker)
import { tr } from "./i18n.js?v=77";

const FIREBASE_DB_URL = "https://clash-royale-spy-default-rtdb.firebaseio.com";

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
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
    <div class="modal-card" style="text-align:center;">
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
        <button class="btn-outline" id="rpc-cancel" style="border-color:var(--subtle-border);color:var(--text-sec);height:42px;">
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

const SPY_CAT_NAMES = {
  classic_spy: "Обычный Шпион",
  clash_royale: "Clash Royale",
  brawl_stars: "Brawl Stars",
  hearthstone: "Hearthstone",
  minecraft: "Minecraft",
  dota2: "Dota 2",
};

export async function fetchPublicRooms(mode) {
  const res = await fetch(`${FIREBASE_DB_URL}/rooms.json`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data || typeof data !== "object") return [];
  const now = Date.now();
  const maxAgeMs = 3 * 60 * 60 * 1000;
  const out = [];

  for (const [key, r] of Object.entries(data)) {
    if (!r || typeof r !== "object" || key.startsWith("_")) continue;
    if (!r.isPublic) continue;
    const upd = Number(r.updatedAt || r.createdAt || 0);
    if (upd > 0 && now - upd > maxAgeMs) continue;

    if (mode === "bunker" && key.startsWith("bunker_")) {
      if (r.phase !== "LOBBY") continue;
      const pCount = Object.keys(r.players || {}).length;
      if (pCount <= 0) continue;
      out.push({
        code: r.code || key.replace("bunker_", ""),
        name: r.roomName || `Бункер ${r.code}`,
        subtitle: `☢️ Бункер • ${pCount} игр.`,
        players: pCount,
        updatedAt: upd,
      });
    } else if (mode === "mafia" && key.startsWith("mafia_")) {
      if (r.phase !== "LOBBY") continue;
      const pCount = Object.keys(r.players || {}).length;
      if (pCount <= 0) continue;
      out.push({
        code: r.code || key.replace("mafia_", ""),
        name: r.roomName || `Мафия ${r.code}`,
        subtitle: `🎩 Мафия • ${pCount} игр.`,
        players: pCount,
        updatedAt: upd,
      });
    } else if (mode === "spy" && !key.startsWith("bunker_") && !key.startsWith("mafia_")) {
      if ((r.phase || r.status) !== "LOBBY") continue;
      const pCount = Object.keys(r.players || {}).length;
      if (pCount <= 0) continue;
      const catLbl = SPY_CAT_NAMES[r.category || r.gameType] || "Шпион";
      out.push({
        code: r.code || key,
        name: r.roomName || `Шпион • ${catLbl}`,
        subtitle: `🕵️ ${catLbl} • ${pCount} игр.`,
        players: pCount,
        updatedAt: upd,
      });
    }
  }
  out.sort((a, b) => b.updatedAt - a.updatedAt);
  return out;
}

export function openPublicRoomsModal(mode, onJoinCode) {
  const overlayRoot = document.getElementById("overlay-root");
  if (!overlayRoot) return;
  const modeTitle = mode === "mafia" ? "Мафия" : mode === "bunker" ? "Бункер" : "Шпион";
  const modal = document.createElement("div");
  modal.className = "modal-backdrop";

  const loadAndDraw = async () => {
    modal.innerHTML = `
      <div class="modal-card" style="max-height:82vh;overflow-y:auto;">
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
      const list = await fetchPublicRooms(mode);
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
                <button class="btn-save-green" data-pr-join="${esc(rm.code)}" style="padding:7px 14px;font-size:13px;border-radius:10px;">Войти</button>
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
