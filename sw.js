// Service worker: keeps a copy of the app on the device so it opens offline.
//
// BUILD is replaced with a hash of the published files when the app is
// published (scripts/stamp-build.js), so every published change makes a new
// worker and the app offers "Update now". While it is "dev" (running from
// this repo on localhost), pages come from the network first so edits show
// at once, and the saved copy is used only when the network fails.
//
// It stores only the app's own files. Family data lives in IndexedDB and
// localStorage and is never touched here.

const BUILD = "ea5b1da247111bce";
const PREFIX = "pathway-hub-app-";
const CACHE = PREFIX + BUILD;

// Every file in app/ except this one. tests/pwa.test.js checks the list.
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "styles.css",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/favicon-32.png",
  "icons/logo.png",
  "icons/logo-mark.png",
  "data/guardrails.js",
  "data/agree.js",
  "data/costs.js",
  "data/decisions.js",
  "data/examples.js",
  "data/exams.js",
  "data/guidance.js",
  "data/next-steps.js",
  "data/parent-guide.js",
  "data/packs.js",
  "data/pilot.js",
  "data/pathway.js",
  "data/prepare.js",
  "data/profile.js",
  "data/universities.js",
  "data/schools/index.js",
  "data/schools/other.js",
  "data/schools/tanglin.js",
  "data/skills.js",
  "data/subjects.js",
  "data/task-bank.js",
  "js/agree.js",
  "js/backup.js",
  "js/branch.js",
  "js/calendar.js",
  "js/cards.js",
  "js/coming-up.js",
  "js/db.js",
  "js/demo.js",
  "js/dom.js",
  "js/entries.js",
  "js/focus.js",
  "js/film.js",
  "js/menu.js",
  "js/feelings.js",
  "js/next-steps.js",
  "js/progress.js",
  "js/reports.js",
  "js/requests.js",
  "js/results.js",
  "js/uni-asks.js",
  "js/interests.js",
  "js/lock.js",
  "js/logos.js",
  "js/matcher.js",
  "js/main.js",
  "js/merge.js",
  "js/migrate.js",
  "js/money.js",
  "js/profile.js",
  "js/pwa.js",
  "js/recorder.js",
  "js/reflection.js",
  "js/roadmap.js",
  "js/schema.js",
  "js/settings.js",
  "js/store.js",
  "js/strengths.js",
  "js/noticed.js",
  "js/task-bank.js",
  "js/terms.js",
  "js/usage.js",
  "js/version.js",
  "js/views/agree-view.js",
  "js/views/backup-view.js",
  "js/views/cards-view.js",
  "js/views/menu-view.js",
  "js/views/requests-view.js",
  "js/views/results-view.js",
  "js/views/coming-up-view.js",
  "js/views/composer-view.js",
  "js/views/guardrails-view.js",
  "js/views/guide-view.js",
  "js/views/lock-view.js",
  "js/views/money-view.js",
  "js/views/parent-view.js",
  "js/views/pilot-view.js",
  "js/views/prepare-view.js",
  "js/views/privacy-view.js",
  "js/views/profile-view.js",
  "js/views/record-view.js",
  "js/views/example-view.js",
  "js/views/film-view.js",
  "js/activity.js",
  "js/views/roadmap-view.js",
  "js/views/student-path.js",
  "js/views/student-view.js",
  "js/views/tasks-view.js",
  "js/views/term-view.js",
  "js/views/university-view.js",
  "js/views/year-path.js",
  "vendor/fonts/geist-mono-latin-wght-normal.woff2",
  "vendor/fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  "vendor/fonts/source-serif-4-latin-wght-italic.woff2",
  "vendor/fonts/source-serif-4-latin-wght-normal.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // "reload" skips the browser's HTTP cache, so a new version never
      // saves an old copy of a file.
      cache.addAll(FILES.map((path) => new Request(path, { cache: "reload" }))),
    ),
  );
  // The first install takes over at once. A later one waits until the
  // user taps "Update now", so a page never runs old and new files together.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "update-now") self.skipWaiting();
});

async function fromCache(request) {
  const cache = await caches.open(CACHE);
  if (request.mode === "navigate") {
    // Any page address (including ?demo=1) opens the one app page.
    return (await cache.match("index.html")) ?? (await cache.match("./"));
  }
  return cache.match(request, { ignoreSearch: true });
}

async function cacheFirst(request) {
  const saved = await fromCache(request);
  if (saved) return saved;
  return fetch(request);
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(request.mode === "navigate" ? "index.html" : request, response.clone());
    }
    return response;
  } catch (err) {
    const saved = await fromCache(request);
    if (saved) return saved;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Only the app's own files. Anything else goes straight to the network.
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  // Logos are never published, so a published copy answers "none" itself,
  // online or off.
  if (BUILD !== "dev" && url.pathname.endsWith("/logos/index.json")) {
    event.respondWith(new Response("{}", { headers: { "Content-Type": "application/json" } }));
    return;
  }
  event.respondWith(BUILD === "dev" ? networkFirst(request) : cacheFirst(request));
});
