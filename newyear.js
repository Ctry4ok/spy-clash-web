// Modular New Year Holiday Theme (controlled via DEFAULT_NEW_YEAR_ENABLED in code)
export const DEFAULT_NEW_YEAR_ENABLED = true;

let nyEnabled = DEFAULT_NEW_YEAR_ENABLED;
let nyMusicEnabled = (() => {
  try {
    const saved = localStorage.getItem("spy_menu_music_enabled");
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
})();

export function isNewYearEnabled() {
  return nyEnabled;
}

export function setNewYearEnabled(val) {
  nyEnabled = Boolean(val);
  syncSnowfall();
  if (observedRoot) applyNewYearDecor(observedRoot);
}

export function isNewYearMusicEnabled() {
  return nyMusicEnabled;
}

export function setNewYearMusicEnabled(val) {
  nyMusicEnabled = Boolean(val);
  try { localStorage.setItem("spy_menu_music_enabled", String(nyMusicEnabled)); } catch {}
}

// 6 distinct organic snowdrift silhouettes (viewBox 0 0 240 24) so every button looks unique!
const SNOWCAP_PATHS = [
  // 0: Fluffy left pillow + gentle right drift with tiny drip (great for PLAY button)
  "M 6,6 C 18,-1 44,-1 64,4 C 82,8 102,1 126,3 C 154,5 178,-1 206,3 C 222,5 232,6 234,9 C 234,12 224,13 214,10 C 202,7 192,15 182,12 C 170,9 156,14 142,10 C 122,5 104,17 88,13 C 74,9 58,15 44,12 C 28,9 16,16 10,12 C 6,10 4,8 6,6 Z",
  // 1: Thick right drift + subtle left frost
  "M 8,7 C 24,3 42,6 64,4 C 92,1 118,5 148,1 C 176,-2 208,0 232,7 C 235,9 233,15 224,15 C 212,15 206,20 198,17 C 190,14 182,11 168,12 C 150,13 136,8 118,10 C 98,12 80,8 62,11 C 44,14 26,9 14,12 C 7,13 5,9 8,7 Z",
  // 2: Twin snow mounds with center icicle dip
  "M 6,7 C 22,0 56,-1 82,5 C 100,9 112,3 124,6 C 138,10 158,-1 190,1 C 214,2 228,5 234,8 C 235,12 222,14 210,12 C 194,10 182,16 168,13 C 152,10 134,19 124,17 C 114,15 106,10 92,12 C 72,15 56,11 40,15 C 24,18 12,13 6,10 Z",
  // 3: Heavy left snowbank tapering softly to the right
  "M 6,6 C 24,-2 62,-2 96,3 C 122,7 146,4 176,5 C 202,6 222,5 233,8 C 235,10 226,12 214,10 C 196,8 180,11 162,9 C 142,8 122,14 102,12 C 80,10 66,19 52,16 C 38,13 26,18 14,14 C 6,11 4,8 6,6 Z",
  // 4: Wavy triple-ridge snowdrift
  "M 7,7 C 26,0 52,2 72,5 C 94,8 114,-1 140,2 C 166,5 186,0 212,3 C 226,5 233,7 234,10 C 233,13 218,14 204,11 C 188,8 176,16 160,13 C 144,10 128,15 112,12 C 94,9 82,16 66,13 C 48,10 30,15 16,12 C 8,10 5,9 7,7 Z",
  // 5: Center cozy mound with asymmetrical hanging drips
  "M 8,8 C 28,4 58,4 82,1 C 108,-2 142,-2 168,2 C 194,6 218,4 232,8 C 234,11 224,13 212,11 C 196,9 184,13 170,11 C 154,9 144,18 134,16 C 122,14 110,11 94,14 C 76,17 62,10 44,12 C 28,14 16,12 8,10 Z",
];

let snowGradSeq = 0;

function buildSnowcapHtml(variantIdx) {
  const v = ((variantIdx % SNOWCAP_PATHS.length) + SNOWCAP_PATHS.length) % SNOWCAP_PATHS.length;
  const gradId = `nySnowG_${v}_${++snowGradSeq}`;
  return `
    <svg class="ny-snowcap" viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="68%" stop-color="#eef8ff" />
          <stop offset="100%" stop-color="#c9e6ff" />
        </linearGradient>
      </defs>
      <path d="${SNOWCAP_PATHS[v]}" fill="url(#${gradId})" />
      <path d="${SNOWCAP_PATHS[v]}" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="0.9" />
    </svg>
  `;
}

const SANTA_HAT_HTML = `
  <svg class="ny-santa-hat" viewBox="0 0 72 72" aria-hidden="true">
    <defs>
      <linearGradient id="nyHatRed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ef233c" />
        <stop offset="55%" stop-color="#c1121f" />
        <stop offset="100%" stop-color="#780000" />
      </linearGradient>
      <linearGradient id="nyHatFur" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="100%" stop-color="#dceeff" />
      </linearGradient>
      <filter id="nyHatShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="rgba(0,0,0,0.45)" />
      </filter>
    </defs>
    <g filter="url(#nyHatShadow)">
      <!-- Red velvet hat body drooping over the top-right corner -->
      <path d="M 10,27 C 16,9 38,5 52,16 C 63,25 65,42 58,54 C 54,52 50,47 48,40 C 46,32 39,28 28,28 Z" fill="url(#nyHatRed)" />
      <!-- Velvet highlight -->
      <path d="M 17,22 C 23,12 37,10 47,17 C 40,15 28,17 21,23 Z" fill="rgba(255,255,255,0.22)" />
      <!-- Fluffy scalloped white fur cuff hugging the corner -->
      <path d="M 6,27 C 6,22 12,20 17,22 C 21,19 28,19 32,22 C 37,20 44,21 48,25 C 52,25 55,29 52,33 C 48,36 42,35 38,33 C 33,36 26,36 21,33 C 16,36 9,35 7,31 C 6,30 6,28 6,27 Z" fill="url(#nyHatFur)" stroke="rgba(200,228,255,0.7)" stroke-width="0.9" />
      <!-- Hanging pom-pom -->
      <g class="ny-santa-pom">
        <circle cx="58" cy="57" r="7.2" fill="url(#nyHatFur)" stroke="rgba(200,228,255,0.75)" stroke-width="0.9" />
        <circle cx="55.8" cy="54.8" r="2.2" fill="rgba(255,255,255,0.9)" />
      </g>
    </g>
  </svg>
`;

function stableHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function applyNewYearDecor(root) {
  if (!root) return;
  document.documentElement.classList.toggle("ny-theme", nyEnabled);

  if (!nyEnabled) {
    root.querySelectorAll(".ny-snowcap, .ny-santa-hat").forEach((el) => el.remove());
    root.querySelectorAll(".ny-has-snow").forEach((el) => el.classList.remove("ny-has-snow"));
    return;
  }

  // Target main buttons & category/mode cards
  const targets = root.querySelectorAll(
    ".start-play-btn, .start-settings-btn, .btn-gold, .glass-card.clickable"
  );

  let idx = 0;
  targets.forEach((el) => {
    if (el.dataset.nySkip === "1") return;
    const isPlay = el.classList.contains("start-play-btn");
    const isSettings = el.classList.contains("start-settings-btn");
    el.classList.add("ny-has-snow");

    if (!el.querySelector(":scope > .ny-snowcap")) {
      const key = (el.id || "") + "|" + (el.textContent || "").trim().slice(0, 24);
      const variant = isPlay ? 0 : isSettings ? 1 : (stableHash(key) + idx) % SNOWCAP_PATHS.length;
      el.insertAdjacentHTML("afterbegin", buildSnowcapHtml(variant));
    }

    if (isPlay && !el.querySelector(":scope > .ny-santa-hat")) {
      el.insertAdjacentHTML("beforeend", SANTA_HAT_HTML);
    }
    idx++;
  });
}

// Lightweight falling snow canvas overlay
let snowCanvas = null;
let snowRaf = 0;
let snowResizeHandler = null;
let flakes = [];

function initFlakes(w, h) {
  const count = Math.min(46, Math.max(28, Math.floor((w * h) / 14000)));
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1.4 + Math.random() * 2.8,
    vy: 0.45 + Math.random() * 1.05,
    vx: (Math.random() - 0.5) * 0.35,
    phase: Math.random() * Math.PI * 2,
    sway: 0.3 + Math.random() * 0.6,
    alpha: 0.32 + Math.random() * 0.52,
  }));
}

