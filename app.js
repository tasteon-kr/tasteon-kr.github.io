/* ==========================================================================
   TASTE ON v11.2 — app.js
   · 독립 대문(랜딩): 해시 없음 / #landing → 블랙키위식 첫 화면(사이드바 0 · 2줄 카피 · 알약 검색 · 급상승 칩 5 · 페이드 프리뷰 · 4단계 탭)
   · 대시보드: 3단 레이아웃 · 홈 Bento Grid · ⌘K 팔레트 · 급상승 F&B 일간/주간 · 순백(#FFFFFF) 기본 + 옵시디언(#08090A) 다크
   · v11.2: 내부 전 탭 대문 톤 통일 · 상단 메뉴 5개(신상·출시 캘린더·분석·글로벌·리포트) · 스크랩=헤더 북마크 · 딥다이브 키워드 검색 지표 · TEMP_PUBLIC_BETA_OPEN
   · 라우터: 대문 #landing · 대시보드 #/tab/sub · 제품 상세 #p=<id> · 구버전 #tab= 호환
   · 모든 외부 문자열은 esc() 로 이스케이프, 출처 URL은 http(s)만 허용
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------- 0. Config ---------------- */
  const SB_URL = "https://mmvzfjkhjuehblrgpdvw.supabase.co";
  const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1tdnpmamtoanVlaGJscmdwZHZ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzODkwNzEsImV4cCI6MjExMzk2NTA3MX0.ffGvrxwDreOY-OHHtWRk-WgZ2vbngAlQp3yVz7xnhJA";
  const SITE_BASE = "https://tasteon-kr.github.io/";
  const MAIL = "tasteon.kr@gmail.com";
  const IG_URL = "https://www.instagram.com/tasteon.kr/";
  /* v9.2 정책 유지: 기기 3대 제한은 1/8 베타 전까지 비활성 */
  const DEVICE_LIMIT_ENABLED = false;
  /* v11.2: 지인 피드백용 임시 전체 오픈 스위치 — true면 로그인 없이 제품 DB 전체 조회(search_products_v2) 시도.
     서버 RLS/권한으로 막히면 에러 대신 정중히 안내하고 미리보기(search_products_preview) 50건으로 자동 폴백한다.
     임시 오픈 종료 시 false 로 바꾸면 기존 미리보기 동작으로 되돌아간다. */
  const TEMP_PUBLIC_BETA_OPEN = true;
  /* 🔒 Lab 탭은 v10.0에서도 비노출 유지 */
  const THEME_KEY = "tasteon_theme_v10";
  const SCRAP_KEY = "tasteon_scraps_v10";
  const CATS = ["편의점", "카페·베이커리", "QSR·외식", "식품·제과·빙과·음료"];
  const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const DOW = ["일", "월", "화", "수", "목", "금", "토"];

  /* v11.2: 상단 메뉴 5개 — 대문 헤더와 100% 동일(순서·명칭). 제품 DB는 신상 소메뉴, 출시 전 레이더는 분석 소메뉴, 스크랩은 헤더 북마크 아이콘 */
  const TABS = {
    home: { label: "신상", subs: [["brief", "오늘의 브리핑"], ["recent", "최근 3일 신상"], ["weekly", "주간 하이라이트"], ["db", "제품 DB"]] },
    calendar: { label: "출시 캘린더", subs: [["month", "월별 캘린더"], ["upcoming", "출시 예정 D-Day"]] },
    analysis: { label: "분석", subs: [["deep", "딥다이브"], ["overview", "종합 대시보드"], ["trend", "추이·계절"], ["brands", "기업 랭킹"], ["cost", "원가·교역 지표"], ["radar", "출시 전 레이더"]] },
    global: { label: "글로벌", subs: [["all", "요약·분석"], ["jp", "일본"], ["tw", "대만"], ["cn", "중국·홍콩"], ["us", "미국"], ["uk", "영국·유럽"], ["sea", "동남아·호주"]] },
    report: { label: "리포트", subs: [["month", "월간 리포트"], ["week", "주간 리포트"], ["annual", "연간 결산"]] }
  };
  const PSEUDO_TABS = { scraps: { label: "스크랩", subs: [["", "스크랩"]] } };
  /* 2단계 소메뉴(제품 DB · 출시 전 레이더) */
  const TAB_SUB2 = {
    home: { db: [["search", "제품 검색"], ["brands", "기업 찾기"]] },
    analysis: { radar: [["funnel", "출격 대기 레이더"], ["prepare", "신제품 준비 신호"], ["naming", "네이밍 선행 포착"], ["import", "해외 유입 신상"], ["ingredient", "원료·성분 트렌드"]] }
  };
  function tabMeta(tab) { return TABS[tab] || PSEUDO_TABS[tab] || null; }
  function sub2List(tab, sub) { const m = TAB_SUB2[tab]; return m && m[sub] ? m[sub] : null; }

  /* ---------------- 1. Utils ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function attr(s) { return esc(s); }
  const num = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const fmt = (v) => Math.round(num(v)).toLocaleString("ko-KR");
  function fmt1(v) { const x = num(v); return (Math.round(x * 10) / 10).toLocaleString("ko-KR"); }
  function fmtPct(v) { const x = num(v); return (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, "") + "%"; }
  function fmtUsd(v) {
    const x = num(v);
    if (Math.abs(x) >= 1e8) return (x / 1e8).toFixed(1).replace(/\.0$/, "") + "억 달러";
    if (Math.abs(x) >= 1e4) return (x / 1e4).toFixed(1).replace(/\.0$/, "") + "만 달러";
    return fmt(x) + " 달러";
  }
  function pad2(n) { return String(n).padStart(2, "0"); }
  /* KST 날짜(YYYY-MM-DD) — Intl 기반(시간대 고정, 12/31→1/1 경계 안전) */
  function todayKST() {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
      const o = {}; parts.forEach((p) => { o[p.type] = p.value; });
      if (o.year && o.month && o.day) return o.year + "-" + o.month + "-" + o.day;
    } catch (e) { /* fallback */ }
    const d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function ymNow() { return todayKST().slice(0, 7); }
  function ymAdd(ym, delta) {
    const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1);
  }
  function prevYm(ym) {
    if (!/^\d{4}-\d{2}$/.test(ym)) return "";
    return ymAdd(ym + "-01", -1);
  }
  function ymLabel(ym) { return /^\d{4}-\d{2}$/.test(String(ym)) ? (+ym.slice(0, 4)) + "년 " + (+ym.slice(5, 7)) + "월" : String(ym || ""); }
  function ymShort(ym) { return /^\d{4}-\d{2}$/.test(String(ym)) ? ym.slice(2, 4) + "." + ym.slice(5, 7) : String(ym || ""); }
  function yearLabelOf(ym) { return String(ym || "").slice(0, 4); }
  /* 데이터에 있는 (연-월) 키 — 2024년 이전·레거시 제외 */
  function dataMonthKeys() {
    return Object.keys(S().by_ym || {}).filter((k) => /^\d{4}-\d{2}$/.test(k) && k >= "2026-01").sort();
  }
  function latestFullYm() { return S().latest_full_month || dataMonthKeys()[dataMonthKeys().length - 1] || ymNow(); }
  function latestAnyYm() { return S().latest_month || dataMonthKeys()[dataMonthKeys().length - 1] || ymNow(); }
  function annualYear() { return String(latestFullYm()).slice(0, 4); }
  function addDays(iso, delta) {
    const p = iso.split("-").map(Number);
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + delta));
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function daysBetween(a, b) { return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000); }
  function dowOf(iso) { const p = iso.split("-").map(Number); return DOW[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()]; }
  function dotDate(iso) { return String(iso || "").replace(/-/g, "."); }
  function shortDate(iso) { const s = String(iso || ""); const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[2]) + "." + Number(m[3]) : s; }
  function timeKST(iso) {
    try { let x = String(iso || ""); if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(x) && !/([zZ]|[+-]\d{2}:?\d{2})$/.test(x)) x += "Z"; const d = new Date(x); if (isNaN(d)) return ""; const k = new Date(d.getTime() + 9 * 3600 * 1000); return k.getUTCFullYear() + "." + pad2(k.getUTCMonth() + 1) + "." + pad2(k.getUTCDate()) + " " + pad2(k.getUTCHours()) + ":" + pad2(k.getUTCMinutes()) + " KST"; } catch (e) { return ""; }
  }
  function safeUrl(u) {
    const s = String(u || "").trim();
    if (!/^https?:\/\//i.test(s)) return "";
    try { const x = new URL(s); if (x.protocol !== "http:" && x.protocol !== "https:") return ""; if (x.username || x.password) return ""; return x.href; } catch (e) { return ""; }
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
  function deltaBadge(v, label) {
    if (v == null || !isFinite(v)) return "";
    const up = v > 0.05, down = v < -0.05;
    const cls = up ? "up" : down ? "down" : "flat";
    const arrow = up ? "▲" : down ? "▼" : "–";
    const txt = (Math.abs(v) >= 100 ? Math.round(Math.abs(v)) : Math.round(Math.abs(v) * 10) / 10) + "%";
    return `<span class="delta ${cls}"${label ? ` title="${attr(label)}"` : ""}>${arrow} ${txt}</span>`;
  }
  function pctChange(cur, prev) { if (!prev || prev <= 0) return null; return ((cur - prev) / prev) * 100; }
  function prefersReduced() { try { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }

  /* ---------------- 2. Data state ---------------- */
  let STATS = null, RADAR_L = null, RADAR_S = null, GLOBAL = null, YOY = null, REALTIME = null, LIVE = null, OPENAPI = null, DEEP = null, SEARCHAD = null;
  let RECORD_TYPES = {}, TAG_FIX = {}, CVS = null, PRTIMES = null, FOODNEWS = null, OPENSUM = null, GYT = null, KAMIS = null;
  const SESSION = { busy: false, offline: false, bootAt: 0 };
  const state = {
    recent: { loading: true, items: [], total: 0, from: "", to: "" },
    scraps: new Set(),
    db: { q: "", brand: "", cat: "", sort: "recent", items: [], total: 0, loading: false, loaded: false, req: 0 },
    dirCat: "전체",
    cal: { month: "", selected: "" },
    calDetail: { date: "", loading: false, items: [], total: 0, req: 0 },
    gf: { q: "", cat: "", only: false, prCat: "", cvsSite: "", feedSrc: "" },
    repMonth: "",
    drill: { brand: "", loading: false, items: [], req: 0 },
    an: { period: "30d", compare: false, cat: "", brand: "", hide: { prev: false, ma: false }, zoom: null, heatSel: "", bcat: "전체", anim: "" },
    deep: { kw: "", ytAll: false, cust: "" },
    kamis: { q: "", cat: "", sort: "chg" },
    pal: { q: "", sel: 0, loading: false, products: [], recent: [] },
    resting: false,
    liveSpan: "day",
  };
  let route = { tab: "home", sub: "brief", sub2: "" };
  let detailBefore = null, DETAIL_ID = null, DB_FOCUS_PENDING = false;

  function loadScraps() { try { const a = JSON.parse(localStorage.getItem(SCRAP_KEY) || "[]"); state.scraps = new Set(Array.isArray(a) ? a.map(String) : []); } catch (e) { state.scraps = new Set(); } }
  function saveScraps() { try { localStorage.setItem(SCRAP_KEY, JSON.stringify(Array.from(state.scraps))); } catch (e) { /* noop */ } updateScrapCount(); }
  function updateScrapCount() {
    const el = $("#scrapCount"); if (!el) return;
    if (state.scraps.size > 0) { el.hidden = false; el.textContent = String(state.scraps.size > 99 ? "99+" : state.scraps.size); } else { el.hidden = true; el.textContent = "0"; }
    const nb = $("#scrapNavBtn");
    if (nb) nb.setAttribute("aria-label", state.scraps.size > 0 ? "스크랩 보기 (" + state.scraps.size + "건)" : "스크랩 보기");
  }

  async function fetchJSON(url, timeout) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), timeout || 9000) : null;
    try {
      const res = await fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) { return null; } finally { if (t) clearTimeout(t); }
  }
  async function sbRpc(fn, body) {
    try {
      const res = await fetch(SB_URL + "/rest/v1/rpc/" + fn, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body || {}),
      });
      const data = await res.json().catch(() => null);
      return { ok: res.ok, status: res.status, data };
    } catch (e) { return { ok: false, status: 0, data: null }; }
  }
  const KNOWN_X = {};
  function pGet(fn, body, timeout) {
    const key = fn + JSON.stringify(body || {});
    if (KNOWN_X[key]) return KNOWN_X[key];
    const p = sbRpc(fn, body).catch(() => ({ ok: false, data: null }));
    KNOWN_X[key] = p;
    return p;
  }
  function revertX(fn, body) { delete KNOWN_X[fn + JSON.stringify(body || {})]; }

  /* ---------------- 3. Data helpers ---------------- */
  function S() { return STATS || {}; }
  function byDateCount(iso) { return num((S().by_date || {})[iso]); }
  function rangeSum(from, to) {
    let s = 0; const bd = S().by_date || {};
    Object.keys(bd).forEach((k) => { if (k >= from && k <= to) s += num(bd[k]); });
    return s;
  }
  function daysRange(endISO, days) {
    const arr = []; for (let i = days - 1; i >= 0; i--) arr.push(addDays(endISO, -i)); return arr;
  }
  function brandObj(name) { return (S().brands || []).find((b) => b.brand === name) || null; }
  function brandsByCount(cat) {
    let list = (S().brands || []).slice();
    if (cat && cat !== "전체") list = list.filter((b) => b.main_cat === cat);
    return list.sort((a, b) => num(b.count) - num(a.count));
  }
  function topKeywordsInMonth(m, n) {
    const mm = (S().by_month_keyword || {})[String(m)] || {};
    return Object.keys(mm).map((k) => ({ keyword: k, count: num(mm[k]) })).sort((a, b) => b.count - a.count).slice(0, n || 6);
  }
  const RAW_CATS = ["편의점", "QSR·외식", "카페·베이커리", "식품·제과·빙과·음료"];
  const CAT_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
  function catColor(cat) { const i = RAW_CATS.indexOf(cat); return CAT_COLORS[i >= 0 ? i : 3]; }

  function recent3Range() { const to = todayKST(); return { from: addDays(to, -2), to }; }
  async function fetchRecent3() {
    const r = recent3Range();
    state.recent.from = r.from; state.recent.to = r.to; state.recent.loading = true;
    const res = await sbRpc("search_products_preview", { p_sort: "recent", p_date_from: r.from, p_date_to: r.to, p_limit: 50, p_offset: 0 });
    state.recent.loading = false;
    if (res.ok && res.data && Array.isArray(res.data.items)) {
      state.recent.items = res.data.items.map(mapRow);
      state.recent.total = num(res.data.total != null ? res.data.total : res.data.total_count);
    }
  }
  /* P0-3: 빌드·필터 공통 태그 교정(오분류 제거) + P0-4 record_type 배지 */
  function fixedKeywordsOf(id, arr) {
    const drop = TAG_FIX[String(id)] || [];
    return (Array.isArray(arr) ? arr.map(String) : []).filter((k) => drop.indexOf(k) < 0);
  }
  function recordTypeOf(id) { return RECORD_TYPES[String(id)] || "신제품"; }
  function rtBadgeHTML(rt) {
    if (!rt || rt === "신제품") return "";
    const cls = (rt === "할인 행사" || rt === "이벤트" || rt === "프로모션") ? "event" : (rt === "출시 예정") ? "soon" : "goods";
    return `<span class="rt-badge ${cls}">${esc(rt)}</span>`;
  }
  function mapRow(r) {
    const rel = String(r.release_date || "");
    const isDay = /^\d{4}-\d{2}-\d{2}$/.test(rel);
    const isMonth = /^\d{4}-\d{2}$/.test(rel);
    const id = String(r.id || "");
    const priceText = r.price_text == null || r.price_text === "" ? "미공개" : String(r.price_text);
    return {
      id, name: String(r.name || ""), brand: String(r.brand || ""), category: String(r.category || ""), sub_category: String(r.sub_category || ""),
      date: rel, dateLabel: isDay ? rel.replace(/-/g, ".") : (rel ? rel.replace("-", ".") + " 월 표기" : "일정 확인 중"),
      dateBasis: isDay ? "출시일 기준" : isMonth ? "출시월 기준(일자 미공개)" : "출시일 미확인",
      precision: isDay ? "day" : isMonth ? "month" : "unknown",
      price_text: priceText,
      price_krw: r.price_krw == null ? null : num(r.price_krw),
      priceNote: /할인|행사|정상가|~|∼/.test(priceText) ? "행사가·가격 범위가 섞여 있을 수 있어요" : "",
      keywords: fixedKeywordsOf(id, r.keywords),
      record_type: recordTypeOf(id),
      summary: String(r.summary || ""), highlight: String(r.highlight || "").trim(), item_type: String(r.item_type || "신상품"),
      source_url: safeUrl(r.source_url), age19: !!r.age19, is_highlight: !!r.is_highlight,
    };
  }
  function priceChip(p) {
    if (p.price_krw == null) return `<span class="chip line">가격 미공개</span>`;
    return `<span class="chip"${p.priceNote ? ` title="${attr(p.priceNote)}"` : ""}>${esc(fmt(p.price_krw))}원</span>`;
  }

  /* ---------------- 4. Global tip / toast / modal ---------------- */
  const tipEl = () => $("#tip");
  function tipShow(x, y, html) {
    const el = tipEl(); if (!el) return;
    el.innerHTML = html; el.hidden = false;
    const r = el.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 12;
    if (top + r.height > window.innerHeight - 8) top = y - r.height - 12;
    el.style.left = Math.max(6, left) + "px"; el.style.top = Math.max(6, top) + "px";
  }
  function tipHide() { const el = tipEl(); if (el) { el.hidden = true; } }
  window.TO = window.TO || {};
  TO.tipShow = tipShow; TO.tipHide = tipHide;

  let toastTimer = null;
  function showToast(msg, opts) {
    const el = $("#toast"); if (!el) return;
    opts = opts || {};
    el.innerHTML = `<span>${esc(msg)}</span>` + (opts.undoLabel ? `<button type="button" class="toast-act" data-act="toastundo">${esc(opts.undoLabel)}</button>` : "");
    toastState.undo = opts.onUndo || null;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.remove("show"); toastState.undo = null; }, opts.ms || 5000);
  }
  const toastState = { undo: null };

  const modalState = { lastFocus: null, onClose: null };
  function openModal(html, opts) {
    opts = opts || {};
    const root = $("#modalRoot");
    modalState.lastFocus = document.activeElement;
    modalState.onClose = opts.onClose || null;
    root.innerHTML = `<div class="modal-overlay" data-act="modalback"><div class="modal${opts.wide ? " wide" : ""}" role="dialog" aria-modal="true" aria-label="${attr(opts.label || "안내")}">` +
      `<button type="button" class="modal-close" data-act="modalclose" aria-label="닫기">✕</button>${html}</div></div>`;
    document.body.style.overflow = "hidden";
    const first = root.querySelector(".modal-close");
    if (first) first.focus();
    root.addEventListener("keydown", modalKeydown);
  }
  function closeModal() {
    const root = $("#modalRoot");
    if (!root.innerHTML) return;
    root.innerHTML = ""; root.removeEventListener("keydown", modalKeydown);
    document.body.style.overflow = "";
    if (modalState.lastFocus && modalState.lastFocus.focus) { try { modalState.lastFocus.focus(); } catch (e) { /* noop */ } }
    const cb = modalState.onClose; modalState.onClose = null; if (cb) cb();
  }
  function modalKeydown(e) {
    if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
    if (e.key !== "Tab") return;
    const root = $("#modalRoot");
    const f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', root).filter((el) => !el.disabled && el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  async function copyText(text, okMsg) {
    let ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { /* fallback */ }
    if (!ok) {
      try {
        const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.left = "-9999px";
        document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove();
      } catch (e) { ok = false; }
    }
    showToast(ok ? (okMsg || "복사했어요") : "복사가 안 됐어요. 길게 눌러 복사해 주세요.", { ms: 2600 });
  }

  /* ---------------- 5. Theme / tabs / router ---------------- */
  function applyTheme(mode) {
    const dark = mode === "dark";
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    const btn = $("#themeToggle");
    if (btn) {
      btn.setAttribute("aria-checked", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "라이트 모드로 전환" : "다크 모드로 전환");
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#08090A" : "#FFFFFF");
    const lbtn = $("#ldTheme");
    if (lbtn) {
      lbtn.setAttribute("aria-checked", dark ? "true" : "false");
      lbtn.setAttribute("aria-label", dark ? "라이트 모드로 전환" : "다크 모드로 전환");
    }
  }
  function initTheme() {
    let saved = null; try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* noop */ }
    if (!saved) saved = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    applyTheme(saved);
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = cur === "dark" ? "light" : "dark";
    applyTheme(next); try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* noop */ }
    if (!LANDING && (route.tab === "analysis" || route.tab === "global" || route.tab === "report" || route.tab === "home")) render({ fresh: false });
  }
  function moveTabInd() {
    const ind = $("#tabInd"); if (!ind) return;
    const btn = $(`#tabNav .tab-btn[data-tab="${route.tab}"]`);
    if (!btn || btn.offsetParent === null) { ind.style.width = "0px"; return; }
    ind.style.width = btn.offsetWidth + "px";
    ind.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop + btn.offsetHeight - 3}px)`;
  }
  function setTabsSelected() {
    $$("#tabNav .tab-btn").forEach((b) => { const on = b.getAttribute("data-tab") === route.tab; b.setAttribute("aria-selected", on ? "true" : "false"); });
    const btn = $(`#tabNav .tab-btn[data-tab="${route.tab}"]`);
    const nav = $("#tabNav");
    if (btn && nav && nav.scrollWidth > nav.clientWidth + 1 && btn.scrollIntoView) { try { btn.scrollIntoView({ inline: "nearest", block: "nearest" }); } catch (e) { /* noop */ } }
    const sb = $("#scrapNavBtn");
    if (sb) { if (route.tab === "scraps") sb.setAttribute("aria-current", "true"); else sb.removeAttribute("aria-current"); }
    moveTabInd();
  }
  /* v11.0: 독립 대문 — 해시 없음 / # / #landing / #/landing → 랜딩, 그 외는 대시보드 딥링크 그대로
     v11.2: 메뉴 5개 개편 — 구 딥링크(#/db/*, #/radar/*, #/scrap*, #tab=radar, #/report/monthly 등) 100% 호환 */
  function parseHash() {
    const h = location.hash || "";
    if (!h || h === "#" || h === "#/") return { landing: true };
    if (h === "#landing" || h === "#/landing") return { landing: true };
    if (/^#p=/.test(h)) return { product: decodeURIComponent(h.slice(3)), tab: "home", sub: "db", sub2: "search", viaProduct: true };
    /* 구 딥링크: #/db/search · #/db/brands → 신상 › 제품 DB */
    let m = h.match(/^#\/db(?:\/([^/?#]+))?/);
    if (m) return { tab: "home", sub: "db", sub2: m[1] === "brands" ? "brands" : "search" };
    /* 구 딥링크: #/radar/<sub> → 분석 › 출시 전 레이더 */
    m = h.match(/^#\/radar(?:\/([^/?#]+))?/);
    if (m) { const ss = ["funnel", "prepare", "naming", "import", "ingredient"]; return { tab: "analysis", sub: "radar", sub2: ss.includes(m[1]) ? m[1] : "funnel" }; }
    /* 스크랩: #/scrap · #/scraps · #/scraps/<any> → 헤더 북마크 화면 */
    if (/^#\/scraps?(?:\/|$)/.test(h)) return { tab: "scraps", sub: "", sub2: "" };
    m = h.match(/^#\/([a-z]+)(?:\/([^/?#]+))?(?:\/([^/?#]+))?/);
    if (m && TABS[m[1]]) {
      const tab = m[1]; const subs = TABS[tab].subs.map((x) => x[0]);
      let subRaw = m[2] || "";
      if (tab === "report" && subRaw === "monthly") subRaw = "month";
      if (tab === "report" && subRaw === "weekly") subRaw = "week";
      const sub = subRaw && subs.includes(subRaw) ? subRaw : subs[0];
      const s2 = sub2List(tab, sub); let sub2 = "";
      if (s2) { const k = m[3]; sub2 = k && s2.some((x) => x[0] === k) ? k : s2[0][0]; }
      return { tab, sub, sub2 };
    }
    /* 구버전 딥링크(#tab=radar) 호환 */
    const lg = h.match(/^#tab=([a-z]+)(?:&sub=([a-z]+))?/);
    if (lg) {
      const t = lg[1]; const sr = lg[2] || "";
      if (t === "scraps" || t === "scrap") return { tab: "scraps", sub: "", sub2: "" };
      if (t === "db") return { tab: "home", sub: "db", sub2: sr === "brands" ? "brands" : "search" };
      if (t === "radar") { const ss = ["funnel", "prepare", "naming", "import", "ingredient"]; return { tab: "analysis", sub: "radar", sub2: ss.includes(sr) ? sr : "funnel" }; }
      if (TABS[t]) {
        const subs = TABS[t].subs.map((x) => x[0]); const sub = sr && subs.includes(sr) ? sr : subs[0];
        const s2 = sub2List(t, sub);
        return { tab: t, sub, sub2: s2 ? s2[0][0] : "" };
      }
    }
    return null;
  }
  function navigate(tab, sub, opts) {
    opts = opts || {};
    /* 구 경로 호환: db → 신상 › 제품 DB · radar → 분석 › 출시 전 레이더 · scrap(s) → 스크랩 */
    if (tab === "db") { opts = { top: opts.top, sub2: sub === "brands" ? "brands" : "search" }; tab = "home"; sub = "db"; }
    else if (tab === "radar") { opts = { top: opts.top, sub2: ["funnel", "prepare", "naming", "import", "ingredient"].includes(sub) ? sub : "funnel" }; tab = "analysis"; sub = "radar"; }
    else if (tab === "scrap" || tab === "scraps") { tab = "scraps"; sub = ""; }
    if (!tabMeta(tab)) tab = "home";
    let target;
    if (tab === "scraps") {
      sub = ""; target = "#/scraps";
      if (LANDING) showLanding(false);
      if (location.hash === target) { route = { tab: "scraps", sub: "", sub2: "" }; render({ fresh: true }); return; }
      route = { tab: "scraps", sub: "", sub2: "" };
      location.hash = target;
      if (opts.top) scrollMainTop();
      return;
    }
    const subs = TABS[tab].subs.map((x) => x[0]);
    if (!sub || !subs.includes(sub)) sub = subs[0];
    const s2 = sub2List(tab, sub);
    let sub2 = "";
    if (s2) {
      const want = opts.sub2 || "";
      sub2 = want && s2.some((x) => x[0] === want) ? want : (route.tab === tab && route.sub === sub && route.sub2 && s2.some((x) => x[0] === route.sub2) && !want ? route.sub2 : s2[0][0]);
    }
    target = `#/${tab}/${sub}` + (sub2 ? `/${sub2}` : "");
    if (LANDING) showLanding(false);
    if (location.hash === target && route.tab === tab && route.sub === sub && (route.sub2 || "") === sub2) { render({ fresh: true }); return; }
    route = { tab, sub, sub2 };
    if (location.hash === target) { render({ fresh: true }); }
    else location.hash = target; // hashchange → render
    if (opts.top) scrollMainTop();
  }
  function scrollMainTop() {
    try { const y = $("#topbar").getBoundingClientRect().height + 6; window.scrollTo({ top: 0, behavior: prefersReduced() ? "auto" : "smooth" }); } catch (e) { /* noop */ }
  }
  function onHashChange() {
    const r = parseHash();
    if (r && r.landing) {
      if (DETAIL_ID) { DETAIL_ID = null; closeModal(); }
      showLanding(true);
      return;
    }
    if (r && r.viaProduct) {
      showLanding(false);
      route = { tab: "home", sub: "db", sub2: "search" };
      if (!DETAIL_ID) openProduct(r.product, true);
      return;
    }
    if (DETAIL_ID) { DETAIL_ID = null; closeModal(); }
    showLanding(false);
    if (!r) { route = { tab: "home", sub: "brief", sub2: "" }; history.replaceState(null, "", "#/home/brief"); render({ fresh: true }); return; }
    const tabChanged = r.tab !== route.tab;
    route = { tab: r.tab, sub: r.sub, sub2: r.sub2 || "" };
    if (!(r.tab === "home" && r.sub === "brief")) BZ_ENTERED = false;
    if (tabChanged) resetSubState(r.tab, r.sub);
    else if (r.tab === "home" && r.sub === "db" && !state.db.loaded && !state.db.loading) dbFetch();
    else if (r.tab === "scraps") ensureScrapsLoaded();
    render({ fresh: true });
    scrollMainTop();
  }
  function resetSubState(tab, sub) {
    if (tab === "home" && sub === "db" && !state.db.loaded && !state.db.loading) dbFetch();
    if (tab === "scraps") ensureScrapsLoaded();
    if (tab === "global") state.gf = { q: "", cat: "", only: false };
    if (tab === "analysis") { /* keep filters */ }
    if (tab === "report" && sub === "month" && !state.repMonth) state.repMonth = latestFullYm();
  }

  /* ---------------- 5-B. v11.0 독립 대문(Landing) ---------------- */
  let LANDING = false;          /* true면 대문 표시 중 — 앱 크롬·대시보드는 숨김 */
  let LANDING_BOUND = false;
  let LD_STEP = "1";
  function showLanding(on) {
    LANDING = !!on;
    document.documentElement.setAttribute("data-view", LANDING ? "landing" : "app");
    if (LANDING) {
      if (PAL.open) closePalette();
      try { const t = $("#tip"); if (t) t.hidden = true; } catch (e) { /* noop */ }
      try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
      renderLandingChips();
    }
  }
  /* 급상승 F&B 칩 5개 + 프리뷰 랭킹 — data/live_search_signals.json 연동(없으면 스켈레톤 유지, 가짜 값 없음) */
  function renderLandingChips() {
    const box = $("#ldChips");
    if (box && box.getAttribute("data-ready") !== "1") {
      const items = LIVE && LIVE.silgeom && Array.isArray(LIVE.silgeom.items) ? LIVE.silgeom.items.slice(0, 5) : null;
      if (items && items.length) {
        box.innerHTML = items.map((it) => `<button type="button" class="ld-chip" data-ld-kw="${attr(it.keyword)}"><span class="ld-chip-n">${num(it.rank) || ""}</span>${esc(it.keyword)}</button>`).join("");
        box.setAttribute("data-ready", "1");
      }
    }
    const rk = $("#ldMockRank");
    if (rk && LIVE && !rk.getAttribute("data-ready")) {
      const m = liveModel("day");
      const rows = (m.items || []).slice(0, 3).map((it, i) => {
        const v = m.source === "naver" ? fmt1(num(it.score)) : fmt(it.count);
        return `<li><span class="n">${i + 1}</span><span class="k">${esc(it.keyword)}</span><span class="v">${esc(v)}</span></li>`;
      }).join("");
      if (rows) { rk.innerHTML = rows; rk.setAttribute("data-ready", "1"); }
    }
  }
  function setLandingStep(n) {
    n = String(n || "1");
    if (!/^[1-4]$/.test(n)) n = "1";
    LD_STEP = n;
    $$("#ldSteps .ld-step").forEach((b) => {
      const on = b.getAttribute("data-ld-step") === n;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.setAttribute("tabindex", on ? "0" : "-1");
    });
    $$("#ldStage .ld-panel").forEach((p) => { if (p.getAttribute("data-ld-panel") === n) p.removeAttribute("hidden"); else p.setAttribute("hidden", ""); });
  }
  function landingSearch(q) {
    q = String(q || "").trim(); if (!q) return;
    state.db = { q: q, brand: "", cat: "", sort: "recent", rt: "all", items: [], total: 0, loading: false, loaded: false, req: state.db.req || 0 };
    /* 대시보드 제품 검색 화면이 이미 떠 있던 경우, 입력값 보존 로직이 옛 검색어를 되살리지 않도록 새 검색어로 맞춰 둔다 */
    const oldQ = $("#dbQ"); if (oldQ) oldQ.value = q;
    palPushRecent(q);
    showLanding(false);
    const target = "#/db/search";
    if (location.hash !== target) location.hash = target; else render({ fresh: true });
    dbFetch(); scrollMainTop();
  }
  function initLanding() {
    if (LANDING_BOUND) return; LANDING_BOUND = true;
    const lt = $("#ldTheme"); if (lt) lt.addEventListener("click", toggleTheme);
    const form = $("#ldSearchForm");
    if (form) form.addEventListener("submit", (e) => {
      e.preventDefault();
      const qi = $("#ldQ"); const q = qi ? qi.value.trim() : "";
      if (!q) { try { if (qi) qi.focus(); } catch (e2) { /* noop */ } return; }
      landingSearch(q);
    });
    const chips = $("#ldChips");
    if (chips) chips.addEventListener("click", (e) => {
      const b = e.target.closest ? e.target.closest("[data-ld-kw]") : null;
      if (!b) return;
      e.preventDefault();
      goKeyword(b.getAttribute("data-ld-kw") || "");
    });
    const steps = $("#ldSteps");
    if (steps) {
      steps.addEventListener("click", (e) => {
        const b = e.target.closest ? e.target.closest("[data-ld-step]") : null;
        if (b) setLandingStep(b.getAttribute("data-ld-step"));
      });
      steps.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const btns = $$("#ldSteps .ld-step"); if (!btns.length) return;
        const cur = Math.max(0, btns.findIndex((x) => x.getAttribute("aria-selected") === "true"));
        const nx = (cur + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length;
        e.preventDefault(); setLandingStep(btns[nx].getAttribute("data-ld-step")); try { btns[nx].focus(); } catch (e2) { /* noop */ }
      });
    }
    const mail = $("#ldMail"); if (mail) mail.addEventListener("click", () => copyText(mail.getAttribute("data-mail") || MAIL, "이메일 주소를 복사했어요"));
  }

  /* ---------------- 6. Layout: side, mobile subnav, rail, footer ---------------- */
  function renderSide() {
    const el = $("#sideNav"); if (!el) return;
    if (route.tab === "scraps") {
      el.innerHTML = `<div class="side-kicker">BOOKMARKS</div>` +
        `<div class="side-title">스크랩</div>` +
        `<nav class="side-nav" aria-label="스크랩 메뉴"><button type="button" class="side-link" data-act="goScraps" aria-current="true"><span>내 스크랩</span></button></nav>` +
        `<div class="side-meta"><div>제품 카드의 ★ 를 누르면 여기에 모여요</div><div>로그인하면 기기 간 저장됩니다 · 지금은 이 브라우저에만 저장돼요</div></div>`;
      return;
    }
    const t = TABS[route.tab];
    if (!t) return;
    const s2 = sub2List(route.tab, route.sub);
    el.innerHTML = `<div class="side-kicker">${route.tab === "global" ? "GLOBAL RADAR" : "MENU"}</div>` +
      `<div class="side-title">${esc(t.label)}</div>` +
      `<nav class="side-nav" aria-label="${attr(t.label)} 세부 메뉴">` +
      t.subs.map((x) => `<button type="button" class="side-link" data-act="sub" data-sub="${attr(x[0])}" aria-current="${route.sub === x[0] ? "true" : "false"}"><span>${esc(subLabel(x[0], x[1]))}</span></button>` +
        (route.sub === x[0] && s2 ? `<div class="side-sub2">${s2.map((y) => `<button type="button" class="side-link" data-act="sub2" data-sub2="${attr(y[0])}" aria-current="${(route.sub2 || s2[0][0]) === y[0] ? "true" : "false"}"><span>${esc(y[1])}</span></button>`).join("")}</div>` : "")).join("") +
      `</nav>` +
      `<div class="side-meta">` +
      `<div>기준 <b>${esc(dotDate(todayKST()))} KST</b></div>` +
      (route.tab === "home" ? "" : `<div>수록 <b>${fmt(num(S().total_products))}건</b> · <b>${fmt(num(S().total_brands))}개</b> 브랜드</div>`) +
      `<div>최신 집계 <b>${esc(ymLabel(latestFullYm()))}</b>${latestAnyYm() !== latestFullYm() ? " · 진행 중 <b>" + esc(ymShort(latestAnyYm())) + "</b>" : ""}</div>` +
      `<div>신호 업데이트 <b>${esc(RADAR_S && RADAR_S.generated_label ? RADAR_S.generated_label : "—")}</b></div>` +
      `</div>`;
  }
  function subLabel(key, label) {
    if (key === "annual") return annualYear() + " 연간 결산";
    return label;
  }
  function renderSubnavMobile() {
    const el = $("#subnavMobile"); if (!el) return;
    if (route.tab === "scraps") { el.innerHTML = ""; return; }
    const t = TABS[route.tab]; if (!t) return;
    const s2 = sub2List(route.tab, route.sub);
    el.innerHTML = t.subs.map((x) => `<button type="button" class="sub-chip" data-act="sub" data-sub="${attr(x[0])}" aria-current="${route.sub === x[0] ? "true" : "false"}">${esc(subLabel(x[0], x[1]))}</button>`).join("") +
      (s2 ? s2.map((y) => `<button type="button" class="sub-chip sub-chip-2" data-act="sub2" data-sub2="${attr(y[0])}" aria-current="${(route.sub2 || s2[0][0]) === y[0] ? "true" : "false"}">${esc(y[1])}</button>`).join("") : "");
  }
  function brandCardHTML() {
    return `<section class="rail-card brand-card" aria-label="TASTE ON 공식 채널">
      <div class="bc-head">
        <img class="bc-mascot" src="assets/mascot-flame-240.png" width="40" height="46" alt="TASTE ON 오렌지 불꽃 선글라스 캐릭터" loading="lazy">
        <div>
          <div class="bc-name">TASTE ON</div>
          <div class="bc-handle">@tasteon.kr · F&amp;B 신상 인텔리전스</div>
        </div>
      </div>
      <a class="bc-ig" href="${IG_URL}" target="_blank" rel="noopener noreferrer"><span>인스타그램 @tasteon.kr</span><span>바로가기 ↗</span></a>
      <div class="bc-mail-row">
        <span class="bc-mail-label">문의·제보</span>
        <a class="bc-mail" href="mailto:${MAIL}">${MAIL}</a>
        <button type="button" class="bc-copy" data-act="copy" data-copy="mail" data-val="${MAIL}" aria-label="이메일 주소 복사">복사</button>
      </div>
    </section>`;
  }

  /* ---------- v10.4 급상승 F&B — 일간(전일 검색 + 최근 24h 언급) / 주간(7일 종합) ---------- */
  function parseMentions(one) {
    const s = String(one || "");
    const mn = s.match(/뉴스\s*24h\s*([\d,]+)\s*건/);
    const mb = s.match(/블로그\s*(오늘|어제)\s*([\d,]+)\s*건/);
    const news = mn ? num(String(mn[1]).replace(/,/g, "")) : 0;
    const blog = mb ? num(String(mb[2]).replace(/,/g, "")) : null;
    return { news, blog, mention: news + (blog || 0) };
  }
  function liveSearchDay(kw) {
    const st = LIVE && LIVE.search_trend ? LIVE.search_trend : null;
    const ser = st && st.series_30d ? st.series_30d[kw] : null;
    if (!ser || !Array.isArray(ser.ratio) || !ser.ratio.length) return null;
    const r = ser.ratio;
    const date = Array.isArray(ser.dates) && ser.dates.length ? String(ser.dates[ser.dates.length - 1]) : "";
    return { latest: num(r[r.length - 1]), prev: r.length > 1 ? num(r[r.length - 2]) : null, date };
  }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  /* 일간 점수 = 전일 검색 지수(로그 정규화) 50% + 최근 24시간 뉴스·블로그 언급(로그 정규화) 50% → 0~100 */
  function dayRanking(weekItems) {
    const rows = (weekItems || []).map((it) => {
      const mt = parseMentions(it.one);
      const sd = liveSearchDay(it.keyword) || { latest: 0, date: "" };
      const sNorm = clamp01(Math.log10(1 + Math.max(0, sd.latest)) / 2);
      const mNorm = clamp01((Math.log10(1 + Math.max(0, mt.mention)) - 0.3) / 2.3);
      const score = Math.round(1000 * (0.5 * sNorm + 0.5 * mNorm)) / 10;
      return { keyword: it.keyword, score, latest: sd.latest, searchDate: sd.date, news: mt.news, blog: mt.blog, mention: mt.mention };
    });
    rows.sort((x, y) => y.score - x.score || String(x.keyword).localeCompare(String(y.keyword)));
    rows.forEach((r, i) => { r.rank = i + 1; });
    return rows;
  }
  function liveModel(span) {
    const sp = span === "day" || span === "week" ? span : (state.liveSpan === "day" ? "day" : "week");
    const ng = LIVE && LIVE.silgeom && Array.isArray(LIVE.silgeom.items) ? LIVE.silgeom.items : null;
    if (ng && ng.length) {
      const week = ng.map((it) => ({ rank: num(it.rank), keyword: String(it.keyword || ""), badge: String(it.badge || "—"), score: it.score, one: String(it.one_liner || "") }));
      if (sp === "day") {
        const day = dayRanking(week);
        const dd = day.length && day[0].searchDate ? day[0].searchDate : "";
        return {
          source: "naver", span: "day", searchDate: dd,
          items: day.map((d) => ({ rank: d.rank, keyword: d.keyword, score: d.score, badge: "—", one: "전일 검색 " + fmt1(d.latest) + " · 24h 언급 " + fmt(d.mention) + "건 (뉴스 " + fmt(d.news) + "건)" })),
          label: "일간 — 전일(" + (dd ? dotDate(dd) : "—") + ") 검색 지수 50% + 최근 24시간 뉴스·블로그 언급 50%",
          foot: "일간 · TASTE ON 자체 산식 점수 · " + timeKST(LIVE.generated_at_kst || LIVE.generated_at),
          short: "전일 검색 · 최근 24시간 언급",
          note: dd ? "전일(" + shortDate(dd) + ") 검색 + 최근 24시간 언급 기준" : "전일 검색 + 최근 24시간 언급 기준",
        };
      }
      return {
        source: "naver", span: "week", searchDate: "",
        items: week,
        label: "주간 — 최근 7일 검색 모멘텀·뉴스·블로그 언급 교차 신호",
        foot: "주간 · TASTE ON 자체 산식 점수 · " + timeKST(LIVE.generated_at_kst || LIVE.generated_at),
        short: "최근 7일 검색·언급 종합 · 하루 4회 집계",
        note: "최근 7일 검색·언급 종합 기준",
      };
    }
    const fb = (REALTIME && Array.isArray(REALTIME.keywords) ? REALTIME.keywords : []).slice(0, 10);
    return {
      source: "news", span: sp, searchDate: "",
      items: fb.map((k, i) => ({ rank: i + 1, keyword: String(k.keyword || ""), count: num(k.count), score: null, badge: "", one: "" })),
      label: "최근 7일 국내 뉴스 헤드라인 키워드 언급 수 (검색 연동 전 대체)",
      foot: "기준: 뉴스 키워드 언급 수" + (REALTIME && REALTIME.news_articles_count ? " · 기사 " + fmt(REALTIME.news_articles_count) + "건" : ""),
      short: "뉴스 키워드 언급 수 기준",
      note: "최근 7일 뉴스 언급 기준",
    };
  }
  function liveSegHTML() {
    const sp = state.liveSpan === "week" ? "week" : "day";
    return `<div class="seg live-seg" role="group" aria-label="급상승 F&amp;B 집계 기간 — 일간 또는 주간">` +
      `<button type="button" class="seg-btn" data-act="livespan" data-val="day" aria-pressed="${sp === "day"}" title="전일 검색 + 최근 24시간 언급">일간</button>` +
      `<button type="button" class="seg-btn" data-act="livespan" data-val="week" aria-pressed="${sp === "week"}" title="최근 7일 종합">주간</button></div>`;
  }
  function liveBoxHTML() {
    const m = liveModel();
    const rows = m.items.slice(0, 10).map((it, i) => {
      const val = m.source === "naver" ? fmt1(num(it.score)) + "점" : fmt(it.count) + "건";
      return `<li class="rk-row"><span class="rk-num">${i + 1}</span><button type="button" class="rk-kw" data-act="homekw" data-val="${attr(it.keyword)}"${it.one ? ` title="${attr(it.one)}"` : ""}>${esc(it.keyword)}</button><span class="rk-sc">${esc(val)}</span></li>`;
    }).join("");
    return `<section class="rail-card live-box" aria-label="급상승 F&amp;B 1~10위">
      <div class="rail-head"><span class="rail-title">급상승 F&amp;B</span>${liveSegHTML()}</div>
      <ol class="rk-list">${rows || `<li class="rk-empty">키워드를 불러오지 못했어요. <button type="button" class="link-btn" data-act="retry">다시 시도</button></li>`}</ol>
      <p class="rt-note">${esc(m.note)}</p>
    </section>`;
  }
  function adSlotHTML() {
    return `<section class="rail-card ad-slot" aria-label="광고 · 스폰서 배너 영역">
      <div class="ad-kicker stag"><i></i>AD · SPONSOR</div>
      <div class="ad-title">스폰서 배너 슬롯</div>
      <p class="ad-desc">F&amp;B 브랜드·유통사의 신제품 캠페인과 <span class="nw">리포트 스폰서십</span>을 예약받습니다.</p>
      <a class="ad-cta" href="mailto:${MAIL}?subject=TASTE%20ON%20%EA%B4%91%EA%B3%A0%20%EB%B0%B0%EB%84%88%20%EB%AC%B8%EC%9D%98">문의하기 →</a>
    </section>`;
  }
  function renderRail() {
    const el = $("#rail"); if (!el) return;
    /* v11.2: 우측 레일은 브랜드 카드 + 광고 슬롯만 — 중앙 본문과 겹치는 급상승 F&B 박스는 홈 본문 카드 하나로 정리 */
    el.innerHTML = brandCardHTML() + adSlotHTML();
  }
  function sparklineSVG(values, color) {
    const w = 240, h = 52, pad = 3;
    const v = values.map(num); const max = Math.max.apply(null, v.concat([1])); const min = Math.min.apply(null, v.concat([0]));
    const span = max - min || 1;
    const pts = v.map((x, i) => `${(pad + (i / Math.max(1, v.length - 1)) * (w - pad * 2)).toFixed(1)},${(h - pad - ((x - min) / span) * (h - pad * 2)).toFixed(1)}`);
    const line = `M${pts.join(" L")}`;
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="52" preserveAspectRatio="none" style="display:block" aria-hidden="true">` +
      `<path d="${line} L${w - pad},${h - pad} L${pad},${h - pad} Z" fill="${color}" opacity=".12"></path>` +
      `<path d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>`;
  }
  function sparkSVG(values, color, w, h) {
    const v = (values || []).map(num); if (v.length < 2) return "";
    const pad = 1.5; const max = Math.max.apply(null, v); const min = Math.min.apply(null, v); const span = (max - min) || 1;
    const pts = v.map((x, i) => `${(pad + (i / (v.length - 1)) * (w - pad * 2)).toFixed(1)},${(h - pad - ((x - min) / span) * (h - pad * 2)).toFixed(1)}`);
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></polyline></svg>`;
  }

  /* ---------------- 6-B. v10.4 크롬: 스크롤·진행바·오프라인·갱신·⌘K 팔레트 ---------------- */
  const PAL = { open: false, flat: [], lastFocus: null, timer: null };
  function setOffline(on) { SESSION.offline = !!on; const b = $("#offlineBar"); if (b) b.hidden = !on; }
  function setBusy(on, txt) {
    SESSION.busy = !!on; const b = $("#refreshBar"); if (!b) return; b.hidden = !on;
    const t = $("#refreshTxt"); if (t && txt) t.textContent = txt;
  }
  function initChrome() {
    const btn = $("#cmdTrigger"); if (btn) btn.addEventListener("click", openPalette);
    const tb = $("#topbar"), pr = $("#readProgress");
    let lastY = window.scrollY || 0;
    window.addEventListener("scroll", () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      if (pr) { const h = document.documentElement.scrollHeight - window.innerHeight; pr.style.width = (h > 0 ? Math.max(0, Math.min(100, (y / h) * 100)) : 0) + "%"; }
      if (tb && !PAL.open) {
        if (y > lastY + 8 && y > 180) tb.classList.add("nav-hide");
        else if (y < lastY - 8 || y <= 90) tb.classList.remove("nav-hide");
      }
      lastY = y;
    }, { passive: true });
    window.addEventListener("online", () => setOffline(false));
    window.addEventListener("offline", () => setOffline(true));
    setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && String(e.key || "").toLowerCase() === "k") { e.preventDefault(); if (PAL.open) closePalette(); else openPalette(); return; }
      if (!PAL.open && e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "") && !$("#modalRoot .modal")) { e.preventDefault(); openPalette(); return; }
      if (!PAL.open) return;
      if (e.key === "Escape") { e.preventDefault(); closePalette(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); palMove(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); palMove(-1); }
      else if (e.key === "Enter") { if (e.target && e.target.closest && e.target.closest(".pal-close")) return; if (PAL.flat.length) { e.preventDefault(); palActivate(PAL.flat[Math.min(state.pal.sel, PAL.flat.length - 1)]); } }
    });
  }
  function palRecent() { try { const a = JSON.parse(localStorage.getItem("tasteon_recent_search_v103") || "[]"); return Array.isArray(a) ? a.map(String).slice(0, 5) : []; } catch (e) { return []; } }
  function palPushRecent(q) {
    q = String(q || "").trim(); if (!q) return;
    const a = palRecent().filter((x) => x !== q); a.unshift(q);
    try { localStorage.setItem("tasteon_recent_search_v103", JSON.stringify(a.slice(0, 5))); } catch (e) { /* noop */ }
  }
  function openPalette() {
    if (PAL.open) { const i = $("#palInput"); if (i) i.focus(); return; }
    if ($("#modalRoot .modal")) closeModal();
    PAL.open = true; PAL.lastFocus = document.activeElement; PAL.flat = [];
    state.pal = { q: "", sel: 0, loading: false, products: [], recent: palRecent(), searched: "", searching: false };
    document.body.classList.add("pal-open"); document.body.style.overflow = "hidden";
    renderPalette(); focusSoon("#palInput");
  }
  function closePalette() {
    if (!PAL.open) return;
    PAL.open = false; if (PAL.timer) { clearTimeout(PAL.timer); PAL.timer = null; }
    const root = $("#modalRoot"); if (root) root.innerHTML = "";
    document.body.classList.remove("pal-open"); document.body.style.overflow = "";
    if (PAL.lastFocus && PAL.lastFocus.focus) { try { PAL.lastFocus.focus(); } catch (e) { /* noop */ } }
  }
  function palMove(d) {
    const n = PAL.flat.length; if (!n) return;
    state.pal.sel = (Math.max(0, Math.min(n - 1, state.pal.sel)) + d + n) % n;
    $$("#modalRoot .pal-item").forEach((el, i) => { el.setAttribute("aria-selected", i === state.pal.sel ? "true" : "false"); });
    const cur = $("#modalRoot .pal-item[aria-selected='true']"); if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: "nearest" }); } catch (e) { /* noop */ } }
  }
  function palResults(q) {
    const qq = String(q || "").trim().toLowerCase();
    const tabs = [];
    Object.keys(TABS).forEach((k) => {
      const t = TABS[k];
      if (!qq || t.label.toLowerCase().indexOf(qq) >= 0) tabs.push({ kind: "tab", tab: k, sub: t.subs[0][0], title: t.label + " 탭", sub2: t.subs.map((s) => subLabel(s[0], s[1])).join(" · ") });
      t.subs.forEach((sb) => { const lab = subLabel(sb[0], sb[1]); if (qq && lab.toLowerCase().indexOf(qq) >= 0) tabs.push({ kind: "tab", tab: k, sub: sb[0], title: lab, sub2: t.label + " › " + lab }); });
    });
    if (!qq || "스크랩".indexOf(qq) >= 0 || "scrap".indexOf(qq) >= 0 || "북마크".indexOf(qq) >= 0) tabs.push({ kind: "tab", tab: "scraps", sub: "", title: "스크랩", sub2: "북마크한 제품 모아보기" });
    const brands = [], kws = [], prods = [];
    if (qq) {
      (S().brands || []).forEach((b) => { if (String(b.brand).toLowerCase().indexOf(qq) >= 0 && brands.length < 6) brands.push({ kind: "brand", val: b.brand, title: b.brand, sub2: (b.main_cat || "") + " · 수록 " + fmt(b.count) + "건" }); });
      const seenK = {};
      const addKw = (k, src) => { k = String(k || ""); if (!k || seenK[k] || k.toLowerCase().indexOf(qq) < 0) return; seenK[k] = 1; kws.push({ kind: "kw", val: k, title: "#" + k, sub2: src }); };
      ((DEEP && DEEP.demographics && DEEP.demographics.keywords) || []).forEach((k) => addKw(k.keyword, "급상승 키워드 · 분석 딥다이브"));
      ((S().top_keywords) || []).forEach((k) => addKw(k.keyword, "트렌드 키워드 · " + fmt(k.count) + "건"));
      (liveModel().items || []).forEach((it) => addKw(it.keyword, "급상승 F&B"));
      if (KAMIS && Array.isArray(KAMIS.items)) KAMIS.items.forEach((x) => addKw(x.name, "원재료 시세"));
      (state.pal.products || []).forEach((p) => prods.push({ kind: "product", val: p.id, title: p.name, sub2: p.brand + " · " + p.dateLabel + (p.record_type && p.record_type !== "신제품" ? " · " + p.record_type : ""), side: p.price_krw != null ? fmt(p.price_krw) + "원" : "가격 미공개" }));
    }
    return { tabs: tabs.slice(0, qq ? 4 : 10), brands, kws: kws.slice(0, 8), prods };
  }
  function palSuggestedKeywords(q) {
    const base = [];
    (liveModel().items || []).forEach((it) => base.push(it.keyword));
    ((S().top_keywords) || []).forEach((k) => base.push(k.keyword));
    (state.pal.recent || []).forEach((k) => base.push(k));
    const seen = {}; const out = [];
    base.forEach((k) => { k = String(k || ""); if (!k || seen[k]) return; seen[k] = 1; out.push(k); });
    const qq = String(q || "").trim().slice(0, 1);
    const near = qq ? out.filter((k) => k.indexOf(qq) >= 0 && k !== q) : [];
    return near.concat(out.filter((k) => near.indexOf(k) < 0 && k !== q)).slice(0, 3);
  }
  function palItemHTML(it, idx) {
    const sel = idx === state.pal.sel ? "true" : "false";
    const lead = it.kind === "tab" ? "↗" : it.kind === "brand" ? "#" : it.kind === "kw" ? "⌕" : it.kind === "product" ? "◈" : "↺";
    return `<button type="button" class="pal-item" role="option" aria-selected="${sel}" data-act="palpick" data-idx="${idx}"><span class="pi-side" aria-hidden="true">${lead}</span><span class="pi-main"><span class="pi-t">${esc(it.title)}</span>${it.sub2 ? `<span class="pi-s">${esc(it.sub2)}</span>` : ""}</span>${it.side ? `<span class="pi-side">${esc(it.side)}</span>` : ""}</button>`;
  }
  function renderPalette() {
    const root = $("#modalRoot"); if (!root || !PAL.open) return;
    const q = state.pal.q || "";
    const r = palResults(q);
    const flat = [];
    let body = "";
    const section = (label, arr) => {
      if (!arr.length) return "";
      let h = `<div class="pal-sec">${esc(label)}</div>`;
      arr.forEach((it) => { const idx = flat.length; flat.push(it); h += palItemHTML(it, idx); });
      return h;
    };
    if (!q.trim()) {
      if ((state.pal.recent || []).length) {
        body += `<div class="pal-sec">최근 검색어</div><div class="pal-sugs" style="justify-content:flex-start;padding:0 10px 6px">${state.pal.recent.map((k) => `<button type="button" class="kchip" data-act="palrec" data-val="${attr(k)}">${esc(k)}</button>`).join("")}</div>`;
      }
      body += section("추천 키워드", palSuggestedKeywords("").map((k) => ({ kind: "kw", val: k, title: "#" + k, sub2: "눌러서 찾아보기" })));
      body += section("바로 이동", r.tabs);
    } else {
      body += section("탭 · 메뉴", r.tabs);
      body += section("브랜드", r.brands);
      body += section("키워드", r.kws);
      if (state.pal.searching) body += `<div class="pal-sec">신상 검색</div><div class="pal-empty"><p>신상을 찾아보는 중…</p></div>`;
      else body += section("신상 검색 결과", r.prods);
      if (!flat.length && !state.pal.searching) {
        const sug = palSuggestedKeywords(q);
        body += `<div class="pal-empty"><h3>‘${esc(q.trim().slice(0, 30))}’ 결과가 없어요</h3><p>다른 키워드로 찾아보거나, 비슷한 키워드를 눌러 보세요.</p><div class="pal-sugs">${sug.map((k) => `<button type="button" class="kchip" data-act="palrec" data-val="${attr(k)}">${esc(k)}</button>`).join("")}</div><div style="margin-top:10px"><button type="button" class="btn sm" data-act="palrec" data-val="${attr(q.trim())}">제품 DB에서 ‘${esc(q.trim().slice(0, 16))}’ 찾기</button></div></div>`;
      } else if (!state.pal.searching) {
        const dbIdx = flat.length; flat.push({ kind: "dbsearch", val: q.trim() });
        body += `<button type="button" class="pal-item" data-act="palpick" data-idx="${dbIdx}"><span class="pi-side" aria-hidden="true">⌕</span><span class="pi-main"><span class="pi-t">제품 DB에서 ‘${esc(q.trim().slice(0, 24))}’ 전체 검색</span><span class="pi-s">검색어와 제목·요약이 맞는 제품을 최신순으로</span></span></button>`;
      }
    }
    PAL.flat = flat;
    if (state.pal.sel >= flat.length) state.pal.sel = 0;
    root.innerHTML = `<div class="pal-overlay" data-act="palback"><div class="pal" role="dialog" aria-modal="true" aria-label="통합 검색">
      <div class="pal-head"><span class="pal-ico" aria-hidden="true">⌕</span><input class="pal-input" id="palInput" type="text" autocomplete="off" spellcheck="false" maxlength="60" placeholder="브랜드 · 신상 · 키워드 · 탭 이동" aria-label="통합 검색어 입력" value="${attr(q)}"><button type="button" class="pal-close" data-act="palclose" aria-label="검색 닫기" title="닫기 (Esc)"><span class="pal-close-esc" aria-hidden="true">Esc</span><span class="pal-close-x" aria-hidden="true">×</span></button></div>
      <div class="pal-body" role="listbox" aria-label="검색 결과">${body || `<div class="pal-empty"><p>검색어를 입력해 보세요.</p></div>`}</div>
      <div class="pal-foot"><span><span class="kbd">↑</span> <span class="kbd">↓</span> 이동</span><span><span class="kbd">Enter</span> 열기</span><span><span class="kbd">Esc</span> 닫기</span><span>⌘K / Ctrl+K</span></div>
    </div></div>`;
    const inp = $("#palInput");
    if (inp) {
      inp.addEventListener("input", () => { state.pal.q = inp.value || ""; state.pal.sel = 0; palSearchDebounced(state.pal.q); renderPalette(); const ni = $("#palInput"); if (ni) { ni.focus(); try { ni.setSelectionRange(ni.value.length, ni.value.length); } catch (e) { /* noop */ } } });
    }
  }
  function palSearchDebounced(q) {
    if (PAL.timer) clearTimeout(PAL.timer);
    const qq = String(q || "").trim();
    if (!qq) { state.pal.products = []; state.pal.searching = false; return; }
    state.pal.searching = true;
    PAL.timer = setTimeout(async () => {
      const res = await sbRpc("search_products_preview", { p_q: qq, p_sort: "recent", p_limit: 8, p_offset: 0 });
      if (!PAL.open || String(state.pal.q || "").trim() !== qq) return;
      state.pal.searching = false;
      state.pal.products = res && res.ok && res.data && Array.isArray(res.data.items) ? res.data.items.map(mapRow) : [];
      state.pal.searched = qq;
      renderPalette();
    }, 220);
  }
  function palActivate(it) {
    if (!it) return;
    const q = String(state.pal.q || "").trim();
    if (it.kind === "tab") { closePalette(); navigate(it.tab, it.sub); scrollMainTop(); return; }
    if (it.kind === "brand") { closePalette(); palPushRecent(it.val); state.db = { q: "", brand: it.val, cat: "", sort: "recent", rt: "all", items: [], total: 0, loading: false, loaded: false, req: state.db.req || 0 }; navigate("db", "search"); dbFetch(); scrollMainTop(); return; }
    if (it.kind === "kw") { closePalette(); palPushRecent(it.val); goKeyword(it.val); return; }
    if (it.kind === "product") { closePalette(); palPushRecent(q); openProduct(it.val); return; }
    if (it.kind === "dbsearch") { closePalette(); palPushRecent(it.val); state.db = { q: it.val, brand: "", cat: "", sort: "recent", rt: "all", items: [], total: 0, loading: false, loaded: false, req: state.db.req || 0 }; navigate("db", "search"); dbFetch(); scrollMainTop(); return; }
  }
  function goKeyword(kw) {
    kw = String(kw || ""); if (!kw) return;
    const has = deepDoc() && DEEP.demographics.keywords.some((k) => k.keyword === kw);
    if (has) { state.deep.kw = kw; state.deep.cust = ""; navigate("analysis", "deep"); scrollMainTop(); }
    else {
      state.db = { q: kw, brand: "", cat: "", sort: "recent", rt: "all", items: [], total: 0, loading: false, loaded: false, req: state.db.req || 0 };
      const oldQ = $("#dbQ"); if (oldQ) oldQ.value = kw;
      navigate("db", "search"); dbFetch(); scrollMainTop();
    }
  }

  /* ---------------- 7. Product components ---------------- */
  function scrapBtn(id) { return `<button type="button" class="scrap-btn" data-scrap="${attr(id)}" aria-pressed="${state.scraps.has(String(id)) ? "true" : "false"}" aria-label="${state.scraps.has(String(id)) ? "스크랩 해제" : "스크랩"}">★</button>`; }
  function pcardHTML(p) {
    const tags = (p.keywords || []).slice(0, 3).join(", ");
    return `<article class="pcard">
      <div class="pcard-top">
        <span class="chip solid">${esc(p.brand)}</span>${p.age19 ? '<span class="chip warn">19+</span>' : ""}${p.is_highlight ? '<span class="chip accent">성과 배지</span>' : ""}${p.record_type && p.record_type !== "신제품" ? rtBadgeHTML(p.record_type) : ""}
        <span class="chip line">${esc(p.category)}${p.sub_category ? ", " + esc(p.sub_category) : ""}</span>
        ${priceChip(p)}
        ${scrapBtn(p.id)}
      </div>
      <h3 class="pcard-name"><button type="button" data-detail="${attr(p.id)}">${esc(p.name)}</button></h3>
      <div class="pcard-meta">${esc(p.dateLabel)} · ${esc(p.dateBasis || "출시일 기준")}</div>
      ${p.highlight ? `<div class="pcard-hl">${esc(p.highlight)}</div>` : ""}
      ${tags ? `<div class="pcard-tags">${esc(tags)}</div>` : ""}
      ${p.summary ? `<p class="pcard-desc">${esc(p.summary)}</p>` : ""}
    </article>`;
  }
  async function openProduct(id, fromHash) {
    id = String(id || ""); if (!id) return;
    DETAIL_ID = id;
    if (!fromHash) {
      detailBefore = location.hash && !/^#p=/.test(location.hash) ? location.hash : ("#/" + route.tab + "/" + route.sub);
      history.replaceState(null, "", "#p=" + encodeURIComponent(id));
    } else {
      detailBefore = null;
    }
    const res = await pGet("search_products_preview", { p_ids: [id], p_limit: 1, p_sort: "recent" });
    if (DETAIL_ID !== id) return;
    const row = res && res.ok && res.data && Array.isArray(res.data.items) && res.data.items[0] ? mapRow(res.data.items[0]) : null;
    if (!row) {
      openModal(`<div class="modal-kicker">PRODUCT DETAIL</div><h3>제품 정보를 찾지 못했어요</h3><p class="modal-sub">잠시 후 다시 시도해 주세요. (ID: ${esc(id)})</p><div class="modal-actions"><button type="button" class="btn" data-act="modalclose">닫기</button></div>`, { label: "제품 상세", onClose: onProductModalClosed });
      return;
    }
    const src = row.source_url;
    const shareLink = SITE_BASE + "#p=" + encodeURIComponent(row.id);
    const html = `<div class="modal-kicker">PRODUCT DETAIL</div>
      <h3 id="pdTitle">${esc(row.name)}</h3>
      <div class="chips" style="margin-top:8px">
        <span class="chip solid">${esc(row.brand)}</span>
        <span class="chip line">${esc(row.category)}${row.sub_category ? ", " + esc(row.sub_category) : ""}</span>
        ${priceChip(row)}
        ${row.age19 ? '<span class="chip warn">19세 이상</span>' : ""}
        ${row.is_highlight ? '<span class="chip accent">성과 배지</span>' : ""}
        ${row.record_type && row.record_type !== "신제품" ? rtBadgeHTML(row.record_type) : ""}
      </div>
      <p class="modal-sub">${esc(row.dateLabel)} · ${esc(row.dateBasis || "출시일 기준")}${row.record_type && row.record_type !== "신제품" ? " · 레코드 유형: " + esc(row.record_type) + " (신제품 집계와 분리)" : ""}</p>
      ${row.priceNote ? `<p class="chart-note">가격 참고: ${esc(row.priceNote)}</p>` : ""}
      ${row.highlight ? `<div class="modal-sec"><h4>하이라이트</h4><p class="g-note">${esc(row.highlight)}</p></div>` : ""}
      ${row.summary ? `<div class="modal-sec"><h4>요약</h4><p class="g-note">${esc(row.summary)}</p></div>` : ""}
      ${row.keywords.length ? `<div class="modal-sec"><h4>키워드</h4><div class="chips">${row.keywords.map((k) => `<span class="chip">${esc(k)}</span>`).join("")}</div></div>` : ""}
      ${src ? `<div class="modal-sec"><h4>출처</h4><a class="g-src" href="${attr(src)}" target="_blank" rel="noopener noreferrer">${esc(hostOf(src))} 원문 보기 ↗</a></div>` : ""}
      <div class="modal-actions">
        <button type="button" class="btn accent" data-act="copy" data-copy="link" data-val="${attr(shareLink)}">링크 복사</button>
        <button type="button" class="btn" data-scrap="${attr(row.id)}" aria-pressed="${state.scraps.has(row.id) ? "true" : "false"}">${state.scraps.has(row.id) ? "★ 스크랩됨" : "☆ 스크랩"}</button>
        <button type="button" class="btn ghost" data-act="modalclose">닫기</button>
      </div>`;
    openModal(html, { label: "제품 상세", onClose: onProductModalClosed });
  }
  function onProductModalClosed() {
    if (DETAIL_ID) {
      DETAIL_ID = null;
      const back = detailBefore && !/^#p=/.test(detailBefore) ? detailBefore : ("#/" + route.tab + "/" + route.sub);
      detailBefore = null;
      if (location.hash.indexOf("#p=") === 0) history.replaceState(null, "", back);
    }
  }

  /* ---------------- 8. Views: HOME ---------------- */
  function kpiHTML(o) {
    return `<div class="kpi">
      <div class="kpi-label"><span>${esc(o.label)}</span></div>
      <div class="kpi-val"><span class="kpi-num" data-count="${num(o.value)}" data-fmt="${o.fmt || "int"}" data-key="${attr(o.key || o.label)}">${o.fmt === "one" ? fmt1(o.value) : fmt(o.value)}</span><small>${esc(o.unit || "")}</small></div>
      <div class="kpi-foot">${o.delta != null && isFinite(o.delta) ? deltaBadge(o.delta, o.deltaTitle || "") : ""}<span>${esc(o.sub || "")}</span></div>
    </div>`;
  }
  function runCountUps(root) {
    $$(".kpi-num, .mc-num", root || document).forEach((el) => {
      const to = num(el.getAttribute("data-count")); const key = el.getAttribute("data-key") || "";
      const fmtMode = el.getAttribute("data-fmt") || "int";
      const textOf = (v) => fmtMode === "one" ? fmt1(v) : fmt(Math.round(v));
      if (prefersReduced() || !(key in KPI_PREV)) { el.textContent = textOf(to); KPI_PREV[key] = to; return; }
      const from = KPI_PREV[key];
      if (from === to) { el.textContent = textOf(to); return; }
      const t0 = performance.now(), dur = 420;
      function step(now) {
        const p = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - p, 3);
        el.textContent = textOf(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(step); else el.textContent = textOf(to);
      }
      requestAnimationFrame(step);
      KPI_PREV[key] = to;
    });
  }
  const KPI_PREV = {};

  function homeStats() {
    const s = S(); const today = todayKST();
    const d3 = daysRange(today, 3), p3 = daysRange(addDays(today, -3), 3);
    const sum3 = d3.reduce((a, d) => a + byDateCount(d), 0), prev3 = p3.reduce((a, d) => a + byDateCount(d), 0);
    const km = s.kpi_monthly || {};
    return { today, sum3, prev3, mom3: pctChange(sum3, prev3), todayCnt: byDateCount(today), km };
  }
  function sumRadarTotals() {
    const l = RADAR_L || {}; let t = 0;
    ["manufactures", "raw_materials", "hff", "import_permits", "imports", "standards"].forEach((k) => { t += num(l[k] && l[k].total); });
    return t;
  }

  /* ---------------- 8-B. v10.4 홈 — Bento Grid × Minimalism × 일본 디자인 7원칙 ----------------
     · 칸소(장식·구분선·아이콘 도배 제거) · 유겐(첫 화면 설명 한 줄) · 후킨세이(히어로 1개만 크게)
     · 시부이(오렌지 #FE5200 은 핵심 CTA 1곳 + 브랜드 마크에만) · 시젠(테두리·그림자 대신 여백과 배경 톤)
     · 세이자쿠(카드 순차 등장 · prefers-reduced-motion 존중) · 다츠조쿠(탭·⌘K·우측 레일 유지)
     · 상단 마키 티커·주식사이트 감성(빨강/파랑 등락·꺾은선 차트)·홈 내부 총건수 미노출 */
  let BZ_ENTERED = false;
  function bzOneLine(text, max) {
    let s = String(text || "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    const m = s.match(/^[^.!?。]+[.!?。]?/);
    if (m) s = m[0].trim();
    if (s.length > max) {
      const cut = s.slice(0, max);
      const sp = cut.lastIndexOf(" ");
      s = (sp > max * 0.6 ? cut.slice(0, sp) : cut).trim();
      if (!/[.…]$/.test(s)) s += "…";
    }
    return s;
  }
  function renderHomeSkeleton() {
    const panel = $("#panel"); if (!panel) return;
    const t = todayKST();
    panel.innerHTML = `
      <header class="bz-head">
        <div class="bz-date">TASTE ON BRIEF · ${esc(dotDate(t))} ${esc(dowOf(t))}</div>
        <h1 class="bz-h1">오늘의 F&amp;B를 한 화면에.</h1>
        <p class="bz-lead">새로 나온 제품과 지금 찾는 키워드를 불러오는 중이에요.</p>
      </header>
      <div class="bz-grid" aria-hidden="true">
        <div class="bz-card bz-hero"><span class="skel sk-line" style="width:30%"></span><span class="skel" style="width:76%;height:34px;margin-top:16px"></span><span class="skel sk-line" style="width:92%;margin-top:16px"></span></div>
        <div class="bz-card bz-trend">${[1, 2, 3, 4, 5].map(() => `<span class="skel sk-line" style="height:14px;margin-bottom:12px"></span>`).join("")}</div>
        <div class="bz-card bz-new">${[1, 2, 3].map(() => `<span class="skel sk-line" style="height:14px;margin-bottom:12px"></span>`).join("")}</div>
        <div class="bz-card bz-cal">${[1, 2, 3].map(() => `<span class="skel sk-line" style="height:14px;margin-bottom:12px"></span>`).join("")}</div>
      </div>
      <p class="sr-only" role="status">수집 중 · 오늘 신상 확인 중</p>`;
  }
  function bzHeroPick() {
    const items = state.recent.items || [];
    if (!items.length) return null;
    const isEv = (p) => p.record_type === "할인 행사" || p.record_type === "이벤트" || p.record_type === "프로모션";
    const pool = items.filter((p) => !isEv(p));
    const today = todayKST();
    const todays = pool.filter((p) => String(p.date || "").slice(0, 10) === today);
    return todays[0] || pool[0] || items[0] || null;
  }
  function bzHeroHTML(today) {
    const p = bzHeroPick();
    if (p) {
      const iso = /^\d{4}-\d{2}-\d{2}/.test(p.date) ? p.date.slice(0, 10) : "";
      const isToday = iso === today;
      const line = bzOneLine(p.highlight || p.summary || "", 120);
      const price = p.price_krw != null ? fmt(p.price_krw) + "원" : "가격 미공개";
      return `<article class="bz-card bz-hero" style="--i:0">
        <div class="bz-hero-top">
          <div class="bz-kicker">${isToday ? "오늘의 신상" : "최신 신상"} · ${esc(p.brand)}${p.age19 ? " · 19세 이상" : ""}</div>
          <h2 class="bz-hero-name"><button type="button" data-detail="${attr(p.id)}">${esc(p.name)}</button></h2>
          ${line ? `<p class="bz-hero-line">${esc(line)}</p>` : ""}
        </div>
        <div class="bz-hero-foot">
          <div class="bz-hero-meta"><span class="bz-price">${esc(price)}</span><span class="bz-date">${esc(p.dateLabel)}</span></div>
          <button type="button" class="bz-cta" data-detail="${attr(p.id)}">제품 보기</button>
        </div>
      </article>`;
    }
    const m = liveModel();
    const t0 = (m.items || []).find((x) => x.keyword);
    if (!t0) return "";
    const val = m.source === "naver" ? fmt1(num(t0.score)) + "점" : fmt(t0.count) + "건";
    return `<article class="bz-card bz-hero" style="--i:0">
      <div class="bz-hero-top">
        <div class="bz-kicker">오늘의 급상승 키워드</div>
        <h2 class="bz-hero-name"><button type="button" data-act="homekw" data-val="${attr(t0.keyword)}">${esc(t0.keyword)}</button></h2>
        ${t0.one ? `<p class="bz-hero-line">${esc(t0.one)}</p>` : ""}
      </div>
      <div class="bz-hero-foot">
        <div class="bz-hero-meta"><span class="bz-price">${esc(val)}</span></div>
        <button type="button" class="bz-cta" data-act="homekw" data-val="${attr(t0.keyword)}">트렌드 보기</button>
      </div>
    </article>`;
  }
  function bzTrendCardHTML() {
    const m = liveModel();
    const rows = (m.items || []).slice(0, 5).map((it) => {
      const val = m.source === "naver" ? fmt1(num(it.score)) : fmt(it.count) + "건";
      return `<li class="bz-rank-row"><span class="bz-rank-n">${it.rank}</span><button type="button" class="bz-rank-kw" data-act="homekw" data-val="${attr(it.keyword)}">${esc(it.keyword)}</button><span class="bz-rank-sc">${esc(val)}</span></li>`;
    }).join("");
    return `<article class="bz-card bz-trend" style="--i:1">
      <div class="bz-card-head"><h2 class="bz-card-title">급상승 F&amp;B</h2>${liveSegHTML()}</div>
      <ol class="bz-rank">${rows || `<li class="bz-empty">키워드를 불러오지 못했어요.</li>`}</ol>
      <p class="bz-note">${esc(m.note)}</p>
    </article>`;
  }
  function bzNewCardHTML(today) {
    const items = state.recent.items || [];
    const isEv = (p) => p.record_type === "할인 행사" || p.record_type === "이벤트" || p.record_type === "프로모션";
    const hero = bzHeroPick();
    const pool = items.filter((p) => !isEv(p) && (!hero || p.id !== hero.id));
    /* 브랜드가 겹치지 않게 골고루 4개 (부족하면 같은 브랜드 최대 2개까지 보충) */
    const list = []; const bseen = {};
    pool.forEach((p) => { const b = String(p.brand || ""); if (list.length < 4 && !bseen[b]) { bseen[b] = 1; list.push(p); } });
    pool.forEach((p) => { const b = String(p.brand || ""); if (list.length < 4 && list.indexOf(p) < 0 && bseen[b] < 2) { bseen[b] += 1; list.push(p); } });
    const rows = list.map((p) => {
      const iso = /^\d{4}-\d{2}-\d{2}/.test(p.date) ? p.date.slice(0, 10) : "";
      const line = bzOneLine(p.highlight || p.summary || "", 58);
      const price = p.price_krw != null ? fmt(p.price_krw) + "원" : "가격 미공개";
      return `<li><button type="button" class="bz-prow" data-detail="${attr(p.id)}">
        <span class="bz-prow-main"><span class="bz-prow-brand">${esc(p.brand)} · ${esc(iso ? shortDate(iso) : p.dateLabel)}</span><span class="bz-prow-name">${esc(p.name)}</span>${line ? `<span class="bz-prow-line">${esc(line)}</span>` : ""}</span>
        <span class="bz-prow-meta">${esc(price)}</span>
      </button></li>`;
    }).join("");
    return `<article class="bz-card bz-new" style="--i:2">
      <div class="bz-card-head"><h2 class="bz-card-title">최근 3일 신상</h2><button type="button" class="bz-more" data-act="sub" data-sub="recent">전체 보기 →</button></div>
      ${rows ? `<ul class="bz-plist">${rows}</ul>` : `<p class="bz-empty">최근 3일 출시 기록을 불러오지 못했어요. <button type="button" class="bz-more" data-act="retry">다시 시도</button></p>`}
    </article>`;
  }
  function bzCalCardHTML(today) {
    const bd = S().by_date || {};
    const ups = Object.keys(bd).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k > today).sort().slice(0, 5);
    const rows = ups.map((iso) => {
      const d = daysBetween(today, iso);
      return `<li><button type="button" class="bz-calrow" data-act="calday" data-date="${attr(iso)}">
        <span class="bz-cal-d">D-${d}</span><span class="bz-cal-date">${esc(shortDate(iso))} ${esc(dowOf(iso))}요일</span></button></li>`;
    }).join("");
    return `<article class="bz-card bz-cal" style="--i:3">
      <div class="bz-card-head"><h2 class="bz-card-title">출시 예정</h2><button type="button" class="bz-more" data-act="tabgo" data-tab="calendar" data-sub="upcoming">캘린더 →</button></div>
      ${rows ? `<ul class="bz-callist">${rows}</ul>` : `<p class="bz-empty">예정된 출시 일정이 없어요.</p>`}
      <p class="bz-note">예정일은 브랜드 사정으로 바뀔 수 있어요.</p>
    </article>`;
  }
  function bzHotCardHTML() {
    const hl = (S().recent_highlights || []).filter((x) => x && x.name && x.highlight).slice(0, 3);
    if (!hl.length) return "";
    const cols = hl.map((x) => `<li><button type="button" class="bz-hot-it" data-detail="${attr(x.id)}">
      <span class="bz-hot-name">${esc(x.name)}</span>
      <span class="bz-hot-line">${esc(bzOneLine(x.highlight, 52))}</span>
      <span class="bz-hot-meta">${esc(x.brand || "")}${x.date ? " · " + esc(shortDate(x.date)) : ""}</span>
    </button></li>`).join("");
    return `<article class="bz-card bz-hot" style="--i:4">
      <div class="bz-card-head"><h2 class="bz-card-title">이번 주 화제</h2><button type="button" class="bz-more" data-act="sub" data-sub="weekly">주간 하이라이트 →</button></div>
      <ul class="bz-hot-grid">${cols}</ul>
    </article>`;
  }
  function viewHome(sub) {
    if (sub === "recent") return viewHomeRecent();
    if (sub === "weekly") return viewHomeWeekly();
    if (!STATS) { renderHomeSkeleton(); return; }
    const today = todayKST();
    const wk = liveModel("week").items || [];
    let sugs = wk.slice(0, 5).map((it) => it.keyword).filter(Boolean);
    if (sugs.length < 4) sugs = ["라면", "프로틴", "편의점 신상", "초코", "CU"];
    const animate = !BZ_ENTERED; BZ_ENTERED = true;
    const html = `
      <header class="bz-head">
        <div class="bz-date">TASTE ON BRIEF · ${esc(dotDate(today))} ${esc(dowOf(today))}</div>
        <h1 class="bz-h1">오늘의 F&amp;B를 한 화면에.</h1>
        <p class="bz-lead">새로 나온 제품과 지금 찾는 키워드만 골라 담았어요.</p>
        <button type="button" class="bz-search" id="homeCmd" aria-haspopup="dialog" aria-label="통합 검색 열기">
          <span class="bz-search-ico" aria-hidden="true">⌕</span><span class="bz-search-txt">브랜드, 제품명, 키워드 검색…</span><span class="kbd" aria-hidden="true">⌘K</span>
        </button>
        <div class="bz-sugs" role="group" aria-label="추천 검색어"><span class="bz-sugs-l">추천</span>${sugs.map((k) => `<button type="button" class="bz-sug" data-act="homekw" data-val="${attr(k)}">${esc(k)}</button>`).join("")}</div>
      </header>
      <div class="bz-grid${animate ? " bz-in" : ""}">
        ${bzHeroHTML(today)}
        ${bzTrendCardHTML()}
        ${bzNewCardHTML(today)}
        ${bzCalCardHTML(today)}
        ${bzHotCardHTML()}
      </div>
      <div class="mobile-live"><div class="mobile-brand-card">${brandCardHTML()}</div>${adSlotHTML()}</div>`;
    $("#panel").innerHTML = html;
    bindTagTips($("#panel"));
  }
  function new3RowsHTML(items, compact) {
    if (!items || !items.length) return `<div class="state-box"><h3>최근 3일 출시 기록이 없어요</h3><p>출시일이 일 단위로 확인된 신상이 아직 없어요.</p></div>`;
    return items.map((p) => {
      const iso = /^\d{4}-\d{2}-\d{2}/.test(p.date) ? p.date.slice(0, 10) : "";
      const tags = (p.keywords || []).slice(0, 2).join(", ");
      return `<div class="new3-row">
        <div class="new3-date">${esc(shortDate(iso || p.date))}<small>${iso ? dowOf(iso) + "요일" : ""}</small></div>
        <div class="new3-main">
          <div class="new3-name"><span class="btag">${esc(p.brand)}</span><button type="button" data-detail="${attr(p.id)}">${esc(p.name)}</button>${p.age19 ? '<span class="chip warn">19+</span>' : ""}${p.record_type && p.record_type !== "신제품" ? rtBadgeHTML(p.record_type) : ""}</div>
          <div class="new3-meta"><span>${esc(p.category)}${p.sub_category ? ", " + esc(p.sub_category) : ""}</span>${tags ? `<span>· ${esc(tags)}</span>` : ""}${priceChip(p)}<span>· ${esc(p.dateBasis || "출시일 기준")}</span></div>
        </div>
        <div class="new3-go">${compact ? "" : "상세 →"}</div>
      </div>`;
    }).join("");
  }
  function viewHomeRecent() {
    const r = state.recent;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">HOME · RECENT 3 DAYS</div><h1 class="h1">최근 3일 신상</h1><p class="lead">${dotDate(r.from)} – ${dotDate(r.to)} 출시일 기준 · 총 ${fmt(r.total)}건${r.total > 50 ? " (상위 50건 표시)" : ""}</p></div>
      <button type="button" class="btn sm" data-act="sub" data-sub="brief">← 브리핑으로</button></div>
      <div class="new3-list">${new3RowsHTML(r.items, false)}</div>
      ${r.total > 50 ? `<p class="small" style="margin-top:10px">최근 3일 목록은 최대 50건까지 표시합니다. 제품 DB에서 기업·카테고리로 좁혀 보세요.</p>` : ""}`;
  }
  function viewHomeWeekly() {
    const s = S(); const today = todayKST();
    const w = daysRange(today, 7).reduce((a, d) => a + byDateCount(d), 0);
    const pw = daysRange(addDays(today, -7), 7).reduce((a, d) => a + byDateCount(d), 0);
    const hl = (s.recent_highlights || []).slice(0, 10);
    const kws = (REALTIME && REALTIME.keywords ? REALTIME.keywords : []).slice(0, 10);
    const brands = (REALTIME && REALTIME.brands ? REALTIME.brands : []).slice(0, 8);
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">HOME · WEEKLY HIGHLIGHTS</div><h1 class="h1">주간 하이라이트</h1><p class="lead">최근 7일(${dotDate(addDays(today, -6))}–${dotDate(today)}) 신상과 성과 배지, 뉴스 키워드를 모았습니다.</p></div></div>
      <div class="kpi-grid" style="margin-bottom:16px">
        ${kpiHTML({ key: "w_sum", label: "최근 7일 신상", value: w, unit: "건", delta: pctChange(w, pw), deltaTitle: "직전 7일 대비", sub: "출시일 기준" })}
        ${kpiHTML({ key: "w_hl", label: "성과 배지", value: s.highlight_count, unit: "건", sub: "화제·할인·품절 등 누적" })}
        ${kpiHTML({ key: "w_kw", label: "트렌드 키워드", value: (s.top_keywords || []).length, unit: "개", sub: "다중 태그 기준" })}
        ${kpiHTML({ key: "w_age", label: "19세 이상 주류", value: s.age19_count, unit: "건", sub: "별도 표기" })}
      </div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">성과 배지 하이라이트</div><div class="card-sub">최근 성과·이벤트가 확인된 신상</div></div></div>
          <div class="rlist">${hl.map((x) => `<div class="rrow"><div><div class="rrow-name">${esc(x.name)}</div><div class="rrow-sub">${esc(x.brand)} · ${esc(x.date || "")} · ${esc(x.highlight || "")}</div></div><div class="rrow-side">${scrapBtn(x.id)}</div></div>`).join("") || `<p class="small">하이라이트가 없어요.</p>`}</div>
        </article>
        <div style="display:flex;flex-direction:column;gap:14px">
          <article class="card"><div class="card-head"><div><div class="card-title">이번 주 뉴스 키워드</div><div class="card-sub">${esc(REALTIME ? "최근 7일 국내 뉴스 헤드라인 · 기사 " + fmt(REALTIME.news_articles_count || 0) + "건" : "뉴스 키워드")}</div></div></div>
            <div class="chips">${kws.map((k) => `<span class="chip accent">${esc(k.keyword)} <b class="num">${fmt(k.count)}</b></span>`).join("") || `<span class="small">집계 없음</span>`}</div>
          </article>
          <article class="card"><div class="card-head"><div><div class="card-title">뉴스에 많이 나온 브랜드</div><div class="card-sub">최근 7일 뉴스 언급 기준</div></div></div>
            <div class="chips">${brands.map((b) => `<span class="chip">${esc(b.brand)} <b class="num">${fmt(b.count)}</b></span>`).join("") || `<span class="small">집계 없음</span>`}</div>
          </article>
        </div>
      </div>`;
    runCountUps($("#panel"));
    bindTagTips($("#panel"));
  }

  /* funnel */
  function funnelModel() {
    const s = S(), l = RADAR_L || {}, sm = RADAR_S || {};
    const tot = (key) => { const t = (sm.totals || []).find((x) => x.key === key); return t ? t : {}; };
    const man = tot("manufacture"), imp = tot("import");
    const tm = l.trademarks || {};
    const manTotal = num(l.manufactures && l.manufactures.total) || num(man.count);
    const tmTotal = num(tm.total);
    const impTotal = num(imp.count) || num(l.import_permits && l.import_permits.total);
    const launchTotal = num(s.total_products);
    const recent7 = daysRange(todayKST(), 7).reduce((a, d) => a + byDateCount(d), 0);
    return [
      { key: "naming", sub: "naming", num: "01", stage: "네이밍 선행 포착", mini: "최근 30일 +" + fmt(num(tm.recent_30d)), value: tmTotal, recent: "최근 30일 " + fmt(num(tm.recent_30d)) + "건", basis: "개별 상표 원본 비공개 · 파생 집계만" },
      { key: "prepare", sub: "prepare", num: "02", stage: "신제품 준비 신호", mini: "최근 7일 +" + fmt(num(man.recent)), value: manTotal, recent: "최근 7일 " + fmt(num(man.recent)) + "건", basis: "제조 보고 · 보고일 기준" },
      { key: "import", sub: "import", num: "03", stage: "해외 유입 신상", mini: "최근 7일 +" + fmt(num(imp.recent)), value: impTotal, recent: "최근 7일 창 " + fmt(num(imp.recent)) + "건 · 보유 6일치(12.25~12.30)", basis: "수입신고 · 수입신고일 기준 · 7일 창만 적재" },
      { key: "launch", sub: "db", num: "04", stage: "출시 신상 DB", mini: "최근 7일 +" + fmt(recent7), value: launchTotal, recent: "최근 7일 " + fmt(recent7) + "건", basis: "TASTE ON 제품 DB 수록" },
    ];
  }
  function funnelHTML(mode) {
    const st = funnelModel();
    const maxL = Math.log10(Math.max.apply(null, st.map((x) => x.value).concat([10])) + 1);
    const rows = st.map((x, i) => {
      const w = Math.max(10, Math.round((Math.log10(x.value + 1) / maxL) * 100));
      return `<button type="button" class="funnel-row" data-act="funnelgo" data-sub="${attr(x.sub)}" aria-label="${attr(x.stage)} ${fmt(x.value)}건 자세히 보기">
        <span class="funnel-stage">${x.num} ${esc(x.stage)}<small>${esc(x.basis)}</small></span>
        <span class="funnel-bar-wrap"><span class="funnel-bar b${i + 1}" style="width:${w}%"></span></span>
        <span class="funnel-val">${fmt(x.value)}<small>${esc(x.recent)}</small></span>
      </button>`;
    }).join("");
    return `<div class="funnel">${rows}</div>
      <p class="chart-note"><b>TASTE ON SIGNAL</b> — 단계별 누적 수록 건수(로그 눈금). 서로 다른 신호를 세는 참고 지표이며 전환율이 아니에요. · 매일 06:15 KST 수집</p>`;
  }

  function cssVar(name) { try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); } catch (e) { return ""; } }
  function hexToRgb(h) { const s = String(h || "").replace("#", ""); if (s.length === 3) return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)]; const n = parseInt(s.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mixHex(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b); const m = (x, y) => Math.round(x * t + y * (1 - t));
    return "#" + [m(A[0], B[0]), m(A[1], B[1]), m(A[2], B[2])].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
  }
  function heatStyle(v, max) {
    if (v <= 0) return { bg: "var(--surface-3)", fg: "var(--muted)" };
    const t = max ? Math.min(1, v / max) : 0;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    if (!dark) {
      return { bg: mixHex(cssVar("--accent") || "#fe5200", cssVar("--surface") || "#ffffff", Math.max(0.08, t * 0.92)), fg: cssVar("--on-accent") || "#14171c" };
    }
    // 다크: 중간 톤(명도 0.16~0.20)을 건너뛰어 흰 글씨·어두운 글씨 모두 4.5:1 이상이 되게 매핑
    if (t < 0.62) return { bg: mixHex(cssVar("--accent") || "#ff7a33", cssVar("--surface") || "#171b21", Math.max(0.1, t * 0.36)), fg: cssVar("--ink") || "#f3f4f6" };
    const tint = 0.84 + 0.16 * ((t - 0.62) / 0.38);
    return { bg: mixHex(cssVar("--accent") || "#ff7a33", cssVar("--surface") || "#171b21", tint), fg: cssVar("--on-accent") || "#0e1116" };
  }
  function bindTagTips(root) {
    $$("[data-tip]", root || document).forEach((el) => {
      if (el.__tipBound) return; el.__tipBound = true;
      el.addEventListener("pointermove", (e) => tipShow(e.clientX, e.clientY, esc(el.getAttribute("data-tip"))));
      el.addEventListener("pointerleave", tipHide);
    });
  }

  /* ---------------- 9. View: CALENDAR ---------------- */
  function calBounds() {
    const ks = Object.keys(S().by_date || {}).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    const minM = ks.length ? ks[0].slice(0, 7) : todayKST().slice(0, 7);
    const maxM = todayKST().slice(0, 7) > (ks.length ? ks[ks.length - 1].slice(0, 7) : "") ? todayKST().slice(0, 7) : ks[ks.length - 1].slice(0, 7);
    return { minM, maxM };
  }
  function monthAdd(ym, delta) {
    const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1);
  }
  function daysInMonth(ym) { const y = +ym.slice(0, 4), m = +ym.slice(5, 7); return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function calLevel(c) { return c <= 0 ? 0 : c <= 2 ? 1 : c <= 5 ? 2 : c <= 10 ? 3 : 4; }

  function viewCalendar(sub) {
    if (sub === "upcoming") return viewCalendarUpcoming();
    const b = calBounds(); const today = todayKST();
    if (!state.cal.month) state.cal.month = today.slice(0, 7);
    if (state.cal.month < b.minM) state.cal.month = b.minM;
    if (state.cal.month > b.maxM) state.cal.month = b.maxM;
    const ym = state.cal.month; const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    const dim = daysInMonth(ym); const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    let monthTotal = 0; for (let d = 1; d <= dim; d++) monthTotal += byDateCount(ym + "-" + pad2(d));
    const prevDisabled = monthAdd(ym, -1) < b.minM, nextDisabled = monthAdd(ym, 1) > b.maxM;
    let cells = "";
    for (let i = 0; i < firstDow; i++) cells += `<div class="cal-cell empty-cell" aria-hidden="true"></div>`;
    for (let d = 1; d <= dim; d++) {
      const iso = ym + "-" + pad2(d); const c = byDateCount(iso); const lv = calLevel(c);
      cells += `<button type="button" class="cal-cell lv${lv}${iso === today ? " today" : ""}" data-act="calday" data-date="${iso}" aria-pressed="${state.cal.selected === iso ? "true" : "false"}" aria-label="${y}년 ${m}월 ${d}일 ${dowOf(iso)}요일, ${c}건"><span class="cal-daynum">${d}</span>${c > 0 ? `<span class="cal-cnt">${c}<small>건</small></span>` : `<span class="cal-cnt" style="color:var(--muted);font-weight:600">–</span>`}</button>`;
    }
    const tail = (7 - ((firstDow + dim) % 7)) % 7;
    for (let i = 0; i < tail; i++) cells += `<div class="cal-cell empty-cell" aria-hidden="true"></div>`;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">LAUNCH CALENDAR</div><h1 class="h1">출시 캘린더</h1><p class="lead">날짜를 누르면 그날 출시 기록을 바로 불러옵니다. 진한 칸일수록 신상이 많은 날이에요.</p></div></div>
      <article class="card">
        <div class="cal-top">
          <div class="cal-nav"><button type="button" class="btn sm" data-act="calprev" aria-label="이전 달"${prevDisabled ? ' title="수록 시작 달이에요"' : ""}>←</button><b class="cal-month">${y}년 ${m}월</b><button type="button" class="btn sm" data-act="calnext" aria-label="다음 달"${nextDisabled ? ' title="마지막 수록 달이에요"' : ""}>→</button><button type="button" class="btn sm ghost" data-act="caltoday">이번 달</button></div>
          <div class="chip accent">이 달 ${fmt(monthTotal)}건${num(((S().by_ym || {})[ym] || {}).month_only) ? " (일 단위) · 월 단위 기록 " + fmt(num(((S().by_ym || {})[ym] || {}).month_only)) + "건 별도" : ""}</div>
        </div>
        <div class="cal-grid" role="grid" aria-label="${y}년 ${m}월 출시 캘린더">${["일", "월", "화", "수", "목", "금", "토"].map((d, i) => `<div class="cal-dow${i === 0 ? " sun" : ""}" role="columnheader">${d}</div>`).join("")}${cells}</div>
        <div class="cal-key"><span><i style="background:var(--surface)"></i>0건</span><span><i style="background:var(--accent-soft)"></i>1–2</span><span><i style="background:var(--accent-soft-2)"></i>3–5</span><span><i style="background:color-mix(in srgb,var(--accent) 52%,var(--surface))"></i>6–10</span><span><i style="background:color-mix(in srgb,var(--accent) 82%,var(--surface))"></i>11+</span><span style="margin-left:auto">출시일 기준 · 예정 포함</span></div>
      </article>
      <section class="cal-detail" id="calDetail" aria-live="polite"></section>`;
    renderCalDetail();
    if (state.cal.selected) fetchDayDetail(state.cal.selected);
  }
  function renderCalDetail() {
    const el = $("#calDetail"); if (!el) return;
    const d = state.calDetail; const iso = state.cal.selected;
    if (!iso) { el.innerHTML = `<div class="notice">날짜를 누르면 그날 출시된 신상을 여기에 보여 드려요.</div>`; return; }
    if (d.loading && d.date === iso) {
      el.innerHTML = `<div class="card"><div class="card-title">${dotDate(iso)} (${dowOf(iso)}) 출시 신상</div><div class="loading-row"><span class="spinner"></span>불러오는 중…</div></div>`;
      return;
    }
    if (d.date !== iso) { el.innerHTML = `<div class="card"><div class="loading-row"><span class="spinner"></span>불러오는 중…</div></div>`; return; }
    if (!d.items.length) { el.innerHTML = `<div class="card"><div class="card-title">${dotDate(iso)} (${dowOf(iso)}) 출시 신상</div><p class="small" style="margin-top:8px">이 날은 수록된 출시 기록이 없어요. (달력 숫자는 출시일 기준, 월 단위 기록 제품은 제외)</p></div>`; return; }
    el.innerHTML = `<div class="card"><div class="card-head"><div><div class="card-title">${dotDate(iso)} (${dowOf(iso)}) 출시 신상</div><div class="card-sub">총 ${fmt(d.total)}건${d.total > 50 ? " · 상위 50건 표시" : ""}</div></div></div><div class="pgrid">${d.items.map(pcardHTML).join("")}</div></div>`;
  }
  async function fetchDayDetail(iso) {
    const seq = ++state.calDetail.req;
    state.calDetail = { date: iso, loading: true, items: [], total: 0, req: seq };
    renderCalDetail();
    const res = await sbRpc("search_products_preview", { p_sort: "recent", p_date_from: iso, p_date_to: iso, p_limit: 50, p_offset: 0 });
    if (seq !== state.calDetail.req) return;
    if (res.ok && res.data && Array.isArray(res.data.items)) {
      state.calDetail = { date: iso, loading: false, items: res.data.items.map(mapRow), total: num(res.data.total != null ? res.data.total : res.data.total_count), req: seq };
    } else {
      state.calDetail = { date: iso, loading: false, items: [], total: 0, req: seq };
      $("#calDetail").innerHTML = `<div class="notice">출시 기록을 불러오지 못했어요. 잠시 후 다시 눌러 주세요.</div>`; return;
    }
    renderCalDetail();
  }
  function viewCalendarUpcoming() {
    const today = todayKST();
    const ks = Object.keys(S().by_date || {}).filter((k) => k >= today).sort();
    const rows = ks.map((iso) => {
      const dd = daysBetween(today, iso);
      return `<button type="button" class="up-row" data-act="calday" data-date="${iso}" style="text-align:left"><span class="up-dday">${dd === 0 ? "D-DAY" : "D-" + dd}</span><span><span class="up-date">${dotDate(iso)} (${dowOf(iso)})</span><span class="up-meta">출시 예정 · 눌러서 제품 보기</span></span><span class="up-cnt">${fmt(byDateCount(iso))}<small style="font:600 11px var(--font-sans);color:var(--muted)"> 건</small></span></button>`;
    }).join("");
    const winter = ((S().season_top || {}).winter || []).slice(0, 8);
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">LAUNCH CALENDAR · D-DAY</div><h1 class="h1">출시 예정 D-Day</h1><p class="lead">오늘(${dotDate(today)}) 이후 출시 예정으로 수록된 신상 일정입니다. 예정일은 브랜드 사정으로 바뀔 수 있어요.</p></div></div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">다가오는 출시 예정</div><div class="card-sub">${ks.length}개 날짜 · 출시일 기준</div></div></div><div class="up-list">${rows || `<p class="small">예정된 출시 기록이 없어요.</p>`}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">겨울 시즌 기대 재료</div><div class="card-sub">전체 연도 겨울(12–2월) 키워드 집계</div></div></div><div class="chips">${winter.map((x) => `<span class="chip accent">${esc(x.term)} <b class="num">${fmt(x.count)}</b></span>`).join("")}</div>
          <p class="chart-note">지난 시즌 키워드 빈도 기준 참고 지표예요.</p></article>
      </div>`;
    state.cal.selected = "";
  }

  /* ---------------- 10. View: ANALYSIS ---------------- */
  const PERIODS = { "7d": { label: "7일", days: 7 }, "30d": { label: "30일", days: 30 }, "90d": { label: "90일", days: 90 }, "all": { label: "전체" } };
  function anFilterLabel() { const an = state.an; return an.brand ? an.brand : an.cat ? an.cat : ""; }
  function anYmList() { return dataMonthKeys(); }
  function anScope() {
    const an = state.an; const yms = anYmList(); const by = S().by_ym || {}; const byCat = S().by_ym_category || {};
    if (an.brand) {
      const b = brandObj(an.brand);
      const mm = yms.map((ym) => ym.slice(0, 4) === "2026" ? num(b && b.monthly ? b.monthly[+ym.slice(5, 7) - 1] : 0) : (ym === "2027-01" ? num(b && b.x2701) : 0));
      return { type: "brand", label: an.brand, yms, monthly: mm, total: b ? num(b.count) : 0 };
    }
    if (an.cat) { const mm = yms.map((ym) => num((byCat[ym] || {})[an.cat])); return { type: "cat", label: an.cat, yms, monthly: mm, total: num((S().by_category || {})[an.cat]) }; }
    return { type: "all", label: "전체", yms, monthly: yms.map((ym) => num((by[ym] || {}).count)), total: num(S().total_products) };
  }
  function anTrend() {
    const an = state.an; const today = todayKST();
    if (an.cat || an.brand) {
      const sc = anScope();
      return { kind: "monthly", labels: sc.yms.map(ymShort), fullLabels: sc.yms.map(ymLabel), cur: sc.monthly.slice(), prev: null, ma: null, canCompare: false, curDays: null,
        title: "월별 신상 출시 추이", sub: ymLabel(sc.yms[0]) + " – " + ymLabel(sc.yms[sc.yms.length - 1]) + " · " + (an.brand ? "브랜드 " + an.brand : "카테고리 " + an.cat) + " · 월별 기준" };
    }
    if (an.period === "all") {
      const bd = S().by_date || {}; const byM = {};
      Object.keys(bd).forEach((k) => { const m = k.slice(0, 7); byM[m] = (byM[m] || 0) + num(bd[k]); });
      const ms = Object.keys(byM).sort();
      return { kind: "monthly", labels: ms.map((m) => m.slice(2).replace("-", ".")), fullLabels: ms.map((m) => ymLabel(m)), cur: ms.map((m) => byM[m]), prev: null, ma: null, canCompare: false, curDays: null,
        title: "전체 기간 월별 추이", sub: dotDate(ms[0]) + " ~ " + dotDate(ms[ms.length - 1]) + " · 일 단위 출시일 합계 · 출시 예정 포함" };
    }
    const days = (PERIODS[an.period] || PERIODS["30d"]).days;
    const curDays = daysRange(today, days), prevDays = daysRange(addDays(today, -days), days);
    const cur = curDays.map(byDateCount), prev = prevDays.map(byDateCount);
    const ma = curDays.map((iso) => { let s = 0; for (let k = 0; k < 7; k++) s += byDateCount(addDays(iso, -k)); return Math.round((s / 7) * 10) / 10; });
    return { kind: "daily", labels: curDays.map(shortDate), fullLabels: curDays.map((d) => dotDate(d) + " (" + dowOf(d) + ")"), cur, prev, ma,
      prevLabels: prevDays.map((d) => dotDate(d) + " (" + dowOf(d) + ")"), prevShort: prevDays.map(shortDate), canCompare: true, curDays,
      title: "일별 신상 출시 추이", sub: "출시일 일별 · 최근 " + days + "일(" + dotDate(curDays[0]) + "–" + dotDate(curDays[curDays.length - 1]) + ")" };
  }
  function anVisibleTrend() {
    const t = anTrend(); const an = state.an; let a = 0, b = t.cur.length - 1;
    if (an.zoom && t.kind === "daily") {
      a = Math.max(0, Math.min(t.cur.length - 1, an.zoom[0])); b = Math.max(0, Math.min(t.cur.length - 1, an.zoom[1]));
      if (b - a < 2) { an.zoom = null; a = 0; b = t.cur.length - 1; }
    }
    const sl = (arr) => arr ? arr.slice(a, b + 1) : null;
    return Object.assign({}, t, { a, b, zoned: a !== 0 || b !== t.cur.length - 1, labels: t.labels.slice(a, b + 1), fullLabels: t.fullLabels.slice(a, b + 1), cur: sl(t.cur), prev: sl(t.prev), ma: sl(t.ma), prevLabels: sl(t.prevLabels), prevShort: sl(t.prevShort) });
  }
  function anKpis() {
    const an = state.an; const sc = anScope(); const filtered = !!(an.cat || an.brand);
    const yms = sc.yms; const lm = latestFullYm(); const pm = prevYm(lm);
    const curM = sc.monthly[yms.indexOf(lm)] != null ? sc.monthly[yms.indexOf(lm)] : 0;
    const prevM = sc.monthly[yms.indexOf(pm)] != null ? sc.monthly[yms.indexOf(pm)] : 0;
    const mom = pctChange(curM, prevM);
    const s = S();
    /* P0-2: 누적 KPI 옆에는 증감률 배지를 두지 않는다 */
    const k1 = { key: "a_total", label: filtered ? "선택 범위 수록 제품" : "수록 제품", value: sc.total, unit: "건", sub: filtered ? anFilterLabel() + " 기준 · 전체 기간" : "2024년 7월~" + ymLabel(latestAnyYm()) + " 수록 · 출시 예정 포함" };
    let k2;
    if (filtered) {
      k2 = { key: "a_recent", label: ymLabel(lm) + " 출시", value: curM, unit: "건", delta: mom, deltaTitle: ymLabel(lm) + " vs " + ymLabel(pm), sub: ymLabel(pm) + " " + fmt(prevM) + "건 · 선택 필터 기준" };
    } else {
      const t = anTrend(); const sumCur = t.cur.reduce((a, b) => a + b, 0); const sumPrev = t.prev ? t.prev.reduce((a, b) => a + b, 0) : null;
      k2 = { key: "a_recent", label: an.period === "all" ? "월평균 출시" : "최근 " + PERIODS[an.period].label + " 출시", value: an.period === "all" ? Math.round(sumCur / t.cur.length) : sumCur, unit: "건", delta: pctChange(sumCur, sumPrev), deltaTitle: "직전 기간 대비", sub: an.period === "all" ? dotDate(t.fullLabels[0]) + "~" + dotDate(t.fullLabels[t.fullLabels.length - 1]) + " 월별 합계 기준" : dotDate(t.curDays[0]) + "–" + dotDate(t.curDays[t.curDays.length - 1]) };
    }
    let bcount = num(s.total_brands), bsub = "편의점 4사 · 카페 · QSR · 식품";
    if (an.brand) { bcount = 1; bsub = "브랜드 " + an.brand; }
    else if (an.cat) { bcount = brandsByCount(an.cat).length; bsub = an.cat + " 카테고리 브랜드"; }
    const k3 = { key: "a_brands", label: "수록 브랜드", value: bcount, unit: "곳", sub: bsub };
    const by = s.by_ym || {}; const hlCur = num((by[lm] || {}).highlight); const hlPrev = num((by[pm] || {}).highlight);
    const k4 = { key: "a_hl", label: "성과 배지", value: num(s.highlight_count), unit: "건", sub: "누적 · 최근월 " + ymLabel(lm) + " " + fmt(hlCur) + "건" + (hlPrev ? " (전월 " + fmt(hlPrev) + "건)" : "") };
    return [k1, k2, k3, k4];
  }
  function anInsight() {
    const an = state.an; const sc = anScope();
    if (an.cat || an.brand) {
      let bi = 0; sc.monthly.forEach((v, i) => { if (v > sc.monthly[bi]) bi = i; });
      return `${sc.label}, ${ymLabel(sc.yms[bi])}에 가장 많이 나왔어요 — ${fmt(sc.monthly[bi])}건`;
    }
    const t = anTrend();
    if (t.kind === "monthly") {
      const by = S().by_ym || {}; const ys = t.fullLabels; let bi = 0;
      t.cur.forEach((v, i) => { if (num(v) > num(t.cur[bi])) bi = i; });
      return `${ys[bi]} 신상 ${fmt(t.cur[bi])}건으로 가장 많았어요`;
    }
    const sum = t.cur.reduce((a, b) => a + b, 0); const psum = t.prev.reduce((a, b) => a + b, 0); const d = pctChange(sum, psum);
    const days = (PERIODS[an.period] || PERIODS["30d"]).days;
    if (d == null) return `최근 ${days}일 신상 ${fmt(sum)}건`;
    return `최근 ${days}일 신상 ${fmt(sum)}건, 직전 ${days}일보다 ${Math.abs(Math.round(d * 10) / 10)}% ${d >= 0 ? "많아요" : "적어요"}`;
  }
  function anActiveChips() {
    const an = state.an; const parts = [];
    if (an.cat) parts.push(`<button type="button" class="filter-chip" data-act="cat" data-val="" aria-label="카테고리 필터 해제">카테고리: ${esc(an.cat)} <span class="x">✕</span></button>`);
    if (an.brand) parts.push(`<button type="button" class="filter-chip" data-act="brandclear" aria-label="브랜드 필터 해제">브랜드: ${esc(an.brand)} <span class="x">✕</span></button>`);
    if (!parts.length) return "";
    return `<div class="active-filters">${parts.join("")}<button type="button" class="ctl-clear" data-act="clearf">전체 해제</button></div>`;
  }

  function viewAnalysis(sub) {
    if (sub === "deep") return viewAnalysisDeep();
    if (sub === "trend") return viewAnalysisTrend();
    if (sub === "brands") return viewAnalysisBrands();
    if (sub === "cost") return viewAnalysisCost();
    return viewAnalysisOverview();
  }
  function viewAnalysisOverview() {
    const s = S(), an = state.an; const filtered = !!(an.cat || an.brand); const vis = anVisibleTrend();
    const kpis = anKpis();
    const legend = [`<button type="button" class="legend-btn" data-act="series" data-series="cur" aria-pressed="${!an.hide.cur}"><span class="legend-swatch"></span>${vis.kind === "daily" ? "이번 기간" : "월별 추이"}</button>`];
    if (vis.canCompare) legend.push(`<button type="button" class="legend-btn" data-act="series" data-series="prev" aria-pressed="${an.compare && !an.hide.prev}" title="지난 기간을 점선으로 겹쳐 보여줘요"><span class="legend-swatch dashed"></span>지난 기간</button>`);
    if (vis.kind === "daily") legend.push(`<button type="button" class="legend-btn" data-act="series" data-series="ma" aria-pressed="${!an.hide.ma}"><span class="legend-swatch s3"></span>7일 이동평균</button>`);

    // donut
    const cats = RAW_CATS.map((c) => ({ key: c, name: c, value: num((s.by_category || {})[c]), color: catColor(c) })).filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
    const catTotal = cats.reduce((a, b) => a + b.value, 0);
    const selCat = an.cat || (an.brand && brandObj(an.brand) ? brandObj(an.brand).main_cat : "");
    const donutItems = cats.map((d) => ({ key: d.key, name: d.name, value: d.value, color: d.color }));

    // top brands
    let blist;
    if (an.cat) blist = brandsByCount(an.cat);
    else if (an.brand) { const b = brandObj(an.brand); blist = brandsByCount(b ? b.main_cat : ""); }
    else blist = brandsByCount("");
    const btop = blist.slice(0, 10); const bmax = btop.length ? num(btop[0].count) : 1;
    const scopeDen = (an.cat ? num((s.by_category || {})[an.cat]) : (an.brand && brandObj(an.brand) && !an.cat ? num((s.by_category || {})[brandObj(an.brand).main_cat]) : num(s.total_products))) || 1;

    // heatmap
    const gm = s.gap_matrix || {}; const rowsK = RAW_CATS.filter((c) => gm[c]); const cols = rowsK.length ? Object.keys(gm[rowsK[0]]) : [];
    let hmax = 0; rowsK.forEach((r) => cols.forEach((c) => { hmax = Math.max(hmax, num(gm[r][c])); }));
    const heatSel = an.heatSel || "";
    const heatGrid = `<div class="heat-scroll"><div class="heat-grid" style="grid-template-columns:136px repeat(${cols.length}, minmax(36px, 1fr))">` +
      `<div class="heat-cell head"></div>` + cols.map((c) => `<div class="heat-cell head">${esc(c)}</div>`).join("") +
      rowsK.map((r) => {
        const rowSel = an.cat === r;
        return `<button type="button" class="heat-cell rowhead" data-act="cat" data-val="${attr(r)}" aria-pressed="${rowSel}">${esc(r)}</button>` +
          cols.map((c) => {
            const v = num(gm[r][c]); const key = r + "|" + c; const hs = heatStyle(v, hmax);
            const bg = hs.bg, col = hs.fg;
            const sel = heatSel === key || (rowSel && !heatSel) ? " sel" : "";
            return `<button type="button" class="heat-cell${sel}" data-act="heatcell" data-cat="${attr(r)}" data-term="${attr(c)}" style="background:${bg};color:${col}" data-tip="${attr(r + " × " + c + " · " + fmt(v) + "건")}" aria-label="${attr(r + " " + c + " " + fmt(v) + "건")}">${v > 0 ? fmt(v) : "–"}</button>`;
          }).join("");
      }).join("") + `</div></div>`;
    let heatNote = "셀을 누르면 값을 확인하고, 행 제목을 누르면 그 카테고리로 크로스 필터가 걸려요.";
    if (heatSel) { const p = heatSel.split("|"); const v = num((gm[p[0]] || {})[p[1]]); heatNote = `<b>${esc(p[0])} × ${esc(p[1])}: ${fmt(v)}건</b> · 이 매트릭스 최대 ${fmt(hmax)}건`; }

    const filterNote = filtered ? `<span class="chip accent">${esc(anFilterLabel())}</span>` : "";
    const html = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">ANALYSIS · OVERVIEW</div><h1 class="h1">종합 대시보드</h1><p class="lead">기간·필터·범례를 바꾸면 모든 카드가 같은 데이터로 다시 계산됩니다. 막대를 누르면 크로스 필터, 브랜드를 누르면 제품까지 드릴다운돼요.</p></div><button type="button" class="btn sm" data-act="help">ⓘ 조작 사전</button></div>
      <article class="card" style="padding:14px 16px">
        <div class="controls-row" style="margin-bottom:8px">
          <span class="small" style="font-weight:700;color:var(--ink-2)">기간</span>
          <div class="seg" role="group" aria-label="기간 선택">${Object.keys(PERIODS).map((k) => `<button type="button" class="seg-btn" data-act="period" data-period="${k}" aria-pressed="${!filtered && an.period === k}"${filtered ? ' title="필터를 해제하고 이 기간으로 봐요"' : ""}>${PERIODS[k].label}</button>`).join("")}</div>
          <button type="button" class="switch" data-act="compare" aria-pressed="${an.compare && vis.canCompare}" title="지난 기간을 점선으로 겹쳐 보여줘요"><span class="switch-track" aria-hidden="true"></span><span>지난 기간 비교</span></button>
          <span class="spacer"></span>
          ${vis.zoned ? `<button type="button" class="btn sm" data-act="zoomreset">구간 확대 초기화</button>` : `<span class="small">차트를 드래그하면 구간 확대</span>`}
        </div>
        <div class="insight"><span class="ins-tag">한 줄 인사이트</span><span>${esc(anInsight())}</span></div>
      </article>
      ${anActiveChips()}
      <section class="kpi-grid" style="margin-top:12px" aria-label="핵심 지표">${kpis.map(kpiHTML).join("")}</section>
      <article class="card" style="margin-top:14px">
        <div class="card-head">
          <div><div class="card-title">${esc(vis.title)} ${filterNote}</div><div class="card-sub">${esc(vis.sub)}${vis.zoned ? " · 확대 구간 " + esc(vis.fullLabels[0]) + " – " + esc(vis.fullLabels[vis.fullLabels.length - 1]) : ""}</div></div>
          <div class="chart-legend" role="group" aria-label="범례 토글">${legend.join("")}</div>
        </div>
        <div id="anTrendChart" class="chart-wrap"></div>
        <p class="chart-note">${vis.kind === "daily" ? "<b>크로스헤어</b> 올리면 그날 숫자 · <b>구간 확대</b> 드래그 · <b>기간 비교</b> 점선 오버레이 · <b>범례</b> 이름을 누르면 선이 꺼져요." : "<b>범례</b> 이름을 누르면 선이 꺼져요. 필터를 해제하면 일별 추이와 기간 선택이 다시 열려요."}</p>
      </article>
      <div class="two-col" style="margin-top:14px">
        <article class="card">
          <div class="card-head"><div><div class="card-title">카테고리 분포</div><div class="card-sub">전체 ${fmt(catTotal)}건 · 조각을 누르면 크로스 필터</div></div></div>
          <div class="donut-wrap"><div id="anDonut"></div><div class="donut-legend">${donutItems.map((d) => `<button type="button" class="dl-btn" data-act="cat" data-val="${attr(d.key)}" aria-pressed="${selCat === d.key}"><span class="dl-swatch" style="background:${d.color}"></span><span class="dl-name">${esc(d.name)}</span><span class="dl-val">${Math.round((d.value / catTotal) * 100)}%</span></button>`).join("")}</div></div>
        </article>
        <article class="card">
          <div class="card-head"><div><div class="card-title">TOP 브랜드 10 ${filterNote}</div><div class="card-sub">${an.cat ? esc(an.cat) + " 카테고리" : "전체 카테고리"} · 막대를 누르면 드릴다운</div></div><button type="button" class="link-btn" data-act="sub" data-sub="brands">기업 랭킹 →</button></div>
          <div class="hbars">${btop.map((b, i) => `<button type="button" class="hbar${an.brand && an.brand !== b.brand ? " dim" : ""}" data-act="brand" data-val="${attr(b.brand)}" data-drill="1" aria-pressed="${an.brand === b.brand}" data-tip="${attr(b.brand + " · " + fmt(b.count) + "건 · 점유율 " + (Math.round((num(b.count) / scopeDen) * 1000) / 10) + "% · 피크 " + (num(b.monthly ? b.monthly.indexOf(Math.max.apply(null, b.monthly.map(num))) + 1 : 0)) + "월")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(b.brand)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(b.count) / bmax) * 100))}%"></span></span><span class="hbar-val">${fmt(b.count)}<small>건</small></span></button>`).join("")}</div>
        </article>
      </div>
      <div id="anDrill">${drillHTML()}</div>
      <article class="card" style="margin-top:14px">
        <div class="card-head"><div><div class="card-title">맛 × 카테고리 히트맵</div><div class="card-sub">재료·맛 키워드 10개 × 카테고리 4개 · 수록 건수</div></div><span class="card-hint">크로스 필터 · 셀 선택</span></div>
        ${heatGrid}
        <p class="chart-note" id="heatNote">${heatNote}</p>
      </article>`;
    $("#panel").innerHTML = html;
    runCountUps($("#panel"));
    bindTagTips($("#panel"));

    // main trend chart
    const compact = ($("#anTrendChart").clientWidth || window.innerWidth) < 560;
    const series = [];
    if (!an.hide.cur) series.push({ key: "cur", name: vis.kind === "daily" ? "이번 기간" : "월별 추이", values: vis.cur, color: "var(--chart-1)", area: true });
    if (vis.canCompare && an.compare && !an.hide.prev) series.push({ key: "prev", name: "지난 기간", values: vis.prev, color: "var(--chart-prev)", dashed: true });
    if (vis.kind === "daily" && !an.hide.ma) series.push({ key: "ma", name: "7일 이동평균", values: vis.ma, color: "var(--chart-3)" });
    TO.lineChart($("#anTrendChart"), {
      labels: vis.labels, series, height: compact ? 230 : 290, compact, ariaLabel: vis.title + " " + vis.sub,
      yFmt: (v) => (v >= 1000 ? (v / 1000) + "천" : String(Math.round(v * 10) / 10)),
      zoom: vis.kind === "daily" ? { onZoom: (a, b) => { state.an.zoom = [vis.a + a, vis.a + b]; render({ fresh: false }); }, onZoomReset: () => { if (state.an.zoom) { state.an.zoom = null; render({ fresh: false }); } } } : null,
      tip: (i) => {
        const gi = vis.a + i; let h = `<div class="tip-row"><b>${esc(vis.fullLabels[gi])}</b></div>`;
        if (!an.hide.cur) h += `<div class="tip-row"><span><i class="tip-dot" style="background:var(--chart-1)"></i>${vis.kind === "daily" ? "이번 기간" : "월별"}</span><span class="tip-val">${vis.kind === "daily" ? fmt(vis.cur[i]) + "건" : fmt(vis.cur[i]) + "건"}</span></div>`;
        if (vis.canCompare && an.compare && !an.hide.prev) h += `<div class="tip-row"><span><i class="tip-dot" style="background:var(--chart-prev)"></i>지난 기간 ${esc(shortDate(String(vis.prevLabels[gi]).replace(/\./g, "-")) || "")}</span><span class="tip-val">${fmt(vis.prev[i])}건</span></div>`;
        if (vis.kind === "daily" && !an.hide.ma) h += `<div class="tip-row"><span><i class="tip-dot" style="background:var(--chart-3)"></i>7일 이동평균</span><span class="tip-val">${fmt1(vis.ma[i])}건</span></div>`;
        if (vis.canCompare && an.compare && !an.hide.prev) { const d = pctChange(vis.cur[i], vis.prev[i]); if (d != null) h += `<div class="tip-row"><span>지난 기간 대비</span><span class="tip-val">${d >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(d * 10) / 10)}%</span></div>`; }
        return h;
      },
    });
    // donut
    TO.donutChart($("#anDonut"), {
      items: donutItems, size: 150, centerVal: fmt(catTotal), centerLabel: "전체 신상", selectedKey: selCat || "", ariaLabel: "카테고리 분포 도넛",
      tip: (i) => { const d = donutItems[i]; return `<div class="tip-row"><b>${esc(d.name)}</b></div><div class="tip-row"><span>${fmt(d.value)}건</span><span class="tip-val">${Math.round((d.value / catTotal) * 100)}%</span></div><div class="tip-row"><span>클릭하면 크로스 필터</span></div>`; },
      onPick: (i) => setCatFilter(donutItems[i].key),
    });
    if (an.drill) loadDrill(an.drill.brand);
  }
  function setCatFilter(cat) {
    const an = state.an; an.cat = an.cat === cat ? "" : cat; an.brand = ""; an.drill = null; an.zoom = null; an.heatSel = "";
    render({ fresh: false });
  }
  function drillHTML() {
    const an = state.an; if (!an.drill) return "";
    const b = brandObj(an.drill.brand); const cat = (b && b.main_cat) || an.cat || "기타";
    return `<div class="drill-panel ${an.anim === "in-left" ? "in-left" : "in-right"}"><div class="drill-head"><div class="crumb"><button type="button" class="link-btn" data-act="crumb" data-level="all">카테고리</button><span class="sep">›</span><button type="button" class="link-btn" data-act="crumb" data-level="cat">${esc(cat)}</button><span class="sep">›</span><b>${esc(an.drill.brand)}</b></div><button type="button" class="btn sm" data-act="drillback">← 뒤로</button></div><div id="drillBody">${drillSkeletonHTML()}</div></div>`;
  }
  function drillSkeletonHTML() {
    let s = `<div class="pgrid" aria-hidden="true">`;
    for (let i = 0; i < 6; i++) s += `<div class="pcard pcard-skel"><span class="sk" style="width:42%;height:18px"></span><span class="sk" style="width:78%;height:15px"></span><span class="sk" style="width:52%;height:11px"></span><span class="sk" style="width:100%;height:11px"></span><span class="sk" style="width:66%;height:11px"></span></div>`;
    return s + `</div><p class="chart-note" id="drillNote">제품을 불러오는 중…</p>`;
  }
  async function loadDrill(brand) {
    const seq = ++state.drill.req; state.drill.brand = brand; state.drill.loading = true; state.drill.items = [];
    const res = await sbRpc("search_products_preview", { p_brand: brand, p_sort: "recent", p_limit: 6, p_offset: 0 });
    if (seq !== state.drill.req) return;
    const body = $("#drillBody"); if (!body) return;
    if (!res.ok || !res.data || !Array.isArray(res.data.items)) { body.innerHTML = `<p class="small">제품을 불러오지 못했어요.</p>`; return; }
    const items = res.data.items.map(mapRow); const total = num(res.data.total != null ? res.data.total : res.data.total_count);
    body.innerHTML = `<div class="pgrid">${items.map(pcardHTML).join("")}</div><p class="chart-note">최신 ${items.length}건 미리보기 · 전체 <b>${fmt(total)}건</b> <button type="button" class="link-btn" data-act="dbjump" data-brand="${attr(brand)}">제품 DB에서 전체 보기 →</button></p>`;
  }

  function heatLegendNote(cat, term, v, max) { return `<b>${esc(cat)} × ${esc(term)}: ${fmt(v)}건</b> · 이 매트릭스 최대 ${fmt(max)}건`; }


  /* ---------------- 10-B. View: ANALYSIS DEEP DIVE (v10.2) ---------------- */
  function deepDoc() {
    return DEEP && DEEP.demographics && Array.isArray(DEEP.demographics.keywords) && DEEP.demographics.keywords.length ? DEEP : null;
  }
  function fmtViews(v) {
    const x = num(v);
    if (x >= 100000000) return (x / 100000000).toFixed(1).replace(/\.0$/, "") + "억";
    if (x >= 10000) return (x / 10000).toFixed(1).replace(/\.0$/, "") + "만";
    return fmt(x);
  }
  function pctTurn(r) { return r == null || !isFinite(num(r)) ? null : (num(r) - 1) * 100; }
  function deltaSpan(v) {
    if (v == null || !isFinite(v)) return `<span class="delta flat">–</span>`;
    const up = v > 0.05, down = v < -0.05;
    const cls = up ? "up" : down ? "down" : "flat";
    const arrow = up ? "▲ " : down ? "▼ " : "– ";
    return `<span class="delta ${cls}">${arrow}${fmt1(Math.abs(v))}%</span>`;
  }
  function deepSel(d) {
    const list = d.demographics.keywords; const want = state.deep.kw;
    return list.find((k) => k.keyword === want) || list[0];
  }
  function ageBarsHTML(ages, topAge) {
    const amax = Math.max.apply(null, ages.map((a) => num(a.share)).concat([1]));
    return ages.map((a) => {
      const w = Math.max(4, Math.min(100, Math.round((num(a.share) / amax) * 100)));
      return `<div class="age-row${a.label === topAge ? " top" : ""}"><span class="age-lab">${esc(a.label)}</span><span class="age-track"><span class="age-fill" style="width:${w}%"></span></span><span class="age-val">${fmt1(a.share)}%<small>${num(a.index).toFixed(2)}x</small></span></div>`;
    }).join("");
  }
  function genBarHTML(g) {
    const f = num(g.female.share), m = num(g.male.share);
    const fw = Math.max(2, Math.min(98, f));
    return `<div class="gen-bar" role="img" aria-label="여성 ${fmt1(f)}%, 남성 ${fmt1(m)}%"><span class="gen-seg f" style="width:${fw}%"></span><span class="gen-seg m" style="width:${(100 - fw).toFixed(2)}%"></span></div>` +
      `<div class="gen-leg"><span class="gen-it"><i class="gen-dot f" aria-hidden="true"></i>여성 <b>${fmt1(f)}%</b><small>${num(g.female.index).toFixed(2)}x</small></span><span class="gen-it"><i class="gen-dot m" aria-hidden="true"></i>남성 <b>${fmt1(m)}%</b><small>${num(g.male.index).toFixed(2)}x</small></span></div>`;
  }
  function bindYtThumbs(root) {
    $$("img.yt-img", root || document).forEach((img) => {
      if (img.__bound) return; img.__bound = true;
      const fail = () => { img.style.display = "none"; if (img.parentNode) img.parentNode.classList.add("noimg"); };
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0) fail();
    });
  }
  /* ---------- v11.2: 검색광고 키워드 지표 (딥다이브 키워드 상세 · 월간 검색량·누적 블로그 문서수·자체 경쟁도) ---------- */
  function searchadOf(keyword) {
    if (!SEARCHAD || !Array.isArray(SEARCHAD.keywords)) return null;
    const k = String(keyword || "").trim();
    return SEARCHAD.keywords.find((x) => String(x.keyword || "").trim() === k) || null;
  }
  function fmtRatio(v) { return num(v).toLocaleString("ko-KR", { maximumFractionDigits: 1 }); }
  function searchadHTML(keyword, sa) {
    if (!sa) return "";
    const m = sa.metrics || {};
    const ad = sa.searchad || {};
    const grade = m.competition_grade || "—";
    const ratio = m.blog_saturation_ratio;
    const pc = num(ad.monthly_pc_qc_cnt), mo = num(ad.monthly_mobile_qc_cnt);
    const total = num(m.monthly_total_qc);
    const daily = num(m.daily_avg_qc);
    const hasBlog = m.blog_total_docs != null && isFinite(num(m.blog_total_docs)) && num(m.blog_total_docs) > 0;
    const lower = !!m.qc_is_lower_bound || !!ad.monthly_total_qc_is_lower_bound;
    const gradeCls = ({ "포화": "sat", "치열": "hot", "적정": "ok", "블루오션": "blue" })[grade] || "na";
    const relAll = Array.isArray(sa.related_keywords) ? sa.related_keywords : [];
    /* 초코: 검색 결과가 학습지 브랜드로 오매칭돼 F&B 연관 키워드에서 제외 */
    const excluded = String(keyword) === "초코";
    const rel = excluded ? [] : relAll.slice(0, 10);
    const relChips = rel.map((r) => `<button type="button" class="sa-chip" data-act="homekw" data-val="${attr(r.rel_keyword)}" title="${attr("월간 검색량 " + fmt(r.monthly_total_qc) + "회")}"><b>${esc(r.rel_keyword)}</b><small>${fmt(r.monthly_total_qc)}</small></button>`).join("");
    const relHTML = relChips ? `<div class="sa-chips">${relChips}</div>`
      : `<p class="sa-empty">연관 데이터 없음${excluded ? " — ‘초코’는 학습지 브랜드 오매칭으로 F&B 연관 키워드에서 제외했어요." : " — 이 키워드의 연관 키워드가 수집되지 않았어요."}</p>`;
    return `<div class="sa-wrap" aria-label="키워드 검색 지표">
      <div class="sa-head"><span class="sa-title">키워드 검색 지표</span><span class="sa-sub">월간 검색량 · 누적 블로그 문서수 · TASTE ON 자체 경쟁도</span></div>
      <div class="sa-cards">
        <div class="sa-card">
          <div class="sa-lab">월간 검색량</div>
          <div class="sa-val">${fmt(total)}<small>회</small>${lower ? `<span class="sa-flag">하한</span>` : ""}</div>
          <div class="sa-meta">PC ${fmt(pc)} · 모바일 ${fmt(mo)}</div>
          <div class="sa-foot">일평균 <b>${fmt(daily)}</b>회${lower ? " · ‘< 10’ 항목은 0으로 계산한 하한값" : ""}</div>
        </div>
        <div class="sa-card">
          <div class="sa-lab">누적 블로그 문서수</div>
          <div class="sa-val">${hasBlog ? fmt(m.blog_total_docs) : "—"}<small>건</small></div>
          <div class="sa-meta">누적 전체 문서수</div>
          <div class="sa-foot">월간 발행량 아님 — 키워드를 포함한 누적 문서 수</div>
        </div>
        <div class="sa-card sa-grade ${gradeCls}">
          <div class="sa-lab">경쟁도 <span class="sa-tag">자체 산식</span></div>
          <div class="sa-val">${esc(grade)}</div>
          <div class="sa-meta">누적 문서수 ÷ 월간 검색량 × 100 = <b>${ratio == null ? "—" : fmtRatio(ratio) + "%"}</b></div>
          <div class="sa-foot">${ad.comp_idx ? "검색광고 원본 경쟁정도 " + esc(ad.comp_idx) + " · " : ""}100 미만 블루오션 · 100~500 적정 · 500~2,000 치열 · 2,000+ 포화</div>
        </div>
      </div>
      <div class="sa-rel">
        <div class="sa-rel-head"><span class="sa-rel-title">연관 키워드</span><span class="sa-rel-sub">월간 검색량순 · 최대 10개${rel.length ? " · 칩을 누르면 제품 DB에서 찾아요" : ""}</span></div>
        ${relHTML}
      </div>
      <p class="chart-note">월간 검색량은 검색광고 키워드도구의 월간 PC·모바일 검색수 추정치예요. 경쟁도는 검색광고가 제공하는 지수가 아니라 <b>누적 블로그 문서수 ÷ 월간 검색량 × 100</b>으로 TASTE ON이 자체 계산한 참고 지표이고, 누적 문서수 기준이라 오래된 키워드일수록 과대평가될 수 있어요(월간 발행량 지표 아님).</p>
    </div>`;
  }
  function viewAnalysisDeep() {
    const d = deepDoc(); const panel = $("#panel");
    if (!d) {
      panel.innerHTML = `<div class="panel-head"><div class="ph-txt"><div class="kicker">ANALYSIS · DEEP DIVE</div><h1 class="h1">분석 딥다이브</h1></div></div><div class="notice">딥다이브 데이터를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</div>`;
      return;
    }
    const dm = d.demographics; const kw = deepSel(d); const sm = kw.summary || {};
    const yt = d.youtube || {}; const ytAll = !!state.deep.ytAll;
    const yv = yt.videos || []; const yShow = ytAll ? yv : yv.slice(0, 10);
    const sig = d.signal || {}; const ing = d.ingredient || {};
    const kamis = ing.kamis || { items: [] }; const cust = ing.customs || { items: [] };
    const custItems = cust.items || [];
    const custSel = custItems.find((x) => x.hs === state.deep.cust) || custItems[0] || null;

    /* ① 키워드 칩 */
    const kwChips = dm.keywords.map((k) => {
      const mom = pctTurn(k.mom7);
      const bg = k.badge && k.badge !== "—" && k.badge !== "-" ? k.badge : "";
      return `<button type="button" class="deep-kw" data-act="deepkw" data-val="${attr(k.keyword)}" aria-pressed="${k.keyword === kw.keyword ? "true" : "false"}" title="검색 관심 7일 모멘텀(7일 평균 ÷ 직전 7일 평균)"><span class="dk-top"><span class="dk-rank">${pad2(k.rank)}</span>${bg ? `<span class="dk-badge">${esc(bg)}</span>` : ""}</span><span class="dk-name">${esc(k.keyword)}</span><span class="dk-mom">${mom == null ? "검색 추이" : (mom >= 0 ? "▲ " : "▼ ") + fmt1(Math.abs(mom)) + "%"}</span></button>`;
    }).join("");

    /* 선택 키워드 드릴다운 */
    const m7 = pctTurn(kw.mom7), m3 = pctTurn(kw.mom3);
    const sigLine = kw.one_liner ? kw.one_liner : ("검색 관심 7일 " + (m7 == null ? "–" : (m7 >= 0 ? "+" : "−") + fmt1(Math.abs(m7)) + "%") + " · 3일 " + (m3 == null ? "–" : (m3 >= 0 ? "+" : "−") + fmt1(Math.abs(m3)) + "%"));
    const domIsF = (sm.gender_dominant || "") === "여성";
    const domShare = domIsF ? num(kw.gender.female.share) : num(kw.gender.male.share);
    const insText = (sm.top_age ? `${sm.top_age}에서 가장 많이 찾고(${num(sm.top_index).toFixed(2)}x), ` : "") + (sm.low_age ? `${sm.low_age}는 ${num(sm.low_index).toFixed(2)}x로 가장 낮아요. ` : "") + `성별은 ${esc(sm.gender_dominant || "여성")} 비중이 ${fmt1(domShare)}%로 더 커요.`;
    const prodChips = (kw.products || []).map((p) => `<span class="pchip"><b>${esc(p.name)}</b>${p.brand ? `<em>${esc(p.brand)}</em>` : ""}<small>${fmt(p.mentions)}회</small></span>`).join("");

    /* ② YouTube */
    const ytCards = yShow.map((v) => {
      const url = safeUrl(v.url); const thumb = safeUrl(v.thumb);
      return `<article class="yt-card">
        <a class="yt-thumb" href="${attr(url || "#")}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">
          ${thumb ? `<img class="yt-img" src="${attr(thumb)}" alt="" loading="lazy" decoding="async">` : ""}
          <span class="yt-fallback">▶</span><span class="yt-rank">${pad2(v.rank)}</span>
        </a>
        <div class="yt-body">
          <h3 class="yt-title"><a href="${attr(url || "#")}" target="_blank" rel="noopener noreferrer">${esc(v.title)}</a></h3>
          <div class="yt-ch">${esc(v.channel)}</div>
          <div class="yt-stats"><span>조회 <b>${fmtViews(v.views)}</b></span><span>참여율 <b>${fmt1(v.engagement_pct)}%</b></span></div>
          <div class="yt-foot"><span class="yt-date">${esc(v.published)}</span><a class="yt-link" href="${attr(url || "#")}" target="_blank" rel="noopener noreferrer" aria-label="${attr(v.title + " 유튜브에서 보기")}">유튜브에서 보기 ↗</a></div>
        </div>
      </article>`;
    }).join("");

    /* ③ 제조사·품목 시그널 */
    const yrs = (sig.years || []).filter((y) => !/^~/.test(String(y.label)));
    const preY = (sig.years || [])[0] && /^~/.test(String((sig.years || [])[0].label)) ? (sig.years || [])[0] : null;
    const makers = sig.makers_recent || []; const mmax = makers.length ? num(makers[0].recent) : 1;
    const makerRows = makers.map((m, i) => {
      let dlt = `<span class="delta new">NEW</span>`;
      if (num(m.prev) > 0) dlt = deltaSpan(m.delta);
      const w = Math.max(3, Math.round((num(m.recent) / mmax) * 100));
      return `<div class="hbar" data-tip="${attr(m.name + " · 최근 30일 " + fmt(m.recent) + "건 · 이전 30일 " + fmt(m.prev) + "건 · 5년 누적 " + fmt(m.total) + "건 · 최근 보고 " + (m.latest || "–"))}"><span class="hbar-label"><span class="rk">${i + 1}</span><span class="mk-wrap">${esc(m.name)}${dlt}</span></span><span class="hbar-track"><span class="hbar-fill" style="width:${w}%"></span></span><span class="hbar-val">${fmt(m.recent)}<small>건</small></span></div>`;
    }).join("");
    const types = sig.types || []; const tmax = types.length ? num(types[0].count) : 1;
    const typeRows = types.map((t, i) => {
      const w = Math.max(3, Math.round((num(t.count) / tmax) * 100));
      const share = sig.total ? Math.round((num(t.count) / num(sig.total)) * 1000) / 10 : 0;
      return `<div class="hbar" data-tip="${attr(t.label + " · " + fmt(t.count) + "건 · 전체의 " + share + "%")}"><span class="hbar-label"><span class="rk">${i + 1}</span><span>${esc(t.label)}</span></span><span class="hbar-track"><span class="hbar-fill" style="width:${w}%"></span></span><span class="hbar-val">${fmt(t.count)}<small>건</small></span></div>`;
    }).join("");

    /* ④ 원재료·수입 단가 */
    const kItems = kamis.items || [];
    const kTiles = kItems.map((x) => {
      const ch = x.ch30;
      const cls = ch == null ? "flat" : ch > 0.05 ? "up" : ch < -0.05 ? "down" : "flat";
      const arrow = ch == null ? "" : ch > 0.05 ? "▲ " : ch < -0.05 ? "▼ " : "– ";
      const chHtml = ch == null ? `<span class="delta flat">–</span>` : `<span class="delta ${cls}">${arrow}${fmt1(Math.abs(ch))}%</span>`;
      const tip = x.item + " " + x.variety + " · " + fmt(x.price) + "원/" + x.unit + (x.price_kg != null ? " · 1kg " + fmt(x.price_kg) + "원" : "") + (ch != null ? " · 30일 " + (ch >= 0 ? "+" : "") + ch + "%" : "") + (x.same_variety === false ? " · 30일 전 같은 품목 다른 품종 기준" : "");
      return `<div class="ing-tile" data-tip="${attr(tip)}"><div class="ing-name">${esc(x.item)} <small>${esc(x.variety)}</small></div><div class="ing-price">${fmt(x.price)}<small>원 / ${esc(x.unit)}</small></div><div class="ing-foot">${chHtml}<small>${x.same_variety === false ? "30일 · 품종 교체" : "30일"}</small></div><div class="ing-spark" aria-hidden="true">${sparklineSVG((x.spark || []).slice(-30), "var(--chart-3)")}</div></div>`;
    }).join("");
    const cmax = Math.max.apply(null, custItems.map((x) => num(x.avg_usd_kg)).concat([1]));
    const custRows = custItems.map((x) => {
      const mom = x.mom;
      const badge = mom == null ? `<span class="delta flat">–</span>` : deltaSpan(mom);
      const on = custSel && custSel.hs === x.hs;
      return `<button type="button" class="cust-row" data-act="cust" data-val="${attr(x.hs)}" aria-pressed="${on ? "true" : "false"}" data-tip="${attr(x.label + " · kg당 평균 $" + num(x.avg_usd_kg).toFixed(2) + " · 최대 수입국 " + (x.top_country || "–") + " " + (x.top_share != null ? x.top_share + "%" : ""))}"><span class="cust-name">${esc(x.label)}</span><span class="cust-mid"><span class="cust-bar"><span style="width:${Math.max(4, Math.round((num(x.avg_usd_kg) / cmax) * 100))}%"></span></span><span class="cust-spark" aria-hidden="true">${sparklineSVG((x.series || []).map((s) => s.usd_kg), "var(--chart-3)")}</span></span><span class="cust-usd">$${num(x.avg_usd_kg).toFixed(2)}<small>/kg</small></span><span class="cust-mom">${badge}</span></button>`;
    }).join("");
    let custDetail = "";
    if (custSel) {
      const cs = custSel; const ctry = cs.countries || []; const ccmax = Math.max.apply(null, ctry.map((c) => num(c.usd_kg)).concat([1]));
      const cheapest = ctry.reduce((a, b) => (num(a.usd_kg) <= num(b.usd_kg) ? a : b), ctry[0] || { name: "", usd_kg: 1 });
      const priciest = ctry.reduce((a, b) => (num(a.usd_kg) >= num(b.usd_kg) ? a : b), ctry[0] || { name: "", usd_kg: 1 });
      const ratio = num(cheapest.usd_kg) ? num(priciest.usd_kg) / num(cheapest.usd_kg) : null;
      const crows = ctry.map((c, i) => `<div class="hbar" data-tip="${attr(c.name + " · kg당 $" + num(c.usd_kg).toFixed(2) + " · 수입 비중 " + c.share + "%")}"><span class="hbar-label"><span class="rk">${i + 1}</span><span>${esc(c.name)}</span></span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(4, Math.round((num(c.usd_kg) / ccmax) * 100))}%"></span></span><span class="hbar-val">$${num(c.usd_kg).toFixed(2)}<small>비중 ${fmt1(c.share)}%</small></span></div>`).join("");
      custDetail = `<div class="cust-detail"><div class="cd-head"><div><div class="card-title">국가별 kg당 평균 수입 단가 <span class="chip accent">${esc(cs.label)}</span></div><div class="card-sub">2026.01–11 누적 · 상위 ${ctry.length}개국 · US$ / kg</div></div></div><div class="hbars">${crows}</div><p class="chart-note">전체 평균 <b>$${num(cs.avg_usd_kg).toFixed(2)}/kg</b> · 상위 ${ctry.length}개국 중 가장 저렴한 곳은 <b>${esc(cheapest.name)} $${num(cheapest.usd_kg).toFixed(2)}</b>, 가장 비싼 곳은 <b>${esc(priciest.name)} $${num(priciest.usd_kg).toFixed(2)}</b>${ratio && ratio >= 1.05 ? " — 최대 " + fmt1(ratio) + "배 차이" : ""}${cs.low ? " · 상위 8개국 최저가 " + esc(cs.low.name) + " $" + num(cs.low.usd_kg).toFixed(2) : ""}</p></div>`;
    }

    const html = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">ANALYSIS · DEEP DIVE</div><h1 class="h1">분석 딥다이브</h1><p class="lead">급상승 키워드를 누가 찾는지(연령·성별), 무엇이 함께 언급되는지(세부 제품), 어디서 뜨는지(영상), 원가가 어떻게 움직이는지(원재료·수입 단가)까지 한 번에 파고듭니다.</p></div><span class="chip line">기준 ${dotDate(todayKST())} · 하루 4회 집계</span></div>

      <section class="sec-block first" aria-labelledby="d-kw">
        <div class="sec-head"><h2 id="d-kw">급상승 키워드 드릴다운</h2><span class="idx">급상승 F&amp;B TOP 10 · ${esc(dm.window_label || "")}</span></div>
        <div class="deep-kws" role="group" aria-label="급상승 키워드 선택">${kwChips}</div>
        <article class="card deep-panel">
          <div class="card-head"><div><div class="card-title"><span class="dp-rank">${pad2(kw.rank)}</span>${esc(kw.keyword)}</div><div class="card-sub">${esc(dm.note || "앵커 기준 상대 지수 · 1.00 = 평균 수준")} · ${esc(dm.window_label || "")}</div></div></div>
          ${searchadHTML(kw.keyword, searchadOf(kw.keyword))}
          <div class="insight" style="margin-top:10px"><span class="ins-tag">급상승 신호</span><span>${esc(sigLine)}</span></div>
          <div class="dp-grid">
            <div class="dp-block"><div class="dp-h">연령대</div><div class="age-bars">${ageBarsHTML(kw.ages || [], sm.top_age)}</div></div>
            <div class="dp-block"><div class="dp-h">성별</div>${genBarHTML(kw.gender)}<p class="dp-insight">${insText}</p></div>
          </div>
          <div class="dp-block dp-prod"><div class="dp-h">세부 제품명 <span class="dp-h-sub">최근 뉴스·블로그 언급 수 TOP ${(kw.products || []).length}</span></div><div class="pchips">${prodChips}</div></div>
          <p class="chart-note">${esc(dm.explain || "")}</p>
        </article>
      </section>

      <section class="sec-block" aria-labelledby="d-yt">
        <div class="sec-head"><h2 id="d-yt">▶ YouTube 급상승 영상 ${ytAll ? "TOP 20" : "TOP 10"}</h2><span class="idx">${esc(yt.window_label || "")}</span></div>
        <div class="yt-grid">${ytCards}</div>
        <div class="yt-more"><button type="button" class="btn sm" data-act="ytall" aria-expanded="${ytAll ? "true" : "false"}">${ytAll ? "TOP 10만 보기 ▴" : "TOP 20 전체 보기 ▾"}</button><span class="small">${esc(yt.note || "")}</span></div>
      </section>
      ${(GYT && GYT.by_country && GYT.by_country.KR) ? `<section class="sec-block" aria-labelledby="d-ytc">
        <div class="sec-head"><h2 id="d-ytc">YouTube 댓글 감성 · 한국</h2><span class="idx">영상 ${fmt(GYT.by_country.KR.videos_total)}건 · 익명 댓글 ${fmt(GYT.by_country.KR.comment_analyzed)}건 분석</span></div>
        <article class="card">
          <div class="card-head"><div><div class="card-title">한국 편의점·신상 영상 댓글 반응 <span class="chip line">익명 집계</span></div><div class="card-sub">개별 댓글 원문·닉네임은 저장하지 않고 긍정/부정/중립 비율·키워드·시그널 횟수만 집계해요</div></div></div>
          ${sentBarHTML(GYT.by_country.KR.sentiment)}
          <div class="dp-h" style="margin-top:14px">댓글 시그널 횟수</div>
          <div class="chips">${gytSignalsHTML(GYT.by_country.KR.signals)}</div>
          <div class="dp-h" style="margin-top:14px">댓글 키워드 TOP ${((GYT.by_country.KR.top_keywords || []).length)}</div>
          <div class="chips">${(GYT.by_country.KR.top_keywords || []).slice(0, 10).map((k) => `<span class="chip accent">${esc(k.keyword)} <b class="num">${fmt(k.count)}</b> <span class="small">${fmt1(k.share_pct)}%</span></span>`).join("")}</div>
        </article>
      </section>` : ""}

      <section class="sec-block" aria-labelledby="d-sig">
        <div class="sec-head"><h2 id="d-sig">제조사·품목 시그널</h2><span class="idx">신제품 준비 신호 ${fmt(sig.total)}건 · ${fmt(sig.makers)}개 제조사 · 보고일 기준</span></div>
        <div class="two-col">
          <article class="card"><div class="card-head"><div><div class="card-title">연도별 신제품 준비 신호</div><div class="card-sub">2022–2026 · 보고일 기준 · 보고는 출시 확정이 아니에요</div></div></div><div id="deepYearChart"></div><p class="chart-note">막대에 올리면 그 해 건수와 전년 대비 증감이 보여요.${preY ? " 2021년 이전 " + fmt(preY.count) + "건은 제외했어요." : ""}</p></article>
          <article class="card"><div class="card-head"><div><div class="card-title">최근 급증 제조사 TOP 10</div><div class="card-sub">${esc(sig.recent_label || "")} · 이전 30일 대비</div></div></div><div class="hbars">${makerRows || `<p class="small">집계를 불러오지 못했어요.</p>`}</div></article>
        </div>
        <article class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">품목 유형별 분포 TOP ${types.length}</div><div class="card-sub">전체 ${fmt(sig.total)}건 · 그 외 ${fmt(sig.types_total || 0)}개 유형 ${fmt(sig.types_rest || 0)}건</div></div></div><div class="hbars">${typeRows || `<p class="small">집계를 불러오지 못했어요.</p>`}</div></article>
      </section>

      <section class="sec-block" aria-labelledby="d-ing">
        <div class="sec-head"><h2 id="d-ing">원재료·수입 단가 시그널</h2><span class="idx">TASTE ON SIGNAL · 원가 압력 선행 지표</span></div>
        <article class="card"><div class="card-head"><div><div class="card-title">핵심 원재료 시세 <span class="chip line">식품 ${fmt(KAMIS ? KAMIS.counts.items_total : 128)}품목</span></div><div class="card-sub">조사일 시세(kg 환산 평균 · 축산물은 단위당 정규화) · 30일 전 대비 변동률 큰 순 · 분류로 좁혀 보세요</div></div><span class="card-hint">원가 압력 선행 지표</span></div>${kamisCoreHTML({ limit: 10, searchable: false, moreLink: true })}</article>
        <article class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">핵심 수입 원료 kg당 평균 수입 단가</div><div class="card-sub">2026.01–11 누적 · US$ / kg · 2026.11 전월 대비 · 항목을 누르면 국가별로 펼쳐져요</div></div></div><div class="cust-list">${custRows || `<p class="small">수입 단가를 불러오지 못했어요.</p>`}</div>${custDetail}<p class="chart-note">${esc(ing.note || "")}</p></article>
      </section>`;
    panel.innerHTML = html;
    bindTagTips(panel);
    bindYtThumbs(panel);
    // 연도별 막대 차트
    const yc = $("#deepYearChart");
    if (yc && yrs.length) {
      const compact = (yc.clientWidth || window.innerWidth) < 560;
      TO.vbarChart(yc, {
        items: yrs.map((r, i) => ({ label: r.label + "년", value: r.count, topLabel: fmt(r.count), color: i === yrs.length - 1 ? "var(--chart-1)" : "var(--chart-3)" })),
        height: compact ? 200 : 230, compact, yFmt: (v) => (v >= 1000 ? Math.round(v / 1000) + "천" : String(Math.round(v))), ariaLabel: "연도별 신제품 준비 신호",
        tip: (i) => { const r = yrs[i]; const p = i > 0 ? yrs[i - 1].count : null; const dd = p ? pctChange(r.count, p) : null; return `<div class="tip-row"><b>${esc(r.label)}년</b></div><div class="tip-row"><span>신제품 준비 신호</span><span class="tip-val">${fmt(r.count)}건</span></div>` + (dd != null ? `<div class="tip-row"><span>전년 대비</span><span class="tip-val">${dd >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(dd * 10) / 10)}%</span></div>` : ""); },
      });
    }
  }

  function viewAnalysisTrend() {
    const s = S(); const yr = annualYear();
    const yoy = YOY && Array.isArray(YOY.series) ? YOY.series : [];
    const ym2026 = dataMonthKeys().filter((k) => k.slice(0, 4) === yr);
    const psm = s.price_stats_by_ym || {};
    const priceM = ym2026.map((ym) => { const p = psm[ym] || {}; return p.median == null ? null : num(p.median); });
    const mk = s.by_ym_keyword || {};
    const kws = Object.keys(s.by_keyword || {});
    const kwRows = kws.map((k) => ({ k, vals: ym2026.map((ym) => num((mk[ym] || {})[k])), total: ym2026.reduce((a, ym) => a + num((mk[ym] || {})[k]), 0) })).sort((a, b) => b.total - a.total).slice(0, 16);
    let kmax = 0; kwRows.forEach((r) => r.vals.forEach((v) => { kmax = Math.max(kmax, v); }));
    const kSel = state.an.heatSel || "";
    const seasons = [["spring", "봄", "3–5월"], ["summer", "여름", "6–8월"], ["autumn", "가을", "9–11월"], ["winter", "겨울", "12–2월"]];
    const pq = s.price_quality || {};
    const yFirst = yoy.length ? yoy[0].year : ""; const yLast = yoy.length ? yoy[yoy.length - 1].year : "";
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">ANALYSIS · TREND &amp; SEASON</div><h1 class="h1">추이·계절 분석</h1><p class="lead">5년 선행 신호, 월별 가격, 키워드 열기, 시즌 재료를 한 흐름으로 봅니다.</p></div></div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">신제품 준비 신호 · 5년 추이</div><div class="card-sub">${yFirst}–${yLast} 연도별 보고 건수 · ${esc(YOY && YOY.basis ? YOY.basis : "추적 제조사·브랜드 기준")}</div></div><span class="card-hint">막대에 올리면 연간 증감률</span></div><div id="yoyChart"></div><p class="chart-note">매년 원천 보고 건수(원천 스캔 기준)예요. 최근 연도는 수록 신호와 집계 시점이 달라 소폭 다를 수 있어요.</p></article>
        <article class="card"><div class="card-head"><div><div class="card-title">월별 가격 중앙값</div><div class="card-sub">${yr}년 1–12월 · 가격 표기 제품 기준(원) · 확보율 ${fmt1(pq.rate_pct)}% (${fmt(pq.priced)}/${fmt(pq.total)}건)</div></div></div><div id="priceChart"></div><p class="chart-note">가격 미공개 제품은 제외한 중앙값이에요. <b>정상가·행사가·가격 범위</b>가 한 값에 섞여 있을 수 있어(감사 기준 42건) 참고 지표로만 봐 주세요. 전체 중앙값 ${fmt(pq.median)}원(n=${fmt(pq.priced)}).</p></article>
      </div>
      <article class="card" style="margin-top:14px">
        <div class="card-head"><div><div class="card-title">키워드 × 월 히트맵</div><div class="card-sub">트렌드 키워드 ${kwRows.length}개 × ${yr}년 12개월 · 수록 건수</div></div><span class="card-hint">행을 누르면 키워드 요약</span></div>
        <div class="heat-scroll"><div class="heat-grid" style="grid-template-columns:140px repeat(12, minmax(32px, 1fr))"><div class="heat-cell head"></div>${ym2026.map((ym) => `<div class="heat-cell head">${+ym.slice(5, 7)}월</div>`).join("")}${kwRows.map((r) => `<button type="button" class="heat-cell rowhead" data-act="kwrow" data-term="${attr(r.k)}" aria-pressed="${kSel === r.k}">${esc(r.k)}</button>` + r.vals.map((v, i) => { const hs = heatStyle(v, kmax); return `<span class="heat-cell${kSel === r.k ? " sel" : ""}" style="background:${hs.bg};color:${hs.fg}" data-tip="${attr(r.k + " · " + (+ym2026[i].slice(5, 7)) + "월 · " + fmt(v) + "건")}">${v > 0 ? fmt(v) : "–"}</span>`; }).join("")).join("")}</div></div>
        <p class="chart-note" id="kwNote">${kSel ? (() => { const r = kwRows.find((x) => x.k === kSel); if (!r) return ""; const bi = r.vals.indexOf(Math.max.apply(null, r.vals)); return `<b>${esc(r.k)}</b> · ${yr}년 합계 ${fmt(r.total)}건 · 피크 ${bi + 1}월 ${fmt(r.vals[bi])}건`; })() : "행을 누르면 그 키워드의 연간 합계와 피크 월을 보여 줘요."}</p>
      </article>
      <section class="sec-block"><div class="sec-head"><h2>사계절 기대 재료 TOP 6</h2><span class="idx">전체 연도 시즌별 키워드 집계</span></div><div class="two-col">${seasons.map(([k, lab, mo]) => `<article class="card"><div class="card-head"><div><div class="card-title">${lab} <span class="small">${mo}</span></div><div class="card-sub">시즌 수록 ${fmt(num((s.season_totals || {})[k]))}건</div></div></div><div class="chips">${((s.season_top || {})[k] || []).slice(0, 6).map((x) => `<span class="chip accent">${esc(x.term)} <b class="num">${fmt(x.count)}</b></span>`).join("")}</div></article>`).join("")}</div></section>`;
    bindTagTips($("#panel"));
    const compact = ($("#yoyChart").clientWidth || window.innerWidth) < 560;
    if (yoy.length) {
      TO.vbarChart($("#yoyChart"), {
        items: yoy.map((r, i) => ({ label: r.year + "년", value: r.count, topLabel: fmt(r.count), color: i === yoy.length - 1 ? "var(--chart-1)" : "var(--chart-3)" })),
        height: compact ? 200 : 230, compact, yFmt: (v) => (v >= 1000 ? Math.round(v / 1000) + "천" : String(v)), ariaLabel: "신제품 준비 신호 5년 추이",
        tip: (i) => { const r = yoy[i]; return `<div class="tip-row"><b>${r.year}년</b></div><div class="tip-row"><span>보고 건수</span><span class="tip-val">${fmt(r.count)}건</span></div>` + (r.yoy_pct != null ? `<div class="tip-row"><span>전년 대비</span><span class="tip-val">${r.yoy_pct >= 0 ? "▲" : "▼"} ${Math.abs(r.yoy_pct)}%</span></div>` : ""); },
      });
    } else { $("#yoyChart").innerHTML = `<div class="notice">5년 추이 데이터를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</div>`; }
    const pv = priceM.map((v) => v == null ? 0 : v);
    TO.lineChart($("#priceChart"), {
      labels: ym2026.map(ymShort), series: [{ key: "p", name: "가격 중앙값", values: pv, color: "var(--chart-2)" }],
      height: compact ? 200 : 230, compact, ariaLabel: yr + "년 월별 가격 중앙값", yFmt: (v) => (v >= 1000 ? Math.round(v / 1000) + "천" : String(v)),
      tip: (i) => { const ym = ym2026[i]; const p = psm[ym] || {}; return `<div class="tip-row"><b>${esc(ymLabel(ym))}</b></div><div class="tip-row"><span>가격 중앙값</span><span class="tip-val">${priceM[i] == null ? "-" : fmt(priceM[i]) + "원"}</span></div>` + (p.priced != null ? `<div class="tip-row"><span>표기 제품</span><span class="tip-val">${fmt(p.priced)}건</span></div>` : ""); },
    });
  }
  function setBrandFilter(brand, drill) {
    const an = state.an; const b = brandObj(brand);
    if (an.brand === brand && !drill) { an.brand = ""; an.drill = null; an.anim = "in-left"; render({ fresh: false }); return; }
    if (!an.cat && b && b.main_cat) an.cat = b.main_cat;
    an.brand = brand; an.zoom = null; an.heatSel = "";
    if (drill) { an.drill = { brand }; an.anim = "in-right"; state.drill.req++; }
    render({ fresh: false });
  }
  function viewAnalysisBrands() {
    const s = S(), an = state.an; const cat = an.bcat || "전체";
    const list = brandsByCount(cat).slice(0, 12); const max = list.length ? num(list[0].count) : 1;
    const R = RADAR_L || {}; const mk = ((R.insights || {}).manufacturers || {}).items || []; const tm = ((R.insights || {}).trademark_applicants || {}).items || [];
    const mmax = mk.length ? num(mk[0].count) : 1, tmax = tm.length ? num(tm[0].count) : 1;
    const den = cat === "전체" ? num(s.total_products) : num((s.by_category || {})[cat]);
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">ANALYSIS · BRAND RANKING</div><h1 class="h1">기업 랭킹</h1><p class="lead">카테고리별 브랜드 수록 건수와, TASTE ON SIGNAL의 제조사·출원인 집계를 함께 봅니다. 브랜드 막대를 누르면 제품까지 드릴다운돼요.</p></div></div>
      <div class="controls-row"><span class="small" style="font-weight:700;color:var(--ink-2)">카테고리</span><div class="seg" role="group" aria-label="카테고리 선택">${["전체"].concat(RAW_CATS).map((c) => `<button type="button" class="seg-btn" data-act="bcat" data-val="${attr(c)}" aria-pressed="${cat === c}">${esc(c)}</button>`).join("")}</div></div>
      <article class="card">
        <div class="card-head"><div><div class="card-title">TOP 브랜드 12 ${cat !== "전체" ? `<span class="chip accent">${esc(cat)}</span>` : ""}</div><div class="card-sub">${cat === "전체" ? "전체" : esc(cat)} ${fmt(den)}건 기준 · 클릭하면 드릴다운</div></div></div>
        <div class="hbars">${list.map((b, i) => `<button type="button" class="hbar" data-act="brand" data-val="${attr(b.brand)}" data-drill="1" aria-pressed="${an.brand === b.brand}" data-tip="${attr(b.brand + " · " + fmt(b.count) + "건 · 점유율 " + (Math.round((num(b.count) / (den || 1)) * 1000) / 10) + "% · " + (b.main_cat || "") + "")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(b.brand)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(b.count) / max) * 100))}%"></span></span><span class="hbar-val">${fmt(b.count)}<small>건</small></span></button>`).join("")}</div>
      </article>
      <div id="anDrill">${drillHTML()}</div>
      <div class="two-col" style="margin-top:14px">
        <article class="card"><div class="card-head"><div><div class="card-title">제조사 TOP 10</div><div class="card-sub">${esc(((R.insights || {}).manufacturers || {}).window_label || "최근 30일")} · 신제품 준비 신호</div></div></div><div class="hbars">${mk.map((x, i) => `<div class="hbar" data-tip="${attr(x.name + " · " + fmt(x.count) + "건 · 최근 " + (x.latest || ""))}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(x.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(x.count) / mmax) * 100))}%"></span></span><span class="hbar-val">${fmt(x.count)}<small>건</small></span></div>`).join("") || `<p class="small">집계를 불러오지 못했어요.</p>`}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">네이밍 선행 포착 출원인 TOP 8</div><div class="card-sub">${esc(((R.insights || {}).trademark_applicants || {}).window_label || "수집 표본")} · 파생 집계</div></div></div><div class="hbars">${tm.map((x, i) => `<div class="hbar" data-tip="${attr(x.name + " · " + fmt(x.count) + "건 · 최근 " + (x.latest || ""))}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(x.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(x.count) / tmax) * 100))}%"></span></span><span class="hbar-val">${fmt(x.count)}<small>건</small></span></div>`).join("") || `<p class="small">집계를 불러오지 못했어요.</p>`}</div><p class="chart-note">개별 상표 원본은 정책상 공개하지 않고 출원인별 건수만 집계합니다. 출원은 출시 확정이 아니에요.</p></article>
      </div>`;
    bindTagTips($("#panel"));
    if (an.drill) loadDrill(an.drill.brand);
  }
  function viewAnalysisCost() {
    const R = RADAR_L || {}; const k = R.kamis || {}; const c = R.customs || {};
    const dk = DEEP && DEEP.ingredient && DEEP.ingredient.kamis && Array.isArray(DEEP.ingredient.kamis.items) && DEEP.ingredient.kamis.items.length ? DEEP.ingredient.kamis : null;
    const ksrc = dk ? dk.items.map((x) => ({ item: x.item, variety: x.variety, price_krw: x.price, unit_label: x.unit, change_pct: x.ch30, change_30d_pct: x.ch30 })) : (k.items || []);
    const ksurvey = dk ? dk.date_label : (k.survey_label || k.survey_date || "최근 조사");
    const kitems = ksrc; const fnb = c.fnb || []; const nation = c.nation || {};
    const maxChg = Math.max.apply(null, kitems.map((x) => Math.abs(num(x.change_30d_pct != null ? x.change_30d_pct : x.change_pct))).concat([1]));
    const maxUsd = Math.max.apply(null, fnb.map((x) => Math.max(num(x.imp_usd), num(x.exp_usd))).concat([1]));
    const topImp = nation.top_import || [];
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">ANALYSIS · INPUT COST &amp; TRADE</div><h1 class="h1">원가·교역 지표</h1><p class="lead">원재료 원가 지표와 글로벌 교역 흐름을 요약합니다. 막대에 올리면 상세 수치가 보여요.</p></div></div>
      <article class="card">
        <div class="card-head"><div><div class="card-title">핵심 원재료 원가 지표 <span class="chip line">TASTE ON SIGNAL · 식품 128품목</span></div><div class="card-sub">서울 소매 조사일 시세 · kg 환산 평균(축산물 7개 코드는 단위당 정규화) · 30일 전 대비 변동률 · 조사일 기준이며 출시일이 아님</div></div><span class="card-hint">검색 · 분류 · 정렬</span></div>
        ${kamisCoreHTML({ searchable: true, note: "서울 소매 조사일 시세(kg 환산 평균, 축산물 7개 코드는 단위당 정규화 가격) · 밀가루·설탕은 원천 품목코드에 없어 미제공 · 조사일 기준이며 출시일이 아님" })}
      </article>
      <article class="card" style="margin-top:14px">
        <div class="card-head"><div><div class="card-title">글로벌 교역 흐름</div><div class="card-sub">F&amp;B 8개 품목 수출입 · ${esc(fnb[0] ? fnb[0].months : "")} 누적 · US$</div></div></div>
        ${fnb.length ? `<div class="hbars">${fnb.map((x) => `<div class="hbar" style="grid-template-columns:minmax(110px,190px) minmax(0,1fr) auto" data-tip="${attr(x.label + " · 수입 " + fmtUsd(x.imp_usd) + " / 수출 " + fmtUsd(x.exp_usd) + " · 단가 " + x.avg_usd_kg + "$/kg · 최대 수입국 " + x.top_country + " " + x.top_share + "%")}"><span class="hbar-label">${esc(x.label)}</span><span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="hbar-track" style="height:8px"><span class="hbar-fill" style="display:block;width:${Math.max(3, Math.round((num(x.imp_usd) / maxUsd) * 100))}%"></span></span><span class="hbar-track" style="height:8px"><span class="hbar-fill" style="display:block;width:${Math.max(3, Math.round((num(x.exp_usd) / maxUsd) * 100))}%;background:var(--chart-3)"></span></span></span><span class="hbar-val">${fmtUsd(x.imp_usd)}<small>수입 · 수출 ${fmtUsd(x.exp_usd)}</small></span></div>`).join("")}</div><p class="chart-note">주황 막대 수입 · 회색 막대 수출. 단가는 kg당 평균 US$예요.</p>` : `<p class="small">교역 데이터를 불러오지 못했어요.</p>`}
      </article>
      <div class="two-col" style="margin-top:14px">
        <article class="card"><div class="card-head"><div><div class="card-title">국가별 수출입 요약</div><div class="card-sub">${esc(nation.period || "최근")} · ${fmt(nation.countries)}개국</div></div></div><div class="stat-strip"><div class="stat"><div class="stat-l">수출</div><div class="stat-v">${fmtUsd(nation.exp_usd)}</div></div><div class="stat"><div class="stat-l">수입</div><div class="stat-v">${fmtUsd(nation.imp_usd)}</div></div><div class="stat"><div class="stat-l">무역수지</div><div class="stat-v ${num(nation.bal_usd) >= 0 ? "good" : "bad"}">${fmtUsd(nation.bal_usd)}</div></div></div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">수입 상위 국가</div><div class="card-sub">전체 수입액 대비 비중</div></div></div><div class="hbars">${topImp.map((x, i) => `<div class="hbar" data-tip="${attr(x.name + " · " + fmtUsd(x.usd) + " · " + x.share_pct + "%")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(x.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.min(100, Math.round(num(x.share_pct) * 2.2)))}%"></span></span><span class="hbar-val">${fmt1(x.share_pct)}%</span></div>`).join("") || `<p class="small">집계 없음</p>`}</div></article>
      </div>`;
    bindTagTips($("#panel"));
  }

  /* ---------------- 11. View: PRODUCT DB ---------------- */
  function dbPayload(limit, offset) {
    const d = state.db; const p = { p_sort: d.sort || "recent", p_limit: limit || 50, p_offset: offset || 0 };
    if (d.q.trim()) p.p_q = d.q.trim();
    if (d.brand) p.p_brand = d.brand;
    if (d.cat) p.p_category = d.cat;
    return p;
  }
  /* search_products_v2 응답 행 → mapRow 호환 행 */
  function v2Row(it) {
    return Object.assign({}, it, {
      release_date: it.release_date || it.date || "",
      price_text: it.price_text != null ? it.price_text : (it.price != null ? it.price : ""),
      summary: it.summary != null ? it.summary : (it.desc || ""),
      highlight: it.highlight != null ? it.highlight : "",
    });
  }
  /* v11.2: TEMP_PUBLIC_BETA_OPEN 이면 로그인 없이 search_products_v2(전체 조회 · 50건씩 페이지) 시도,
     서버에서 막히면 세션 1회만 확인 후 미리보기 50건으로 자동 폴백한다. */
  let DB_FULL_MODE = "";
  function dbV2BlockedMemo() { try { return sessionStorage.getItem("tasteon_db_v2_blocked") === "1"; } catch (e) { return false; } }
  function setDbV2BlockedMemo(on) { try { if (on) sessionStorage.setItem("tasteon_db_v2_blocked", "1"); else sessionStorage.removeItem("tasteon_db_v2_blocked"); } catch (e) { /* noop */ } }
  async function dbFetch(more) {
    const d = state.db; const seq = ++d.req;
    if (more) { if (d.loading || d.loadingMore) return; d.loadingMore = true; }
    else { d.loading = true; d.loadingMore = false; }
    if (route.tab === "home" && route.sub === "db" && (route.sub2 || "search") === "search") renderDB();
    const offset = more ? (d.items || []).length : 0;
    let mode = DB_FULL_MODE || (TEMP_PUBLIC_BETA_OPEN ? (dbV2BlockedMemo() ? "preview" : "v2") : "preview");
    let res = null, used = mode;
    if (mode === "v2") {
      res = await sbRpc("search_products_v2", dbPayload(50, offset));
      if (seq !== d.req) return;
      const okV2 = res && res.ok && res.data && Array.isArray(res.data.items);
      if (!okV2) {
        if (more) {
          d.loading = false; d.loadingMore = false; d.hasMore = false;
          d.fallbackNote = "다음 페이지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
          if (route.tab === "home" && route.sub === "db" && (route.sub2 || "search") === "search") renderDB();
          return;
        }
        /* 서버 권한·RLS로 막힘 → 세션 동안 미리보기 50건으로 자동 폴백(같은 세션에서 재시도 안 함) */
        DB_FULL_MODE = "preview"; used = "preview";
        if (TEMP_PUBLIC_BETA_OPEN) setDbV2BlockedMemo(true);
      } else {
        DB_FULL_MODE = "v2";
      }
    }
    if (used === "preview") {
      res = await sbRpc("search_products_preview", dbPayload(50, 0));
      if (seq !== d.req) return;
    }
    d.loading = false; d.loadingMore = false; d.mode = used; d.hasMore = false;
    if (res && res.ok && res.data && Array.isArray(res.data.items)) {
      let items = res.data.items.map((r) => mapRow(used === "v2" ? v2Row(r) : r));
      if ((d.sort || "recent") === "recent" && used !== "v2") items.sort(byRecentDesc);
      if (more) items = (d.items || []).concat(items);
      d.items = items;
      d.total = num(res.data.total != null ? res.data.total : res.data.total_count);
      d.hasMore = used === "v2" ? (res.data.has_more != null ? !!res.data.has_more : d.total > d.items.length) : false;
      d.error = "";
      if (used === "preview" && TEMP_PUBLIC_BETA_OPEN) {
        d.fallbackNote = "지금은 전체 조회가 서버에서 아직 열리지 않아 미리보기 50건까지 보여 드려요. 전체 " + fmt(d.total) + "건은 서버 권한이 열리면 자동으로 표시됩니다.";
      } else if (used === "v2" && TEMP_PUBLIC_BETA_OPEN) {
        d.fallbackNote = "";
      }
    } else {
      if (!more) { d.items = []; d.total = 0; d.hasMore = false; }
      d.error = "제품 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
    }
    if (route.tab === "home" && route.sub === "db" && (route.sub2 || "search") === "search") renderDB();
    if (DB_FOCUS_PENDING) { DB_FOCUS_PENDING = false; focusSoon("#dbQ"); }
  }
  function byRecentDesc(a, b) {
    const da = /^\d{4}-\d{2}-\d{2}$/.test(a.date) ? a.date : (/^\d{4}-\d{2}$/.test(a.date) ? a.date + "-00" : "");
    const dbb = /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : (/^\d{4}-\d{2}$/.test(b.date) ? b.date + "-00" : "");
    if (da && !dbb) return -1; if (!da && dbb) return 1;
    const c = String(dbb).localeCompare(String(da)); if (c) return c;
    return String(b.id).localeCompare(String(a.id));
  }
  function renderDB() {
    const d = state.db; const s = S();
    const brands = brandsByCount(""); const topBrands = brands.slice(0, 10);
    const curQ = $("#dbQ") ? $("#dbQ").value : d.q; // preserve typing
    const rtMode = d.rt || "all";
    const filtered = !!(d.q.trim() || d.brand || d.cat || (d.sort && d.sort !== "recent") || rtMode !== "all");
    const chips = [];
    if (d.q.trim()) chips.push(`<button type="button" class="filter-chip" data-act="dbclearq">검색: ${esc(d.q.trim())} <span class="x">✕</span></button>`);
    if ((d.rt || "all") !== "all") chips.push(`<button type="button" class="filter-chip" data-act="dbrt" data-val="all">유형: ${esc(({ new: "신제품만", event: "행사·프로모션" })[d.rt] || d.rt)} <span class="x">✕</span></button>`);
    if (d.brand) chips.push(`<button type="button" class="filter-chip" data-act="dbclearbrand">기업: ${esc(d.brand)} <span class="x">✕</span></button>`);
    if (d.cat) chips.push(`<button type="button" class="filter-chip" data-act="dbclearcat">카테고리: ${esc(d.cat)} <span class="x">✕</span></button>`);
    const isEvRt = (p) => p.record_type === "할인 행사" || p.record_type === "이벤트" || p.record_type === "프로모션";
    const rtItems = d.items.filter((p) => rtMode === "all" ? true : rtMode === "new" ? p.record_type === "신제품" : rtMode === "event" ? isEvRt(p) : p.record_type === rtMode);
    const moreHTML = (d.mode === "v2" && d.hasMore && !d.loading) ? `<div class="db-more"><button type="button" class="btn primary" data-act="dbmore"${d.loadingMore ? " disabled" : ""}>${d.loadingMore ? "불러오는 중…" : "더 보기 — " + fmt(d.items.length) + " / " + fmt(d.total) + "건"}</button><span class="small">50건씩 이어서 불러와요</span></div>` : (d.loadingMore ? `<div class="loading-row"><span class="spinner"></span>다음 50건을 불러오는 중…</div>` : "");
    const listHTML = d.loading
      ? `<div class="sk-tb"><span class="skel sk-line"></span><span class="skel sk-line"></span><span class="skel sk-line" style="width:80%"></span></div>`.repeat(4)
      : d.error ? `<div class="state-box"><h3>제품 목록을 불러오지 못했어요</h3><p>${esc(d.error)}</p><div class="state-acts"><button type="button" class="btn sm accent" data-act="retry">다시 시도</button></div></div>`
      : d.items.length ? (rtItems.length ? `<div class="pgrid">${rtItems.map(pcardHTML).join("")}</div>` : `<div class="empty"><div class="empty-ico" aria-hidden="true">◌</div><h3>이 유형의 제품이 없어요</h3><p>현재 불러온 ${fmt(d.items.length)}건 기준이에요. 필터를 ‘전체’로 바꿔 보세요.</p><button type="button" class="btn accent" data-act="dbrt" data-val="all">전체 보기</button></div>`) : `<div class="empty"><div class="empty-ico" aria-hidden="true">⌕</div><h3>조건에 맞는 제품이 없어요</h3><p>검색어를 줄이거나 기업·카테고리 필터를 해제해 보세요.</p><button type="button" class="btn accent" data-act="dbclear">필터 전체 해제</button></div>`;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">PRODUCT DB</div><h1 class="h1">제품 DB</h1><p class="lead">${fmt(num(s.total_products))}건의 국내 F&amp;B 신상 — 기업(제조사·브랜드)·카테고리·검색어로 좁혀 보세요. 기본 정렬은 최신 출시순(내림차순)입니다.</p></div>${TEMP_PUBLIC_BETA_OPEN ? `<span class="chip accent">지인 피드백 · 임시 전체 오픈</span>` : ""}</div>
      <article class="card">
        <form class="search-form" id="dbForm" role="search"><input class="input" id="dbQ" type="search" autocomplete="off" value="${attr(curQ)}" placeholder="빠른 검색 — 제품·브랜드·키워드 (예: 두쫀쿠, 딸기, CU)" aria-label="제품 빠른 검색"><button type="submit" class="btn primary">검색</button></form>
        <div class="controls-row" style="margin-top:12px;margin-bottom:8px">
          <label class="field" for="dbBrand">기업 (제조사·브랜드)<select class="select" id="dbBrand"><option value="">전체 기업 (${fmt(brands.length)}곳)</option>${brands.map((b) => `<option value="${attr(b.brand)}"${d.brand === b.brand ? " selected" : ""}>${esc(b.brand)} (${fmt(b.count)}건)</option>`).join("")}</select></label>
          <label class="field" for="dbSort">정렬<select class="select" id="dbSort"><option value="recent"${d.sort === "recent" ? " selected" : ""}>최신순 (내림차순)</option><option value="price_asc"${d.sort === "price_asc" ? " selected" : ""}>가격 낮은순</option><option value="price_desc"${d.sort === "price_desc" ? " selected" : ""}>가격 높은순</option><option value="date_asc"${d.sort === "date_asc" ? " selected" : ""}>오래된순</option><option value="brand"${d.sort === "brand" ? " selected" : ""}>브랜드순</option></select></label>
          <span class="spacer"></span>
          <button type="button" class="btn sm ghost" data-act="sub" data-sub="brands" style="align-self:flex-end">기업 찾기 →</button>
        </div>
        <div class="quick-chips"><span class="qlabel">카테고리</span>${["", ...RAW_CATS].map((c) => `<button type="button" class="qchip" data-act="dbcat" data-val="${attr(c)}" aria-pressed="${d.cat === c}">${c === "" ? "전체" : esc(c)}</button>`).join("")}</div>
        <div class="quick-chips" style="margin-top:7px"><span class="qlabel">레코드 유형</span>${[["all", "전체"], ["new", "신제품만"], ["event", "행사·프로모션"], ["굿즈", "굿즈"], ["리뉴얼", "리뉴얼"], ["출시 예정", "출시 예정"]].map(([v, l]) => `<button type="button" class="qchip" data-act="dbrt" data-val="${v}" aria-pressed="${rtMode === v}">${l}</button>`).join("")}<span class="small">현재 불러온 ${fmt(d.items.length)}건 기준</span></div>
        <div class="quick-chips" style="margin-top:7px"><span class="qlabel">TOP 기업</span>${topBrands.map((b) => `<button type="button" class="qchip" data-act="dbbrand" data-val="${attr(b.brand)}" aria-pressed="${d.brand === b.brand}">${esc(b.brand)} <span class="num">${fmt(b.count)}</span></button>`).join("")}</div>
      </article>
      ${chips.length ? `<div class="active-filters" style="margin-top:12px">${chips.join("")}<button type="button" class="ctl-clear" data-act="dbclear">전체 해제</button></div>` : ""}
      <div class="result-bar"><span>${d.loading ? "불러오는 중…" : `검색 결과 <b>${fmt(d.total)}건</b>${d.total > d.items.length ? ` · ${fmt(d.items.length)}건 표시` : ` · ${fmt(d.items.length)}건 표시`}`}</span><span class="small">${d.sort === "recent" || !d.sort ? "최신 출시일 먼저 · 날짜 미공개는 맨 아래" : "선택한 정렬 기준"}${d.mode === "v2" ? " · 전체 조회 " + fmt(d.items.length) + "/" + fmt(d.total) + "건" : " · 미리보기 최대 50건"}</span></div>
      ${d.fallbackNote && d.mode !== "v2" && !d.loading ? `<div class="notice db-fallback" style="margin-bottom:10px"><span>${esc(d.fallbackNote)}</span>${TEMP_PUBLIC_BETA_OPEN ? `<button type="button" class="link-btn" data-act="dbretryv2">다시 확인</button>` : ""}</div>` : ""}
      <div id="dbList">${listHTML}${d.error ? "" : moreHTML}</div>`;
    bindTagTips($("#panel"));
  }
  function viewDB(sub) {
    if (sub === "brands") return viewDBBrands();
    if (!state.db.loaded && !state.db.loading) dbFetch();
    renderDB();
  }
  function viewDBBrands() {
    const cat = state.dirCat || "전체"; const list = brandsByCount(cat).slice(0, 36); const max = list.length ? num(list[0].count) : 1;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">PRODUCT DB · BRANDS</div><h1 class="h1">기업 찾기</h1><p class="lead">수록 건수가 많은 기업(브랜드)부터 보여 드려요. 기업을 누르면 제품 검색으로 바로 이동합니다.</p></div><button type="button" class="btn sm" data-act="sub" data-sub="search">← 제품 검색으로</button></div>
      <div class="controls-row"><div class="seg" role="group" aria-label="카테고리 선택">${["전체"].concat(RAW_CATS).map((c) => `<button type="button" class="seg-btn" data-act="dircat" data-val="${attr(c)}" aria-pressed="${cat === c}">${esc(c)}</button>`).join("")}</div></div>
      <p class="small" style="margin-bottom:10px">${cat === "전체" ? "전체" : esc(cat)} ${fmt(brandsByCount(cat).length)}곳 중 상위 ${list.length}곳 표시 · 전체 기업은 제품 검색의 기업 필터에서 선택할 수 있어요.</p>
      <div class="region-grid">${list.map((b) => `<button type="button" class="region-card" data-act="dirpick" data-brand="${attr(b.brand)}"><span class="region-name">${esc(b.brand)}</span><span class="region-count">${fmt(b.count)}<small>건</small></span><span class="region-meta">${esc(b.main_cat || "")} · 성과 배지 ${fmt(b.highlight || 0)}건</span><span class="hbar-track" style="height:6px;margin-top:2px"><span class="hbar-fill" style="display:block;width:${Math.max(4, Math.round((num(b.count) / max) * 100))}%"></span></span></button>`).join("")}</div>`;
    bindTagTips($("#panel"));
  }

  /* ---------------- 12. View: GLOBAL ---------------- */
  const REGION_ORDER = ["jp", "tw", "cn", "us", "uk", "sea"];
  const REGION_CC = { jp: ["JP"], tw: ["TW"], cn: ["CN", "HK"], us: ["US"], uk: ["GB", "DE", "FR", "ES", "IT", "BE", "NL", "SE"], sea: ["AU", "SG", "TH", "VN", "ID", "PH", "MY", "SEA"] };
  const CC_LABEL = { JP: "일본", TW: "대만", CN: "중국", HK: "홍콩", US: "미국", GB: "영국", DE: "독일", FR: "프랑스", ES: "스페인", IT: "이탈리아", BE: "벨기에", NL: "네덜란드", SE: "스웨덴", AU: "호주", SG: "싱가포르", TH: "태국", VN: "베트남", ID: "인도네시아", PH: "필리핀", MY: "말레이시아" };
  function allGlobalItems() { return (GLOBAL && Array.isArray(GLOBAL.items) ? GLOBAL.items : []).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))); }
  function regionItems(reg) { return allGlobalItems().filter((x) => x.region === reg || REGION_CC[reg] && REGION_CC[reg].includes(x.cc)); }
  function regionName(reg) { const r = GLOBAL && GLOBAL.regions ? GLOBAL.regions[reg] : null; return r ? r.label : ({ jp: "🇯🇵 일본", tw: "🇹🇼 대만", cn: "🇨🇳 중국·홍콩", us: "🇺🇸 미국", uk: "🇬🇧🇪🇺 영국·유럽", sea: "🌏 동남아·호주" }[reg] || reg); }
  function gItemHTML(x) {
    const url = safeUrl(x.url);
    return `<article class="g-item">
      <div class="g-top"><span class="chip solid">${esc(x.flag || "")} ${esc(x.country || CC_LABEL[x.cc] || x.cc || "")}</span><span class="chip plain">${esc(x.channel || "")}</span>${x.age19 ? '<span class="chip warn">19+</span>' : ""}<span class="chip ${x.kr_status === "한국 미출시" ? "accent" : "plain"}">${esc(x.kr_status || "")}</span><span class="g-date">${esc(dotDate(x.date).slice(2))}</span></div>
      <h3 class="g-name">${esc(x.name_ko || x.name_orig || "")}</h3>
      ${x.name_orig ? `<div class="g-orig">${esc(x.name_orig)}</div>` : ""}
      ${x.price_krw || x.price_local ? `<div class="g-price">${esc(x.price_krw || "")}${x.price_local ? `<small>${esc(x.price_local)}</small>` : ""}</div>` : ""}
      ${(x.keywords || []).length ? `<div class="chips">${x.keywords.slice(0, 5).map((k) => `<span class="chip">${esc(k)}</span>`).join("")}</div>` : ""}
      ${x.note ? `<p class="g-note">${esc(x.note)}</p>` : ""}
      <div class="g-foot"><span class="small">${esc(x.category || "")}</span>${url ? `<a class="g-src" href="${attr(url)}" target="_blank" rel="noopener noreferrer">공식 출처 ↗</a>` : ""}</div>
    </article>`;
  }
  function ofIcon(cat) {
    const c = String(cat || "");
    if (/음료|커피|주스|탄산|차|밀크|음료/.test(c)) return "🥤";
    if (/아이스|빙과|디저트|케이크|구움|베이커리|빵/.test(c)) return "🍰";
    if (/스낵|과자|간식/.test(c)) return "🍿";
    if (/면|라면|간편|식사|HMR/.test(c)) return "🍜";
    if (/소스|조미|오일|기름/.test(c)) return "🫙";
    if (/주류|맥주|와인/.test(c)) return "🍷";
    return "🛒";
  }
  function openFeedHTML(reg) {
    if (!OPENAPI || !Array.isArray(OPENAPI.sections)) return "";
    const blocks = [];
    OPENAPI.sections.forEach((sec) => {
      let items = (sec.items || []).slice();
      if (reg) { const cc = REGION_CC[reg] || [reg]; items = items.filter((it) => cc.includes(String(it.cc || "").toUpperCase()) || it.region === reg); }
      else items = items.filter((it) => ["US", "JP", "TW", "CN", "HK"].includes(String(it.cc || "").toUpperCase()) || it.region);
      if (!items.length) return;
      items.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      const show = items.slice(0, reg ? 6 : 6);
      const hasImg = show.some((it) => it.image);
      blocks.push(`<article class="card open-feed" style="margin-top:10px">
        <div class="card-head"><div><div class="card-title">${esc(sec.label || "글로벌 신상 피드")} <span class="chip line">오픈 DB 샘플</span></div><div class="card-sub">${esc(sec.sub || "")}</div></div><span class="small">${fmt(items.length)}건 중 최신 ${show.length}건</span></div>
        <div class="of-grid${hasImg ? " has-img" : ""}">${show.map((it) => {
          const url = safeUrl(it.url); const img = safeUrl(it.image); const flag = it.flag || "";
          return `<div class="of-item">${img ? `<div class="of-thumb"><img class="open-thumb" src="${attr(img)}" alt="${attr(it.name || "제품 사진")}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="of-fallback" hidden aria-hidden="true">${ofIcon(it.category)}</span></div>` : ""}<div class="of-body"><div class="of-top"><span class="chip line">${esc(flag)} ${esc(CC_LABEL[it.cc] || it.cc || it.country || "")}</span>${it.date ? `<span class="g-date">${esc(dotDate(it.date).slice(2))}</span>` : ""}</div><div class="of-name">${esc(it.name || "")}</div>${it.brand ? `<div class="of-brand">${esc(it.brand)}</div>` : ""}${it.summary ? `<p class="g-note">${esc(it.summary)}</p>` : ""}<div class="of-foot"><span class="small">${esc(it.category || "")}</span>${url ? `<a class="g-src" href="${attr(url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a>` : ""}</div></div></div>`;
        }).join("")}</div>
        <p class="chart-note">${esc(sec.note || "공개 오픈 데이터베이스에서 받은 샘플이라 위 검증된 글로벌 신상 레이더(225건)와 합산하지 않습니다.")}${OPENAPI.updated_at ? " · 수집 " + esc(String(OPENAPI.updated_at).slice(0, 16).replace("T", " ")) : ""}</p>
      </article>`);
    });
    if (!blocks.length) return "";
    return `<section class="sec-block" aria-label="글로벌 오픈 DB 피드"><div class="sec-head"><h2>글로벌 신상 피드</h2><span class="chip line">오픈 DB 샘플 · 검증 레이더와 별도</span></div>${blocks.join("")}</section>`;
  }
  function bindOpenThumbs(root) {
    $$("img.open-thumb", root || document).forEach((img) => {
      if (img.__bound) return; img.__bound = true;
      const fail = () => { img.style.display = "none"; const fb = img.parentNode && img.parentNode.querySelector(".of-fallback"); if (fb) fb.hidden = false; };
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0) fail();
    });
  }
  function countBy(arr, keyFn) { const m = {}; arr.forEach((x) => { const k = keyFn(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map((k) => ({ key: k, name: k, value: m[k] })).sort((a, b) => b.value - a.value); }
  function kwCount(arr, n) {
    const m = {}; arr.forEach((x) => (x.keywords || []).forEach((k) => { m[k] = (m[k] || 0) + 1; }));
    return Object.keys(m).map((k) => ({ key: k, name: k, value: m[k] })).sort((a, b) => b.value - a.value).slice(0, n || 8);
  }
  function viewGlobal(sub) {
    if (!GLOBAL || !Array.isArray(GLOBAL.items)) { $("#panel").innerHTML = `<div class="notice">글로벌 레이더 데이터를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</div>`; return; }
    if (sub === "analysis") return viewGlobalAnalysis();
    if (sub !== "all") return viewGlobalRegion(sub);
    const all = allGlobalItems(); const n = all.length; const unreleased = all.filter((x) => x.kr_status === "한국 미출시").length;
    const regCounts = REGION_ORDER.map((r) => ({ reg: r, items: regionItems(r) }));
    const cats = countBy(all, (x) => x.category).slice(0, 7).map((c, i) => Object.assign(c, { color: CAT_COLORS[i % 4] }));
    const catTotal = cats.reduce((a, b) => a + b.value, 0) || 1;
    const kws = kwCount(all, 8); const kmax = kws.length ? kws[0].value : 1;
    const cc = countBy(all, (x) => x.cc); const topCc = cc.slice(0, 8); const ccMax = topCc.length ? topCc[0].value : 1;
    const latest = all.slice(0, 6);
    const flagOf = (r) => ({ jp: "🇯🇵", tw: "🇹🇼", cn: "🇨🇳", us: "🇺🇸", uk: "🇬🇧", sea: "🌏" }[r] || "");
    const nameOf = (r) => ({ jp: "일본", tw: "대만", cn: "중국·홍콩", us: "미국", uk: "영국·유럽", sea: "동남아·호주" }[r] || r);
    const metaOf = (r) => ({ jp: "세븐일레븐 재팬 · 로손 · 패밀리마트 재팬", tw: "7-ELEVEN 대만 · 패밀리마트 대만", cn: "스타벅스 중국 · 루이싱 · 차지 · 맥도날드 홍콩 · 7-ELEVEN 홍콩", us: "스타벅스 · 던킨 · 타코벨 · 맥도날드 미국", uk: "코스타 · 맥도날드 UK · 테스코 · 알디 UK · 리터 스포츠 외", sea: "맥도날드 · 스타벅스 · KFC 호주 · 카페 아마존 · 조리비" }[r] || "");
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">GLOBAL · 해외 전용</div><h1 class="h1">${cc.length}개국 ${fmt(n)}건, 지금 해외에서 나오는 신상</h1><p class="lead">해외 전용 공간입니다. 브랜드 공식 뉴스룸·보도자료를 자체 정리한 검증 레이더와 오늘 확보한 해외 확장 데이터(일본 공식 보도자료·편의점 5사 공식 신상·해외 오픈 DB·4개국 YouTube)를 함께 보여 드려요. 일본·대만·중국·홍콩을 먼저 봅니다.</p></div></div>
      ${expandedOverviewHTML()}
      <div class="region-grid" style="margin-top:14px">${regCounts.map(({ reg, items }) => { const ur = items.filter((x) => x.kr_status === "한국 미출시").length; return `<button type="button" class="region-card" data-act="region" data-region="${reg}"><span class="region-flag" aria-hidden="true">${flagOf(reg)}</span><span class="region-name">${esc(nameOf(reg))}</span><span class="region-count">${fmt(items.length)}<small>건</small></span><span class="region-meta">${esc(metaOf(reg))}<br>한국 미출시 ${fmt(ur)}건</span></button>`; }).join("")}</div>
      <div class="two-col" style="margin-top:14px">
        <article class="card"><div class="card-head"><div><div class="card-title">카테고리 분포</div><div class="card-sub">상위 7개 카테고리 · ${fmt(catTotal)}건</div></div></div><div class="donut-wrap"><div id="gAllDonut"></div><div class="donut-legend">${cats.map((c) => `<div class="dl-btn" style="cursor:default"><span class="dl-swatch" style="background:${c.color}"></span><span class="dl-name">${esc(c.name)}</span><span class="dl-val">${fmt(c.value)}</span></div>`).join("")}</div></div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">키워드 TOP 8</div><div class="card-sub">제품 키워드 빈도</div></div></div><div class="hbars">${kws.map((k, i) => `<div class="hbar" data-tip="${attr(k.name + " · " + fmt(k.value) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(k.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((k.value / kmax) * 100))}%"></span></span><span class="hbar-val">${fmt(k.value)}<small>건</small></span></div>`).join("")}</div></article>
      </div>
      <article class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">한국 출시 여부</div><div class="card-sub">검증 레이더 ${fmt(n)}건 기준 · 크로스헤드 아님(참고 지표)</div></div></div><div class="stat-strip"><div class="stat"><div class="stat-l">한국 미출시</div><div class="stat-v acc">${fmt(unreleased)}건</div><div class="stat-s">${Math.round((unreleased / n) * 100)}%</div></div><div class="stat"><div class="stat-l">유사 제품 존재</div><div class="stat-v">${fmt(n - unreleased)}건</div><div class="stat-s">${Math.round(((n - unreleased) / n) * 100)}%</div></div><div class="stat"><div class="stat-l">국가 수</div><div class="stat-v">${cc.length}개국</div><div class="stat-s">20개 코드</div></div></div>
        <div class="hbars" style="margin-top:10px">${topCc.map((c, i) => `<div class="hbar" data-tip="${attr(c.name + " · " + fmt(c.value) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(CC_LABEL[c.name] || c.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((c.value / ccMax) * 100))}%"></span></span><span class="hbar-val">${fmt(c.value)}<small>건</small></span></div>`).join("")}</div>
      </article>
      <section class="sec-block"><div class="sec-head"><h2>최신 글로벌 신상</h2><span class="idx">출시일 내림차순 · 검증 레이더</span></div><div class="two-col">${latest.map(gItemHTML).join("")}</div></section>
      ${openFeedHTML("")}`;
    bindTagTips($("#panel")); bindOpenThumbs($("#panel"));
    if (cats.length) TO.donutChart($("#gAllDonut"), { items: cats, size: 150, centerVal: fmt(catTotal), centerLabel: "전체", ariaLabel: "글로벌 카테고리 분포", tip: (i) => `<div class="tip-row"><b>${esc(cats[i].name)}</b></div><div class="tip-row"><span>${fmt(cats[i].value)}건</span><span class="tip-val">${Math.round((cats[i].value / catTotal) * 100)}%</span></div>` });
  }
  function viewGlobalAnalysis() {
    // 해외 전용 분석 — 국내 데이터와 완전 분리
    const all = allGlobalItems(); const n = all.length; const compact = window.innerWidth < 720;
    const cc = countBy(all, (x) => x.cc); const ccMax = cc.length ? cc[0].value : 1;
    const cats = countBy(all, (x) => x.category).slice(0, 7).map((c, i) => Object.assign(c, { color: CAT_COLORS[i % 4] })); const ctot = cats.reduce((a, b) => a + b.value, 0) || 1;
    const kws = kwCount(all, 10); const kmax = kws.length ? kws[0].value : 1;
    const months = {}; all.forEach((x) => { const m = String(x.date || "").slice(0, 7); if (/^\d{4}-\d{2}$/.test(m)) months[m] = (months[m] || 0) + 1; });
    const mkeys = Object.keys(months).sort();
    const secs = (OPENAPI && Array.isArray(OPENAPI.sections)) ? OPENAPI.sections : [];
    const off = secs.find((s) => s.key === "off"), usda = secs.find((s) => s.key === "usda");
    const offItems = off ? off.items || [] : [], usdaItems = usda ? usda.items || [] : [];
    const offImg = offItems.filter((x) => x.image).length;
    const ccList = ["JP", "TW", "CN", "US"];
    const offByCc = ccList.map((c) => ({ cc: c, off: offItems.filter((x) => x.cc === c).length, usda: c === "US" ? usdaItems.length : 0, img: offItems.filter((x) => x.cc === c && x.image).length }));
    const omax = Math.max.apply(null, offByCc.map((x) => Math.max(x.off, x.usda)).concat([1]));
    const flagOfCc = { JP: "🇯🇵", TW: "🇹🇼", CN: "🇨🇳", US: "🇺🇸" };
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">GLOBAL · OVERSEAS ANALYSIS</div><h1 class="h1">해외 분석</h1><p class="lead">해외 전용 분석이에요. 국내 데이터와 섞지 않고, 검증된 글로벌 레이더 225건과 해외 오픈 DB 샘플을 따로 집계합니다.</p></div></div>
      <div class="kpi-grid" style="margin-bottom:14px">
        <div class="kpi"><div class="kpi-label"><span>검증 글로벌 신상</span></div><div class="kpi-val"><span class="num">${fmt(n)}</span><small>건</small></div><div class="kpi-foot"><span>${cc.length}개국 · 2026 하반기~2027.01</span></div></div>
        <div class="kpi"><div class="kpi-label"><span>한국 미출시</span></div><div class="kpi-val"><span class="num">${fmt(all.filter((x) => x.kr_status === "한국 미출시").length)}</span><small>건</small></div><div class="kpi-foot"><span>유사 제품 존재 ${fmt(all.filter((x) => x.kr_status !== "한국 미출시").length)}건</span></div></div>
        <div class="kpi"><div class="kpi-label"><span>오픈 DB 샘플</span></div><div class="kpi-val"><span class="num">${fmt(offItems.length + usdaItems.length)}</span><small>건</small></div><div class="kpi-foot"><span>글로벌 신상 피드 ${fmt(offItems.length)} · 북미 DB ${fmt(usdaItems.length)}</span></div></div>
        <div class="kpi"><div class="kpi-label"><span>오픈 DB 사진</span></div><div class="kpi-val"><span class="num">${fmt(offImg)}</span><small>장</small></div><div class="kpi-foot"><span>글로벌 신상 피드 ${fmt(offItems.length)}건 중</span></div></div>
      </div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">국가별 신상 수</div><div class="card-sub">검증 레이더 ${fmt(n)}건 · 막대를 누르면 그 지역으로 이동</div></div></div><div class="hbars">${cc.map((c, i) => { const reg = ({ JP: "jp", TW: "tw", CN: "cn", HK: "cn", US: "us", GB: "uk", DE: "uk", FR: "uk", ES: "uk", IT: "uk", BE: "uk", NL: "uk", SE: "uk", AU: "sea", SG: "sea", TH: "sea", VN: "sea", ID: "sea", PH: "sea", MY: "sea" })[c.name] || "sea"; return `<button type="button" class="hbar" data-act="region" data-region="${reg}" data-tip="${attr((CC_LABEL[c.name] || c.name) + " · " + fmt(c.value) + "건 · 클릭하면 " + regionName(reg) + "으로 이동")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(CC_LABEL[c.name] || c.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((c.value / ccMax) * 100))}%"></span></span><span class="hbar-val">${fmt(c.value)}<small>건</small></span></button>`; }).join("")}</div></article>
        <div style="display:flex;flex-direction:column;gap:14px">
          <article class="card"><div class="card-head"><div><div class="card-title">월별 글로벌 신상 추이</div><div class="card-sub">검증 레이더 225건 · 출시일 기준 월별</div></div></div><div id="gAnMonthly"></div></article>
          <article class="card"><div class="card-head"><div><div class="card-title">해외 카테고리 분포</div><div class="card-sub">상위 7개 카테고리 · ${fmt(ctot)}건</div></div></div><div class="donut-wrap"><div id="gAnDonut"></div><div class="donut-legend">${cats.map((c) => `<div class="dl-btn" style="cursor:default"><span class="dl-swatch" style="background:${c.color}"></span><span class="dl-name">${esc(c.name)}</span><span class="dl-val">${fmt(c.value)}</span></div>`).join("")}</div></div></article>
        </div>
      </div>
      <article class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">해외 키워드 TOP 10</div><div class="card-sub">검증 레이더 제품 키워드 빈도</div></div></div><div class="hbars">${kws.map((k, i) => `<div class="hbar" data-tip="${attr(k.name + " · " + fmt(k.value) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(k.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((k.value / kmax) * 100))}%"></span></span><span class="hbar-val">${fmt(k.value)}<small>건</small></span></div>`).join("")}</div></article>
      <article class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">오픈 DB 국가별 커버리지 <span class="chip line">오픈 DB 샘플 · 별도 출처</span></div><div class="card-sub">글로벌 신상 피드 · 북미 영양·브랜드 DB</div></div></div><div class="hbars">${offByCc.map((x) => `<div class="hbar" data-tip="${attr((CC_LABEL[x.cc] || x.cc) + " · 글로벌 신상 피드 " + x.off + "건(사진 " + x.img + ") · 북미 DB " + x.usda + "건")}"><span class="hbar-label">${flagOfCc[x.cc]} ${esc(CC_LABEL[x.cc] || x.cc)}</span><span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="hbar-track" style="height:8px"><span class="hbar-fill" style="width:${Math.max(3, Math.round((x.off / omax) * 100))}%"></span></span><span class="hbar-track" style="height:8px"><span class="hbar-fill" style="width:${Math.max(3, Math.round((x.usda / omax) * 100))}%;background:var(--chart-3)"></span></span></span><span class="hbar-val">${x.off}<small>건 · 사진 ${x.img}${x.usda ? " · 미국 DB " + x.usda : ""}</small></span></div>`).join("")}</div><p class="chart-note">주황 막대 글로벌 신상 피드 · 회색 막대 북미 영양·브랜드 DB. 오픈 DB 샘플은 검증 레이더와 합산하지 않아요.</p></article>
      ${globalYtSection()}
      ${openSummarySection()}
      <div style="margin-top:14px">${openFeedHTML("")}</div>`;
    bindTagTips($("#panel")); bindOpenThumbs($("#panel"));
    const compact2 = ($("#gAnMonthly").clientWidth || window.innerWidth) < 560;
    TO.lineChart($("#gAnMonthly"), {
      labels: mkeys.map((m) => m.slice(2).replace("-", ".")), series: [{ key: "g", name: "글로벌 신상", values: mkeys.map((m) => months[m]), color: "var(--chart-1)", area: true }],
      height: compact2 ? 200 : 220, compact: compact2, ariaLabel: "글로벌 신상 월별 추이", yFmt: (v) => String(Math.round(v)),
      tip: (i) => `<div class="tip-row"><b>${esc(mkeys[i].slice(0, 4) + "년 " + (+mkeys[i].slice(5)) + "월")}</b></div><div class="tip-row"><span><i class="tip-dot" style="background:var(--chart-1)"></i>글로벌 신상</span><span class="tip-val">${fmt(months[mkeys[i]])}건</span></div>`,
    });
    if (cats.length) TO.donutChart($("#gAnDonut"), { items: cats, size: 150, centerVal: fmt(ctot), centerLabel: "해외 신상", ariaLabel: "해외 카테고리 분포", tip: (i) => `<div class="tip-row"><b>${esc(cats[i].name)}</b></div><div class="tip-row"><span>${fmt(cats[i].value)}건</span><span class="tip-val">${Math.round((cats[i].value / ctot) * 100)}%</span></div>` });
  }
  function viewGlobalRegion(reg) {
    const all = regionItems(reg); const gf = state.gf;
    const catsAvail = countBy(all, (x) => x.category).map((c) => c.key);
    let items = all.filter((x) => {
      if (gf.cat && x.category !== gf.cat) return false;
      if (gf.only && x.kr_status !== "한국 미출시") return false;
      if (gf.q) { const q = gf.q.toLowerCase(); const hay = [x.name_ko, x.name_orig, x.brand, x.channel, x.category, x.country, (x.keywords || []).join(" ")].join(" ").toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    });
    items.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const cats = countBy(all, (x) => x.category).slice(0, 6).map((c, i) => Object.assign(c, { color: CAT_COLORS[i % 4] })); const catTotal = all.length || 1;
    const ch = countBy(all, (x) => x.channel).slice(0, 6); const chMax = ch.length ? ch[0].value : 1;
    const flag = all[0] ? all[0].flag : "";
    const ccList = Array.from(new Set(all.map((x) => x.cc))).map((c) => CC_LABEL[c] || c).join(" · ");
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">GLOBAL RADAR · ${esc(reg.toUpperCase())}</div><h1 class="h1">${esc(regionName(reg))} <span class="num" style="color:var(--muted);font-weight:700;font-size:.55em">${fmt(all.length)}건</span></h1><p class="lead">${esc(ccList)} · 출시일 내림차순. 최신 글로벌 신상을 먼저 봅니다.</p></div><button type="button" class="btn sm" data-act="sub" data-sub="all">← 해외 요약</button></div>
      <article class="card">
        <form class="controls-row" id="gForm" role="search" style="margin-bottom:8px"><input class="input" id="gQ" type="search" autocomplete="off" value="${attr(gf.q)}" placeholder="${esc(regionName(reg).replace(/^\S+\s/, ""))} 신상·브랜드·키워드 검색" aria-label="글로벌 신상 검색" style="flex:1 1 200px"><button type="submit" class="btn primary sm">검색</button></form>
        <div class="controls-row" style="margin-bottom:0">
          <label class="field" for="gCat">카테고리<select class="select" id="gCat"><option value="">전체 카테고리</option>${catsAvail.map((c) => `<option value="${attr(c)}"${gf.cat === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
          <button type="button" class="qchip" data-act="gOnly" aria-pressed="${gf.only}" style="align-self:flex-end">한국 미출시만</button>
          ${gf.q || gf.cat || gf.only ? `<button type="button" class="ctl-clear" data-act="gclear" style="align-self:flex-end">필터 해제</button>` : ""}
          <span class="spacer"></span><span class="small" style="align-self:flex-end">${fmt(items.length)} / ${fmt(all.length)}건</span>
        </div>
      </article>
      <div class="two-col" style="margin-top:14px">
        <article class="card"><div class="card-head"><div><div class="card-title">카테고리 분포</div><div class="card-sub">${esc(regionName(reg))} ${fmt(all.length)}건</div></div></div><div class="donut-wrap"><div id="gRegDonut"></div><div class="donut-legend">${cats.map((c) => `<div class="dl-btn" style="cursor:default"><span class="dl-swatch" style="background:${c.color}"></span><span class="dl-name">${esc(c.name)}</span><span class="dl-val">${fmt(c.value)}</span></div>`).join("")}</div></div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">주요 채널</div><div class="card-sub">브랜드·유통 채널별 신상 수</div></div></div><div class="hbars">${ch.map((c, i) => `<div class="hbar" data-tip="${attr(c.name + " · " + c.value + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(c.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((c.value / chMax) * 100))}%"></span></span><span class="hbar-val">${c.value}<small>건</small></span></div>`).join("") || `<p class="small">집계 없음</p>`}</div></article>
      </div>
      ${extraRegionHTML(reg)}
      <section class="sec-block"><div class="sec-head"><h2>${esc(flag)} ${esc(regionName(reg))} 검증 레이더 ${fmt(items.length)}건</h2><span class="idx">브랜드 공식 뉴스룸·보도자료 자체 정리 · 출시일 내림차순${items.length > 40 ? " · 상위 40건 표시" : ""}</span></div><div class="g-list">${items.slice(0, 40).map(gItemHTML).join("") || `<div class="empty"><div class="empty-ico">🌐</div><h3>조건에 맞는 신상이 없어요</h3><p>검색어나 필터를 바꿔 보세요.</p><button type="button" class="btn accent" data-act="gclear">필터 해제</button></div>`}</div>${items.length > 40 ? `<p class="chart-note">전체 ${fmt(items.length)}건 중 최신 40건을 표시했어요. 검색·카테고리 필터로 좁혀 보세요.</p>` : ""}</section>
      ${openFeedHTML(reg)}`;
    bindTagTips($("#panel")); bindOpenThumbs($("#panel"));
    if (cats.length) TO.donutChart($("#gRegDonut"), { items: cats, size: 150, centerVal: fmt(all.length), centerLabel: "신상", ariaLabel: "지역 카테고리 분포", tip: (i) => `<div class="tip-row"><b>${esc(cats[i].name)}</b></div><div class="tip-row"><span>${fmt(cats[i].value)}건</span><span class="tip-val">${Math.round((cats[i].value / catTotal) * 100)}%</span></div>` });
  }

  /* ---------------- 12-B. v10.3 확장 데이터 컴포넌트 (해외 전용 · 국내와 합산 안 함) ---------------- */
  function fmtKrwShort(v) {
    const x = num(v); if (x >= 10000) return (x / 10000).toFixed(1).replace(/\.0$/, "") + "만원";
    return fmt(x) + "원";
  }
  function prTimesHTML(country, limit) {
    if (!PRTIMES || !Array.isArray(PRTIMES.items)) return "";
    const qcat = state.gf.prCat || "";
    const cats = Object.keys(PRTIMES.cat_counts || {}).map((ja) => ({ ja, ko: (PRTIMES.cat_ko || {})[ja] || ja, n: num(PRTIMES.cat_counts[ja]) })).sort((a, b) => b.n - a.n);
    const list = PRTIMES.items.filter((x) => (!qcat || x.cat_ja === qcat));
    const lim = limit || 30; const show = list.slice(0, lim);
    const rows = show.map((x) => {
      const url = safeUrl(x.url);
      return `<div class="pr-row"><span class="pr-date">${esc(String(x.date || x.pub || "").replace(/-/g, ".").slice(2))}</span><div><div class="pr-title">${url ? `<a href="${attr(url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a>` : esc(x.title)}</div><div class="pr-meta"><span class="chip line">${esc(x.cat || "")}</span><span>${esc(x.brand || "")}</span>${url ? `<a class="g-src" href="${attr(url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a>` : ""}</div>${x.sum ? `<p class="pr-sum">${esc(x.sum)}</p>` : ""}</div></div>`;
    }).join("");
    return `<article class="card" style="margin-top:14px" aria-label="일본 공식 신상 보도자료">
      <div class="card-head"><div><div class="card-title">🇯🇵 일본 공식 신상 보도자료 <span class="chip line">발표일 최신순</span></div><div class="card-sub">일본 공개 보도자료 중 F&amp;B 신상 관련 ${fmt(PRTIMES.count)}건 · ${esc(PRTIMES.date_min || "")}~${esc(PRTIMES.date_max || "")} · 원문 일본어</div></div><span class="card-hint">카테고리로 좁히기</span></div>
      <div class="quick-chips" style="margin-bottom:8px"><button type="button" class="qchip" data-act="prcat" data-val="" aria-pressed="${!qcat}">전체 <span class="num">${fmt(PRTIMES.count)}</span></button>${cats.map((c) => `<button type="button" class="qchip" data-act="prcat" data-val="${attr(c.ja)}" aria-pressed="${qcat === c.ja}">${esc(c.ko)} <span class="num">${fmt(c.n)}</span></button>`).join("")}</div>
      <div class="pr-list">${rows || `<p class="small">이 카테고리의 보도자료가 없어요.</p>`}</div>
      <p class="chart-note">${list.length > lim ? `최신 ${lim}건 표시 · 현재 조건 ${fmt(list.length)}건 중` : `현재 조건 ${fmt(list.length)}건 전체 표시`} · 일본어 원문 제목을 그대로 보여 드려요.</p>
    </article>`;
  }
  function cvsHTML(cc, limit) {
    if (!CVS || !Array.isArray(CVS.items)) return "";
    const site = state.gf.cvsSite || "";
    const sites = Object.keys(CVS.sites || {}).filter((k) => (CVS.items.find((x) => x.site === k) || {}).cc === cc);
    const list = CVS.items.filter((x) => (!cc || x.cc === cc) && (!site || x.site === site));
    const lim = limit || 18; const show = list.slice(0, lim);
    const cards = show.map((x) => {
      const img = safeUrl(x.img); const url = safeUrl(x.url);
      return `<article class="cvs-card">
        <div class="cvs-thumb">${img ? `<img class="open-thumb" src="${attr(img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}<span class="of-fallback" ${img ? "hidden" : ""} aria-hidden="true">🛒</span></div>
        <div class="cvs-name">${url ? `<a href="${attr(url)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none">${esc(x.name)}</a>` : esc(x.name)}</div>
        <div class="cvs-foot"><span class="cvs-price">${esc(x.price_text || (x.price != null ? fmt(x.price) + " " + (x.cur || "") : "가격 미표기"))}</span></div>
        <div class="cvs-foot"><span class="chip line">${esc(x.site_ko || "")}</span><span class="rt-badge goods">${esc(x.status || "국내 출시 미확인")}</span><span class="g-date" style="margin-left:auto">${esc(String(x.date || "").replace(/-/g, ".").slice(2) || "일정 미표기")}</span></div>
      </article>`;
    }).join("");
    const cnts = (CVS.counts || {}).by_country || {};
    return `<article class="card" style="margin-top:14px" aria-label="일본·대만 편의점 공식 신상">
      <div class="card-head"><div><div class="card-title">편의점 공식 신상 <span class="chip line">${cc === "JP" ? "일본 3사" : cc === "TW" ? "대만 2사" : "일본·대만 5사"}</span></div><div class="card-sub">공식 공개 신상 페이지 수집 ${fmt(list.length)}건 · 최신 출시일순 · 전 항목 ‘국내 출시 미확인’(한국 출시 여부 근거 없음)</div></div><span class="card-hint">점포별 보기</span></div>
      <div class="quick-chips" style="margin-bottom:8px"><button type="button" class="qchip" data-act="cvssite" data-val="" aria-pressed="${!site}">전체</button>${sites.map((k) => `<button type="button" class="qchip" data-act="cvssite" data-val="${attr(k)}" aria-pressed="${site === k}">${esc(CVS.sites[k])}</button>`).join("")}</div>
      <div class="cvs-grid">${cards || `<p class="small">조건에 맞는 공식 신상이 없어요.</p>`}</div>
      <p class="chart-note">${list.length > lim ? `최신 ${lim}건 표시 · 현재 조건 ${fmt(list.length)}건 중` : `현재 조건 ${fmt(list.length)}건 전체 표시`} · 가격은 각 편의점 공식 표기(세금 포함/별도 여부는 사이트 기준)예요.</p>
    </article>`;
  }
  function foodnewsHTML(cc, limit) {
    if (!FOODNEWS || !FOODNEWS[cc.toLowerCase()]) return "";
    const d = FOODNEWS[cc.toLowerCase()]; const lim = limit || 20; const show = (d.items || []).slice(0, lim);
    const label = cc === "US" ? "🇺🇸 미국 푸드뉴스·프레스릴리스" : "🇹🇼 대만 푸드뉴스";
    const rows = show.map((x) => {
      const url = safeUrl(x.url);
      return `<div class="pr-row"><span class="pr-date">${esc(String(x.date || "").replace(/-/g, ".").slice(2))}</span><div><div class="pr-title">${url ? `<a href="${attr(url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a>` : esc(x.title)}</div><div class="pr-meta"><span class="chip line">${esc(x.src || "")}</span>${url ? `<a class="g-src" href="${attr(url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a>` : ""}</div>${x.sum ? `<p class="pr-sum">${esc(x.sum)}</p>` : ""}</div></div>`;
    }).join("");
    const srcs = Object.keys(d.by_source || {}).map((k) => `${k} ${fmt(num(d.by_source[k]))}`).join(" · ");
    return `<article class="card" style="margin-top:14px" aria-label="${attr(label)}">
      <div class="card-head"><div><div class="card-title">${label} <span class="chip line">공개 RSS</span></div><div class="card-sub">${fmt(d.count)}건 · ${esc(d.date_min || "")}~${esc(d.date_max || "")} · ${esc(srcs)}</div></div></div>
      <div class="pr-list">${rows || `<p class="small">기사를 불러오지 못했어요.</p>`}</div>
      <p class="chart-note">${d.count > lim ? `최신 ${lim}건 표시 · 전체 ${fmt(d.count)}건` : `전체 ${fmt(d.count)}건 표시`} · 원문 언어 그대로 · 해외 전용(국내 수치와 무관)</p>
    </article>`;
  }
  function sentBarHTML(sen) {
    if (!sen) return "";
    const p = num(sen.positive_pct), n = num(sen.negative_pct), u = num(sen.neutral_pct);
    return `<div class="sent-bar" role="img" aria-label="긍정 ${fmt1(p)}%, 부정 ${fmt1(n)}%, 중립 ${fmt1(u)}%"><span class="sent-pos" style="width:${p}%"></span><span class="sent-neu" style="width:${u}%"></span><span class="sent-neg" style="width:${n}%"></span></div>` +
      `<div class="sent-leg"><span><i class="sent-dot sent-pos"></i>긍정 <b>${fmt1(p)}%</b></span><span><i class="sent-dot sent-neu"></i>중립 <b>${fmt1(u)}%</b></span><span><i class="sent-dot sent-neg"></i>부정 <b>${fmt1(n)}%</b></span></div>`;
  }
  const GYT_CC = { KR: "🇰🇷 한국", JP: "🇯🇵 일본", TW: "🇹🇼 대만", US: "🇺🇸 미국" };
  function gytSignalsHTML(sig) {
    const lab = (GYT && GYT.signal_labels) || {};
    return Object.keys(sig || {}).sort((a, b) => num(sig[b]) - num(sig[a])).map((k) => `<span class="chip">${esc(lab[k] || k)} <b class="num">${fmt(sig[k])}</b></span>`).join("");
  }
  function gytVideosHTML(cc, n) {
    const c = GYT && GYT.by_country ? GYT.by_country[cc] : null; if (!c) return "";
    const show = (c.top_videos || []).slice(0, n || 5);
    return `<div class="gyt-grid">${show.map((v) => {
      const url = safeUrl(v.url); const th = safeUrl(v.thumb);
      return `<article class="gyt-card"><a class="gyt-thumb" href="${attr(url || "#")}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">${th ? `<img class="open-thumb" src="${attr(th)}" alt="" loading="lazy" decoding="async">` : ""}<span class="gyt-rank">${pad2(v.rank || 0)}</span></a><div><div class="gyt-title"><a href="${attr(url || "#")}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none">${esc(v.title || "")}</a></div><div class="gyt-meta">${esc(v.ch || "")} · 조회 ${fmtViews(v.views)}${v.pub ? " · " + esc(String(v.pub).replace(/-/g, ".").slice(2)) : ""}</div></div></article>`;
    }).join("")}</div>`;
  }
  function gytCountryPanelHTML(cc, nVideos) {
    const c = GYT && GYT.by_country ? GYT.by_country[cc] : null; if (!c) return "";
    const kws = (c.top_keywords || []).slice(0, 8);
    return `<article class="card" aria-label="${attr(GYT_CC[cc] || cc)} YouTube 댓글 감성">
      <div class="card-head"><div><div class="card-title">${esc(GYT_CC[cc] || cc)} YouTube <span class="chip line">영상 ${fmt(c.videos_total)} · 댓글 ${fmt(c.comment_analyzed)}건 분석</span></div><div class="card-sub">익명 댓글 감성 비율 · 키워드 · 시그널 횟수(개별 댓글·닉네임 없음)</div></div></div>
      ${sentBarHTML(c.sentiment)}
      <div class="chips" style="margin-top:10px">${gytSignalsHTML(c.signals)}</div>
      <div class="chips" style="margin-top:8px">${kws.map((k) => `<span class="chip accent">${esc(k.keyword)} <b class="num">${fmt(k.count)}</b></span>`).join("")}</div>
      <div class="sec-head" style="margin-top:14px"><h2 style="font-size:14px">영상 TOP ${nVideos || 5}</h2><span class="idx">조회수 기준</span></div>
      ${gytVideosHTML(cc, nVideos || 5)}
    </article>`;
  }
  function globalYtSection() {
    if (!GYT || !GYT.by_country) return "";
    return `<section class="sec-block" aria-labelledby="g-yt"><div class="sec-head"><h2 id="g-yt">4개국 YouTube 댓글 감성 비교 <span class="chip line">해외 전용</span></h2><span class="idx">🇯🇵 일본 · 🇹🇼 대만 · 🇺🇸 미국 (한국은 분석 딥다이브에서)</span></div>
      ${["JP", "TW", "US"].map((cc) => gytCountryPanelHTML(cc, 5)).join("")}
      <p class="chart-note">조회수 상위 영상의 공개 댓글을 익명으로 집계했어요 — 긍정/부정/중립 비율은 자체 규칙 기반 분류이고, 키워드·시그널은 댓글에서 감지된 횟수예요. 국가별 언어가 달라 키워드는 해당 언어로 표시됩니다.</p></section>`;
  }
  function openSummarySection() {
    if (!OPENSUM) return "";
    const oc = OPENSUM.by_country || {};
    const brands = (OPENSUM.overall && OPENSUM.overall.brands_top) || [];
    const cats = (OPENSUM.overall && OPENSUM.overall.categories_top) || [];
    const bmax = brands.length ? num(brands[0].count) : 1; const cmax = cats.length ? num(cats[0].count) : 1;
    const order = ["en:japan", "en:taiwan", "en:china", "en:united-states"];
    return `<section class="sec-block" aria-labelledby="g-off"><div class="sec-head"><h2 id="g-off">해외 오픈 식품 DB ${fmt(OPENSUM.totals.total)}건 요약 <span class="chip line">오픈 DB · 검증 레이더와 별도</span></h2><span class="idx">오픈 식품 DB ${fmt(OPENSUM.totals.open_food_facts)} · 북미 영양·브랜드 DB ${fmt(OPENSUM.totals.usda_fooddata_central)} · 이미지 CC BY-SA 4.0</span></div>
      <div class="kstat-grid" style="margin-bottom:10px">${order.map((k) => { const v = oc[k] || {}; return `<div class="kstat"><div class="kstat-l">${esc(v.name_ko || k)}</div><div class="kstat-v">${fmt(num(v.collected))}건</div><div class="kstat-s">수집 가능 ${fmt(num(v.count_available))}건 중 · 사진 ${fmt(num(v.with_image_any))} · 영양 ${fmt(num(v.with_nutrients))}</div></div>`; }).join("")}</div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">브랜드 TOP 30</div><div class="card-sub">해외 오픈 DB 수집분 브랜드 빈도</div></div></div><div class="hbars">${brands.slice(0, 30).map((b, i) => `<div class="hbar" data-tip="${attr(b.name + " · " + fmt(b.count) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(b.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(b.count) / bmax) * 100))}%"></span></span><span class="hbar-val">${fmt(b.count)}<small>건</small></span></div>`).join("")}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">카테고리 TOP 30</div><div class="card-sub">해외 오픈 DB 수집분 카테고리 빈도</div></div></div><div class="hbars">${cats.slice(0, 30).map((b, i) => `<div class="hbar" data-tip="${attr(b.name + " · " + fmt(b.count) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(b.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(b.count) / cmax) * 100))}%"></span></span><span class="hbar-val">${fmt(b.count)}<small>건</small></span></div>`).join("")}</div></article>
      </div></section>`;
  }
  function expandedOverviewHTML() {
    if (!CVS || !PRTIMES) return "";
    let gytV = 0, gytC = 0; if (GYT && GYT.by_country) Object.keys(GYT.by_country).forEach((k) => { gytV += num(GYT.by_country[k].videos_total); gytC += num(GYT.by_country[k].comment_analyzed); });
    const offTotal = OPENSUM ? num(OPENSUM.totals.total) : 0;
    return `<section class="sec-block first" aria-label="해외 확장 데이터"><div class="sec-head"><h2>오늘 확보한 해외 데이터</h2><span class="idx">모두 해외 전용 · 국내 수치와 합산하지 않음</span></div>
      <div class="kstat-grid">
        <div class="kstat"><div class="kstat-l">🇯🇵 일본 공식 보도자료</div><div class="kstat-v">${fmt(PRTIMES.count)}건</div><div class="kstat-s">${esc(PRTIMES.date_min || "")}~${esc(PRTIMES.date_max || "")}</div></div>
        <div class="kstat"><div class="kstat-l">편의점 5사 공식 신상</div><div class="kstat-v">${fmt(CVS.count)}건</div><div class="kstat-s">일본 3사 ${fmt(num((CVS.counts || {}).by_country ? CVS.counts.by_country.JP : 0))} · 대만 2사 ${fmt(num((CVS.counts || {}).by_country ? CVS.counts.by_country.TW : 0))}</div></div>
        <div class="kstat"><div class="kstat-l">해외 오픈 DB</div><div class="kstat-v">${fmt(offTotal)}건</div><div class="kstat-s">일본·대만·중국·미국 · 사진 ${fmt(num(OPENSUM ? OPENSUM.totals.off_with_image_any : 0))}</div></div>
        <div class="kstat"><div class="kstat-l">YouTube 4개국</div><div class="kstat-v">${fmt(gytV)}영상</div><div class="kstat-s">익명 댓글 ${fmt(gytC)}건 감성 분석</div></div>
      </div>
      <p class="chart-note">각 카드의 지역 탭에서 <b>🇯🇵 일본 공식 보도자료</b>, <b>편의점 5사 공식 신상</b>(이미지·가격·국내 출시 미확인), <b>미국·대만 푸드뉴스</b>를 최신순으로 볼 수 있어요. <button type="button" class="link-btn" data-act="sub" data-sub="jp">🇯🇵 일본부터 보기 →</button></p>
    </section>`;
  }
  function extraRegionHTML(reg) {
    if (reg === "jp") return prTimesHTML("JP", 20) + cvsHTML("JP", 12);
    if (reg === "tw") return cvsHTML("TW", 12) + foodnewsHTML("TW", 13);
    if (reg === "us") return foodnewsHTML("US", 20);
    return "";
  }

  /* ---------------- 12-C. v10.3 KAMIS 핵심 원재료 (128품목 · 최신 109 · 90일) ---------------- */
  function kamisFiltered() {
    if (!KAMIS || !Array.isArray(KAMIS.items)) return [];
    const k = state.kamis || { q: "", cat: "", sort: "chg" };
    const q = String(k.q || "").trim().toLowerCase();
    let list = KAMIS.items.filter((x) => {
      if (k.cat && x.cat !== k.cat) return false;
      if (q) { const hay = (String(x.name || "") + " " + String(x.core || "") + " " + String(x.cat || "")).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    });
    if (k.sort === "price") list = list.slice().sort((a, b) => num(b.price) - num(a.price));
    else if (k.sort === "name") list = list.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "ko"));
    else list = list.slice().sort((a, b) => Math.abs(num(b.ch30)) - Math.abs(num(a.ch30)));
    return list;
  }
  function kamisRowsHTML(list, lim) {
    const show = list.slice(0, lim);
    if (!show.length) return `<p class="small">조건에 맞는 원재료가 없어요. 검색어를 줄이거나 분류를 ‘전체’로 바꿔 보세요.</p>`;
    const head = `<div class="kt-row head"><span class="kt-cd">코드</span><span>품목</span><span class="kt-cat">분류</span><span class="kt-price">최신 시세</span><span class="kt-chg">30일</span><span class="kt-spark">90일</span></div>`;
    return `<div class="ktable">${head}${show.map((x) => {
      const ch = x.ch30; const cls = ch == null ? "flat" : ch > 0.05 ? "up" : ch < -0.05 ? "down" : "flat";
      const chTxt = ch == null ? "–" : (ch > 0 ? "▲ " : ch < 0 ? "▼ " : "– ") + fmt1(Math.abs(ch)) + "%";
      const tip = `${x.name}${x.core ? " (" + x.core + ")" : ""} · ${x.cat || ""} · ${x.price != null ? fmt(x.price) + " " + (x.unit || "") : "시세 없음"} · 30일 ${x.ch30 != null ? x.ch30 + "%" : "–"}${x.ch90 != null ? " · 90일 " + x.ch90 + "%" : ""} · 조사 ${String(x.survey || "").replace(/(\d{4})(\d{2})(\d{2})/, "$1.$2.$3")} · ${x.region || ""}`;
      return `<div class="kt-row" data-tip="${attr(tip)}"><span class="kt-cd">${esc(x.cd || "")}</span><span class="kt-name">${esc(x.name || "")}<small>${esc(x.core || x.region || "")}</small></span><span class="kt-cat">${esc(x.cat || "")}</span><span class="kt-price">${x.price != null ? fmt(x.price) + "<small>" + esc(x.unit || "") + "</small>" : "<small>시세 없음</small>"}</span><span class="kt-chg ${cls}">${esc(chTxt)}</span><span class="kt-spark" aria-hidden="true">${x.spark && x.spark.length > 2 ? sparkSVG(x.spark, "var(--chart-3)", 78, 24) : ""}</span></div>`;
    }).join("")}</div>`;
  }
  function kamisCoreHTML(o) {
    o = o || {};
    if (!KAMIS || !Array.isArray(KAMIS.items)) return `<div class="state-box"><h3>원재료 시세를 불러오지 못했어요</h3><p>잠시 후 다시 시도해 주세요.</p><div class="state-acts"><button type="button" class="btn sm accent" data-act="retry">다시 시도</button></div></div>`;
    const k = state.kamis || { q: "", cat: "", sort: "chg" };
    const cats = Array.from(new Set(KAMIS.items.map((x) => x.cat).filter(Boolean)));
    const list = kamisFiltered();
    const lim = o.limit || list.length;
    const cnt = KAMIS.counts || {};
    const chips = `<div class="quick-chips" style="margin-bottom:8px"><span class="qlabel">분류</span><button type="button" class="qchip" data-act="kcat" data-val="" aria-pressed="${!k.cat}">전체 <span class="num">${fmt(cnt.items_total || KAMIS.items.length)}</span></button>${cats.map((c) => `<button type="button" class="qchip" data-act="kcat" data-val="${attr(c)}" aria-pressed="${k.cat === c}">${esc(c)}</button>`).join("")}</div>`;
    const sorts = `<div class="quick-chips" style="margin-bottom:10px"><span class="qlabel">정렬</span><button type="button" class="qchip" data-act="ksort" data-val="chg" aria-pressed="${k.sort === "chg"}">변동률순</button><button type="button" class="qchip" data-act="ksort" data-val="price" aria-pressed="${k.sort === "price"}">가격 높은순</button><button type="button" class="qchip" data-act="ksort" data-val="name" aria-pressed="${k.sort === "name"}">이름순</button></div>`;
    const form = o.searchable ? `<form class="controls-row" id="kamisForm" role="search" style="margin-bottom:8px"><input class="input" id="kamisQ" type="search" autocomplete="off" value="${attr(k.q || "")}" placeholder="원재료 이름·핵심 원재료 검색 (예: 쌀, 계란, 배추)" aria-label="원재료 검색" style="flex:1 1 200px"><button type="submit" class="btn primary sm">검색</button>${k.q ? `<button type="button" class="ctl-clear" data-act="kclear">검색어 지우기</button>` : ""}</form>` : "";
    return `<div class="kstat-grid" style="margin-bottom:10px">
        <div class="kstat"><div class="kstat-l">식품 품목</div><div class="kstat-v">${fmt(cnt.items_total)}품목</div><div class="kstat-s">핵심 원재료 지정 ${fmt(cnt.core_named)}</div></div>
        <div class="kstat"><div class="kstat-l">최신 시세</div><div class="kstat-v">${fmt(cnt.with_price)}품목</div><div class="kstat-s">조사일 ${esc(String((KAMIS.items.find((x) => x.survey) || {}).survey || "").replace(/(\d{4})(\d{2})(\d{2})/, "$1.$2.$3"))}</div></div>
        <div class="kstat"><div class="kstat-l">90일 시계열</div><div class="kstat-v">${fmt(cnt.with_series)}품목</div><div class="kstat-s">최대 90일 · 서울 소매 우선</div></div>
        <div class="kstat"><div class="kstat-l">미제공</div><div class="kstat-v">${esc((KAMIS.not_provided || []).map((x) => String(x).replace(/\(.*\)/, "")).join("·") || "–")}</div><div class="kstat-s">원천 품목코드에 없음</div></div>
      </div>
      ${form}${chips}${sorts}
      ${kamisRowsHTML(list, lim)}
      <p class="chart-note">${list.length > lim ? `상위 ${lim}품목 표시 · 현재 조건 ${fmt(list.length)}품목 중 · ` : `현재 조건 ${fmt(list.length)}품목 · `}${esc(o.note || "서울 소매 조사일 시세(kg 환산 평균, 축산물 7개 코드는 단위당 정규화 가격) · 조사일 기준이며 출시일이 아님")}${o.moreLink ? ` <button type="button" class="link-btn" data-act="tabgo" data-tab="analysis" data-sub="cost">원가·교역 지표에서 128품목 전체 보기 →</button>` : ""}</p>`;
  }

  /* ---------------- 13. View: REPORT ---------------- */
  function viewReport(sub) {
    if (sub === "month") return viewReportMonth();
    if (sub === "annual") return viewReportAnnual();
    return viewReportWeek();
  }
  function viewReportWeek() {
    const s = S(); const today = todayKST();
    const l7 = daysRange(today, 7), p7 = daysRange(addDays(today, -7), 7);
    const w = l7.reduce((a, d) => a + byDateCount(d), 0), pw = p7.reduce((a, d) => a + byDateCount(d), 0); const d = pctChange(w, pw);
    const hl = (s.recent_highlights || []).slice(0, 10);
    const kws = (REALTIME && REALTIME.keywords ? REALTIME.keywords : []).slice(0, 10);
    const brands = (REALTIME && REALTIME.brands ? REALTIME.brands : []).slice(0, 8);
    const headline = d == null ? `최근 7일 신상 ${fmt(w)}건` : `최근 7일 신상 ${fmt(w)}건, 직전 7일보다 ${Math.abs(Math.round(d * 10) / 10)}% ${d >= 0 ? "많아요" : "적어요"}`;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">REPORT · WEEKLY BRIEF</div><h1 class="h1">이번 주 브리핑</h1></div></div>
      <section class="rep-hero"><div class="kicker">WEEKLY · ${dotDate(addDays(today, -6))} – ${dotDate(today)}</div><h2 class="h2">${esc(headline)}</h2><p>이번 주 출시일 기준으로 잡힌 신상과 성과 배지·뉴스 키워드를 한 장으로 정리했습니다. 모든 수치는 수집 시점 기준이에요.</p><div class="chips"><span class="chip">신상 ${fmt(w)}건</span><span class="chip">직전 7일 ${fmt(pw)}건</span><span class="chip">뉴스 기사 ${fmt(REALTIME ? REALTIME.news_articles_count : 0)}건</span><span class="chip">기준 ${dotDate(today)} KST</span></div></section>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">성과 배지 하이라이트</div><div class="card-sub">최근 성과·이벤트가 확인된 신상 ${fmt(hl.length)}건</div></div></div><div class="rlist">${hl.map((x) => `<div class="rrow"><div><div class="rrow-name">${esc(x.name)}</div><div class="rrow-sub">${esc(x.brand)} · ${esc(x.date || "")} · ${esc(x.highlight || "")}</div></div><div class="rrow-side">${scrapBtn(x.id)}</div></div>`).join("") || `<p class="small">하이라이트가 없어요.</p>`}</div></article>
        <div style="display:flex;flex-direction:column;gap:14px">
          <article class="card"><div class="card-head"><div><div class="card-title">이번 주 뉴스 키워드</div><div class="card-sub">최근 7일 국내 뉴스 헤드라인 언급 수</div></div></div><div class="chips">${kws.map((k) => `<span class="chip accent">${esc(k.keyword)} <b class="num">${fmt(k.count)}</b></span>`).join("") || `<span class="small">집계 없음</span>`}</div></article>
          <article class="card"><div class="card-head"><div><div class="card-title">뉴스에 많이 나온 브랜드</div><div class="card-sub">최근 7일 뉴스 언급 기준</div></div></div><div class="chips">${brands.map((b) => `<span class="chip">${esc(b.brand)} <b class="num">${fmt(b.count)}</b></span>`).join("") || `<span class="small">집계 없음</span>`}</div></article>
          <article class="card"><div class="card-head"><div><div class="card-title">주간 숫자</div></div></div><div class="stat-strip"><div class="stat"><div class="stat-l">최근 7일 신상</div><div class="stat-v">${fmt(w)}건</div><div class="stat-s">${d == null ? "" : (d >= 0 ? "▲ " : "▼ ") + Math.abs(Math.round(d * 10) / 10) + "% 직전 7일 대비"}</div></div><div class="stat"><div class="stat-l">직전 7일</div><div class="stat-v">${fmt(pw)}건</div></div><div class="stat"><div class="stat-l">성과 배지</div><div class="stat-v">${fmt(num(s.highlight_count))}건</div><div class="stat-s">누적</div></div></div></article>
        </div>
      </div>`;
    bindTagTips($("#panel"));
  }
  function reportMonthKeys() { return dataMonthKeys(); }
  function viewReportMonth() {
    const s = S(); const keys = reportMonthKeys();
    if (!state.repMonth || keys.indexOf(state.repMonth) < 0) state.repMonth = latestFullYm();
    const ym = state.repMonth; const pm = prevYm(ym);
    const by = s.by_ym || {}; const cur = num((by[ym] || {}).count), prev = num((by[pm] || {}).count); const d = pctChange(cur, prev);
    const isProg = ym === latestAnyYm() && ym !== latestFullYm();
    const row = by[ym] || {};
    const cats = RAW_CATS.map((c) => ({ name: c, value: num((((s.by_ym_category || {})[ym]) || {})[c]) })).sort((a, b) => b.value - a.value); const cmax = cats[0] ? cats[0].value : 1;
    const brands = ((s.top_brands_by_ym || {})[ym] || []).slice(0, 10); const bmax = brands.length ? num(brands[0].count) : 1;
    const km = (s.by_ym_keyword || {})[ym] || {};
    const kws = Object.keys(km).map((k) => ({ keyword: k, count: num(km[k]) })).sort((a, b) => b.count - a.count).slice(0, 8); const kmax = kws.length ? kws[0].count : 1;
    const hl = num(row.highlight); const ps = (s.price_stats_by_ym || {})[ym] || {}; const a19 = num(row.age19);
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">REPORT · MONTHLY SNAPSHOT</div><h1 class="h1">월간 스냅샷</h1><p class="lead">월을 바꾸면 그 달의 숫자와 순위가 바로 바뀝니다. ${esc(ymLabel(keys[0]))}~${esc(ymLabel(keys[keys.length - 1]))} 수록 기준 · 출시 예정 포함 · 이번 달은 진행 중 값이에요.</p></div></div>
      <div class="month-switch" role="group" aria-label="월 선택" style="grid-template-columns:repeat(auto-fit,minmax(56px,1fr))">${keys.map((k) => `<button type="button" class="month-btn" data-act="repmonth" data-m="${k}" aria-pressed="${ym === k}">${k.slice(0, 4) === "2026" ? (+k.slice(5, 7)) + "월" : k.slice(2, 4) + "." + (+k.slice(5, 7)) + "월"}</button>`).join("")}</div>
      <section class="rep-hero"><div class="kicker">${esc(ymLabel(ym))} 스냅샷${isProg ? " · 월 진행 중" : ""}</div><h2 class="h2">${esc(ymLabel(ym))} 신상 ${fmt(cur)}건${d == null ? "" : `, ${esc(ymLabel(pm))}보다 ${Math.abs(Math.round(d * 10) / 10)}% ${d >= 0 ? "늘었어요" : "줄었어요"}`}</h2><div class="chips"><span class="chip">${esc(ymLabel(pm))} ${fmt(prev)}건</span><span class="chip">일 단위 ${fmt(num(row.day))}건</span><span class="chip">월 단위 표기 ${fmt(num(row.month_only))}건</span><span class="chip">성과 배지 ${fmt(hl)}건</span><span class="chip">가격 중앙값 ${ps.median == null ? "-" : fmt(ps.median) + "원" + (ps.priced != null ? " (n=" + fmt(ps.priced) + ")" : "")}</span><span class="chip">19+ ${fmt(a19)}건</span></div></section>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">카테고리별 ${esc(ymLabel(ym))} 신상</div><div class="card-sub">${fmt(cur)}건 기준</div></div></div><div class="hbars">${cats.map((c, i) => `<div class="hbar" data-tip="${attr(c.name + " · " + fmt(c.value) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(c.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((c.value / cmax) * 100))}%"></span></span><span class="hbar-val">${fmt(c.value)}<small>건</small></span></div>`).join("")}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">${esc(ymLabel(ym))} TOP 브랜드</div><div class="card-sub">${esc(ymLabel(ym))} 출시 건수 기준</div></div></div><div class="hbars">${brands.map((b, i) => `<div class="hbar" data-tip="${attr(b.brand + " · " + fmt(b.count) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(b.brand)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(b.count) / bmax) * 100))}%"></span></span><span class="hbar-val">${fmt(b.count)}<small>건</small></span></div>`).join("") || `<p class="small">이 달은 브랜드 집계가 아직 없어요.</p>`}</div></article>
      </div>
      <article class="card" style="margin-top:14px"><div class="card-head"><div><div class="card-title">${esc(ymLabel(ym))} 트렌드 키워드</div><div class="card-sub">키워드별 수록 건수</div></div></div><div class="hbars">${kws.map((k, i) => `<div class="hbar" data-tip="${attr(k.keyword + " · " + fmt(k.count) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(k.keyword)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((k.count / kmax) * 100))}%"></span></span><span class="hbar-val">${fmt(k.count)}<small>건</small></span></div>`).join("") || `<p class="small">이 달은 키워드 집계가 아직 없어요.</p>`}</div></article>
      <p class="chart-note">월별 수치는 <b>${esc(ymLabel(ym))}</b>에 출시(또는 월 표기)된 수록 레코드 기준이에요. 일 단위는 실제 출시일이 확인된 건, 월 단위 표기는 출시일이 공개되지 않아 월까지만 확인된 건이에요. 할인 행사·이벤트·프로모션 ${fmt(num(row.event))}건은 신제품과 함께 표시되지만 유형이 '행사'로 분류돼요.</p>`;
    bindTagTips($("#panel"));
  }
  function viewReportAnnual() {
    const s = S(); const yr = annualYear(); const y = (s.by_year || {})[yr] || {};
    const cats = RAW_CATS.map((c) => ({ key: c, name: c, value: num((y.by_category || {})[c]), color: catColor(c) })).filter((d) => d.value > 0).sort((a, b) => b.value - a.value); const ctot = cats.reduce((a, b) => a + b.value, 0);
    const kws = (y.top_keywords || []).slice().sort((a, b) => num(b.count) - num(a.count)).slice(0, 10); const kmax = kws.length ? num(kws[0].count) : 1;
    const brands = (y.top_brands || []).slice(0, 10); const bmax = brands.length ? num(brands[0].count) : 1;
    const mvals = y.monthly || []; const peak = mvals.length ? mvals.indexOf(Math.max.apply(null, mvals)) : 0;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">REPORT · ${yr} ANNUAL</div><h1 class="h1">${yr} 연간 결산</h1><p class="lead">${yr}년 대한민국 F&amp;B 신상을 숫자로 정리했습니다. ${peak + 1}월이 가장 붐볐고, 편의점과 식품이 절반 이상을 채웠어요. (${yr}년 출시분만 집계 · ${esc(ymLabel(latestAnyYm()))} 진행 중분과 이전 연도 레거시는 제외)</p></div></div>
      <section class="rep-hero"><div class="kicker">TASTE ON ANNUAL ${yr}</div><h2 class="h2">수록 ${fmt(num(y.total))}건 · ${fmt(num(y.brands))}개 브랜드</h2><p>출시 예정 포함 · 수집 시점 기준. ${yr}년 수록은 ${fmt(num(y.total))}건이며 상세한 월별 분포는 분석 탭에서 이어 볼 수 있어요.</p><div class="chips"><span class="chip">성과 배지 ${fmt(num(y.highlight))}건</span><span class="chip">19+ ${fmt(num(y.age19))}건</span><span class="chip">트렌드 키워드 ${(y.top_keywords || []).length}개</span><span class="chip">가격 중앙값 ${y.price_median == null ? "-" : fmt(y.price_median) + "원"} (n=${fmt(num(y.price_priced))})</span></div></section>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">월별 신상 추이</div><div class="card-sub">${yr}년 · 출시일·출시월 기준</div></div></div><div id="repAnnualChart"></div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">카테고리 비중</div><div class="card-sub">${yr}년 전체 ${fmt(ctot)}건</div></div></div><div class="donut-wrap"><div id="repDonut"></div><div class="donut-legend">${cats.map((d) => `<div class="dl-btn" style="cursor:default"><span class="dl-swatch" style="background:${d.color}"></span><span class="dl-name">${esc(d.name)}</span><span class="dl-val">${Math.round((d.value / ctot) * 100)}%</span></div>`).join("")}</div></div></article>
      </div>
      <div class="two-col" style="margin-top:14px">
        <article class="card"><div class="card-head"><div><div class="card-title">키워드 TOP 10</div><div class="card-sub">다중 태그 기준 수록 건수 · ${yr}년</div></div></div><div class="hbars">${kws.map((k, i) => `<div class="hbar" data-tip="${attr(k.keyword + " · " + fmt(k.count) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(k.keyword)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(k.count) / kmax) * 100))}%"></span></span><span class="hbar-val">${fmt(k.count)}<small>건</small></span></div>`).join("")}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">브랜드 TOP 10</div><div class="card-sub">${yr}년 수록 건수 기준</div></div></div><div class="hbars">${brands.map((b, i) => `<div class="hbar" data-tip="${attr(b.brand + " · " + fmt(b.count) + "건")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(b.brand)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(b.count) / bmax) * 100))}%"></span></span><span class="hbar-val">${fmt(b.count)}<small>건</small></span></div>`).join("")}</div></article>
      </div>`;
    bindTagTips($("#panel"));
    const compact = ($("#repAnnualChart").clientWidth || window.innerWidth) < 560;
    TO.lineChart($("#repAnnualChart"), { labels: mvals.map((_, i) => (i + 1) + "월"), series: [{ key: "cur", name: "월별 신상", values: mvals, color: "var(--chart-1)", area: true }], height: compact ? 210 : 240, compact, ariaLabel: yr + "년 월별 신상 추이", yFmt: (v) => (v >= 1000 ? (v / 1000) + "천" : String(v)), tip: (i) => `<div class="tip-row"><b>${yr}년 ${i + 1}월</b></div><div class="tip-row"><span><i class="tip-dot" style="background:var(--chart-1)"></i>신상</span><span class="tip-val">${fmt(mvals[i])}건</span></div>` });
    if (cats.length) TO.donutChart($("#repDonut"), { items: cats, size: 150, centerVal: fmt(ctot), centerLabel: yr + " 신상", ariaLabel: "연간 카테고리 비중", tip: (i) => `<div class="tip-row"><b>${esc(cats[i].name)}</b></div><div class="tip-row"><span>${fmt(cats[i].value)}건</span><span class="tip-val">${Math.round((cats[i].value / ctot) * 100)}%</span></div>` });
  }

  /* ---------------- 14. View: RADAR ---------------- */
  function radarMissing() { return `<div class="notice">TASTE ON SIGNAL 피드를 불러오지 못했어요. 잠시 후 새로고침해 주세요.</div>`; }
  function viewRadar(sub) {
    if (!RADAR_L) { $("#panel").innerHTML = radarMissing(); return; }
    if (sub === "prepare") return viewRadarPrepare();
    if (sub === "naming") return viewRadarNaming();
    if (sub === "import") return viewRadarImport();
    if (sub === "ingredient") return viewRadarIngredient();
    return viewRadarFunnel();
  }
  function viewRadarFunnel() {
    const st = funnelModel(); const L = RADAR_L;
    const latestOf = (key) => {
      if (key === "naming") return ((L.trademarks || {}).applicants || []).slice(0, 3).map((x) => `${x.name} · ${fmt(x.count)}건`);
      if (key === "prepare") return ((L.manufactures || {}).items || []).slice(0, 3).map((x) => `${x.name} · ${x.maker || ""}`);
      if (key === "import") return ((L.import_permits || {}).items || []).slice(0, 3).map((x) => `${x.name} · ${x.importer || ""}`);
      return state.recent.items.slice(0, 3).map((x) => `${x.brand} · ${x.name}`);
    };
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">TASTE ON SIGNAL · RADAR</div><h1 class="h1">출격 대기 레이더</h1><p class="lead">출시 전 선행 신호를 네 단계로 봅니다. 각 단계는 서로 다른 신호를 세는 참고 지표이며, 전환율이 아니에요.</p></div><span class="chip line">수집 ${esc(RADAR_S && RADAR_S.generated_label ? RADAR_S.generated_label : "-")} · 매일 06:15 KST</span></div>
      <article class="card">${funnelHTML("full")}</article>
      <div class="two-col" style="margin-top:14px">${st.map((x) => `<article class="card"><div class="card-head"><div><div class="card-title">${x.num} ${esc(x.stage)} <span class="chip accent">${fmt(x.value)}건</span></div><div class="card-sub">${esc(x.basis)} · ${esc(x.recent)}</div></div></div><div class="rlist">${latestOf(x.key).map((t) => `<div class="rrow"><div class="rrow-name">${esc(t)}</div></div>`).join("") || `<p class="small">최근 항목이 없어요.</p>`}</div><button type="button" class="link-btn" data-act="radarStage" data-sub="${x.sub}" style="margin-top:8px">${esc(x.stage)} 자세히 보기 →</button></article>`).join("")}</div>`;
    bindTagTips($("#panel"));
  }
  function viewRadarPrepare() {
    const L = RADAR_L; const m = L.manufactures || {}; const ins = ((L.insights || {}).manufacturers) || {}; const items = m.items || [];
    const top = ins.items || []; const tmax = top.length ? num(top[0].count) : 1;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">TASTE ON SIGNAL · NEW PRODUCT PREP</div><h1 class="h1">신제품 준비 신호</h1><p class="lead">국내 제조 보고(보고일 기준)에서 포착한 새 제품 준비 기록입니다. 보고는 출시 확정이 아니에요.</p></div><span class="chip line">누적 ${fmt(num(m.total))}건 · 최근 7일 ${fmt(num(m.recent))}건</span></div>
      <article class="card"><div class="card-head"><div><div class="card-title">제조사 TOP 10</div><div class="card-sub">${esc(ins.window_label || "최근 30일")} · ${fmt(num(ins.total_recent))}건 · ${fmt(num(ins.makers))}곳</div></div></div><div class="hbars">${top.map((x, i) => `<div class="hbar" data-tip="${attr(x.name + " · " + fmt(x.count) + "건 · 최근 " + (x.latest || ""))}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(x.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(x.count) / tmax) * 100))}%"></span></span><span class="hbar-val">${fmt(x.count)}<small>건</small></span></div>`).join("") || `<p class="small">집계 없음</p>`}</div></article>
      <section class="sec-block"><div class="sec-head"><h2>최신 보고 ${items.length}건</h2><span class="idx">보고일 내림차순 · 출처 표시는 하단 데이터 기준</span></div><div class="rlist">${items.map((x) => `<div class="rrow"><div><div class="rrow-name">${esc(x.name)}${x.age19 ? ' <span class="chip warn">19+</span>' : ""}</div><div class="rrow-sub">${esc(x.maker || "-")} · ${esc(x.type || "")}</div></div><div class="rrow-side">${esc(x.date || "")}</div></div>`).join("")}</div></section>`;
    bindTagTips($("#panel"));
  }
  function viewRadarNaming() {
    const L = RADAR_L; const tm = L.trademarks || {}; const apps = tm.applicants || []; const monthly = tm.monthly || [];
    const maxA = apps.length ? num(apps[0].count) : 1; const maxM = monthly.length ? Math.max.apply(null, monthly.map((x) => num(x.count))) : 1;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">TASTE ON SIGNAL · NAMING PRECURSOR</div><h1 class="h1">네이밍 선행 포착</h1><p class="lead">새 제품 이름이 출원되는 흐름을 출원인별·월별 건수로만 집계합니다. 개별 상표 원본은 정책상 공개하지 않아요.</p></div><span class="chip line">누적 ${fmt(num(tm.total))}건 · 최근 30일 ${fmt(num(tm.recent_30d))}건</span></div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">월별 출원 건수</div><div class="card-sub">최근 3개월 · 파생 집계</div></div></div><div class="hbars">${monthly.map((x) => `<div class="hbar" data-tip="${attr(x.label + " · " + fmt(x.count) + "건")}"><span class="hbar-label">${esc(x.label)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(x.count) / maxM) * 100))}%"></span></span><span class="hbar-val">${fmt(x.count)}<small>건</small></span></div>`).join("")}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">출원인 TOP 8</div><div class="card-sub">${esc(tm.window_label || "수집 표본")} · 출원일 기준</div></div></div><div class="hbars">${apps.map((x, i) => `<div class="hbar" data-tip="${attr(x.name + " · " + fmt(x.count) + "건 · 최근 " + (x.latest || ""))}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(x.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(x.count) / maxA) * 100))}%"></span></span><span class="hbar-val">${fmt(x.count)}<small>건</small></span></div>`).join("") || `<p class="small">집계 없음</p>`}</div></article>
      </div>
      <div class="notice" style="margin-top:14px"><b>읽는 법</b> — 출원은 출시 확정이 아니며, 개별 상표명·출원번호 같은 원본 행은 제공하지 않습니다. 출원인별·월별 건수 집계만 참고 지표로 보여 드려요.</div>`;
    bindTagTips($("#panel"));
  }
  function viewRadarImport() {
    const L = RADAR_L; const p = L.import_permits || {}; const ins = (L.insights || {}); const types = (ins.import_types || {}).items || []; const countries = (ins.import_permits || {}).countries || [];
    const tmax = types.length ? num(types[0].count) : 1; const cmax = countries.length ? num(countries[0].count) : 1;
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">TASTE ON SIGNAL · IMPORTED NEW</div><h1 class="h1">해외 유입 신상</h1><p class="lead">수입신고(수입신고일 기준)에서 포착한 해외 제품 유입 신호입니다. 주류는 19+로 표시해요. <b>보유 범위는 수입신고일 2026-12-25~12-30(6일치)</b>이고, ‘최근 7일’은 2027-01-02 기준 2026-12-27~2027-01-02 창이에요.</p></div><span class="chip line">보유 ${fmt(num(p.total))}건 · 최근 7일 창 ${fmt(num(p.recent))}건 (${fmt1(num(p.total) ? (num(p.recent) / num(p.total)) * 100 : 0)}%)</span></div>
      <div class="notice" style="margin-bottom:14px"><b>수집 범위 안내</b> — 초기 적재가 <b>최근 7일 창(2026-12-25~12-31)</b>만 조회해서 보유 데이터가 6일치(2026-12-25~12-30)뿐이에요. 그래서 ‘최근 7일’ 비중이 ${fmt1(num(p.total) ? (num(p.recent) / num(p.total)) * 100 : 0)}%로 높게 보여요. 과거 기간은 아직 백필 전이에요. 같은 (수입자·품목명) 반복 수입 ${fmt(3735)}행(32.0%)이 포함되어 있고, 품목 유형은 가공식품 4,506 · <b>기구·용기·포장 2,816(24.1%, 주방용품·용기류)</b> · 축산물 1,672 · 수산물 1,155 · 농·임산물 913 · 식품첨가물 484 · 건강기능식품 132건이에요. 주류는 19+로 표시해요.</div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">최근 7일 품목 유형</div><div class="card-sub">${esc((ins.import_types || {}).window_label || "")} · ${fmt(num((ins.import_types || {}).total))}건</div></div></div><div class="hbars">${types.map((x, i) => `<div class="hbar" data-tip="${attr(x.name + " · " + fmt(x.count) + "건 · " + x.share_pct + "%")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(x.name)}${x.age19 ? ' <span class="chip warn">19+</span>' : ""}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(x.count) / tmax) * 100))}%"></span></span><span class="hbar-val">${fmt(x.count)}<small>건 · ${fmt1(x.share_pct)}%</small></span></div>`).join("") || `<p class="small">집계 없음</p>`}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">수입 신고 상위 국가</div><div class="card-sub">누적 수입신고 기준</div></div></div><div class="hbars">${countries.map((x, i) => `<div class="hbar" data-tip="${attr(x.name + " · " + fmt(x.count) + "건 · " + x.share_pct + "%")}"><span class="hbar-label"><span class="rk">${i + 1}</span>${esc(x.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(3, Math.round((num(x.count) / cmax) * 100))}%"></span></span><span class="hbar-val">${fmt(x.count)}<small>건 · ${fmt1(x.share_pct)}%</small></span></div>`).join("") || `<p class="small">집계 없음</p>`}</div></article>
      </div>
      <section class="sec-block"><div class="sec-head"><h2>최신 수입신고 ${(p.items || []).length}건</h2><span class="idx">수입신고일 내림차순</span></div><div class="rlist">${(p.items || []).map((x) => `<div class="rrow"><div><div class="rrow-name">${esc(x.name)}${x.age19 ? ' <span class="chip warn">19+</span>' : ""}</div><div class="rrow-sub">${esc(x.importer || "-")} · ${esc(x.item || "")} · ${esc(x.country || "")}</div></div><div class="rrow-side">${esc(String(x.date || "").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1.$2.$3"))}</div></div>`).join("")}</div></section>`;
    bindTagTips($("#panel"));
  }
  function viewRadarIngredient() {
    const L = RADAR_L; const rm = L.raw_materials || {}; const hf = L.hff || {};
    $("#panel").innerHTML = `
      <div class="panel-head"><div class="ph-txt"><div class="kicker">TASTE ON SIGNAL · INGREDIENT TREND</div><h1 class="h1">원료·성분 트렌드</h1><p class="lead">새 원재료와 건강기능식품 원료의 보고·변경 기록입니다. 보고일 기준이며 출시 확정이 아니에요.</p></div><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip line">원재료 누적 ${fmt(num(rm.total))}건</span><span class="chip line">건강기능식품 누적 ${fmt(num(hf.total))}건</span></div></div>
      <div class="two-col">
        <article class="card"><div class="card-head"><div><div class="card-title">최신 원재료 기록</div><div class="card-sub">원재료 · 변경·보고일 내림차순</div></div></div><div class="rlist">${(rm.items || []).map((x) => `<div class="rrow" style="grid-template-columns:1fr"><div><div class="rrow-name">${esc(x.name)}</div><div class="rrow-sub">${esc(x.maker || "-")} · ${esc(x.type || "")} · ${esc(x.date || "")}${x.changed ? " (변경 " + esc(x.changed) + ")" : ""}</div><p class="mat-line" style="margin-top:4px">${esc(x.materials || "")}</p></div></div>`).join("") || `<p class="small">항목이 없어요.</p>`}</div></article>
        <article class="card"><div class="card-head"><div><div class="card-title">최신 건강기능식품 원료</div><div class="card-sub">건강기능식품 · 보고일 내림차순</div></div></div><div class="rlist">${(hf.items || []).map((x) => `<div class="rrow" style="grid-template-columns:1fr"><div><div class="rrow-name">${esc(x.name)}</div><div class="rrow-sub">${esc(x.maker || "-")} · ${esc(x.shape || "")} · ${esc(x.date || "")}</div>${x.function ? `<p class="mat-line" style="margin-top:4px">${esc(x.function)}</p>` : ""}<p class="mat-line">${esc(x.materials || "")}</p></div></div>`).join("") || `<p class="small">항목이 없어요.</p>`}</div></article>
      </div>`;
    bindTagTips($("#panel"));
  }

  /* ---------------- 15. View: SCRAPS ---------------- */
  const SCRAP_CACHE = {};
  async function ensureScrapsLoaded() {
    const ids = Array.from(state.scraps).filter((id) => !SCRAP_CACHE[id]);
    if (!ids.length) return;
    const chunk = ids.slice(0, 50);
    const res = await sbRpc("search_products_preview", { p_ids: chunk, p_limit: 50, p_sort: "recent" });
    if (res.ok && res.data && Array.isArray(res.data.items)) {
      res.data.items.forEach((r) => { const m = mapRow(r); SCRAP_CACHE[m.id] = m; });
      chunk.forEach((id) => { if (!SCRAP_CACHE[id]) SCRAP_CACHE[id] = null; });
    }
    if (route.tab === "scraps") render({ fresh: false });
  }
  function viewScraps() {
    if (!state.scraps.size) {
      $("#panel").innerHTML = `<div class="panel-head"><div class="ph-txt"><div class="kicker">SCRAPS</div><h1 class="h1">내 스크랩</h1></div></div><div class="empty"><div class="empty-ico">☆</div><h3>아직 스크랩한 제품이 없어요</h3><p>제품 카드의 ★ 를 누르면 여기에 모여요. 로그인하면 기기 간 저장됩니다. (지금은 이 브라우저에만 저장돼요)</p><button type="button" class="btn accent" data-act="tabgo" data-tab="db" data-sub="search">제품 DB 둘러보기 →</button></div>`;
      return;
    }
    const ids = Array.from(state.scraps); const missing = ids.filter((id) => !(id in SCRAP_CACHE));
    const items = ids.map((id) => SCRAP_CACHE[id]).filter(Boolean).sort(byRecentDesc);
    $("#panel").innerHTML = `<div class="panel-head"><div class="ph-txt"><div class="kicker">SCRAPS</div><h1 class="h1">내 스크랩</h1><p class="lead">저장한 제품 ${fmt(state.scraps.size)}건 · 로그인하면 기기 간 저장됩니다 · 지금은 이 브라우저에만 보관되며 최신 출시순으로 정렬됩니다.</p></div></div>${missing.length ? `<div class="loading-row"><span class="spinner"></span>제품 정보를 불러오는 중…</div>` : `<div class="pgrid">${items.map(pcardHTML).join("")}</div>`}${!missing.length && !items.length ? `<div class="notice">스크랩한 제품 정보를 찾지 못했어요.</div>` : ""}`;
    bindTagTips($("#panel"));
    if (missing.length) ensureScrapsLoaded();
  }

  /* ---------------- 16. Help & credits modal ---------------- */
  const HELP_ITEMS = [
    ["01", "크로스 필터", "하나 누르면 옆도 같이 — 카테고리·브랜드 막대를 누르면 모든 카드가 그 기준으로 다시 계산돼요."],
    ["02", "드릴다운", "누르면 그 안의 제품까지 — 카테고리에서 브랜드로, 브랜드에서 제품 미리보기까지 내려가요. 브레드크럼으로 돌아와요."],
    ["03", "기간 선택", "누르는 대로 다시 그림 — 7일·30일·90일·전체를 바꾸면 KPI와 차트가 즉시 다시 그려져요."],
    ["04", "범례 토글", "이름 누르면 선이 꺼짐 — 범례 버튼을 누르면 그 선이 숨겨지고 Y축이 다시 맞춰져요."],
    ["05", "구간 확대", "드래그한 데만 크게 — 일별 차트를 좌우로 드래그하면 그 구간만 확대돼요. 더블클릭 또는 초기화로 돌아와요."],
    ["06", "크로스헤어", "올리면 그날 숫자 한 번에 — 차트 위에 마우스를 올리면 그 날짜의 이번 기간·지난 기간·이동평균이 한 번에 보여요."],
    ["07", "기간 비교", "지난 기간을 점선으로 — ‘지난 기간 비교’를 켜면 직전 같은 길이의 기간이 점선으로 겹쳐 보여요."],
  ];
  /* ---------------- 16-1. 제보 · 문의 모달 (다크·라이트 AA 대응) ---------------- */
  const REPORT_TYPES = [["new_product", "신상 제보"], ["error_report", "오류 신고"], ["suggestion", "기능 건의"], ["inquiry", "일반 문의"]];
  let reportType = "new_product";
  function openReportModal() {
    reportType = "new_product";
    openModal(`<div class="modal-kicker">REPORT · INQUIRY</div><h3>제보 · 문의</h3><p class="modal-sub">빠진 신상, 틀린 정보, 개선 아이디어, 광고·제휴 문의를 여기서 바로 보내 주세요. 작성한 내용은 ${MAIL} 메일로 이어집니다.</p>` +
      `<form id="reportForm" novalidate class="report-form">` +
      `<div class="report-type" role="group" aria-label="제보 유형">${REPORT_TYPES.map(([v, l]) => `<button type="button" class="qchip" data-act="rtype" data-val="${v}" aria-pressed="${v === reportType}">${l}</button>`).join("")}</div>` +
      `<label class="auth-label" for="rpName">제품명 <span>선택</span></label><input class="input" id="rpName" type="text" autocomplete="off" maxlength="200" placeholder="예: 두바이식 쫀득 쿠키 (모르면 비워 두세요)">` +
      `<label class="auth-label" for="rpBody">내용</label><textarea class="input report-textarea" id="rpBody" rows="4" maxlength="2000" placeholder="예: 가격이 4,500원으로 바뀌었어요 / 12.30 출시 신제품이 빠져 있어요"></textarea>` +
      `<label class="auth-label" for="rpEmail">회신 받을 이메일 <span>선택</span></label><input class="input" id="rpEmail" type="email" inputmode="email" autocomplete="email" maxlength="254" placeholder="답변이 필요하면 남겨 주세요">` +
      `<div class="auth-error" id="rpError" role="alert" hidden></div>` +
      `<div class="modal-actions"><button type="submit" class="btn accent">메일로 보내기</button><button type="button" class="btn" data-act="rpcopy">내용 복사</button><button type="button" class="btn ghost" data-act="modalclose">닫기</button></div>` +
      `<p class="small" style="margin-top:12px">또는 <a class="g-src" href="mailto:${MAIL}">${MAIL}</a> 로 직접 보내 주세요.</p></form>`, { label: "제보 · 문의" });
  }
  function reportText() {
    const name = ($("#rpName") || {}).value || ""; const body = ($("#rpBody") || {}).value || ""; const email = ($("#rpEmail") || {}).value || "";
    const t = (REPORT_TYPES.find((x) => x[0] === reportType) || ["inquiry", "일반 문의"])[1];
    return { t, subject: `[TASTE ON ${t}] ${name.trim() || "문의"}`, text: `유형: ${t}\n제품명: ${name.trim() || "(없음)"}\n\n${body.trim()}\n\n회신 이메일: ${email.trim() || "(없음)"}` };
  }

  function openHelpModal() {
    openModal(`<div class="modal-kicker">DASHBOARD PLAYBOOK</div><h3>조작 사전</h3><p class="modal-sub">TASTE ON 분석 대시보드에서 쓸 수 있는 조작 7가지예요.</p><div class="help-list">${HELP_ITEMS.map(([n, t, d]) => `<div class="help-item"><span class="help-n">${n}</span><span class="help-t">${esc(t)}<small>${esc(d)}</small></span></div>`).join("")}</div><div class="modal-actions"><button type="button" class="btn accent" data-act="gotoview" data-tab="analysis" data-sub="overview">분석 대시보드에서 해 보기 →</button><button type="button" class="btn ghost" data-act="modalclose">닫기</button></div>`, { label: "조작 사전", wide: true });
  }
  async function openCreditsModal() {
    openModal(`<div class="modal-kicker">DATA CREDITS</div><h3>데이터 기준 · 출처</h3><p class="modal-sub">불러오는 중…</p>`, { label: "데이터 기준" });
    const c = await fetchJSON("data/credits.json");
    const m = $("#modalRoot .modal"); if (!m) return;
    if (!c || !Array.isArray(c.items)) { m.innerHTML = `<button type="button" class="modal-close" data-act="modalclose" aria-label="닫기">✕</button><div class="modal-kicker">DATA CREDITS</div><h3>데이터 기준 · 출처</h3><p class="modal-sub">출처 정보를 불러오지 못했어요.</p>`; return; }
    m.innerHTML = `<button type="button" class="modal-close" data-act="modalclose" aria-label="닫기">✕</button><div class="modal-kicker">DATA CREDITS</div><h3>${esc(c.title || "데이터 기준 · 출처")}</h3><p class="modal-sub">기준 ${esc(c.updated || "")} · 화면 본문에서는 TASTE ON 자체 용어로 안내하고, 법적 출처 표기는 이곳에 모아 두었습니다.</p><div class="modal-sec">${c.items.map((it) => `<div class="credit-item"><b>${esc(it.label)}</b><p>${esc(it.text)}</p></div>`).join("")}</div><div class="modal-actions"><button type="button" class="btn ghost" data-act="modalclose">닫기</button></div>`;
  }

  /* ---------------- 17. Actions ---------------- */
  function toggleScrap(id) {
    id = String(id); if (!id) return;
    if (state.scraps.has(id)) {
      state.scraps.delete(id); saveScraps(); syncScrapUI(id);
      showToast("스크랩에서 뺐어요", { undoLabel: "되돌리기", onUndo: () => { state.scraps.add(id); saveScraps(); syncScrapUI(id); if (route.tab === "scraps") render({ fresh: false }); } });
      if (route.tab === "scraps") render({ fresh: false });
    } else {
      state.scraps.add(id); saveScraps(); syncScrapUI(id);
      showToast("스크랩했어요", { ms: 2200 });
    }
  }
  function syncScrapUI(id) {
    const on = state.scraps.has(id);
    $$(`.scrap-btn[data-scrap="${cssEsc(id)}"]`).forEach((b) => { b.setAttribute("aria-pressed", on ? "true" : "false"); b.setAttribute("aria-label", on ? "스크랩 해제" : "스크랩"); });
    $$(`#modalRoot [data-scrap="${cssEsc(id)}"]:not(.scrap-btn)`).forEach((b) => { b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "★ 스크랩됨" : "☆ 스크랩"; });
  }
  function cssEsc(s) { return String(s).replace(/["\\]/g, "\\$&"); }
  function focusSoon(sel) { setTimeout(() => { const el = $(sel); if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } }, 30); }

  function retryCurrent() {
    if (route.tab === "home" && route.sub === "db") { dbFetch(); return; }
    if (route.tab === "home" && route.sub === "brief") { state.recent.loading = true; render({ fresh: false }); Promise.race([fetchRecent3(), new Promise((r) => setTimeout(r, 4000))]).then(() => { renderRail(); render({ fresh: false }); }); return; }
    if (route.tab === "analysis" && route.sub === "deep" && !DEEP) { location.reload(); return; }
    render({ fresh: true });
  }
  function onDocumentClick(e) {
    if (e.target.closest && e.target.closest("#homeCmd")) { e.preventDefault(); openPalette(); return; }
    const scrapEl = e.target.closest("[data-scrap]");
    if (scrapEl) { e.preventDefault(); toggleScrap(scrapEl.getAttribute("data-scrap")); return; }
    const det = e.target.closest("[data-detail]");
    if (det) { e.preventDefault(); openProduct(det.getAttribute("data-detail")); return; }
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.getAttribute("data-act");
    const ds = el.dataset || {};
    switch (act) {
      case "modalback": if (e.target === el) closeModal(); break;
      case "modalclose": closeModal(); break;
      case "palpick": { const it = PAL.flat[num(ds.idx)]; if (it) palActivate(it); break; }
      case "palback": if (e.target === el) closePalette(); break;
      case "palclose": closePalette(); break;
      case "palrec": { state.pal.q = ds.val || ""; state.pal.sel = 0; palSearchDebounced(state.pal.q); renderPalette(); focusSoon("#palInput"); break; }
      case "livespan": state.liveSpan = ds.val === "week" ? "week" : "day"; renderRail(); if (route.tab === "home" && route.sub === "brief") render({ fresh: false }); break;
      case "retry": retryCurrent(); break;
      case "dbrt": state.db.rt = ds.val || "all"; renderDB(); break;
      case "kcat": state.kamis.cat = ds.val || ""; render({ fresh: false }); break;
      case "ksort": state.kamis.sort = ds.val || "chg"; render({ fresh: false }); break;
      case "kclear": state.kamis.q = ""; render({ fresh: false }); focusSoon("#kamisQ"); break;
      case "prcat": state.gf.prCat = (ds.val === state.gf.prCat) ? "" : (ds.val || ""); render({ fresh: false }); break;
      case "cvssite": state.gf.cvsSite = (ds.val === state.gf.cvsSite) ? "" : (ds.val || ""); render({ fresh: false }); break;
      case "help": openHelpModal(); break;
      case "report": openReportModal(); break;
      case "rtype": reportType = ds.val || "new_product"; $$("#modalRoot [data-act=rtype]").forEach((b) => b.setAttribute("aria-pressed", b.getAttribute("data-val") === reportType ? "true" : "false")); break;
      case "rpcopy": { const r = reportText(); if (!r.text.trim()) { showToast("복사할 내용을 먼저 적어 주세요."); break; } copyText(`${r.subject}\n\n${r.text}`, "제보 내용을 복사했어요"); break; }
      case "gotoview": closeModal(); navigate(ds.tab, ds.sub); scrollMainTop(); break;
      case "sub": navigate(route.tab, ds.sub); scrollMainTop(); break;
      case "sub2": navigate(route.tab, route.sub, { sub2: ds.sub2 }); scrollMainTop(); break;
      case "goScraps": navigate("scraps", ""); scrollMainTop(); break;
      case "tabgo": navigate(ds.tab, ds.sub); scrollMainTop(); break;
      case "radarStage": navigate("radar", ds.sub); scrollMainTop(); break;
      case "funnelgo": if (ds.sub === "db") { navigate("db", "search"); } else navigate("radar", ds.sub); scrollMainTop(); break;
      case "region": state.gf = { q: "", cat: "", only: false }; navigate("global", ds.region); scrollMainTop(); break;
      case "copy": if (ds.copy === "mail") copyText(ds.val || MAIL, "이메일 주소를 복사했어요"); else copyText(ds.val || "", "링크를 복사했어요"); break;
      case "toastundo": { const fn = toastState.undo; toastState.undo = null; const t = $("#toast"); if (t) t.classList.remove("show"); if (fn) fn(); break; }
      case "period": { const an = state.an; if (an.cat || an.brand) { an.cat = ""; an.brand = ""; an.drill = null; an.heatSel = ""; } an.period = ds.period; if (an.period === "all") an.compare = false; an.zoom = null; render({ fresh: false }); break; }
      case "compare": { const an = state.an; const t0 = anTrend(); if (!t0.canCompare) { an.cat = ""; an.brand = ""; an.drill = null; an.heatSel = ""; if (an.period === "all") an.period = "30d"; an.compare = true; an.hide.prev = false; } else { an.compare = !an.compare; if (an.compare) an.hide.prev = false; } an.zoom = null; render({ fresh: false }); break; }
      case "series": { const k = ds.series; const an = state.an; if (k === "prev") { if (!an.compare) { an.compare = true; an.hide.prev = false; } else { an.hide.prev = !an.hide.prev; } } else if (an.hide[k] != null) { an.hide[k] = !an.hide[k]; } render({ fresh: false }); break; }
      case "zoomreset": state.an.zoom = null; render({ fresh: false }); break;
      case "cat": { const v = ds.val || ""; if (!v) { state.an.cat = ""; state.an.brand = ""; state.an.drill = null; state.an.zoom = null; } else if (state.an.cat === v && !state.an.brand) { state.an.cat = ""; state.an.drill = null; } else { state.an.cat = v; state.an.brand = ""; state.an.drill = null; state.an.zoom = null; } state.an.heatSel = ""; render({ fresh: false }); break; }
      case "brandclear": state.an.brand = ""; state.an.drill = null; state.an.anim = "in-left"; state.an.zoom = null; render({ fresh: false }); break;
      case "clearf": state.an.cat = ""; state.an.brand = ""; state.an.drill = null; state.an.zoom = null; state.an.heatSel = ""; render({ fresh: false }); break;
      case "brand": setBrandFilter(ds.val, ds.drill === "1"); break;
      case "drillback": state.an.brand = ""; state.an.drill = null; state.an.anim = "in-left"; state.an.zoom = null; render({ fresh: false }); break;
      case "crumb": if (ds.level === "all") { state.an.cat = ""; state.an.brand = ""; } else { state.an.brand = ""; } state.an.drill = null; state.an.anim = "in-left"; render({ fresh: false }); break;
      case "heatcell": state.an.heatSel = ds.cat + "|" + ds.term; render({ fresh: false }); break;
      case "kwrow": state.an.heatSel = state.an.heatSel === ds.term ? "" : ds.term; render({ fresh: false }); break;
      case "bcat": state.an.bcat = ds.val || "전체"; render({ fresh: false }); break;
      case "dbjump": state.db = { q: "", brand: ds.brand || "", cat: "", sort: "recent", items: [], total: 0, loading: false, loaded: false, req: state.db.req || 0 }; navigate("db", "search"); dbFetch(); scrollMainTop(); break;
      case "dbcat": state.db.cat = ds.val || ""; dbFetch(); break;
      case "dbbrand": state.db.brand = state.db.brand === ds.val ? "" : ds.val; dbFetch(); break;
      case "dbclearq": { state.db.q = ""; const qi = $("#dbQ"); if (qi) qi.value = ""; DB_FOCUS_PENDING = true; dbFetch(); break; }
      case "dbclearbrand": state.db.brand = ""; dbFetch(); break;
      case "dbclearcat": state.db.cat = ""; dbFetch(); break;
      case "dbmore": dbFetch(true); break;
      case "dbretryv2": { setDbV2BlockedMemo(false); DB_FULL_MODE = ""; state.db.loaded = false; state.db.fallbackNote = ""; dbFetch(); break; }
      case "dbclear": { state.db.q = ""; state.db.brand = ""; state.db.cat = ""; state.db.sort = "recent"; const qi = $("#dbQ"); if (qi) qi.value = ""; DB_FOCUS_PENDING = true; dbFetch(); break; }
      case "dircat": state.dirCat = ds.val || "전체"; render({ fresh: false }); break;
      case "dirpick": state.db = { q: "", brand: ds.brand || "", cat: "", sort: "recent", items: [], total: 0, loading: false, loaded: false, req: state.db.req || 0 }; navigate("db", "search"); dbFetch(); scrollMainTop(); break;
      case "calprev": state.cal.month = monthAdd(state.cal.month, -1); { const b = calBounds(); if (state.cal.month < b.minM) state.cal.month = b.minM; } state.cal.selected = ""; render({ fresh: false }); break;
      case "calnext": state.cal.month = monthAdd(state.cal.month, 1); { const b = calBounds(); if (state.cal.month > b.maxM) state.cal.month = b.maxM; } state.cal.selected = ""; render({ fresh: false }); break;
      case "caltoday": state.cal.month = todayKST().slice(0, 7); state.cal.selected = ""; render({ fresh: false }); break;
      case "calday": {
        const iso = ds.date; if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) break;
        state.cal.selected = iso; state.cal.month = iso.slice(0, 7);
        if (route.tab !== "calendar" || route.sub !== "month") { navigate("calendar", "month"); fetchDayDetail(iso); scrollMainTop(); }
        else { render({ fresh: false }); fetchDayDetail(iso); }
        break;
      }
      case "repmonth": { const m = String(ds.m || ""); state.repMonth = /^\d{4}-\d{2}$/.test(m) ? m : latestFullYm(); render({ fresh: false }); break; }
      case "gOnly": state.gf.only = !state.gf.only; render({ fresh: false }); break;
      case "gclear": state.gf = { q: "", cat: "", only: false }; render({ fresh: false }); focusSoon("#gQ"); break;
      case "homecat": state.an.cat = ds.val; state.an.brand = ""; state.an.zoom = null; navigate("analysis", "overview"); scrollMainTop(); break;
      case "deepkw": if (ds.val) { state.deep.kw = ds.val; render({ fresh: false }); } break;
      case "ytall": state.deep.ytAll = !state.deep.ytAll; render({ fresh: false }); break;
      case "cust": state.deep.cust = ds.val || ""; render({ fresh: false }); break;
      case "homekw": goKeyword(ds.val || ""); break;
      default: break;
    }
  }
  function onChange(e) {
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === "dbBrand") { state.db.brand = t.value; dbFetch(); }
    else if (t.id === "dbSort") { state.db.sort = t.value || "recent"; dbFetch(); }
    else if (t.id === "gCat") { state.gf.cat = t.value; render({ fresh: false }); }
  }
  function onSubmit(e) {
    const f = e.target;
    if (f && f.id === "homeSearch") {
      e.preventDefault(); const qi = $("#homeQ"); const q = qi ? qi.value.trim() : "";
      state.db = { q: q, brand: "", cat: "", sort: "recent", items: [], total: 0, loading: false, loaded: false, req: state.db.req || 0 };
      navigate("db", "search"); dbFetch(); scrollMainTop(); return;
    }
    if (f && f.id === "dbForm") { e.preventDefault(); const q = $("#dbQ"); state.db.q = q ? q.value.trim() : ""; dbFetch(); }
    else if (f && f.id === "kamisForm") { e.preventDefault(); const q = $("#kamisQ"); state.kamis.q = q ? q.value.trim() : ""; render({ fresh: false }); focusSoon("#kamisQ"); }
    else if (f && f.id === "gForm") { e.preventDefault(); const q = $("#gQ"); state.gf.q = q ? q.value.trim() : ""; render({ fresh: false }); }
    else if (f && f.id === "reportForm") {
      e.preventDefault(); const r = reportText(); const err = $("#rpError"); const body = ($("#rpBody") || {}).value || "";
      if (!body.trim()) { if (err) { err.hidden = false; err.textContent = "내용을 적어 주세요."; } const b = $("#rpBody"); if (b) b.focus(); return; }
      if (err) err.hidden = true;
      const href = `mailto:${MAIL}?subject=${encodeURIComponent(r.subject)}&body=${encodeURIComponent(r.text)}`;
      showToast("메일 앱에서 이어서 보내 주세요.", { ms: 3200 });
      try { window.location.href = href; } catch (e2) { /* noop */ }
    }
  }

  /* ---------------- 18. Render & boot ---------------- */
  const VIEWS = { home: viewHome, calendar: viewCalendar, analysis: viewAnalysis, global: viewGlobal, report: viewReport, scraps: viewScraps };
  function render(opts) {
    opts = opts || {};
    setTabsSelected(); renderSide(); renderSubnavMobile();
    const panel = $("#panel"); if (!panel) return;
    const anim = state.an.anim; state.an.anim = "";
    try {
      if (route.tab === "home" && route.sub === "db") viewDB(route.sub2 || "search");
      else if (route.tab === "analysis" && route.sub === "radar") viewRadar(route.sub2 || "funnel");
      else VIEWS[route.tab](route.sub);
    } catch (err) { console.error(err); panel.innerHTML = `<div class="notice">화면을 그리는 중 문제가 생겼어요. 새로고침해 주세요.</div>`; }
    if (anim) { /* drill animation class already applied in view */ }
    if (opts.fresh) { panel.classList.remove("fade-in"); void panel.offsetWidth; panel.classList.add("fade-in"); }
  }
  function bindGlobalEvents() {
    document.addEventListener("click", onDocumentClick);
    document.addEventListener("change", onChange);
    document.addEventListener("submit", onSubmit);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const t = tipEl(); if (t) t.hidden = true; } });
    const tt = $("#themeToggle"); if (tt) tt.addEventListener("click", toggleTheme);
    const cb = $("#creditsBtn"); if (cb) cb.addEventListener("click", openCreditsModal);
    const hb = $("#helpBtn"); if (hb) hb.addEventListener("click", openHelpModal);
    $$("#tabNav .tab-btn").forEach((btn) => btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-tab");
      const sub = TABS[tab].subs[0][0];
      if (tab === "scraps") ensureScrapsLoaded();
      navigate(tab, sub); scrollMainTop();
    }));
    window.addEventListener("hashchange", onHashChange);
    let rz = null;
    window.addEventListener("resize", () => { moveTabInd(); if (rz) clearTimeout(rz); rz = setTimeout(() => { if (["analysis", "home", "report"].includes(route.tab)) render({ fresh: false }); }, 260); });
    window.addEventListener("scroll", () => { tipHide(); }, { passive: true });
  }
  /* v11.2: 서비스워커 즉시 갱신 — 새 SW가 제어권을 가져오면 한 번 새로고침해 최신 셸을 바로 적용 */
  function initSW() {
    if (!("serviceWorker" in navigator)) return;
    try {
      let hadController = !!navigator.serviceWorker.controller;
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController) { hadController = true; return; }
        if (reloading) return;
        try { if (sessionStorage.getItem("tasteon_sw_reloaded") === "1") return; sessionStorage.setItem("tasteon_sw_reloaded", "1"); } catch (e) { /* noop */ }
        reloading = true;
        location.reload();
      });
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
        try { reg.update(); } catch (e) { /* noop */ }
      }).catch(() => { /* noop */ });
      setTimeout(() => { try { sessionStorage.removeItem("tasteon_sw_reloaded"); } catch (e) { /* noop */ } }, 4000);
    } catch (e) { /* noop */ }
  }
  let bootTimers = [];
  function bootStage(txt) { const el = $("#bootSub"); if (el) el.textContent = txt; }
  function startBootStages() {
    bootStage("수집 중 · 오늘 신상 확인 중");
    bootTimers.push(setTimeout(() => bootStage("분석 중 · GS25·CU·세븐일레븐 신상을 맞춰 보는 중"), 420));
    bootTimers.push(setTimeout(() => bootStage("정리 완료 · 화면을 그리는 중"), 1100));
  }
  function hideBoot() {
    const f = $("#foot"); if (f && !LANDING) f.hidden = false;
    bootTimers.forEach((t) => clearTimeout(t)); bootTimers = [];
    const b = $("#boot"); if (!b) return; b.classList.add("done"); setTimeout(() => { if (b.parentNode) b.parentNode.removeChild(b); }, 260);
  }
  async function boot() {
    initSW(); initTheme(); loadScraps(); updateScrapCount(); bindGlobalEvents(); initChrome(); initLanding(); startBootStages();
    /* v11.0: 대문은 정적 마크업이라 데이터를 기다리지 않고 즉시 표시한다(부트 오버레이도 바로 걷음).
       대시보드 데이터는 뒤에서 계속 받아 두어 대시보드 진입이 즉시 된다. */
    const r0 = parseHash();
    if (r0 && r0.landing) { route = { tab: "home", sub: "brief", sub2: "" }; showLanding(true); hideBoot(); }
    /* v10.4: 부트 오버레이(fixed)가 화면을 덮고 있어 스켈레톤을 먼저 그리지 않는다 — 스켈레톤→실화면 교체 CLS 0 */
    const res = await Promise.all([
      fetchJSON("data/stats_snapshot.json"), fetchJSON("public_radar_latest.json"), fetchJSON("public_radar_summary.json"),
      fetchJSON("data/global_radar_preview.json"), fetchJSON("data/signal_yoy.json"), fetchJSON("data/realtime_trends_v10.json"),
      fetchJSON("data/live_search_signals.json"), fetchJSON("data/global_open_apis.json"), fetchJSON("data/analysis_deep_dive.json"),
      fetchJSON("data/tag_fixes.json"), fetchJSON("data/record_types.json"), fetchJSON("data/global_cvs.json"), fetchJSON("data/jp_prtimes.json"),
      fetchJSON("data/foodnews.json"), fetchJSON("data/global_open_summary.json"), fetchJSON("data/kamis_core.json"), fetchJSON("data/youtube_global.json"),
      fetchJSON("data/naver_searchad_live.json"),
    ]);
    STATS = res[0] || {}; RADAR_L = res[1]; RADAR_S = res[2]; GLOBAL = res[3]; YOY = res[4]; REALTIME = res[5]; LIVE = res[6]; OPENAPI = res[7]; DEEP = res[8];
    TAG_FIX = res[9] || {}; RECORD_TYPES = res[10] || {}; CVS = res[11]; PRTIMES = res[12]; FOODNEWS = res[13]; OPENSUM = res[14]; KAMIS = res[15]; GYT = res[16]; SEARCHAD = res[17];
    try { await Promise.race([fetchRecent3(), new Promise((r) => setTimeout(r, 4500))]); } catch (e) { /* noop */ }
    if (!state.cal.month) state.cal.month = todayKST().slice(0, 7);
    const r = parseHash();
    let viaProduct = null;
    if (r && r.landing) { route = { tab: "home", sub: "brief", sub2: "" }; showLanding(true); }
    else if (r && r.viaProduct) { route = { tab: "home", sub: "db", sub2: "search" }; viaProduct = r.product; showLanding(false); }
    else if (r) { route = { tab: r.tab, sub: r.sub, sub2: r.sub2 || "" }; showLanding(false); }
    else { route = { tab: "home", sub: "brief", sub2: "" }; showLanding(false); try { history.replaceState(null, "", "#/home/brief"); } catch (e) { /* noop */ } }
    if (route.tab === "scraps") ensureScrapsLoaded();
    renderRail(); render({ fresh: true });
    hideBoot();
    if (LANDING) renderLandingChips();
    if (viaProduct) openProduct(viaProduct, true);
    // 스탯 백그라운드 갱신 (스냅샷과 다를 때만) — 갱신 중 진행 바 표시
    setBusy(true, "집계 중");
    sbRpc("get_dashboard_stats", {}).then((x) => {
      setBusy(false);
      /* v10.3: 연도 축(by_ym)·record_type·태그 교정이 반영된 스키마(by_ym 포함)일 때만 라이브 스냅샷으로 교체.
         구 스키마 응답은 연도 축이 없어 v10.3 정적 스냅샷과 섞이면 숫자가 어긋나므로 무시한다. */
      if (x && x.ok && x.data && x.data.by_ym && x.data.updated_at && STATS && x.data.updated_at !== STATS.updated_at) {
        STATS = x.data; renderSide(); renderRail(); if (["home", "analysis", "report", "calendar"].includes(route.tab)) render({ fresh: false });
      }
    }).catch(() => { setBusy(false); });
    if (route.tab === "home" && route.sub === "db" && (route.sub2 || "search") === "search" && !state.db.loaded && !state.db.loading && !viaProduct) dbFetch();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

})();
