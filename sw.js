/* TASTE ON · v11.0 최소 서비스워커 — 오프라인 셸(HTML·CSS·JS·manifest·아이콘)만 캐시, Supabase 응답 캐시 0
   - v10.0: 메가 리디자인(3단 레이아웃 · 인터랙티브 분석 대시보드 · 글로벌 레이더 · TASTE ON SIGNAL)
   - v10.1: 글자 잘림 전수 수정(제목·라벨 줄바꿈, 모바일 탭·소메뉴 줄바꿈) · 우측 레일 컴팩트 재배치(브랜드 카드 축소·실검 전체 보기 토글·광고 슬롯 첫 화면 노출)
   - v10.2: 홈 전면 재설계(통합 검색창·급상승 키워드 칩·1줄 헤드라인·인터랙티브 메인 차트·숫자 자랑 카드 제거) · 분석 탭 딥다이브(키워드 연령·성별·세부 제품명 드릴다운 · YouTube TOP 10~20 · 제조사·품목 시그널 · 원재료·수입단가 시그널)
   - v10.3: 전면 리뉴얼(순백 #FFFFFF 기본 + 옵시디언 #08090A 다크 토글 · 글래스 52px 탑바 + 34px 티커 · ⌘K 커맨드 팔레트 · 토스증권식 미니 시그널 4칸 · P0 데이터 신뢰도 7건 수정 · 해외 확장 데이터) · DB 응답 캐시 0 유지
   - v10.4: 홈 Bento Grid × Minimalism(일본 디자인 7원칙) — 상단 마키 티커·주식사이트 감성 제거 · 급상승 F&B 일간/주간 토글 · 홈 내부 총건수 비노출 · 오렌지 CTA 1곳
   - v11.0: 독립 대문(블랙키위식 랜딩) — 첫 화면 사이드바 0 · 2줄 카피 + 알약 검색창 + 급상승 칩 5 + 페이드 프리뷰 · 4단계 탭 · 대시보드 진입 시 기존 3단 화면 유지 · 좌상단 로고로 대문 복귀
   - DB·인증·트렌드 등 외부 API 응답은 절대 캐시하지 않는다(항상 네트워크). */
/* v9.2: WCAG AA 대비 보정 · 리포트 0건 키워드 제거 · 홈 '최근 7일 신상' 라벨·카테고리 칩 콤마 · 브랜드/제품명 정확·접두 우선 검색 정렬 · 미공개 가격 칩 · 제품 상세 #p= 딥링크 + 링크 복사 */
/* v10.0: PC 3단 레이아웃(좌측 소메뉴 · 우측 브랜드/실검/광고 레일) · 탭 개편(출시 캘린더·글로벌 신설) · API 원천명 → TASTE ON SIGNAL 자체 용어 · 홈 전면 개편 · 제품 DB 기업 필터 · 인터랙티브 SVG 대시보드 · 문의 창구 tasteon.kr@gmail.com 통일 */
const CACHE_NAME = "tasteon-shell-v1100-landing";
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

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      /* HTTP 캐시(max-age)를 건너뛰고 최신 셸 파일을 받아 캐시에 넣는다 */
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
