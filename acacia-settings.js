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
