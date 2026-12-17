// Netz zuerst, Cache als Rückfall: online immer aktuell, offline voll nutzbar.
// Auf n-brand.github.io teilen sich alle Projekte den Cache-Speicher, darum das Präfix.
const PREFIX = "learn-";
const CACHE = PREFIX + "v1";
const TIMEOUT_MS = 3000;

const SHELL = [
    "./",
    "css/styles.css",
    "js/app.js",
    "js/logic.js",
    "js/art.js",
    "fonts/nunito-latin.woff2",
    "manifest.webmanifest",
    "icons/favicon.png",
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/icon-maskable-512.png",
    "icons/apple-touch-icon.png",
    "quizzes/index.json"
];

async function precache() {
    const list = await (await fetch("quizzes/index.json", { cache: "no-cache" })).json();
    const files = [...SHELL, ...list.map((file) => "quizzes/" + file)];
    const cache = await caches.open(CACHE);
    await cache.addAll(files.map((url) => new Request(url, { cache: "no-cache" })));
}

self.addEventListener("install", (event) => {
    event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names
            .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
            .map((name) => caches.delete(name)));
        await self.clients.claim();
    })());
});

async function respond(event) {
    const url = new URL(event.request.url);
    url.search = "";
    url.hash = "";
    // "/learn/" und "/learn/index.html" sind dieselbe Seite.
    const key = url.href.replace(/\/index\.html$/, "/");
    const cache = await caches.open(CACHE);

    const network = fetch(event.request.url, { cache: "no-cache" }).then(async (response) => {
        if (response.ok) await cache.put(key, response.clone());
        return response;
    });
    event.waitUntil(network.catch(() => {}));

    const cached = await cache.match(key);
    if (!cached) return network;

    const timeout = new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS, cached));
    const fresh = network.then((response) => (response.ok ? response : cached), () => cached);
    return Promise.race([fresh, timeout]);
}

self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);
    if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
    event.respondWith(respond(event));
});
