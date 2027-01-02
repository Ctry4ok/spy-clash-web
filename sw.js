const CACHE_NAME = "spy-clash-v156";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles.css?v=156",
  "./app.js?v=156",
  "./i18n.js?v=88",
  "./sfx.js?v=156",
  "./newyear.js?v=156",
  "./qr.js?v=88",
  "./progression.js?v=156",
  "./public_rooms.js?v=156",
  "./profile.js?v=156",
  "./mafia.js?v=156",
  "./mafia_names.js?v=124",
  "./bunker.js?v=156",
  "./bunker_art.js?v=156",
  "./bunker_recap.js?v=156",
  "./assets/bunker_cards.json?v=103",
  "./whoami.js?v=156",
  "./crocodile.js?v=156",
  "./alias.js?v=156",
  "./unified_server.js?v=156",
  "./activity.js?v=156",
  "./admin.js?v=156",
  "./assets/gibdd_cards.json?v=156",
  "./assets/whoami_words.json?v=88",
  "./assets/crocodile_words.json?v=118",
  "./assets/activity_cards.json?v=88",
  "./lib/three.min.js?v=88",
  "./lib/scene3d.js?v=106",
  "./icon-512.png?v=11",
  "./assets/spy.jpg",
  "./assets/3d/bunker_table_3d.jpg?v=83",
  "./assets/3d/activity_felt_3d.jpg?v=83",
  "./assets/3d/card_back_3d.jpg?v=83",
  "./assets/3d/icon_spy_3d.jpg?v=88",
  "./assets/3d/icon_whoami_3d.jpg?v=88",
  "./assets/3d/icon_crocodile_3d.jpg?v=88",
  "./assets/3d/alias_circle_3d.png?v=156",
  "./assets/frames/g5_cloud_white.png?v=156",
  "./assets/frames/g5_cloud_turq.png?v=156",
  "./assets/frames/g5_hat.png?v=156",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((c) => Promise.all(PRECACHE_URLS.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.hostname.includes("firebaseio.com") ||
    url.hostname.includes("firebasedatabase.app")
  ) {
    return;
  }

  // Для картинок карт, бойцов, способностей, аватаров и звуков - Cache-First (мгновенная загрузка)
  if (
    url.pathname.includes("/assets/cards/") ||
    url.pathname.includes("/assets/gibdd/") ||
    url.pathname.includes("/assets/bunker_cards/") ||
    url.pathname.includes("/assets/classic_spy/") ||
    url.pathname.includes("/assets/mafia/") ||
    url.pathname.includes("/assets/cr_sounds/") ||
    url.pathname.includes("/assets/brawlers/") ||
    url.pathname.includes("/assets/brawl_abilities/") ||
    url.pathname.includes("/assets/brawl_voices/") ||
    url.pathname.includes("/assets/hs_heropowers/") ||
    url.pathname.includes("/assets/mc_mobs/") ||
    url.pathname.includes("/assets/mc_eggs/") ||
    url.pathname.includes("/assets/mc_drops/") ||
    url.pathname.includes("/assets/mc_sounds/") ||
    url.pathname.includes("/assets/dota2_heroes/") ||
    url.pathname.includes("/assets/dota2_renders/") ||
    url.pathname.includes("/assets/dota2_items/") ||
    url.pathname.includes("/assets/dota2_abilities/") ||
    url.pathname.includes("/assets/dota2_voices_en/") ||
    url.pathname.includes("/assets/dota2_voices_ru/") ||
    url.pathname.includes("/assets/variants/") ||
    url.pathname.includes("/assets/sfx/") ||
    url.pathname.includes("/assets/music/") ||
    url.pathname.includes("/assets/avatars/") ||
    url.pathname.includes("/assets/avatars_meme/") ||
    /\/assets\/cat_[^/]+\.png$/i.test(url.pathname) ||
    url.pathname.endsWith("/spy.jpg")
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((resp) => {
          if (resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return resp;
        });
      })
    );
    return;
  }

  // Для HTML/JS/CSS - Network-First с cache: "no-store" (чтобы браузер никогда не держал старую версию)
  event.respondWith(
    fetch(event.request, { cache: "no-store" })
      .then((resp) => {
        if (resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
