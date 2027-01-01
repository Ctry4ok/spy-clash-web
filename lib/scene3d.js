/* Variety3D v2 - Real-time WebGL (Three.js) Interactive 3D Engine
   Shared 1:1 between Web/iPhone PWA and Android offline WebView.
   - Intuitive 1-finger 2D table pan (like moving a zoomed photo in gallery) + optional 3D Rotate mode toggle
   - Strict camera pitch clamp (never goes under the table!) + Gallery Pinch/Wheel Zoom + Smooth "🎯 Вид сверху"
   - Scene 1 (Bunker): 3D Rectangular Steel Table with 4 Legs, Seated 3D Players with real Avatars on heads,
                       Individual Open Trait Cards lying flat in front of each player (unopened hidden!)
   - Scene 2 (Activity): Photorealistic Activity Original 2 Board on 3D Wooden Table with 4 Legs,
                         3D Stacked Decks (5/4/3), 3D Discard Pile (СБРОС), Clickable 3D Wooden Pawns
*/
(function (global) {
  "use strict";

  // Safe CanvasRenderingContext2D.roundRect polyfill for older Android WebView / iOS < 15.4
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
      const r = Math.min(Math.abs(w) / 2, Math.abs(h) / 2, Array.isArray(radii) ? (radii[0] || 0) : (radii || 0));
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

  const ACT_COLORS = {
    yellow: "#ffdf00",
    cyan: "#00a8e8",
    pink: "#eb1c74",
    green: "#49a835",
    blue: "#2c52b5",
    orange: "#f26313",
    white: "#ffffff",
    finish: "#ffffff",
  };

  const ACT_TYPE_BY_COLOR = {
    yellow: "draw",
    green: "draw",
    cyan: "explain",
    blue: "explain",
    pink: "mime",
    orange: "mime",
    white: "start",
    finish: "finish",
  };

  const BUNKER_SLOT_STYLES = {
    profession: { label: "ПРОФЕССИЯ", color: "#38bdf8", bg: "#0d2236", emoji: "💼" },
    race:       { label: "РАСА",      color: "#c084fc", bg: "#261238", emoji: "🧬" },
    biology:    { label: "БИОЛОГИЯ",  color: "#f472b6", bg: "#311226", emoji: "🧬" },
    health:     { label: "ЗДОРОВЬЕ",  color: "#4ade80", bg: "#0f2b1a", emoji: "❤️" },
    hobby:      { label: "ХОББИ",     color: "#f59e0b", bg: "#33220a", emoji: "🎨" },
    phobia:     { label: "ФОБИЯ",     color: "#fb7185", bg: "#36121b", emoji: "😱" },
    luggage:    { label: "БАГАЖ",     color: "#fbbf24", bg: "#33250b", emoji: "🎒" },
    baggage:    { label: "БАГАЖ",     color: "#fbbf24", bg: "#33250b", emoji: "🎒" },
    fact:       { label: "ФАКТ",      color: "#2dd4bf", bg: "#0d2b28", emoji: "📌" },
    character:  { label: "ХАРАКТЕР",  color: "#fb923c", bg: "#351d0b", emoji: "🎭" },
    trait:      { label: "ХАРАКТЕР",  color: "#fb923c", bg: "#351d0b", emoji: "🎭" },
  };

  const JUMP_COLORS = [0x2563eb, 0xdc2626, 0x16a34a, 0xd97706, 0x7c3aed, 0x0891b2, 0xdb2777, 0x4f46e5, 0x059669, 0xea580c];

  // =========================================================================
  // AUTHENTIC ACTIVITY ORIGINAL 2 VECTOR ILLUSTRATIONS (Canvas 2D + SVG)
  // =========================================================================
  function drawActivityGlyph(ctx, type, cx, cy, sz) {
    ctx.save();
    ctx.translate(cx, cy);
    const s = sz / 100;
    ctx.scale(s, s);

    if (type === "draw") {
      ctx.save();
      ctx.rotate(-0.24);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.roundRect(-34, -4, 52, 38, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-24, 16);
      ctx.bezierCurveTo(-16, 4, -8, 24, 0, 12);
      ctx.bezierCurveTo(6, 5, 10, 18, 12, 13);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(10, -10);
      ctx.rotate(0.78);
      ctx.fillStyle = "#f5cfa0";
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-7, 16);
      ctx.lineTo(7, 16);
      ctx.lineTo(0, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.moveTo(-2.8, 27);
      ctx.lineTo(2.8, 27);
      ctx.lineTo(0, 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e85d1a";
      ctx.beginPath();
      ctx.roundRect(-7, -28, 14, 44, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(-3.5, -26, 3.5, 40);
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.ellipse(-6, -8, 9, 13, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (type === "explain") {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-14, 34, 22, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.ellipse(-14, 6, 17, 19, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(-31, 4);
      ctx.quadraticCurveTo(-34, -22, -8, -22);
      ctx.quadraticCurveTo(6, -20, 4, -6);
      ctx.quadraticCurveTo(-8, -11, -18, -3);
      ctx.quadraticCurveTo(-24, 6, -31, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(-5, 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.ellipse(0, 12, 5.5, 4.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(20, -14, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.lineTo(-1, 6);
      ctx.lineTo(13, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e11d48";
      ctx.beginPath();
      ctx.roundRect(16.5, -26, 7, 14, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(20, -6.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "mime") {
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4;
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(-26, 36);
      ctx.quadraticCurveTo(-18, -2, 8, -2);
      ctx.quadraticCurveTo(30, 4, 24, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-12, 12); ctx.lineTo(14, 12);
      ctx.moveTo(-15, 22); ctx.lineTo(16, 22);
      ctx.stroke();
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4;
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.arc(-8, -16, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.arc(-18, -26, 7, 0, Math.PI * 2);
      ctx.arc(-8, -30, 8, 0, Math.PI * 2);
      ctx.arc(2, -26, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(-12, -16, 2.3, 0, Math.PI * 2);
      ctx.arc(-3, -16, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-7.5, -11, 5.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.ellipse(-26, 10, 10, 7.5, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(25, 4, 10, 7.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(35, -8); ctx.lineTo(42, -13);
      ctx.moveTo(37, 2); ctx.lineTo(44, 1);
      ctx.stroke();
    } else if (type === "start") {
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#7f1d1d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(0, -24);
      ctx.lineTo(0, -11);
      ctx.lineTo(30, -11);
      ctx.lineTo(30, 11);
      ctx.lineTo(0, 11);
      ctx.lineTo(0, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function getActivitySlotSvg(type) {
    if (type === "draw") {
      return `<svg viewBox="0 0 40 40" style="width:30px;height:30px;display:block;">
        <g transform="rotate(-14 16 24)"><rect x="5" y="16" width="21" height="16" rx="2" fill="#fff" stroke="#1f2937" stroke-width="2"/><path d="M9 25 Q13 20 17 24 T23 23" fill="none" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/></g>
        <g transform="translate(24 14) rotate(44)"><rect x="-3.5" y="-12" width="7" height="19" rx="1" fill="#e85d1a" stroke="#1f2937" stroke-width="1.7"/><polygon points="-3.5,7 3.5,7 0,14" fill="#f5cfa0" stroke="#1f2937" stroke-width="1.6"/><polygon points="-1.4,11 1.4,11 0,14" fill="#111827"/><ellipse cx="-3" cy="-3" rx="4" ry="5.5" fill="#fbd3b3" stroke="#1f2937" stroke-width="1.6"/></g>
      </svg>`;
    }
    if (type === "explain") {
      return `<svg viewBox="0 0 40 40" style="width:30px;height:30px;display:block;">
        <path d="M5 36 A9 9 0 0 1 23 36 Z" fill="#fff" stroke="#1f2937" stroke-width="1.8"/>
        <ellipse cx="14" cy="22" rx="7" ry="8" fill="#fbd3b3" stroke="#1f2937" stroke-width="1.8"/>
        <path d="M7 21 Q6 10 16 10 Q22 11 21 17 Q16 15 12 18 Z" fill="#facc15" stroke="#1f2937" stroke-width="1.6"/>
        <circle cx="17.5" cy="20.5" r="1.2" fill="#111827"/>
        <ellipse cx="19.5" cy="24.5" rx="2.3" ry="1.8" fill="#dc2626" stroke="#1f2937" stroke-width="1.2"/>
        <ellipse cx="28.5" cy="13" rx="9" ry="7.5" fill="#fff" stroke="#1f2937" stroke-width="1.8"/>
        <polygon points="22,18 19,22 25,20" fill="#fff" stroke="#1f2937" stroke-width="1.5"/>
        <rect x="27" y="8" width="3" height="6.2" rx="1.4" fill="#e11d48"/>
        <circle cx="28.5" cy="16.5" r="1.6" fill="#e11d48"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 40 40" style="width:30px;height:30px;display:block;">
      <path d="M9 36 Q12 20 22 20 Q31 22 29 36 Z" fill="#f8fafc" stroke="#1f2937" stroke-width="1.8"/>
      <circle cx="17" cy="14" r="6.2" fill="#fbd3b3" stroke="#1f2937" stroke-width="1.8"/>
      <circle cx="13" cy="9.5" r="3" fill="#d97706" stroke="#1f2937" stroke-width="1.4"/>
      <circle cx="17.5" cy="8.2" r="3.2" fill="#d97706" stroke="#1f2937" stroke-width="1.4"/>
      <circle cx="21.5" cy="9.5" r="2.8" fill="#d97706" stroke="#1f2937" stroke-width="1.4"/>
      <circle cx="15.5" cy="14" r="1" fill="#111827"/>
      <circle cx="19" cy="14" r="1" fill="#111827"/>
      <ellipse cx="9.5" cy="24.5" rx="4.2" ry="3.2" transform="rotate(-24 9.5 24.5)" fill="#fbd3b3" stroke="#1f2937" stroke-width="1.6"/>
      <ellipse cx="30" cy="22" rx="4.2" ry="3.2" transform="rotate(22 30 22)" fill="#fbd3b3" stroke="#1f2937" stroke-width="1.6"/>
    </svg>`;
  }

  // =========================================================================
  // COMFORTABLE 3D TABLETOP CAMERA RIG
  // - Default 1-finger drag = smooth 2D pan across the table!
  // - Toggle button "✋ Двигать / 🔄 Вращать 3D" (and right-drag on PC) to tilt/orbit safely ABOVE the table!
  // - Strict phi clamp [0.03 .. 1.02] -> NEVER goes underneath the table!
  // - 2-finger pinch / mouse wheel = gallery-style deep zoom!
  // - Centered "🎯 Вид сверху" button -> glides cleanly back to centered top-down view!
  // =========================================================================
  function createTabletopViewport(container, opts) {
    const THREE = global.THREE;
    if (!THREE || !container) return null;

    container.innerHTML = "";
    container.style.position = "relative";
    container.style.overflow = "hidden";
    container.style.touchAction = "none";
    container.style.userSelect = "none";
    container.style.webkitUserSelect = "none";

    const width = Math.max(240, container.clientWidth || global.innerWidth || 360);
    const height = Math.max(240, container.clientHeight || global.innerHeight || opts.defaultHeight || 400);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(opts.bgColor || 0x11131a);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.15, 160);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    let dragMode = "pan"; // "pan" (default 2D slide!) | "rotate" (3D tilt/turn above table)
    const disableRotate = Boolean(opts.disableRotate);
    const panAxis = opts.panAxis || "xy"; // "xy" | "z" (vertical 1-axis slide)
    const resetBtnText = opts.resetBtnText || "🎯 Вид сверху";

    const hud = document.createElement("div");
    hud.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5;";
    hud.innerHTML = `
      ${
        disableRotate
          ? ""
          : `<div style="position:absolute;top:8px;left:10px;display:flex;gap:5px;pointer-events:auto;">
              <button type="button" class="v3d-mode-btn" style="padding:6px 11px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.82);color:#ffffff;font-size:11px;font-weight:900;cursor:pointer;backdrop-filter:blur(6px);">
                ✋ Двигать
              </button>
            </div>`
      }
      <div style="position:absolute;top:8px;right:10px;display:flex;flex-direction:column;gap:5px;pointer-events:auto;">
        <button type="button" class="v3d-z-in" style="width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.82);color:#ffffff;font-size:17px;font-weight:900;cursor:pointer;line-height:1;">＋</button>
        <button type="button" class="v3d-z-out" style="width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.82);color:#ffffff;font-size:17px;font-weight:900;cursor:pointer;line-height:1;">－</button>
      </div>
      <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);pointer-events:auto;">
        <button type="button" class="v3d-reset-top" style="padding:7px 15px;border-radius:999px;border:1.5px solid rgba(246,211,101,0.78);background:rgba(12,14,20,0.86);color:#fde047;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,0.45);white-space:nowrap;backdrop-filter:blur(6px);">
          ${resetBtnText}
        </button>
      </div>
    `;
    container.appendChild(hud);

    const modeBtn = hud.querySelector(".v3d-mode-btn");
    const syncModeBtn = () => {
      if (!modeBtn) return;
      if (dragMode === "pan") {
        modeBtn.textContent = "✋ Двигать • 3D 🔄";
        modeBtn.style.borderColor = "rgba(255,255,255,0.28)";
        modeBtn.style.color = "#ffffff";
      } else {
        modeBtn.textContent = "🔄 Вращать 3D • ✋";
        modeBtn.style.borderColor = "rgba(250,204,21,0.85)";
        modeBtn.style.color = "#fde047";
      }
    };
    if (modeBtn) {
      syncModeBtn();
      modeBtn.onclick = (e) => {
        e.stopPropagation();
        dragMode = dragMode === "pan" ? "rotate" : "pan";
        syncModeBtn();
      };
    }

    const defTheta = opts.defaultTheta ?? 0;
    const defPhi = opts.defaultPhi ?? 0.36;
    const topPhi = opts.topPhi ?? 0.035;
    const resetPhi = opts.resetPhi ?? topPhi;
    const maxPhi = opts.maxPhi ?? 1.02; // NEVER go underneath the table!
    const defRadius = opts.defaultRadius ?? 19;
    const topRadius = opts.topRadius ?? defRadius;
    const minRadius = opts.minRadius ?? 3.8;
    const maxRadius = opts.maxRadius ?? 32;
    const panLimitX = opts.panLimitX ?? 7.8;
    const panLimitZ = opts.panLimitZ ?? 8.2;

    const camState = {
      theta: defTheta,
      phi: defPhi,
      radius: defRadius,
      panX: 0,
      panZ: 0,
      targetTheta: defTheta,
      targetPhi: defPhi,
      targetRadius: defRadius,
      targetPanX: 0,
      targetPanZ: 0,
    };

    const resetTopView = () => {
      camState.targetTheta = defTheta;
      camState.targetPhi = resetPhi;
      camState.targetRadius = topRadius;
      camState.targetPanX = 0;
      camState.targetPanZ = 0;
    };

    hud.querySelector(".v3d-reset-top").onclick = (e) => {
      e.stopPropagation();
      opts.onUserInteract?.();
      resetTopView();
    };
    hud.querySelector(".v3d-z-in").onclick = (e) => {
      e.stopPropagation();
      opts.onUserInteract?.();
      camState.targetRadius = Math.max(minRadius, camState.targetRadius * 0.78);
    };
    hud.querySelector(".v3d-z-out").onclick = (e) => {
      e.stopPropagation();
      opts.onUserInteract?.();
      camState.targetRadius = Math.min(maxRadius, camState.targetRadius * 1.28);
    };

    const pointers = new Map();
    let prevSingle = null;
    let downSingle = null;
    let dragDist = 0;
    let prevPinchDist = 0;
    let prevPinchCenter = null;
    const raycaster = new THREE.Raycaster();
    const clickables = [];
    const dom = renderer.domElement;

    function applyPanDelta(dx, dy) {
      const panScale = camState.targetRadius * 0.0021;
      if (panAxis === "z") {
        camState.targetPanX = 0;
        camState.targetPanZ = Math.max(-panLimitZ, Math.min(panLimitZ, camState.targetPanZ - dy * panScale));
        return;
      }
      const cosT = Math.cos(camState.targetTheta);
      const sinT = Math.sin(camState.targetTheta);
      camState.targetPanX = Math.max(-panLimitX, Math.min(panLimitX, camState.targetPanX - (dx * cosT + dy * sinT) * panScale));
      camState.targetPanZ = Math.max(-panLimitZ, Math.min(panLimitZ, camState.targetPanZ - (dy * cosT - dx * sinT) * panScale));
    }

    const onPointerDown = (e) => {
      if (e.button === 2) e.preventDefault();
      opts.onUserInteract?.();
      dom.setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, btn: e.button });
      if (pointers.size === 1) {
        prevSingle = { x: e.clientX, y: e.clientY, btn: e.button };
        downSingle = { x: e.clientX, y: e.clientY };
        dragDist = 0;
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        prevPinchCenter = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        dragDist = 999;
      }
    };

    const onPointerMove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      const prevBtn = pointers.get(e.pointerId).btn;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, btn: prevBtn });

      if (pointers.size === 1 && prevSingle) {
        const dx = e.clientX - prevSingle.x;
        const dy = e.clientY - prevSingle.y;
        dragDist += Math.hypot(dx, dy);
        prevSingle = { x: e.clientX, y: e.clientY, btn: prevSingle.btn };

        const wantRotate = !disableRotate && (dragMode === "rotate" || prevSingle.btn === 2 || e.shiftKey);
        if (wantRotate) {
          // Comfortable bounded 3D orbit strictly ABOVE the table (never under!)
          camState.targetTheta -= dx * 0.0068;
          camState.targetPhi = Math.max(topPhi, Math.min(maxPhi, camState.targetPhi - dy * 0.0058));
        } else {
          // Smooth 2D table pan with 1 finger!
          applyPanDelta(dx, dy);
        }
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        if (prevPinchDist > 8) {
          const ratio = prevPinchDist / Math.max(8, dist);
          camState.targetRadius = Math.max(minRadius, Math.min(maxRadius, camState.targetRadius * ratio));
        }
        if (prevPinchCenter) {
          applyPanDelta(center.x - prevPinchCenter.x, center.y - prevPinchCenter.y);
        }
        prevPinchDist = dist;
        prevPinchCenter = center;
      }
    };

    const onPointerUp = (e) => {
      const wasSingle = pointers.size === 1;
      pointers.delete(e.pointerId);
      if (wasSingle && downSingle && dragDist < 9 && clickables.length > 0 && typeof opts.onTap === "function") {
        const rect = dom.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        raycaster.setFromCamera({ x: nx, y: ny }, camera);
        const hits = raycaster.intersectObjects(clickables, true);
        if (hits.length > 0) {
          let obj = hits[0].object;
          while (obj && !obj.userData?.tapPayload) obj = obj.parent;
          if (obj?.userData?.tapPayload) {
            opts.onTap(obj.userData.tapPayload);
          }
        }
      }
      if (pointers.size < 2) { prevPinchDist = 0; prevPinchCenter = null; }
      if (pointers.size === 0) { prevSingle = null; downSingle = null; }
    };

    const onWheel = (e) => {
      e.preventDefault();
      opts.onUserInteract?.();
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      camState.targetRadius = Math.max(minRadius, Math.min(maxRadius, camState.targetRadius * factor));
    };

    const onPointerCancel = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) { prevPinchDist = 0; prevPinchCenter = null; }
      if (pointers.size === 0) { prevSingle = null; downSingle = null; dragDist = 999; }
    };

    const onContext = (e) => e.preventDefault();
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointercancel", onPointerCancel);
    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("contextmenu", onContext);

    let rafId = 0;
    let disposed = false;
    let onFrameCb = null;

    const applyViewportResize = () => {
      if (disposed) return;
      const nw = Math.max(240, container.clientWidth || global.innerWidth || 360);
      const nh = Math.max(240, container.clientHeight || global.innerHeight || opts.defaultHeight || 400);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(applyViewportResize)
      : null;
    resizeObserver?.observe(container);
    global.addEventListener("resize", applyViewportResize);
    setTimeout(applyViewportResize, 120);

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const damp = 1 - Math.exp(-10 * dt);

      camState.theta += (camState.targetTheta - camState.theta) * damp;
      camState.phi += (camState.targetPhi - camState.phi) * damp;
      camState.radius += (camState.targetRadius - camState.radius) * damp;
      camState.panX += (camState.targetPanX - camState.panX) * damp;
      camState.panZ += (camState.targetPanZ - camState.panZ) * damp;

      const sinPhi = Math.sin(camState.phi);
      const cosPhi = Math.cos(camState.phi);
      camera.position.set(
        camState.panX + camState.radius * sinPhi * Math.sin(camState.theta),
        camState.radius * cosPhi,
        camState.panZ + camState.radius * sinPhi * Math.cos(camState.theta)
      );
      camera.lookAt(camState.panX, 0, camState.panZ);

      if (onFrameCb) onFrameCb(dt, clock.elapsedTime);
      renderer.render(scene, camera);
    };
    animate();

    return {
      scene,
      camera,
      renderer,
      hud,
      clickables,
      camState,
      resetTopView,
      setOnFrame: (fn) => { onFrameCb = fn; },
      dispose: () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        resizeObserver?.disconnect();
        global.removeEventListener("resize", applyViewportResize);
        dom.removeEventListener("pointerdown", onPointerDown);
        dom.removeEventListener("pointermove", onPointerMove);
        dom.removeEventListener("pointerup", onPointerUp);
        dom.removeEventListener("pointercancel", onPointerCancel);
        dom.removeEventListener("wheel", onWheel);
        dom.removeEventListener("contextmenu", onContext);
        scene.traverse((o) => {
          o.geometry?.dispose?.();
          if (Array.isArray(o.material)) {
            o.material.forEach((m) => { m?.map?.dispose?.(); m?.bumpMap?.dispose?.(); m?.dispose?.(); });
          } else if (o.material) {
            o.material.map?.dispose?.();
            o.material.bumpMap?.dispose?.();
            o.material.dispose?.();
          }
        });
        renderer.dispose();
        renderer.forceContextLoss?.();
      },
    };
  }

  function makeWoodTexture() {
    const THREE = global.THREE;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#6e472b";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const n = Math.sin(y * 0.09) * 14 + Math.sin(y * 0.37) * 6;
      const shade = Math.max(0, Math.min(255, Math.round(108 + n)));
      ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.65)}, ${Math.round(shade * 0.40)})`;
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = "rgba(42, 22, 10, 0.22)";
    ctx.lineWidth = 2;
    for (let p = 64; p < 512; p += 128) {
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(512, p); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function wrapCanvasText(ctx, text, cx, startY, maxW, lineH, maxLines) {
    const clipWord = (w) => {
      if (ctx.measureText(w).width <= maxW) return w;
      let s = w;
      while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
      return s + "…";
    };
    const words = String(text || "").split(/\s+/).filter(Boolean);
    let line = "";
    let y = startY;
    let count = 0;
    for (let i = 0; i < words.length; i++) {
      const w = clipWord(words[i]);
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        count++;
        if (count >= maxLines) {
          ctx.fillText(clipWord(line.slice(0, Math.max(1, line.length - 1)) + "…"), cx, y);
          return;
        }
        ctx.fillText(line, cx, y);
        line = w;
        y += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(clipWord(line), cx, y);
  }

  // =========================================================================
  // REAL-TIME 3D BUNKER DICE ENGINE (BEVELED LUXURY D6 & 20-FACED D20)
  // =========================================================================
  function alignFaceToCameraTop(THREE, faceNormal, faceUp, yawRad) {
    const N = faceNormal.clone().normalize();
    const U = new THREE.Vector3().crossVectors(faceUp, N).normalize();
    const V = new THREE.Vector3().crossVectors(N, U).normalize();
    const W = V.clone().negate(); // (U, N, W) is right-handed: U x N = -V = W
    // Columns of mLocal are (U, N, W); its transpose maps local N -> +Y, local V -> -Z (up on screen), local U -> +X
    const mLocal = new THREE.Matrix4().makeBasis(U, N, W);
    mLocal.transpose();
    const baseQ = new THREE.Quaternion().setFromRotationMatrix(mLocal);
    if (yawRad) {
      const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawRad);
      return yawQ.multiply(baseQ);
    }
    return baseQ;
  }

  function makeD6FaceTextures(THREE, value) {
    const sz = 256;
    const cCol = document.createElement("canvas");
    cCol.width = sz; cCol.height = sz;
    const ctx = cCol.getContext("2d");

    const cBump = document.createElement("canvas");
    cBump.width = sz; cBump.height = sz;
    const bctx = cBump.getContext("2d");

    // Warm ivory surface matching rounded cube body
    const bg = ctx.createRadialGradient(sz * 0.44, sz * 0.4, 16, sz * 0.5, sz * 0.5, sz * 0.72);
    bg.addColorStop(0, "#fdf9f0");
    bg.addColorStop(0.75, "#f7f1e3");
    bg.addColorStop(1, "#ece3cf");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, sz, sz);

    // Subtle inset golden luxury border
    ctx.strokeStyle = "rgba(212, 175, 55, 0.45)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 14, sz - 28, sz - 28, 22);
    ctx.stroke();

    bctx.fillStyle = "#b8b8b8";
    bctx.fillRect(0, 0, sz, sz);
    bctx.strokeStyle = "#e0e0e0";
    bctx.lineWidth = 5;
    bctx.beginPath();
    bctx.roundRect(14, 14, sz - 28, sz - 28, 22);
    bctx.stroke();

    const coords = {
      1: [[0.5, 0.5]],
      2: [[0.27, 0.27], [0.73, 0.73]],
      3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
      4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
      5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
      6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
    }[value] || [[0.5, 0.5]];

    const pipR = value === 1 ? 36 : 24;
    const isAce = value === 1;

    coords.forEach(([nx, ny]) => {
      const px = nx * sz;
      const py = ny * sz;

      // Recessed shadow rim on color map
      const rimGrad = ctx.createRadialGradient(px + pipR * 0.22, py + pipR * 0.22, pipR * 0.1, px, py, pipR * 1.05);
      if (isAce) {
        rimGrad.addColorStop(0, "#ef4444");
        rimGrad.addColorStop(0.68, "#b91c1c");
        rimGrad.addColorStop(1, "#6b0d12");
      } else {
        rimGrad.addColorStop(0, "#334155");
        rimGrad.addColorStop(0.65, "#151924");
        rimGrad.addColorStop(1, "#07090e");
      }
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(px, py, pipR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle golden/specular lip around pip
      ctx.strokeStyle = isAce ? "rgba(250, 204, 21, 0.75)" : "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = isAce ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(px, py, pipR + 1.5, 0, Math.PI * 2);
      ctx.stroke();

      // Glossy highlight dot inside pip
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.arc(px - pipR * 0.28, py - pipR * 0.28, pipR * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Recessed bowl on bump map
      const bGrad = bctx.createRadialGradient(px, py, 2, px, py, pipR * 1.05);
      bGrad.addColorStop(0, "#101010");
      bGrad.addColorStop(0.82, "#383838");
      bGrad.addColorStop(1, "#b8b8b8");
      bctx.fillStyle = bGrad;
      bctx.beginPath();
      bctx.arc(px, py, pipR * 1.05, 0, Math.PI * 2);
      bctx.fill();
    });

    const colorTex = new THREE.CanvasTexture(cCol);
    colorTex.anisotropy = 4;
    const bumpTex = new THREE.CanvasTexture(cBump);
    bumpTex.anisotropy = 4;
    return { colorTex, bumpTex };
  }

  function buildBeveledD6(THREE) {
    const h = 0.39;
    const r = 0.13;
    const totalHalf = h + r; // 0.52
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xf7f1e3,
      roughness: 0.22,
      metalness: 0.08,
    });

    // Seamless C1-continuous rounded-bevel cube: inner core + 8 corner spheres + 12 edge cylinders
    const core = new THREE.Mesh(new THREE.BoxGeometry(2 * h, 2 * h, 2 * h), bodyMat);
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    const cornerGeo = new THREE.SphereGeometry(r, 12, 10);
    [-h, h].forEach((sx) => {
      [-h, h].forEach((sy) => {
        [-h, h].forEach((sz) => {
          const sp = new THREE.Mesh(cornerGeo, bodyMat);
          sp.position.set(sx, sy, sz);
          sp.castShadow = true;
          group.add(sp);
        });
      });
    });

    const edgeGeo = new THREE.CylinderGeometry(r, r, 2 * h, 10);
    // 4 edges along Y
    [-h, h].forEach((sx) => {
      [-h, h].forEach((sz) => {
        const cy = new THREE.Mesh(edgeGeo, bodyMat);
        cy.position.set(sx, 0, sz);
        cy.castShadow = true;
        group.add(cy);
      });
    });
    // 4 edges along X
    [-h, h].forEach((sy) => {
      [-h, h].forEach((sz) => {
        const cx = new THREE.Mesh(edgeGeo, bodyMat);
        cx.rotation.z = Math.PI / 2;
        cx.position.set(0, sy, sz);
        cx.castShadow = true;
        group.add(cx);
      });
    });
    // 4 edges along Z
    [-h, h].forEach((sx) => {
      [-h, h].forEach((sy) => {
        const cz = new THREE.Mesh(edgeGeo, bodyMat);
        cz.rotation.x = Math.PI / 2;
        cz.position.set(sx, sy, 0);
        cz.castShadow = true;
        group.add(cz);
      });
    });

    // 6 crisp flat pip faces placed flush at +-(h + r)
    const faceGeo = new THREE.PlaneGeometry(2 * h, 2 * h);
    const d = totalHalf + 0.0008;
    const faceSpecs = [
      { val: 1, pos: [0, d, 0],  rot: [-Math.PI / 2, 0, 0], normal: new THREE.Vector3(0, 1, 0),  up: new THREE.Vector3(0, 0, -1) },
      { val: 6, pos: [0, -d, 0], rot: [Math.PI / 2, 0, 0],  normal: new THREE.Vector3(0, -1, 0), up: new THREE.Vector3(0, 0, 1) },
      { val: 2, pos: [0, 0, d],  rot: [0, 0, 0],            normal: new THREE.Vector3(0, 0, 1),  up: new THREE.Vector3(0, 1, 0) },
      { val: 5, pos: [0, 0, -d], rot: [0, Math.PI, 0],      normal: new THREE.Vector3(0, 0, -1), up: new THREE.Vector3(0, 1, 0) },
      { val: 3, pos: [d, 0, 0],  rot: [0, Math.PI / 2, 0],  normal: new THREE.Vector3(1, 0, 0),  up: new THREE.Vector3(0, 1, 0) },
      { val: 4, pos: [-d, 0, 0], rot: [0, -Math.PI / 2, 0], normal: new THREE.Vector3(-1, 0, 0), up: new THREE.Vector3(0, 1, 0) },
    ];

    const faces = {};
    faceSpecs.forEach((fs) => {
      const { colorTex, bumpTex } = makeD6FaceTextures(THREE, fs.val);
      const fMat = new THREE.MeshStandardMaterial({
        map: colorTex,
        bumpMap: bumpTex,
        bumpScale: 0.036,
        roughness: 0.24,
        metalness: 0.08,
      });
      const plate = new THREE.Mesh(faceGeo, fMat);
      plate.position.set(fs.pos[0], fs.pos[1], fs.pos[2]);
      plate.rotation.set(fs.rot[0], fs.rot[1], fs.rot[2]);
      plate.receiveShadow = true;
      group.add(plate);
      faces[fs.val] = { normal: fs.normal, up: fs.up };
    });

    return { group, yRest: totalHalf, faces };
  }

  function buildFacetedD20(THREE) {
    const radius = 0.76;
    let geo = new THREE.IcosahedronGeometry(radius, 0);
    if (geo.index) geo = geo.toNonIndexed();
    const posAttr = geo.getAttribute("position");
    const faceCount = Math.floor(posAttr.count / 3); // 20 equilateral faces

    const atlasW = 1280;
    const atlasH = 1024;
    const cellSz = 256;
    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = atlasW; colorCanvas.height = atlasH;
    const ctx = colorCanvas.getContext("2d");
    ctx.fillStyle = "#180a12";
    ctx.fillRect(0, 0, atlasW, atlasH);

    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = atlasW; bumpCanvas.height = atlasH;
    const bctx = bumpCanvas.getContext("2d");
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, atlasW, atlasH);

    const uvArr = new Float32Array(posAttr.count * 2);
    const faces = {};
    let inRadius = radius * 0.79465;

    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const center = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const N = new THREE.Vector3();
    const V = new THREE.Vector3();
    const U = new THREE.Vector3();
    const tmp = new THREE.Vector3();

    for (let f = 0; f < faceCount; f++) {
      const i0 = f * 3;
      a.fromBufferAttribute(posAttr, i0);
      b.fromBufferAttribute(posAttr, i0 + 1);
      c.fromBufferAttribute(posAttr, i0 + 2);

      center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
      e1.subVectors(b, a);
      e2.subVectors(c, a);
      N.crossVectors(e1, e2).normalize();
      if (N.dot(center) < 0) N.negate();
      if (f === 0) inRadius = Math.abs(center.dot(N));

      V.subVectors(a, center).normalize();
      U.crossVectors(V, N).normalize();
      const triR = Math.max(0.001, a.distanceTo(center));

      const num = f + 1;
      faces[num] = { normal: N.clone(), up: V.clone() };

      const col = f % 5;
      const row = Math.floor(f / 5);
      const px = col * cellSz + 128;
      const py = row * cellSz + 148;
      const scalePx = 108;

      const pts = [a, b, c].map((pt, vi) => {
        tmp.subVectors(pt, center);
        const dx = tmp.dot(U) / triR;
        const dy = tmp.dot(V) / triR;
        const vx = px + dx * scalePx;
        const vy = py - dy * scalePx;
        uvArr[(i0 + vi) * 2] = vx / atlasW;
        uvArr[(i0 + vi) * 2 + 1] = 1 - vy / atlasH;
        return [vx, vy];
      });

      // Expanded triangle background (bleed prevents seam artifacts)
      const bleedPts = pts.map(([vx, vy]) => [px + (vx - px) * 1.15, py + (vy - py) * 1.15]);
      const grad = ctx.createRadialGradient(px, py - 14, 10, px, py, 118);
      if (num === 20) {
        grad.addColorStop(0, "#7c1d32");
        grad.addColorStop(0.6, "#3a0e1d");
        grad.addColorStop(1, "#18070f");
      } else {
        grad.addColorStop(0, "#4a152a");
        grad.addColorStop(0.62, "#220c1a");
        grad.addColorStop(1, "#0f0710");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bleedPts[0][0], bleedPts[0][1]);
      ctx.lineTo(bleedPts[1][0], bleedPts[1][1]);
      ctx.lineTo(bleedPts[2][0], bleedPts[2][1]);
      ctx.closePath();
      ctx.fill();

      // Inner gold triangular facet trim
      const innerPts = pts.map(([vx, vy]) => [px + (vx - px) * 0.85, py + (vy - py) * 0.85]);
      ctx.strokeStyle = num === 20 ? "#fde047" : "rgba(245, 208, 97, 0.78)";
      ctx.lineWidth = num === 20 ? 5.5 : 4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(innerPts[0][0], innerPts[0][1]);
      ctx.lineTo(innerPts[1][0], innerPts[1][1]);
      ctx.lineTo(innerPts[2][0], innerPts[2][1]);
      ctx.closePath();
      ctx.stroke();

      // Engraved gold numeral (upright, razor-sharp, underlined for 6 & 9!)
      ctx.save();
      ctx.font = num >= 10 ? "900 58px system-ui, sans-serif" : "900 66px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#09040a";
      ctx.strokeText(String(num), px, py + 2);
      const tGrad = ctx.createLinearGradient(px, py - 28, px, py + 32);
      tGrad.addColorStop(0, "#fff8d6");
      tGrad.addColorStop(0.5, "#f6d365");
      tGrad.addColorStop(1, "#c89624");
      ctx.fillStyle = tGrad;
      ctx.fillText(String(num), px, py + 2);
      if (num === 6 || num === 9) {
        ctx.fillStyle = "#f6d365";
        ctx.fillRect(px - 18, py + 32, 36, 5);
      }
      ctx.restore();

      // Bump map: bright bevel trim + recessed dark numeral
      bctx.strokeStyle = "#e8e8e8";
      bctx.lineWidth = 5;
      bctx.beginPath();
      bctx.moveTo(innerPts[0][0], innerPts[0][1]);
      bctx.lineTo(innerPts[1][0], innerPts[1][1]);
      bctx.lineTo(innerPts[2][0], innerPts[2][1]);
      bctx.closePath();
      bctx.stroke();

      bctx.font = num >= 10 ? "900 58px system-ui, sans-serif" : "900 66px system-ui, sans-serif";
      bctx.textAlign = "center";
      bctx.textBaseline = "middle";
      bctx.fillStyle = "#181818";
      bctx.fillText(String(num), px, py + 2);
      if (num === 6 || num === 9) {
        bctx.fillRect(px - 18, py + 32, 36, 5);
      }
    }

    geo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
    geo.computeVertexNormals();

    const colorTex = new THREE.CanvasTexture(colorCanvas);
    colorTex.anisotropy = 4;
    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.anisotropy = 4;

    const mat = new THREE.MeshStandardMaterial({
      map: colorTex,
      bumpMap: bumpTex,
      bumpScale: 0.032,
      metalness: 0.48,
      roughness: 0.26,
      flatShading: true,
    });

    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Crisp gleaming golden edges along all 30 icosahedron ribs
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 1),
      new THREE.LineBasicMaterial({ color: 0xf6d365, transparent: true, opacity: 0.92 })
    );
    edges.scale.setScalar(1.003);
    group.add(edges);

    return { group, yRest: inRadius, faces };
  }

  function disposeObj3D(obj) {
    if (!obj) return;
    obj.traverse?.((o) => {
      o.geometry?.dispose?.();
      if (Array.isArray(o.material)) o.material.forEach((m) => { m.map?.dispose?.(); m.bumpMap?.dispose?.(); m.dispose?.(); });
      else if (o.material) { o.material.map?.dispose?.(); o.material.bumpMap?.dispose?.(); o.material.dispose?.(); }
    });
  }

  function createDiceController(THREE, scene, vp, opts) {
    const landX = opts.landX ?? 2.35;
    const landZ = opts.landZ ?? -0.80;
    const startX = opts.startX ?? -0.85;
    const startZ = opts.startZ ?? -2.55;
    const tableY = opts.tableY ?? 0;
    const focusCam = opts.focusCam || null;
    const onEvent = opts.onEvent || null;

    const diceLayer = new THREE.Group();
    scene.add(diceLayer);

    // Floating sleek result banner inside the 3D viewport HUD
    const badge = document.createElement("div");
    badge.style.cssText =
      "position:absolute;top:46px;left:50%;transform:translateX(-50%) scale(0.86);opacity:0;" +
      "transition:opacity 0.28s ease, transform 0.34s cubic-bezier(0.22,1,0.36,1);" +
      "pointer-events:none;z-index:8;text-align:center;padding:8px 16px;border-radius:14px;" +
      "background:rgba(10,12,20,0.90);border:1.5px solid rgba(246,211,101,0.85);" +
      "box-shadow:0 8px 26px rgba(0,0,0,0.65);backdrop-filter:blur(8px);max-width:88%;";
    vp.hud.appendChild(badge);

    let lastDiceTs = 0;
    let activeRoll = null;
    let shockwaves = [];
    let userTookCamera = false;

    function notifyUserTouch() {
      userTookCamera = true;
    }

    function spawnShockwave(x, z, strength) {
      const geo = new THREE.RingGeometry(0.22, 0.36, 36);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.85 * strength,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, tableY + 0.018, z);
      diceLayer.add(mesh);
      shockwaves.push({ mesh, age: 0, dur: 0.48, strength });
    }

    function clearActiveRoll() {
      if (activeRoll) {
        if (activeRoll.dieGroup) {
          diceLayer.remove(activeRoll.dieGroup);
          disposeObj3D(activeRoll.dieGroup);
        }
        if (activeRoll.haloRing) {
          diceLayer.remove(activeRoll.haloRing);
          disposeObj3D(activeRoll.haloRing);
        }
        activeRoll = null;
      }
      badge.style.opacity = "0";
      badge.style.transform = "translateX(-50%) scale(0.86)";
    }

    function triggerRoll(ev) {
      if (!ev || !ev.ts) return;
      const ts = Number(ev.ts);
      if (ts === lastDiceTs) return;
      lastDiceTs = ts;

      clearActiveRoll();
      userTookCamera = false;

      const sides = Number(ev.sides) === 20 ? 20 : 6;
      const result = Math.max(1, Math.min(sides, Number(ev.result) || 1));
      const built = sides === 20 ? buildFacetedD20(THREE) : buildBeveledD6(THREE);
      const dieGroup = built.group;
      const yRest = tableY + built.yRest;
      const faceInfo = built.faces[result] || built.faces[1];
      const subtleYaw = (Math.random() - 0.5) * 0.24;
      const targetQuat = alignFaceToCameraTop(THREE, faceInfo.normal, faceInfo.up, subtleYaw);

      // Start with dramatic angled orientation high above the table
      dieGroup.position.set(startX, yRest + 5.7, startZ);
      dieGroup.quaternion.setFromEuler(
        new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)
      );
      diceLayer.add(dieGroup);

      // Tactical golden landing spotlight ring right on the steel surface
      const haloRing = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.88, 40),
        new THREE.MeshBasicMaterial({
          color: 0xf6d365,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      haloRing.rotation.x = -Math.PI / 2;
      haloRing.position.set(landX, tableY + 0.014, landZ);
      diceLayer.add(haloRing);

      // Save camera so we can glide smoothly back when roll completes (if user didn't grab camera)
      const savedCam = {
        theta: vp.camState.targetTheta,
        phi: vp.camState.targetPhi,
        radius: vp.camState.targetRadius,
        panX: vp.camState.targetPanX,
        panZ: vp.camState.targetPanZ,
      };
      if (focusCam) {
        vp.camState.targetPanX = focusCam.panX;
        vp.camState.targetPanZ = focusCam.panZ;
        vp.camState.targetRadius = focusCam.radius;
        vp.camState.targetPhi = focusCam.phi;
        vp.camState.targetTheta = focusCam.theta;
      }

      const safeExiled = String(ev.exiledName || "?").replace(/[<>&"]/g, "");
      badge.innerHTML =
        `<div style="font-size:10px;font-weight:900;color:#fde047;letter-spacing:1.1px;">🎲 3D КУБИК D${sides} • ЖРЕБИЙ</div>` +
        `<div style="font-size:19px;font-weight:900;color:#ffffff;margin-top:2px;">ВЫПАЛО: ${result}</div>` +
        (ev.exiledName
          ? `<div style="font-size:12.5px;font-weight:800;color:#fca5a5;margin-top:2px;">❌ Выбывает: ${safeExiled}</div>`
          : "");
      badge.style.opacity = "0";
      badge.style.transform = "translateX(-50%) scale(0.86)";

      activeRoll = {
        ev,
        sides,
        result,
        dieGroup,
        haloRing,
        yRest,
        y: yRest + 5.7,
        vy: 1.4,
        gravity: 36.0,
        restitution: 0.49,
        bounces: 0,
        elapsed: 0,
        settleDuration: 1.62,
        phase: "falling", // "falling" | "settled" | "fading"
        settledAt: 0,
        targetQuat,
        qLockStart: null,
        lockStartTime: 0,
        lockDur: 0.52,
        angVel: new THREE.Vector3(
          (Math.random() > 0.5 ? 1 : -1) * (10.5 + Math.random() * 4.5),
          (Math.random() > 0.5 ? 1 : -1) * (8.5 + Math.random() * 4.0),
          (Math.random() > 0.5 ? 1 : -1) * (11.0 + Math.random() * 4.5)
        ),
        savedCam,
        restoredCam: false,
      };
    }

    const tmpAxis = new THREE.Vector3();
    const tmpDQ = new THREE.Quaternion();
    const tmpQ = new THREE.Quaternion();
    const rockQ = new THREE.Quaternion();

    function step(dt) {
      // Animate expanding impact shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.age += dt;
        const p = Math.min(1, sw.age / sw.dur);
        const s = 1 + p * (3.6 * sw.strength);
        sw.mesh.scale.set(s, s, 1);
        sw.mesh.material.opacity = (1 - p) * (1 - p) * 0.85 * sw.strength;
        if (p >= 1) {
          diceLayer.remove(sw.mesh);
          disposeObj3D(sw.mesh);
          shockwaves.splice(i, 1);
        }
      }

      if (!activeRoll) return;
      const r = activeRoll;
      r.elapsed += dt;

      if (r.phase === "falling") {
        // Ballistic gravity + bounces on steel surface
        r.vy -= r.gravity * dt;
        r.y += r.vy * dt;

        if (r.y <= r.yRest) {
          r.y = r.yRest;
          if (Math.abs(r.vy) > 2.2 && r.bounces < 3) {
            r.bounces += 1;
            r.vy = Math.abs(r.vy) * r.restitution;
            // Deflect spin naturally on each steel hit
            r.angVel.multiplyScalar(0.58);
            r.angVel.x += (Math.random() - 0.5) * 3.0;
            r.angVel.z += (Math.random() - 0.5) * 3.0;

            const uCur = Math.min(1, r.elapsed / r.settleDuration);
            const easeCur = 1 - Math.pow(1 - uCur, 2.6);
            const curX = startX + (landX - startX) * easeCur;
            const curZ = startZ + (landZ - startZ) * easeCur;
            spawnShockwave(curX, curZ, r.bounces === 1 ? 1.0 : r.bounces === 2 ? 0.68 : 0.42);
            onEvent?.({ kind: "diceBounce", bounce: r.bounces, sides: r.sides });

            // On Bounce #2, begin smooth quaternion roll-in toward exact target face!
            if (r.bounces === 2 && !r.qLockStart) {
              r.qLockStart = r.dieGroup.quaternion.clone();
              r.lockStartTime = r.elapsed;
              r.lockDur = Math.max(0.38, r.settleDuration - r.elapsed + 0.08);
            }
          } else {
            r.vy = 0;
          }
        }

        // Smooth horizontal slide onto open steel landing arena
        const u = Math.min(1, r.elapsed / r.settleDuration);
        const easeHoriz = 1 - Math.pow(1 - u, 2.6);
        const px = startX + (landX - startX) * easeHoriz;
        const pz = startZ + (landZ - startZ) * easeHoriz;
        r.dieGroup.position.set(px, r.y, pz);

        // Pulse landing halo in smoothly
        r.haloRing.material.opacity = Math.min(0.75, r.elapsed * 0.9);
        const hScale = 1 + Math.sin(r.elapsed * 6) * 0.04;
        r.haloRing.scale.set(hScale, hScale, 1);

        // 3D tumbling -> smooth slerp settle into exact rolled face
        if (!r.qLockStart && r.elapsed >= r.settleDuration * 0.62) {
          r.qLockStart = r.dieGroup.quaternion.clone();
          r.lockStartTime = r.elapsed;
          r.lockDur = Math.max(0.36, r.settleDuration - r.elapsed + 0.06);
        }

        if (r.qLockStart) {
          const lp = Math.min(1, (r.elapsed - r.lockStartTime) / Math.max(0.05, r.lockDur));
          const easeLock = 1 - Math.pow(1 - lp, 3);
          tmpQ.copy(r.qLockStart).slerp(r.targetQuat, easeLock);
          // Subtle physical rocking micro-settle right before locking flat
          const rock = Math.sin(lp * Math.PI * 2.5) * (1 - lp) * 0.14;
          rockQ.setFromEuler(new THREE.Euler(rock, 0, -rock * 0.7));
          r.dieGroup.quaternion.copy(tmpQ).multiply(rockQ);
        } else {
          const speed = r.angVel.length();
          if (speed > 0.001) {
            tmpAxis.copy(r.angVel).divideScalar(speed);
            tmpDQ.setFromAxisAngle(tmpAxis, speed * dt);
            r.dieGroup.quaternion.premultiply(tmpDQ);
          }
        }

        // Check settle completion
        if (r.elapsed >= r.settleDuration + 0.08 && r.y <= r.yRest + 0.01 && Math.abs(r.vy) < 0.1) {
          r.phase = "settled";
          r.settledAt = r.elapsed;
          r.dieGroup.position.set(landX, r.yRest, landZ);
          r.dieGroup.quaternion.copy(r.targetQuat);
          spawnShockwave(landX, landZ, 0.82);
          badge.style.opacity = "1";
          badge.style.transform = "translateX(-50%) scale(1)";
          onEvent?.({ kind: "diceSettled", result: r.result, sides: r.sides });
        }
      } else if (r.phase === "settled") {
        const hold = r.elapsed - r.settledAt;
        // Subtle gleaming halo pulse beneath the settled 3D die
        r.haloRing.material.opacity = 0.55 + Math.sin(hold * 4.5) * 0.22;
        const hScale = 1.02 + Math.sin(hold * 4.5) * 0.05;
        r.haloRing.scale.set(hScale, hScale, 1);

        if (hold >= (opts.holdSeconds ?? 2.85)) {
          r.phase = "fading";
          r.fadeStart = r.elapsed;
          badge.style.opacity = "0";
          badge.style.transform = "translateX(-50%) scale(0.9)";
          if (focusCam && !userTookCamera && !r.restoredCam) {
            r.restoredCam = true;
            vp.camState.targetTheta = r.savedCam.theta;
            vp.camState.targetPhi = r.savedCam.phi;
            vp.camState.targetRadius = r.savedCam.radius;
            vp.camState.targetPanX = r.savedCam.panX;
            vp.camState.targetPanZ = r.savedCam.panZ;
          }
        }
      } else if (r.phase === "fading") {
        const fp = Math.min(1, (r.elapsed - r.fadeStart) / 0.45);
        const s = Math.max(0.01, 1 - fp * fp);
        r.dieGroup.scale.setScalar(s);
        r.dieGroup.position.y = tableY + (r.yRest - tableY) * s;
        r.haloRing.material.opacity = (1 - fp) * 0.5;
        if (fp >= 1) {
          clearActiveRoll();
          onEvent?.({ kind: "diceDone" });
        }
      }
    }

    return {
      triggerRoll,
      step,
      notifyUserTouch,
      dispose: () => {
        clearActiveRoll();
        shockwaves.forEach((sw) => { diceLayer.remove(sw.mesh); disposeObj3D(sw.mesh); });
        shockwaves = [];
      },
    };
  }

  // =========================================================================
  // SCENE 1: BUNKER 3D TABLE WITH SEATED PLAYERS (AVATARS ON HEADS!)
  //          & INDIVIDUAL OPEN TRAIT CARDS ON TABLE IN FRONT OF EACH PLAYER
  //          & REAL-TIME 3D PHYSICS TIE-BREAKER DICE (D6 / D20) ON THE TABLE
  // =========================================================================
  function mountBunkerTable3D(container, initialData, onInteract) {
    const THREE = global.THREE;
    let diceCtrl = null;
    const vp = createTabletopViewport(container, {
      bgColor: 0x0d1016,
      defaultHeight: 410,
      defaultTheta: 0,
      defaultPhi: 0.42,
      topPhi: 0.035,
      maxPhi: 1.02, // Never go under the table!
      defaultRadius: 19.5,
      topRadius: 18.8,
      minRadius: 5.0,
      maxRadius: 34,
      panLimitX: 8.5,
      panLimitZ: 7.0,
      onTap: (payload) => onInteract?.(payload),
      onUserInteract: () => diceCtrl?.notifyUserTouch?.(),
    });
    if (!vp) return null;

    const { scene, clickables } = vp;

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.72));
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    keyLight.position.set(7, 18, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.48);
    rimLight.position.set(-10, 8, -9);
    scene.add(rimLight);

    // Industrial concrete bunker floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 54),
      new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.92, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.8;
    floor.receiveShadow = true;
    scene.add(floor);

    // Tabletop procedural radar steel surface
    const topCanvas = document.createElement("canvas");
    topCanvas.width = 1024; topCanvas.height = 680;
    const tctx = topCanvas.getContext("2d");
    const bgGrad = tctx.createRadialGradient(512, 340, 40, 512, 340, 540);
    bgGrad.addColorStop(0, "#1d2730");
    bgGrad.addColorStop(0.65, "#151b23");
    bgGrad.addColorStop(1, "#0f131a");
    tctx.fillStyle = bgGrad;
    tctx.fillRect(0, 0, 1024, 680);
    tctx.strokeStyle = "rgba(245, 158, 11, 0.09)";
    tctx.lineWidth = 1.5;
    for (let x = 0; x <= 1024; x += 48) { tctx.beginPath(); tctx.moveTo(x, 0); tctx.lineTo(x, 680); tctx.stroke(); }
    for (let y = 0; y <= 680; y += 48) { tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(1024, y); tctx.stroke(); }
    tctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
    tctx.lineWidth = 3;
    [110, 210, 300].forEach((r) => { tctx.beginPath(); tctx.arc(512, 340, r, 0, Math.PI * 2); tctx.stroke(); });
    tctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
    tctx.lineWidth = 8;
    tctx.strokeRect(18, 18, 988, 644);
    const topTex = new THREE.CanvasTexture(topCanvas);
    topTex.anisotropy = 4;

    const tableW = 12.6, tableD = 8.4, slabH = 0.44;
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x333a47, metalness: 0.72, roughness: 0.34 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x202530, metalness: 0.78, roughness: 0.42 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
    steelMat.userData = { sharedStatic: true };
    darkSteelMat.userData = { sharedStatic: true };
    brassMat.userData = { sharedStatic: true };
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.9 });

    const tableGroup = new THREE.Group();
    scene.add(tableGroup);

    const tabletop = new THREE.Mesh(
      new THREE.BoxGeometry(tableW, slabH, tableD),
      [steelMat, steelMat, new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42, metalness: 0.22 }), darkSteelMat, steelMat, steelMat]
    );
    tabletop.position.y = -slabH / 2;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    tableGroup.add(tabletop);

    // Steel rim rails + 4 legs + crossbars (visible from angled 3D view!)
    const apron = new THREE.Mesh(new THREE.BoxGeometry(tableW - 1.2, 0.36, tableD - 1.2), darkSteelMat);
    apron.position.y = -slabH - 0.18;
    tableGroup.add(apron);

    const legH = 3.35;
    [
      [-tableW / 2 + 0.9, -tableD / 2 + 0.85],
      [tableW / 2 - 0.9, -tableD / 2 + 0.85],
      [-tableW / 2 + 0.9, tableD / 2 - 0.85],
      [tableW / 2 - 0.9, tableD / 2 - 0.85],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, legH, 0.42), steelMat);
      leg.position.set(lx, -slabH - legH / 2, lz);
      leg.castShadow = true;
      tableGroup.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 14), rubberMat);
      foot.position.set(lx, -3.8 + 0.07, lz);
      tableGroup.add(foot);
    });
    const centerCross = new THREE.Mesh(new THREE.BoxGeometry(tableW - 1.8, 0.22, 0.26), steelMat);
    centerCross.position.set(0, -2.95, 0);
    tableGroup.add(centerCross);

    const dynGroup = new THREE.Group();
    scene.add(dynGroup);
    const pulsingMeshes = [];
    const loadedAvatarCache = new Map(); // url -> HTMLImageElement
    let bunkerStateGen = 0;
    let bunkerDisposed = false;

    // Real-time 3D tie-breaker dice (D6 & D20) dropping right onto the open steel surface!
    diceCtrl = createDiceController(THREE, scene, vp, {
      startX: -0.95,
      startZ: -2.6,
      landX: 2.38,
      landZ: -0.82,
      tableY: 0,
      holdSeconds: 2.85,
      focusCam: { panX: 2.15, panZ: -0.78, radius: 6.9, phi: 0.42, theta: 0.10 },
      onEvent: (ev) => onInteract?.(ev),
    });

    function makeCenterCardTexture(opts) {
      const c = document.createElement("canvas");
      c.width = 320; c.height = 220;
      const ctx = c.getContext("2d");
      const g = ctx.createLinearGradient(0, 0, 320, 220);
      g.addColorStop(0, opts.bg1);
      g.addColorStop(1, opts.bg2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 320, 220);
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 310, 210);
      ctx.fillStyle = opts.badgeBg;
      ctx.fillRect(10, 10, 300, 36);
      ctx.fillStyle = opts.badgeFg || "#ffffff";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(opts.badge, 160, 35);
      ctx.font = "46px system-ui, sans-serif";
      ctx.fillText(opts.emoji || "☢️", 160, 100);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 22px system-ui, sans-serif";
      wrapCanvasText(ctx, opts.title, 160, 142, 282, 26, 2);
      if (opts.sub) {
        ctx.fillStyle = opts.subColor || "#fde047";
        ctx.font = "700 15px system-ui, sans-serif";
        ctx.fillText(opts.sub, 160, 200);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    // Individual Open Trait Card texture (EXACT style of hand cards: colored header strip + emoji + title!)
    function makeIndividualTraitCardTexture(card) {
      const st = BUNKER_SLOT_STYLES[card.slot] || BUNKER_SLOT_STYLES.fact;
      const c = document.createElement("canvas");
      c.width = 200; c.height = 250;
      const ctx = c.getContext("2d");
      ctx.fillStyle = st.bg;
      ctx.fillRect(0, 0, 200, 250);
      // Colored top header bar
      ctx.fillStyle = st.color;
      ctx.fillRect(0, 0, 200, 44);
      ctx.fillStyle = "#111827";
      ctx.font = "900 19px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText((card.label || st.label).toUpperCase().slice(0, 12), 100, 30);
      // Outer colored border
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 192, 242);
      // Big Emoji
      ctx.font = "54px system-ui, sans-serif";
      ctx.fillText(card.emoji || st.emoji, 100, 114);
      // Card Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 22px system-ui, sans-serif";
      wrapCanvasText(ctx, card.title || "", 100, 160, 174, 26, 3);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    // Circular Avatar Head texture (loads real player avatar image onto the 3D head!)
    function makeAvatarHeadTexture(p, isTurn, isWinner, gen) {
      const c = document.createElement("canvas");
      c.width = 256; c.height = 256;
      const ctx = c.getContext("2d");
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;

      const draw = (img) => {
        if (bunkerDisposed || gen !== bunkerStateGen) return;
        ctx.clearRect(0, 0, 256, 256);
        ctx.save();
        ctx.beginPath();
        ctx.arc(128, 128, 118, 0, Math.PI * 2);
        ctx.clip();
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, 10, 10, 236, 236);
        } else {
          ctx.fillStyle = p.alive ? "#1e293b" : "#271a1c";
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = "#fde047";
          ctx.font = "900 96px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(p.name || "?").slice(0, 1).toUpperCase(), 128, 134);
        }
        if (!p.alive) {
          // Grayscale dark veil + bold red X for exiled players!
          ctx.fillStyle = "rgba(15, 15, 20, 0.62)";
          ctx.fillRect(0, 0, 256, 256);
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 22;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(58, 58); ctx.lineTo(198, 198);
          ctx.moveTo(198, 58); ctx.lineTo(58, 198);
          ctx.stroke();
        }
        ctx.restore();
        // Colored ring border
        ctx.strokeStyle = isWinner ? "#facc15" : !p.alive ? "#dc2626" : isTurn ? "#22c55e" : "#e2e8f0";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(128, 128, 116, 0, Math.PI * 2);
        ctx.stroke();
        tex.needsUpdate = true;
      };

      draw(null);
      if (p.avatarUrl) {
        const cached = loadedAvatarCache.get(p.avatarUrl);
        if (cached && cached.complete) {
          draw(cached);
        } else {
          const im = new Image();
          if (/^https?:\/\//i.test(p.avatarUrl)) {
            im.crossOrigin = "anonymous";
          }
          im.onload = () => { loadedAvatarCache.set(p.avatarUrl, im); draw(im); };
          im.src = p.avatarUrl;
        }
      }
      return tex;
    }

    function makeNameplateTexture(name, isTurn, isWinner, alive, reaction) {
      const c = document.createElement("canvas");
      c.width = 280; c.height = 84;
      const ctx = c.getContext("2d");
      ctx.fillStyle = !alive ? "rgba(40,12,16,0.88)" : isTurn ? "rgba(16,64,34,0.92)" : "rgba(14,18,28,0.86)";
      ctx.beginPath();
      ctx.roundRect(8, 22, 264, 52, 16);
      ctx.fill();
      ctx.strokeStyle = isWinner ? "#facc15" : !alive ? "#ef4444" : isTurn ? "#22c55e" : "#d4af37";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = !alive ? "#fca5a5" : isWinner ? "#fde047" : "#ffffff";
      ctx.font = "900 24px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const prefix = isWinner ? "👑 " : !alive ? "✕ " : isTurn ? "▶ " : "";
      ctx.fillText((prefix + (name || "Игрок")).slice(0, 15), 140, 48);
      if (reaction) {
        ctx.font = "34px system-ui, sans-serif";
        ctx.fillText(reaction, 246, 22);
      }
      return new THREE.CanvasTexture(c);
    }

    function makeNameplateSprite(name, isTurn, isWinner, alive, reaction) {
      const tex = makeNameplateTexture(name, isTurn, isWinner, alive, reaction);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      sp.scale.set(2.05, 0.62, 1);
      return sp;
    }

    const nameplateMap = new Map();

    function updateReactions(reactionsById) {
      const map = reactionsById || {};
      nameplateMap.forEach((entry, pid) => {
        const nextReact = String(map[pid] || "");
        if (entry.reaction === nextReact) return;
        entry.reaction = nextReact;
        const oldMap = entry.sp.material?.map;
        const newTex = makeNameplateTexture(entry.name, entry.isTurn, entry.isWin, entry.alive, nextReact);
        entry.sp.material.map = newTex;
        entry.sp.material.needsUpdate = true;
        oldMap?.dispose?.();
      });
    }

    function updateState(data) {
      bunkerStateGen += 1;
      const curGen = bunkerStateGen;
      nameplateMap.clear();
      while (dynGroup.children.length > 0) {
        const ch = dynGroup.children.pop();
        ch.traverse?.((o) => {
          o.geometry?.dispose?.();
          const disposeMat = (m) => {
            if (!m || m.userData?.sharedStatic) return;
            m.map?.dispose?.();
            m.bumpMap?.dispose?.();
            m.dispose?.();
          };
          if (Array.isArray(o.material)) o.material.forEach(disposeMat);
          else if (o.material) disposeMat(o.material);
        });
      }
      clickables.length = 0;
      pulsingMeshes.length = 0;
      if (!data) return;

      const cardSideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });

      // 1. Center Catastrophe 3D Card
      const catOpen = !!data.catastropheRevealed;
      const catTex = makeCenterCardTexture({
        bg1: catOpen ? "#521318" : "#2c1115",
        bg2: "#1a0a0d",
        border: data.canRevealCat ? "#facc15" : "#ef4444",
        badgeBg: "#dc2626",
        badge: "☢️ КАТАСТРОФА",
        emoji: catOpen ? (data.catastrophe?.emoji || "☄️") : "🔒",
        title: catOpen ? (data.catastrophe?.title || "Катастрофа") : "Скрытая катастрофа",
        sub: data.canRevealCat ? "НАЖМИ, ЧТОБЫ ОТКРЫТЬ" : (catOpen ? "Нажми для описания" : "Открывает ведущий"),
      });
      const catMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.07, 1.65),
        [cardSideMat, cardSideMat, new THREE.MeshStandardMaterial({ map: catTex, roughness: 0.35 }), cardSideMat, cardSideMat, cardSideMat]
      );
      catMesh.position.set(0, 0.04, -0.78);
      catMesh.castShadow = true;
      catMesh.userData.tapPayload = { kind: "catastrophe" };
      dynGroup.add(catMesh);
      clickables.push(catMesh);
      if (data.canRevealCat) pulsingMeshes.push(catMesh);

      // 2. 5 Bunker Facility 3D Cards in neat center row
      const facs = data.bunkerCards || [];
      for (let i = 0; i < 5; i++) {
        const fc = facs[i];
        const revealed = !!fc?.revealed;
        const canOpen = !!data.canRevealFacilityIdx && data.canRevealFacilityIdx === i + 1;
        const isBad = fc?.tone === "bad";
        const tex = makeCenterCardTexture({
          bg1: revealed ? (isBad ? "#3d161b" : "#123226") : "#191c26",
          bg2: "#0d0f16",
          border: canOpen ? "#facc15" : revealed ? (isBad ? "#ef4444" : "#22c55e") : "#475569",
          badgeBg: canOpen ? "#eab308" : revealed ? (isBad ? "#b91c1c" : "#15803d") : "#334155",
          badgeFg: canOpen ? "#111827" : "#ffffff",
          badge: `БУНКЕР #${i + 1}`,
          emoji: revealed ? (fc.emoji || "🏗️") : (canOpen ? "✨" : "🔒"),
          title: revealed ? (fc.title || "") : (canOpen ? "Открыть!" : `Раунд ${i + 1}`),
          sub: revealed ? "Подробнее" : "",
        });
        const fMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.18, 0.055, 0.88),
          [cardSideMat, cardSideMat, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }), cardSideMat, cardSideMat, cardSideMat]
        );
        fMesh.position.set((i - 2) * 1.28, 0.035, 0.65);
        fMesh.castShadow = true;
        fMesh.userData.tapPayload = { kind: "facility", index: i };
        dynGroup.add(fMesh);
        clickables.push(fMesh);
        if (canOpen) pulsingMeshes.push(fMesh);
      }

      // 3. SEATED 3D PLAYERS AROUND THE TABLE (Avatars on Heads!) + INDIVIDUAL OPEN TRAIT CARDS ON TABLE!
      const plist = data.players || [];
      const n = plist.length;
      const stoolMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.6, roughness: 0.45 });

      plist.forEach((p, idx) => {
        // Place players cleanly around the 4 sides OUTSIDE the table perimeter
        const angle = (idx / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const rx = tableW / 2 + 1.05;
        const rz = tableD / 2 + 1.05;
        const sx = Math.abs(cosA) > 0.001 ? rx / Math.abs(cosA) : 999;
        const sz = Math.abs(sinA) > 0.001 ? rz / Math.abs(sinA) : 999;
        const t = Math.min(sx, sz);
        const px = cosA * t;
        const pz = sinA * t;

        const isTurn = data.activeTurnId === p.id;
        const isWin = !!(data.isFinished && data.survived && p.alive);
        const seatGroup = new THREE.Group();
        seatGroup.position.set(px, 0, pz);
        seatGroup.lookAt(0, 0, 0); // Face inward toward table center!

        // 3D Bunker Chair / Stool beneath player
        const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.45, 0.14, 16), stoolMat);
        stoolSeat.position.set(0, -1.65, -0.1);
        stoolSeat.castShadow = true;
        seatGroup.add(stoolSeat);
        const stoolPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.1, 10), darkSteelMat);
        stoolPost.position.set(0, -2.75, -0.1);
        seatGroup.add(stoolPost);

        // Seated 3D Torso & Shoulders
        const suitHex = p.alive ? JUMP_COLORS[idx % JUMP_COLORS.length] : 0x3f3f46;
        const bodyMat = new THREE.MeshStandardMaterial({ color: suitHex, roughness: 0.55, metalness: 0.12 });
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 1.35, 16), bodyMat);
        torso.position.set(0, -0.92, -0.05);
        torso.castShadow = true;
        torso.userData.tapPayload = { kind: "player", id: p.id };
        seatGroup.add(torso);
        clickables.push(torso);

        // Arms resting forward toward table edge
        [-0.44, 0.44].forEach((ax) => {
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.85, 10), bodyMat);
          arm.rotation.x = Math.PI * 0.36;
          arm.position.set(ax, -0.58, 0.34);
          arm.castShadow = true;
          seatGroup.add(arm);
        });

        // 3D Head Sphere + Player's REAL Avatar Medallion attached cleanly to the head!
        const headSphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.52, 20, 16),
          new THREE.MeshStandardMaterial({ color: p.alive ? 0x1e293b : 0x271a1c, roughness: 0.4 })
        );
        headSphere.position.set(0, 0.25, 0);
        headSphere.castShadow = true;
        headSphere.userData.tapPayload = { kind: "player", id: p.id };
        seatGroup.add(headSphere);
        clickables.push(headSphere);

        // Real Avatar Billboard Sprite centered right on the 3D head (always faces camera clearly!)
        const avTex = makeAvatarHeadTexture(p, isTurn, isWin, curGen);
        const avSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: avTex, transparent: true }));
        avSprite.position.set(0, 0.30, 0);
        avSprite.scale.set(1.16, 1.16, 1);
        avSprite.userData.tapPayload = { kind: "player", id: p.id };
        seatGroup.add(avSprite);
        clickables.push(avSprite);

        // Nameplate Sprite above head
        const nameSp = makeNameplateSprite(p.name, isTurn, isWin, p.alive, p.reaction);
        nameSp.position.set(0, 1.24, 0);
        seatGroup.add(nameSp);
        nameplateMap.set(p.id, { sp: nameSp, name: p.name, isTurn, isWin, alive: p.alive, reaction: String(p.reaction || "") });

        if (isWin) {
          const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), brassMat);
          crown.position.set(0, 1.72, 0);
          seatGroup.add(crown);
          pulsingMeshes.push(crown);
        }

        // INDIVIDUAL OPEN TRAIT CARDS lying flat ON THE TABLE right in front of this player!
        // Unopened cards are NOT rendered at all!
        const openCards = p.openCards || [];
        if (openCards.length > 0) {
          const dense = n >= 8;
          const cardW = dense ? 0.56 : 0.68;
          const cardD = dense ? 0.72 : 0.86;
          const gapX = dense ? 0.60 : 0.74;
          const gapZ = dense ? 0.78 : 0.92;
          const perRow = Math.min(4, openCards.length);
          openCards.forEach((oc, ci) => {
            const row = Math.floor(ci / 4);
            const col = ci % 4;
            const rowCount = row === 0 ? perRow : Math.min(4, openCards.length - row * 4);
            const cx = (col - (rowCount - 1) / 2) * gapX;
            // z > 0 in seatGroup local space points INWARD onto the table surface!
            const cz = (dense ? 1.48 : 1.62) + row * gapZ;
            const cTex = makeIndividualTraitCardTexture(oc);
            const cMesh = new THREE.Mesh(
              new THREE.BoxGeometry(cardW, 0.045, cardD),
              [cardSideMat, cardSideMat, new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.35 }), cardSideMat, cardSideMat, cardSideMat]
            );
            cMesh.position.set(cx, 0.03, cz);
            cMesh.castShadow = true;
            cMesh.userData.tapPayload = { kind: "playerCard", playerId: p.id, slot: oc.slot };
            seatGroup.add(cMesh);
            clickables.push(cMesh);
          });
        }

        dynGroup.add(seatGroup);
      });

      if (data.diceEvent && data.diceEvent.ts) {
        diceCtrl?.triggerRoll(data.diceEvent);
      }
    }

    vp.setOnFrame((dt, elapsed) => {
      pulsingMeshes.forEach((m) => {
        if (m.geometry?.type === "OctahedronGeometry") {
          m.rotation.y += dt * 2.2;
          m.position.y = 1.72 + Math.sin(elapsed * 3.5) * 0.08;
        } else {
          m.position.y = 0.05 + Math.sin(elapsed * 4.0) * 0.035;
        }
      });
      diceCtrl?.step(dt);
    });

    updateState(initialData);
    return {
      update: updateState,
      updateReactions,
      rollDice: (ev) => diceCtrl?.triggerRoll(ev),
      resetTopView: vp.resetTopView,
      dispose: () => {
        bunkerDisposed = true;
        diceCtrl?.dispose();
        vp.dispose();
      },
    };
  }

  // =========================================================================
  // STANDALONE 3D DICE POPUP STAGE (used when 2D Compact Table is active)
  // =========================================================================
  function mountDicePopup3D(container, diceEvent, onEvent) {
    const THREE = global.THREE;
    let diceCtrl = null;
    const vp = createTabletopViewport(container, {
      bgColor: 0x0c0f16,
      defaultHeight: 330,
      defaultTheta: 0.12,
      defaultPhi: 0.46,
      topPhi: 0.05,
      maxPhi: 1.0,
      defaultRadius: 6.2,
      topRadius: 5.8,
      minRadius: 3.4,
      maxRadius: 12,
      panLimitX: 2.0,
      panLimitZ: 2.0,
      onUserInteract: () => diceCtrl?.notifyUserTouch?.(),
    });
    if (!vp) return null;

    const { scene } = vp;
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.78));
    const key = new THREE.DirectionalLight(0xfff1d6, 1.45);
    key.position.set(5, 13, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 28;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.001;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rim.position.set(-7, 6, -6);
    scene.add(rim);

    // Mini armored steel bunker dice tray
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 270);
    g.addColorStop(0, "#1f2a35");
    g.addColorStop(0.7, "#141a22");
    g.addColorStop(1, "#0c1017");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.14)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 488, 488);
    const padTex = new THREE.CanvasTexture(c);
    padTex.anisotropy = 4;

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.34, 6.8),
      [
        new THREE.MeshStandardMaterial({ color: 0x2d3440, metalness: 0.72, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x2d3440, metalness: 0.72, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.4, metalness: 0.24 }),
        new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: 0x2d3440, metalness: 0.72, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x2d3440, metalness: 0.72, roughness: 0.35 }),
      ]
    );
    pad.position.y = -0.17;
    pad.receiveShadow = true;
    scene.add(pad);

    diceCtrl = createDiceController(THREE, scene, vp, {
      startX: -1.85,
      startZ: -1.35,
      landX: 0,
      landZ: 0,
      tableY: 0,
      holdSeconds: 2.6,
      focusCam: null,
      onEvent,
    });

    vp.setOnFrame((dt) => {
      diceCtrl?.step(dt);
    });

    if (diceEvent && diceEvent.ts) {
      diceCtrl.triggerRoll(diceEvent);
    }

    return {
      update: (data) => {
        const ev = data?.diceEvent || data;
        if (ev && ev.ts) diceCtrl?.triggerRoll(ev);
      },
      rollDice: (ev) => diceCtrl?.triggerRoll(ev),
      resetTopView: vp.resetTopView,
      dispose: () => {
        bunkerDisposed = true;
        diceCtrl?.dispose();
        vp.dispose();
      },
    };
  }

  // =========================================================================
  // SCENE 2: PHOTOREALISTIC ACTIVITY ORIGINAL 2 BOARD ON 3D WOODEN TABLE
  //          + 3D DECKS (5/4/3) + 3D DISCARD PILE (СБРОС) + CLICKABLE 3D PAWNS
  // =========================================================================
  function mountActivityBoard3D(container, initialData, onInteract) {
    const THREE = global.THREE;
    const vp = createTabletopViewport(container, {
      bgColor: 0x101419,
      defaultHeight: 450,
      defaultTheta: 0,
      defaultPhi: 0.28,
      topPhi: 0.28,
      resetPhi: 0.28,
      maxPhi: 0.28,
      disableRotate: true,
      panAxis: "z",
      resetBtnText: "🎯 Центр поля",
      defaultRadius: 18.8,
      topRadius: 18.8,
      minRadius: 4.5, // Deep gallery zoom right onto any tile/pawn/card!
      maxRadius: 28,
      panLimitX: 0,
      panLimitZ: 7.4,
      onTap: (payload) => onInteract?.(payload),
    });
    if (!vp) return null;

    const { scene, clickables } = vp;

    scene.add(new THREE.AmbientLight(0xfff7ed, 0.82));
    const sunKey = new THREE.DirectionalLight(0xfff4e0, 1.32);
    sunKey.position.set(7, 19, 9);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.camera.near = 2;
    sunKey.shadow.camera.far = 42;
    sunKey.shadow.camera.left = -12;
    sunKey.shadow.camera.right = 12;
    sunKey.shadow.camera.top = 12;
    sunKey.shadow.camera.bottom = -12;
    sunKey.shadow.bias = -0.0008;
    scene.add(sunKey);

    const softFill = new THREE.DirectionalLight(0xdbeafe, 0.45);
    softFill.position.set(-10, 10, -8);
    scene.add(softFill);

    // 1. PHYSICAL 3D CARDBOARD ACTIVITY ORIGINAL 2 BOARD (без стола - только само 3D поле!)
    const boardW = 11.2, boardD = 14.0, boardH = 0.18;
    const redEdgeMat = new THREE.MeshStandardMaterial({ color: 0xd92020, roughness: 0.52 });
    const cardBottomMat = new THREE.MeshStandardMaterial({ color: 0x1b432c, roughness: 0.85 });

    const boardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(boardW, boardH, boardD),
      [redEdgeMat, redEdgeMat, new THREE.MeshStandardMaterial({ color: 0x225739, roughness: 0.65 }), cardBottomMat, redEdgeMat, redEdgeMat]
    );
    boardMesh.position.y = boardH / 2;
    boardMesh.castShadow = true;
    boardMesh.receiveShadow = true;
    scene.add(boardMesh);

    // 3. THREE PHYSICAL 3D STACKED CARD DECKS (5, 4, 3) + 4th 3D DISCARD PILE (СБРОС) ON RIGHT SIDE!
    const deckGroup = new THREE.Group();
    scene.add(deckGroup);

    function makeDeckSideTexture() {
      const c = document.createElement("canvas");
      c.width = 128; c.height = 64;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#f5f5f4";
      ctx.fillRect(0, 0, 128, 64);
      for (let y = 2; y < 64; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? "#d6d3d1" : "#e7e5e4";
        ctx.fillRect(0, y, 128, 1.5);
      }
      return new THREE.CanvasTexture(c);
    }

    function makeDeckTopTexture(num, glowing) {
      const c = document.createElement("canvas");
      c.width = 256; c.height = 360;
      const ctx = c.getContext("2d");
      ctx.fillStyle = glowing ? "#fde047" : "#ffffff";
      ctx.fillRect(0, 0, 256, 360);
      ctx.fillStyle = "#1f5939";
      ctx.fillRect(14, 14, 228, 332);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < 160; i++) ctx.fillRect((i * 53) % 220 + 16, (i * 89) % 324 + 16, 4, 4);
      ctx.save();
      ctx.translate(128, 74);
      ctx.rotate(-0.07);
      ctx.font = "900 34px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#111827";
      ctx.strokeText("ACTIVITY", 0, 0);
      ctx.fillStyle = "#fb923c";
      ctx.fillText("ACTIVITY", 0, 0);
      ctx.restore();
      ctx.font = "900 170px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#111827";
      ctx.strokeText(String(num), 128, 220);
      ctx.fillStyle = "#f97316";
      ctx.fillText(String(num), 128, 220);
      if (glowing) {
        ctx.fillStyle = "rgba(253,224,71,0.92)";
        ctx.fillRect(28, 304, 200, 32);
        ctx.fillStyle = "#111827";
        ctx.font = "900 17px system-ui, sans-serif";
        ctx.fillText("👆 НАЖМИ", 128, 321);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    function makeDiscardTopTexture(count, lastDiscard, allowOpenRound = true) {
      const c = document.createElement("canvas");
      c.width = 256; c.height = 360;
      const ctx = c.getContext("2d");
      if (!count || !lastDiscard || !lastDiscard.card) {
        ctx.fillStyle = "#19432b";
        ctx.fillRect(0, 0, 256, 360);
        ctx.strokeStyle = "rgba(253,224,71,0.65)";
        ctx.setLineDash([12, 8]);
        ctx.lineWidth = 8;
        ctx.strokeRect(12, 12, 232, 336);
        ctx.setLineDash([]);
        ctx.fillStyle = "#fde047";
        ctx.font = "900 28px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("СБРОС", 128, 162);
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.font = "700 19px system-ui, sans-serif";
        ctx.fillText("Пока пусто", 128, 202);
      } else {
        // Face-up discarded 6-color Activity card with played row highlighted!
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(0, 0, 256, 360);
        ctx.fillStyle = "#155734";
        ctx.fillRect(10, 10, 236, 340);
        // Header badge
        ctx.fillStyle = "#fde047";
        ctx.font = "900 20px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`СБРОС (${count})`, 20, 38);
        ctx.fillStyle = "#f97316";
        ctx.beginPath(); ctx.arc(224, 32, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.font = "900 20px system-ui, sans-serif";
        ctx.fillText(String(lastDiscard.card.points || 3), 224, 39);

        const slots = lastDiscard.card.slots || [];
        slots.forEach((sl, idx) => {
          const y = 56 + idx * 46;
          const isPlayed = sl.color === lastDiscard.selectedColor;
          ctx.fillStyle = isPlayed ? "#fef08a" : "#ffffff";
          ctx.fillRect(18, y, 220, 38);
          ctx.fillStyle = ACT_COLORS[sl.color] || "#ffdf00";
          ctx.fillRect(18, y, 36, 38);
          if (isPlayed) {
            ctx.strokeStyle = "#f59e0b";
            ctx.lineWidth = 5;
            ctx.strokeRect(18, y, 220, 38);
          }
          ctx.fillStyle = (allowOpenRound && sl.openRound) ? "#dc2626" : "#111827";
          ctx.font = isPlayed ? "900 17px system-ui, sans-serif" : "700 15px system-ui, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(String(sl.word || "").slice(0, 15), 62, y + 25);
        });
      }
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    const deckSideTex = makeDeckSideTexture();
    const deckSideMat = new THREE.MeshStandardMaterial({ map: deckSideTex, roughness: 0.72 });
    const deckMeshes = [];
    const deckMatsNormal = {};
    const deckMatsGlow = {};
    [
      { pts: 5, z: -3.55 },
      { pts: 4, z: -1.15 },
      { pts: 3, z: 1.25 },
    ].forEach(({ pts, z }) => {
      deckMatsNormal[pts] = new THREE.MeshStandardMaterial({ map: makeDeckTopTexture(pts, false), roughness: 0.42 });
      deckMatsGlow[pts] = new THREE.MeshStandardMaterial({ map: makeDeckTopTexture(pts, true), roughness: 0.35 });
      const stack = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 0.54, 2.08),
        [deckSideMat, deckSideMat, deckMatsNormal[pts], deckSideMat, deckSideMat, deckSideMat]
      );
      stack.position.set(3.55, boardH + 0.27, z);
      stack.castShadow = true;
      stack.receiveShadow = true;
      stack.userData.tapPayload = { kind: "deck", points: pts };
      deckGroup.add(stack);
      deckMeshes.push({ mesh: stack, pts });
    });

    // 4th Stack: DISCARD PILE (СБРОС) right below Deck 3!
    const discardTopMat = new THREE.MeshStandardMaterial({ map: makeDiscardTopTexture(0, null), roughness: 0.42 });
    const discardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.14, 2.08),
      [deckSideMat, deckSideMat, discardTopMat, deckSideMat, deckSideMat, deckSideMat]
    );
    discardMesh.position.set(3.55, boardH + 0.07, 3.68);
    discardMesh.castShadow = true;
    discardMesh.receiveShadow = true;
    discardMesh.userData.tapPayload = { kind: "discard" };
    deckGroup.add(discardMesh);

    // 4. AUTHENTIC GLOSSY 3D WOODEN CYLINDRICAL+SPHERICAL PAWN GEOMETRY (Photo 2!)
    const pawnPts = [];
    pawnPts.push(new THREE.Vector2(0.0, 0.0));
    pawnPts.push(new THREE.Vector2(0.24, 0.0));
    pawnPts.push(new THREE.Vector2(0.25, 0.04));
    pawnPts.push(new THREE.Vector2(0.24, 0.54));
    pawnPts.push(new THREE.Vector2(0.20, 0.58));
    pawnPts.push(new THREE.Vector2(0.14, 0.62));
    const headCy = 0.82, headR = 0.22;
    for (let i = 0; i <= 14; i++) {
      const a = -Math.PI * 0.38 + (i / 14) * (Math.PI * 0.88);
      pawnPts.push(new THREE.Vector2(Math.max(0.002, Math.cos(a) * headR), headCy + Math.sin(a) * headR));
    }
    pawnPts.push(new THREE.Vector2(0.0, headCy + headR));
    const pawnGeo = new THREE.LatheGeometry(pawnPts, 28);
    pawnGeo.computeVertexNormals();

    let lastBoardSig = "";
    let lastDiscardSig = "";
    let cellCenters3D = [];
    let cell3DW = 1.7;
    let cell3DH = 1.0;
    const pawnGroup = new THREE.Group();
    scene.add(pawnGroup);
    const pawnObjects = new Map();
    let canPickDecks = false;

    function rebuildBoardTexture(boardColors) {
      const total = Math.max(2, boardColors.length);
      const cols = 4;
      const cw = 1536, ch = 1920;
      const c = document.createElement("canvas");
      c.width = cw; c.height = ch;
      const ctx = c.getContext("2d");

      ctx.fillStyle = "#24583b";
      ctx.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 6500; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.055)";
        ctx.fillRect((i * 997) % cw, (i * 613) % ch, 4, 4);
      }
      const vig = ctx.createRadialGradient(cw * 0.45, ch * 0.45, 180, cw * 0.5, ch * 0.5, ch * 0.65);
      vig.addColorStop(0, "rgba(255,255,255,0.06)");
      vig.addColorStop(1, "rgba(0,0,0,0.18)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, cw, ch);

      ctx.strokeStyle = "#e02424";
      ctx.lineWidth = 34;
      ctx.strokeRect(17, 17, cw - 34, ch - 34);

      function drawLogo(x, y, flip) {
        ctx.save();
        ctx.translate(x, y);
        if (flip) ctx.rotate(Math.PI);
        ctx.rotate(-0.04);
        ctx.font = "900 76px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 12;
        ctx.strokeStyle = "#111827";
        ctx.strokeText("ACTIVITY", 0, 0);
        const lg = ctx.createLinearGradient(0, -34, 0, 34);
        lg.addColorStop(0, "#fde047");
        lg.addColorStop(1, "#f97316");
        ctx.fillStyle = lg;
        ctx.fillText("ACTIVITY", 0, 0);
        ctx.restore();
      }
      drawLogo(cw * 0.48, 96, false);
      drawLogo(cw * 0.48, ch - 96, true);

      const trackL = 95, trackR = 1045;
      const trackT = 185, trackB = ch - 185;
      const numRows = Math.max(2, Math.ceil(total / cols));
      const cellW = (trackR - trackL) / cols;
      const cellH = Math.min(138, (trackB - trackT) / numRows);
      const actualTrackH = cellH * numRows;
      const startY = trackT + ((trackB - trackT) - actualTrackH) / 2;

      const rects = [];
      for (let i = 0; i < total; i++) {
        const r = Math.floor(i / cols);
        const colInRow = i % cols;
        const cIdx = r % 2 === 0 ? (cols - 1 - colInRow) : colInRow;
        const x = trackL + cIdx * cellW;
        const y = startY + r * cellH;
        rects.push({ idx: i, r, cIdx, x, y, w: cellW, h: cellH, cx: x + cellW / 2, cy: y + cellH / 2 });
      }

      ctx.fillStyle = "#ffffff";
      rects.forEach((rc) => {
        ctx.beginPath();
        ctx.roundRect(rc.x - 10, rc.y - 10, rc.w + 20, rc.h + 20, 26);
        ctx.fill();
      });

      rects.forEach((rc) => {
        const colKey = boardColors[rc.idx] || "white";
        const hex = ACT_COLORS[colKey] || "#ffffff";
        const type = ACT_TYPE_BY_COLOR[colKey] || "draw";

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rc.x + 4, rc.y + 4, rc.w - 8, rc.h - 8, 14);
        ctx.fillStyle = hex;
        ctx.fill();
        const hg = ctx.createLinearGradient(rc.x, rc.y, rc.x, rc.y + rc.h);
        hg.addColorStop(0, "rgba(255,255,255,0.22)");
        hg.addColorStop(0.5, "rgba(255,255,255,0.0)");
        hg.addColorStop(1, "rgba(0,0,0,0.08)");
        ctx.fillStyle = hg;
        ctx.fill();
        ctx.restore();

        if (rc.idx === 0) {
          drawActivityGlyph(ctx, "start", rc.cx, rc.cy, Math.min(rc.w, rc.h) * 0.72);
        } else if (rc.idx === total - 1) {
          const sz = Math.min(rc.w, rc.h) * 0.52;
          const bx = rc.cx - sz / 2, by = rc.cy - sz / 2;
          const sq = sz / 4;
          for (let gy = 0; gy < 4; gy++) {
            for (let gx = 0; gx < 4; gx++) {
              ctx.fillStyle = (gx + gy) % 2 === 0 ? "#111827" : "#ffffff";
              ctx.fillRect(bx + gx * sq, by + gy * sq, sq, sq);
            }
          }
          ctx.strokeStyle = "#111827";
          ctx.lineWidth = 4;
          ctx.strokeRect(bx, by, sz, sz);
        } else {
          drawActivityGlyph(ctx, type, rc.cx, rc.cy, Math.min(rc.w, rc.h) * 0.76);
        }

        if (rc.idx > 0 && rc.idx < total - 1) {
          const badgeScale = Math.max(0.56, Math.min(1.0, rc.h / 100));
          const bw = Math.round(34 * badgeScale);
          const bh = Math.round(24 * badgeScale);
          const bx = rc.x + Math.max(6, Math.round(10 * badgeScale));
          const by = rc.y + Math.max(4, Math.round(8 * badgeScale));
          ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, Math.max(3, Math.round(6 * badgeScale)));
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 ${Math.max(10, Math.round(16 * badgeScale))}px system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(rc.idx), bx + bw / 2, by + bh / 2);
        }
      });

      const startRc = rects[0];
      if (startRc) {
        const dx = startRc.x + startRc.w + 96;
        const dy = startRc.cy;
        const dsz = 56;
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(Math.PI / 4);
        const qCols = ["#00a8e8", "#e02424", "#49a835", "#ffdf00"];
        [[-dsz, -dsz], [0, -dsz], [-dsz, 0], [0, 0]].forEach(([qx, qy], qi) => {
          ctx.fillStyle = qCols[qi];
          ctx.fillRect(qx, qy, dsz, dsz);
        });
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5;
        ctx.strokeRect(-dsz, -dsz, dsz * 2, dsz * 2);
        ctx.restore();
      }

      const endRc = rects[rects.length - 1];
      if (endRc) {
        const fx = trackR + 104;
        const fy = endRc.cy;
        const fsz = 24;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(Math.PI / 4);
        for (let gy = 0; gy < 4; gy++) {
          for (let gx = 0; gx < 4; gx++) {
            ctx.fillStyle = (gx + gy) % 2 === 0 ? "#111827" : "#ffffff";
            ctx.fillRect((gx - 2) * fsz, (gy - 2) * fsz, fsz, fsz);
          }
        }
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.strokeRect(-2 * fsz, -2 * fsz, 4 * fsz, 4 * fsz);
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 8;
      if (boardMesh.material[2].map) boardMesh.material[2].map.dispose();
      boardMesh.material[2].map = tex;
      boardMesh.material[2].color.set(0xffffff);
      boardMesh.material[2].needsUpdate = true;

      cell3DW = (cellW / cw) * boardW;
      cell3DH = (cellH / ch) * boardD;
      cellCenters3D = rects.map((rc) => ({
        x: ((rc.cx / cw) - 0.5) * boardW,
        z: ((rc.cy / ch) - 0.5) * boardD,
      }));
    }

    function updateState(data) {
      if (!data) return;
      const boardColors = data.boardColors || [];
      const sig = boardColors.join(",");
      if (boardColors.length && sig !== lastBoardSig) {
        lastBoardSig = sig;
        rebuildBoardTexture(boardColors);
      }

      canPickDecks = !!data.canPickDeck;
      deckMeshes.forEach(({ mesh, pts }) => {
        mesh.material[2] = canPickDecks ? deckMatsGlow[pts] : deckMatsNormal[pts];
      });

      // Update 3D Discard Pile (height + top card preview!)
      const dCount = Number(data.discardCount || 0);
      const lastDis = data.lastDiscard || null;
      const allowOpenRound = data.allowOpenRound !== false;
      const dSig = `${dCount}_${lastDis?.card?.id || ""}_${lastDis?.selectedColor || ""}_${allowOpenRound}`;
      if (dSig !== lastDiscardSig) {
        lastDiscardSig = dSig;
        const h = dCount > 0 ? Math.min(0.62, 0.14 + dCount * 0.035) : 0.06;
        discardMesh.scale.y = h / 0.14;
        discardMesh.position.y = boardH + h / 2;
        if (discardTopMat.map) discardTopMat.map.dispose();
        discardTopMat.map = makeDiscardTopTexture(dCount, lastDis, allowOpenRound);
        discardTopMat.needsUpdate = true;
      }

      // Rebuild clickables: Decks (when active), Discard pile (always!), AND ALL 3D Wooden Pawns (always!)
      clickables.length = 0;
      if (canPickDecks) deckMeshes.forEach(({ mesh }) => clickables.push(mesh));
      clickables.push(discardMesh);

      const pawns = data.pawns || [];
      const aliveIds = new Set(pawns.map((p) => p.id));
      for (const [pid, rec] of pawnObjects.entries()) {
        if (!aliveIds.has(pid)) {
          pawnGroup.remove(rec.mesh);
          rec.mesh.material?.dispose?.();
          pawnObjects.delete(pid);
        }
      }

      const cellBuckets = new Map();
      pawns.forEach((pw) => {
        const posIdx = Math.max(0, Math.min(cellCenters3D.length - 1, Number(pw.pos || 0)));
        if (!cellBuckets.has(posIdx)) cellBuckets.set(posIdx, []);
        cellBuckets.get(posIdx).push(pw);
      });

      // Адаптивный размер фишек под реальный размер клеточек на поле!
      const minCellDim = Math.min(cell3DW, cell3DH);
      const basePawnScale = Math.max(0.38, Math.min(1.0, minCellDim / 0.88));
      const maxOx = Math.min(0.32, cell3DW * 0.27);
      const maxOz = Math.min(0.24, cell3DH * 0.22);

      pawns.forEach((pw) => {
        const posIdx = Math.max(0, Math.min(cellCenters3D.length - 1, Number(pw.pos || 0)));
        const center = cellCenters3D[posIdx] || { x: 0, z: 0 };
        const bucket = cellBuckets.get(posIdx) || [pw];
        const bIdx = bucket.indexOf(pw);
        const count = bucket.length;
        const pawnScale = count >= 3 ? basePawnScale * 0.82 : count === 2 ? basePawnScale * 0.90 : basePawnScale;
        let ox = 0, oz = 0;
        if (count === 2) {
          ox = bIdx === 0 ? -maxOx : maxOx;
        } else if (count > 2) {
          const ang = (bIdx / count) * Math.PI * 2;
          ox = Math.cos(ang) * maxOx;
          oz = Math.sin(ang) * maxOz;
        }
        const tx = center.x + ox;
        const tz = center.z + oz;

        let rec = pawnObjects.get(pw.id);
        if (!rec) {
          const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(pw.color || "#cc1d1d"),
            roughness: 0.22,
            metalness: 0.05,
          });
          const mesh = new THREE.Mesh(pawnGeo, mat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.scale.setScalar(pawnScale);
          mesh.position.set(tx, boardH, tz);
          mesh.userData.tapPayload = { kind: "pawn", id: pw.id };
          pawnGroup.add(mesh);
          rec = { mesh, curX: tx, curZ: tz, startX: tx, startZ: tz, targetX: tx, targetZ: tz, hopT: 1, scale: pawnScale };
          pawnObjects.set(pw.id, rec);
        } else {
          rec.scale = pawnScale;
          rec.mesh.scale.setScalar(pawnScale);
          if (Math.hypot(tx - rec.targetX, tz - rec.targetZ) > 0.02) {
            rec.startX = rec.curX;
            rec.startZ = rec.curZ;
            rec.targetX = tx;
            rec.targetZ = tz;
            rec.hopT = 0;
          }
        }
        rec.isActive = pw.id === data.activePawnId;
        clickables.push(rec.mesh);
      });
    }

    vp.setOnFrame((dt, elapsed) => {
      for (const rec of pawnObjects.values()) {
        const sc = rec.scale || 1;
        if (rec.hopT < 1) {
          rec.hopT = Math.min(1, rec.hopT + dt * 2.1);
          const ease = 1 - Math.pow(1 - rec.hopT, 3);
          rec.curX = rec.startX + (rec.targetX - rec.startX) * ease;
          rec.curZ = rec.startZ + (rec.targetZ - rec.startZ) * ease;
          const arcY = Math.sin(rec.hopT * Math.PI) * (0.95 * sc + 0.2);
          rec.mesh.position.set(rec.curX, boardH + arcY, rec.curZ);
        } else {
          const bob = rec.isActive ? Math.abs(Math.sin(elapsed * 3.4)) * (0.12 * sc) : 0;
          rec.mesh.position.set(rec.curX, boardH + bob, rec.curZ);
        }
      }
      deckMeshes.forEach(({ mesh }, i) => {
        mesh.position.y = boardH + 0.27 + (canPickDecks ? Math.sin(elapsed * 4.0 + i * 0.8) * 0.075 : 0);
      });
    });

    updateState(initialData);
    return { update: updateState, resetTopView: vp.resetTopView, dispose: vp.dispose };
  }

  global.Variety3D = {
    mountBunkerTable3D,
    mountActivityBoard3D,
    mountDicePopup3D,
    getActivitySlotSvg,
    ACT_COLORS,
  };
})(typeof window !== "undefined" ? window : globalThis);
