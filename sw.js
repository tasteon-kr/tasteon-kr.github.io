/* TASTE ON · v8.2 최소 서비스워커 — 오프라인 셸(HTML·CSS·manifest·아이콘)만 캐시, Supabase 응답 캐시 0
   - 오프라인 셸(HTML·manifest·아이콘)만 캐시한다.
   - DB·인증·트렌드 등 외부 API 응답은 절대 캐시하지 않는다(항상 네트워크). */
/* v8.6: PC DB 첫 화면 접기 + 검색 관련도순 정렬 + 0건 주제 제보 버튼 (v8.6b 컴팩트 간격 반영) */
/* v8.6.1: 모바일(≤768px) 제품 DB 상단 드롭다운(브랜드·정렬) 글씨 잘림 수정 CSS 반영 */
/* v8.6.2: 검색어 정규화(하이픈·공백·가운뎃점) · 노이즈 2건 삭제(4,531건) · 상단 2027 예정 단일 표기 · 중복검사 검색 1클릭 직행 · 온보딩 직군 필수 */
/* v8.7: 홈 🆕 최근 3일 신상(오늘/최근 3일/7일 · 오늘 KST 제품 NEW 배지) · KST 날짜 통일 · Lab 서버 검증(is_admin) + 수집·운영 현황 카드 · 최종 수집 성공 시각 표시 */
/* v8.8: 작성 기준 날짜 자동(DB 최신 updated_at·ops_status 기준) · 일별 DB 자동 동기화 반영(4,680건 · 361브랜드) */
/* v8.9: 제조사 5곳 124건 통합(4,804건 · 361브랜드) · 성과 배지 정리(86건) · 하드코딩 건수 동적 치환 · 스크랩 모순 상태 수정 · 유행 수명 차트 중복 렌더 수정 · 이번 주 신상 실제 주간 조회 */
/* v9.0: 품질 감사 승인 항목 정리(중복 10행 삭제 → 4,867건 · 361브랜드 · 성과 배지 77건 · 휴먼메이드 출시일 7.27 정정 · x0547 재작성) · CU 신상 73건 반영 · 제품 DB 동기화/트렌드 수집 시각 라벨 분리 */
const CACHE_NAME = "tasteon-shell-v905-review3";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./favicon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      /* v8.3: HTTP 캐시(max-age)를 건너뛰고 최신 셸 파일을 받아 캐시에 넣는다 */
      .then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("tasteon-shell-") && k !== CACHE_NAME).map((k) => caches.delete(k))))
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

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // 외부 응답은 가로채지 않음(캐시 0)
  if (isDbRequest(url)) return;                    // DB 응답은 캐시하지 않음

  // 설치한 셸만 사용한다. 임의 경로나 로그인 콜백이 첫 화면을 덮지 않도록 한다.
  url.hash = ""; // 탭·필터 해시는 셸 경로 비교에서만 제외한다.
  if (url.search || !SHELL.some(item => new URL(item, self.location.href).href === url.href)) return;
  if (req.mode === "navigate") {
    const entry = new URL("./", self.location.href);
    const index = new URL("./index.html", self.location.href);
    if (url.href !== entry.href && url.href !== index.href) return;
    event.respondWith(fetch(req).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(index.href)) || (await cache.match(entry.href)) || Response.error();
    }));
    return;
  }

  // 앱 캐시 이외의 동일 URL과 설치 이후의 다른 응답을 섞지 않는다.
  event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match(req))
    .catch(() => undefined).then(hit => hit || fetch(req)));
});
