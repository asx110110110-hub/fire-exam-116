const CACHE_NAME = "fire-exam-116-v4.1.0";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./favicon.svg",
  "./src/main.js",
  "./src/core/utils.js",
  "./src/core/storage.js",
  "./src/core/scoring.js",
  "./src/core/ai.js",
  "./src/data/config.js",
  "./src/data/laws.js",
  "./src/data/chapters.js",
  "./src/data/questions.js",
  "./src/data/essays.js",
  "./src/data/bankLoader.js",
  "./src/data/past_exams/fire_law.json",
  "./src/data/past_exams/fire_sci.json",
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
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first with offline cache fallback:
// Online mobile/tablet PWA users get fresh deployments immediately on load;
// offline users fall back seamlessly to the cached bundle.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
