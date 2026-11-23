/* acacia-dashboard.js - the new CRM Dashboard (green card layout), sidebar icons + Quick Actions, and the Acacia AI Sales Assistant.
   Loaded after script.js and the other CRM scripts. Replaces renderDashboard only; every other page is untouched.
   All numbers come from the company's own CRM data (DB). The assistant answers from that data, on this device. */
(function () {
  'use strict';
  if (window.__acxDash) return; window.__acxDash = true;

  var P = { key: 'month', from: '', to: '' };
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
  function pct(cur, prev) { if (!prev) return cur ? 100 : null; return Math.round((cur - prev) / prev * 100); }

  /* ---------- period ---------- */
  function range() {
    var t = new Date(); t.setHours(0, 0, 0, 0); var s, e, ps, pe;
    if (P.key === 'week') { var dow = (t.getDay() + 7 - (window.acxWeekStart ? window.acxWeekStart() : 1)) % 7; s = new Date(t); s.setDate(t.getDate() - dow); e = new Date(s); e.setDate(s.getDate() + 6); }
    else if (P.key === 'year') { s = new Date(t.getFullYear(), 0, 1); e = new Date(t.getFullYear(), 11, 31); }
    else if (P.key === 'custom' && P.from && P.to && P.from <= P.to) { s = new Date(P.from + 'T00:00:00'); e = new Date(P.to + 'T00:00:00'); }
    else { P.key = P.key === 'custom' ? 'custom' : 'month'; s = new Date(t.getFullYear(), t.getMonth(), 1); e = new Date(t.getFullYear(), t.getMonth() + 1, 0); }
    var n = Math.round((e - s) / 864e5) + 1;
    if (P.key === 'month' || (P.key === 'custom' && !(P.from && P.to))) { ps = new Date(s.getFullYear(), s.getMonth() - 1, 1); pe = new Date(s.getFullYear(), s.getMonth(), 0); }
    else if (P.key === 'year') { ps = new Date(s.getFullYear() - 1, 0, 1); pe = new Date(s.getFullYear() - 1, 11, 31); }
    else { pe = new Date(s); pe.setDate(s.getDate() - 1); ps = new Date(pe); ps.setDate(pe.getDate() - n + 1); }
    return { s: iso(s), e: iso(e), ps: iso(ps), pe: iso(pe), n: n, sd: s };
  }

  /* ---------- small graphics ---------- */
  function spark(items, dateFn, valFn, R, color) {
    var B = 8, a = new Array(B).fill(0), span = R.n / B;
    items.forEach(function (it) {
      var d = dateFn(it); if (!inR(d, R.s, R.e)) return;
      var idx = Math.min(B - 1, Math.floor(Math.round((new Date(d + 'T00:00:00') - R.sd) / 864e5) / span));
      a[Math.max(0, idx)] += valFn(it);
    });
    var mx = Math.max.apply(null, a.concat([1])), pts = a.map(function (v, i) { return [Math.round(i * 100 / (B - 1)), Math.round(30 - v / mx * 26)]; });
    var line = pts.map(function (p) { return p.join(','); }).join(' ');
    return '<svg class="dx-spark" viewBox="0 0 100 32" preserveAspectRatio="none"><polygon points="0,32 ' + line + ' 100,32" fill="' + color + '" opacity=".14"/><polyline points="' + line + '" fill="none" stroke="' + color + '" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>';
  }
  function delta(cur, prev, suffix) {
    var p = pct(cur, prev);
    if (p === null) return '<div class="dx-delta flat">No change ' + suffix + '</div>';
    return '<div class="dx-delta ' + (p < 0 ? 'down' : 'up') + '"><i class="fa-solid fa-caret-' + (p < 0 ? 'down' : 'up') + '"></i> ' + (p > 0 ? '+' : '') + p + '% ' + suffix + '</div>';
  }
  function funnelSvg(cols) {
    var h = '<svg viewBox="0 0 200 172" class="dx-funnel">';
    for (var i = 0; i < cols.length; i++) {
      var top = 200 - i * 34, bot = top - 28, y = i * 34, x1 = (200 - top) / 2, x2 = x1 + top, x3 = (200 - bot) / 2 + bot, x4 = (200 - bot) / 2;
      h += '<polygon points="' + x1 + ',' + y + ' ' + x2 + ',' + y + ' ' + x3 + ',' + (y + 30) + ' ' + x4 + ',' + (y + 30) + '" fill="' + cols[i] + '"/>';
    }
    return h + '</svg>';
  }
  function donut(rate) {
    var r = 48, c = 2 * Math.PI * r, a = c * rate / 100;
    return '<svg viewBox="0 0 130 130" class="dx-donut"><circle cx="65" cy="65" r="' + r + '" fill="none" stroke="#2f80ed" stroke-width="16" opacity=".85"/><circle cx="65" cy="65" r="' + r + '" fill="none" stroke="#1b7f3a" stroke-width="16" stroke-dasharray="' + a.toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 65 65)"/><text x="65" y="63" text-anchor="middle" class="dx-dn1">' + rate + '%</text><text x="65" y="80" text-anchor="middle" class="dx-dn2">Conversion Rate</text></svg>';
  }
  function trend(deals) {
    var now = new Date(), months = [], M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (var i = 5; i >= 0; i--) { var d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), l: M[d.getMonth()], v: 0 }); }
    deals.filter(won).forEach(function (d) { var k = String(d.closing || '').slice(0, 7); months.forEach(function (m) { if (m.k === k) m.v += num(d.amount); }); });
    var raw = Math.max.apply(null, months.map(function (m) { return m.v; }).concat([1])), step = Math.pow(10, Math.floor(Math.log10(raw / 4 || 1))), mx = Math.ceil(raw / 4 / step) * step * 4;
    var W = 330, H = 150, L = 42, B = 22, T = 8, pw = W - L - 8, ph = H - B - T, g = '', pts = [];
    for (var t = 0; t <= 4; t++) { var y = T + ph - ph * t / 4, v = mx * t / 4; g += '<line x1="' + L + '" x2="' + (W - 8) + '" y1="' + y + '" y2="' + y + '" class="dx-grid"/><text x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end" class="dx-ax">' + (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'K' : Math.round(v)) + '</text>'; }
    months.forEach(function (m, i) { var x = L + 10 + i * (pw - 20) / 5, y = T + ph - ph * m.v / mx; pts.push([x, y]); g += '<text x="' + x + '" y="' + (H - 6) + '" text-anchor="middle" class="dx-ax">' + m.l + '</text>'; });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dx-trend">' + g + '<polygon points="' + pts[0][0] + ',' + (T + ph) + ' ' + line + ' ' + pts[5][0] + ',' + (T + ph) + '" fill="#1b7f3a" opacity=".1"/><polyline points="' + line + '" fill="none" stroke="#1b7f3a" stroke-width="2"/>' + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="#1b7f3a"/>'; }).join('') + '</svg>';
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
  function box(title, icon, link, body, cls) {
    return '<div class="dx-card ' + (cls || '') + '"><div class="dx-ct"><span class="dx-ci"><i class="fa-solid fa-' + icon + '"></i></span><h3>' + title + '</h3>' + (link ? '<a onclick="goTo(\'' + link[0] + '\')">' + link[1] + ' <i class="fa-solid fa-arrow-right"></i></a>' : '') + '</div>' + body + '</div>';
  }
  function owners(deals, leads) {
    var set = {};
    try { (companyUsers() || []).forEach(function (u) { if (u.name) set[u.name] = 1; }); } catch (e) {}
    deals.concat(leads).forEach(function (r) { if (r.owner) set[r.owner] = 1; });
    return Object.keys(set);
  }

  /* ---------- the dashboard ---------- */
  function renderDash(c) {
    var R = range(), T = todayS();
    var deals = sc(DB.deals), leads = sc(DB.leads), acts = sc(DB.activities);
    var openD = deals.filter(open), wonD = deals.filter(won);
    var wIn = wonD.filter(function (d) { return inR(d.closing, R.s, R.e); }), wPrev = wonD.filter(function (d) { return inR(d.closing, R.ps, R.pe); });
    var lIn = leads.filter(function (l) { return inR(l.created, R.s, R.e); }).length, lPrev = leads.filter(function (l) { return inR(l.created, R.ps, R.pe); }).length;
    var dIn = deals.filter(function (d) { return inR(d.created, R.s, R.e); }).length, dPrev = deals.filter(function (d) { return inR(d.created, R.ps, R.pe); }).length;
    var wt = function (d) { return num(d.amount) * num(d.probability) / 100; };
    var exp = openD.reduce(function (s, d) { return s + wt(d); }, 0);
    var eIn = openD.filter(function (d) { return inR(d.created, R.s, R.e); }).reduce(function (s, d) { return s + wt(d); }, 0);
    var ePrev = openD.filter(function (d) { return inR(d.created, R.ps, R.pe); }).reduce(function (s, d) { return s + wt(d); }, 0);
    var suf = P.key === 'week' ? 'this week' : P.key === 'year' ? 'this year' : P.key === 'custom' ? 'in range' : 'this month';
    var conv = leads.filter(function (l) { return l.status === 'Converted'; }).length, notc = leads.length - conv, rate = leads.length ? Math.round(conv / leads.length * 100) : 0;

    var kp = function (cls, icon, label, value, dl, sp) { return '<div class="dx-kpi"><span class="dx-kic ' + cls + '"><i class="fa-solid fa-' + icon + '"></i></span><div class="dx-kb"><div class="dx-kl">' + label + '</div><div class="dx-kv">' + value + '</div>' + dl + '</div>' + sp + '</div>'; };
    var kpis = '<div class="dx-kpis">' +
      kp('g', 'users', 'Total Leads', leads.length.toLocaleString('en-KE'), delta(lIn, lPrev, suf), spark(leads, function (l) { return l.created; }, function () { return 1; }, R, '#1b7f3a')) +
      kp('b', 'handshake', 'Open Deals', openD.length.toLocaleString('en-KE'), delta(dIn, dPrev, suf), spark(deals, function (d) { return d.created; }, function () { return 1; }, R, '#2f80ed')) +
      kp('g2', 'trophy', 'Won Deals', wIn.length.toLocaleString('en-KE'), delta(wIn.length, wPrev.length, suf), spark(wonD, function (d) { return d.closing; }, function () { return 1; }, R, '#2e9e47')) +
      kp('p', 'sack-dollar', 'Expected Revenue', short(exp), delta(eIn, ePrev, suf), spark(openD, function (d) { return d.created; }, wt, R, '#8e44ad')) + '</div>';

    var qual = openD.filter(function (d) { return G.p.indexOf(d.stage) < 0 && G.n.indexOf(d.stage) < 0; }).length;
    var fun = [['New Leads', leads.filter(function (l) { return l.status === 'New'; }).length || leads.length, '#1e88e5'], ['Qualification', qual, '#43a047'], ['Proposal', openD.filter(function (d) { return d.stage === 'Proposal'; }).length, '#fb8c00'], ['Negotiation', openD.filter(function (d) { return d.stage === 'Negotiation'; }).length, '#8e44ad'], ['Won', wonD.length, '#1b7f3a']];
    var pipe = box('Sales Pipeline', 'bullseye', ['pipeline', 'View Details'], '<div class="dx-fwrap">' + funnelSvg(fun.map(function (f) { return f[2]; })) + '<div class="dx-flg">' + fun.map(function (f) { return '<div><i style="background:' + f[2] + '"></i><span>' + f[0] + '</span><b>' + f[1] + '</b></div>'; }).join('') + '</div></div>');
    var lc = box('Leads Conversion', 'chart-column', ['leads', 'View Details'], '<div class="dx-dwrap">' + donut(rate) + '<div class="dx-dlg"><div><i style="background:#1b7f3a"></i>Converted<b>' + conv + '</b></div><div><i style="background:#2f80ed"></i>Not Converted<b>' + notc + '</b></div></div></div>');
    var rt = box('Revenue Trend', 'arrow-trend-up', ['analytics', 'View Details'], trend(deals));

    var done = acts.slice().sort(function (a, b) { return String(b.due || '').localeCompare(String(a.due || '')); }).filter(function (a) { return a.due <= T; }).slice(0, 5);
    var ra = box('Recent Activities', 'clock', ['tasks', 'View All'], done.length ? done.map(function (a) {
      return '<div class="dx-row"><span class="dx-ri"><i class="fa-solid fa-' + kindIcon(a.kind) + '"></i></span><div class="dx-rm"><b>' + E(a.title) + '</b><small>By ' + E(a.owner || '—') + ' • ' + when(a.due) + '</small></div><span class="dx-tag k' + E(a.kind) + '">' + E(a.kind || 'Task') + '</span></div>';
    }).join('') : '<div class="dx-empty">No recent activities yet.</div>');

    var fu = acts.filter(function (a) { return !a.done; }).map(function (a) { return { d: a.due, t: a.title, k: a.kind, go: a.kind === 'Call' ? 'calls' : a.kind === 'Meeting' ? 'meetings' : 'tasks' }; });
    leads.filter(function (l) { return l.nextFollowup && l.status !== 'Converted'; }).forEach(function (l) { fu.push({ d: l.nextFollowup, t: 'Follow up: ' + (l.company || l.name), k: 'Lead', go: 'leads' }); });
    fu.sort(function (a, b) { return String(a.d || '9999').localeCompare(String(b.d || '9999')); });
    var fl = box('Upcoming Follow-ups', 'calendar-check', ['calendar', 'View All'], fu.length ? fu.slice(0, 4).map(function (f) {
      var dt = f.d ? new Date(f.d + 'T00:00:00') : null, over = f.d && f.d < T;
      return '<div class="dx-row" onclick="goTo(\'' + f.go + '\')"><div class="dx-date"><small>' + (dt ? dt.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase() : '—') + '</small><b>' + (dt ? dt.getDate() : '') + '</b></div><div class="dx-rm"><b>' + E(f.t) + '</b><small>' + E(f.k || '') + '</small></div><span class="dx-tag ' + (over ? 'over' : f.d === T ? 'today' : 'soon') + '">' + (over ? 'Overdue' : when(f.d)) + '</span></div>';
    }).join('') : '<div class="dx-empty">Nothing scheduled. Add a task or set a lead follow-up date.</div>');

    var att = openD.map(function (d) { var why = d.closing && d.closing < T ? 'Past closing date' : d.closing && d.closing <= iso(new Date(Date.now() + 7 * 864e5)) ? 'Closing within 7 days' : ''; return { d: d, why: why }; });
    var flag = att.filter(function (x) { return x.why; }); if (flag.length < 3) att.filter(function (x) { return !x.why; }).sort(function (a, b) { return num(b.d.amount) - num(a.d.amount); }).slice(0, 3 - flag.length).forEach(function (x) { x.why = 'Largest open deal'; flag.push(x); });
    flag.sort(function (a, b) { return num(b.d.amount) - num(a.d.amount); });
    var da = box('Deals Requiring Attention', 'triangle-exclamation', ['deals', 'View All'], flag.length ? '<table class="dx-tbl"><thead><tr><th>Deal Name</th><th>Amount</th><th>Stage</th><th>Action</th></tr></thead><tbody>' + flag.slice(0, 4).map(function (x) { return '<tr><td><b>' + E(x.d.name) + '</b><small>' + x.why + '</small></td><td>' + short(x.d.amount) + '</td><td>' + stagePill(x.d.stage) + '</td><td><button class="dx-btn" onclick="goTo(\'deal-detail\',{type:\'deal\',id:\'' + E(x.d.id) + '\'})">View</button></td></tr>'; }).join('') + '</tbody></table>' : '<div class="dx-empty">No open deals need attention.</div>', 'warn');

    var people = owners(deals, leads).map(function (o) {
      var a = wonD.filter(function (d) { return d.owner === o && inR(d.closing, R.s, R.e); }).reduce(function (s, d) { return s + num(d.amount); }, 0);
      var b = wonD.filter(function (d) { return d.owner === o && inR(d.closing, R.ps, R.pe); }).reduce(function (s, d) { return s + num(d.amount); }, 0);
      return { o: o, a: a, p: pct(a, b) };
    }).sort(function (x, y) { return y.a - x.a; }).slice(0, 4);
    var sp = box('Salesperson Performance', 'users', ['reports', 'View Details'], people.length ? '<div class="dx-people">' + people.map(function (p) {
      return '<div class="dx-person"><span class="dx-av">' + E(initials(p.o)) + '</span><b>' + E(p.o) + '</b><div class="dx-pv">' + short(p.a) + '</div>' + (p.p === null ? '<div class="dx-delta flat">—</div>' : '<div class="dx-delta ' + (p.p < 0 ? 'down' : 'up') + '"><i class="fa-solid fa-caret-' + (p.p < 0 ? 'down' : 'up') + '"></i> ' + (p.p > 0 ? '+' : '') + p.p + '%</div>') + '</div>';
    }).join('') + '</div>' : '<div class="dx-empty">Add deals with owners to see the team leaderboard.</div>');

    var ai = '<div class="dx-ai"><div class="dx-bot"><i class="fa-solid fa-robot"></i></div><div class="dx-aitx"><h3>Acacia AI Sales Assistant</h3><p>Get insights, find opportunities and answer questions about your CRM data.</p></div><button class="dx-aibtn" onclick="dxAI()">Ask Acacia AI <i class="fa-solid fa-arrow-right"></i></button></div>';

    var seg = [['month', 'This Month'], ['week', 'This Week'], ['year', 'This Year'], ['custom', 'Custom']].map(function (s) { return '<button class="' + (P.key === s[0] ? 'on' : '') + '" onclick="dxP(\'' + s[0] + '\')">' + s[1] + '</button>'; }).join('');
    var cust = P.key === 'custom' ? '<div class="dx-cust"><input type="date" id="dxFrom" value="' + P.from + '" onchange="dxC()"><span>to</span><input type="date" id="dxTo" value="' + P.to + '" onchange="dxC()"></div>' : '';
    c.innerHTML = '<div class="dx"><div class="dx-head"><h1><span class="dx-hi"><i class="fa-solid fa-gauge-high"></i></span>CRM Dashboard</h1><div class="dx-seg">' + seg + '</div></div>' + cust + kpis +
      '<div class="dx-g3">' + pipe + lc + rt + '</div><div class="dx-g3">' + ra + fl + da + '</div><div class="dx-g2">' + ai + sp + '</div></div>';
  }

  window.dxP = function (k) { P.key = k; if (k !== 'custom') { P.from = P.to = ''; } renderView(); };
  window.dxC = function () { P.from = (document.getElementById('dxFrom') || {}).value || ''; P.to = (document.getElementById('dxTo') || {}).value || ''; if (P.from && P.to) renderView(); };
  window.renderDashboard = renderDash;

  /* ---------- Acacia AI Sales Assistant (answers from this company's CRM data) ---------- */
  function answer(q) {
    q = String(q || '').toLowerCase(); var T = todayS(), deals = sc(DB.deals), leads = sc(DB.leads), acts = sc(DB.activities), openD = deals.filter(open), wonD = deals.filter(won);
    var list = function (a) { return a.length ? a.map(function (x) { return '• ' + x; }).join('<br>') : 'Nothing to show.'; };
    if (/overdue|late|missed/.test(q)) { var o = acts.filter(function (a) { return !a.done && a.due && a.due < T; }); return 'You have <b>' + o.length + '</b> overdue activities.<br>' + list(o.slice(0, 6).map(function (a) { return E(a.title) + ' (' + E(a.owner || '') + ', ' + when(a.due) + ')'; })); }
    if (/attention|risk|stuck|stale|close soon|closing/.test(q)) { var r = openD.filter(function (d) { return d.closing && d.closing <= iso(new Date(Date.now() + 14 * 864e5)); }).sort(function (a, b) { return num(b.amount) - num(a.amount); }); return r.length + ' open deals are past or within 14 days of their closing date:<br>' + list(r.slice(0, 6).map(function (d) { return E(d.name) + ' — ' + short(d.amount) + ' (' + E(d.stage) + ', ' + when(d.closing) + ')'; })); }
    if (/top|biggest|largest|best deal/.test(q)) { return 'Largest open deals:<br>' + list(openD.slice().sort(function (a, b) { return num(b.amount) - num(a.amount); }).slice(0, 5).map(function (d) { return E(d.name) + ' — ' + short(d.amount) + ' (' + E(d.stage) + ', ' + num(d.probability) + '%)'; })); }
    if (/who|sales ?person|leader|perform|rep\b|team/.test(q)) { var m = {}; wonD.forEach(function (d) { m[d.owner || 'Unassigned'] = (m[d.owner || 'Unassigned'] || 0) + num(d.amount); }); var e = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }); return e.length ? 'Closed-won revenue by person:<br>' + list(e.slice(0, 5).map(function (k) { return E(k) + ' — ' + short(m[k]); })) : 'No won deals recorded yet.'; }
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
    '.dx{--dg:#1b7f3a;--dg2:#e6f4ea;max-width:1500px}.dx *{box-sizing:border-box}' +
    '.dx-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}.dx-head h1{margin:0;font-size:24px;display:flex;align-items:center;gap:10px}' +
    '.dx-hi{width:36px;height:36px;border-radius:9px;background:var(--dg);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:16px}' +
    '.dx-seg{display:flex;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--card)}.dx-seg button{border:0;background:transparent;color:var(--ink);padding:8px 14px;font-size:13px;border-right:1px solid var(--line)}.dx-seg button:last-child{border:0}.dx-seg button.on{background:var(--dg);color:#fff;font-weight:600}' +
    '.dx-cust{display:flex;gap:8px;align-items:center;margin:-4px 0 12px;font-size:13px}.dx-cust input{padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink)}' +
    '.dx-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:14px}.dx-kpi,.dx-card,.dx-ai{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow)}' +
    '.dx-kpi{display:flex;align-items:center;gap:12px;padding:14px 16px;position:relative;overflow:hidden;min-width:0}.dx-kic{width:52px;height:52px;border-radius:50%;color:#fff;display:flex;align-items:center;justify-content:center;font-size:21px;flex:none}' +
    '.dx-kic.g{background:#1b7f3a}.dx-kic.b{background:#2f80ed}.dx-kic.g2{background:#2e9e47}.dx-kic.p{background:#8e44ad}.dx-kb{min-width:0;position:relative;z-index:1}.dx-kl{font-size:14px;font-weight:600}.dx-kv{font-size:28px;font-weight:700;line-height:1.15}' +
    '.dx-spark{position:absolute;right:8px;bottom:8px;width:44%;height:46px}.dx-delta{font-size:12px;font-weight:600}.dx-delta.up{color:#1b7f3a}.dx-delta.down{color:#c0392b}.dx-delta.flat{color:var(--ink-soft);font-weight:400}' +
    '.dx-g3{display:grid;grid-template-columns:1.1fr 1fr 1.1fr;gap:14px;margin-bottom:14px}.dx-g2{display:grid;grid-template-columns:1fr 1.25fr;gap:14px}' +
    '.dx-card{padding:14px 16px;min-width:0}.dx-ct{display:flex;align-items:center;gap:8px;margin-bottom:10px}.dx-ct h3{margin:0;font-size:17px;flex:1}.dx-ci{color:var(--dg);font-size:18px}.dx-ct a{font-size:12px;color:var(--dg);cursor:pointer;font-weight:600;white-space:nowrap}' +
    '.dx-card.warn .dx-ci{color:#d93025}.dx-fwrap{display:flex;gap:14px;align-items:center}.dx-funnel{width:46%;max-width:210px;flex:none}.dx-flg{flex:1;font-size:13px}.dx-flg div,.dx-dlg div{display:flex;align-items:center;gap:8px;padding:5px 0}.dx-flg i,.dx-dlg i{width:9px;height:9px;border-radius:50%;flex:none}.dx-flg b,.dx-dlg b{margin-left:auto}' +
    '.dx-dwrap{display:flex;align-items:center;gap:14px;justify-content:center}.dx-donut{width:150px;flex:none}.dx-dn1{font-size:24px;font-weight:700;fill:var(--ink)}.dx-dn2{font-size:9px;fill:var(--ink-soft)}.dx-dlg{font-size:13px}.dx-dlg div{display:block}.dx-dlg b{display:block;font-size:17px;margin:0 0 6px 17px}.dx-dlg i{display:inline-block;margin-right:8px}' +
    '.dx-trend{width:100%;height:auto}.dx-grid{stroke:var(--line)}.dx-ax{font-size:9px;fill:var(--ink-soft)}' +
    '.dx-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);cursor:default}.dx-row:last-child{border:0}.dx-ri{color:var(--dg);font-size:18px;width:24px;text-align:center}.dx-rm{flex:1;min-width:0}.dx-rm b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dx-rm small,.dx-tbl small{display:block;color:var(--ink-soft);font-size:11.5px;font-weight:400}' +
    '.dx-tag{font-size:11.5px;padding:3px 12px;border-radius:12px;background:#e6f4ea;color:#1b7f3a;font-weight:600;white-space:nowrap}.dx-tag.kMeeting{background:#e6f4ea}.dx-tag.kCall{background:#e3f0fd;color:#1565c0}.dx-tag.kTask{background:#fff1d6;color:#b26a00}.dx-tag.kEmail{background:#e3f0fd;color:#1565c0}.dx-tag.over{background:#fde8e6;color:#c0392b}.dx-tag.soon{background:#e3f0fd;color:#1565c0}' +
    '.dx-date{width:42px;text-align:center;flex:none;line-height:1.1}.dx-date small{display:block;font-size:10px;font-weight:700;color:var(--ink-soft)}.dx-date b{font-size:18px}' +
    '.dx-tbl{width:100%;border-collapse:collapse;font-size:13px}.dx-tbl th{text-align:left;font-size:12px;padding:6px 4px;border-bottom:1px solid var(--line)}.dx-tbl td{padding:8px 4px;border-bottom:1px solid var(--line);vertical-align:middle}.dx-tbl tr:last-child td{border:0}.dx-tbl td:first-child{max-width:130px}' +
    '.dx-pill{font-size:11.5px;padding:3px 10px;border-radius:12px;font-weight:600;white-space:nowrap}.dx-pill.p{background:#fff1d6;color:#b26a00}.dx-pill.n{background:#efe4f8;color:#7b3fa0}.dx-pill.q{background:#e3f0fd;color:#1565c0}.dx-pill.w{background:#e6f4ea;color:#1b7f3a}.dx-pill.l{background:#fde8e6;color:#c0392b}' +
    '.dx-btn{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:6px;padding:4px 12px;font-size:12.5px}.dx-btn:hover{border-color:var(--dg);color:var(--dg)}' +
    '.dx-empty{color:var(--ink-soft);font-size:13px;padding:14px 4px}' +
    '.dx-ai{display:flex;align-items:center;gap:14px;padding:14px 16px;background:linear-gradient(90deg,#eaf6ec,#f6fbf6);border-color:#cfe8d4}.dx-bot{width:70px;height:70px;border-radius:50%;background:var(--dg);color:#fff;font-size:30px;display:flex;align-items:center;justify-content:center;flex:none}.dx-aitx{flex:1;min-width:0;color:#14301b}.dx-aitx h3{margin:0 0 4px;font-size:20px;color:#1b6b30}.dx-aitx p{margin:0;font-size:13.5px}' +
    '.dx-aibtn{background:var(--dg);color:#fff;border:0;border-radius:9px;padding:11px 18px;font-weight:700;white-space:nowrap}.dx-aibtn:hover{filter:brightness(1.1)}' +
    '.dx-people{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center}.dx-person{min-width:0;padding:0 4px;border-right:1px solid var(--line)}.dx-person:last-child{border:0}.dx-av{width:46px;height:46px;border-radius:50%;background:var(--dg2);color:var(--dg);font-weight:700;display:inline-flex;align-items:center;justify-content:center;margin-bottom:4px}.dx-person b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dx-pv{font-size:18px;font-weight:700}' +
    'html[data-theme=dark] .dx-ai{background:linear-gradient(90deg,#1c3025,#1e2b25);border-color:#33453c}html[data-theme=dark] .dx-aitx,html[data-theme=dark] .dx-aitx h3{color:#cdebd6}html[data-theme=dark] .dx-tag,html[data-theme=dark] .dx-pill{filter:brightness(.95)}' +
    '@media(max-width:1180px){.dx-kpis{grid-template-columns:repeat(2,1fr)}.dx-g3{grid-template-columns:1fr 1fr}.dx-g2{grid-template-columns:1fr}}@media(max-width:720px){.dx-kpis,.dx-g3{grid-template-columns:1fr}.dx-people{grid-template-columns:repeat(2,1fr)}.dx-ai{flex-wrap:wrap}.dx-fwrap,.dx-dwrap{flex-wrap:wrap;justify-content:center}.dx-seg{width:100%}.dx-seg button{flex:1;padding:8px 4px}}' +
    '.dx-ni{width:18px;text-align:center;font-size:14px;opacity:.9}#navlist .navitem.active{background:rgba(255,255,255,.14);border-radius:8px;margin:0 8px;padding-left:12px;border-left-color:transparent}#navlist .navitem{padding-left:12px;margin:0 8px;border-radius:8px;border-left-color:transparent}' +
    '#dxQuick{padding:6px 12px 18px}.dx-sai{width:100%;display:flex;gap:10px;align-items:center;text-align:left;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:inherit;border-radius:10px;padding:10px 12px;margin-bottom:10px}.dx-sai i{font-size:18px;color:#7be39a}.dx-sai b{display:block;font-size:13px}.dx-sai small{display:block;font-size:11px;opacity:.75}' +
    '.dx-qh{background:var(--dg,#1b7f3a);color:#fff;font-weight:700;font-size:13px;padding:8px 12px;border-radius:8px 8px 0 0}.dx-qb{display:flex;width:100%;gap:8px;align-items:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-top:0;color:inherit;padding:8px 12px;font-size:13px;text-align:left}.dx-qb:last-child{border-radius:0 0 8px 8px}.dx-qb:hover{background:rgba(255,255,255,.16)}' +
    '#dxAiPanel{position:fixed;right:18px;bottom:18px;width:340px;max-width:calc(100vw - 24px);height:440px;max-height:calc(100vh - 90px);background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.28);z-index:9500;display:none;flex-direction:column;overflow:hidden}#dxAiPanel.open{display:flex}' +
    '.dx-aih{background:#1b7f3a;color:#fff;padding:11px 14px;display:flex;justify-content:space-between;align-items:center}.dx-aih button{background:none;border:0;color:#fff;font-size:20px;line-height:1}.dx-aim{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}.dx-aim .m{max-width:88%;padding:8px 11px;border-radius:12px;font-size:13px;line-height:1.45}.dx-aim .b{background:var(--paper-2);align-self:flex-start}.dx-aim .u{background:#1b7f3a;color:#fff;align-self:flex-end}' +
    '.dx-aiq{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px}.dx-aiq button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:14px;font-size:12px;padding:4px 10px}.dx-aif{display:flex;gap:6px;padding:10px;border-top:1px solid var(--line)}.dx-aif input{flex:1;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}.dx-aif button{background:#1b7f3a;color:#fff;border:0;border-radius:8px;padding:0 14px}';
  var st = document.createElement('style'); st.id = 'dxStyle'; st.textContent = css; document.head.appendChild(st);
})();
