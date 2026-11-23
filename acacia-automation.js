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
