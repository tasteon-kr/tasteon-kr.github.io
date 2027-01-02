/* TASTE ON · v11.2 서비스워커 — HTML·app.js·styles.css·charts.js 는 항상 Network-First
   · 온라인이면 항상 최신 서버 파일을 먼저 가져오고(HTTP 캐시 우회), 오프라인일 때만 캐시로 폴백한다.
   · install: skipWaiting() / activate: 이전 캐시 전부 삭제 + clients.claim() → 새 버전이 바로 적용된다.
   · Supabase REST/Auth/Storage·/api/ 응답은 절대 캐시하지 않는다(항상 네트워크).
   · v11.0: 독립 대문(랜딩) · v11.1: 모바일 ⌘K 팔레트 × 닫기 · v11.2: 내부 전 탭 대문 톤 통일 + 메뉴 5개 + 네트워크 우선 셸 */
const CACHE_NAME = "tasteon-shell-v1102-unified";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./charts.js",
  "./app.js",
  "./manifest.json",
  "./favicon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./assets/mascot-flame-240.png"
];
/* Network-First 대상: 내비게이션(HTML) + 앱 셸(JS/CSS) — 해시·쿼리(?v=)는 경로 비교에서 제외 */
const NETWORK_FIRST_PATHS = ["/", "/index.html", "/styles.css", "/app.js", "/charts.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      /* HTTP 캐시(max-age)를 건너뛰고 최신 셸 파일을 받아 캐시에 넣는다 */
      .then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("message", (event) => {
  if (event && event.data && event.data.type === "SKIP_WAITING") { try { self.skipWaiting(); } catch (e) { /* noop */ } }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      /* 이전 버전 캐시 전부 삭제(현재 캐시만 유지) */
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isDbRequest(url) {
  // Supabase REST/Auth/Storage 또는 /api/ 경로는 캐시 금지
  if (/\/(rest|auth|functions|storage|realtime)\/v1\//.test(url.pathname)) return true;
  if (/\/api\//.test(url.pathname)) return true;
  if (url.hostname.indexOf("supabase") >= 0) return true;
  return false;
}

function isNetworkFirst(url) {
  let p = url.pathname;
  const base = new URL("./", self.location.href).pathname; // 예: /tasteon-kr.github.io/ 또는 /
  if (p.indexOf(base) === 0) p = "/" + p.slice(base.length);
  return NETWORK_FIRST_PATHS.indexOf(p) >= 0;
}

async function networkFirst(req, event, cacheKey) {
  const cache = await caches.open(CACHE_NAME);
  try {
    // 브라우저 HTTP 캐시를 우회해 항상 서버의 최신 파일을 먼저 확인한다.
    const res = await fetch(req, { cache: "no-store" });
    if (res && res.ok) {
      try { await cache.put(cacheKey || req, res.clone()); } catch (e) { /* noop */ }
      return res;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    return hit || res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const fallback = await cache.match("./index.html") || await cache.match("./");
    return fallback || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // 외부 응답은 가로채지 않음(캐시 0)
  if (isDbRequest(url)) return;                    // DB 응답은 캐시하지 않음

  // 1) 화면 내비게이션(HTML) — 온라인이면 항상 최신 index.html, 오프라인만 캐시 폴백
  if (req.mode === "navigate") {
    const indexKey = new URL("./index.html", self.location.href).href;
    event.respondWith(networkFirst(req, event, indexKey));
    return;
  }

  // 2) 앱 셸(HTML·app.js·styles.css·charts.js) — Network-First, 오프라인 시에만 캐시 폴백
  if (isNetworkFirst(url)) {
    event.respondWith(networkFirst(req, event));
    return;
  }

  // 3) 그 외 동일 출처 GET(아이콘·manifest 등): 캐시 우선(셸 프리캐시만), 없으면 네트워크
  url.hash = "";
  if (url.search || !SHELL.some((item) => new URL(item, self.location.href).href === url.href)) return;
  event.respondWith(caches.open(CACHE_NAME).then((cache) => cache.match(req))
    .catch(() => undefined).then((hit) => hit || fetch(req)));
});
