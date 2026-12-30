// Modular New Year Holiday Theme (toggleable via DEFAULT_NEW_YEAR_ENABLED or Settings)
export const DEFAULT_NEW_YEAR_ENABLED = true;

let nyEnabled = (() => {
  const saved = localStorage.getItem("spy_new_year_enabled");
  return saved === null ? DEFAULT_NEW_YEAR_ENABLED : saved === "true";
})();

let nyMusicEnabled = (() => {
  const saved = localStorage.getItem("spy_new_year_music");
  return saved === null ? true : saved === "true";
})();

export function isNewYearEnabled() {
  return nyEnabled;
}

export function setNewYearEnabled(val) {
  nyEnabled = Boolean(val);
  localStorage.setItem("spy_new_year_enabled", String(nyEnabled));
  syncSnowfall();
  if (observedRoot) applyNewYearDecor(observedRoot);
}

export function isNewYearMusicEnabled() {
  return nyMusicEnabled;
}

export function setNewYearMusicEnabled(val) {
  nyMusicEnabled = Boolean(val);
  localStorage.setItem("spy_new_year_music", String(nyMusicEnabled));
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

function buildSnowcapHtml(variantIdx) {
  const v = ((variantIdx % SNOWCAP_PATHS.length) + SNOWCAP_PATHS.length) % SNOWCAP_PATHS.length;
  const gradId = `nySnowG${v}`;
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
  window.addEventListener("resize", resize);

  let lastT = performance.now();
  const tick = (now) => {
    if (!snowCanvas || !nyEnabled) {
      window.removeEventListener("resize", resize);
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

export function initNewYearTheme(rootEl) {
  observedRoot = rootEl;
  syncSnowfall();
  applyNewYearDecor(rootEl);

  if (rootEl && typeof MutationObserver !== "undefined") {
    const obs = new MutationObserver(() => {
      if (!nyEnabled || decorQueued) return;
      decorQueued = true;
      requestAnimationFrame(() => {
        decorQueued = false;
        applyNewYearDecor(rootEl);
      });
    });
    obs.observe(rootEl, { childList: true, subtree: true });
  }
}
