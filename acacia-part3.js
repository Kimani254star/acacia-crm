/* ===== acacia-brand.js ===== */
/* acacia-brand.js — gives the Acacia apps the same logo and user avatar as Acacia Books.
 *  LOGO   : the sidebar shows acaciabooks-logo.png (same file/name Books, Inventory and Plans use) above the app name.
 *           If the PNG is missing from the app folder nothing changes (the old text/icon stays).
 *  AVATAR : click your avatar to choose a photo (square-cropped to 256px JPEG, exactly like Books). It is saved in this browser
 *           and in the same Supabase table Books uses (app_user_avatars, per company + user), so the photo you set in Books
 *           shows in every app and the other way round. No SQL needed - Books already created the table.
 * Used by Sell, CRM, Expenses, Projects and Payroll vol 2 (same file). Needs acaciabooks-logo.png next to index.html. */
(function (w) {
  'use strict';
  var URL_ = 'https://xglsampckermarjpczdf.supabase.co';
  var KEY_ = 'sb_publishable_x-dPR7pzhvJgag9soW0I8w_yfKTmi6A';
  var H = { apikey: KEY_, Authorization: 'Bearer ' + KEY_, 'Content-Type': 'application/json' };
  var TABLE = 'app_user_avatars', SIZE = 256, MAX_FILE = 10 * 1024 * 1024, EVERY = 60000;
  var LOGO_SRC = 'acaciabooks-logo.png';
  var d = document;
  var low = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
  var enc = encodeURIComponent;
  function $(id) { return d.getElementById(id); }
  function rawSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  /* ---------------------------------------------------------------- LOGO */
  var css = d.createElement('style');
  css.textContent =
    '.acx-brand-logo{display:block;width:96px;max-width:70%;height:auto;margin:0 auto 10px;object-fit:contain}' +
    '.acx-logo-ok .mark svg,.acx-logo-ok .mark .leaf,.acx-logo-ok>svg,.acx-logo-ok .brand>svg{display:none!important}' +
    '.acx-logo-ok.acx-hide-mark .mark,.acx-logo-ok.acx-hide-mark .brand-mark{display:none!important}' +
    '.acx-photo{background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important;' +
    'background-color:transparent!important;color:transparent!important;text-shadow:none!important}' +
    '.acx-avatar-click{cursor:pointer}' +
    '#acxProjAvatar{width:34px;height:34px;border-radius:50%;background:#D9A441;color:#1c2b1c;display:flex;align-items:center;' +
    'justify-content:center;font-size:12px;font-weight:700;flex-shrink:0}';
  (d.head || d.documentElement).appendChild(css);

  function brandBox() {
    return d.querySelector('#sidebar .brandbar') || d.querySelector('.sidebar .brand') || d.querySelector('#sidebar .brand');
  }
  function addLogo() {
    var box = brandBox();
    if (!box || box.querySelector('.acx-brand-logo')) return !!box;
    var img = new Image();
    img.className = 'acx-brand-logo';
    img.id = 'sidebarLogo';
    img.alt = 'Acacia';
    img.onload = function () {
      box.classList.add('acx-logo-ok');
      /* Projects / Expenses keep only the app name, so the generic word mark is hidden */
      if (box.querySelector('.brand-mark') || (box.querySelector('.mark') && box.querySelector('h1'))) box.classList.add('acx-hide-mark');
      box.insertBefore(img, box.firstChild);
    };
    img.onerror = function () { img.remove(); };
    img.src = LOGO_SRC;
    return true;
  }

  /* -------------------------------------------------------------- AVATAR */
  function curUser() {
    var u = null;
    try { u = CURRENT_USER; } catch (e) {}
    if (!u || !(u.email || u.name) || !u.companyId) return null;
    return u;
  }
  var ident = null;   /* { company, email, key, alt } for the signed-in user */
  var identFor = '';
  function keysFor(id) { return { img: '__userAvatar_' + id.key, at: '__userAvatarAt_' + id.key, dirty: '__userAvatarDirty_' + id.key }; }

  async function rest(path, opt) {
    var ctl = w.AbortController ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : null;
    try {
      var r = await fetch(URL_ + '/rest/v1/' + path, Object.assign({ headers: H, signal: ctl ? ctl.signal : undefined }, opt || {}));
      if (t) clearTimeout(t);
      return r;
    } catch (e) { if (t) clearTimeout(t); return null; }
  }

  /* Books keys the photo on username||email; the apps only know the email, so look the username up once */
  async function resolveIdent() {
    var u = curUser();
    if (!u) { ident = null; identFor = ''; return null; }
    var email = low(u.email), sig = u.companyId + '|' + email;
    if (ident && identFor === sig) return ident;
    var key = email || low(u.name);
    try {
      var r = await rest('app_accounts?select=username&login_id=eq.' + enc(email) + '&company_id=eq.' + enc(u.companyId));
      if (r && r.ok) { var rows = await r.json(); if (rows && rows[0] && rows[0].username) key = low(rows[0].username); }
    } catch (e) {}
    ident = { company: String(u.companyId), email: email, key: key, alt: email, name: u.name || u.email || key };
    identFor = sig;
    return ident;
  }

  function initialsOf(n) {
    var p = String(n || '?').trim().split(/\s+/);
    return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase();
  }

  /* Projects has no avatar in its UI: add one to the sidebar footer */
  function ensureProjectsAvatar() {
    if ($('userAvatar') || $('userBadge') || $('acxProjAvatar')) return;
    var foot = d.querySelector('.sidebar .foot');
    if (!foot || !$('sidebarUser')) return;
    var a = d.createElement('div');
    a.id = 'acxProjAvatar';
    foot.insertBefore(a, foot.firstChild);
  }
  function targets() {
    ensureProjectsAvatar();
    return ['userAvatar', 'userBadge', 'acxProjAvatar'].map($).filter(Boolean);
  }
  function show(src, id) {
    targets().forEach(function (el) {
      if (el.id === 'acxProjAvatar') el.textContent = initialsOf(id ? id.name : '?');
      el.classList.add('acx-avatar-click');
      el.title = 'Click to change your photo';
      if (src) {
        el.classList.add('acx-photo');
        el.style.setProperty('background-image', 'url("' + src + '")', 'important');
      } else {
        el.classList.remove('acx-photo');
        el.style.removeProperty('background-image');
      }
    });
  }

  async function push(id, dataUrl, at) {
    var k = keysFor(id);
    var r = await rest(TABLE + '?on_conflict=company_id,user_key', {
      method: 'POST',
      headers: Object.assign({}, H, { Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify([{ company_id: id.company, user_key: id.key, avatar: dataUrl, updated_at: at }])
    });
    if (r && r.ok) { try { localStorage.removeItem(k.dirty); } catch (e) {} return true; }
    rawSet(k.dirty, '1');
    return false;
  }

  var busy = false;
  async function sync() {
    var id = await resolveIdent();
    if (!id) { show('', null); return; }
    var k = keysFor(id);
    var localImg = localStorage.getItem(k.img) || '', localAt = localStorage.getItem(k.at) || '';
    show(localImg, id);
    if (busy) return;
    busy = true;
    try {
      var keys = id.key === id.alt ? '"' + id.key + '"' : '"' + id.key + '","' + id.alt + '"';
      var r = await rest(TABLE + '?select=avatar,updated_at,user_key&company_id=eq.' + enc(id.company) + '&user_key=in.(' + enc(keys) + ')');
      if (!r || !r.ok) return;
      var rows = (await r.json()) || [], row = null;
      rows.forEach(function (x) { if (x && x.avatar && (!row || new Date(x.updated_at) > new Date(row.updated_at))) row = x; });
      var cloudAt = row ? String(row.updated_at || '') : '';
      var cloudNewer = row && (!localImg || !localAt || new Date(cloudAt) > new Date(localAt));
      if (cloudNewer) {
        rawSet(k.img, row.avatar); rawSet(k.at, cloudAt);
        try { localStorage.removeItem(k.dirty); } catch (e) {}
        show(row.avatar, id);
      } else if (localImg && (!row || localStorage.getItem(k.dirty) || new Date(localAt) > new Date(cloudAt))) {
        var at = localAt || new Date().toISOString();
        rawSet(k.at, at);
        await push(id, localImg, at);
      }
    } catch (e) { /* offline: try again on the next tick */ }
    finally { busy = false; }
  }

  /* same crop/resize as Books: centre square, 256px, JPEG 0.85 */
  function shrink(file) {
    return new Promise(function (ok, bad) {
      var fr = new FileReader();
      fr.onerror = function () { bad(new Error('Could not read the file')); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { bad(new Error('That file is not a valid image')); };
        img.onload = function () {
          var s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = (img.height - s) / 2;
          var cv = d.createElement('canvas'); cv.width = cv.height = SIZE;
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, SIZE, SIZE);
          cx.drawImage(img, sx, sy, s, s, 0, 0, SIZE, SIZE);
          ok(cv.toDataURL('image/jpeg', 0.85));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  var picker = null;
  function openPicker() {
    if (!picker) {
      picker = d.createElement('input');
      picker.type = 'file'; picker.accept = 'image/*'; picker.style.display = 'none';
      picker.addEventListener('change', onPick);
      d.body.appendChild(picker);
    }
    picker.click();
  }
  async function onPick() {
    var f = picker.files && picker.files[0];
    if (!f) return;
    var id = await resolveIdent();
    if (!id) { alert('User not logged in — cannot save avatar.'); picker.value = ''; return; }
    if (!/^image\//.test(f.type)) { alert('Please choose an image file.'); picker.value = ''; return; }
    if (f.size > MAX_FILE) { alert('That image is too large. Choose one under 10 MB.'); picker.value = ''; return; }
    try {
      var data = await shrink(f), k = keysFor(id), at = new Date().toISOString();
      if (!rawSet(k.img, data)) { alert('Browser storage is full — could not save the photo.'); picker.value = ''; return; }
      rawSet(k.at, at);
      show(data, id);
      await push(id, data, at);
    } catch (err) { alert(err.message || 'Could not use that image.'); }
    picker.value = '';
  }

  /* avatar click = change photo (as in Books); stop it from also opening the user menu */
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('#userAvatar,#userBadge,#acxProjAvatar');
    if (!t || !curUser()) return;
    e.stopPropagation(); e.preventDefault();
    openPicker();
  }, true);

  /* ---------------------------------------------------------------- boot */
  var last = '';
  function tick() {
    addLogo();
    var u = curUser(), sig = u ? u.companyId + '|' + low(u.email) : '';
    if (sig !== last) { last = sig; ident = null; if (u) sync(); else show('', null); }
  }
  function boot() {
    tick();
    setInterval(function () { if (!d.hidden) tick(); }, 2000);
    setInterval(function () { if (!d.hidden) sync(); }, EVERY);
    d.addEventListener('visibilitychange', function () { if (!d.hidden) sync(); });
    w.addEventListener('focus', function () { sync(); });
    w.addEventListener('online', function () { sync(); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

;
/* ===== acacia-dashboard.js ===== */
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

;
/* ===== acacia-settings.js ===== */
/* acacia-settings.js - working Settings for Acacia CRM: General, Users & Access, Customization, Data Management (with Audit Log).
   Every option is saved in the company's CRM data (DB.settings) and applied to the live CRM: money/date formats, quote defaults,
   deal stages + default probabilities, role permissions, team/territory record visibility, pick-lists, tag library and the audit log. */
(function () {
  'use strict';
  if (window.__acxSettings) return; window.__acxSettings = true;

  var TAB = 'general', COLL = { leads: 'lead', accounts: 'account', contacts: 'contact', deals: 'deal', activities: 'activity', products: 'product', quotes: 'quote' };
  var CURS = { KES: 'KSh ', USD: '$', EUR: '€', GBP: '£', UGX: 'USh ', TZS: 'TSh ', ZAR: 'R', NGN: '₦' };
  var DSTAGE = [{ n: 'Qualification', p: 20 }, { n: 'Needs Analysis', p: 30 }, { n: 'Proposal', p: 50 }, { n: 'Negotiation', p: 70 }];
  var LISTS = [['leadSources', 'Lead Sources', ['Website', 'Google', 'Facebook', 'LinkedIn', 'Referral', 'Phone', 'Email', 'Exhibition', 'Advertisement', 'Existing Customer', 'Manual Entry']], ['accountTypes', 'Account Types', ['Prospect', 'Customer', 'Partner']], ['dealTypes', 'Deal Types', ['New Business', 'Upsell', 'Renewal']]];
  var MANAGE = [['leads', 'Leads'], ['accounts', 'Accounts'], ['contacts', 'Contacts'], ['deals', 'Deals'], ['products', 'Products'], ['quotes', 'Quotations'], ['activities', 'Tasks, calls & meetings'], ['settings', 'Settings']];
  var ROLES = ['Sales Manager', 'Salesperson', 'Marketing', 'Support', 'Viewer'];
  var ORIG = { nav: JSON.parse(JSON.stringify(ROLE_NAV)), manage: JSON.parse(JSON.stringify(ROLE_MANAGE)) };

  function S() { if (!DB.settings) DB.settings = {}; return DB.settings; }
  function X(s) { return esc(s); }
  function g(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function chk(id) { var e = document.getElementById(id); return !!(e && e.checked); }
  function canSet() { return canManage('settings'); }
  function done(msg) { save(); applyAll(); renderView(); toast(msg || 'Saved.'); }

  /* ---------- formats the whole CRM uses ---------- */
  window.acxCur = function () { try { return (S().cur && S().cur.code) || 'KES'; } catch (e) { return 'KES'; } };
  window.acxWeekStart = function () { try { var w = S().weekStart; return w === 0 || w === '0' ? 0 : 1; } catch (e) { return 1; } };
  window.acxMoney = function (n) {
    var c = (DB && DB.settings && DB.settings.cur) || {}, d = Number(c.decimals || 0), p = c.prefix == null ? 'KSh ' : c.prefix;
    var v = Number(n || 0).toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d });
    return c.after ? v + ' ' + String(p).trim() : p + v;
  };
  window.acxDate = function (iso) {
    var d = new Date(iso + 'T00:00:00'), f = (DB && DB.settings && DB.settings.dateFmt) || 'dmy_text', dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0');
    if (f === 'dmy') return dd + '/' + mm + '/' + d.getFullYear(); if (f === 'mdy') return mm + '/' + dd + '/' + d.getFullYear(); if (f === 'ymd') return d.getFullYear() + '-' + mm + '-' + dd;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  function stamp(ts) { var h12 = (S().timeFmt || '24') === '12'; return acxDate(ts.slice(0, 10)) + ' ' + new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: h12 }); }

  /* ---------- apply settings to the live CRM ---------- */
  function applyAll() {
    if (!DB) return;
    try {
      var st = (S().stages && S().stages.length ? S().stages : DSTAGE).map(function (x) { return x.n; }).concat(['Closed Won', 'Closed Lost']);
      PIPELINE_STAGES.length = 0; st.forEach(function (x) { PIPELINE_STAGES.push(x); });
      Object.keys(ORIG.nav).forEach(function (r) { ROLE_NAV[r] = ORIG.nav[r].slice(); }); Object.keys(ORIG.manage).forEach(function (r) { ROLE_MANAGE[r] = ORIG.manage[r].slice(); });
      var p = S().perms; if (p) { Object.keys(p.nav || {}).forEach(function (r) { ROLE_NAV[r] = p.nav[r].slice(); }); Object.keys(p.manage || {}).forEach(function (r) { ROLE_MANAGE[r] = p.manage[r].slice(); }); }
      var co = S().company || {}, tg = document.querySelector('.brandbar .tagline'); if (tg && co.name) tg.textContent = co.name;
    } catch (e) { console.warn('[acacia-settings] apply', e); }
  }
  var _rn = renderNav; renderNav = function () { applyAll(); _rn.apply(this, arguments); };

  var _nq = nextQuoteNumber; nextQuoteNumber = function () {
    var n = DB.settings.quoteSeq || 1; DB.settings.quoteSeq = n + 1; var pre = DB.settings.quotePrefix || 'QT';
    return pre + '-' + new Date().getFullYear() + '-' + String(n).padStart(4, '0');
  };
  var _uds = updateDealStage; updateDealStage = function (id, stage) {
    _uds(id, stage);
    try { var d = findDeal(id), m = (S().stages || DSTAGE).filter(function (x) { return x.n === stage; })[0]; if (d && m && d.stage === stage && Number(d.probability) !== Number(m.p)) { d.probability = Number(m.p); save(); renderView(); } } catch (e) {}
  };
  var _so = scopeOwn; scopeOwn = function (list) {
    if (currentRole() !== 'Salesperson' || !CURRENT_USER) return _so(list);
    var st = S(), us = companyUsers(), me = us.filter(function (u) { return u.email === CURRENT_USER.email; })[0] || {};
    var team = st.teamVisibility && me.team ? us.filter(function (u) { return u.team === me.team; }).map(function (u) { return u.name; }) : [CURRENT_USER.name];
    var regs = []; (st.territories || []).filter(function (t) { return me.territory && t.name === me.territory; }).forEach(function (t) { String(t.regions || '').split(',').forEach(function (r) { r = r.trim().toLowerCase(); if (r) regs.push(r); }); });
    return list.filter(function (r) { var loc = [r.county, r.address, r.city, r.country].join(' ').toLowerCase(); return team.indexOf(r.owner) >= 0 || regs.some(function (x) { return loc.indexOf(x) >= 0; }); });
  };
  var _pr = window.prompt, _tag = window.crmPlusTag;
  if (_tag) window.crmPlusTag = function (op, i) {
    var lib = (DB && S().tagLibrary) || [];
    if (op !== 'add' || !lib.length) return _tag(op, i);
    window.prompt = function (msg) { window.prompt = _pr; var r = (_pr('Pick a tag number, or type a new one:\n' + lib.map(function (t, k) { return (k + 1) + '. ' + t; }).join('\n'), '') || '').trim(); return /^\d+$/.test(r) && lib[+r - 1] ? lib[+r - 1] : r; };
    try { return _tag(op, i); } finally { window.prompt = _pr; }
  };
  var _rv = renderView; renderView = function () {
    _rv();
    try {
      var co = S().company || {};
      if (currentView === 'quote-detail' && (co.name || co.phone || co.email)) document.getElementById('content').insertAdjacentHTML('afterbegin', '<div class="panel" style="margin-bottom:12px"><b>' + X(co.name || '') + '</b><div style="font-size:12.5px;color:var(--ink-soft)">' + [co.address, co.phone, co.email, co.website, co.pin ? 'PIN ' + co.pin : ''].filter(Boolean).map(X).join(' · ') + '</div></div>');
    } catch (e) {}
  };

  /* ---------- audit log (records every create / change / delete on save) ---------- */
  var snap = null, snapDB = null;
  function nameOf(r) { return r.name || r.title || [r.first, r.last].filter(Boolean).join(' ') || r.number || r.id; }
  function take() { var s = {}; Object.keys(COLL).forEach(function (k) { s[k] = {}; (DB[k] || []).forEach(function (r) { s[k][r.id] = JSON.stringify(r); }); }); var o = JSON.parse(JSON.stringify(DB.settings || {})); delete o.quoteSeq; s._set = o; return s; }
  function sv(v) { v = typeof v === 'object' ? JSON.stringify(v) : String(v == null ? '' : v); return v.length > 24 ? v.slice(0, 22) + '…' : (v || '—'); }
  function log(out, act, mod, text) { out.push({ t: new Date().toISOString(), u: (CURRENT_USER && CURRENT_USER.name) || '', a: act, m: mod, x: text }); }
  var _save = save; save = function () {
    try {
      if (DB && CURRENT_USER) {
        if (snap && snapDB === DB) {
          var out = [];
          Object.keys(COLL).forEach(function (k) {
            var old = snap[k] || {}, cur = {}; (DB[k] || []).forEach(function (r) { cur[r.id] = r; });
            Object.keys(cur).forEach(function (id) {
              var n = JSON.stringify(cur[id]);
              if (!(id in old)) log(out, 'created', COLL[k], 'Created ' + COLL[k] + ': ' + nameOf(cur[id]));
              else if (old[id] !== n) { var o = JSON.parse(old[id]), ch = Object.keys(cur[id]).filter(function (f) { return JSON.stringify(o[f]) !== JSON.stringify(cur[id][f]); }); if (ch.length) log(out, 'updated', COLL[k], 'Updated ' + COLL[k] + ' ' + nameOf(cur[id]) + ': ' + ch.slice(0, 4).map(function (f) { return f + ' ' + sv(o[f]) + ' → ' + sv(cur[id][f]); }).join('; ')); }
            });
            Object.keys(old).forEach(function (id) { if (!(id in cur)) log(out, 'deleted', COLL[k], 'Deleted ' + COLL[k] + ': ' + nameOf(JSON.parse(old[id]))); });
          });
          var ns = JSON.parse(JSON.stringify(DB.settings || {})); delete ns.quoteSeq; var ch2 = Object.keys(ns).filter(function (k) { return JSON.stringify(ns[k]) !== JSON.stringify(snap._set[k]); });
          if (ch2.length) log(out, 'settings', 'settings', 'Settings changed: ' + ch2.join(', '));
          if (out.length) { DB.audit = (DB.audit || []).concat(out).slice(-500); }
        }
        snap = take(); snapDB = DB;
      }
    } catch (e) { console.warn('[acacia-settings] audit', e); }
    return _save.apply(this, arguments);
  };

  /* ---------- page ---------- */
  function tabs() {
    var t = [['general', 'General', canSet()], ['access', 'Users & Access', isAdmin()], ['custom', 'Customization', canSet()], ['data', 'Data Management', true]].filter(function (x) { return x[2]; });
    (window.sxExtraTabs || []).forEach(function (x) { if (x.show()) t.push([x.id, x.label, true]); });
    t.sort(function (p, q) { return (p[0] === 'data') - (q[0] === 'data'); });
    if (!t.some(function (x) { return x[0] === TAB; })) TAB = t[0][0];
    return '<div class="sx-tabs">' + t.map(function (x) { return '<button class="' + (TAB === x[0] ? 'on' : '') + '" onclick="sxTab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  window.sxTab = function (t) { TAB = t; renderView(); };
  function card(title, sub, body) { return '<div class="panel"><h3>' + title + '</h3>' + (sub ? '<div class="sub" style="margin:-4px 0 10px;color:var(--ink-soft);font-size:12.5px">' + sub + '</div>' : '') + body + '</div>'; }
  function fld(label, inner, full) { return '<div class="field' + (full ? ' full' : '') + '"><label>' + label + '</label>' + inner + '</div>'; }
  function inp(id, v, type, extra) { return '<input id="' + id + '" type="' + (type || 'text') + '" value="' + X(v == null ? '' : v) + '" ' + (extra || '') + '>'; }
  function sel(id, opts, cur) { return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + X(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + X(o[1]) + '</option>'; }).join('') + '</select>'; }

  window.renderSettings = function (c) {
    var h = tabs(), s = S();
    if (TAB === 'general') h += generalTab(s); else if (TAB === 'access') h += accessTab(s); else if (TAB === 'custom') h += customTab(s); else if (TAB === 'data') h += dataTab(s); else { var ex = (window.sxExtraTabs || []).filter(function (x) { return x.id === TAB; })[0]; h += ex ? ex.render() : dataTab(s); }
    c.innerHTML = '<div class="pageheader"><div><h1>Settings</h1><div class="sub">Everything here is saved to your CRM and applied straight away.</div></div></div>' + h;
  };

  function generalTab(s) {
    var co = s.company || {}, cu = s.cur || {}, code = s.cur ? s.cur.code : 'KES';
    return card('Company information', 'Shown on quotations and in the sidebar.', '<div class="formgrid">' + fld('Company name', inp('sx_cn', co.name || CURRENT_USER.company)) + fld('Phone', inp('sx_cp', co.phone)) + fld('Email', inp('sx_ce', co.email, 'email')) + fld('Website', inp('sx_cw', co.website)) + fld('Address', inp('sx_ca', co.address)) + fld('Tax PIN / VAT number', inp('sx_ct', co.pin)) + '</div><button class="btn btn-primary" onclick="sxCompany()">Save company</button>') +
      card('Currency & regional preferences', 'Changes every amount in the CRM.', '<div class="formgrid">' + fld('Currency', sel('sx_cur', Object.keys(CURS).map(function (k) { return [k, k + ' (' + CURS[k].trim() + ')']; }), code)) + fld('Decimal places', sel('sx_dec', [[0, '0'], [2, '2']], cu.decimals || 0)) + fld('Symbol position', sel('sx_pos', [['before', 'Before amount'], ['after', 'After amount']], cu.after ? 'after' : 'before')) + '</div><button class="btn btn-primary" onclick="sxCurrency()">Save currency</button> <span style="margin-left:8px;color:var(--ink-soft)">Preview: <b id="sxPrev">' + X(acxMoney(1234567)) + '</b></span>') +
      card('Date & time format', '', '<div class="formgrid">' + fld('Date format', sel('sx_df', [['dmy_text', '23 Nov 2026'], ['dmy', '23/11/2026'], ['mdy', '11/23/2026'], ['ymd', '2026-11-23']], s.dateFmt || 'dmy_text')) + fld('Time format', sel('sx_tf', [['24', '24-hour'], ['12', '12-hour']], s.timeFmt || '24')) + fld('Week starts on', sel('sx_ws', [[1, 'Monday'], [0, 'Sunday']], acxWeekStart())) + '</div><button class="btn btn-primary" onclick="sxFormats()">Save formats</button>') +
      card('Sales target & quotation defaults', '', '<div class="formgrid">' + fld('Default monthly sales target', inp('sx_mt', s.monthlyTarget || 0, 'number', 'min="0"')) + fld('Default VAT / tax rate (%)', inp('sx_tx', s.taxRate == null ? 16 : s.taxRate, 'number', 'min="0"')) + fld('Quote validity (days)', inp('sx_qv', s.quoteValidityDays || 30, 'number', 'min="1"')) + fld('Quote number prefix', inp('sx_qp', s.quotePrefix || 'QT')) + fld('Default quote terms', '<textarea id="sx_qt" rows="3">' + X(s.quoteTerms || 'Payment due within 30 days of acceptance.') + '</textarea>', true) + '</div><button class="btn btn-primary" onclick="sxQuote()">Save defaults</button>');
  }
  window.sxCompany = function () { S().company = { name: g('sx_cn'), phone: g('sx_cp'), email: g('sx_ce'), website: g('sx_cw'), address: g('sx_ca'), pin: g('sx_ct') }; done('Company details saved.'); };
  window.sxCurrency = function () { var k = g('sx_cur'); S().cur = { code: k, prefix: CURS[k], decimals: Number(g('sx_dec')), after: g('sx_pos') === 'after' }; done('Currency saved.'); };
  window.sxFormats = function () { var s = S(); s.dateFmt = g('sx_df'); s.timeFmt = g('sx_tf'); s.weekStart = Number(g('sx_ws')); done('Formats saved.'); };
  window.sxQuote = function () { var s = S(); s.monthlyTarget = Number(g('sx_mt') || 0); s.taxRate = Number(g('sx_tx') || 0); s.quoteValidityDays = Math.max(1, Number(g('sx_qv') || 30)); s.quotePrefix = (g('sx_qp') || 'QT').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'QT'; s.quoteTerms = g('sx_qt'); done('Defaults saved.'); };

  function accessTab(s) {
    var us = companyUsers(), teams = s.teams || [], terr = s.territories || [];
    var rows = us.map(function (u) { return '<tr><td>' + X(u.name) + '<small style="display:block;color:var(--ink-soft)">' + X(u.email) + '</small></td><td>' + (u.role === 'Administrator' ? 'Administrator' : '<select onchange="changeUserRole(\'' + X(u.email) + '\',this.value);setTimeout(renderView,50)">' + ['Administrator'].concat(ROLES).map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>') + '</td><td>' + sel('', [], '').replace('<select id=""', '<select onchange="sxUser(\'' + X(u.email) + '\',\'team\',this.value)"').replace('</select>', '<option value="">—</option>' + teams.map(function (t) { return '<option' + (t === u.team ? ' selected' : '') + '>' + X(t) + '</option>'; }).join('') + '</select>') + '</td><td>' + sel('', [], '').replace('<select id=""', '<select onchange="sxUser(\'' + X(u.email) + '\',\'territory\',this.value)"').replace('</select>', '<option value="">—</option>' + terr.map(function (t) { return '<option' + (t.name === u.territory ? ' selected' : '') + '>' + X(t.name) + '</option>'; }).join('') + '</select>') + '</td><td>' + (u.email === CURRENT_USER.email ? '' : '<button class="btn btn-sm btn-danger" onclick="removeUser(\'' + X(u.email) + '\')">Remove</button>') + '</td></tr>'; }).join('');
    var navIds = []; NAV.forEach(function (sec) { sec.items.forEach(function (i) { if (i.id !== 'users-roles') navIds.push([i.id, i.label]); }); });
    var head = '<tr><th>Permission</th>' + ROLES.map(function (r) { return '<th>' + r + '</th>'; }).join('') + '</tr>';
    var navRows = navIds.map(function (n) { return '<tr><td>Open ' + X(n[1]) + '</td>' + ROLES.map(function (r) { var l = ROLE_NAV[r]; return '<td><input type="checkbox" data-k="nav" data-r="' + r + '" data-v="' + n[0] + '"' + (!l || l.indexOf(n[0]) >= 0 ? ' checked' : '') + '></td>'; }).join('') + '</tr>'; }).join('');
    var manRows = MANAGE.map(function (m) { return '<tr><td>Create / edit ' + m[1] + '</td>' + ROLES.map(function (r) { var l = ROLE_MANAGE[r] || []; return '<td><input type="checkbox" data-k="manage" data-r="' + r + '" data-v="' + m[0] + '"' + (l.indexOf(m[0]) >= 0 ? ' checked' : '') + '></td>'; }).join('') + '</tr>'; }).join('');
    return card('Users', 'Roles, team and territory for each teammate.', '<div style="overflow-x:auto"><table class="sx-tbl"><thead><tr><th>User</th><th>Role</th><th>Team</th><th>Territory</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div><button class="btn btn-primary" style="margin-top:10px" onclick="openUserForm()">+ Add teammate</button>') +
      card('Roles, profiles & permissions', 'Tick what each role can open and edit. Administrator always has full access. Changes apply the next time that person opens a page.', '<div style="overflow-x:auto"><table class="sx-tbl sx-perm"><thead>' + head + '</thead><tbody>' + navRows + '<tr><td colspan="' + (ROLES.length + 1) + '"><b>Editing rights</b></td></tr>' + manRows + '</tbody></table></div><button class="btn btn-primary" style="margin-top:10px" onclick="sxPerms()">Save permissions</button> <button class="btn" onclick="sxPermsReset()">Reset to defaults</button>') +
      card('Teams', 'Group users into teams. With visibility on, salespeople also see records owned by their teammates.', chips(teams, 'sxDelTeam') + '<div class="sx-add">' + inp('sx_nt', '', 'text', 'placeholder="New team name"') + '<button class="btn btn-sm btn-primary" onclick="sxAddTeam()">Add team</button></div><label class="sx-chk"><input type="checkbox" id="sx_tv" ' + (s.teamVisibility ? 'checked' : '') + ' onchange="sxTeamVis()"> Salespeople can see their team\'s leads, accounts, contacts and deals</label>') +
      card('Territories', 'Regions a salesperson covers. A salesperson assigned a territory also sees records whose address or county matches one of its regions.', terr.map(function (t, i) { return '<div class="sx-chip">' + X(t.name) + ' <small>' + X(t.regions || '') + '</small><b onclick="sxDelTerr(' + i + ')">×</b></div>'; }).join('') + '<div class="sx-add">' + inp('sx_tn', '', 'text', 'placeholder="Territory name"') + inp('sx_tr', '', 'text', 'placeholder="Regions, comma separated (e.g. Nairobi, Kiambu)"') + '<button class="btn btn-sm btn-primary" onclick="sxAddTerr()">Add territory</button></div>');
  }
  function chips(list, fn) { return list.map(function (t, i) { return '<span class="sx-chip">' + X(t) + '<b onclick="' + fn + '(' + i + ')">×</b></span>'; }).join('') || '<div class="empty">None yet.</div>'; }
  window.sxUser = function (email, k, v) { var l = getUsers(); l.forEach(function (u) { if (u.email === email && u.companyId === CURRENT_USER.companyId) u[k] = v; }); saveUsers(l); toast('Saved.'); };
  window.sxPerms = function () {
    var p = { nav: {}, manage: {} }; ROLES.forEach(function (r) { p.nav[r] = []; p.manage[r] = []; });
    document.querySelectorAll('.sx-perm input[type=checkbox]').forEach(function (b) { if (b.checked) p[b.dataset.k][b.dataset.r].push(b.dataset.v); });
    ROLES.forEach(function (r) { ['myday', 'dashboard'].forEach(function (k) { if (p.nav[r].indexOf(k) < 0 && r !== 'Viewer') { /* keep Dashboard reachable */ if (k === 'dashboard') p.nav[r].push(k); } }); });
    S().perms = p; done('Permissions saved.');
  };
  window.sxPermsReset = function () { delete S().perms; done('Permissions reset to defaults.'); };
  window.sxAddTeam = function () { var v = g('sx_nt'); if (!v) return; var t = S().teams = S().teams || []; if (t.indexOf(v) < 0) t.push(v); done('Team added.'); };
  window.sxDelTeam = function (i) { var t = S().teams, n = t.splice(i, 1)[0], l = getUsers(); l.forEach(function (u) { if (u.companyId === CURRENT_USER.companyId && u.team === n) u.team = ''; }); saveUsers(l); done('Team removed.'); };
  window.sxTeamVis = function () { S().teamVisibility = chk('sx_tv'); done('Saved.'); };
  window.sxAddTerr = function () { var n = g('sx_tn'); if (!n) return; var t = S().territories = S().territories || []; t.push({ name: n, regions: g('sx_tr') }); done('Territory added.'); };
  window.sxDelTerr = function (i) { var t = S().territories, n = t.splice(i, 1)[0].name, l = getUsers(); l.forEach(function (u) { if (u.companyId === CURRENT_USER.companyId && u.territory === n) u.territory = ''; }); saveUsers(l); done('Territory removed.'); };

  function stageRow(n, p, orig) { return '<div class="sx-row" data-orig="' + X(orig || '') + '"><input class="sn" value="' + X(n) + '" placeholder="Stage name"><span>default probability</span><input class="sp" type="number" min="0" max="100" value="' + p + '"><span>%</span><button class="btn btn-sm" onclick="sxMove(this,-1)">↑</button><button class="btn btn-sm" onclick="sxMove(this,1)">↓</button><button class="btn btn-sm btn-danger" onclick="this.parentNode.remove()">✕</button></div>'; }
  function customTab(s) {
    var st = s.stages && s.stages.length ? s.stages : DSTAGE;
    var lists = LISTS.map(function (L) { var cust = crmCustGet(L[0]); return card(L[1], 'Appears in the matching drop-downs. Built-in values are fixed; your own can be removed.', L[2].map(function (v) { return '<span class="sx-chip fixed">' + X(v) + '</span>'; }).join('') + cust.map(function (v, i) { return '<span class="sx-chip">' + X(v) + '<b onclick="sxDelList(\'' + L[0] + '\',' + i + ')">×</b></span>'; }).join('') + '<div class="sx-add">' + inp('sx_l_' + L[0], '', 'text', 'placeholder="Add a value"') + '<button class="btn btn-sm btn-primary" onclick="sxAddList(\'' + L[0] + '\')">Add</button></div>'); }).join('');
    return card('Deal stages', 'Order, names and default win probability. Renaming moves existing deals; a stage that still has deals cannot be removed. Closed Won and Closed Lost are fixed.', '<div id="sxStages">' + st.map(function (x) { return stageRow(x.n, x.p, x.n); }).join('') + '</div><button class="btn btn-sm" onclick="document.getElementById(\'sxStages\').insertAdjacentHTML(\'beforeend\',sxRowHtml())">+ Add stage</button> <button class="btn btn-primary" onclick="sxStages()">Save stages</button>') + lists +
      card('Tags', 'Tag library offered when you tag a lead, account or deal.', chips(s.tagLibrary || [], 'sxDelTag') + '<div class="sx-add">' + inp('sx_ntag', '', 'text', 'placeholder="New tag"') + '<button class="btn btn-sm btn-primary" onclick="sxAddTag()">Add tag</button></div>');
  }
  window.sxRowHtml = function () { return stageRow('', 50, ''); };
  window.sxMove = function (b, d) { var r = b.parentNode; if (d < 0 && r.previousElementSibling) r.parentNode.insertBefore(r, r.previousElementSibling); if (d > 0 && r.nextElementSibling) r.parentNode.insertBefore(r.nextElementSibling, r); };
  window.sxStages = function () {
    var rows = Array.prototype.slice.call(document.querySelectorAll('#sxStages .sx-row')).map(function (r) { return { n: r.querySelector('.sn').value.trim(), p: Math.max(0, Math.min(100, Number(r.querySelector('.sp').value || 0))), o: r.dataset.orig }; });
    var names = rows.map(function (r) { return r.n.toLowerCase(); });
    if (!rows.length) return toast('Keep at least one open stage.');
    if (rows.some(function (r) { return !r.n || /^closed/i.test(r.n); })) return toast('Stage names are required and cannot start with "Closed".');
    if (names.some(function (n, i) { return names.indexOf(n) !== i; })) return toast('Stage names must be different.');
    var old = (S().stages && S().stages.length ? S().stages : DSTAGE).map(function (x) { return x.n; }), keep = rows.map(function (r) { return r.o; });
    var blocked = old.filter(function (o) { return keep.indexOf(o) < 0 && DB.deals.some(function (d) { return d.stage === o; }); });
    if (blocked.length) return toast('Move deals out of "' + blocked[0] + '" before removing it.');
    rows.forEach(function (r) { if (r.o && r.o !== r.n) DB.deals.forEach(function (d) { if (d.stage === r.o) d.stage = r.n; }); });
    S().stages = rows.map(function (r) { return { n: r.n, p: r.p }; }); done('Deal stages saved.');
  };
  window.sxAddList = function (k) { var v = g('sx_l_' + k); if (!v) return; var l = crmCustGet(k); if (l.some(function (x) { return x.toLowerCase() === v.toLowerCase(); })) return toast('Already in the list.'); l.push(v); localStorage.setItem(crmCustKey(k), JSON.stringify(l)); done('Added.'); };
  window.sxDelList = function (k, i) { var l = crmCustGet(k); l.splice(i, 1); localStorage.setItem(crmCustKey(k), JSON.stringify(l)); done('Removed.'); };
  window.sxAddTag = function () { var v = g('sx_ntag').slice(0, 24); if (!v) return; var t = S().tagLibrary = S().tagLibrary || []; if (t.indexOf(v) < 0) t.push(v); done('Tag added.'); };
  window.sxDelTag = function (i) { S().tagLibrary.splice(i, 1); done('Tag removed.'); };

  function dataTab(s) {
    var adm = isAdmin(), h = card('Import data', 'Bring in leads, accounts, contacts or products from CSV (templates included).', '<button class="btn btn-primary" onclick="openImport()">Import CSV</button>') +
      card('Export data', 'Download any table for Excel or Sheets.', '<div style="display:flex;gap:6px;flex-wrap:wrap">' + ['leads', 'accounts', 'contacts', 'deals', 'products', 'quotes', 'activities'].map(function (k) { return '<button class="btn btn-sm" onclick="exportCSV(\'' + k + '\')">' + k + '</button>'; }).join('') + '</div>') +
      card('Duplicate management', 'Find and merge duplicate leads, contacts and accounts.', '<button class="btn" onclick="goTo(\'dataquality\')">Open Data Quality</button>') +
      card('Backup & restore', 'A backup is one JSON file with every record and your settings.', '<button class="btn btn-primary" onclick="backupJSON()">Download backup</button> ' + (adm ? '<button class="btn" onclick="openRestore()">Restore backup</button> <button class="btn btn-danger" onclick="resetDemoData()">Clear all data</button>' : ''));
    if (adm || canSet()) h += auditCard();
    return h;
  }
  var AF = { act: '', q: '' };
  function auditCard() {
    var all = (DB.audit || []).slice().reverse(), l = all.filter(function (a) { return (!AF.act || a.a === AF.act) && (!AF.q || (a.x + ' ' + a.u).toLowerCase().indexOf(AF.q.toLowerCase()) >= 0); });
    return card('Audit log', 'Who created, changed or deleted what. Keeps the latest 500 entries.', '<div class="sx-add" style="margin-top:0">' + sel('sx_af', [['', 'All actions'], ['created', 'Created'], ['updated', 'Updated'], ['deleted', 'Deleted'], ['settings', 'Settings']], AF.act).replace('<select', '<select onchange="sxAudit()"') + '<input id="sx_aq" value="' + X(AF.q) + '" placeholder="Search user or record" onchange="sxAudit()"><button class="btn btn-sm" onclick="sxAuditCSV()">Export CSV</button>' + (isAdmin() ? '<button class="btn btn-sm btn-danger" onclick="sxAuditClear()">Clear log</button>' : '') + '</div>' +
      (l.length ? '<div style="overflow-x:auto"><table class="sx-tbl"><thead><tr><th>When</th><th>User</th><th>Action</th><th>Details</th></tr></thead><tbody>' + l.slice(0, 100).map(function (a) { return '<tr><td style="white-space:nowrap">' + X(stamp(a.t)) + '</td><td>' + X(a.u) + '</td><td><span class="sx-act ' + a.a + '">' + a.a + '</span></td><td>' + X(a.x) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (l.length > 100 ? '<div class="empty">Showing the latest 100 of ' + l.length + '. Export for everything.</div>' : '') : '<div class="empty">No activity recorded yet. Changes you make from now on appear here.</div>'));
  }
  window.sxAudit = function () { AF.act = g('sx_af'); AF.q = g('sx_aq'); renderView(); };
  window.sxAuditCSV = function () { var rows = [['When', 'User', 'Action', 'Module', 'Details']].concat((DB.audit || []).map(function (a) { return [a.t, a.u, a.a, a.m, a.x]; })); download('audit-log.csv', toCSV(rows), 'text/csv'); };
  window.sxAuditClear = function () { if (!confirm('Clear the whole audit log? This cannot be undone.')) return; DB.audit = []; _save(); renderView(); toast('Audit log cleared.'); };

  var css = '.sx-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;border-bottom:1px solid var(--line)}.sx-tabs button{border:0;background:transparent;color:var(--ink);padding:10px 16px;font-weight:600;border-bottom:3px solid transparent}.sx-tabs button.on{color:#1b7f3a;border-color:#1b7f3a}' +
    '.sx-tbl{width:100%;border-collapse:collapse;font-size:13px}.sx-tbl th,.sx-tbl td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}.sx-perm th:not(:first-child),.sx-perm td:not(:first-child){text-align:center}.sx-tbl select,.sx-add input,.sx-add select,.sx-row input{padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}' +
    '.sx-chip{display:inline-flex;align-items:center;gap:6px;background:#e6f4ea;color:#14532d;border-radius:14px;padding:4px 10px;margin:0 6px 6px 0;font-size:12.5px}.sx-chip.fixed{background:var(--paper-2);color:var(--ink-soft)}.sx-chip b{cursor:pointer;opacity:.7}.sx-chip small{opacity:.7}' +
    '.sx-add{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center}.sx-row{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}.sx-row .sn{flex:1;min-width:160px}.sx-row .sp{width:70px}.sx-chk{display:block;margin-top:10px;font-size:13px}' +
    '.sx-act{padding:2px 8px;border-radius:10px;font-size:11.5px;font-weight:600;background:#e3f0fd;color:#1565c0}.sx-act.created{background:#e6f4ea;color:#1b7f3a}.sx-act.deleted{background:#fde8e6;color:#c0392b}.sx-act.settings{background:#efe4f8;color:#7b3fa0}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  try { if (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && DB) renderNav(); } catch (e) {}
})();

;
/* ===== acacia-automation.js ===== */
/* acacia-automation.js - Settings > Automation and Settings > Custom Fields & Layouts.
   Automation: workflow rules (incl. deal-stage actions), automatic lead assignment, follow-up reminders, alert preferences and scheduled actions.
   Runs inside the CRM while it is open (there is no server): events are detected when data is saved, scheduled actions run at sign-in and every 15 minutes.
   Custom fields: extra fields per module on the forms and detail pages; Modules: switch optional pages off for the whole company. */
(function () {
  'use strict';
  if (window.__acxAuto) return; window.__acxAuto = true;

  var CFM = 'leads', MODS = [['leads', 'Leads'], ['accounts', 'Accounts'], ['contacts', 'Contacts'], ['deals', 'Deals']];
  var OPT = [['products', 'Products'], ['quotes', 'Quotations'], ['targets', 'Sales Targets'], ['forecast', 'Forecast'], ['calendar', 'Calendar'], ['calls', 'Calls'], ['meetings', 'Meetings'], ['reports', 'Reports'], ['analytics', 'Analytics'], ['lead-scoring', 'Lead Scoring'], ['lead-sources', 'Lead Sources']];
  var TRG = { lead_new: 'a new lead is created', lead_status: 'a lead\'s status becomes', deal_new: 'a new deal is created', deal_stage: 'a deal moves to stage', task_overdue: 'a task becomes overdue' };
  var ACT = { task: 'create a task', alert: 'send an alert', assign: 'assign the owner', tag: 'add a tag' };
  var LSTAT = ['New', 'Contacted', 'Qualified', 'Nurturing', 'Converted', 'Lost', 'Unqualified'];

  function S() { if (!DB.settings) DB.settings = {}; return DB.settings; }
  function A() { var s = S(); if (!s.automation) s.automation = { rules: [], assign: { mode: 'off', pool: [], next: 0 }, reminders: { on: true, days: 1, overdue: true, leads: true }, alerts: { lead: true, won: true, lost: true, desktop: false }, sched: { digest: true, stale: true, staleDays: 14, closing: true } }; return s.automation; }
  function X(s) { return esc(s); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function todayS() { return iso(new Date()); }
  function addD(n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
  function g(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function chk(id) { var e = document.getElementById(id); return !!(e && e.checked); }
  function commit(m) { save(); renderView(); toast(m || 'Saved.'); }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field'; }
  function card(t, sub, b) { return '<div class="panel"><h3>' + t + '</h3>' + (sub ? '<div style="margin:-4px 0 10px;color:var(--ink-soft);font-size:12.5px">' + sub + '</div>' : '') + b + '</div>'; }
  function inp(id, v, type, ex) { return '<input id="' + id + '" type="' + (type || 'text') + '" value="' + X(v == null ? '' : v) + '" ' + (ex || '') + '>'; }
  function sel(id, o, cur, ex) { return '<select id="' + id + '" ' + (ex || '') + '>' + o.map(function (x) { x = Array.isArray(x) ? x : [x, x]; return '<option value="' + X(x[0]) + '"' + (String(x[0]) === String(cur) ? ' selected' : '') + '>' + X(x[1]) + '</option>'; }).join('') + '</select>'; }

  /* ---------- alerts ---------- */
  function desktop(t) { try { if (A().alerts.desktop && window.Notification && Notification.permission === 'granted') new Notification('Acacia CRM', { body: t }); } catch (e) {} }
  function alertTxt(t) { DB.notifications = DB.notifications || []; DB.notifications.unshift({ id: uid('nt'), text: t, time: 'Just now', read: false }); desktop(t); try { setTimeout(renderNotifBadge, 0); } catch (e) {} }
  var _nt = notify; notify = function (text) {
    var al = A().alerts || {};
    if ((/^New lead created/.test(text) && al.lead === false) || (/Closed Won/.test(text) && al.won === false) || (/Closed Lost/.test(text) && al.lost === false)) return;
    _nt.apply(this, arguments); desktop(text);
  };

  /* ---------- rules engine ---------- */
  function doAct(rule, r, k) {
    var nm = r.name || r.title || '', txt = String(rule.text || '').replace(/\{name\}/g, nm);
    if (rule.action === 'task') DB.activities.push({ id: uid('act'), kind: 'Task', title: txt || ('Follow up: ' + nm), related: r.id, relatedType: k === 'leads' ? 'lead' : k === 'deals' ? 'deal' : '', due: addD(Number(rule.days || 1)), owner: r.owner || CURRENT_USER.name, done: false, auto: true });
    else if (rule.action === 'alert') alertTxt(txt || ('Rule "' + (rule.name || '') + '": ' + nm));
    else if (rule.action === 'assign' && rule.user) { r.owner = rule.user; alertTxt(nm + ' assigned to ' + rule.user); }
    else if (rule.action === 'tag' && txt) { DB.tags = DB.tags || {}; var a = DB.tags[r.id] = DB.tags[r.id] || []; if (a.indexOf(txt.slice(0, 24)) < 0) a.push(txt.slice(0, 24)); }
    rule.runs = (rule.runs || 0) + 1;
  }
  function fire(e) { (A().rules || []).forEach(function (r) { if (r.on !== false && r.trigger === e.t && (!r.value || r.value === e.v)) doAct(r, e.r, e.k); }); }
  function autoAssign(l) {
    var a = A().assign; if (!a || a.mode === 'off') return; var pool = (a.pool || []).slice();
    if (a.mode === 'territory') { var loc = [l.county, l.address, l.city, l.country, l.company].join(' ').toLowerCase(), us = companyUsers(); (S().territories || []).some(function (t) { var rg = String(t.regions || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); if (rg.some(function (x) { return loc.indexOf(x) >= 0; })) { var m = us.filter(function (u) { return u.territory === t.name; }).map(function (u) { return u.name; }); if (m.length) { pool = m; return true; } } return false; }); }
    if (!pool.length) return; a.next = a.next || 0; var who = pool[a.next % pool.length]; a.next++; l.owner = who; alertTxt('New lead ' + l.name + ' assigned to ' + who);
  }
  var sn = null, snDB = null, busy = false;
  function snap() { var o = { l: {}, d: {} }; DB.leads.forEach(function (l) { o.l[l.id] = l.status; }); DB.deals.forEach(function (d) { o.d[d.id] = d.stage; }); return o; }
  function process() {
    var ev = [];
    DB.leads.forEach(function (l) { if (!(l.id in sn.l)) ev.push({ t: 'lead_new', r: l, k: 'leads' }); else if (sn.l[l.id] !== l.status) ev.push({ t: 'lead_status', r: l, v: l.status, k: 'leads' }); });
    DB.deals.forEach(function (d) { if (!(d.id in sn.d)) ev.push({ t: 'deal_new', r: d, k: 'deals' }); else if (sn.d[d.id] !== d.stage) ev.push({ t: 'deal_stage', r: d, v: d.stage, k: 'deals' }); });
    ev.forEach(function (e) { if (e.t === 'lead_new') autoAssign(e.r); fire(e); });
  }
  var _sv = save; save = function () {
    if (!busy && DB && CURRENT_USER) { busy = true; try { if (sn && snDB === DB) process(); sn = snap(); snDB = DB; } catch (e) { console.warn('[acacia-automation]', e); } finally { busy = false; } }
    return _sv.apply(this, arguments);
  };

  /* ---------- reminders + scheduled actions ---------- */
  function run() {
    if (!DB || !CURRENT_USER) return 0; var T = todayS(), me = CURRENT_USER.email, who = CURRENT_USER.name, n = 0, a = A(), R = a.reminders || {}, SC = a.sched || {};
    DB.autoFired = DB.autoFired || [];
    function once(k) { if (DB.autoFired.indexOf(k) >= 0) return false; DB.autoFired.push(k); if (DB.autoFired.length > 400) DB.autoFired.splice(0, DB.autoFired.length - 400); n++; return true; }
    var lim = addD(Number(R.days || 0)), mine = function (r) { return r.owner === who; };
    if (R.on !== false) {
      DB.activities.filter(function (x) { return !x.done && x.due && mine(x); }).forEach(function (x) {
        if (x.due < T) { if (R.overdue !== false && once('o:' + x.id + ':' + x.due + ':' + me)) { alertTxt('Overdue ' + String(x.kind || 'task').toLowerCase() + ': ' + x.title); fire({ t: 'task_overdue', r: x, k: 'activities' }); } }
        else if (x.due <= lim && once('d:' + x.id + ':' + x.due + ':' + me)) alertTxt('Due ' + (x.due === T ? 'today' : x.due) + ': ' + x.title);
      });
      if (R.leads !== false) DB.leads.filter(function (l) { return l.nextFollowup && l.status !== 'Converted' && mine(l) && l.nextFollowup <= lim; }).forEach(function (l) { if (once('f:' + l.id + ':' + l.nextFollowup + ':' + me)) alertTxt((l.nextFollowup < T ? 'Overdue lead follow-up: ' : 'Lead follow-up due: ') + l.name); });
    }
    var open = DB.deals.filter(function (d) { return !/^Closed/.test(d.stage) && mine(d); });
    if (SC.closing !== false) open.filter(function (d) { return d.closing && d.closing < T; }).forEach(function (d) { if (once('c:' + d.id + ':' + d.closing)) alertTxt('Past closing date: ' + d.name); });
    if (SC.stale !== false) { var sd = Number(SC.staleDays || 14), cut = addD(-sd), wk = Math.floor(Date.now() / (7 * 864e5)); open.filter(function (d) { return (d.created || T) < cut && !DB.activities.some(function (x) { return x.related === d.id && (x.due || '') >= cut; }); }).forEach(function (d) { if (once('s:' + d.id + ':' + wk)) { DB.activities.push({ id: uid('act'), kind: 'Task', title: 'Follow up stale deal: ' + d.name, related: d.id, relatedType: 'deal', due: T, owner: d.owner, done: false, auto: true }); alertTxt('No activity for ' + sd + '+ days: ' + d.name); } }); }
    if (SC.digest !== false && once('g:' + T + ':' + me)) { var dueN = DB.activities.filter(function (x) { return !x.done && mine(x) && x.due === T; }).length, ovN = DB.activities.filter(function (x) { return !x.done && mine(x) && x.due && x.due < T; }).length, clN = open.filter(function (d) { return d.closing && d.closing >= T && d.closing <= addD(7); }).length; if (dueN + ovN + clN) alertTxt('Today: ' + dueN + ' due, ' + ovN + ' overdue, ' + clN + ' deals closing this week'); }
    if (n) save(); return n;
  }
  var runDB = null, _rn = renderNav; renderNav = function () { _rn.apply(this, arguments); if (DB && runDB !== DB) { runDB = DB; setTimeout(function () { try { run(); } catch (e) {} }, 1500); } };
  setInterval(function () { try { run(); } catch (e) {} }, 15 * 60 * 1000);

  /* ---------- Automation tab ---------- */
  function ruleText(r) { return 'When ' + TRG[r.trigger] + (r.value ? ' <b>' + X(r.value) + '</b>' : '') + ' → ' + ACT[r.action] + (r.action === 'task' ? ' due in ' + (r.days || 1) + ' day(s)' : '') + (r.action === 'assign' ? ' to <b>' + X(r.user || '') + '</b>' : '') + (r.text && r.action !== 'assign' ? ': “' + X(r.text) + '”' : ''); }
  function autoTab() {
    var a = A(), us = companyUsers().map(function (u) { return u.name; }), as = a.assign, R = a.reminders, SC = a.sched, al = a.alerts;
    var rules = (a.rules || []).map(function (r, i) { return '<div class="ax-rule"><input type="checkbox" ' + (r.on !== false ? 'checked' : '') + ' onchange="axToggle(' + i + ')"><div>' + ruleText(r) + '<small>' + (r.runs || 0) + ' run' + (r.runs === 1 ? '' : 's') + '</small></div><button class="btn btn-sm btn-danger" onclick="axDel(' + i + ')">✕</button></div>'; }).join('') || '<div class="empty">No rules yet. Add one below.</div>';
    var ck = function (id, v, label) { return '<label class="sx-chk"><input type="checkbox" id="' + id + '" ' + (v !== false ? 'checked' : '') + '> ' + label + '</label>'; };
    return card('Workflow rules & deal stage actions', 'Choose “a deal moves to stage” for stage actions. Placeholder {name} in text is replaced by the record name.', rules + '<div class="ax-form"><div class="sx-add">' + sel('ax_trg', Object.keys(TRG).map(function (k) { return [k, 'When ' + TRG[k]]; }), 'lead_new', 'onchange="axTrg()"') + '<select id="ax_val" style="display:none"></select></div><div class="sx-add">' + sel('ax_act', Object.keys(ACT).map(function (k) { return [k, 'Then ' + ACT[k]]; }), 'task') + inp('ax_txt', '', 'text', 'placeholder="Task title / alert message / tag" style="min-width:230px"') + inp('ax_days', 1, 'number', 'min="0" style="width:70px" title="Task due in N days"') + '<span style="font-size:12px;color:var(--ink-soft)">days</span>' + sel('ax_usr', us, '') + '</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="axAdd()">Add rule</button></div>') +
      card('Automatic lead assignment', 'Applies to every new lead, replacing the owner the form fills in.', '<div class="sx-add" style="margin:0 0 8px">' + sel('ax_am', [['off', 'Off'], ['round', 'Round-robin across the people below'], ['territory', 'By territory, then round-robin']], as.mode) + '</div><div>' + us.map(function (u) { return '<label class="sx-chk" style="display:inline-block;margin-right:14px"><input type="checkbox" class="ax-pool" value="' + X(u) + '" ' + ((as.pool || []).indexOf(u) >= 0 ? 'checked' : '') + '> ' + X(u) + '</label>'; }).join('') + '</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="axAssign()">Save assignment</button>') +
      card('Follow-up reminders', 'In-app alerts for your own tasks, calls, meetings and lead follow-ups.', ck('ax_rm', R.on, 'Remind me') + '<div class="sx-add">Remind <input id="ax_rd" type="number" min="0" max="14" style="width:70px" value="' + (R.days == null ? 1 : R.days) + '"> day(s) before the due date</div>' + ck('ax_ro', R.overdue, 'Alert when something becomes overdue') + ck('ax_rl', R.leads, 'Include lead follow-up dates') + '<button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="axRem()">Save reminders</button>') +
      card('Email & notification alerts', 'Alerts appear in the bell. Email is not sent from the CRM yet.', ck('ax_al1', al.lead, 'New lead created') + ck('ax_al2', al.won, 'Deal won') + ck('ax_al3', al.lost, 'Deal lost') + ck('ax_al4', al.desktop === true ? true : false, 'Also show browser desktop notifications') + '<button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="axAlerts()">Save alerts</button>') +
      card('Scheduled actions', 'Run when the CRM is opened and every 15 minutes while it stays open.', ck('ax_s1', SC.digest, 'Daily digest of what is due, overdue and closing this week') + ck('ax_s2', SC.closing, 'Alert when an open deal passes its closing date') + ck('ax_s3', SC.stale, 'Create a follow-up task for open deals with no activity for') + '<div class="sx-add"><input id="ax_sd" type="number" min="3" style="width:70px" value="' + (SC.staleDays || 14) + '"> days</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="axSched()">Save schedule</button> <button class="btn btn-sm" onclick="axRun()">Run now</button>');
  }
  window.axTrg = function () { var t = g('ax_trg'), v = document.getElementById('ax_val'), o = t === 'lead_status' ? Array.from(new Set(LSTAT.concat(DB.leads.map(function (l) { return l.status; }).filter(Boolean)))) : t === 'deal_stage' ? PIPELINE_STAGES : null; v.style.display = o ? '' : 'none'; v.innerHTML = o ? o.map(function (x) { return '<option>' + X(x) + '</option>'; }).join('') : ''; };
  window.axAdd = function () {
    var t = g('ax_trg'), act = g('ax_act'), r = { id: uid('rule'), on: true, trigger: t, value: (t === 'lead_status' || t === 'deal_stage') ? g('ax_val') : '', action: act, text: g('ax_txt'), days: Number(g('ax_days') || 1), user: g('ax_usr'), runs: 0 };
    if ((act === 'alert' || act === 'tag') && !r.text) return toast('Enter the ' + (act === 'tag' ? 'tag' : 'alert message') + '.'); if (act === 'assign' && !r.user) return toast('Pick who to assign to.');
    r.name = ACT[act]; A().rules.push(r); commit('Rule added.');
  };
  window.axToggle = function (i) { var r = A().rules[i]; r.on = r.on === false; commit('Rule ' + (r.on ? 'enabled' : 'paused') + '.'); };
  window.axDel = function (i) { A().rules.splice(i, 1); commit('Rule removed.'); };
  window.axAssign = function () { A().assign = { mode: g('ax_am'), pool: Array.from(document.querySelectorAll('.ax-pool:checked')).map(function (b) { return b.value; }), next: A().assign.next || 0 }; if (A().assign.mode !== 'off' && !A().assign.pool.length && A().assign.mode === 'round') return toast('Tick at least one person.'); commit('Lead assignment saved.'); };
  window.axRem = function () { A().reminders = { on: chk('ax_rm'), days: Math.max(0, Number(g('ax_rd') || 0)), overdue: chk('ax_ro'), leads: chk('ax_rl') }; commit('Reminders saved.'); };
  window.axAlerts = function () { var d = chk('ax_al4'); A().alerts = { lead: chk('ax_al1'), won: chk('ax_al2'), lost: chk('ax_al3'), desktop: d }; if (d && window.Notification && Notification.permission === 'default') Notification.requestPermission(); commit('Alerts saved.'); };
  window.axSched = function () { A().sched = { digest: chk('ax_s1'), closing: chk('ax_s2'), stale: chk('ax_s3'), staleDays: Math.max(3, Number(g('ax_sd') || 14)) }; commit('Schedule saved.'); };
  window.axRun = function () { var n = run(); renderView(); toast(n ? n + ' action' + (n === 1 ? '' : 's') + ' ran.' : 'Nothing new to do.'); };

  /* ---------- Custom fields & modules ---------- */
  function cfs(m) { return ((S().customFields || {})[m]) || []; }
  function cfRow(f) { f = f || { label: '', type: 'text', options: '', section: '', req: false, key: '' }; return '<div class="sx-row cfr" data-key="' + X(f.key) + '"><input class="cl" value="' + X(f.label) + '" placeholder="Field label"><select class="ct">' + ['text', 'number', 'date', 'select', 'checkbox', 'textarea'].map(function (t) { return '<option' + (t === f.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select><input class="co" value="' + X(f.options) + '" placeholder="Options (select): a, b, c"><input class="cs" value="' + X(f.section) + '" placeholder="Section" style="width:110px"><label style="font-size:12px"><input type="checkbox" class="cq" ' + (f.req ? 'checked' : '') + '> Required</label><button class="btn btn-sm" onclick="sxMove(this,-1)">↑</button><button class="btn btn-sm" onclick="sxMove(this,1)">↓</button><button class="btn btn-sm btn-danger" onclick="this.parentNode.remove()">✕</button></div>'; }
  function fieldsTab() {
    var off = S().modulesOff || [];
    return card('Modules', 'Switch off pages your company does not use. They disappear from the menu for everyone.', OPT.map(function (o) { return '<label class="sx-chk" style="display:inline-block;margin-right:16px"><input type="checkbox" class="ax-mod" value="' + o[0] + '" ' + (off.indexOf(o[0]) < 0 ? 'checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '<br><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="axMods()">Save modules</button>') +
      card('Custom fields & layout', 'Fields appear on the New / Edit form and on the detail page, grouped by section in the order below. Deleting a field hides it; stored values are kept.', '<div class="sx-tabs" style="margin-bottom:10px">' + MODS.map(function (m) { return '<button class="' + (CFM === m[0] ? 'on' : '') + '" onclick="axMod(\'' + m[0] + '\')">' + m[1] + '</button>'; }).join('') + '</div><div id="axCF">' + cfs(CFM).map(cfRow).join('') + '</div><button class="btn btn-sm" onclick="document.getElementById(\'axCF\').insertAdjacentHTML(\'beforeend\',axRowHtml())">+ Add field</button> <button class="btn btn-primary btn-sm" onclick="axCFSave()">Save fields</button>');
  }
  window.axRowHtml = function () { return cfRow(); };
  window.axMod = function (m) { CFM = m; renderView(); };
  window.axMods = function () { S().modulesOff = Array.from(document.querySelectorAll('.ax-mod')).filter(function (b) { return !b.checked; }).map(function (b) { return b.value; }); commit('Modules saved.'); renderNav(); };
  window.axCFSave = function () {
    var used = {}, out = [], bad = '';
    Array.from(document.querySelectorAll('#axCF .cfr')).forEach(function (r) {
      var label = r.querySelector('.cl').value.trim(); if (!label) return; var key = r.dataset.key || slug(label), base = key, i = 2; while (used[key]) key = base + '_' + (i++); used[key] = 1;
      var type = r.querySelector('.ct').value, opt = r.querySelector('.co').value.trim(); if (type === 'select' && !opt) bad = label;
      out.push({ key: key, label: label, type: type, options: opt, section: r.querySelector('.cs').value.trim(), req: r.querySelector('.cq').checked });
    });
    if (bad) return toast('Add options for "' + bad + '" (comma separated).');
    S().customFields = S().customFields || {}; S().customFields[CFM] = out; commit('Custom fields saved.');
  };
  function cfInput(f, v) {
    var id = 'cf_' + f.key, ph = X(v == null ? '' : v);
    if (f.type === 'textarea') return '<textarea id="' + id + '" rows="2">' + ph + '</textarea>';
    if (f.type === 'checkbox') return '<input type="checkbox" id="' + id + '" ' + (v === 'Yes' ? 'checked' : '') + '>';
    if (f.type === 'select') return '<select id="' + id + '"><option value=""></option>' + String(f.options).split(',').map(function (o) { o = o.trim(); return o ? '<option' + (o === v ? ' selected' : '') + '>' + X(o) + '</option>' : ''; }).join('') + '</select>';
    return '<input id="' + id + '" type="' + (f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text') + '" value="' + ph + '">';
  }
  var _om = openModal; openModal = function (title, body, onSave, label) {
    var ed = window.__axEdit; window.__axEdit = null;
    if (ed && cfs(ed.mod).length) {
      var fs = cfs(ed.mod), rec = ed.id ? DB[ed.mod].find(function (r) { return r.id === ed.id; }) : null, sec = null, h = '';
      fs.forEach(function (f) { if (f.section !== sec) { sec = f.section; if (sec) h += '<div class="field full"><b>' + X(sec) + '</b></div>'; } h += '<div class="field' + (f.type === 'textarea' ? ' full' : '') + '"><label>' + X(f.label) + (f.req ? ' *' : '') + '</label>' + cfInput(f, rec && rec.cf ? rec.cf[f.key] : '') + '</div>'; });
      body = body + '<div class="formgrid" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><div class="field full"><b>Custom fields</b></div>' + h + '</div>';
      var inner = onSave; onSave = function () {
        var vals = {}, miss = ''; fs.forEach(function (f) { var e = document.getElementById('cf_' + f.key), v = ''; if (e) v = f.type === 'checkbox' ? (e.checked ? 'Yes' : '') : e.value.trim(); vals[f.key] = v; if (f.req && !v && !miss) miss = f.label; });
        if (miss) { toast(miss + ' is required.'); return false; }
        var n = DB[ed.mod].length, ok = inner.apply(this, arguments); if (ok === false) return ok;
        var r = ed.id ? DB[ed.mod].find(function (x) { return x.id === ed.id; }) : (DB[ed.mod].length > n ? DB[ed.mod][DB[ed.mod].length - 1] : null);
        if (r) { r.cf = Object.assign({}, r.cf || {}, vals); save(); renderView(); } return ok;
      };
    }
    return _om.call(this, title, body, onSave, label);
  };
  [['openLeadForm', 'leads'], ['openAccountForm', 'accounts'], ['openContactForm', 'contacts'], ['openDealForm', 'deals']].forEach(function (p) {
    var o = window[p[0]]; if (typeof o !== 'function') return;
    window[p[0]] = function (id) { window.__axEdit = { mod: p[1], id: id }; try { return o.apply(this, arguments); } finally { window.__axEdit = null; } };
  });
  var _rv = renderView; renderView = function () {
    _rv();
    try {
      var m = { 'lead-detail': 'leads', 'account-detail': 'accounts', 'deal-detail': 'deals' }[currentView], fs = m ? cfs(m) : [];
      if (!fs.length || !currentDetail || !currentDetail.id) return; if (m === 'accounts' && typeof accountDetailTab !== 'undefined' && accountDetailTab !== 'overview') return;
      var r = DB[m].find(function (x) { return x.id === currentDetail.id; }); if (!r) return; var cf = r.cf || {};
      document.getElementById('content').insertAdjacentHTML('beforeend', '<div class="panel" style="margin-top:16px"><h3>Custom fields</h3><div class="ax-cfg">' + fs.map(function (f) { return '<div><small>' + X(f.label) + '</small><div>' + X(cf[f.key] || '—') + '</div></div>'; }).join('') + '</div></div>');
    } catch (e) { console.warn('[acacia-automation] detail', e); }
  };
  var _na = navAllowed; navAllowed = function (v) { var base = (typeof NAV_DETAIL_BASE !== 'undefined' && NAV_DETAIL_BASE[v]) || v; if (DB && (S().modulesOff || []).indexOf(base) >= 0) return false; return _na(v); };

  window.sxExtraTabs = (window.sxExtraTabs || []).concat([{ id: 'fields', label: 'Custom Fields & Layouts', show: function () { return canManage('settings'); }, render: fieldsTab }, { id: 'automation', label: 'Automation', show: function () { return canManage('settings'); }, render: function () { setTimeout(window.axTrg, 0); return autoTab(); } }]);
  var st = document.createElement('style'); st.textContent = '.ax-rule{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px}.ax-rule>div{flex:1}.ax-rule small{display:block;color:var(--ink-soft)}.ax-form{margin-top:12px;padding-top:10px}.ax-form input,.ax-form select,.sx-chk input[type=number],.sx-add input[type=number]{padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}.ax-cfg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}.ax-cfg small{color:var(--ink-soft)}.cfr .cl{flex:1;min-width:140px}.cfr input,.cfr select{padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}'; document.head.appendChild(st);
})();

;
/* ===== acacia-signout.js ===== */
/* acacia-signout.js - puts a "Log out" button at the bottom of the LEFT sidebar so it is always one click away.
   Self-contained (own CSS). It calls the app's own logout, so nothing about login/sync changes.
   Works with: handleLogout() (CRM, Expenses, Payroll, Sell, Mail), signOut() (Inventory, Plans),
   and the #aclOut button (School, Hospital, Meet). */
(function () {
  'use strict';
  if (window.__acxSignOut) return; window.__acxSignOut = true;

  var SIDES = ['#sidebar', 'aside.sidebar', 'div.sidebar', 'aside.w-60', 'nav#nav'];

  var css =
    '#acxSignOut{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;margin-top:auto;padding:10px 14px;' +
    'position:sticky;bottom:0;z-index:5;background:inherit;color:inherit;font:inherit;font-weight:600;text-align:left;cursor:pointer;' +
    'border:0;border-top:1px solid rgba(128,128,128,.35);border-radius:0;flex:none}' +
    '#acxSignOut:hover{background:rgba(128,128,128,.22)}' +
    'nav#nav #acxSignOut{border-radius:7px;margin-top:12px}' +
    '#aclOut{display:none!important}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  function findSide() {
    for (var i = 0; i < SIDES.length; i++) {
      var el = document.querySelector(SIDES[i]);
      if (el) return el;
    }
    return null;
  }

  function logout() {
    try {
      if (typeof window.handleLogout === 'function') return window.handleLogout();
      if (typeof window.signOut === 'function') return window.signOut();
    } catch (e) { console.error(e); }
    var o = document.getElementById('aclOut');
    if (o) { o.click(); return; }
    var h = document.querySelector('[onclick*="handleLogout"],[onclick*="signOut"]');
    if (h) h.click();
  }

  function build() {
    var b = document.createElement('button');
    b.id = 'acxSignOut'; b.type = 'button'; b.title = 'Log out of this app';
    b.innerHTML = '<span aria-hidden="true">\u238B</span><span>Log out</span>';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); logout(); });
    return b;
  }

  function ensure() {
    var side = findSide(); if (!side) return;
    /* School / Hospital / Meet only create their log-out when someone is logged in, so only show it then */
    var needsSession = side.matches('nav#nav');
    var existing = document.getElementById('acxSignOut');
    var loggedIn = !needsSession || !!document.getElementById('aclOut');
    if (!loggedIn) { if (existing) existing.remove(); return; }
    if (existing && existing.parentNode === side && side.lastElementChild === existing) return;
    if (existing) existing.remove();
    side.appendChild(build());
  }

  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(ensure, 60); }

  function start() {
    ensure();
    var side = findSide();
    if (side) new MutationObserver(soon).observe(side, { childList: true });
    if (document.body) new MutationObserver(soon).observe(document.body, { childList: true });
    setTimeout(ensure, 500); setTimeout(ensure, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

;
/* ===== acacia-flow.js ===== */
/* acacia-flow.js - the Books-driven sales flow inside the CRM (read from Books, nothing is created here)
   Leads -> Quotations (Draft/Sent/Accepted/Rejected/Expired) -> convert accepted quotation into a Deal
   Deals -> Sales Orders (Pending/Confirmed/Processing/Fulfilled/Cancelled), every deal linked to its original quotation
   Pipeline -> orders awaiting invoicing, invoices issued / partly paid / paid / overdue, outstanding balance
   Loaded last. Books stays the source of truth for quotations, orders, invoices and payments. */
(function (w) {
  'use strict';
  if (w.__acxFlow) return; w.__acxFlow = true;
  var low = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };
  function E(s) { return typeof w.esc === 'function' ? w.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function M(n) { return typeof w.fmtMoney === 'function' ? w.fmtMoney(Math.round(num(n))) : 'KSh ' + Math.round(num(n)).toLocaleString('en-KE'); }
  function db() { try { return DB; } catch (e) { return null; } }
  function docs() { try { return w.AcaciaBooksCRM && w.AcaciaBooksCRM.docs ? w.AcaciaBooksCRM.docs() : null; } catch (e) { return null; } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  var COL = { Draft: '#e5e7eb;color:#374151', Sent: '#e0e7ff;color:#3730a3', Accepted: '#dcfce7;color:#166534', Rejected: '#fee2e2;color:#991b1b', Expired: '#fef3c7;color:#92400e',
    Pending: '#e5e7eb;color:#374151', Confirmed: '#e0e7ff;color:#3730a3', Processing: '#fef3c7;color:#92400e', Fulfilled: '#dcfce7;color:#166534', Cancelled: '#fee2e2;color:#991b1b',
    Paid: '#dcfce7;color:#166534', 'Partially paid': '#fef3c7;color:#92400e', Unpaid: '#e0e7ff;color:#3730a3', Overdue: '#fecaca;color:#7f1d1d' };
  function pill(t) { return '<span class="pill" style="background:' + (COL[t] || '#e5e7eb;color:#374151') + '">' + E(t) + '</span>'; }

  /* ---------- statuses ---------- */
  function quoteStatus(q) {
    var s = q.status === 'Declined' ? 'Rejected' : (q.status || 'Draft');
    if (s === 'Sent' && q.validUntil && q.validUntil < today()) s = 'Expired';
    return s;
  }
  function orderStage(o) {
    var s = low(o.rawStatus || o.status);
    if (/cancel|void|reject/.test(s)) return 'Cancelled';
    if (o.converted || /fulfil|deliver|complete|invoiced|closed/.test(s)) return 'Fulfilled';
    if (/process|pack|pick|dispatch|ship|progress/.test(s)) return 'Processing';
    if (/confirm|approve|accept/.test(s)) return 'Confirmed';
    return 'Pending';
  }
  function invState(i) { return i.overdue ? 'Overdue' : i.status; }

  /* ---------- links: quotation <-> deal <-> order <-> invoice ---------- */
  function links() { var d = db(); return (d && d.settings && d.settings.crmBooksDocumentLinks) || {}; }
  function quotesOf() { var d = db(); return ((d && d.quotes) || []).filter(function (q) { return q.bk; }); }
  function dealOfQuote(q) { var d = db(), id = q.deal || q.crmDealId || links()['quote:' + q.bk] || ''; return id && d.deals.filter(function (x) { return String(x.id) === String(id); })[0] || null; }
  function quotesOfDeal(dealId) { var L = links(); return quotesOf().filter(function (q) { return String(q.deal || q.crmDealId || L['quote:' + q.bk] || '') === String(dealId); }); }
  function ordersOfDeal(dealId) {
    var D = docs(); if (!D) return []; var L = links(), nos = {}; quotesOfDeal(dealId).forEach(function (q) { nos[String(q.number)] = q; });
    return D.orders.filter(function (o) { return (o.quoteNo && nos[String(o.quoteNo)]) || String(L['order:' + o.id] || '') === String(dealId); });
  }
  function invoicesOfDeal(dealId) {
    var D = docs(); if (!D) return []; var L = links(), ids = {}; ordersOfDeal(dealId).forEach(function (o) { ids[o.id] = 1; });
    return D.invoices.filter(function (i) { return (i.orderId && ids[i.orderId]) || String(L['invoice:' + i.id] || '') === String(dealId); });
  }
  function dealForOrder(o) {
    var d = db(), L = links(), id = L['order:' + o.id] || ''; if (!id && o.quoteNo) { var q = quotesOf().filter(function (x) { return String(x.number) === String(o.quoteNo); })[0]; var dl = q && dealOfQuote(q); id = dl ? dl.id : ''; }
    return id ? (d.deals.filter(function (x) { return String(x.id) === String(id); })[0] || null) : null;
  }
  function dealForInvoice(i) {
    var d = db(), L = links(), id = L['invoice:' + i.id] || ''; if (!id && i.orderId) { var o = (docs().orders || []).filter(function (x) { return x.id === i.orderId; })[0]; var dl = o && dealForOrder(o); id = dl ? dl.id : ''; }
    return id ? (d.deals.filter(function (x) { return String(x.id) === String(id); })[0] || null) : null;
  }
  function dealLink(dl) { return dl ? '<span class="rowlink" onclick="goTo(\'deal-detail\',{type:\'deal\',id:\'' + E(dl.id) + '\'})">' + E(dl.name) + '</span>' : '<span style="color:var(--ink-soft)">Not linked</span>'; }
  function tbl(head, rows, empty) { return rows.length ? '<div class="tablewrap"><table><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : '<div class="empty">' + empty + '</div>'; }
  function strip(items) { return '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;">' + items.map(function (k) { return '<div style="flex:1;min-width:110px;border:1px solid var(--line,#e5e7eb);border-radius:10px;padding:8px 12px;' + (k[3] ? 'cursor:pointer;' : '') + (k[4] ? 'outline:2px solid #c8f135;' : '') + '"' + (k[3] ? ' onclick="' + k[3] + '"' : '') + '><div style="font-size:11px;color:var(--ink-soft)">' + E(k[0]) + '</div><div style="font-size:17px;font-weight:700">' + k[1] + '</div>' + (k[2] ? '<div style="font-size:11px;color:var(--ink-soft)">' + k[2] + '</div>' : '') + '</div>'; }).join('') + '</div>'; }
  function srcNote(kind) {
    var i = w.AcaciaBooksCRM && w.AcaciaBooksCRM.info ? w.AcaciaBooksCRM.info() : null; if (!i) return '';
    var n = kind === 'orders' ? i.orders : i.quotes, nm = kind === 'orders' ? 'sales orders' : 'quotations';
    if (!i.read) return '<div class="sub" style="margin:6px 0;color:#92400e">Books has not been read yet (company ' + E(i.company || 'unknown') + '). Press Refresh from Books on Invoices &amp; Payments.' + REF + '</div>';
    if (n < 0) return '<div class="sub" style="margin:6px 0;color:#991b1b">Books returned no ' + nm + ' key for company ' + E(i.company) + '. Either Books has not synced them to the cloud (open Books, save or sync) or the database read function does not return them.' + REF + '</div>';
    return '<div class="sub" style="margin:6px 0">Books sync: ' + n + ' ' + nm + ' read for company ' + E(i.company) + '.' + REF + '</div>';
  }
  function waiting() { return '<div class="empty">Books has not been read yet. Open Invoices &amp; Payments or press Refresh from Books.</div>'; }

  /* ---------- 1. Leads -> Quotations ---------- */
  /* Books keeps a customer per currency ("Acme Ltd USD"): match on the name without the currency tail */
  function baseName(v) { return low(v).replace(/\s+(usd|eur|gbp|kes|ugx|tzs|zar|aed)$/i, '').trim(); }
  function quotesOfLead(l) {
    var d = db(), names = [baseName(l.name), baseName(l.company)].filter(Boolean), em = low(l.email), mob = String(l.mobile || l.phone || '').replace(/\D/g, '').slice(-9);
    var cts = {}; (d.contacts || []).forEach(function (ct) { var same = (em && low(ct.email) === em) || (mob.length >= 9 && String(ct.mobile || ct.phone || '').replace(/\D/g, '').slice(-9) === mob); if (same) cts[ct.id] = 1; });
    var L = links();
    return quotesOf().filter(function (q) { return cts[q.contact] || names.indexOf(baseName(q.customerName)) >= 0 || String(L['quotelead:' + q.number] || '') === String(l.id); });
  }
  function quoteRow(q, withAction) {
    var st = quoteStatus(q), dl = dealOfQuote(q), tot = num(q.booksTotal);
    return '<tr><td><span class="rowlink" onclick="goTo(\'quote-detail\',{type:\'quote\',id:\'' + E(q.id) + '\'})">' + E(q.number) + '</span></td><td>' + E(q.date || '—') + '</td><td>' + E(q.validUntil || '—') + '</td><td>' + pill(st) + '</td><td style="text-align:right">' + M(tot) + '</td><td>' + dealLink(dl) + '</td>' +
      (withAction ? '<td>' + (st === 'Accepted' && !dl ? '<button class="btn btn-sm btn-primary" onclick="acxFlow.toDeal(\'' + E(q.id) + '\')">Convert to deal</button>' : '') + '</td>' : '') + '</tr>';
  }
  var QH = ['Quotation', 'Date', 'Valid until', 'Status', 'Total', 'Deal'];
  function counts(list) { var c = { Draft: 0, Sent: 0, Accepted: 0, Rejected: 0, Expired: 0 }; list.forEach(function (q) { c[quoteStatus(q)] = (c[quoteStatus(q)] || 0) + 1; }); return c; }

  function recent(list, n) { return list.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }).slice(0, n); }
  function otherQuotes(l, matched) {
    var have = {}; matched.forEach(function (q) { have[q.id] = 1; });
    var rest = quotesOf().filter(function (q) { return !have[q.id] && !dealOfQuote(q); });
    if (!rest.length) return '';
    return '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Other Books quotations (' + rest.length + ') — link one to this lead</summary>' +
      tbl(['Quotation', 'Customer', 'Date', 'Status', 'Total', ''], recent(rest, 15).map(function (q) { return '<tr><td>' + E(q.number) + '</td><td>' + E(q.customerName || '—') + '</td><td>' + E(q.date || '—') + '</td><td>' + pill(quoteStatus(q)) + '</td><td style="text-align:right">' + M(q.booksTotal) + '</td><td><button class="btn btn-sm" onclick="acxFlow.linkQ(\'' + E(l.id) + '\',\'' + E(q.number) + '\')">Link to lead</button></td></tr>'; }), '') + '</details>';
  }
  function otherOrders(dealId, mine) {
    var D = docs(); if (!D) return ''; var have = {}; mine.forEach(function (o) { have[o.id] = 1; });
    var rest = D.orders.filter(function (o) { return !have[o.id] && !dealForOrder(o) && orderStage(o) !== 'Cancelled'; });
    if (!rest.length) return '';
    return '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">Other Books sales orders (' + rest.length + ') — link one to this deal</summary>' +
      tbl(['Order', 'Customer', 'Date', 'Status', 'Value', ''], recent(rest, 15).map(function (o) { return '<tr><td>' + E(o.no) + '</td><td>' + E(o.customer || '—') + '</td><td>' + E(o.date || '—') + '</td><td>' + pill(orderStage(o)) + '</td><td style="text-align:right">' + M(o.total) + '</td><td><button class="btn btn-sm" onclick="acxFlow.linkO(\'' + E(dealId) + '\',\'' + E(o.id) + '\')">Link to deal</button></td></tr>'; }), '') + '</details>';
  }
  var REF = ' <button class="btn btn-sm" onclick="AcaciaBooksCRM.refresh()">Refresh from Books</button>';

  w.acxFlow = {
    linkQ: function (leadId, no) { var d = db(); d.settings = d.settings || {}; d.settings.crmBooksDocumentLinks = d.settings.crmBooksDocumentLinks || {}; d.settings.crmBooksDocumentLinks['quotelead:' + no] = leadId; w.save(); w.renderView(); w.toast && w.toast('Quotation linked to lead.'); },
    linkO: function (dealId, oid) { var d = db(); d.settings = d.settings || {}; d.settings.crmBooksDocumentLinks = d.settings.crmBooksDocumentLinks || {}; d.settings.crmBooksDocumentLinks['order:' + oid] = dealId; w.save(); w.renderView(); w.toast && w.toast('Sales order linked to deal.'); },
    toDeal: function (qid) {
      var d = db(), q = quotesOf().filter(function (x) { return String(x.id) === String(qid); })[0]; if (!q) return;
      if (quoteStatus(q) !== 'Accepted') { w.toast && w.toast('Only accepted quotations can be converted into deals.'); return; }
      var ex = dealOfQuote(q); if (ex) { w.goTo('deal-detail', { type: 'deal', id: ex.id }); return; }
      var id = w.uid('deal'), name = (q.customerName || 'Customer') + ' — ' + q.number;
      d.deals.push({ id: id, name: name, account: q.account || '', contact: q.contact || '', owner: q.owner || (typeof CURRENT_USER !== 'undefined' && CURRENT_USER.name) || '', amount: num(q.booksTotal), probability: 90, closing: '', stage: 'Negotiation', type: 'New Business', source: 'Acacia Books', competitor: '', nextStep: 'Confirm sales order in Books', description: 'Created from accepted Books quotation ' + q.number + '.', created: today(), quotation: q.number, crmQuoteNo: q.number });
      q.deal = id; q.crmDealId = id;
      try { w.addTimeline(q.account || id, q.account ? 'account' : 'deal', 'Deal created from accepted quotation ' + q.number); } catch (e) {}
      w.save(); w.toast && w.toast('Deal created from ' + q.number + '.'); w.goTo('deal-detail', { type: 'deal', id: id });
    },
    all: function () { var d = db(); var n = 0; quotesOf().forEach(function (q) { if (quoteStatus(q) === 'Accepted' && !dealOfQuote(q)) { var id = w.uid('deal'); d.deals.push({ id: id, name: (q.customerName || 'Customer') + ' — ' + q.number, account: q.account || '', contact: q.contact || '', owner: q.owner || '', amount: num(q.booksTotal), probability: 90, closing: '', stage: 'Negotiation', type: 'New Business', source: 'Acacia Books', competitor: '', nextStep: 'Confirm sales order in Books', description: 'Created from accepted Books quotation ' + q.number + '.', created: today(), quotation: q.number, crmQuoteNo: q.number }); q.deal = id; q.crmDealId = id; n++; } }); if (n) { w.save(); w.renderView(); } w.toast && w.toast(n ? n + ' deal(s) created from accepted quotations.' : 'No accepted quotations are waiting to be converted.'); },
    linkLead: function (leadId) {
      var d = db(), no = (w.prompt('Enter the exact Books quotation number to show on this lead:') || '').trim(); if (!no) return;
      var q = quotesOf().filter(function (x) { return String(x.number) === no; })[0]; if (!q) { w.toast && w.toast('That quotation was not found in the latest Books sync.'); return; }
      d.settings = d.settings || {}; d.settings.crmBooksDocumentLinks = d.settings.crmBooksDocumentLinks || {}; d.settings.crmBooksDocumentLinks['quotelead:' + q.number] = leadId;
      w.save(); w.renderView(); w.toast && w.toast('Quotation linked to lead.');
    },
    link: function (dealId) {
      var d = db(), no = (w.prompt('Enter the exact Books quotation number to link to this deal:') || '').trim(); if (!no) return;
      var q = quotesOf().filter(function (x) { return String(x.number) === no; })[0]; if (!q) { w.toast && w.toast('That quotation was not found in the latest Books sync.'); return; }
      var ex = dealOfQuote(q); if (ex && String(ex.id) !== String(dealId)) { w.toast && w.toast('This quotation is already linked to the deal "' + ex.name + '".'); return; }
      q.deal = dealId; q.crmDealId = dealId; w.save(); w.renderView(); w.toast && w.toast('Quotation linked to deal.');
    },
    pf: function (k) { PF = k; w.renderView(); },
    rf: function (k) { OF = k; w.renderView(); }
  };

  var _ld = w.renderLeadDetail;
  w.renderLeadDetail = function (c) {
    _ld(c);
    try {
      var l = w.findLead(w.currentDetail.id); if (!l) return; var qs = quotesOfLead(l), cn = counts(qs);
      c.insertAdjacentHTML('beforeend', '<section class="panel" style="margin-top:14px"><h3>Quotations from Books</h3><div class="sub">Quotations for this lead are created and sent in Acacia Books; their status follows here. <button class="btn btn-sm" onclick="acxFlow.linkLead(\'' + E(l.id) + '\')">Link quotation</button></div>' + srcNote('quotes') +
        strip(['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'].map(function (s) { return [s, String(cn[s] || 0)]; })) + tbl(QH.concat(['']), qs.map(function (q) { return quoteRow(q, 1); }), 'No Books quotation matches this lead yet (matched by name, company, email or phone).') + otherQuotes(l, qs) + '</section>');
    } catch (e) { console.warn('[acacia-flow] lead', e); }
  };

  var _rq = w.renderQuotes;
  w.renderQuotes = function (c) {
    _rq(c);
    try {
      var qs = quotesOf(), cn = counts(qs), wait = qs.filter(function (q) { return quoteStatus(q) === 'Accepted' && !dealOfQuote(q); }).length;
      var h = strip(['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'].map(function (s) { return [s, String(cn[s] || 0)]; })) + (wait ? '<div style="margin:6px 0 10px"><b>' + wait + '</b> accepted quotation(s) have no deal yet. <button class="btn btn-sm btn-primary" onclick="acxFlow.all()">Convert all to deals</button></div>' : '');
      var ph = c.querySelector('.pageheader'); if (ph) ph.insertAdjacentHTML('afterend', h);
      Array.prototype.forEach.call(c.querySelectorAll('.pill'), function (p) { if (p.textContent.trim() === 'Declined') p.textContent = 'Rejected'; });
    } catch (e) { console.warn('[acacia-flow] quotes', e); }
  };

  /* ---------- 2. Deals -> Sales Orders ---------- */
  var _dd = w.renderDealDetail, OF = 'All';
  w.renderDealDetail = function (c) {
    _dd(c);
    try {
      var id = w.currentDetail && w.currentDetail.id; if (!id) return; var qs = quotesOfDeal(id), D = docs(), ords = ordersOfDeal(id), invs = invoicesOfDeal(id);
      var orig = qs[0] ? 'Original quotation: <b>' + E(qs[0].number) + '</b> (' + quoteStatus(qs[0]) + ')' : 'No Books quotation is linked to this deal yet — use “Link existing document” below.';
      var rows = ords.map(function (o) {
        var st = orderStage(o), items = (o.items || []), qty = items.reduce(function (s, i) { return s + num(i.q); }, 0);
        return '<tr><td>' + E(o.no) + '</td><td>' + E(o.date || '—') + '</td><td>' + E(o.quoteNo || '—') + '</td><td>' + pill(st) + '</td><td style="text-align:right">' + items.length + ' lines · ' + qty + ' units</td><td style="text-align:right">' + M(o.total) + '</td></tr>' +
          (items.length ? '<tr><td colspan="6" style="font-size:12px;color:var(--ink-soft);padding:2px 12px 8px">' + items.slice(0, 8).map(function (i) { return E(i.d) + ' × ' + num(i.q) + ' @ ' + M(i.p); }).join(' · ') + (items.length > 8 ? ' …' : '') + '</td></tr>' : '');
      });
      var tot = ords.filter(function (o) { return orderStage(o) !== 'Cancelled'; }).reduce(function (s, o) { return s + num(o.total); }, 0);
      c.insertAdjacentHTML('beforeend', '<section class="panel" style="margin-top:14px"><h3>Sales orders</h3><div class="sub">' + orig + ' <button class="btn btn-sm" onclick="acxFlow.link(\'' + E(id) + '\')">Link quotation</button></div>' + srcNote('orders') + (D ? strip([['Orders', String(ords.length)], ['Order value', M(tot), 'excluding cancelled'], ['Invoices', String(invs.length)], ['Invoiced', M(invs.reduce(function (s, i) { return s + num(i.total); }, 0))]]) +
        tbl(['Order', 'Date', 'From quotation', 'Status', 'Items', 'Value'], rows, 'No Books sales order for this deal yet. Create the order in Acacia Books from the accepted quotation.') + otherOrders(id, ords) : waiting()) + '</section>');
    } catch (e) { console.warn('[acacia-flow] deal', e); }
  };

  /* ---------- 3. Pipeline -> Invoices and Payments ---------- */
  var PF = 'awaiting', _rp = w.renderPipeline;
  w.renderPipeline = function (c) {
    _rp(c);
    try {
      var D = docs(); var sec = '<section class="panel" style="margin-top:16px"><h3>Invoices &amp; payments</h3><div class="sub">Read from Acacia Books: orders waiting to be invoiced, and where each invoice stands.</div>';
      if (!D) { c.insertAdjacentHTML('beforeend', sec + waiting() + '</section>'); return; }
      var skip = /^(Draft|Void|Pending approval)$/;
      var awaiting = D.orders.filter(function (o) { var s = orderStage(o); return s !== 'Cancelled' && !o.converted && s !== 'Fulfilled'; });
      var inv = D.invoices.filter(function (i) { return !skip.test(i.status); });
      var part = inv.filter(function (i) { return i.status === 'Partially paid'; }), paid = inv.filter(function (i) { return i.status === 'Paid'; }), od = inv.filter(function (i) { return i.overdue; });
      var outs = inv.reduce(function (s, i) { return s + num(i.bal); }, 0), sm = function (a, f) { return a.reduce(function (s, x) { return s + num(x[f]); }, 0); };
      var k = function (key, label, val, sub) { return [label, val, sub, "acxFlow.pf('" + key + "')", PF === key]; };
      var body, list = PF === 'partial' ? part : PF === 'paid' ? paid : PF === 'overdue' ? od : inv;
      if (PF === 'awaiting') body = tbl(['Order', 'Customer', 'Deal', 'Date', 'Status', 'Value'], awaiting.map(function (o) { return '<tr><td>' + E(o.no) + '</td><td>' + E(o.customer) + '</td><td>' + dealLink(dealForOrder(o)) + '</td><td>' + E(o.date) + '</td><td>' + pill(orderStage(o)) + '</td><td style="text-align:right">' + M(o.total) + '</td></tr>'; }), 'No orders are waiting to be invoiced.');
      else body = tbl(['Invoice', 'Customer', 'Deal', 'Date', 'Due', 'Total', 'Paid', 'Balance', 'Status'], list.slice(0, 200).map(function (i) { return '<tr><td>' + E(i.no) + '</td><td>' + E(i.customer) + '</td><td>' + dealLink(dealForInvoice(i)) + '</td><td>' + E(i.date) + '</td><td>' + E(i.due || '—') + '</td><td style="text-align:right">' + M(i.total) + '</td><td style="text-align:right">' + M(i.paid) + '</td><td style="text-align:right">' + M(i.bal) + '</td><td>' + pill(invState(i)) + '</td></tr>'; }), 'Nothing here.');
      c.insertAdjacentHTML('beforeend', sec + strip([k('awaiting', 'Awaiting invoicing', String(awaiting.length), M(sm(awaiting, 'total'))), k('issued', 'Invoices issued', String(inv.length), M(sm(inv, 'total'))), k('partial', 'Partially paid', String(part.length), M(sm(part, 'bal')) + ' due'), k('paid', 'Fully paid', String(paid.length), M(sm(paid, 'total'))), k('overdue', 'Overdue', String(od.length), M(sm(od, 'bal'))), ['Outstanding balance', M(outs), 'all unpaid invoices']]) + body + '<div style="margin-top:6px"><span class="rowlink" onclick="goTo(\'bkledger\')">Open Invoices &amp; Payments →</span></div></section>');
    } catch (e) { console.warn('[acacia-flow] pipeline', e); }
  };
})(window);

;
/* ===== acacia-autoflow.js ===== */
/* acacia-autoflow.js - automatic Books -> CRM sales flow.
 *   Books quotation  -> CRM Lead   (when the quoted customer is a prospect: no matching lead, no invoices yet)
 *   Books sales order -> CRM Deal  (linked to its quotation / lead; stage follows the order status)
 * Safe by design:
 *   - runs only for Admin/Manager style roles (never in a Salesperson-scoped view, so filtered data cannot overwrite the full set)
 *   - nothing is created twice: every record created is remembered in settings.autoFlowDone, so deleting a lead/deal never brings it back
 *   - only documents from the last N days are used (settings.autoFlowDays, default 90) so old history does not flood the pipeline
 *   - stage changes made by a person are never overwritten
 * Switch off:  AcaciaAutoFlow.off()   Switch on: AcaciaAutoFlow.on()   Run now: AcaciaAutoFlow.run(true)
 * Loaded after acacia-flow.js. Books stays the source of truth for the documents themselves. */
(function (w) {
  'use strict';
  if (w.__acxAutoFlow) return; w.__acxAutoFlow = true;

  var low = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
  var num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function db() { try { return DB; } catch (e) { return null; } }
  function me() { try { return CURRENT_USER; } catch (e) { return null; } }
  function role() { try { return typeof currentRole === 'function' ? String(currentRole() || '') : ''; } catch (e) { return ''; } }
  function docs() { try { return w.AcaciaBooksCRM && w.AcaciaBooksCRM.docs ? w.AcaciaBooksCRM.docs() : null; } catch (e) { return null; } }
  function info() { try { return w.AcaciaBooksCRM && w.AcaciaBooksCRM.info ? w.AcaciaBooksCRM.info() : null; } catch (e) { return null; } }
  function hx(s) { var x = 5381, i; s = String(s); for (i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); }
  function baseName(v) { return low(v).replace(/\s+(usd|eur|gbp|kes|ugx|tzs|zar|aed)$/i, '').trim(); }
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  var running = false;

  function cfg(d) { d.settings = d.settings || {}; d.settings.crmBooksDocumentLinks = d.settings.crmBooksDocumentLinks || {}; d.settings.autoFlowDone = d.settings.autoFlowDone || {}; return d.settings; }
  function enabled(d) { return !(d.settings && d.settings.autoFlowOff === true); }
  function windowFrom(d) { var n = num(d.settings && d.settings.autoFlowDays); return daysAgo(n > 0 ? n : 90); }

  /* ---------- same matching rules the lead page uses (acacia-flow.js quotesOfLead) ---------- */
  function leadMatchesQuote(d, l, q) {
    var L = d.settings.crmBooksDocumentLinks;
    if (String(L['quotelead:' + q.number] || '') === String(l.id)) return true;
    var qn = baseName(q.customerName);
    if (qn && (baseName(l.name) === qn || baseName(l.company) === qn)) return true;
    var em = low(l.email), mob = String(l.mobile || l.phone || '').replace(/\D/g, '').slice(-9);
    return (d.contacts || []).some(function (ct) {
      if (String(ct.id) !== String(q.contact)) return false;
      return (em && low(ct.email) === em) || (mob.length >= 9 && String(ct.mobile || ct.phone || '').replace(/\D/g, '').slice(-9) === mob);
    });
  }
  function leadForQuote(d, q) { return (d.leads || []).filter(function (l) { return leadMatchesQuote(d, l, q); })[0] || null; }
  function dealOfQuote(d, q) {
    var id = q.deal || q.crmDealId || d.settings.crmBooksDocumentLinks['quote:' + q.bk] || '';
    return id ? ((d.deals || []).filter(function (x) { return String(x.id) === String(id); })[0] || null) : null;
  }
  function dealForOrder(d, o) {
    var L = d.settings.crmBooksDocumentLinks, id = L['order:' + o.id] || '';
    if (!id && o.quoteNo) {
      var q = (d.quotes || []).filter(function (x) { return x.bk && String(x.number) === String(o.quoteNo); })[0], dl = q && dealOfQuote(d, q);
      id = dl ? dl.id : '';
    }
    if (!id) { var byOrder = (d.deals || []).filter(function (x) { return x.bkOrder && String(x.bkOrder) === String(o.id); })[0]; return byOrder || null; }
    return (d.deals || []).filter(function (x) { return String(x.id) === String(id); })[0] || null;
  }
  function orderStage(o) {
    var s = low(o.rawStatus || o.status);
    if (/cancel|void|reject/.test(s)) return 'Cancelled';
    if (o.converted || /fulfil|deliver|complete|invoiced|closed/.test(s)) return 'Fulfilled';
    if (/process|pack|pick|dispatch|ship|progress/.test(s)) return 'Processing';
    if (/confirm|approve|accept/.test(s)) return 'Confirmed';
    return 'Pending';
  }
  var STAGE = { Pending: ['Negotiation', 80], Confirmed: ['Negotiation', 90], Processing: ['Negotiation', 95], Fulfilled: ['Closed Won', 100] };

  /* ---------- 1. quotations -> leads ---------- */
  /* all = the "Import from Books" button: also takes drafts and quotes whose lead was deleted earlier.
     why (optional) collects the reason each quotation was skipped. */
  function quotesToLeads(d, all, why) {
    var made = 0, skip = function (r) { if (why) why[r] = (why[r] || 0) + 1; };
    (d.quotes || []).filter(function (q) { return q.bk; }).forEach(function (q) {
      var st = q.status || 'Sent';
      if (st === 'Declined' || st === 'Rejected') return skip('declined');
      if (!all && st === 'Draft') return skip('draft');
      var key = 'quote:' + q.number;
      if (leadForQuote(d, q)) return skip('already have a lead');
      if (!all && d.settings.autoFlowDone[key]) return skip('lead was deleted earlier');
      if (!all && dealOfQuote(d, q)) return skip('already a deal');
      var name = String(q.customerName || '').replace(/\s+(usd|eur|gbp|kes|ugx|tzs|zar|aed)$/i, '').trim(); if (!name) return skip('no customer name');
      var ct = (d.contacts || []).filter(function (c) { return String(c.id) === String(q.contact); })[0] || {};
      var lead = {
        id: 'lead_bk' + hx(key), name: name, company: name, title: '', industry: '',
        email: ct.email || '', phone: ct.phone || ct.mobile || '', mobile: ct.mobile || ct.phone || '', website: '', county: ct.county || '', country: 'Kenya',
        source: 'Acacia Books', status: st === 'Accepted' ? 'Qualified' : 'Contacted', score: st === 'Accepted' ? 70 : 50, revenue: num(q.booksTotal),
        owner: q.owner || ct.owner || (me() || {}).name || '', nextFollowup: '', lastContacted: '', created: today(),
        bkQuote: String(q.number), autoCreated: true
      };
      d.leads = d.leads || []; d.leads.push(lead);
      d.settings.autoFlowDone[key] = lead.id;
      d.settings.crmBooksDocumentLinks['quotelead:' + q.number] = lead.id;
      try { if (typeof addTimeline === 'function') addTimeline(lead.id, 'lead', 'Lead created automatically from Books quotation ' + q.number); } catch (e) {}
      made++;
    });
    return made;
  }

  /* ---------- 2. sales orders -> deals ---------- */
  function ordersToDeals(d, cut) {
    var D = docs(), made = 0, upd = 0; if (!D) return { made: 0, upd: 0 };
    D.orders.forEach(function (o) {
      var stg = orderStage(o); if (stg === 'Cancelled') return;
      var existing = dealForOrder(d, o);
      if (existing) {
        /* keep an auto-created deal in step with its order, but never override a stage a person chose */
        if (existing.bkOrder && String(existing.bkOrder) === String(o.id) && STAGE[stg]) {
          var tgt = STAGE[stg];
          if (existing.stage !== 'Closed Lost' && existing.stage !== tgt[0] && existing.stage === existing._afStage) {
            existing.stage = tgt[0]; existing.probability = tgt[1]; existing._afStage = tgt[0]; existing.stageChangedAt = today();
            if (tgt[0] === 'Closed Won') { existing.closing = existing.closing || o.date || today(); existing.closedAt = existing.closedAt || o.date || today(); existing.nextStep = ''; }
            upd++;
          }
          if (num(existing.amount) !== num(o.total) && existing._afAmount === existing.amount) { existing.amount = num(o.total); existing._afAmount = existing.amount; upd++; }
        }
        return;
      }
      var key = 'order:' + o.id;
      if (d.settings.autoFlowDone[key]) return;
      if (o.date && o.date < cut) return;
      var q = o.quoteNo ? (d.quotes || []).filter(function (x) { return x.bk && String(x.number) === String(o.quoteNo); })[0] : null;
      var ct = (d.contacts || []).filter(function (c) { return String(c.id) === String(o.ctId || (q && q.contact)); })[0] || {};
      var cust = o.customer || (q && q.customerName) || 'Customer', t = STAGE[stg] || STAGE.Pending;
      var deal = {
        id: 'deal_bk' + hx(key), name: cust + ' — ' + (o.no || o.id), account: ct.account || (q && q.account) || '', contact: ct.id || (q && q.contact) || '',
        owner: ct.owner || (q && q.owner) || o.rep || (me() || {}).name || '', amount: num(o.total), probability: t[1], closing: t[0] === 'Closed Won' ? (o.date || today()) : '',
        stage: t[0], type: 'New Business', source: 'Acacia Books', competitor: '', nextStep: t[0] === 'Closed Won' ? '' : 'Invoice the order in Books',
        description: 'Created automatically from Books sales order ' + (o.no || o.id) + (o.quoteNo ? ' (from quotation ' + o.quoteNo + ')' : '') + '.',
        created: today(), bkOrder: String(o.id), orderNumber: String(o.no || ''), quotation: o.quoteNo || '', crmQuoteNo: o.quoteNo || '',
        _afStage: t[0], _afAmount: num(o.total), autoCreated: true
      };
      if (t[0] === 'Closed Won') { deal.closedAt = o.date || today(); deal.stageChangedAt = o.date || today(); }
      d.deals = d.deals || []; d.deals.push(deal);
      d.settings.autoFlowDone[key] = deal.id;
      d.settings.crmBooksDocumentLinks['order:' + o.id] = deal.id;
      if (q) { q.deal = deal.id; q.crmDealId = deal.id; d.settings.crmBooksDocumentLinks['quote:' + q.bk] = deal.id; }
      /* the lead behind the quotation is now a deal */
      var lead = q ? leadForQuote(d, q) : null;
      if (lead && lead.autoCreated && lead.status !== 'Converted') { lead.status = 'Converted'; lead.convertedDeal = deal.id; lead.deal = deal.id; }
      try { if (typeof addTimeline === 'function') addTimeline(deal.account || deal.id, deal.account ? 'account' : 'deal', 'Deal created automatically from Books sales order ' + (o.no || o.id)); } catch (e) {}
      made++;
    });
    return { made: made, upd: upd };
  }

  /* ---------- run ---------- */
  function run(force) {
    if (running) return { skipped: 'busy' };
    var d = db(), u = me(); if (!d || !u) return { skipped: 'not signed in' };
    if (!enabled(d)) return { skipped: 'switched off' };
    if (/^salesperson$/i.test(role())) return { skipped: 'salesperson view' };
    var i = info(); if (!i || !i.read) return { skipped: 'Books not read yet' };
    running = true;
    var res = { leads: 0, deals: 0, updated: 0 };
    try {
      cfg(d); var cut = windowFrom(d);
      res.leads = quotesToLeads(d);
      var o = ordersToDeals(d, cut); res.deals = o.made; res.updated = o.upd;
      if (res.leads || res.deals || res.updated) {
        try { if ((res.leads || res.deals) && typeof notify === 'function') notify('Books flow: ' + res.leads + ' lead(s) and ' + res.deals + ' deal(s) created automatically' + (res.updated ? ', ' + res.updated + ' deal(s) updated' : '') + '.'); } catch (e) {}
        try { save(); } catch (e) { console.warn('[autoflow] save', e); }
        return res;
      }
    } catch (e) { console.error('[acacia-autoflow]', e); }
    finally { running = false; }
    return res;
  }

  /* ---------- hooks: after Books has been read, whenever the CRM draws a screen, and on a slow timer ---------- */
  var busyRender = false, last = 0;
  var priorRender = w.renderView;
  if (typeof priorRender === 'function') {
    w.renderView = function () {
      if (!busyRender && Date.now() - last > 8000) { last = Date.now(); busyRender = true; try { run(); } finally { busyRender = false; } }
      return priorRender.apply(this, arguments);
    };
  }
  setInterval(function () { try { var r = run(); if (r && (r.leads || r.deals || r.updated) && typeof w.renderView === 'function') { var a = document.activeElement; if (!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) w.renderView(); } } catch (e) {} }, 20000);

  async function importQuotes() {
    var say = function (m) { try { alert(m); } catch (e) {} };
    try { if (w.AcaciaBooksCRM) await w.AcaciaBooksCRM.refresh(); } catch (e) {}
    var d = db(), i = info(); if (!d || !me()) return say('Sign in first.');
    var n = (d.quotes || []).filter(function (q) { return q.bk; }).length;
    if (!n) return say((!i || !i.read || i.quotes < 0)
      ? 'No quotations arrived from Books for company ID "' + ((i && i.company) || me().companyId || 'none') + '". Check that Books uses the same company ID and has saved to the cloud.'
      : 'Books has no quotations under company ID "' + i.company + '".');
    cfg(d); var why = {}, made = quotesToLeads(d, true, why);
    if (made) { try { save(); } catch (e) { console.warn('[autoflow] save', e); } try { w.renderView(); } catch (e) {} }
    var skipped = Object.keys(why).map(function (k) { return why[k] + ' ' + k; }).join(', ');
    say(n + ' Books quotation(s) read. ' + made + ' lead(s) created.' + (skipped ? ' Skipped: ' + skipped + '.' : ''));
  }

  w.AcaciaAutoFlow = {
    importQuotes: importQuotes,
    run: function (force) { var r = run(force); try { if (r && (r.leads || r.deals || r.updated)) w.renderView(); } catch (e) {} return r; },
    off: function () { var d = db(); if (!d) return; cfg(d); d.settings.autoFlowOff = true; try { save(); } catch (e) {} return 'Automatic leads and deals from Books are OFF.'; },
    on: function () { var d = db(); if (!d) return; cfg(d); d.settings.autoFlowOff = false; try { save(); } catch (e) {} return 'Automatic leads and deals from Books are ON.'; },
    days: function (n) { var d = db(); if (!d) return; cfg(d); d.settings.autoFlowDays = num(n) || 90; try { save(); } catch (e) {} return 'Using Books documents from the last ' + (num(n) || 90) + ' days.'; }
  };
})(window);

;
/* ===== acacia-overview.js ===== */
/* Overview dashboard + date filter. Load after all other CRM scripts. */
(function () {
  var FY_START = 6; // July
  var range = { name: 'All time', from: '', to: '' };
  var NAMES = ['This financial year','Last financial year','Year to date','This month','Last month','This quarter','Last quarter','Last 30 days','Last 90 days','Last 12 months','This week','Today','All time','Custom range'];
  var PAGES = ['dashboard','leads','deals','pipeline','tasks','calls','meetings'];
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dates(n) {
    var t = new Date(), y = t.getFullYear(), m = t.getMonth(), d = t.getDate(), q = m - m % 3;
    var f = m >= FY_START ? y : y - 1, w = d - (t.getDay() + 6) % 7, D = function (a, b, c) { return new Date(a, b, c); };
    var r = { 'This financial year': [D(f, FY_START, 1), D(f + 1, FY_START, 0)], 'Last financial year': [D(f - 1, FY_START, 1), D(f, FY_START, 0)],
      'Year to date': [D(y, 0, 1), t], 'This month': [D(y, m, 1), D(y, m + 1, 0)], 'Last month': [D(y, m - 1, 1), D(y, m, 0)],
      'This quarter': [D(y, q, 1), D(y, q + 3, 0)], 'Last quarter': [D(y, q - 3, 1), D(y, q, 0)], 'Last 30 days': [D(y, m, d - 29), t],
      'Last 90 days': [D(y, m, d - 89), t], 'Last 12 months': [D(y - 1, m, d + 1), t], 'This week': [D(y, m, w), D(y, m, w + 6)], 'Today': [t, t] }[n];
    return r ? r.map(iso) : ['', ''];
  }
  var dealDay = function (d) { return d.closedAt || d.closing || d.created; };
  function within(day) { day = String(day || '').slice(0, 10); return !day || ((!range.from || day >= range.from) && (!range.to || day <= range.to)); }

  window.acxRange = function (n) { range.name = n; if (n !== 'Custom range') { var r = dates(n); range.from = r[0]; range.to = r[1]; } renderView(); };
  window.acxCustom = function (k, v) { range[k] = v; range.name = 'Custom range'; renderView(); };
  window.acxTarget = function () { var v = Number(prompt('Quarterly sales target', localStorage.getItem('acx_target') || '')); if (v > 0) { localStorage.setItem('acx_target', v); renderView(); } };

  var owner = '';
  var OVCSS = '<style>.ov{display:grid;gap:16px;background:#ffffff;color:#0f172a;padding:20px;border-radius:16px}.ov h1{font-size:30px;margin:0;color:#0f172a}.ov-card{background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;min-width:0}.ov-dim{color:#475569;font-size:12px}.ov-big{font-size:22px;font-weight:600}.ov-btn{background:#f1f5f9;border:1px solid #e2e8f0;border-radius:10px;padding:8px 12px;color:#0f172a;font-size:12px;cursor:pointer}.ov-main{background:#5ee0a0;color:#062015;font-weight:600}.ov-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.ov-top{display:grid;gap:16px;grid-template-columns:2fr 1fr}@media(max-width:800px){.ov-top{grid-template-columns:1fr}}.ov-row{display:flex;justify-content:space-between;gap:8px;font-size:12px;margin:12px 0 4px}.ov-bar{height:12px;border-radius:4px;background:repeating-linear-gradient(45deg,#5ab4d6 0 3px,#2f7fa8 3px 6px);border:1px solid #5ab4d6}.ov table{width:100%;border-collapse:collapse;font-size:12px}.ov th,.ov td{text-align:left;padding:9px 6px;border-bottom:1px solid #e2e8f0;color:#0f172a;background:transparent}.ov th{color:#475569}</style>';
  window.acxOwner = function (v) { owner = v; renderView(); };
  window.acxExport = function () {
    var cols = ['name', 'amount', 'stage', 'owner', 'closing'], q = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var rows = [cols.join(',')].concat((DB.deals || []).filter(function (d) { return (!owner || d.owner === owner) && within(dealDay(d)); }).map(function (d) { return cols.map(function (k) { return q(d[k]); }).join(','); }));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'acacia-deals.csv'; a.click();
  };
  window.renderDashboard = function (c) {
    var all = DB.deals || [], deals = all.filter(function (d) { return !owner || d.owner === owner; });
    var money = function (v) { return esc(window.acxCur ? acxCur() : 'KES') + ' ' + Math.round(v).toLocaleString(); };
    var sum = function (l) { return l.reduce(function (t, d) { return t + Number(d.amount || 0); }, 0); };
    var won = deals.filter(function (d) { return d.stage === 'Closed Won'; });
    var open = deals.filter(function (d) { return d.stage !== 'Closed Won' && d.stage !== 'Closed Lost'; });
    var now = new Date(), y = range.to ? +range.to.slice(0, 4) : now.getFullYear(), q = Math.floor(now.getMonth() / 3);
    var months = Array.from({ length: 12 }, function (_, i) { return sum(won.filter(function (d) { return String(dealDay(d)).slice(0, 7) === y + '-' + String(i + 1).padStart(2, '0'); })); });
    var target = Number(localStorage.getItem('acx_target')) || 0, goal = target / 3, max = Math.max.apply(null, months.concat(goal, 1));
    var booked = sum(won.filter(function (d) { var x = new Date(dealDay(d)); return x.getFullYear() === now.getFullYear() && Math.floor(x.getMonth() / 3) === q; }));
    var pct = target ? booked / target * 100 : 0, days = Math.ceil((new Date(now.getFullYear(), q * 3 + 3, 1) - now) / 864e5);
    var soon = open.filter(function (d) { var x = new Date(d.closing) - now; return x > -864e5 && x <= 6048e5; });
    var group = function (fn) { var g = {}; open.forEach(function (d) { var k = fn(d) || 'Not set'; (g[k] = g[k] || []).push(d); }); return Object.keys(g).map(function (k) { return [k, g[k]]; }); };
    var bars = function (g) { return g.map(function (e) { return '<div class="ov-row"><span>' + esc(e[0]) + ' · ' + e[1].length + ' deals</span><span>' + money(sum(e[1])) + '</span></div><div class="ov-bar" style="width:' + Math.max(3, sum(e[1]) / (sum(open) || 1) * 100) + '%"></div>'; }).join('') || '<div class="ov-dim">No open deals yet.</div>'; };
    var county = function (d) { var a = (DB.accounts || []).find(function (x) { return x.id === d.account; }); return a && a.county; };
    var ticks = Array.from({ length: 21 }, function (_, i) { return '<line x1="100" y1="12" x2="100" y2="38" stroke-width="7" stroke-linecap="round" transform="rotate(' + (i * 12 - 120) + ' 100 100)" stroke="' + (i < Math.round(Math.min(pct, 100) / 100 * 21) ? '#5ee0a0' : '#e2e8f0') + '"/>'; }).join('');
    var kpi = function (v, label, note) { return '<div class="ov-card"><div class="ov-big">' + v + '</div><div>' + label + '</div><div class="ov-dim">' + note + '</div></div>'; };
    var owners = all.map(function (d) { return d.owner; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    c.innerHTML = OVCSS +
      '<div class="ov"><div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px"><div><div class="ov-dim">Overview — ' + now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + '</div><h1>Hello, ' + esc(String(CURRENT_USER.name || '').split(' ')[0]) + '</h1><div class="ov-dim">' + soon.length + ' deals close this week, worth ' + money(sum(soon)) + '</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><select class="ov-btn" aria-label="Owner" onchange="acxOwner(this.value)"><option value="">All owners</option>' + owners.map(function (o) { return '<option' + (o === owner ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select><button class="ov-btn" onclick="acxExport()">↓ Export</button><button class="ov-btn ov-main" onclick="openDealForm()">+ New deal</button></div></div>' +
      '<div class="ov-top"><div class="ov-card"><div class="ov-dim">Revenue booked · ' + y + ' won deals</div><div class="ov-big">' + money(months.reduce(function (a, b) { return a + b; }, 0)) + '</div><div style="position:relative;display:flex;gap:8px;height:160px;align-items:flex-end;margin-top:20px">' +
      (goal ? '<div style="position:absolute;left:0;right:0;bottom:' + goal / max * 100 + '%;border-top:1px solid #b45309;text-align:right;height:0"><span style="position:relative;top:-18px;font-size:10px;color:#b45309">Monthly goal ' + money(goal) + '</span></div>' : '') +
      months.map(function (v) { return '<div class="ov-bar" title="' + money(v) + '" style="flex:1;height:' + Math.max(1, v / max * 100) + '%"></div>'; }).join('') + '</div><div style="display:flex;gap:8px">' + 'JFMAMJJASOND'.split('').map(function (m) { return '<span class="ov-dim" style="flex:1;text-align:center">' + m + '</span>'; }).join('') + '</div></div>' +
      '<div class="ov-card"><div class="ov-dim">Quarter target · Q' + (q + 1) + ' ' + now.getFullYear() + '</div><svg viewBox="0 0 200 160" style="width:100%;max-width:240px;display:block;margin:auto">' + ticks + '<text x="100" y="105" text-anchor="middle" font-size="28" font-weight="600" fill="#0f172a">' + pct.toFixed(1) + '%</text><text x="100" y="124" text-anchor="middle" font-size="11" fill="#475569">' + (target ? 'of ' + money(target) : 'No target set') + '</text></svg><div class="ov-row"><span>Booked ' + money(booked) + '</span><span>To go ' + money(Math.max(0, target - booked)) + '</span></div><div class="ov-dim">' + days + ' days left</div><button class="ov-btn" onclick="acxTarget()">Set target</button></div></div>' +
      '<div class="ov-grid">' + kpi(money(sum(open)), 'Open pipeline', open.length + ' deals') + kpi(money(open.reduce(function (t, d) { return t + Number(d.amount || 0) * Number(d.probability || 0) / 100; }, 0)), 'Weighted forecast', 'by win probability') + kpi((deals.length ? Math.round(won.length / deals.length * 100) : 0) + '%', 'Won deals', won.length + ' of ' + deals.length) + kpi(money(open.length ? sum(open) / open.length : 0), 'Average deal', 'open deals') + '</div>' +
      '<div class="ov-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="ov-card"><div style="display:flex;justify-content:space-between">Pipeline by stage</div>' + bars(group(function (d) { return d.stage; })) + '</div><div class="ov-card">Top markets' + bars(group(county).sort(function (a, b) { return sum(b[1]) - sum(a[1]); })) + '</div></div></div>';
  };

  var TABS = [['exec','Executive Overview','#a5a9e8'],['analytics','Sales Analytics','#6cc7ea'],['team','Team Performance','#5fd9b4'],['forecast','Activity & Forecast','#f8cd62']];
  var tab = 'exec', menuOpen = true, overview = window.renderDashboard;
  window.renderDashboard = function (c) {
    if (tab === 'exec') return overview(c);
    var deals = DB.deals || [], money = function (v) { return esc(window.acxCur ? acxCur() : 'KES') + ' ' + Math.round(v).toLocaleString(); };
    var sum = function (l) { return l.reduce(function (t, d) { return t + Number(d.amount || 0); }, 0); };
    var closed = function (d) { return d.stage === 'Closed Won' || d.stage === 'Closed Lost'; };
    var table = function (title, head, rows) {
      return '<div class="ov-card">' + title + (rows.length ? '<div style="overflow-x:auto"><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '<div class="ov-dim">Nothing to show yet.</div>') + '</div>';
    };
    var by = function (key) { var g = {}; deals.forEach(function (d) { var k = d[key] || 'Not set'; (g[k] = g[k] || []).push(d); }); return Object.keys(g).map(function (k) { return [k, g[k]]; }); };
    var won = function (l) { return l.filter(function (d) { return d.stage === 'Closed Won'; }); };
    var open = deals.filter(function (d) { return !closed(d); }), html = '';
    var weighted = function (l) { return l.reduce(function (t, d) { return t + Number(d.amount || 0) * Number(d.probability || 0) / 100; }, 0); };
    var card = function (title, body) { return '<div class="ov-card">' + title + (body || '<div class="ov-dim">Nothing to show yet.</div>') + '</div>'; };
    var bars = function (title, items) {
      var max = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat(1));
      return card(title, items.map(function (i) { return '<div class="ov-row"><span>' + esc(i[0]) + '</span><span>' + esc(i[2]) + '</span></div><div class="ov-bar" style="width:' + Math.max(1, i[1] / max * 100) + '%"></div>'; }).join(''));
    };
    var cols = function (title, items) {
      var max = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat(1));
      return card(title, '<div style="display:flex;gap:14px;margin-top:14px">' + items.map(function (i) { return '<div style="flex:1;text-align:center;min-width:0"><div style="height:160px;display:flex;align-items:flex-end"><div class="ov-bar" style="width:100%;height:' + Math.max(1, i[1] / max * 100) + '%"></div></div><div class="ov-dim">' + esc(i[0]) + '</div><div style="font-size:12px">' + esc(i[2]) + '</div></div>'; }).join('') + '</div>');
    };
    var valueBars = function (title, groups, pick) { return bars(title, groups.map(function (e) { var l = pick(e[1]); return [e[0], sum(l), money(sum(l)) + ' · ' + l.length + ' deals']; }).sort(function (x, y) { return y[1] - x[1]; })); };
    var two = function (x, y) { return '<div class="ov-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">' + x + y + '</div>'; };
    var all = function (l) { return l; }, openOnly = function (l) { return l.filter(function (d) { return !closed(d); }); };
    if (tab === 'analytics') html = cols('Value by stage', by('stage').map(function (e) { return [e[0], sum(e[1]), money(sum(e[1]))]; })) +
      two(valueBars('All deals by source', by('source'), all), valueBars('Won value by source', by('source'), won));
    if (tab === 'team') html = two(valueBars('Won value by owner', by('owner'), won), valueBars('Open pipeline by owner', by('owner'), openOnly));
    if (tab === 'forecast') {
      var days = function (d) { return (new Date(d.closing) - new Date()) / 864e5; };
      var buckets = [['Next 30 days', -1, 30], ['31–60 days', 30, 60], ['61–90 days', 60, 90]].map(function (b) { return [b[0], open.filter(function (d) { return days(d) > b[1] && days(d) <= b[2]; })]; });
      var acts = (DB.activities || []).filter(function (x) { return !x.done; }).sort(function (x, y) { return String(x.due || x.date || '').localeCompare(String(y.due || y.date || '')); }).slice(0, 15);
      html = two(cols('Expected value', buckets.map(function (b) { return [b[0], sum(b[1]), money(sum(b[1]))]; })), cols('Weighted forecast', buckets.map(function (b) { return [b[0], weighted(b[1]), money(weighted(b[1]))]; }))) +
        card('Open activities', acts.map(function (x) { return '<div class="ov-row" style="border-bottom:1px solid #e2e8f0;padding-bottom:8px"><span>' + esc(x.kind) + ' · ' + esc(x.title) + '</span><span class="ov-dim">' + esc(x.due || x.date || '') + ' ' + esc(x.owner || '') + '</span></div>'; }).join(''));
    }
    var kpi = function (v, label, note) { return '<div class="ov-card"><div class="ov-big">' + v + '</div><div>' + label + '</div><div class="ov-dim">' + note + '</div></div>'; };
    c.innerHTML = OVCSS + '<div class="ov"><div><div class="ov-dim">Dashboard</div><h1>' + TABS.filter(function (t) { return t[0] === tab; })[0][1] + '</h1></div>' + html + '<div class="ov-grid">' +
      kpi(money(sum(open)), 'Open pipeline', open.length + ' deals') + kpi(money(weighted(open)), 'Weighted forecast', 'by win probability') + kpi((deals.length ? Math.round(won(deals).length / deals.length * 100) : 0) + '%', 'Won deals', won(deals).length + ' of ' + deals.length) + kpi(money(open.length ? sum(open) / open.length : 0), 'Average deal', 'open deals') + '</div></div>';
  };

  var nav = window.renderNav;
  window.renderNav = function () {
    nav.apply(this, arguments);
    var item = Array.prototype.find.call(document.querySelectorAll('#navlist .navitem'), function (n) { return n.textContent.trim() === 'Dashboard'; });
    if (!item) return;
    var sub = document.createElement('div');
    sub.style.cssText = 'margin-left:14px;padding-left:10px;border-left:1px solid rgba(128,128,128,.3);display:' + (menuOpen ? 'block' : 'none');
    TABS.forEach(function (t) {
      var b = document.createElement('button'), on = currentView === 'dashboard' && tab === t[0];
      b.type = 'button';
      b.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit;padding:8px 10px;border-radius:8px;background:' + (on ? 'rgba(128,128,128,.14)' : 'transparent') + ';border:1px solid ' + (on ? 'rgba(128,128,128,.3)' : 'transparent');
      b.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:' + t[2] + '"></span>' + t[1];
      b.onclick = function () { tab = t[0]; goTo('dashboard'); if (window.innerWidth <= 840) document.getElementById('sidebar').classList.remove('open'); };
      sub.appendChild(b);
    });
    var arrow = document.createElement('span');
    arrow.textContent = menuOpen ? '⌄' : '›'; arrow.style.marginLeft = 'auto';
    item.appendChild(arrow);
    item.onclick = function () { menuOpen = !menuOpen; tab = 'exec'; goTo('dashboard'); };
    item.after(sub);
  };
  try { if (CURRENT_USER) window.renderNav(); } catch (e) {}

  var draw = window.renderView;
  window.renderView = function () {
    var c = document.getElementById('content'), bar = document.getElementById('acxRangeBar');
    if (!bar) { bar = document.createElement('div'); bar.id = 'acxRangeBar'; c.parentNode.insertBefore(bar, c); }
    var on = PAGES.indexOf(currentView) > -1;
    bar.style.cssText = 'display:' + (on ? 'flex' : 'none') + ';gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-bottom:10px';
    bar.innerHTML = '<select aria-label="Date range" onchange="acxRange(this.value)">' + NAMES.map(function (n) { return '<option' + (n === range.name ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' +
      '<input type="date" aria-label="From" value="' + range.from + '" onchange="acxCustom(\'from\',this.value)"><input type="date" aria-label="To" value="' + range.to + '" onchange="acxCustom(\'to\',this.value)">';
    if (!on || !DB || (!range.from && !range.to)) return draw.apply(this, arguments);
    var full = { deals: DB.deals, leads: DB.leads, activities: DB.activities }, save = window.save;
    try {
      window.save = function () {}; // never persist the filtered lists
      DB.deals = (full.deals || []).filter(function (d) { return within(dealDay(d)); });
      DB.leads = (full.leads || []).filter(function (d) { return within(d.created); });
      DB.activities = (full.activities || []).filter(function (d) { return within(d.due || d.date || d.created); });
      return draw.apply(this, arguments);
    } finally { Object.assign(DB, full); window.save = save; }
  };
})();
