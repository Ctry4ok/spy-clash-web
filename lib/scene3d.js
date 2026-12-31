/* Variety3D - Real-time WebGL (Three.js) 3D Interactive Engine
   Shared 1:1 between Web/iPhone PWA and Android offline WebView.
   - Full 360° Blender-like Orbit Rotation (including looking underneath at table legs!)
   - Gallery-like Pinch-to-Zoom / Wheel-Zoom & Two-Finger Pan
   - Smooth Top-Down Reset button ("🎯 Вид сверху")
   - Scene 1: Bunker 3D Industrial Steel War-Room Table with 4 Legs, Crossbars, Cards & Player Consoles
   - Scene 2: Photorealistic Activity Original 2 Cardboard Board on 3D Wooden Table with 4 Legs,
              3D Stacked Decks (3/4/5) & Authentic Glossy Cylindrical+Ball Wooden Pawns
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

  // =========================================================================
  // AUTHENTIC ACTIVITY ORIGINAL 2 VECTOR ILLUSTRATIONS (Canvas 2D)
  // =========================================================================
  function drawActivityGlyph(ctx, type, cx, cy, sz) {
    ctx.save();
    ctx.translate(cx, cy);
    const s = sz / 100;
    ctx.scale(s, s);

    if (type === "draw") {
      // Tilted white sheet of paper with sketched doodle + hand holding orange wooden pencil
      ctx.save();
      ctx.rotate(-0.24);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.roundRect(-34, -4, 52, 38, 4);
      ctx.fill();
      ctx.stroke();
      // Doodle squiggle on paper
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-24, 16);
      ctx.bezierCurveTo(-16, 4, -8, 24, 0, 12);
      ctx.bezierCurveTo(6, 5, 10, 18, 12, 13);
      ctx.stroke();
      ctx.restore();

      // Wooden orange-brown pencil diagonal
      ctx.save();
      ctx.translate(10, -10);
      ctx.rotate(0.78);
      // Pencil wood tip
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
      // Graphite lead
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.moveTo(-2.8, 27);
      ctx.lineTo(2.8, 27);
      ctx.lineTo(0, 34);
      ctx.closePath();
      ctx.fill();
      // Orange shaft
      ctx.fillStyle = "#e85d1a";
      ctx.beginPath();
      ctx.roundRect(-7, -28, 14, 44, 2);
      ctx.fill();
      ctx.stroke();
      // Highlight stripe
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(-3.5, -26, 3.5, 40);
      // Hand fingers gripping pencil
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.ellipse(-6, -8, 9, 13, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (type === "explain") {
      // Stylized blonde cartoon character speaking + white speech bubble with bold red "!"
      // Shoulders / collar
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-14, 34, 22, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.ellipse(-14, 6, 17, 19, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Blonde swoop hair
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
      // Eye & open talking mouth
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(-5, 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.ellipse(0, 12, 5.5, 4.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Comic speech bubble with red "!"
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(20, -14, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bubble tail
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.lineTo(-1, 6);
      ctx.lineTo(13, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Bold red "!"
      ctx.fillStyle = "#e11d48";
      ctx.beginPath();
      ctx.roundRect(16.5, -26, 7, 14, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(20, -6.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "mime") {
      // Expressive cartoon mime character leaning forward in white shirt with gesturing hands
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4;
      // White mime torso leaning forward
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(-26, 36);
      ctx.quadraticCurveTo(-18, -2, 8, -2);
      ctx.quadraticCurveTo(30, 4, 24, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Striped vest accent
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-12, 12); ctx.lineTo(14, 12);
      ctx.moveTo(-15, 22); ctx.lineTo(16, 22);
      ctx.stroke();
      // Head
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 4;
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.arc(-8, -16, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Curly hair tufts
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.arc(-18, -26, 7, 0, Math.PI * 2);
      ctx.arc(-8, -30, 8, 0, Math.PI * 2);
      ctx.arc(2, -26, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Expressive eyes & grin
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(-12, -16, 2.3, 0, Math.PI * 2);
      ctx.arc(-3, -16, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-7.5, -11, 5.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
      // Expressive gesturing hands in front
      ctx.fillStyle = "#fbd3b3";
      ctx.beginPath();
      ctx.ellipse(-26, 10, 10, 7.5, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(25, 4, 10, 7.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Motion lines
      ctx.strokeStyle = "#1f2937";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(35, -8); ctx.lineTo(42, -13);
      ctx.moveTo(37, 2); ctx.lineTo(44, 1);
      ctx.stroke();
    } else if (type === "start") {
      // Bold classic red left arrow on white tile (Photo 1!)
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

  // Export SVG version of the same authentic Activity artwork for the 6-color card UI!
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
    // mime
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
  // SHARED BLENDER-LIKE 3D CAMERA RIG (Orbit 360 + Pinch/Wheel Zoom + Pan + Reset)
  // =========================================================================
  function createOrbitViewport(container, opts) {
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

    // HUD Overlay: Reset to Top-Down centered + Zoom +/- + Gesture Hint
    const hud = document.createElement("div");
    hud.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5;";
    hud.innerHTML = `
      <div class="v3d-hint" style="position:absolute;top:8px;left:10px;padding:4px 10px;border-radius:999px;background:rgba(10,12,18,0.68);border:1px solid rgba(255,255,255,0.18);color:#f8fafc;font-size:10.5px;font-weight:800;backdrop-filter:blur(6px);transition:opacity 0.5s ease;">
        🔄 Крути 360° • 🔍 Приближай
      </div>
      <div style="position:absolute;top:8px;right:10px;display:flex;flex-direction:column;gap:5px;pointer-events:auto;">
        <button type="button" class="v3d-z-in" style="width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.78);color:#ffffff;font-size:17px;font-weight:900;cursor:pointer;line-height:1;">＋</button>
        <button type="button" class="v3d-z-out" style="width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,14,20,0.78);color:#ffffff;font-size:17px;font-weight:900;cursor:pointer;line-height:1;">－</button>
      </div>
      <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);pointer-events:auto;">
        <button type="button" class="v3d-reset-top" style="padding:7px 14px;border-radius:999px;border:1.5px solid rgba(246,211,101,0.75);background:rgba(12,14,20,0.84);color:#fde047;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,0.45);white-space:nowrap;backdrop-filter:blur(6px);">
          🎯 Вид сверху
        </button>
      </div>
    `;
    container.appendChild(hud);

    const defTheta = opts.defaultTheta ?? 0;
    const defPhi = opts.defaultPhi ?? 0.42;
    const topPhi = opts.topPhi ?? 0.04;
    const defRadius = opts.defaultRadius ?? 18;
    const topRadius = opts.topRadius ?? defRadius;
    const minRadius = opts.minRadius ?? 4.2;
    const maxRadius = opts.maxRadius ?? 34;
    const panLimit = opts.panLimit ?? 7.5;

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

    const hintEl = hud.querySelector(".v3d-hint");
    const hideHint = () => { if (hintEl) hintEl.style.opacity = "0"; };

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
      hideHint();
      camState.targetRadius = Math.max(minRadius, camState.targetRadius * 0.78);
    };
    hud.querySelector(".v3d-z-out").onclick = (e) => {
      e.stopPropagation();
      hideHint();
      camState.targetRadius = Math.min(maxRadius, camState.targetRadius * 1.28);
    };

    // Multi-touch + Mouse Orbit / Pinch-Zoom / Two-Finger Pan + Raycast Tap
    const pointers = new Map();
    let prevSingle = null;
    let downSingle = null;
    let dragDist = 0;
    let prevPinchDist = 0;
    let prevPinchCenter = null;
    const raycaster = new THREE.Raycaster();
    const clickables = [];

    const dom = renderer.domElement;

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
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, btn: pointers.get(e.pointerId).btn });

      if (pointers.size === 1 && prevSingle) {
        const dx = e.clientX - prevSingle.x;
        const dy = e.clientY - prevSingle.y;
        dragDist += Math.hypot(dx, dy);
        prevSingle = { x: e.clientX, y: e.clientY, btn: prevSingle.btn };
        if (dragDist > 4) hideHint();

        if (prevSingle.btn === 2 || e.shiftKey) {
          // Right-drag / Shift-drag = Pan
          const panScale = camState.targetRadius * 0.0018;
          const cosT = Math.cos(camState.targetTheta);
          const sinT = Math.sin(camState.targetTheta);
          camState.targetPanX = Math.max(-panLimit, Math.min(panLimit, camState.targetPanX - (dx * cosT + dy * sinT) * panScale));
          camState.targetPanZ = Math.max(-panLimit, Math.min(panLimit, camState.targetPanZ - (dy * cosT - dx * sinT) * panScale));
        } else {
          // Full 360° Blender-like orbit (allow tilting past horizontal to inspect legs underneath!)
          camState.targetTheta -= dx * 0.0075;
          camState.targetPhi = Math.max(0.02, Math.min(2.65, camState.targetPhi - dy * 0.0068));
        }
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        hideHint();
        if (prevPinchDist > 8) {
          const ratio = prevPinchDist / Math.max(8, dist);
          camState.targetRadius = Math.max(minRadius, Math.min(maxRadius, camState.targetRadius * ratio));
        }
        if (prevPinchCenter) {
          const dx = center.x - prevPinchCenter.x;
          const dy = center.y - prevPinchCenter.y;
          const panScale = camState.targetRadius * 0.0018;
          const cosT = Math.cos(camState.targetTheta);
          const sinT = Math.sin(camState.targetTheta);
          camState.targetPanX = Math.max(-panLimit, Math.min(panLimit, camState.targetPanX - (dx * cosT + dy * sinT) * panScale));
          camState.targetPanZ = Math.max(-panLimit, Math.min(panLimit, camState.targetPanZ - (dy * cosT - dx * sinT) * panScale));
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
      hideHint();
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

  // Helper: Procedural walnut wood tabletop texture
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
    // Plank seams & subtle dark streaks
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

  // =========================================================================
  // SCENE 1: BUNKER 3D INDUSTRIAL STEEL TABLE WITH 4 LEGS & CROSSBARS
  // =========================================================================
  function mountBunkerTable3D(container, initialData, onInteract) {
    const THREE = global.THREE;
    const vp = createOrbitViewport(container, {
      bgColor: 0x0d1016,
      defaultHeight: 390,
      defaultTheta: 0,
      defaultPhi: 0.48,
      topPhi: 0.04,
      defaultRadius: 16.5,
      topRadius: 15.8,
      minRadius: 5.5,
      maxRadius: 30,
      panLimit: 6.5,
      onTap: (payload) => onInteract?.(payload),
    });
    if (!vp) return null;

    const { scene, clickables } = vp;

    // 3-Point Bunker War-Room Studio Lighting (including underside fill so legs look great!)
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.62));
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    keyLight.position.set(6, 16, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rimLight.position.set(-10, 8, -9);
    scene.add(rimLight);

    const underFill = new THREE.PointLight(0xf59e0b, 0.65, 22);
    underFill.position.set(0, -3.5, 4);
    scene.add(underFill);

    // Concrete bunker floor below table legs
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.92, metalness: 0.08 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Tabletop procedural radar steel texture
    const topCanvas = document.createElement("canvas");
    topCanvas.width = 1024; topCanvas.height = 680;
    const tctx = topCanvas.getContext("2d");
    const bgGrad = tctx.createRadialGradient(512, 340, 40, 512, 340, 520);
    bgGrad.addColorStop(0, "#1d2730");
    bgGrad.addColorStop(0.65, "#151b23");
    bgGrad.addColorStop(1, "#0f131a");
    tctx.fillStyle = bgGrad;
    tctx.fillRect(0, 0, 1024, 680);
    // Tactical grid
    tctx.strokeStyle = "rgba(245, 158, 11, 0.09)";
    tctx.lineWidth = 1.5;
    for (let x = 0; x <= 1024; x += 48) { tctx.beginPath(); tctx.moveTo(x, 0); tctx.lineTo(x, 680); tctx.stroke(); }
    for (let y = 0; y <= 680; y += 48) { tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(1024, y); tctx.stroke(); }
    // Glowing amber concentric radar rings
    tctx.strokeStyle = "rgba(245, 158, 11, 0.32)";
    tctx.lineWidth = 3;
    [120, 220, 310].forEach((r) => { tctx.beginPath(); tctx.arc(512, 340, r, 0, Math.PI * 2); tctx.stroke(); });
    // Industrial hazard stripes on 4 corners
    tctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
    tctx.lineWidth = 8;
    tctx.strokeRect(22, 22, 980, 636);
    const topTex = new THREE.CanvasTexture(topCanvas);
    topTex.anisotropy = 4;

    const tableW = 11.4, tableD = 7.4, slabH = 0.44;
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x333a47, metalness: 0.72, roughness: 0.34 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x202530, metalness: 0.78, roughness: 0.42 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.9, metalness: 0.05 });

    const tableGroup = new THREE.Group();
    scene.add(tableGroup);

    // Thick 3D tabletop slab
    const slabMats = [
      steelMat, steelMat,
      new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42, metalness: 0.22 }),
      darkSteelMat,
      steelMat, steelMat,
    ];
    const tabletop = new THREE.Mesh(new THREE.BoxGeometry(tableW, slabH, tableD), slabMats);
    tabletop.position.y = -slabH / 2;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    tableGroup.add(tabletop);

    // Outer metallic rail trim & 16 brass rivets around tabletop perimeter
    const railH = 0.14;
    const railLongGeo = new THREE.BoxGeometry(tableW + 0.18, railH, 0.18);
    const railShortGeo = new THREE.BoxGeometry(0.18, railH, tableD + 0.18);
    const rN = new THREE.Mesh(railLongGeo, darkSteelMat); rN.position.set(0, -0.02, -tableD / 2); tableGroup.add(rN);
    const rS = new THREE.Mesh(railLongGeo, darkSteelMat); rS.position.set(0, -0.02, tableD / 2); tableGroup.add(rS);
    const rW = new THREE.Mesh(railShortGeo, darkSteelMat); rW.position.set(-tableW / 2, -0.02, 0); tableGroup.add(rW);
    const rE = new THREE.Mesh(railShortGeo, darkSteelMat); rE.position.set(tableW / 2, -0.02, 0); tableGroup.add(rE);

    const rivetGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rv = new THREE.Mesh(rivetGeo, brassMat);
        rv.position.set(sx * (tableW / 2 - 0.18), 0.04, sz * (tableD / 2 - 0.18));
        tableGroup.add(rv);
      }
    }

    // Under-table steel apron frame
    const apron = new THREE.Mesh(new THREE.BoxGeometry(tableW - 1.1, 0.36, tableD - 1.1), darkSteelMat);
    apron.position.y = -slabH - 0.18;
    apron.castShadow = true;
    tableGroup.add(apron);

    // 4 Real Heavy Industrial 3D Steel Legs + Foot Pads + Crossbars!
    const legH = 3.55;
    const legPositions = [
      [-tableW / 2 + 0.85, -tableD / 2 + 0.78],
      [tableW / 2 - 0.85, -tableD / 2 + 0.78],
      [-tableW / 2 + 0.85, tableD / 2 - 0.78],
      [tableW / 2 - 0.85, tableD / 2 - 0.78],
    ];
    legPositions.forEach(([lx, lz]) => {
      // Main heavy steel leg post
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, legH, 0.42), steelMat);
      leg.position.set(lx, -slabH - legH / 2, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      tableGroup.add(leg);
      // Top mounting flange collar
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.66), darkSteelMat);
      flange.position.set(lx, -slabH - 0.08, lz);
      tableGroup.add(flange);
      // Brass bolt accents on leg
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.48, 8), brassMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(lx, -slabH - 0.55, lz);
      tableGroup.add(bolt);
      // Rubber floor foot pad
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 16), rubberMat);
      foot.position.set(lx, -4.0 + 0.07, lz);
      foot.castShadow = true;
      tableGroup.add(foot);
    });

    // Steel structural crossbars between legs (clearly visible when orbiting!)
    const sideBarGeo = new THREE.BoxGeometry(0.22, 0.22, tableD - 1.56);
    const leftBar = new THREE.Mesh(sideBarGeo, darkSteelMat); leftBar.position.set(-tableW / 2 + 0.85, -3.15, 0); leftBar.castShadow = true; tableGroup.add(leftBar);
    const rightBar = new THREE.Mesh(sideBarGeo, darkSteelMat); rightBar.position.set(tableW / 2 - 0.85, -3.15, 0); rightBar.castShadow = true; tableGroup.add(rightBar);
    const centerCross = new THREE.Mesh(new THREE.BoxGeometry(tableW - 1.7, 0.24, 0.28), steelMat);
    centerCross.position.set(0, -3.15, 0);
    centerCross.castShadow = true;
    tableGroup.add(centerCross);

    // Dynamic Objects Group (Catastrophe Card, 5 Facility Cards, Player Consoles)
    const dynGroup = new THREE.Group();
    scene.add(dynGroup);
    const pulsingMeshes = [];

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

    function makeCardTexture(opts) {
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
      // Top badge
      ctx.fillStyle = opts.badgeBg;
      ctx.fillRect(10, 10, 300, 36);
      ctx.fillStyle = opts.badgeFg || "#ffffff";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(opts.badge, 160, 35);
      // Emoji
      ctx.font = "46px system-ui, sans-serif";
      ctx.fillText(opts.emoji || "☢️", 160, 100);
      // Title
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

    function makeSeatTexture(p, isTurn, isWinner) {
      const c = document.createElement("canvas");
      c.width = 320; c.height = 190;
      const ctx = c.getContext("2d");
      ctx.fillStyle = !p.alive ? "#1c1315" : isTurn ? "#102a1d" : "#151926";
      ctx.fillRect(0, 0, 320, 190);
      ctx.strokeStyle = isWinner ? "#facc15" : !p.alive ? "#dc2626" : isTurn ? "#22c55e" : "#d4af37";
      ctx.lineWidth = isTurn || isWinner ? 12 : 7;
      ctx.strokeRect(5, 5, 310, 180);

      // Player name
      ctx.fillStyle = !p.alive ? "#fca5a5" : isWinner ? "#fde047" : "#ffffff";
      ctx.font = "900 26px system-ui, sans-serif";
      ctx.textAlign = "center";
      const prefix = isWinner ? "👑 " : !p.alive ? "✕ " : isTurn ? "▶ " : "";
      ctx.fillText((prefix + (p.name || "Игрок")).slice(0, 18), 160, 42);

      // Open traits list
      const traits = (p.openTraits || []).slice(0, 4);
      if (traits.length) {
        ctx.textAlign = "left";
        ctx.font = "700 17px system-ui, sans-serif";
        traits.forEach((tr, idx) => {
          const y = 76 + idx * 28;
          ctx.fillStyle = "rgba(255,255,255,0.09)";
          ctx.fillRect(16, y - 19, 288, 24);
          ctx.fillStyle = "#f1f5f9";
          ctx.fillText(String(tr).slice(0, 27), 24, y - 2);
        });
      } else {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "700 18px system-ui, sans-serif";
        ctx.fillText(p.alive ? "Карты закрыты" : "Изгнан из бункера", 160, 118);
      }

      if (p.reaction) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(282, 34, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "30px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p.reaction, 282, 45);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    function updateState(data) {
      // Clear previous dynamic meshes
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

      // 1. Catastrophe 3D raised card in center-top
      const catOpen = !!data.catastropheRevealed;
      const catTex = makeCardTexture({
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
        new THREE.BoxGeometry(3.2, 0.08, 2.05),
        [cardSideMat, cardSideMat, new THREE.MeshStandardMaterial({ map: catTex, roughness: 0.35 }), cardSideMat, cardSideMat, cardSideMat]
      );
      catMesh.position.set(0, 0.05, -0.88);
      catMesh.castShadow = true;
      catMesh.userData.tapPayload = { kind: "catastrophe" };
      dynGroup.add(catMesh);
      clickables.push(catMesh);
      if (data.canRevealCat) pulsingMeshes.push(catMesh);

      // 2. 5 Bunker Facility 3D Cards laid in an arc/row below Catastrophe
      const facs = data.bunkerCards || [];
      for (let i = 0; i < 5; i++) {
        const fc = facs[i];
        const revealed = !!fc?.revealed;
        const canOpen = !!data.canRevealFacilityIdx && data.canRevealFacilityIdx === i + 1;
        const isBad = fc?.tone === "bad";
        const tex = makeCardTexture({
          bg1: revealed ? (isBad ? "#3d161b" : "#123226") : "#191c26",
          bg2: "#0d0f16",
          border: canOpen ? "#facc15" : revealed ? (isBad ? "#ef4444" : "#22c55e") : "#475569",
          badgeBg: canOpen ? "#eab308" : revealed ? (isBad ? "#b91c1c" : "#15803d") : "#334155",
          badgeFg: canOpen ? "#111827" : "#ffffff",
          badge: `БУНКЕР #${i + 1}`,
          emoji: revealed ? (fc.emoji || "🏗️") : (canOpen ? "✨" : "🔒"),
          title: revealed ? (fc.title || "") : (canOpen ? "Открыть карту!" : `Раунд ${i + 1}`),
          sub: revealed ? "Подробнее" : "",
        });
        const fMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.42, 0.06, 1.05),
          [cardSideMat, cardSideMat, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }), cardSideMat, cardSideMat, cardSideMat]
        );
        fMesh.position.set((i - 2) * 1.56, 0.04, 0.92);
        fMesh.castShadow = true;
        fMesh.userData.tapPayload = { kind: "facility", index: i };
        dynGroup.add(fMesh);
        clickables.push(fMesh);
        if (canOpen) pulsingMeshes.push(fMesh);
      }

      // 3. Player Tactical Consoles arranged cleanly around the perimeter of the 3D rectangular table!
      const plist = data.players || [];
      const n = plist.length;
      const seatBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.65, roughness: 0.35 });
      plist.forEach((p, idx) => {
        // Distribute cleanly along top, bottom, left, right edges of the rectangular table
        const angle = (idx / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
        const rx = tableW / 2 - 0.85;
        const rz = tableD / 2 - 0.72;
        // Clamp onto rectangle perimeter nicely
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const sx = Math.abs(cosA) > 0.001 ? rx / Math.abs(cosA) : 999;
        const sz = Math.abs(sinA) > 0.001 ? rz / Math.abs(sinA) : 999;
        const t = Math.min(sx, sz);
        const px = cosA * t;
        const pz = sinA * t;

        const isTurn = data.activeTurnId === p.id;
        const isWin = !!(data.isFinished && data.survived && p.alive);
        const seatGroup = new THREE.Group();
        seatGroup.position.set(px, 0.04, pz);
        seatGroup.lookAt(0, 0.04, 0);

        const sTex = makeSeatTexture(p, isTurn, isWin);
        const sMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.72, 0.14, 1.06),
          [seatBaseMat, seatBaseMat, new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.32 }), seatBaseMat, seatBaseMat, seatBaseMat]
        );
        sMesh.castShadow = true;
        sMesh.userData.tapPayload = { kind: "player", id: p.id };
        seatGroup.add(sMesh);

        // Glowing 3D status beacon cylinder on active turn or golden 3D crown on winner
        if (isTurn && p.alive) {
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.08, 24),
            new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
          );
          halo.rotation.x = -Math.PI / 2;
          halo.position.y = 0.02;
          seatGroup.add(halo);
          pulsingMeshes.push(halo);
        }
        if (isWin) {
          const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), brassMat);
          crown.position.set(0, 0.48, 0);
          seatGroup.add(crown);
          pulsingMeshes.push(crown);
        }

        dynGroup.add(seatGroup);
        clickables.push(sMesh);
      });
    }

    vp.setOnFrame((dt, elapsed) => {
      pulsingMeshes.forEach((m) => {
        if (m.geometry?.type === "OctahedronGeometry") {
          m.rotation.y += dt * 2.2;
          m.position.y = 0.48 + Math.sin(elapsed * 3.5) * 0.08;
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
  //          + 3D STACKED DECKS (3/4/5) + GLOSSY CYLINDRICAL+BALL WOODEN PAWNS
  // =========================================================================
  function mountActivityBoard3D(container, initialData, onInteract) {
    const THREE = global.THREE;
    const vp = createOrbitViewport(container, {
      bgColor: 0x161210,
      defaultHeight: 430,
      defaultTheta: 0,
      defaultPhi: 0.44,
      topPhi: 0.04,
      defaultRadius: 19.5,
      topRadius: 18.8,
      minRadius: 3.6, // Gallery-like deep zoom right down onto a single cell & pawn!
      maxRadius: 34,
      panLimit: 8.0,
      onTap: (payload) => onInteract?.(payload),
    });
    if (!vp) return null;

    const { scene, clickables } = vp;

    // Warm Natural Living-Room Tabletop Lighting
    scene.add(new THREE.AmbientLight(0xfff7ed, 0.72));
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

    // Room floor plane
    const roomFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 54),
      new THREE.MeshStandardMaterial({ color: 0x221b16, roughness: 0.92 })
    );
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.y = -4.6;
    roomFloor.receiveShadow = true;
    scene.add(roomFloor);

    // 1. REAL 3D WALNUT WOODEN TABLE WITH 4 LEGS UNDERNEATH THE BOARD!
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

    // 3. THREE PHYSICAL 3D STACKED CARD DECKS (5, 4, 3) ON RIGHT SIDE OF BOARD (Photo 1 & Photo 2!)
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

    function makeDeckTopTexture(num) {
      const c = document.createElement("canvas");
      c.width = 256; c.height = 360;
      const ctx = c.getContext("2d");
      // White crisp card border
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 256, 360);
      // Dark green pebbled Activity card back
      ctx.fillStyle = "#1f5939";
      ctx.fillRect(14, 14, 228, 332);
      // Subtle pebbled dots
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < 160; i++) {
        ctx.fillRect((i * 53) % 220 + 16, (i * 89) % 324 + 16, 4, 4);
      }
      // Tilted golden-orange ACTIVITY header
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
      // Giant iconic bold orange number (5 / 4 / 3) with crisp black outline
      ctx.font = "900 170px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#111827";
      ctx.strokeText(String(num), 128, 222);
      ctx.fillStyle = "#f97316";
      ctx.fillText(String(num), 128, 222);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    const deckSideTex = makeDeckSideTexture();
    const deckSideMat = new THREE.MeshStandardMaterial({ map: deckSideTex, roughness: 0.72 });
    const deckMeshes = [];
    [
      { pts: 5, z: -2.45 },
      { pts: 4, z: 0.25 },
      { pts: 3, z: 2.95 },
    ].forEach(({ pts, z }) => {
      const topMat = new THREE.MeshStandardMaterial({ map: makeDeckTopTexture(pts), roughness: 0.42 });
      const stack = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.56, 2.38),
        [deckSideMat, deckSideMat, topMat, deckSideMat, deckSideMat, deckSideMat]
      );
      stack.position.set(3.45, boardH + 0.28, z);
      stack.castShadow = true;
      stack.receiveShadow = true;
      stack.userData.tapPayload = { kind: "deck", points: pts };
      deckGroup.add(stack);
      deckMeshes.push(stack);
    });

    // 4. AUTHENTIC GLOSSY 3D WOODEN CYLINDRICAL+SPHERICAL PAWN GEOMETRY (Photo 2!)
    // Lathe profile: flat base -> slight bevel -> smooth wooden cylinder body -> carved neck -> spherical ball head!
    const pawnPts = [];
    pawnPts.push(new THREE.Vector2(0.0, 0.0));
    pawnPts.push(new THREE.Vector2(0.24, 0.0));
    pawnPts.push(new THREE.Vector2(0.25, 0.04));
    pawnPts.push(new THREE.Vector2(0.24, 0.54));
    pawnPts.push(new THREE.Vector2(0.20, 0.58));
    pawnPts.push(new THREE.Vector2(0.14, 0.62)); // carved neck groove under ball head
    // Spherical ball head centered at y = 0.82, r = 0.22
    const headCy = 0.82, headR = 0.22;
    for (let i = 0; i <= 14; i++) {
      const a = -Math.PI * 0.38 + (i / 14) * (Math.PI * 0.88);
      const r = Math.max(0.002, Math.cos(a) * headR);
      const y = headCy + Math.sin(a) * headR;
      pawnPts.push(new THREE.Vector2(r, y));
    }
    pawnPts.push(new THREE.Vector2(0.0, headCy + headR));
    const pawnGeo = new THREE.LatheGeometry(pawnPts, 28);
    pawnGeo.computeVertexNormals();

    // Dynamic state tracking for board texture + animated pawns
    let lastBoardSig = "";
    let cellCenters3D = []; // [{ x, z }] in world space on board top
    const pawnGroup = new THREE.Group();
    scene.add(pawnGroup);
    const pawnObjects = new Map(); // id -> { mesh, curX, curZ, targetX, targetZ, hopT, startX, startZ }
    let canPickDecks = false;

    function rebuildBoardTexture(boardColors) {
      const total = Math.max(2, boardColors.length);
      const cols = 4; // 4 main columns per snake row matches Photo 1's exact clean large tiles!
      // Row 0 has Start tile on the right (index 0 -> top-right next to 4-color diamond!)
      // Let's lay out all cells in a crisp winding snake inside left 72% of board!
      const cw = 1536, ch = 1920;
      const c = document.createElement("canvas");
      c.width = cw; c.height = ch;
      const ctx = c.getContext("2d");

      // 1. Forest-green pebbled cardboard texture
      ctx.fillStyle = "#24583b";
      ctx.fillRect(0, 0, cw, ch);
      // Fine realistic cardboard pebble grain
      for (let i = 0; i < 6500; i++) {
        const gx = (i * 997) % cw;
        const gy = (i * 613) % ch;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.055)";
        ctx.fillRect(gx, gy, 4, 4);
      }
      // Subtle radial lighting vignette on board
      const vig = ctx.createRadialGradient(cw * 0.45, ch * 0.45, 180, cw * 0.5, ch * 0.5, ch * 0.65);
      vig.addColorStop(0, "rgba(255,255,255,0.06)");
      vig.addColorStop(1, "rgba(0,0,0,0.18)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, cw, ch);

      // 2. Crisp bright red outer cardboard border (Photo 1!)
      ctx.strokeStyle = "#e02424";
      ctx.lineWidth = 34;
      ctx.strokeRect(17, 17, cw - 34, ch - 34);

      // 3. Iconic ACTIVITY Original logos (top + flipped bottom, Photo 1!)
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

      // 4. Compute exact winding snake cell rectangles (Photo 1 layout!)
      // Left track area: x from 95 to 1055 (width 960), y from 175 to ch - 175 (height 1570)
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
        // Row 0 starts from RIGHT (col 3 -> 2 -> 1 -> 0) just like Photo 1 (arrow pointing left!),
        // Row 1 goes LEFT to RIGHT (0 -> 1 -> 2 -> 3), etc.!
        const cIdx = r % 2 === 0 ? (cols - 1 - colInRow) : colInRow;
        const x = trackL + cIdx * cellW;
        const y = startY + r * cellH;
        rects.push({ idx: i, r, cIdx, x, y, w: cellW, h: cellH, cx: x + cellW / 2, cy: y + cellH / 2 });
      }

      // Draw continuous thick white outer backing behind snake track (Photo 1!)
      ctx.fillStyle = "#ffffff";
      rects.forEach((rc) => {
        ctx.beginPath();
        ctx.roundRect(rc.x - 10, rc.y - 10, rc.w + 20, rc.h + 20, 26);
        ctx.fill();
      });

      // Draw each colorful Activity tile with crisp white borders & authentic cartoon art!
      rects.forEach((rc) => {
        const colKey = boardColors[rc.idx] || "white";
        const hex = ACT_COLORS[colKey] || "#ffffff";
        const type = ACT_TYPE_BY_COLOR[colKey] || "draw";

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rc.x + 4, rc.y + 4, rc.w - 8, rc.h - 8, 14);
        ctx.fillStyle = hex;
        ctx.fill();
        // Subtle glossy top highlight inside tile
        const hg = ctx.createLinearGradient(rc.x, rc.y, rc.x, rc.y + rc.h);
        hg.addColorStop(0, "rgba(255,255,255,0.22)");
        hg.addColorStop(0.5, "rgba(255,255,255,0.0)");
        hg.addColorStop(1, "rgba(0,0,0,0.08)");
        ctx.fillStyle = hg;
        ctx.fill();
        ctx.restore();

        // Authentic cartoon illustration inside cell!
        if (rc.idx === 0) {
          drawActivityGlyph(ctx, "start", rc.cx, rc.cy, Math.min(rc.w, rc.h) * 0.72);
        } else if (rc.idx === total - 1) {
          // Mini checkered finish flag icon inside last tile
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

        // Crisp readable small step number in corner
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

      // 5. Iconic Top-Right 4-Color START DIAMOND (Photo 1!)
      const startRc = rects[0];
      if (startRc) {
        const dx = startRc.x + startRc.w + 96;
        const dy = startRc.cy;
        const dsz = 58;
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

      // 6. Iconic Bottom-Right CHECKERED FINISH DIAMOND (Photo 1!)
      const endRc = rects[rects.length - 1];
      if (endRc) {
        const fx = trackR + 104;
        const fy = endRc.cy;
        const fsz = 26;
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

      // Apply CanvasTexture to top face of 3D cardboard board
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 8;
      if (boardMesh.material[2].map) boardMesh.material[2].map.dispose();
      boardMesh.material[2].map = tex;
      boardMesh.material[2].color.set(0xffffff);
      boardMesh.material[2].needsUpdate = true;

      // Convert pixel cell centers -> 3D world coords on top of boardMesh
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
      clickables.length = 0;
      if (canPickDecks) {
        deckMeshes.forEach((dm) => clickables.push(dm));
      }

      // Update glossy wooden 3D pawns on their cells (proportional size, smooth arc hop!)
      const pawns = data.pawns || [];
      const aliveIds = new Set(pawns.map((p) => p.id));
      for (const [pid, rec] of pawnObjects.entries()) {
        if (!aliveIds.has(pid)) {
          pawnGroup.remove(rec.mesh);
          rec.mesh.material?.dispose?.();
          pawnObjects.delete(pid);
        }
      }

      // Group pawns by cell index so multiple pawns stand neatly side-by-side without overlapping!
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
        // Arrange up to 6 pawns cleanly inside the tile footprint
        let ox = 0, oz = 0;
        if (count === 2) {
          ox = (bIdx === 0 ? -0.30 : 0.30);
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
      });
    }

    vp.setOnFrame((dt, elapsed) => {
      // Animate smooth parabolic 3D pawn hops & gentle active highlight bob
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
      // Subtle hover pulse on physical 3/4/5 decks when it's your turn to pick a card!
      deckMeshes.forEach((dm, i) => {
        dm.position.y = boardH + 0.28 + (canPickDecks ? Math.sin(elapsed * 3.8 + i) * 0.055 : 0);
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
