// 《紙雕小鎮：打字物語》輕量 PWA Service Worker
// 策略：/api/* 一律走網路；圖片/字型/vendor/three 獨立長效快取；HTML 網路優先；JS/CSS/JSON 採 stale-while-revalidate（先秒開快取、背景更新）
// Exclude /admin assets from stale-while-revalidate so staff immediately receive updates
const ADMIN_ASSET_RE = /\/(admin(\.html)?\/?|js\/admin\.js|js\/admin_theater\.js|js\/admin_exam\.js|css\/admin_v2\.css|css\/admin_cap\.css)(\?|$)/;
const CACHE_NAME = "typing-town-app-v418";
const STATIC_CACHE = "typing-town-static-v5";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles.css",
  "./css/theater.css",
  "./js/theater_data.js",
  "./js/theater_parser.js",
  "./js/theater_audio.js",
  "./js/audio_manager.js",
  "./js/theater_puppets.js",
  "./js/theater_stage.js",
  "./js/theater_ui.js",
  "./js/district_models_3d.js",
  "./js/district_world_3d.js",
  "./js/rich_tooltip.js",
  "./reference/extracted/theme_tokens.css",
  "./reference/extracted/leaderboard_plaza_styles.css",
  "./js/default_plaza_scene.json",
  "./js/districts/science_ecosystem_v1.json",
  "./js/districts/english_harbor_v1.json",
  "./js/districts/math_geometry_v1.json",
  "./questions/shared/paired_edu.json",
  "./questions/shared/town_prompts.json",
  "./questions/shared/zh_practice.json",
  "./questions/shared/principal_exam.json",
  "./questions/shared/study_vocab.json",
];
const PRECACHE_STATIC_URLS = [
  "./assets/town_bg.jpg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {}),
      caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_STATIC_URLS)).catch(() => {}),
    ])
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== STATIC_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || ADMIN_ASSET_RE.test(url.pathname)) return;
  if (url.pathname.endsWith("/manifest.webmanifest")) return;
  // Let browser handle MP4 byte-range requests natively (avoids Safari 200 vs 206 video quirks)
  if (/\.mp4$/i.test(url.pathname)) return;

  const isHeavyStatic = url.pathname.startsWith("/assets/")
    || url.pathname.startsWith("/vendor/three/")
    || /\.(png|jpg|jpeg|webp|svg|ico|woff2|ttf)$/i.test(url.pathname);

  if (isHeavyStatic) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((resp) => {
            if (resp && resp.status === 200) {
              cache.put(req, resp.clone()).catch(() => {});
            }
            return resp;
          });
        })
      )
    );
    return;
  }

  // App JS / CSS / JSON: stale-while-revalidate (instant boot from cache, refresh in background)
  const isSwrAsset = /\.(js|css|json)$/i.test(url.pathname) && req.mode !== "navigate";
  if (isSwrAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkPromise = fetch(req)
            .then((resp) => {
              if (resp && resp.status === 200) {
                cache.put(req, resp.clone()).catch(() => {});
              }
              return resp;
            })
            .catch(() => null);
          if (cached) {
            event.waitUntil(networkPromise);
            return cached;
          }
          return networkPromise.then((resp) => resp || Response.error());
        })
      )
    );
    return;
  }

  // HTML / navigations / other: network-first with cache fallback
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.status === 200 && !resp.redirected) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(req).then((cached) => {
        if (cached) return cached;
        if (req.mode === "navigate") return caches.match("./index.html");
        return Response.error();
      }))
  );
});
