/* acacia-dashboard.js (v3 executive layout) - the CRM Dashboard (greeting header, lime pipeline card, light cards, dark stage panel), sidebar icons + Quick Actions, and the Acacia AI Sales Assistant.
   Loaded after script.js and the other CRM scripts. Replaces renderDashboard only; every other page is untouched.
   All numbers come from the company's own CRM data (DB). The assistant answers from that data, on this device. */
(function () {
  'use strict';
  if (window.__acxDash) return; window.__acxDash = true;

  var P = { key: '30', from: '', to: '' };
  var G = { p: ['Proposal'], n: ['Negotiation'] };
  var ICON = { dashboard: 'house', leads: 'user-plus', 'lead-sources': 'bullseye', 'lead-scoring': 'ranking-star', accounts: 'building', contacts: 'address-book', deals: 'sack-dollar', pipeline: 'filter', forecast: 'chart-line', products: 'box', quotes: 'file-invoice', targets: 'flag-checkered', tasks: 'list-check', calls: 'phone', meetings: 'users', calendar: 'calendar-days', reports: 'chart-column', analytics: 'chart-pie', settings: 'gear', 'users-roles': 'user-shield', myday: 'sun', insights: 'lightbulb', dataquality: 'broom', bkledger: 'file-invoice-dollar', bkoverdue: 'clock' };

  function E(s) { return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function todayS() { return iso(new Date()); }
  function sc(l) { return (typeof scopeOwn === 'function') ? scopeOwn(l || []) : (l || []); }
  function inR(d, a, b) { return !!d && d >= a && d <= b; }
  function num(n) { return Number(n || 0); }
  function short(n) { n = num(n); var cu = window.acxCur ? window.acxCur() : 'KES'; if (n >= 1e6) return cu + ' ' + (Math.round(n / 1e5) / 10) + 'M'; if (n >= 1e3) return cu + ' ' + Math.round(n / 1e3) + 'K'; return cu + ' ' + Math.round(n); }
  function open(d) { return !String(d.stage || '').startsWith('Closed'); }
  function won(d) { return d.stage === 'Closed Won'; }
  /* Revenue comes from Books (invoices less credit notes) once Books has been read; before that it falls back to Closed Won deals. */
  function booksRev() { try { return (window.AcaciaBooksCRM && window.AcaciaBooksCRM.revenue) ? window.AcaciaBooksCRM.revenue() : null; } catch (e) { return null; } }
  function asWon(r) { return { id: r.id, name: r.no, stage: 'Closed Won', closing: r.date, created: r.date, amount: r.amount, probability: 100, owner: r.owner || 'Unassigned', books: true }; }
  function pct(cur, prev) { if (!prev) return cur ? 100 : null; return Math.round((cur - prev) / prev * 100); }

  /* ---------- period (7D / 30D / 90D / 12M / custom) ---------- */
  var PERIODS = [['fy', 'This financial year'], ['lfy', 'Last financial year'], ['ytd', 'Year to date'], ['month', 'This month'], ['lmonth', 'Last month'], ['qtr', 'This quarter'], ['lqtr', 'Last quarter'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months'], ['week', 'This week'], ['today', 'Today'], ['all', 'All time'], ['custom', 'Custom range...']];
  function pLabel(k) { for (var i = 0; i < PERIODS.length; i++) if (PERIODS[i][0] === k) return PERIODS[i][1]; return 'Last 30 days'; }
  /* first month of the financial year: Settings value if present (1-12 or a month name), otherwise October */
  function fyMonth() {
    var st = (typeof DB !== 'undefined' && DB && DB.settings) || {}, v = st.fiscalStartMonth || st.fiscalYear || '';
    var n = parseInt(v, 10); if (n >= 1 && n <= 12) return n - 1;
    var names = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], m = String(v).toLowerCase().match(/jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/);
    return m ? names.indexOf(m[0]) : 9;
  }
  function earliest() {
    var m = '', add = function (d) { if (d && (!m || d < m)) m = d; };
    try { sc(DB.deals).forEach(function (d) { add(d.created); add(d.closing); }); sc(DB.leads).forEach(function (l) { add(l.created); }); var BR = booksRev(); if (BR) BR.records.forEach(function (r) { add(r.date); }); } catch (e) {}
    return m || iso(new Date(new Date().getFullYear(), 0, 1));
  }
  function range() {
    var t = new Date(); t.setHours(0, 0, 0, 0); var k = P.key, s, e, fm = fyMonth(), Y = t.getFullYear(), M = t.getMonth();
    if (!PERIODS.some(function (x) { return x[0] === k; })) k = P.key = '30';
    var fyS = new Date(M >= fm ? Y : Y - 1, fm, 1), fyE = function (st) { return new Date(st.getFullYear() + 1, st.getMonth(), 0); };
    if (k === 'custom' && P.from && P.to && P.from <= P.to) { s = new Date(P.from + 'T00:00:00'); e = new Date(P.to + 'T00:00:00'); }
    else if (k === 'fy') { s = fyS; e = fyE(fyS); }
    else if (k === 'lfy') { s = new Date(fyS.getFullYear() - 1, fm, 1); e = fyE(s); }
    else if (k === 'ytd') { s = fyS; e = new Date(t); }
    else if (k === 'month') { s = new Date(Y, M, 1); e = new Date(Y, M + 1, 0); }
    else if (k === 'lmonth') { s = new Date(Y, M - 1, 1); e = new Date(Y, M, 0); }
    else if (k === 'qtr' || k === 'lqtr') { var q = Math.floor(((M - fm + 12) % 12) / 3), qs = new Date(Y, M - ((M - fm + 12) % 12 % 3), 1); if (k === 'lqtr') qs = new Date(qs.getFullYear(), qs.getMonth() - 3, 1); s = qs; e = new Date(qs.getFullYear(), qs.getMonth() + 3, 0); }
    else if (k === 'week') { var dow = (t.getDay() + 6) % 7; s = new Date(Y, M, t.getDate() - dow); e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 6); }
    else if (k === 'today') { s = new Date(t); e = new Date(t); }
    else if (k === 'all') { s = new Date(earliest() + 'T00:00:00'); e = new Date(t); }
    else if (k === '365') { s = new Date(Y - 1, M, t.getDate() + 1); e = new Date(t); }
    else { var d = k === '90' ? 90 : 30; s = new Date(t); s.setDate(t.getDate() - d + 1); e = new Date(t); }
    var n = Math.round((e - s) / 864e5) + 1, pe = new Date(s); pe.setDate(s.getDate() - 1); var ps = new Date(pe); ps.setDate(pe.getDate() - n + 1);
    return { s: iso(s), e: iso(e), ps: iso(ps), pe: iso(pe), n: n, sd: s, psd: ps, key: k };
  }
  function kfmt(n) { n = num(n); var a = Math.abs(n); if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'; if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'; return String(Math.round(n)); }
  function cur() { return window.acxCur ? window.acxCur() : 'KES'; }

  /* ---------- small graphics ---------- */
  function series(items, dateFn, valFn, from, n, B) {
    var a = new Array(B).fill(0), span = n / B;
    items.forEach(function (it) {
      var d = dateFn(it); if (!d) return;
      var k = Math.round((new Date(d + 'T00:00:00') - from) / 864e5); if (k < 0 || k >= n) return;
      a[Math.min(B - 1, Math.floor(k / span))] += valFn(it);
    });
    return a;
  }
  var ffmt = function(n){ return Math.round(num(n)).toLocaleString("en-US"); };
  function fullc(n){ return cur() + " " + ffmt(n); }
  function smooth(p) {
    var d = 'M' + p[0][0].toFixed(1) + ',' + p[0][1].toFixed(1);
    for (var i = 1; i < p.length; i++) { var cx = (p[i - 1][0] + p[i][0]) / 2; d += ' C' + cx.toFixed(1) + ',' + p[i - 1][1].toFixed(1) + ' ' + cx.toFixed(1) + ',' + p[i][1].toFixed(1) + ' ' + p[i][0].toFixed(1) + ',' + p[i][1].toFixed(1); }
    return d;
  }
  function spark(items, dateFn, valFn, R, color) {
    var B = Math.max(2, Math.min(10, R.n)), a = series(items, dateFn, valFn, R.sd, R.n, B), mx = Math.max.apply(null, a.concat([1]));
    var p = a.map(function (v, i) { return [i * 100 / (B - 1), 28 - v / mx * 24]; });
    return '<svg class="dz-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path d="' + smooth(p) + '" fill="none" stroke="' + color + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>';
  }
  function chip(cur_, prev) {
    var p = pct(cur_, prev);
    if (p === null) return '<span class="dz-chip flat"><i class="fa-solid fa-minus"></i> 0%</span>';
    return '<span class="dz-chip ' + (p < 0 ? 'down' : 'up') + '"><i class="fa-solid fa-caret-' + (p < 0 ? 'down' : 'up') + '"></i> ' + (p > 0 ? '+' : '') + p + '%</span>';
  }
  function revChart(deals, R) {
    var B = Math.max(2, Math.min(12, R.n)), span = R.n / B, wonD = deals.filter(won);
    var dt = function (d) { return d.closing; }, am = function (d) { return num(d.amount); };
    var cu = series(wonD, dt, am, R.sd, R.n, B), pv = series(wonD, dt, am, R.psd, R.n, B);
    var raw = Math.max.apply(null, cu.concat(pv, [1])), step = Math.pow(10, Math.floor(Math.log10(raw / 4 || 1))), mx = Math.ceil(raw / 4 / step) * step * 4;
    var W = 640, H = 250, L = 48, Bm = 28, T = 14, RR = 14, pw = W - L - RR, ph = H - Bm - T, g = '', lab = '';
    for (var t = 0; t <= 4; t++) { var y = T + ph - ph * t / 4; g += '<line x1="' + L + '" x2="' + (W - RR) + '" y1="' + y + '" y2="' + y + '" class="dz-gl"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="dz-ax">' + kfmt(mx * t / 4) + '</text>'; }
    var X = function (i) { return L + i * pw / (B - 1); }, Y = function (v) { return T + ph - ph * v / mx; };
    var pc = cu.map(function (v, i) { return [X(i), Y(v)]; }), pp = pv.map(function (v, i) { return [X(i), Y(v)]; });
    var every = Math.ceil(B / 6), hit = '';
    for (var i = 0; i < B; i++) {
      var d0 = new Date(R.sd); d0.setDate(d0.getDate() + Math.floor(i * span));
      var l = R.n <= 62 ? d0.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : d0.toLocaleDateString('en-GB', { month: 'short' });
      if (i % every === 0) lab += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" class="dz-ax">' + l + '</text>';
      hit += '<circle cx="' + pc[i][0].toFixed(1) + '" cy="' + pc[i][1].toFixed(1) + '" r="11" fill="transparent"><title>' + l + ': ' + cur() + ' ' + ffmt(cu[i]) + '</title></circle>';
    }
    var last = pc[B - 1], base = T + ph, curve = smooth(pc);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dz-chart" role="img" aria-label="Revenue won, this period against the previous one"><defs><linearGradient id="dzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f135" stop-opacity=".7"/><stop offset="1" stop-color="#c8f135" stop-opacity="0"/></linearGradient></defs>' + g + lab +
      '<path d="' + smooth(pp) + '" fill="none" class="dz-prev" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>' +
      '<path d="' + curve + ' L' + last[0].toFixed(1) + ',' + base + ' L' + pc[0][0].toFixed(1) + ',' + base + ' Z" fill="url(#dzg)"/>' +
      '<path d="' + curve + '" fill="none" class="dz-cur" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="6" fill="#c8f135" class="dz-dot" stroke-width="2.5"/>' + hit + '</svg>';
  }

  /* ---------- helpers for lists ---------- */
  function when(d) {
    var t = todayS(); if (!d) return '';
    var diff = Math.round((new Date(d + 'T00:00:00') - new Date(t + 'T00:00:00')) / 864e5);
    if (diff === 0) return 'Today'; if (diff === 1) return 'Tomorrow'; if (diff === -1) return 'Yesterday';
    if (diff < 0) return Math.abs(diff) + ' days ago'; if (diff < 7) return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
    return fmtDate(d);
  }
  function kindIcon(k) { return { Call: 'phone', Meeting: 'calendar-check', Task: 'square-check', Email: 'envelope', Note: 'note-sticky' }[k] || 'circle-check'; }
  function nm(id, list, f) { var x = (list || []).find(function (r) { return r.id === id; }); return x ? f(x) : ''; }
  function stagePill(s) { var c = /Negot/.test(s) ? 'n' : /Proposal/.test(s) ? 'p' : /Won/.test(s) ? 'w' : /Lost/.test(s) ? 'l' : 'q'; return '<span class="dx-pill ' + c + '">' + E(s) + '</span>'; }
  function rb(go) { return 'onclick="' + go + '" role="button" tabindex="0" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click()}"'; }
  function card(title, sub, link, body, cls) {
    return '<section class="dz-card ' + (cls || '') + '"><header class="dz-ch"><div><h3>' + title + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (link ? '<button class="dz-go" aria-label="' + link[1] + '" title="' + link[1] + '" onclick="goTo(\'' + link[0] + '\')"><i class="fa-solid fa-arrow-up"></i></button>' : '') + '</header>' + body + '</section>';
  }
  function owners(deals, leads) {
    var set = {};
    try { (companyUsers() || []).forEach(function (u) { if (u.name) set[u.name] = 1; }); } catch (e) {}
    deals.concat(leads).forEach(function (r) { if (r.owner) set[r.owner] = 1; });
    return Object.keys(set);
  }

  /* ---------- executive dashboard v3 (matches the "Executive Dashboard" reference) ---------- */
  var UI = { rev: 'monthly', deals: 'risk', act: 'up' };
  function S_() { if (typeof DB !== 'undefined' && DB && !DB.settings) DB.settings = {}; return (DB && DB.settings) || {}; }
  function usdRate() { var r = Number(S_().usdRate || 0); return r > 0 ? r : 0; }
  function cc() { return (P.usd && usdRate()) ? 'USD' : cur(); }
  function cv(n) { return (P.usd && usdRate()) ? num(n) / usdRate() : num(n); }
  function mny(n) { return '<span class="dz-cu">' + E(cc()) + '</span>' + ffmt(cv(n)); }
  function fm(n) { return cc() + ' ' + ffmt(cv(n)); }
  function daysBetween(a, b) { if (!a || !b) return 0; return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
  function addDays(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function avg(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function dealAge(d, T) { return Math.max(0, daysBetween(d.stageChangedAt || d.created || T, T)); }
  function contactOf(d) { var c = (DB.contacts || []).find(function (x) { return x.id === d.contact; }), a = (DB.accounts || []).find(function (x) { return x.id === d.account; }); return { c: c, a: a, phone: (c && (c.mobile || c.phone)) || (a && a.phone) || '', email: (c && c.email) || (a && a.email) || '' }; }

  function riskOf(d, T) {
    var out = [], age = dealAge(d, T), hasAct = (DB.activities || []).some(function (a) { return a.related === d.id && !a.done; });
    if (d.closing && d.closing < T) out.push({ lv: 'hi', t: daysBetween(d.closing, T) + ' days past close date' });
    if (age >= 14) out.push({ lv: age >= 21 ? 'hi' : 'md', t: (age >= 21 ? age + ' days in stage' : 'Stale ' + age + ' days in stage') });
    if (!d.nextStep && !hasAct) out.push({ lv: 'md', t: 'No next step' });
    if (d.closing && d.closing >= T && daysBetween(T, d.closing) <= 7) out.push({ lv: 'md', t: 'Closes in ' + daysBetween(T, d.closing) + ' days' });
    return out;
  }
  function ring(p) { p = Math.max(0, Math.min(100, num(p))); var c = p >= 60 ? '#2e9e47' : p >= 40 ? '#e0a100' : '#d4472f'; return '<span class="dz-ring" style="--p:' + p + ';--c:' + c + '"><b>' + Math.round(p) + '%</b></span>'; }

  /* revenue timeline: past buckets are actual revenue, future buckets are the probability-weighted forecast */
  function timeline(revD, openD, R, T) {
    var future = R.e >= T, extra = future ? Math.max(7, Math.min(21, Math.round(R.n * 0.3))) : 0, N = R.n + extra, B = Math.min(N, 36), span = N / B, start = R.s;
    var cur_ = new Array(B).fill(0), prev = new Array(B).fill(0), fc = new Array(B).fill(0), top = new Array(B).fill(null);
    var idx = function (d, from) { var k = daysBetween(from, d); return (k < 0 || k >= N) ? -1 : Math.min(B - 1, Math.floor(k / span)); };
    revD.forEach(function (d) {
      var dt = d.closing; if (!dt) return;
      var i = idx(dt, start); if (i >= 0 && dt <= R.e && dt <= T) { cur_[i] += num(d.amount); if (!top[i] || num(d.amount) > num(top[i].amount)) top[i] = d; }
      var j = idx(dt, R.ps); if (j >= 0 && dt <= R.pe) prev[j] += num(d.amount);
    });
    if (future) openD.forEach(function (d) { if (!d.closing || d.closing <= T) return; var i = idx(d.closing, start); if (i >= 0) fc[i] += num(d.amount) * num(d.probability) / 100; });
    var lastActual = Math.min(B - 1, Math.floor(Math.min(daysBetween(start, T), R.n - 1) / span));
    var labels = []; for (var i = 0; i < B; i++) { var a = addDays(start, Math.floor(i * span)), b = addDays(start, Math.min(N - 1, Math.floor((i + 1) * span) - 1)); labels.push({ a: a, b: b }); }
    return { B: B, N: N, span: span, cur: cur_, prev: prev, fc: fc, top: top, last: lastActual, labels: labels, future: future, extra: extra, fcStart: future ? Math.min(B - 1, lastActual) : B };
  }

  function revChart2(TL, R, tgt, mode) {
    var B = TL.B, W = 760, H = 300, L = 46, Bm = 30, Tp = 22, RR = 16, pw = W - L - RR, ph = H - Bm - Tp;
    var cum = mode === 'cum', cu = TL.cur.slice(0, TL.last + 1), pv = TL.prev.slice(), fcv = TL.fc.slice();
    if (cum) { var s = 0; cu = cu.map(function (v) { return s += v; }); s = 0; pv = pv.map(function (v) { return s += v; }); var base = cu.length ? cu[cu.length - 1] : 0; s = base; fcv = fcv.map(function (v, i) { if (i < TL.fcStart) return null; s += v; return s; }); }
    else { fcv = fcv.map(function (v, i) { return i < TL.fcStart ? null : v; }); }
    var tl = tgt ? (cum ? tgt : tgt * TL.span / 30) : 0;
    var all = cu.concat(pv, fcv.filter(function (x) { return x !== null; }), tl ? [tl] : [], [1]), raw = Math.max.apply(null, all);
    var step = Math.pow(10, Math.floor(Math.log10(raw / 4 || 1))), mx = Math.ceil(raw / 4 / step) * step * 4;
    var X = function (i) { return L + (B === 1 ? 0 : i * pw / (B - 1)); }, Y = function (v) { return Tp + ph - ph * v / mx; };
    var g = ''; for (var t = 0; t <= 4; t++) { var y = Tp + ph - ph * t / 4; g += '<line x1="' + L + '" x2="' + (W - RR) + '" y1="' + y + '" y2="' + y + '" class="dz-gl"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="dz-ax">' + kfmt(cv(mx * t / 4)) + '</text>'; }
    var every = Math.ceil(B / 6), lab = '', fmtL = function (d) { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
    for (var i = 0; i < B; i++) if (i % every === 0) lab += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" class="dz-ax">' + fmtL(TL.labels[i].a) + '</text>';
    var pc = cu.map(function (v, i) { return [X(i), Y(v)]; }), pp = pv.map(function (v, i) { return [X(i), Y(v)]; }), out = g + lab, pk = 0; TL.cur.slice(0, TL.last + 1).forEach(function (x, i) { if (x > TL.cur[pk]) pk = i; });
    window.__dzRev = { pc: pc, v: cu, top: TL.top, labels: TL.labels, peak: pk, W: W, H: H };
    if (tl) out += '<line x1="' + L + '" x2="' + (W - RR) + '" y1="' + Y(tl) + '" y2="' + Y(tl) + '" class="dz-tgt"/><text x="' + (L + 6) + '" y="' + (Y(tl) - 6) + '" class="dz-tl">' + (cum ? 'Target' : 'Target pace') + ': ' + E(cc()) + ' ' + ffmt(cv(tl)) + '</text>';
    if (TL.future && TL.fcStart < B) {
      var fx = X(TL.fcStart), pts = []; for (var k = TL.fcStart; k < B; k++) pts.push([X(k), Y(fcv[k] || 0)]);
      if (cum && pc.length) pts.unshift(pc[pc.length - 1]);
      out += '<rect x="' + fx + '" y="' + Tp + '" width="' + (W - RR - fx) + '" height="' + ph + '" class="dz-cone"/><text x="' + (W - RR - 4) + '" y="' + (Tp + 13) + '" text-anchor="end" class="dz-ax">Forecast cone (' + fmtL(TL.labels[TL.fcStart].a) + ' - ' + fmtL(TL.labels[B - 1].b) + ')</text>' +
        '<path d="' + smooth(pts) + '" fill="none" class="dz-fc" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>';
    }
    out += '<path d="' + smooth(pp) + '" fill="none" class="dz-prev" stroke-width="1.8" stroke-dasharray="5 5" stroke-linecap="round"/>';
    if (pc.length > 1) { var curve = smooth(pc); out += '<path d="' + curve + ' L' + pc[pc.length - 1][0].toFixed(1) + ',' + (Tp + ph) + ' L' + pc[0][0].toFixed(1) + ',' + (Tp + ph) + ' Z" fill="url(#dzg)"/><path d="' + curve + '" fill="none" class="dz-cur" stroke-width="2.6" stroke-linecap="round"/>'; }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dz-chart" id="dzSvg" role="img" aria-label="Revenue won against previous period, target and forecast"><defs><linearGradient id="dzg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f135" stop-opacity=".75"/><stop offset="1" stop-color="#c8f135" stop-opacity="0"/></linearGradient></defs>' + out + '<g id="dzMark"></g></svg>';
  }

  window.dzTip = function (i, pin) {
    var D = window.__dzRev; if (!D || !D.pc[i]) return; var el = document.getElementById('dzTip'), mk = document.getElementById('dzMark'), svg = document.getElementById('dzSvg'); if (!el || !mk || !svg) return;
    var p = D.pc[i], d = D.top[i], lb = D.labels[i], f = function (s) { return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
    mk.innerHTML = '<line x1="' + p[0] + '" x2="' + p[0] + '" y1="22" y2="' + (p[1]) + '" class="dz-vl"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="#c8f135" class="dz-dot" stroke-width="2.5"/>';
    el.innerHTML = '<b>' + (lb.a === lb.b ? f(lb.a) : f(lb.a) + ' - ' + f(lb.b)) + (D.peak === i ? ' Peak' : '') + ': ' + E(fm(D.v[i])) + '</b>' + (d ? '<span>Deal: ' + E(d.name) + ' (Closed-Won)</span><span>Owner: ' + E(d.owner || '—') + '</span>' : '<span>No closed deals in this window</span>') + '<em>Click to inspect details</em>';
    var r = svg.getBoundingClientRect(), x = p[0] / D.W * r.width, y = p[1] / D.H * r.height; el.style.left = Math.max(8, Math.min(r.width - 220, x - 110)) + 'px'; el.style.top = Math.max(4, y + 14) + 'px'; el.classList.add('on');
  };
  function wireChart(TL) {
    var svg = document.getElementById('dzSvg'), D = window.__dzRev; if (!svg || !D) return;
    svg.addEventListener('mousemove', function (e) { var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * D.W, best = 0, bd = 1e9; D.pc.forEach(function (p, i) { var dd = Math.abs(p[0] - x); if (dd < bd) { bd = dd; best = i; } }); window.dzTip(best); });
    svg.addEventListener('click', function () { goTo('deals'); });
    if (D.pc.length && D.v.some(function (x) { return x > 0; })) window.dzTip(D.peak);
  }

  function renderDash(c) {
    var R = range(), T = todayS();
    var deals = sc(DB.deals), leads = sc(DB.leads), acts = sc(DB.activities);
    var openD = deals.filter(open), wonD = deals.filter(won), lostD = deals.filter(function (d) { return d.stage === 'Closed Lost'; });
    var BR = booksRev(), revD = BR ? BR.records.map(asWon) : wonD, fromBooks = !!BR;
    var sum = function (a) { return a.reduce(function (s, d) { return s + num(d.amount); }, 0); };
    var wt = function (d) { return num(d.amount) * num(d.probability) / 100; };
    var wIn = wonD.filter(function (d) { return inR(d.closing, R.s, R.e); }), wPrev = wonD.filter(function (d) { return inR(d.closing, R.ps, R.pe); });
    var rIn = revD.filter(function (d) { return inR(d.closing, R.s, R.e); }), rPrev = revD.filter(function (d) { return inR(d.closing, R.ps, R.pe); });
    var lIn = leads.filter(function (l) { return inR(l.created, R.s, R.e); }).length, lPrev = leads.filter(function (l) { return inR(l.created, R.ps, R.pe); }).length;
    var oIn = openD.filter(function (d) { return inR(d.created, R.s, R.e); }), oPrev = openD.filter(function (d) { return inR(d.created, R.ps, R.pe); });
    var exp = openD.reduce(function (s, d) { return s + wt(d); }, 0);
    var eIn = oIn.reduce(function (s, d) { return s + wt(d); }, 0), ePrev = oPrev.reduce(function (s, d) { return s + wt(d); }, 0);
    var user = (typeof CURRENT_USER !== 'undefined' && CURRENT_USER) || {};
    var first = String(user.name || '').trim().split(/\s+/)[0] || 'there', co = user.company || (S_().companyName) || 'Acacia';
    var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var dstr = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    var canDeal = true, canAct = true; try { canDeal = canManage('deals'); canAct = canManage('activities'); } catch (e) {}

    /* ---- numbers shared by several cards ---- */
    var closedIn = wIn.length + lostD.filter(function (d) { return inR(d.closing, R.s, R.e); }).length;
    var winRate = closedIn ? Math.round(wIn.length / closedIn * 1000) / 10 : (wonD.length + lostD.length ? Math.round(wonD.length / (wonD.length + lostD.length) * 1000) / 10 : 0);
    var cyc = avg(wonD.filter(function (d) { return d.created && d.closing; }).map(function (d) { return Math.max(0, daysBetween(d.created, d.closing)); }));
    var cycTarget = Number(S_().salesCycleTarget || 30), velDelta = cyc ? Math.round(cyc - cycTarget) : 0;
    var overdueA = acts.filter(function (a) { return !a.done && a.due && a.due < T; }), openA = acts.filter(function (a) { return !a.done; });
    var sla = openA.length ? Math.round((1 - overdueA.length / openA.length) * 100) : 100;
    var risky = openD.map(function (d) { return { d: d, r: riskOf(d, T) }; }).filter(function (x) { return x.r.length; });
    var riskShare = openD.length ? risky.length / openD.length : 0;
    var health = !openD.length ? 'No open deals' : riskShare <= 0.25 ? 'Healthy' : riskShare <= 0.5 ? 'Needs attention' : 'At risk', hcls = health === 'Healthy' ? 'ok' : health === 'Needs attention' ? 'md' : health === 'At risk' ? 'hi' : '';
    var acted = openD.filter(function (d) { return d.nextStep || acts.some(function (a) { return a.related === d.id && !a.done; }); }).length, actionRate = openD.length ? Math.round(acted / openD.length * 100) : 0;
    var vsv = '';
    var strip = '<div class="dz-strip"><span>Pipeline Health: <b class="h-' + hcls + '">' + health + '</b></span><i></i><span><b>' + actionRate + '%</b> Action Rate</span><i></i><span><b>' + openD.length + '</b> Open Deals</span><i></i><span>Avg. Win Rate <b>' + winRate + '%</b></span><i></i><span>Velocity <b>' + (cyc ? (velDelta > 0 ? '+' : '') + velDelta + 'd' : '—') + '</b> vs ' + cycTarget + 'd target</span><i></i><span>SLA Status: <b class="h-' + (sla >= 90 ? 'ok' : sla >= 70 ? 'md' : 'hi') + '">' + sla + '% ' + (sla >= 90 ? 'Compliant' : 'Compliant') + '</b> (' + overdueA.length + ' Breach)</span></div>';

    /* ---- KPI row ---- */
    var kpi = function (o) {
      return '<div class="dz-kpi' + (o.lime ? ' lime' : '') + '"><div class="dz-kh"><span class="dz-ic"><i class="fa-solid fa-' + o.icon + '"></i></span><span class="dz-kl">' + o.label + '</span></div><div class="dz-kmid"><div class="dz-kv">' + o.value + '</div>' + o.spark + '</div><div class="dz-kf">' + o.chip + '<small>' + o.sub + '</small><button class="dz-go" aria-label="Open ' + o.label + '" onclick="goTo(\'' + o.go + '\')"><i class="fa-solid fa-arrow-up"></i></button></div></div>';
    };
    var kpis = '<div class="dz-kpis">' +
      kpi({ lime: 1, icon: 'arrow-trend-up', label: 'Open pipeline', go: 'pipeline', value: mny(sum(openD)), chip: chip(sum(oIn), sum(oPrev)), sub: openD.length + ' active deals', spark: spark(openD, function (d) { return d.created; }, function (d) { return num(d.amount); }, R, '#111') }) +
      kpi({ icon: 'trophy', label: 'Deals won', go: 'deals', value: String(wIn.length), chip: chip(wIn.length, wPrev.length), sub: 'vs. target', spark: spark(wonD, function (d) { return d.closing; }, function () { return 1; }, R, '#2e9e47') }) +
      kpi({ icon: 'user-group', label: 'New leads', go: 'leads', value: lIn.toLocaleString('en-KE'), chip: chip(lIn, lPrev), sub: leads.length + ' leads in total', spark: spark(leads, function (l) { return l.created; }, function () { return 1; }, R, '#2e9e47') }) +
      kpi({ icon: 'chart-line', label: 'Expected revenue', go: 'forecast', value: mny(exp), chip: chip(eIn, ePrev), sub: 'weighted by probability', spark: spark(openD, function (d) { return d.created; }, wt, R, '#2e9e47') }) + '</div>';

    /* ---- Revenue won ---- */
    var monthlyT = Number(S_().monthlyTarget || 0), months = Math.max(1, R.n / 30), tgt = monthlyT ? monthlyT * months : 0;
    window.__dzTgt = tgt;
    var TL = timeline(revD, openD, R, T), mode = UI.rev, wTot = sum(rIn), wPT = sum(rPrev);
    var rev = '<section class="dz-card rev"><header class="dz-ch"><div><h3>Revenue won</h3><p><b class="dz-big">' + mny(wTot) + '</b> ' + chip(wTot, wPT) + ' <small>vs. prev period</small></p></div><div class="dz-seg" role="group" aria-label="Chart mode"><button class="' + (mode === 'monthly' ? 'on' : '') + '" onclick="dzRev(\'monthly\')">Monthly</button><button class="' + (mode === 'cum' ? 'on' : '') + '" onclick="dzRev(\'cum\')">Cumulative</button></div></header>' +
      '<div class="dz-legend"><span><i class="l cur"></i>This period</span><span><i class="l prev"></i>Previous</span>' + (tgt ? '<span><i class="l tgt"></i>Target</span>' : '<span class="dz-hint" onclick="goTo(\'targets\')" role="button" tabindex="0">Set a monthly target to see the target line</span>') + (TL.future ? '<span><i class="l fc"></i>Forecast cone</span>' : '') + (fromBooks ? '<span class="dz-src">Books invoices less credit notes</span>' : '') + '</div>' +
      '<div class="dz-chartwrap">' + revChart2(TL, R, tgt, mode) + '<div class="dz-tt" id="dzTip"></div></div></section>';

    /* ---- Pipeline by stage ---- */
    var qualD = openD.filter(function (d) { return d.stage !== 'Proposal' && d.stage !== 'Negotiation'; }), propD = openD.filter(function (d) { return d.stage === 'Proposal'; }), negD = openD.filter(function (d) { return d.stage === 'Negotiation'; });
    var leadsOpen = leads.filter(function (l) { return l.status !== 'Converted'; }), convL = leads.length - leadsOpen.length;
    var atOrAfter = [leadsOpen.length + qualD.length + propD.length + negD.length + wonD.length, qualD.length + propD.length + negD.length + wonD.length, propD.length + negD.length + wonD.length, negD.length + wonD.length, wonD.length];
    var ages = function (a) { return a.length ? Math.round(avg(a.map(function (d) { return dealAge(d, T); }))) : null; };
    var stg = [
      { n: 'Lead', v: leadsOpen.length, m: 0, age: leadsOpen.length ? Math.round(avg(leadsOpen.map(function (l) { return Math.max(0, daysBetween(l.created || T, T)); }))) : null },
      { n: 'Qualification', v: qualD.length, m: sum(qualD), age: ages(qualD) },
      { n: 'Proposal', v: propD.length, m: sum(propD), age: ages(propD) },
      { n: 'Negotiation', v: negD.length, m: sum(negD), age: ages(negD) },
      { n: 'Won', v: wonD.length, m: sum(wonD), age: cyc ? Math.round(cyc) : null, won: 1 }
    ];
    var smax = Math.max.apply(null, stg.map(function (x) { return x.v; }).concat([1]));
    var stRows = stg.map(function (x, i) {
      var convp = i < 4 && atOrAfter[i] ? Math.round(atOrAfter[i + 1] / atOrAfter[i] * 100) : null;
      var pill = x.won ? (x.age != null ? 'avg ' + x.age + ' days to close' : '—') : ((convp != null ? convp + '% conv.' : '— conv.') + ' · ' + (x.age != null ? 'avg ' + x.age + (x.age === 1 ? ' day' : ' days') : '—'));
      return '<div class="dz-sr"><div class="dz-st"><span>' + x.n + '</span><b>' + x.v + (x.m ? '<small>' + fm(x.m) + '</small>' : '') + '</b></div><div class="dz-bar"><i style="width:' + (x.v ? Math.max(6, Math.round(x.v / smax * 100)) : 0) + '%"></i><em class="pill">' + pill + '</em></div></div>';
    }).join('');
    var l2w = atOrAfter[0] ? Math.round(wonD.length / atOrAfter[0] * 1000) / 10 : 0, convR = leads.length ? Math.round(convL / leads.length * 100) : 0;
    var stages = '<section class="dz-card dark stg"><header class="dz-ch"><div><h3>Pipeline by stage</h3><p>' + openD.length + ' open deals · ' + fm(sum(openD)) + '</p></div><button class="dz-go" aria-label="Open pipeline" onclick="goTo(\'pipeline\')"><i class="fa-solid fa-arrow-up"></i></button></header><div class="dz-stg">' + stRows + '</div><div class="dz-conv"><span>Overall Lead-to-Won Velocity: <b>' + l2w + '%</b>' + (cyc ? ' (Avg. ' + Math.round(cyc) + ' days)' : '') + '</span><small>Conversion: ' + convR + '% (' + convL + ' of ' + leads.length + ' leads)</small></div></section>';

    /* ---- Deals (tabs) ---- */
    var soon = openD.filter(function (d) { return d.closing && d.closing >= T && daysBetween(T, d.closing) <= 14; }).sort(function (a, b) { return a.closing.localeCompare(b.closing); });
    var sets = { risk: risky.sort(function (a, b) { return num(b.d.amount) - num(a.d.amount); }).map(function (x) { return { d: x.d, r: x.r }; }), top: openD.slice().sort(function (a, b) { return num(b.amount) - num(a.amount); }).map(function (d) { return { d: d, r: riskOf(d, T) }; }), soon: soon.map(function (d) { return { d: d, r: riskOf(d, T) }; }) };
    var dTabs = [['risk', 'At Risk'], ['top', 'Top Value'], ['soon', 'Closing Soon']];
    var dRows = sets[UI.deals].slice(0, 4).map(function (x) {
      var d = x.d, k = contactOf(d), fl = x.r[0], pr = num(d.probability), nm_ = String(d.name || '?');
      var act = function (ic, href, lbl, fn) { return '<a class="dz-ia" ' + (href ? 'href="' + href + '"' : 'href="#" onclick="' + fn + ';return false"') + ' aria-label="' + lbl + '" title="' + lbl + '"><i class="fa-solid fa-' + ic + '"></i></a>'; };
      return '<div class="dz-deal"><div class="dz-dm" ' + rb('goTo(\'deal-detail\',{type:\'deal\',id:\'' + E(d.id) + '\'})') + '>' + ring(pr) + '<span class="dz-letter">' + E(nm_.charAt(0).toUpperCase()) + '</span><div class="dz-rm"><b>' + E(nm_) + '</b><small>' + E(d.stage || 'Open') + (fl ? ' <span class="dz-flag ' + fl.lv + '"><i class="fa-solid fa-triangle-exclamation"></i> ' + E(fl.t) + '</span>' : '') + '</small></div></div><div class="dz-da"><b>' + fm(d.amount) + '</b><span>' + act('phone', k.phone ? 'tel:' + E(k.phone) : '', 'Call', 'goTo(\'deal-detail\',{type:\'deal\',id:\'' + E(d.id) + '\'})') + act('envelope', k.email ? 'mailto:' + E(k.email) : '', 'Email', 'goTo(\'deal-detail\',{type:\'deal\',id:\'' + E(d.id) + '\'})') + (canDeal ? act('pen-to-square', '', 'Edit deal', 'openDealForm(\'' + E(d.id) + '\')') : '') + '</span></div></div>';
    }).join('') || '<div class="dz-empty">' + (UI.deals === 'risk' ? 'No deals at risk. Nice work.' : 'No deals to show.') + '</div>';
    var dealsCard = '<section class="dz-card"><header class="dz-ch"><div><h3>Deals</h3></div><button class="dz-go" aria-label="Open deals" onclick="goTo(\'deals\')"><i class="fa-solid fa-arrow-up"></i></button></header><div class="dz-tabs" role="tablist">' + dTabs.map(function (t) { return '<button role="tab" aria-selected="' + (UI.deals === t[0]) + '" class="' + (UI.deals === t[0] ? 'on' : '') + '" onclick="dzTab(\'deals\',\'' + t[0] + '\')">' + t[1] + (t[0] === 'risk' ? ' (' + sets.risk.length + ')' : '') + '</button>'; }).join('') + '</div>' + dRows + '</section>';

    /* ---- Activity & follow-ups (tabs) ---- */
    var fu = openA.filter(function (a) { return !a.due || a.due >= T; }).map(function (a) { return { d: a.due, t: a.title, k: a.kind, who: a.owner, go: a.kind === 'Call' ? 'calls' : a.kind === 'Meeting' ? 'meetings' : 'tasks' }; });
    leads.filter(function (l) { return l.nextFollowup && l.nextFollowup >= T && l.status !== 'Converted'; }).forEach(function (l) { fu.push({ d: l.nextFollowup, t: 'Follow up: ' + (l.company || l.name), k: 'Lead', who: l.owner, go: 'leads' }); });
    fu.sort(function (a, b) { return String(a.d || '9999').localeCompare(String(b.d || '9999')); });
    var ov = overdueA.map(function (a) { return { d: a.due, t: a.title, k: a.kind, who: a.owner, go: a.kind === 'Call' ? 'calls' : a.kind === 'Meeting' ? 'meetings' : 'tasks', over: 1 }; }).sort(function (a, b) { return a.d.localeCompare(b.d); });
    var rc = acts.filter(function (a) { return a.done || (a.due && a.due < T); }).slice().sort(function (a, b) { return String(b.due || '').localeCompare(String(a.due || '')); }).slice(0, 8).map(function (a) { return { d: a.due, t: a.title, k: a.kind, who: a.owner, go: 'tasks', done: !!a.done }; });
    var aSets = { up: fu, rec: rc, over: ov }, aTabs = [['up', 'Upcoming (' + fu.length + ')'], ['rec', 'Recent'], ['over', 'Overdue (' + ov.length + ')']];
    var aRows = aSets[UI.act].slice(0, 4).map(function (f, i) {
      var cls = f.over ? 'red' : (f.d === T ? 'green' : i === 1 ? 'amber' : 'green');
      var dueTxt = f.over ? 'Due ' + when(f.d) : when(f.d);
      return '<div class="dz-act" ' + rb('goTo(\'' + f.go + '\')') + '><i class="dz-dotc ' + cls + '"></i><div class="dz-rm"><b>' + (f.over ? '<span class="rd">Overdue:</span> ' : '') + E(f.t) + '</b><small>' + (f.d ? dueTxt + (UI.act === 'up' && f.who ? ' · Assignee: ' + E(f.who) : f.who ? ' · ' + E(f.who) : '') : (f.who ? E(f.who) : '')) + '</small></div></div>';
    }).join('') || '<div class="dz-empty">' + (UI.act === 'up' ? 'Nothing scheduled. Log a task or set a lead follow-up date.' : UI.act === 'over' ? 'Nothing overdue.' : 'No recent activity yet.') + '</div>';
    var actBtns = canAct ? '<div class="dz-qrow"><button class="dz-btn sm" onclick="openActivityForm(\'Call\')"><i class="fa-solid fa-plus"></i> Log Call</button><button class="dz-btn sm" onclick="openActivityForm(\'Task\')"><i class="fa-solid fa-plus"></i> Task</button><button class="dz-btn sm" onclick="openActivityForm(\'Email\')"><i class="fa-solid fa-plus"></i> Email</button></div>' : '';
    var actCard = '<section class="dz-card"><header class="dz-ch"><div><h3>Activity &amp; Follow-ups</h3></div><button class="dz-go" aria-label="Open tasks" onclick="goTo(\'tasks\')"><i class="fa-solid fa-arrow-up"></i></button></header><div class="dz-tabs" role="tablist">' + aTabs.map(function (t) { return '<button role="tab" aria-selected="' + (UI.act === t[0]) + '" class="' + (UI.act === t[0] ? 'on' : '') + '" onclick="dzTab(\'act\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>' + actBtns + aRows + '</section>';

    /* ---- Quota & forecasting ---- */
    var qTarget = tgt, qGot = wTot, qPct = qTarget ? Math.round(qGot / qTarget * 1000) / 10 : 0, vel = pct(wTot, wPT);
    var qLabel = P.key === 'fy' || P.key === 'lfy' ? 'FY' : (P.key === 'qtr' || P.key === 'lqtr') ? 'Quarter' : P.key === 'month' || P.key === 'lmonth' ? 'Monthly' : 'Period';
    var circ = 2 * Math.PI * 34, dash = Math.min(100, qPct) / 100 * circ;
    var worst = risky.filter(function (x) { return x.d; }).sort(function (a, b) { return num(b.d.amount) - num(a.d.amount); })[0], insight, action = '', actFn = '';
    if (worst) { var w = worst.d, ag = dealAge(w, T); insight = '<b>' + E(w.name) + '</b> ' + (ag >= 14 ? 'is stale (' + ag + 'd). ' : 'needs attention (' + E(worst.r[0].t.toLowerCase()) + '). ') + 'Schedule a follow-up to secure ' + E(fm(w.amount)) + '.'; action = 'Apply Action: Draft Follow-up'; actFn = 'dzDraft(\'' + E(w.id) + '\')'; }
    else if (overdueA.length) { insight = 'You have <b>' + overdueA.length + '</b> overdue ' + (overdueA.length === 1 ? 'activity' : 'activities') + '. Clearing them keeps your SLA at 100%.'; action = 'Review overdue'; actFn = 'dzTab(\'act\',\'over\')'; }
    else if (qTarget && qPct < 100) { insight = 'You need <b>' + E(fm(qTarget - qGot)) + '</b> more to reach target. Weighted pipeline is <b>' + E(fm(exp)) + '</b>.'; action = 'Open forecast'; actFn = 'goTo(\'forecast\')'; }
    else { insight = 'Pipeline looks healthy. Keep adding follow-ups for new leads to maintain momentum.'; action = 'Review leads'; actFn = 'goTo(\'leads\')'; }
    var quota = '<section class="dz-card"><header class="dz-ch"><div><h3>Quota &amp; Forecasting</h3><p>' + (qTarget ? qLabel + ' target' : 'No target set') + '</p></div><button class="dz-go" aria-label="Open targets" onclick="goTo(\'targets\')"><i class="fa-solid fa-arrow-up"></i></button></header>' +
      '<div class="dz-quota"><svg viewBox="0 0 80 80" class="dz-qr" aria-hidden="true"><circle cx="40" cy="40" r="34" class="bg"/><circle cx="40" cy="40" r="34" class="fg" stroke-dasharray="' + dash.toFixed(1) + ' ' + circ.toFixed(1) + '" transform="rotate(-90 40 40)"/></svg><div>' + (qTarget ? '<b class="dz-qp">' + qPct + '% Reached</b><small>' + fm(qGot) + ' / ' + fm(qTarget) + ' Target</small>' : '<b class="dz-qp">—</b><small>Set a monthly target in Settings or Sales Targets</small><button class="dz-btn sm" onclick="goTo(\'targets\')">Set target</button>') + '</div></div>' +
      '<div class="dz-trio"><div><small>Win Rate</small><b>' + winRate + '%</b></div><div><small>Avg Cycle</small><b>' + (cyc ? Math.round(cyc) + ' Days' : '—') + '</b></div><div><small>Revenue Velocity</small><b>' + (vel === null ? '—' : (vel > 0 ? '+' : '') + vel + '%') + '</b></div></div>' +
      '<div class="dz-insight"><i class="fa-solid fa-lightbulb"></i><div><small>Acacia AI Insight</small><p>' + insight + '</p></div></div>' + (action ? '<button class="dz-apply" onclick="' + actFn + '">' + E(action) + '</button>' : '') + '</section>';

    /* ---- Team ---- */
    var people = owners(deals.concat(revD), leads).map(function (o) {
      var a = sum(revD.filter(function (d) { return d.owner === o && inR(d.closing, R.s, R.e); })), b = sum(revD.filter(function (d) { return d.owner === o && inR(d.closing, R.ps, R.pe); }));
      return { o: o, a: a, b: b };
    }).sort(function (x, y) { return y.a - x.a; }).slice(0, 5);
    var pmax = Math.max.apply(null, people.map(function (p) { return p.a; }).concat([1]));
    var team = card('Salesperson performance', fromBooks ? 'Books revenue in this period' : 'Revenue won in this period', ['reports', 'View reports'], people.length ? people.map(function (p) {
      return '<div class="dz-row"><span class="dz-av">' + E(initials(p.o)) + '</span><div class="dz-rm"><b>' + E(p.o) + '</b><div class="dz-bar sm"><i style="width:' + Math.round(p.a / pmax * 100) + '%"></i></div></div><div class="dz-rr"><b>' + fm(p.a) + '</b>' + chip(p.a, p.b) + '</div></div>';
    }).join('') : '<div class="dz-empty">Add deals with owners to see the team leaderboard.</div>');

    /* ---- header ---- */
    var rateSet = usdRate() > 0;
    var pills = '<select class="dz-sel" id="dxSel" aria-label="Period" onchange="dxP(this.value)">' + PERIODS.map(function (x) { return '<option value="' + x[0] + '"' + (P.key === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
      '<span class="dz-dates"><input type="date" id="dxFrom" aria-label="From date" value="' + R.s + '" onchange="dxC()"><span>to</span><input type="date" id="dxTo" aria-label="To date" value="' + R.e + '" onchange="dxC()"></span>';
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    c.innerHTML = '<div class="dz"><div class="dz-head"><div class="dz-hl"><div class="dz-eye"><i></i>' + E(dstr) + ' · ' + openD.length + ' live deals</div><h1>' + greet + ', <em>' + E(first) + '</em></h1><p>' + E(co) + ' pipeline · Executive Dashboard</p></div>' +
      '<div class="dz-hr"><div class="dz-range" role="group" aria-label="Period">' + pills + '</div>' +
      '<div class="dz-tools"><button class="dz-search" onclick="openPalette()" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i><span>Search or Cmd+K</span></button><button class="dz-btn" onclick="dzCur()" title="' + (rateSet ? 'Show amounts in ' + (P.usd ? cur() : 'USD') : 'Set the KES to USD rate') + '"><span class="' + (!P.usd ? 'dz-cc on' : 'dz-cc') + '">' + E(cur()) + '</span> / <span class="' + (P.usd ? 'dz-cc on' : 'dz-cc') + '">USD</span></button><button class="dz-btn" onclick="exportCSV(\'deals\')"><i class="fa-solid fa-download"></i> Export</button>' + (canDeal ? '<button class="dz-btn lime" onclick="openDealForm()"><i class="fa-solid fa-plus"></i> New deal</button>' : '') + '<button class="dz-btn ink" onclick="dxAI()"><i class="fa-solid fa-wand-magic-sparkles"></i> Ask Acacia AI</button><span class="dz-theme" role="group" aria-label="Theme"><button class="' + (!dark ? 'on' : '') + '" aria-label="Light theme" onclick="dzTheme(false)"><i class="fa-solid fa-sun"></i></button><button class="' + (dark ? 'on' : '') + '" aria-label="Dark theme" onclick="dzTheme(true)"><i class="fa-solid fa-moon"></i></button></span></div></div></div>' +
      strip + kpis + '<div class="dz-g a">' + rev + stages + '</div><div class="dz-g b">' + dealsCard + actCard + quota + '</div><div class="dz-g c">' + team + '</div></div>';
    wireChart(TL);
  }

  window.dxP = function (k) { if (k === 'custom') { var r = range(); P.from = r.s; P.to = r.e; } else { P.from = P.to = ''; } P.key = k; renderView(); };
  window.dxC = function () { var f = (document.getElementById('dxFrom') || {}).value || '', t = (document.getElementById('dxTo') || {}).value || ''; if (f && t && f <= t) { P.key = 'custom'; P.from = f; P.to = t; renderView(); } };
  window.dzRev = function (m) { UI.rev = m; renderView(); };
  window.dzTab = function (w, v) { UI[w] = v; renderView(); };
  window.dzTheme = function (wantDark) { var isDark = document.documentElement.getAttribute('data-theme') === 'dark'; if (isDark !== wantDark) toggleTheme(); renderView(); };
  window.dzCur = function () {
    if (P.usd) { P.usd = false; renderView(); return; }
    if (!usdRate()) {
      var v = prompt('How many ' + cur() + ' make 1 USD? (saved in Settings, change it any time)', ''), n = parseFloat(String(v || '').replace(/,/g, ''));
      if (!(n > 0)) return; S_().usdRate = n; try { save(); } catch (e) {}
    }
    P.usd = true; renderView();
  };
  window.dzDraft = function (id) {
    var d = (DB.deals || []).find(function (x) { return x.id === id; }); if (!d) return;
    try { if (!canManage('activities')) { toast('You do not have permission to add tasks.'); return; } } catch (e) {}
    var due = addDays(todayS(), 1), title = 'Follow up: ' + d.name;
    if ((DB.activities || []).some(function (a) { return !a.done && a.related === id && a.title === title; })) { toast('A follow-up task for this deal already exists.'); return; }
    DB.activities.push({ id: (typeof uid === 'function' ? uid('act') : 'act_' + Date.now()), kind: 'Task', title: title, related: id, relatedType: 'deal', due: due, owner: d.owner || (CURRENT_USER && CURRENT_USER.name) || '', done: false });
    save(); toast('Follow-up task created for tomorrow.'); renderView();
  };
  window.renderDashboard = renderDash;

  /* ---------- Acacia AI Sales Assistant (answers from this company's CRM data) ---------- */
  function answer(q) {
    q = String(q || '').toLowerCase(); var T = todayS(), deals = sc(DB.deals), leads = sc(DB.leads), acts = sc(DB.activities), openD = deals.filter(open), wonD = deals.filter(won);
    var list = function (a) { return a.length ? a.map(function (x) { return '• ' + x; }).join('<br>') : 'Nothing to show.'; };
    if (/overdue|late|missed/.test(q)) { var o = acts.filter(function (a) { return !a.done && a.due && a.due < T; }); return 'You have <b>' + o.length + '</b> overdue activities.<br>' + list(o.slice(0, 6).map(function (a) { return E(a.title) + ' (' + E(a.owner || '') + ', ' + when(a.due) + ')'; })); }
    if (/attention|risk|stuck|stale|close soon|closing/.test(q)) { var r = openD.filter(function (d) { return d.closing && d.closing <= iso(new Date(Date.now() + 14 * 864e5)); }).sort(function (a, b) { return num(b.amount) - num(a.amount); }); return r.length + ' open deals are past or within 14 days of their closing date:<br>' + list(r.slice(0, 6).map(function (d) { return E(d.name) + ' — ' + short(d.amount) + ' (' + E(d.stage) + ', ' + when(d.closing) + ')'; })); }
    if (/top|biggest|largest|best deal/.test(q)) { return 'Largest open deals:<br>' + list(openD.slice().sort(function (a, b) { return num(b.amount) - num(a.amount); }).slice(0, 5).map(function (d) { return E(d.name) + ' — ' + short(d.amount) + ' (' + E(d.stage) + ', ' + num(d.probability) + '%)'; })); }
    if (/who|sales ?person|leader|perform|rep\b|team/.test(q)) { var m = {}; ((booksRev() || { records: wonD.map(function (d) { return { owner: d.owner, amount: d.amount }; }) }).records).forEach(function (d) { m[d.owner || 'Unassigned'] = (m[d.owner || 'Unassigned'] || 0) + num(d.amount); }); var e = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }); return e.length ? 'Revenue by person:<br>' + list(e.slice(0, 5).map(function (k) { return E(k) + ' — ' + short(m[k]); })) : 'No won deals recorded yet.'; }
    if (/forecast|expected|pipeline|revenue/.test(q)) { var ex = openD.reduce(function (s, d) { return s + num(d.amount) * num(d.probability) / 100; }, 0), pv = openD.reduce(function (s, d) { return s + num(d.amount); }, 0); return 'Open pipeline is <b>' + short(pv) + '</b> across ' + openD.length + ' deals; probability-weighted expected revenue is <b>' + short(ex) + '</b>.'; }
    if (/convert|conversion|win rate/.test(q)) { var cv = leads.filter(function (l) { return l.status === 'Converted'; }).length, cl = wonD.length + deals.filter(function (d) { return d.stage === 'Closed Lost'; }).length; return 'Lead conversion: <b>' + (leads.length ? Math.round(cv / leads.length * 100) : 0) + '%</b> (' + cv + ' of ' + leads.length + '). Deal win rate: <b>' + (cl ? Math.round(wonD.length / cl * 100) : 0) + '%</b> of closed deals.'; }
    if (/lead/.test(q)) { var nw = leads.filter(function (l) { return l.status === 'New'; }); return 'You have <b>' + leads.length + '</b> leads, <b>' + nw.length + '</b> still marked New. Hottest by score:<br>' + list(leads.slice().sort(function (a, b) { return num(b.score) - num(a.score); }).slice(0, 4).map(function (l) { return E(l.name) + (l.company ? ' — ' + E(l.company) : '') + ' (score ' + num(l.score) + ')'; })); }
    if (/today|follow|next|plan/.test(q)) { var td = acts.filter(function (a) { return !a.done && a.due && a.due <= T; }); return 'Due today or earlier: <b>' + td.length + '</b>.<br>' + list(td.slice(0, 6).map(function (a) { return E(a.title) + ' (' + when(a.due) + ')'; })); }
    return 'I can answer from your CRM data. Try: <i>overdue follow-ups</i>, <i>deals at risk</i>, <i>top deals</i>, <i>who is leading</i>, <i>forecast</i>, <i>conversion rate</i> or <i>new leads</i>.';
  }
  window.dxAI = function () {
    var p = document.getElementById('dxAiPanel'); if (p) { p.classList.toggle('open'); return; }
    p = document.createElement('div'); p.id = 'dxAiPanel'; p.className = 'open';
    p.innerHTML = '<div class="dx-aih"><b><i class="fa-solid fa-robot"></i> Acacia AI</b><button onclick="document.getElementById(\'dxAiPanel\').classList.remove(\'open\')">&times;</button></div><div class="dx-aim" id="dxAiMsgs"><div class="m b">Hi! Ask me about your leads, deals, follow-ups or team. I answer from your own CRM data.</div></div><div class="dx-aiq">' + ['Overdue follow-ups', 'Deals at risk', 'Top deals', 'Who is leading?', 'Forecast'].map(function (s) { return '<button onclick="dxAsk(\'' + s + '\')">' + s + '</button>'; }).join('') + '</div><div class="dx-aif"><input id="dxAiIn" placeholder="Ask about your CRM..." onkeydown="if(event.key===\'Enter\')dxAsk()"><button onclick="dxAsk()"><i class="fa-solid fa-paper-plane"></i></button></div>';
    document.body.appendChild(p);
  };
  window.dxAsk = function (q) {
    var i = document.getElementById('dxAiIn'), m = document.getElementById('dxAiMsgs'); if (!m) return; q = q || (i && i.value.trim()); if (!q) return; if (i) i.value = '';
    m.insertAdjacentHTML('beforeend', '<div class="m u">' + E(q) + '</div><div class="m b">' + answer(q) + '</div>'); m.scrollTop = m.scrollHeight;
  };

  /* ---------- sidebar: icons, Quick Actions, AI shortcut ---------- */
  function side() {
    var nl = document.getElementById('navlist'), sb = document.getElementById('sidebar'); if (!nl || !sb) return;
    var map = {}; NAV.forEach(function (s) { s.items.forEach(function (i) { map[i.label] = i.id; }); });
    nl.querySelectorAll('.navitem').forEach(function (n) {
      var dot = n.querySelector('.dot'); if (!dot) return;
      var id = map[n.textContent.trim()], ic = document.createElement('i'); ic.className = 'fa-solid fa-' + (ICON[id] || 'circle') + ' dx-ni'; dot.replaceWith(ic);
    });
    if (document.getElementById('dxQuick')) return;
    var q = [['leads', 'New Lead', 'openLeadForm()', 'user-plus'], ['contacts', 'New Contact', 'openContactForm()', 'address-book'], ['deals', 'New Deal', 'openDealForm()', 'handshake'], ['activities', 'New Task', "openActivityForm('Task')", 'list-check']].filter(function (x) { try { return canManage(x[0]); } catch (e) { return true; } });
    var d = document.createElement('div'); d.id = 'dxQuick';
    d.innerHTML = '<button class="dx-sai" onclick="dxAI()"><i class="fa-solid fa-wand-magic-sparkles"></i><span><b>Acacia AI</b><small>Ask anything about your CRM</small></span></button>' + (q.length ? '<div class="dx-qh">Quick Actions</div>' + q.map(function (x) { return '<button class="dx-qb" onclick="' + x[2] + '"><i class="fa-solid fa-' + x[3] + '"></i>' + x[1] + '</button>'; }).join('') : '');
    sb.appendChild(d);
  }
  var _rn = renderNav; renderNav = function () { _rn.apply(this, arguments); try { side(); } catch (e) { console.warn('[acacia-dashboard] nav', e); } };
  try { var gs = document.getElementById('globalSearch'); if (gs) gs.placeholder = 'Search customers, deals or activities...'; if (typeof CURRENT_USER !== 'undefined' && CURRENT_USER) renderNav(); } catch (e) {}

  /* ---------- styles ---------- */
  var css = '' +
    ':root{--dz-lime:#c8f135;--dz-lime2:#b4e61d;--dz-ink:#111312;--dz-mut:#6d716a;--dz-card:#fff;--dz-bd:#e6e6e1;--dz-bg:#f3f3f0;--dz-chip:#f1f1ed}' +
    'html[data-theme=dark]{--dz-ink:#f1f3ec;--dz-mut:#9ba293;--dz-card:#1b2520;--dz-bd:#2c3a33;--dz-bg:#121b17;--dz-chip:#26332c}' +
    '#content:has(.dz){background:var(--dz-bg)}' +
    '.dz{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--dz-ink);max-width:1500px;margin:0 auto}.dz *{box-sizing:border-box}.dz h1,.dz h2,.dz h3,.dz p,.dz b,.dz small,.dz span,.dz button,.dz input,.dz div{font-family:inherit}.dz button{cursor:pointer}.dz-head h1 em{font-family:"Instrument Serif",Georgia,serif}' +
    '.dz-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:4px 0 22px}' +
    '.dz-eye{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--dz-mut);margin-bottom:10px}.dz-eye i{width:7px;height:7px;border-radius:50%;background:#2fb344;box-shadow:0 0 0 3px rgba(47,179,68,.2)}' +
    '.dz-head h1{margin:0;font-size:clamp(30px,4.2vw,46px);font-weight:600;letter-spacing:-.035em;line-height:1.05}.dz-head h1 em{font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.01em;font-size:1.08em}' +
    '.dz-head p{margin:10px 0 0;font-size:14px;color:var(--dz-mut)}' +
    '.dz-hr{display:flex;align-items:center;gap:10px;flex-wrap:wrap}' +
    '.dz-range{display:flex;align-items:center;gap:2px}.dz-range button{border:0;background:transparent;color:var(--dz-mut);font-size:12.5px;font-weight:600;padding:8px 13px;border-radius:999px;transition:background .15s,color .15s}.dz-range button:hover{color:var(--dz-ink)}.dz-range button.on{background:var(--dz-ink);color:var(--dz-card)}' +
    '.dz-btn{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--dz-bd);background:var(--dz-card);color:var(--dz-ink);font-size:13px;font-weight:600;padding:10px 16px;border-radius:999px;transition:filter .15s,transform .15s}.dz-btn:hover{filter:brightness(.97)}.dz-btn.lime{background:var(--dz-lime);border-color:var(--dz-lime);color:#111312}.dz-btn.lime:hover{background:var(--dz-lime2);filter:none}' +
    '.dz-sel{border:1px solid var(--dz-bd);background:var(--dz-card);color:var(--dz-ink);font-size:13px;font-weight:600;padding:9px 34px 9px 14px;border-radius:999px;cursor:pointer;max-width:100%}.dz-dates{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--dz-mut);margin-left:8px}.dz-dates input{padding:7px 10px;border:1px solid var(--dz-bd);border-radius:10px;background:var(--dz-card);color:var(--dz-ink)}' +
    '.dz-cust{display:flex;gap:8px;align-items:center;margin:-10px 0 18px;font-size:13px;color:var(--dz-mut)}.dz-cust input{padding:7px 10px;border:1px solid var(--dz-bd);border-radius:10px;background:var(--dz-card);color:var(--dz-ink)}' +
    '.dz-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}' +
    '.dz-kpi,.dz-card{background:var(--dz-card);border:1px solid var(--dz-bd);border-radius:24px;min-width:0}' +
    '.dz-kpi{position:relative;overflow:hidden;padding:18px 20px 16px;min-height:170px;display:flex;flex-direction:column}' +
    '.dz-kpi.lime{background:linear-gradient(150deg,#d9fa56,#bdea22);border-color:transparent;color:#111312}' +
    '.dz-kh{display:flex;align-items:center;gap:10px}.dz-ic{width:34px;height:34px;border-radius:50%;background:var(--dz-chip);display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex:none}.dz-kpi.lime .dz-ic{background:#111312;color:var(--dz-lime)}' +
    '.dz-kl{font-size:13px;font-weight:500;color:var(--dz-mut);flex:1}.dz-kpi.lime .dz-kl{color:rgba(17,19,18,.7)}' +
    '.dz-go{width:30px;height:30px;border-radius:50%;border:0;background:var(--dz-chip);color:var(--dz-ink);display:inline-flex;align-items:center;justify-content:center;font-size:12px;flex:none;transition:transform .15s}.dz-go i{transform:rotate(45deg)}.dz-go:hover{transform:scale(1.08)}.dz-kpi.lime .dz-go{background:rgba(17,19,18,.1);color:#111312}' +
    '.dz-kv{font-size:clamp(21px,2vw,29px);font-weight:700;letter-spacing:-.035em;margin:18px 0 10px;line-height:1.05;position:relative;z-index:1}.dz-cu{font-size:.46em;font-weight:600;letter-spacing:0;margin-right:5px;opacity:.65;vertical-align:.5em}' +
    '.dz-kf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:auto;position:relative;z-index:1}.dz-kf small{font-size:12px;color:var(--dz-mut)}.dz-kpi.lime .dz-kf small{color:rgba(17,19,18,.65)}.dz-kf small .dz-cu{font-size:1em;vertical-align:0;margin-right:3px}' +
    '.dz-spark{position:absolute;right:18px;top:60px;width:30%;height:34px;opacity:.28;pointer-events:none;z-index:0}' +
    '.dz-chip{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap}.dz-chip.up{background:#e3f6c5;color:#2c6b0f}.dz-chip.down{background:#fde5e2;color:#b4301f}.dz-chip.flat{background:var(--dz-chip);color:var(--dz-mut)}.dz-kpi.lime .dz-chip{background:rgba(17,19,18,.12);color:#111312}' +
    'html[data-theme=dark] .dz-chip.up{background:#26401a;color:#b6ea85}html[data-theme=dark] .dz-chip.down{background:#4a2420;color:#f1a79c}' +
    '.dz-g{display:grid;gap:16px;margin-top:16px}.dz-g.a{grid-template-columns:2fr 1fr}.dz-g.b{grid-template-columns:repeat(3,1fr)}.dz-g.c{grid-template-columns:1.2fr 1fr}.dz-g.d{grid-template-columns:1.1fr 1fr 1.2fr 1.2fr}' +
    '.dz-rank{width:26px;height:26px;border-radius:8px;background:var(--dz-chip);display:grid;place-items:center;font-size:11px;font-weight:700;flex:none}.dz-forecast-value{font-size:clamp(23px,2.5vw,32px);font-weight:750;letter-spacing:-.04em;margin:18px 0 6px}.dz-card.dz-forecast p{font-size:12px;color:var(--dz-mut);margin:0 0 18px}.dz-card.dz-forecast>small{display:block;margin-top:9px;color:var(--dz-mut);font-size:11px}.dz-tip{display:flex;align-items:center;gap:14px;background:linear-gradient(120deg,#effbdc,#f8fff0);border-color:#e4f5d2}.dz-tip h3{margin:0 0 6px;font-size:16px}.dz-tip p{font-size:12px;line-height:1.5;color:#5e6b55;margin:0}.dz-tip .dz-btn{margin-left:auto;flex:none}.dz-quick .dz-qa-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}.dz-qa-grid button{border:1px solid var(--dz-bd);border-radius:14px;background:var(--dz-chip);padding:13px 8px;display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--dz-ink);font-weight:600;font-size:12px}.dz-qa-grid button i{font-size:18px;color:#4e9a18}.dz-qa-grid button:hover{border-color:#9edb35;transform:translateY(-1px)}' +
    '.dz-card{padding:20px 22px}.dz-ch{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:14px}.dz-ch h3{margin:0;font-size:16px;font-weight:600;letter-spacing:-.01em}.dz-ch p{margin:5px 0 0;font-size:12.5px;color:var(--dz-mut);display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.dz-big{font-size:22px;font-weight:700;letter-spacing:-.03em;color:var(--dz-ink)}.dz-big .dz-cu{font-size:.55em}' +
    '.dz-src{display:block;margin-top:4px;font-size:12px;opacity:.7;font-weight:400}' +
    '.dz-key{display:inline-flex;align-items:center;gap:6px;font-size:12px;margin-left:6px}.dz-key i{width:14px;height:3px;border-radius:2px;background:var(--dz-ink);display:inline-block;margin-left:8px}.dz-key i:first-child{margin-left:0}.dz-key i.prev{background:repeating-linear-gradient(90deg,#b9bcb3 0 4px,transparent 4px 8px)}' +
    '.dz-chart{width:100%;height:auto;display:block}.dz-gl{stroke:var(--dz-bd)}.dz-ax{font-size:10.5px;fill:var(--dz-mut);font-family:Inter,system-ui,sans-serif}.dz-cur{stroke:var(--dz-ink)}.dz-prev{stroke:#b9bcb3}.dz-dot{stroke:var(--dz-ink)}' +
    '.dz-card.dark{background:#111413;border-color:#111413;color:#f4f5ef}.dz-card.dark .dz-ch p{color:#9da398}.dz-card.dark .dz-go{background:rgba(255,255,255,.12);color:#fff}' +
    'html[data-theme=dark] .dz-card.dark{background:#0b100e;border-color:#2c3a33}' +
    '.dz-stg{display:flex;flex-direction:column;gap:14px}.dz-st{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;margin-bottom:6px;color:#c9cdc2}.dz-st b{color:#fff;font-size:14px;font-weight:600}.dz-st small{font-weight:400;font-size:11.5px;color:#9da398;margin-left:8px}' +
    '.dz-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden}.dz-bar i{display:block;height:100%;border-radius:99px;background:var(--dz-lime)}.dz-bar.sm{height:6px;margin-top:7px;background:var(--dz-chip)}.dz-bar.sm i{background:var(--dz-ink)}' +
    '.dz-conv{display:flex;align-items:baseline;gap:10px;margin-top:20px;padding-top:16px;border-top:1px solid rgba(255,255,255,.12);font-size:13px;color:#c9cdc2}.dz-conv b{font-size:24px;font-weight:700;color:var(--dz-lime);letter-spacing:-.03em}.dz-conv small{margin-left:auto;font-size:12px;color:#9da398}' +
    '.dz-row{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--dz-bd);min-width:0}.dz-ch+.dz-row{border-top:0;padding-top:0}.dz-row[role=button]{cursor:pointer;border-radius:10px}.dz-row[role=button]:hover{background:var(--dz-chip)}' +
    '.dz-ri{width:36px;height:36px;border-radius:50%;background:var(--dz-chip);display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex:none}' +
    '.dz-rm{flex:1;min-width:0}.dz-rm b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dz-rm small{display:block;font-size:12px;color:var(--dz-mut);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dz-rr{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none}.dz-rr b{font-size:13px;font-weight:700}' +
    '.dz-date{width:44px;height:44px;border-radius:12px;background:var(--dz-chip);text-align:center;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}.dz-date small{font-size:10px;font-weight:600;color:var(--dz-mut);text-transform:uppercase;letter-spacing:.05em}.dz-date b{font-size:17px;font-weight:700}' +
    '.dz-av{width:38px;height:38px;border-radius:50%;background:var(--dz-lime);color:#111312;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none}' +
    '.dz-tag,.dz-card .dx-pill{font-size:11.5px;padding:3px 10px;border-radius:999px;font-weight:600;white-space:nowrap}.dz-tag{background:#e3f6c5;color:#2c6b0f}.dz-tag.kCall,.dz-tag.kEmail,.dz-tag.soon{background:#e3f0fd;color:#1565c0}.dz-tag.kTask{background:#fff1d6;color:#9a5b00}.dz-tag.over{background:#fde5e2;color:#b4301f}.dz-tag.today{background:#fff1d6;color:#9a5b00}' +
    '.dz-card .dx-pill.p{background:#fff1d6;color:#9a5b00}.dz-card .dx-pill.n{background:#efe4f8;color:#7b3fa0}.dz-card .dx-pill.q{background:#e3f0fd;color:#1565c0}.dz-card .dx-pill.w{background:#e3f6c5;color:#2c6b0f}.dz-card .dx-pill.l{background:#fde5e2;color:#b4301f}' +
    'html[data-theme=dark] .dz-tag,html[data-theme=dark] .dz-card .dx-pill{filter:brightness(.92)}' +
    '.dz-empty{color:var(--dz-mut);font-size:13px;padding:10px 0}' +
    '.dz-ai{display:flex;align-items:center;gap:16px}.dz-ai>div{flex:1;min-width:0}.dz-ai h3{margin:0 0 6px;font-size:18px;font-weight:600;letter-spacing:-.02em}.dz-ai p{margin:0;font-size:13px;line-height:1.5;color:var(--dz-mut)}.dz-bot{width:56px;height:56px;border-radius:18px;background:var(--dz-ink);color:var(--dz-lime);font-size:22px;display:flex;align-items:center;justify-content:center;flex:none}' +
    '.dz :focus-visible{outline:2px solid var(--dz-ink);outline-offset:2px}html[data-theme=dark] .dz :focus-visible{outline-color:var(--dz-lime)}' +
    '@media(max-width:1180px){.dz-kpis{grid-template-columns:repeat(2,1fr)}.dz-g.b{grid-template-columns:1fr 1fr}.dz-g.b>:last-child{grid-column:1/-1}.dz-g.d{grid-template-columns:1fr 1fr}.dz-g.d>:nth-child(3){grid-column:1/-1}}' +
    '@media(max-width:1000px){.dz-g.a,.dz-g.c{grid-template-columns:1fr}.dz-g.d{grid-template-columns:1fr 1fr}}' +
    '@media(max-width:720px){.dz-kpis,.dz-g.b,.dz-g.d{grid-template-columns:1fr}.dz-g.d>:nth-child(3){grid-column:auto}.dz-tip{align-items:flex-start;flex-wrap:wrap}.dz-tip .dz-btn{margin-left:0;width:100%;justify-content:center}.dz-hr{width:100%}.dz-range{width:100%;flex-wrap:wrap;gap:8px}.dz-dates{margin-left:0;flex-wrap:wrap}.dz-card{padding:16px}.dz-ai{flex-wrap:wrap}.dz-btn.lime[onclick^=dxAI]{width:100%;justify-content:center}.dz-spark{position:absolute;right:18px;top:60px;width:30%;height:34px;opacity:.28;pointer-events:none;z-index:0}}' +
    '.dx-ni{width:18px;text-align:center;font-size:14px;opacity:.9}#navlist .navitem.active{background:rgba(255,255,255,.14);border-radius:8px;margin:0 8px;padding-left:12px;border-left-color:transparent}#navlist .navitem{padding-left:12px;margin:0 8px;border-radius:8px;border-left-color:transparent}' +
    '#dxQuick{padding:6px 12px 18px}.dx-sai{width:100%;display:flex;gap:10px;align-items:center;text-align:left;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:inherit;border-radius:10px;padding:10px 12px;margin-bottom:10px}.dx-sai i{font-size:18px;color:#7be39a}.dx-sai b{display:block;font-size:13px}.dx-sai small{display:block;font-size:11px;opacity:.75}' +
    '.dx-qh{background:var(--dg,#1b7f3a);color:#fff;font-weight:700;font-size:13px;padding:8px 12px;border-radius:8px 8px 0 0}.dx-qb{display:flex;width:100%;gap:8px;align-items:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-top:0;color:inherit;padding:8px 12px;font-size:13px;text-align:left}.dx-qb:last-child{border-radius:0 0 8px 8px}.dx-qb:hover{background:rgba(255,255,255,.16)}' +
    '#dxAiPanel{position:fixed;right:18px;bottom:18px;width:340px;max-width:calc(100vw - 24px);height:440px;max-height:calc(100vh - 90px);background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.28);z-index:9500;display:none;flex-direction:column;overflow:hidden}#dxAiPanel.open{display:flex}' +
    '.dx-aih{background:#1b7f3a;color:#fff;padding:11px 14px;display:flex;justify-content:space-between;align-items:center}.dx-aih button{background:none;border:0;color:#fff;font-size:20px;line-height:1}.dx-aim{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}.dx-aim .m{max-width:88%;padding:8px 11px;border-radius:12px;font-size:13px;line-height:1.45}.dx-aim .b{background:var(--paper-2);align-self:flex-start}.dx-aim .u{background:#1b7f3a;color:#fff;align-self:flex-end}' +
    '.dx-aiq{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px}.dx-aiq button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:14px;font-size:12px;padding:4px 10px}.dx-aif{display:flex;gap:6px;padding:10px;border-top:1px solid var(--line)}.dx-aif input{flex:1;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}.dx-aif button{background:#1b7f3a;color:#fff;border:0;border-radius:8px;padding:0 14px}';

  /* ---------- executive dashboard v3 styles ---------- */
  var css2 = '.dz-head{margin:4px 0 14px}.dz-head h1,.dz-head h1 em{font-family:"Playfair Display",Georgia,serif}.dz-head h1{font-weight:500;letter-spacing:-.02em}.dz-head h1 em{font-weight:500;font-size:1em}' +
    '.dz-hr{flex-direction:column;align-items:flex-end;gap:12px}.dz-tools{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap}' +
    '.dz-search{display:inline-flex;align-items:center;gap:9px;min-width:210px;border:1px solid var(--dz-bd);background:var(--dz-card);color:var(--dz-mut);font-size:13px;padding:10px 16px;border-radius:999px;text-align:left}' +
    '.dz-btn.ink{background:var(--dz-ink);border-color:var(--dz-ink);color:var(--dz-card)}.dz-btn.sm{padding:7px 13px;font-size:12.5px}.dz-cc{color:var(--dz-mut);font-weight:500}.dz-cc.on{color:var(--dz-ink);font-weight:700}' +
    '.dz-theme{display:inline-flex;gap:2px;padding:3px;border-radius:999px;border:1px solid var(--dz-bd);background:var(--dz-card)}.dz-theme button{border:0;background:transparent;width:30px;height:30px;border-radius:50%;color:var(--dz-mut)}.dz-theme button.on{background:var(--dz-ink);color:var(--dz-card)}' +
    '.dz-strip{display:flex;align-items:center;gap:14px;flex-wrap:wrap;border:1px solid var(--dz-bd);background:var(--dz-card);border-radius:14px;padding:10px 18px;font-size:12.5px;color:var(--dz-mut);margin-bottom:16px}.dz-strip b{color:var(--dz-ink);font-weight:600}.dz-strip i{width:1px;height:14px;background:var(--dz-bd)}.dz-strip .h-ok{color:#2e9e47}.dz-strip .h-md{color:#c98600}.dz-strip .h-hi{color:#d4472f}' +
    '.dz-kpi{min-height:150px}.dz-kmid{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:14px 0 12px}.dz-kmid .dz-kv{margin:0}.dz-kmid{min-width:0}.dz-kmid .dz-kv{min-width:0;white-space:nowrap}.dz-kmid .dz-spark{position:static;flex:0 1 36%;min-width:56px;width:36%;height:40px;opacity:1}' +
    '.dz-kf{margin-top:auto}.dz-kf .dz-go{margin-left:auto}.dz-kpi.lime .dz-ic{background:#111312;color:var(--dz-lime)}' +
    '.dz-g.a{grid-template-columns:2fr 1fr}.dz-g.b{grid-template-columns:1fr 1fr 1fr}.dz-g.c{grid-template-columns:1fr}' +
    '.dz-seg{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:var(--dz-chip)}.dz-seg button{border:0;background:transparent;color:var(--dz-mut);font-size:12px;font-weight:600;padding:6px 13px;border-radius:999px}.dz-seg button.on{background:var(--dz-card);color:var(--dz-ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
    '.dz-legend{display:flex;gap:16px;flex-wrap:wrap;justify-content:flex-end;font-size:12px;color:var(--dz-mut);margin:-6px 0 6px}.dz-legend span{display:inline-flex;align-items:center;gap:6px}.dz-legend .l{width:18px;height:0;border-top:2.5px solid var(--dz-ink);display:inline-block}.dz-legend .l.prev{border-top:2px dashed #b9bcb3}.dz-legend .l.tgt{border-top:2px dashed #7d8076}.dz-legend .l.fc{border-top:2px dashed #2e9e47}.dz-hint{cursor:pointer;text-decoration:underline}' +
    '.dz-chartwrap{position:relative}.dz-tgt{stroke:#7d8076;stroke-width:1.2;stroke-dasharray:5 4}.dz-tl{font-size:11px;fill:var(--dz-ink);font-weight:600;font-family:Inter,system-ui,sans-serif}.dz-cone{fill:rgba(200,241,53,.12)}.dz-fc{stroke:#2e9e47}.dz-vl{stroke:var(--dz-bd);stroke-width:1}.dz-chart{cursor:pointer}' +
    '.dz-tt{position:absolute;display:none;width:210px;background:var(--dz-card);border:1px solid var(--dz-bd);border-radius:12px;padding:10px 12px;box-shadow:0 10px 28px rgba(0,0,0,.14);font-size:12px;pointer-events:none;z-index:3}.dz-tt.on{display:block}.dz-tt b{display:block;font-size:12.5px;margin-bottom:4px}.dz-tt span{display:block;color:var(--dz-mut);line-height:1.5}.dz-tt em{display:block;margin-top:4px;color:var(--dz-mut);font-style:normal;font-size:11px}' +
    '.dz-card.stg .dz-sr{margin-bottom:2px}.dz-st{margin-bottom:6px}.dz-card.dark .dz-bar{position:relative;height:9px;overflow:visible;background:rgba(255,255,255,.1)}.dz-card.dark .dz-bar i{display:block;height:100%;border-radius:99px}' +
    '.dz-bar .pill{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#161a18;color:#dfe3d8;border:1px solid rgba(255,255,255,.18);border-radius:999px;font-style:normal;font-size:10.5px;padding:1px 9px;white-space:nowrap}' +
    '.dz-card.dark .dz-conv{display:block;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px 14px;background:rgba(255,255,255,.04);font-size:12px}.dz-conv b{font-size:12px;color:#fff;letter-spacing:0}.dz-conv small{display:block;margin:4px 0 0;font-size:11.5px}' +
    '.dz-stg{gap:16px}' +
    '.dz-tabs{display:flex;gap:4px;border-bottom:1px solid var(--dz-bd);margin:-4px 0 12px}.dz-tabs button{border:0;background:transparent;color:var(--dz-mut);font-size:12.5px;font-weight:600;padding:7px 10px;border-bottom:2px solid transparent;margin-bottom:-1px}.dz-tabs button.on{color:var(--dz-ink);border-bottom-color:var(--dz-ink)}' +
    '.dz-deal{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--dz-bd)}.dz-tabs+.dz-deal{border-top:0}.dz-dm{display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer}.dz-da{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex:none}.dz-da b{font-size:13px;font-weight:700}.dz-da span{display:inline-flex;gap:10px}' +
    '.dz-ia{color:var(--dz-mut);font-size:13px;text-decoration:none}.dz-ia:hover{color:var(--dz-ink)}' +
    '.dz-ring{--p:50;--c:#2e9e47;width:38px;height:38px;border-radius:50%;flex:none;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--p)*1%),var(--dz-chip) 0)}.dz-ring b{width:29px;height:29px;border-radius:50%;background:var(--dz-card);display:grid;place-items:center;font-size:9.5px;font-weight:700}' +
    '.dz-letter{width:26px;height:26px;border-radius:50%;background:var(--dz-chip);display:grid;place-items:center;font-size:12px;font-weight:700;flex:none}' +
    '.dz-dm .dz-rm small{overflow:visible;white-space:normal}.dz-flag{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:600;padding:1px 7px;border-radius:6px;margin-left:4px}.dz-flag.md{background:#fff1d6;color:#9a5b00}.dz-flag.hi{background:#fde5e2;color:#b4301f}' +
    '.dz-qrow{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.dz-act{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--dz-bd);cursor:pointer}.dz-dotc{width:8px;height:8px;border-radius:50%;margin-top:6px;flex:none}.dz-dotc.green{background:#2fb344}.dz-dotc.amber{background:#e0a100}.dz-dotc.red{background:#d4472f}.dz-act .rd{color:#d4472f;font-weight:700}.dz-act .dz-rm b{white-space:normal}' +
    '.dz-quota{display:flex;align-items:center;gap:16px;margin-bottom:14px}.dz-qr{width:84px;height:84px;flex:none}.dz-qr circle{fill:none;stroke-width:9}.dz-qr .bg{stroke:var(--dz-chip)}.dz-qr .fg{stroke:#8cc63f;stroke-linecap:round}.dz-qp{display:block;font-size:19px;font-weight:700;letter-spacing:-.02em}.dz-quota small{display:block;color:var(--dz-mut);font-size:12px;margin-top:3px}.dz-quota .dz-btn{margin-top:8px}' +
    '.dz-trio{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;border-top:1px solid var(--dz-bd);border-bottom:1px solid var(--dz-bd);padding:12px 0;margin-bottom:14px}.dz-trio small{display:block;color:var(--dz-mut);font-size:11px}.dz-trio b{font-size:15px;font-weight:700}' +
    '.dz-insight{display:flex;gap:10px;background:#f1fbd9;border:1px solid #d9efa8;border-radius:14px;padding:12px 14px;color:#33401c}.dz-insight i{color:#7aa11c;margin-top:2px}.dz-insight small{display:block;font-size:11px;font-weight:600;color:#5d7a1f;margin-bottom:2px}.dz-insight p{margin:0;font-size:12.5px;line-height:1.45}html[data-theme=dark] .dz-insight{background:#26331a;border-color:#3b4d27;color:#d7e8b4}' +
    '.dz-apply{margin-top:10px;width:100%;border:0;border-radius:10px;background:#111312;color:#fff;font-size:12.5px;font-weight:600;padding:10px 12px}html[data-theme=dark] .dz-apply{background:var(--dz-lime);color:#111312}' +
    '@media(max-width:1180px){.dz-g.a,.dz-g.b{grid-template-columns:1fr}.dz-hr{align-items:flex-start;width:100%}.dz-tools{justify-content:flex-start}}' +
    '@media(max-width:720px){.dz-chartwrap{overflow-x:auto}.dz-chart{min-width:560px}.dz-tt{position:static!important;width:auto;margin-top:8px}.dz-strip{gap:8px 12px}.dz-strip i{display:none}.dz-search{min-width:0;flex:1}.dz-kmid .dz-spark{width:40%}.dz-trio{grid-template-columns:1fr 1fr 1fr}}';
  if (!document.getElementById('dzFonts')) { var fl_ = document.createElement('link'); fl_.id = 'dzFonts'; fl_.rel = 'stylesheet'; fl_.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;1,500&display=swap'; document.head.appendChild(fl_); }
  var st = document.createElement('style'); st.id = 'dxStyle'; st.textContent = css + css2; document.head.appendChild(st);
})();
