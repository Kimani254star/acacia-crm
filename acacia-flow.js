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
