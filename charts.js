/* ==========================================================================
   TASTE ON v10.0 — 자체 SVG 차트 모듈 (외부 라이브러리 0)
   · lineChart : 라인/에어리어 + 크로스헤어 + 기간 비교 점선 + 드래그 구간 확대
   · vbarChart : 세로 막대 (hover 툴팁)
   · donutChart: 도넛 (hover 툴팁 + 클릭 크로스 필터)
   모든 값은 숫자(또는 숫자 배열)만 받고, 텍스트는 반드시 이스케이프해서 넘긴다.
   ========================================================================== */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const n = (v) => (Number.isFinite(+v) ? +v : 0);
  const r1 = (v) => Math.round(v * 10) / 10;

  function niceMax(v) {
    v = n(v);
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / p;
    const m = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return m * p;
  }
  function fmtShort(v) {
    v = n(v);
    if (Math.abs(v) >= 1e8) return (v / 1e8).toFixed(1).replace(/\.0$/, "") + "억";
    if (Math.abs(v) >= 1e4) return (v / 1e4).toFixed(1).replace(/\.0$/, "") + "만";
    if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, "") + "천";
    return String(Math.round(v * 10) / 10);
  }

  /* ---------------- Line / Area chart ---------------- */
  function lineChart(el, o) {
    if (!el) return;
    const compact = !!o.compact;
    const W = compact ? 360 : 760;
    const H = o.height || (compact ? 220 : 270);
    const pad = { l: compact ? 34 : 44, r: compact ? 10 : 14, t: 14, b: 26 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const labels = o.labels || [];
    const series = (o.series || []).filter((s) => s && s.values && s.values.length);
    const N = labels.length || (series[0] ? series[0].values.length : 0);
    const yFmt = o.yFmt || fmtShort;
    let vmax = 0;
    series.forEach((s) => s.values.forEach((v) => { if (n(v) > vmax) vmax = n(v); }));
    const yMax = niceMax(vmax * 1.08 || 1);
    const X = (i) => (N <= 1 ? pad.l + pw / 2 : pad.l + (i / (N - 1)) * pw);
    const Y = (v) => pad.t + ph * (1 - n(v) / yMax);

    let svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${attr(o.ariaLabel || "추이 차트")}">`;
    // grid + y labels
    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const v = (yMax / ticks) * t;
      const y = r1(Y(v));
      svg += `<line class="${t === 0 ? "ax-line" : "ax-grid"}" x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}"></line>`;
      svg += `<text class="ax-txt y" x="${pad.l - 6}" y="${y + 3.5}" text-anchor="end">${attr(yFmt(v))}</text>`;
    }
    // x labels (thin)
    const maxX = compact ? 5 : 8;
    const step = Math.max(1, Math.ceil(N / maxX));
    for (let i = 0; i < N; i++) {
      if (i % step === 0 || i === N - 1) {
        if (i === N - 1 && N > 1 && (N - 1) % step !== 0 && (N - 1 - Math.floor((N - 1) / step) * step) < step * 0.5) {
          // avoid crowding: skip last if too close to previous
        } else {
          svg += `<text class="ax-txt" x="${r1(X(i))}" y="${H - 8}" text-anchor="${i === 0 ? "start" : i === N - 1 ? "end" : "middle"}">${attr(labels[i])}</text>`;
        }
      }
    }
    // series
    series.forEach((s, si) => {
      const pts = s.values.map((v, i) => `${r1(X(i))},${r1(Y(v))}`);
      if (!pts.length) return;
      const cls = s.cls || ("series-" + (si + 1));
      if (s.area) {
        const base = r1(Y(0));
        svg += `<path class="series-area fill-${cls.replace("series-", "")}" d="M${r1(X(0))},${base} L${pts.join(" L")} L${r1(X(N - 1))},${base} Z" style="fill:${s.color || "var(--chart-1)"}"></path>`;
      }
      const dash = s.dashed ? ` stroke-dasharray="5 5"` : "";
      const sw = s.dashed ? ` stroke-width="1.8"` : "";
      svg += `<path class="series-line ${s.dashed ? "series-prev" : cls}" d="M${pts.join(" L")}" style="stroke:${s.color || ""}${s.dashed ? ";" : ""}"${dash}${sw}></path>`;
      if (N <= 12 && !s.dashed && !s.noDots) {
        s.values.forEach((v, i) => {
          svg += `<circle class="series-dot" cx="${r1(X(i))}" cy="${r1(Y(v))}" r="3" style="fill:${s.color || "var(--chart-1)"};stroke:var(--surface)"></circle>`;
        });
      }
    });
    // 최고치 강조(markMax): 점선 + 링 + 다크 콜아웃 (v10.3)
    if (o.markMax && series.length && series[0].values.length) {
      const vals = series[0].values; let mi = 0;
      vals.forEach((v, i) => { if (n(v) > n(vals[mi])) mi = i; });
      const mx = r1(X(mi)), my = r1(Y(vals[mi]));
      const bw = compact ? 116 : 130, bh = 40;
      let bx = mx + 10; if (bx + bw > W - 4) bx = mx - bw - 10; if (bx < pad.l) bx = pad.l;
      let by = Math.max(2, my - bh - 10); if (by < 2) by = Math.min(H - bh - 2, my + 10);
      svg += `<line x1="${mx}" y1="${r1(Math.max(2, by + bh))}" x2="${mx}" y2="${pad.t + ph}" style="stroke:var(--accent);opacity:.5;stroke-width:1;stroke-dasharray:3 3"></line>`;
      svg += `<circle cx="${mx}" cy="${my}" r="9" style="fill:var(--accent);opacity:.16"></circle>`;
      svg += `<circle cx="${mx}" cy="${my}" r="4" style="fill:var(--accent);stroke:var(--surface);stroke-width:2"></circle>`;
      svg += `<foreignObject class="max-callout-fo" x="${r1(bx)}" y="${r1(by)}" width="${bw}" height="${bh}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${bw}px;height:${bh}px;box-sizing:border-box;border-radius:8px;background:#0A0B0D;padding:3px 9px;overflow:hidden"><div style="font-family:ui-monospace,SFMono-Regular,monospace;color:#C9CED6;font-size:10px;line-height:14px;white-space:nowrap">${attr(o.markMax.sub || "")}</div><div style="font-family:Pretendard,-apple-system,sans-serif;color:#FFFFFF;font-weight:800;font-size:12.5px;line-height:18px;white-space:nowrap">${attr(o.markMax.label || "")}<span style="color:#34D399;font-size:10px;font-weight:700"> 최고치</span></div></div></foreignObject>`;
    }
    // hover overlay
    svg += `<line class="crosshair" x1="0" y1="${pad.t}" x2="0" y2="${pad.t + ph}" style="display:none"></line>`;
    svg += `<g class="hover-dots"></g>`;
    svg += `<rect class="hit-area" x="${pad.l - 4}" y="${pad.t}" width="${pw + 8}" height="${ph}" fill="transparent" style="cursor:${o.zoom ? "crosshair" : "default"}"></rect>`;
    svg += `<rect class="zoom-sel" x="0" y="${pad.t}" width="0" height="${ph}" style="display:none"></rect>`;
    svg += `</svg>`;
    el.innerHTML = svg;

    const svgEl = el.querySelector("svg");
    const ch = svgEl.querySelector(".crosshair");
    const dots = svgEl.querySelector(".hover-dots");
    const hit = svgEl.querySelector(".hit-area");
    const sel = svgEl.querySelector(".zoom-sel");

    function idxFromEvent(ev) {
      const rect = svgEl.getBoundingClientRect();
      const xv = ((ev.clientX - rect.left) / rect.width) * W;
      const i = Math.round(((xv - pad.l) / pw) * (N - 1));
      return Math.max(0, Math.min(N - 1, i));
    }
    function drawHover(i, ev) {
      if (i == null || i < 0) return;
      const x = r1(X(i));
      ch.setAttribute("x1", x); ch.setAttribute("x2", x); ch.style.display = "";
      let dh = "";
      series.forEach((s) => {
        const y = r1(Y(s.values[i]));
        dh += `<circle class="hover-dot" cx="${x}" cy="${y}" r="4.2" style="stroke:${s.color || "var(--chart-1)"}"></circle>`;
      });
      dots.innerHTML = dh;
      if (o.tip) {
        const html = o.tip(i);
        if (html && window.TO && TO.tipShow) TO.tipShow(ev.clientX, ev.clientY, html);
      }
    }
    function clearHover() {
      ch.style.display = "none"; dots.innerHTML = "";
      if (window.TO && TO.tipHide) TO.tipHide();
    }
    // 키보드 좌우 이동(접근성): hit-area 에 포커스 후 ←/→ 로 값 읽기
    if (o.keyboard !== false && o.tip) {
      hit.setAttribute("tabindex", "0");
      hit.setAttribute("role", "slider");
      hit.setAttribute("aria-label", (o.ariaLabel || "차트") + " — 좌우 화살표로 값 보기");
      let ki = N - 1;
      hit.addEventListener("keydown", (ev) => {
        if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
        ev.preventDefault();
        ki = Math.max(0, Math.min(N - 1, ki + (ev.key === "ArrowRight" ? 1 : -1)));
        const rect = svgEl.getBoundingClientRect();
        const cx = rect.left + (X(ki) / W) * rect.width, cy = rect.top + (Y(series[0] ? series[0].values[ki] : 0) / H) * rect.height;
        drawHover(ki, { clientX: cx, clientY: cy });
      });
      hit.addEventListener("blur", clearHover);
    }
    let dragging = false, dragStart = null, dragCur = null;
    const zoomCb = o.onZoom || (o.zoom && o.zoom.onZoom);
    const zoomResetCb = o.onZoomReset || (o.zoom && o.zoom.onZoomReset);
    hit.addEventListener("pointermove", (ev) => {
      const i = idxFromEvent(ev);
      if (dragging && dragStart != null) {
        dragCur = i;
        const a = Math.min(dragStart, dragCur), b = Math.max(dragStart, dragCur);
        sel.style.display = "";
        sel.setAttribute("x", r1(X(a))); sel.setAttribute("width", r1(Math.max(1, X(b) - X(a))));
        if (window.TO && TO.tipHide) TO.tipHide();
        return;
      }
      drawHover(i, ev);
    });
    hit.addEventListener("pointerleave", () => { if (!dragging) clearHover(); });
    if (o.zoom && zoomCb && N >= 4) {
      hit.addEventListener("pointerdown", (ev) => {
        if (ev.button != null && ev.button !== 0) return;
        dragging = true; dragStart = idxFromEvent(ev); dragCur = dragStart;
        try { hit.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
        sel.style.display = ""; sel.setAttribute("x", r1(X(dragStart))); sel.setAttribute("width", "1");
      });
      const endDrag = (ev) => {
        if (!dragging) return;
        dragging = false;
        sel.style.display = "none";
        try { hit.releasePointerCapture(ev.pointerId); } catch (e) { /* noop */ }
        if (dragStart != null && dragCur != null && Math.abs(dragCur - dragStart) >= 1) {
          const a = Math.min(dragStart, dragCur), b = Math.max(dragStart, dragCur);
          clearHover();
          zoomCb(a, b);
        }
        dragStart = dragCur = null;
      };
      hit.addEventListener("pointerup", endDrag);
      hit.addEventListener("pointercancel", () => { dragging = false; dragStart = dragCur = null; sel.style.display = "none"; });
    }
    svgEl.addEventListener("dblclick", () => { if (zoomResetCb) zoomResetCb(); });
  }

  function attr(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ---------------- Vertical bars ---------------- */
  function vbarChart(el, o) {
    if (!el) return;
    const compact = !!o.compact;
    const W = compact ? 360 : 760;
    const H = o.height || (compact ? 210 : 240);
    const pad = { l: compact ? 38 : 52, r: 12, t: 20, b: 30 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const items = o.items || [];
    const yFmt = o.yFmt || fmtShort;
    const vmax = Math.max(...items.map((d) => n(d.value)), 1);
    const yMax = niceMax(vmax * 1.12);
    const Y = (v) => pad.t + ph * (1 - n(v) / yMax);
    const bw = Math.min(compact ? 30 : 52, (pw / Math.max(1, items.length)) * 0.56);
    let svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${attr(o.ariaLabel || "막대 차트")}">`;
    for (let t = 0; t <= 4; t++) {
      const v = (yMax / 4) * t, y = r1(Y(v));
      svg += `<line class="${t === 0 ? "ax-line" : "ax-grid"}" x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}"></line>`;
      svg += `<text class="ax-txt y" x="${pad.l - 6}" y="${y + 3.5}" text-anchor="end">${attr(yFmt(v))}</text>`;
    }
    items.forEach((d, i) => {
      const cx = pad.l + (pw / items.length) * (i + 0.5);
      const y = Y(d.value), h = Math.max(1, pad.t + ph - y);
      const fill = d.color || "var(--chart-1)";
      const op = d.dim ? 0.32 : 1;
      svg += `<g class="vbar-g" data-i="${i}" style="cursor:${o.tip ? "pointer" : "default"}">`;
      svg += `<rect x="${r1(cx - bw / 2)}" y="${r1(y)}" width="${r1(bw)}" height="${r1(h)}" rx="5" fill="${fill}" opacity="${op}"></rect>`;
      svg += `<text class="ax-txt y" x="${r1(cx)}" y="${r1(y - 7)}" text-anchor="middle" style="fill:var(--ink);font-size:${compact ? 10 : 11.5}px;font-weight:800">${attr(d.topLabel != null ? d.topLabel : yFmt(d.value))}</text>`;
      svg += `<text class="ax-txt" x="${r1(cx)}" y="${H - 9}" text-anchor="middle">${attr(d.label)}</text>`;
      svg += `<rect x="${r1(cx - (pw / items.length) / 2)}" y="${pad.t}" width="${r1(pw / items.length)}" height="${ph + 16}" fill="transparent"></rect>`;
      svg += `</g>`;
    });
    svg += `</svg>`;
    el.innerHTML = svg;
    if (o.tip) {
      const svgEl = el.querySelector("svg");
      svgEl.querySelectorAll(".vbar-g").forEach((g) => {
        const i = +g.getAttribute("data-i");
        g.addEventListener("pointermove", (ev) => { const html = o.tip(i); if (html && window.TO && TO.tipShow) TO.tipShow(ev.clientX, ev.clientY, html); });
        g.addEventListener("pointerleave", () => { if (window.TO && TO.tipHide) TO.tipHide(); });
        g.addEventListener("click", () => { if (o.onPick) o.onPick(i); });
      });
    }
  }

  /* ---------------- Donut ---------------- */
  function arcPath(cx, cy, r, a0, a1) {
    // angles in radians; large-arc flag when span > PI
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = (a1 - a0) > Math.PI ? 1 : 0;
    return `M${r1(x0)},${r1(y0)} A${r},${r} 0 ${large} 1 ${r1(x1)},${r1(y1)}`;
  }
  function donutChart(el, o) {
    if (!el) return;
    const size = o.size || 160, cx = size / 2, cy = size / 2, r = size / 2 - 16, sw = o.stroke || 22;
    const items = (o.items || []).filter((d) => n(d.value) > 0);
    const total = items.reduce((a, b) => a + n(b.value), 0);
    let acc = -Math.PI / 2;
    let svg = `<svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${attr(o.ariaLabel || "비중 도넛 차트")}">`;
    if (!total) {
      svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="${sw}"></circle>`;
    } else {
      items.forEach((d, i) => {
        const span = (n(d.value) / total) * Math.PI * 2;
        const gap = items.length > 1 ? Math.min(0.04, span * 0.12) : 0;
        const a0 = acc + gap / 2, a1 = acc + span - gap / 2;
        if (a1 > a0) {
          const dim = o.selectedKey && o.selectedKey !== d.key ? " dim" : "";
          svg += `<path class="donut-seg${dim}" data-i="${i}" d="${arcPath(cx, cy, r, a0, a1)}" fill="none" stroke="${d.color || "var(--chart-1)"}" stroke-width="${sw}"${o.onPick ? ' role="button" tabindex="0"' : ""}></path>`;
        }
        acc += span;
      });
    }
    svg += `<text class="donut-center-val" x="${cx}" y="${cy + 2}" text-anchor="middle" data-dc="val">${attr(o.centerVal != null ? o.centerVal : fmtShort(total))}</text>`;
    svg += `<text class="donut-center-lab" x="${cx}" y="${cy + 18}" text-anchor="middle" data-dc="lab">${attr(o.centerLabel || "전체")}</text>`;
    svg += `</svg>`;
    el.innerHTML = svg;
    const svgEl = el.querySelector("svg");
    const valEl = svgEl.querySelector('[data-dc="val"]'), labEl = svgEl.querySelector('[data-dc="lab"]');
    const defVal = valEl.textContent, defLab = labEl.textContent;
    svgEl.querySelectorAll(".donut-seg").forEach((p) => {
      const i = +p.getAttribute("data-i"); const d = items[i];
      p.addEventListener("pointermove", (ev) => {
        valEl.textContent = n(d.value).toLocaleString("ko-KR");
        labEl.textContent = d.name;
        if (o.tip) { const html = o.tip(i); if (html && window.TO && TO.tipShow) TO.tipShow(ev.clientX, ev.clientY, html); }
      });
      p.addEventListener("pointerleave", () => { valEl.textContent = defVal; labEl.textContent = defLab; if (window.TO && TO.tipHide) TO.tipHide(); });
      if (o.onPick) {
        p.addEventListener("click", () => o.onPick(i));
        p.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); o.onPick(i); } });
      }
    });
  }

  window.TO = window.TO || {};
  Object.assign(window.TO, { niceMax, fmtShort, lineChart, vbarChart, donutChart });
})();
