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
    biology:    { label: "БИОЛОГИЯ",  color: "#f472b6", bg: "#311226", emoji: "🧬" },
    health:     { label: "ЗДОРОВЬЕ",  color: "#4ade80", bg: "#0f2b1a", emoji: "❤️" },
    hobby:      { label: "ХОББИ",     color: "#a78bfa", bg: "#1f1638", emoji: "🎨" },
    phobia:     { label: "ФОБИЯ",     color: "#fb7185", bg: "#36121b", emoji: "😱" },
    baggage:    { label: "БАГАЖ",     color: "#fbbf24", bg: "#33250b", emoji: "🎒" },
    fact:       { label: "ФАКТ",      color: "#2dd4bf", bg: "#0d2b28", emoji: "📌" },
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

    const width = Math.max(280, container.clientWidth || 360);
    const height = Math.max(280, container.clientHeight || opts.defaultHeight || 420);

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

    const hud = document.createElement("div");
    hud.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5;";
    hud.innerHTML = `
      <div style="position:absolute;top:8px;left:10px;display:flex;gap:5px;pointer-events:auto;">
        <button type="button" class="v3d-mode-btn" style="padding:6px 11px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.82);color:#ffffff;font-size:11px;font-weight:900;cursor:pointer;backdrop-filter:blur(6px);">
          ✋ Двигать
        </button>
      </div>
      <div style="position:absolute;top:8px;right:10px;display:flex;flex-direction:column;gap:5px;pointer-events:auto;">
        <button type="button" class="v3d-z-in" style="width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.82);color:#ffffff;font-size:17px;font-weight:900;cursor:pointer;line-height:1;">＋</button>
        <button type="button" class="v3d-z-out" style="width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.82);color:#ffffff;font-size:17px;font-weight:900;cursor:pointer;line-height:1;">－</button>
      </div>
      <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);pointer-events:auto;">
        <button type="button" class="v3d-reset-top" style="padding:7px 15px;border-radius:999px;border:1.5px solid rgba(246,211,101,0.78);background:rgba(12,14,20,0.86);color:#fde047;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,0.45);white-space:nowrap;backdrop-filter:blur(6px);">
          🎯 Вид сверху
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
    syncModeBtn();
    modeBtn.onclick = (e) => {
      e.stopPropagation();
      dragMode = dragMode === "pan" ? "rotate" : "pan";
      syncModeBtn();
    };

    const defTheta = opts.defaultTheta ?? 0;
    const defPhi = opts.defaultPhi ?? 0.36;
    const topPhi = opts.topPhi ?? 0.035;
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
      camState.targetTheta = 0;
      camState.targetPhi = topPhi;
      camState.targetRadius = topRadius;
      camState.targetPanX = 0;
      camState.targetPanZ = 0;
    };

    hud.querySelector(".v3d-reset-top").onclick = (e) => {
      e.stopPropagation();
      resetTopView();
    };
    hud.querySelector(".v3d-z-in").onclick = (e) => {
      e.stopPropagation();
      camState.targetRadius = Math.max(minRadius, camState.targetRadius * 0.78);
    };
    hud.querySelector(".v3d-z-out").onclick = (e) => {
      e.stopPropagation();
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
      const cosT = Math.cos(camState.targetTheta);
      const sinT = Math.sin(camState.targetTheta);
      camState.targetPanX = Math.max(-panLimitX, Math.min(panLimitX, camState.targetPanX - (dx * cosT + dy * sinT) * panScale));
      camState.targetPanZ = Math.max(-panLimitZ, Math.min(panLimitZ, camState.targetPanZ - (dy * cosT - dx * sinT) * panScale));
    }

    const onPointerDown = (e) => {
      if (e.button === 2) e.preventDefault();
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

        const wantRotate = dragMode === "rotate" || prevSingle.btn === 2 || e.shiftKey;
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
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      camState.targetRadius = Math.max(minRadius, Math.min(maxRadius, camState.targetRadius * factor));
    };

    const onContext = (e) => e.preventDefault();
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointercancel", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("contextmenu", onContext);

    let rafId = 0;
    let disposed = false;
    let onFrameCb = null;

    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          if (disposed) return;
          const nw = Math.max(240, container.clientWidth || 360);
          const nh = Math.max(240, container.clientHeight || 420);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        })
      : null;
    resizeObserver?.observe(container);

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
      clickables,
      camState,
      resetTopView,
      setOnFrame: (fn) => { onFrameCb = fn; },
      dispose: () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        resizeObserver?.disconnect();
        dom.removeEventListener("pointerdown", onPointerDown);
        dom.removeEventListener("pointermove", onPointerMove);
        dom.removeEventListener("pointerup", onPointerUp);
        dom.removeEventListener("pointercancel", onPointerUp);
        dom.removeEventListener("wheel", onWheel);
        dom.removeEventListener("contextmenu", onContext);
        renderer.dispose();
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
    const words = String(text || "").split(/\s+/);
    let line = "";
    let y = startY;
    let count = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        count++;
        if (count >= maxLines) {
          ctx.fillText(line.slice(0, -1) + "…", cx, y);
          return;
        }
        ctx.fillText(line, cx, y);
        line = words[i];
        y += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx, y);
  }

  // =========================================================================
  // SCENE 1: BUNKER 3D TABLE WITH SEATED PLAYERS (AVATARS ON HEADS!)
  //          & INDIVIDUAL OPEN TRAIT CARDS ON TABLE IN FRONT OF EACH PLAYER
  // =========================================================================
  function mountBunkerTable3D(container, initialData, onInteract) {
    const THREE = global.THREE;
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
    function makeAvatarHeadTexture(p, isTurn, isWinner) {
      const c = document.createElement("canvas");
      c.width = 256; c.height = 256;
      const ctx = c.getContext("2d");
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;

      const draw = (img) => {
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
          im.crossOrigin = "anonymous";
          im.onload = () => { loadedAvatarCache.set(p.avatarUrl, im); draw(im); };
          im.src = p.avatarUrl;
        }
      }
      return tex;
    }

    function makeNameplateSprite(name, isTurn, isWinner, alive, reaction) {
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
      const tex = new THREE.CanvasTexture(c);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      sp.scale.set(2.05, 0.62, 1);
      return sp;
    }

    function updateState(data) {
      while (dynGroup.children.length > 0) {
        const ch = dynGroup.children.pop();
        ch.traverse?.((o) => {
          o.geometry?.dispose?.();
          if (Array.isArray(o.material)) o.material.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); });
          else if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); }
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
        const avTex = makeAvatarHeadTexture(p, isTurn, isWin);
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
          const cardW = 0.72, cardD = 0.90, gapX = 0.78, gapZ = 0.96;
          const perRow = Math.min(4, openCards.length);
          openCards.forEach((oc, ci) => {
            const row = Math.floor(ci / 4);
            const col = ci % 4;
            const rowCount = row === 0 ? perRow : Math.min(4, openCards.length - row * 4);
            const cx = (col - (rowCount - 1) / 2) * gapX;
            // z > 0 in seatGroup local space points INWARD onto the table surface!
            const cz = 1.65 + row * gapZ;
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
    });

    updateState(initialData);
    return { update: updateState, resetTopView: vp.resetTopView, dispose: vp.dispose };
  }

  // =========================================================================
  // SCENE 2: PHOTOREALISTIC ACTIVITY ORIGINAL 2 BOARD ON 3D WOODEN TABLE
  //          + 3D DECKS (5/4/3) + 3D DISCARD PILE (СБРОС) + CLICKABLE 3D PAWNS
  // =========================================================================
  function mountActivityBoard3D(container, initialData, onInteract) {
    const THREE = global.THREE;
    const vp = createTabletopViewport(container, {
      bgColor: 0x161210,
      defaultHeight: 450,
      defaultTheta: 0,
      defaultPhi: 0.34,
      topPhi: 0.035,
      maxPhi: 1.00, // Never go under the table!
      defaultRadius: 19.5,
      topRadius: 18.8,
      minRadius: 3.6, // Gallery-style deep zoom right onto any tile/pawn/card!
      maxRadius: 34,
      panLimitX: 8.5,
      panLimitZ: 9.0,
      onTap: (payload) => onInteract?.(payload),
    });
    if (!vp) return null;

    const { scene, clickables } = vp;

    scene.add(new THREE.AmbientLight(0xfff7ed, 0.75));
    const sunKey = new THREE.DirectionalLight(0xfff4e0, 1.35);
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

    const softFill = new THREE.DirectionalLight(0xdbeafe, 0.42);
    softFill.position.set(-10, 10, -8);
    scene.add(softFill);

    const roomFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 54),
      new THREE.MeshStandardMaterial({ color: 0x221b16, roughness: 0.92 })
    );
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.y = -4.6;
    roomFloor.receiveShadow = true;
    scene.add(roomFloor);

    // 1. REAL 3D WALNUT WOODEN TABLE WITH 4 LEGS
    const woodTex = makeWoodTexture();
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.56, metalness: 0.04 });
    const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x4d301c, roughness: 0.65 });
    const wtW = 15.8, wtD = 17.6, wtH = 0.54;

    const woodTable = new THREE.Group();
    scene.add(woodTable);
    const wtSlab = new THREE.Mesh(new THREE.BoxGeometry(wtW, wtH, wtD), woodMat);
    wtSlab.position.y = -wtH / 2 - 0.01;
    wtSlab.receiveShadow = true;
    wtSlab.castShadow = true;
    woodTable.add(wtSlab);
    const wtApron = new THREE.Mesh(new THREE.BoxGeometry(wtW - 1.4, 0.46, wtD - 1.4), woodDarkMat);
    wtApron.position.y = -wtH - 0.24;
    woodTable.add(wtApron);
    const wLegH = 4.05;
    [
      [-wtW / 2 + 1.1, -wtD / 2 + 1.1],
      [wtW / 2 - 1.1, -wtD / 2 + 1.1],
      [-wtW / 2 + 1.1, wtD / 2 - 1.1],
      [wtW / 2 - 1.1, wtD / 2 - 1.1],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, wLegH, 16), woodDarkMat);
      leg.position.set(lx, -wtH - wLegH / 2, lz);
      leg.castShadow = true;
      woodTable.add(leg);
    });

    // 2. PHYSICAL CARDBOARD ACTIVITY ORIGINAL 2 BOARD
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

    function makeDiscardTopTexture(count, lastDiscard) {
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
          ctx.fillStyle = sl.openRound ? "#dc2626" : "#111827";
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
          ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
          ctx.beginPath();
          ctx.roundRect(rc.x + 10, rc.y + 8, 34, 24, 6);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 16px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(rc.idx), rc.x + 27, rc.y + 20);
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
      const dSig = `${dCount}_${lastDis?.card?.id || ""}_${lastDis?.selectedColor || ""}`;
      if (dSig !== lastDiscardSig) {
        lastDiscardSig = dSig;
        const h = dCount > 0 ? Math.min(0.62, 0.14 + dCount * 0.035) : 0.06;
        discardMesh.scale.y = h / 0.14;
        discardMesh.position.y = boardH + h / 2;
        if (discardTopMat.map) discardTopMat.map.dispose();
        discardTopMat.map = makeDiscardTopTexture(dCount, lastDis);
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

      pawns.forEach((pw) => {
        const posIdx = Math.max(0, Math.min(cellCenters3D.length - 1, Number(pw.pos || 0)));
        const center = cellCenters3D[posIdx] || { x: 0, z: 0 };
        const bucket = cellBuckets.get(posIdx) || [pw];
        const bIdx = bucket.indexOf(pw);
        const count = bucket.length;
        let ox = 0, oz = 0;
        if (count === 2) {
          ox = bIdx === 0 ? -0.30 : 0.30;
        } else if (count > 2) {
          const ang = (bIdx / count) * Math.PI * 2;
          ox = Math.cos(ang) * 0.34;
          oz = Math.sin(ang) * 0.24;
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
          mesh.position.set(tx, boardH, tz);
          mesh.userData.tapPayload = { kind: "pawn", id: pw.id };
          pawnGroup.add(mesh);
          rec = { mesh, curX: tx, curZ: tz, startX: tx, startZ: tz, targetX: tx, targetZ: tz, hopT: 1 };
          pawnObjects.set(pw.id, rec);
        } else if (Math.hypot(tx - rec.targetX, tz - rec.targetZ) > 0.02) {
          rec.startX = rec.curX;
          rec.startZ = rec.curZ;
          rec.targetX = tx;
          rec.targetZ = tz;
          rec.hopT = 0;
        }
        rec.isActive = pw.id === data.activePawnId;
        clickables.push(rec.mesh);
      });
    }

    vp.setOnFrame((dt, elapsed) => {
      for (const rec of pawnObjects.values()) {
        if (rec.hopT < 1) {
          rec.hopT = Math.min(1, rec.hopT + dt * 2.1);
          const ease = 1 - Math.pow(1 - rec.hopT, 3);
          rec.curX = rec.startX + (rec.targetX - rec.startX) * ease;
          rec.curZ = rec.startZ + (rec.targetZ - rec.startZ) * ease;
          const arcY = Math.sin(rec.hopT * Math.PI) * 1.15;
          rec.mesh.position.set(rec.curX, boardH + arcY, rec.curZ);
        } else {
          const bob = rec.isActive ? Math.abs(Math.sin(elapsed * 3.4)) * 0.12 : 0;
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
    getActivitySlotSvg,
    ACT_COLORS,
  };
})(typeof window !== "undefined" ? window : globalThis);
