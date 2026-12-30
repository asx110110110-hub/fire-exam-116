const CACHE_NAME = "fire-exam-116-v5.1.0";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./favicon.svg",
  "./firebase-applet-config.json",
  "./src/main.js",
  "./src/core/utils.js",
  "./src/core/lawFormat.js",
  "./src/core/storage.js",
  "./src/core/firebaseSync.js",
  "./src/core/scoring.js",
  "./src/core/ai.js",
  "./src/data/config.js",
  "./src/data/laws.js",
  "./src/data/chapters.js",
  "./src/data/questions.js",
  "./src/data/essays.js",
  "./src/data/bankLoader.js",
  "./src/data/past_exams/fire_law.json",
  "./src/data/past_exams/fire_law_116_drill.json",
  "./src/data/past_exams/fire_law_116_mastery.json",
  "./src/data/past_exams/fire_sci.json",
  "./src/data/past_exams/fire_sci_116_drill.json",
  "./src/data/past_exams/fire_sci_116_mastery.json",
  "./src/data/past_exams/phys_chem.json",
  "./src/data/past_exams/law_eng_113_115.json",
  "./src/data/past_exams/law_eng_111_112.json",
  "./src/data/past_exams/chinese.json",
  "./src/data/past_exams/essays_fire_law.json",
  "./src/data/past_exams/essays_fire_sci.json",
  "./src/data/past_exams/essays_chinese.json",
  "./src/ui/animations.js",
  "./src/ui/questionCard.js",
  "./src/ui/home.js",
  "./src/ui/progress.js",
  "./src/ui/coach.js",
  "./src/ui/practice.js",
  "./src/ui/wrong.js",
  "./src/ui/essay.js",
  "./src/ui/modals.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((asset) =>
          fetch(new Request(asset, { cache: "reload" }))
            .then((res) => (res && res.ok ? cache.put(asset, res) : null))
            .catch(() => null)
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first with HTTP cache revalidation & offline cache fallback (ignoreSearch):
// Online mobile/tablet PWA users get 100% consistent fresh modules immediately;
// offline users fall back seamlessly to the cached bundle.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => cached || caches.match("./index.html"))
      )
  );
});