function stopSnowfall() {
  if (snowRaf) {
    cancelAnimationFrame(snowRaf);
    snowRaf = 0;
  }
  if (snowResizeHandler) {
    window.removeEventListener("resize", snowResizeHandler);
    snowResizeHandler = null;
  }
  if (snowCanvas) {
    snowCanvas.remove();
    snowCanvas = null;
  }
}

function startSnowfall() {
  if (snowCanvas) return;
  const c = document.createElement("canvas");
  c.id = "ny-snow-canvas";
  c.className = "ny-snow-canvas";
  c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  snowCanvas = c;

  const ctx = c.getContext("2d");
  const resize = () => {
    if (!snowCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    snowCanvas.width = Math.floor(w * dpr);
    snowCanvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!flakes.length) initFlakes(w, h);
  };
  resize();
  snowResizeHandler = resize;
  window.addEventListener("resize", resize);

  let lastT = performance.now();
  const tick = (now) => {
    if (!snowCanvas || !nyEnabled) {
      stopSnowfall();
      return;
    }
    const dt = Math.min(48, now - lastT) / 16.67;
    lastT = now;
    if (!document.hidden) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.018 * dt;
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
        if (f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        }
        if (f.x < -10) f.x = w + 10;
        if (f.x > w + 10) f.x = -10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 247, 255, ${f.alpha.toFixed(2)})`;
        ctx.fill();
      }
    }
    snowRaf = requestAnimationFrame(tick);
  };
  snowRaf = requestAnimationFrame(tick);
}

export function syncSnowfall() {
  if (nyEnabled) startSnowfall();
  else stopSnowfall();
}

let observedRoot = null;
let decorQueued = false;
let applyingDecor = false;

export function initNewYearTheme(rootEl) {
  observedRoot = rootEl;
  syncSnowfall();
  applyNewYearDecor(rootEl);

  if (rootEl && typeof MutationObserver !== "undefined") {
    const obs = new MutationObserver(() => {
      if (!nyEnabled || decorQueued || applyingDecor) return;
      decorQueued = true;
      requestAnimationFrame(() => {
        decorQueued = false;
        applyingDecor = true;
        try {
          applyNewYearDecor(rootEl);
        } finally {
          applyingDecor = false;
        }
      });
    });
    obs.observe(rootEl, { childList: true, subtree: true });
  }
}

// ===== Victory Confetti & Golden Sparks + Snowflakes =====
export function triggerVictoryConfetti() {
  const c = document.createElement("canvas");
  c.className = "ny-fx-canvas";
  c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  const ctx = c.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  c.width = Math.floor(w * dpr);
  c.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ["#f5df99", "#d4af37", "#ffffff", "#b3e5fc", "#ffd54f", "#4ade80"];
  const parts = Array.from({ length: 85 }, () => {
    const fromLeft = Math.random() < 0.5;
    const angle = fromLeft ? -Math.PI * (0.18 + Math.random() * 0.34) : -Math.PI * (0.48 + Math.random() * 0.34);
    const spd = 6 + Math.random() * 9;
    return {
      x: fromLeft ? w * 0.14 : w * 0.86,
      y: h * 0.65,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 2,
      size: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      isSnow: Math.random() < 0.32,
      life: 1.0,
    };
  });

  const t0 = performance.now();
  let lastT = t0;
  const loop = (now) => {
    const dt60 = Math.min(2.2, Math.max(0.15, (now - lastT) / 16.667));
    lastT = now;
    const elapsed = now - t0;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of parts) {
      p.vy += 0.22 * dt60;
      p.vx *= Math.pow(0.985, dt60);
      p.x += p.vx * dt60;
      p.y += p.vy * dt60;
      p.rot += p.vrot * dt60;
      p.life = Math.max(0, 1 - elapsed / 2600);
      if (p.life <= 0 || p.y > h + 30) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.isSnow) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
      }
      ctx.restore();
    }
    if (alive > 0 && elapsed < 2700) {
      requestAnimationFrame(loop);
    } else {
      c.remove();
    }
  };
  requestAnimationFrame(loop);
}

// ===== Distinct Multi-Color New Year Midnight Rocket Fireworks =====
export function triggerNewYearFireworks() {
  const c = document.createElement("canvas");
  c.className = "ny-fx-canvas";
  c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);
  const ctx = c.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  c.width = Math.floor(w * dpr);
  c.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const palettes = [
    ["#ff3b5c", "#ff9e00", "#fff0a8"],
    ["#00e5ff", "#3b82f6", "#e0f7fa"],
    ["#c084fc", "#ec4899", "#fdf2f8"],
    ["#4ade80", "#facc15", "#ffffff"],
    ["#f97316", "#ef4444", "#fde047"],
  ];

  const bursts = [];
  const spawnBurst = (delayMs, cx, cy, pal) => {
    setTimeout(() => {
      const count = 44;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const spd = 2.2 + Math.random() * 5.8;
        bursts.push({
          x: cx,
          y: cy,
          px: cx,
          py: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: pal[i % pal.length],
          alpha: 1.0,
          decay: 0.014 + Math.random() * 0.012,
        });
      }
    }, delayMs);
  };

  const shots = [
    [0, w * 0.25, h * 0.26, palettes[0]],
    [340, w * 0.74, h * 0.22, palettes[1]],
    [700, w * 0.50, h * 0.18, palettes[2]],
    [1150, w * 0.28, h * 0.36, palettes[3]],
    [1550, w * 0.72, h * 0.34, palettes[4]],
    [2050, w * 0.48, h * 0.24, palettes[0]],
    [2550, w * 0.32, h * 0.20, palettes[1]],
    [2950, w * 0.68, h * 0.26, palettes[2]],
  ];
  shots.forEach(([d, x, y, p]) => spawnBurst(d, x, y, p));

  const t0 = performance.now();
  let lastT = t0;
  const loop = (now) => {
    const dt60 = Math.min(2.2, Math.max(0.15, (now - lastT) / 16.667));
    lastT = now;
    const elapsed = now - t0;
    ctx.clearRect(0, 0, w, h);
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.px = b.x;
      b.py = b.y;
      b.vy += 0.075 * dt60;
      const damp = Math.pow(0.975, dt60);
      b.vx *= damp;
      b.vy *= damp;
      b.x += b.vx * dt60;
      b.y += b.vy * dt60;
      b.alpha -= b.decay * dt60;
      if (b.alpha <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.px, b.py);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (elapsed < 4700 || bursts.length > 0) {
      requestAnimationFrame(loop);
    } else {
      c.remove();
    }
  };
  requestAnimationFrame(loop);
}

// ===== New Year Countdown (Jan 1, 00:00:00 local time) =====
let countdownTimer = null;
let celebratedYear = Number(localStorage.getItem("spy_ny_celebrated_year") || 0);

export function getNewYearCountdownInfo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0 = Jan, 11 = Dec
  const d = now.getDate();
  // Jan 1..Jan 7 -> celebrate current year!
  if (m === 0 && d <= 7) {
    return { reached: true, targetYear: y, days: 0, hours: 0, mins: 0, secs: 0 };
  }
  const targetYear = y + 1;
  const target = new Date(targetYear, 0, 1, 0, 0, 0, 0);
  const diff = Math.max(0, target.getTime() - now.getTime());
  if (diff <= 0) {
    return { reached: true, targetYear, days: 0, hours: 0, mins: 0, secs: 0 };
  }
  const totalSec = Math.floor(diff / 1000);
  return {
    reached: false,
    targetYear,
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    mins: Math.floor((totalSec % 3600) / 60),
    secs: totalSec % 60,
  };
}

export function renderNewYearCountdownHtml(isEn = false) {
  if (!nyEnabled) return "";
  const info = getNewYearCountdownInfo();
  const pad = (n) => String(n).padStart(2, "0");
  if (info.reached) {
    return `
      <div class="ny-countdown-card reached" id="ny-countdown-box" title="${isEn ? "Tap to replay fireworks!" : "Нажмите для праздничного салюта!"}">
        <div class="ny-cd-title">🎄 ${isEn ? `HAPPY NEW YEAR ${info.targetYear}!` : `С НОВЫМ ${info.targetYear} ГОДОМ!`} 🎆</div>
        <div class="ny-cd-sub">${isEn ? "Tap for fireworks & cheer!" : "Нажмите для фейерверка и УРА!"}</div>
      </div>
    `;
  }
  return `
    <div class="ny-countdown-card" id="ny-countdown-box">
      <div class="ny-cd-label">✨ ${isEn ? `COUNTDOWN TO ${info.targetYear}` : `ДО НОВОГО ${info.targetYear} ГОДА`} ✨</div>
      <div class="ny-cd-grid">
        <div class="ny-cd-cell"><b id="ny-cd-d">${pad(info.days)}</b><span>${isEn ? "days" : "дн"}</span></div>
        <div class="ny-cd-sep">:</div>
        <div class="ny-cd-cell"><b id="ny-cd-h">${pad(info.hours)}</b><span>${isEn ? "hrs" : "ч"}</span></div>
        <div class="ny-cd-sep">:</div>
        <div class="ny-cd-cell"><b id="ny-cd-m">${pad(info.mins)}</b><span>${isEn ? "min" : "м"}</span></div>
        <div class="ny-cd-sep">:</div>
        <div class="ny-cd-cell"><b id="ny-cd-s">${pad(info.secs)}</b><span>${isEn ? "sec" : "с"}</span></div>
      </div>
    </div>
  `;
}

export function stopNewYearCountdownTick() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

export function startNewYearCountdownTick(onMidnightCelebrate, isEn = false) {
  stopNewYearCountdownTick();
  if (!nyEnabled) return;

  const box = document.getElementById("ny-countdown-box");
  const info0 = getNewYearCountdownInfo();
  if (info0.reached) {
    if (celebratedYear !== info0.targetYear) {
      celebratedYear = info0.targetYear;
      localStorage.setItem("spy_ny_celebrated_year", String(celebratedYear));
      triggerNewYearFireworks();
      if (onMidnightCelebrate) onMidnightCelebrate();
    }
    if (box) {
      box.onclick = () => {
        triggerNewYearFireworks();
        if (onMidnightCelebrate) onMidnightCelebrate();
      };
    }
    return;
  }

  const pad = (n) => String(n).padStart(2, "0");
  countdownTimer = setInterval(() => {
    const curBox = document.getElementById("ny-countdown-box");
    if (!curBox) {
      stopNewYearCountdownTick();
      return;
    }
    const info = getNewYearCountdownInfo();
    if (info.reached) {
      stopNewYearCountdownTick();
      celebratedYear = info.targetYear;
      localStorage.setItem("spy_ny_celebrated_year", String(celebratedYear));
      curBox.classList.add("reached");
      curBox.innerHTML = `
        <div class="ny-cd-title">🎄 ${isEn ? `HAPPY NEW YEAR ${info.targetYear}!` : `С НОВЫМ ${info.targetYear} ГОДОМ!`} 🎆</div>
        <div class="ny-cd-sub">${isEn ? "Tap for fireworks & cheer!" : "Нажмите для фейерверка и УРА!"}</div>
      `;
      curBox.onclick = () => {
        triggerNewYearFireworks();
        if (onMidnightCelebrate) onMidnightCelebrate();
      };
      triggerNewYearFireworks();
      if (onMidnightCelebrate) onMidnightCelebrate();
      return;
    }
    const dEl = document.getElementById("ny-cd-d");
    const hEl = document.getElementById("ny-cd-h");
    const mEl = document.getElementById("ny-cd-m");
    const sEl = document.getElementById("ny-cd-s");
    if (dEl) dEl.textContent = pad(info.days);
    if (hEl) hEl.textContent = pad(info.hours);
    if (mEl) mEl.textContent = pad(info.mins);
    if (sEl) sEl.textContent = pad(info.secs);
  }, 1000);
}

