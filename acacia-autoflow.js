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
