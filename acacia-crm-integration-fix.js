/* Acacia CRM / Books integration rules. Books owns every financial document. */
(function (w) {
  'use strict';
  function esc(v) { return typeof w.esc === 'function' ? w.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); }
  function state() { return typeof w.AcaciaCRMGetState === 'function' ? w.AcaciaCRMGetState() : {}; }
  function db() { return state().DB || w.DB || null; }
  function money(v) { return typeof w.fmtMoney === 'function' ? w.fmtMoney(Number(v || 0)) : 'KES ' + Number(v || 0).toLocaleString(); }
  function dealFor(id) { var d = db(); return d && (d.deals || []).find(function (x) { return String(x.id) === String(id); }); }
  function migrateLegacyInvoiceDeals() { var d = db(); if (!d || d._crmBooksDealMigrationV1) return false; d.deals = d.deals || []; d.archivedBooksInvoiceDeals = d.archivedBooksInvoiceDeals || []; var keep = [], moved = 0; d.deals.forEach(function(x){ if (x && x.source === 'Acacia Books' && x.invoiceNumber) { x._archivedReason = 'Legacy Books invoice incorrectly represented as a CRM Deal'; x._archivedAt = new Date().toISOString(); d.archivedBooksInvoiceDeals.push(x); moved++; } else keep.push(x); }); d.deals = keep; d._crmBooksDealMigrationV1 = true; if (moved && typeof w.save === 'function') w.save(); return moved > 0; }
  function linkedDeal(doc) { return doc && (doc.crmDealId || doc.deal || doc.dealId || doc.referenceDealId) || ''; }
  function booksDocs() {
    var api = w.AcaciaBooksCRM, raw = api && api._t && api._t.build ? api._t.build() : null;
    return raw || { invoices: [], orders: [] };
  }
  function documentRows(dealId) {
    var d = db() || {}, bk = booksDocs(), rows = [], links = d.settings && d.settings.crmBooksDocumentLinks || {};
    function linked(type, doc) { return String(linkedDeal(doc) || links[type + ':' + String(doc.id || doc.no || doc.number || '')] || '') === String(dealId); }
    (d.quotes || []).filter(function (q) { return q.bk && (String(q.deal || q.crmDealId || links['quote:' + String(q.bk || q.id)] || '') === String(dealId)); }).forEach(function (q) {
      var total = Number(q.booksTotal || (typeof w.quoteTotals === 'function' ? w.quoteTotals(q).total : 0));
      rows.push({type:'Quotation', no:q.number, date:q.date, status:q.status, total:total, source:q});
    });
    (bk.orders || []).filter(function (o) { return linked('order', o); }).forEach(function (o) {
      rows.push({type:'Sales Order', no:o.no, date:o.date, status:o.status, total:o.total, source:o});
    });
    (bk.invoices || []).filter(function (i) { return linked('invoice', i); }).forEach(function (i) {
      rows.push({type:'Invoice', no:i.no, date:i.date, status:i.status, total:i.total, paid:i.paid, balance:i.bal, source:i});
    });
    return rows;
  }
  function docsPanel(id) {
    var rows = documentRows(id);
    var html = rows.map(function (r) { return '<tr><td>'+esc(r.type)+'</td><td>'+esc(r.no || '—')+'</td><td>'+esc(r.date || '—')+'</td><td>'+esc(r.status || '—')+'</td><td style="text-align:right">'+money(r.total)+'</td>'+(r.type === 'Invoice' ? '<td style="text-align:right">Paid '+money(r.paid)+'<br>Balance '+money(r.balance)+'</td>' : '<td>—</td>')+'</tr>'; }).join('');
    return '<section class="panel" style="margin-top:14px"><div class="pageheader"><div><h3>Books documents</h3><div class="sub">Official quotations, sales orders and invoices linked to this Deal. Create and edit documents in Acacia Books.</div></div><div class="actions"><span class="pill">Books is source of truth</span><button class="btn btn-sm" onclick="crmLinkBooksDocument(&quot;'+esc(id)+'&quot;)">Link existing document</button></div></div><div class="tablewrap"><table><thead><tr><th>Document</th><th>Number</th><th>Date</th><th>Status</th><th style="text-align:right">Total</th><th>Payment</th></tr></thead><tbody>'+(html || '<tr><td colspan="6" class="empty">No Books documents linked to this Deal yet.</td></tr>')+'</tbody></table></div><div class="sub" style="margin-top:8px">Documents created directly in Books must be linked to a Deal to appear here. Customer-level records remain available under Invoices &amp; Payments.</div></section>';
  }

  /* One-time safe migration: preserve legacy invoice-shadow rows in an archive, not in the sales pipeline. */
  var priorRenderView = w.renderView;
  if (typeof priorRenderView === 'function') w.renderView = function () { migrateLegacyInvoiceDeals(); return priorRenderView.apply(this, arguments); };
  migrateLegacyInvoiceDeals();

  /* CRM quotations are an imported Books register, not a second quotation editor. */
  w.renderQuotes = function (c) {
    var d = db() || {}, list = (d.quotes || []).filter(function (q) { return !!q.bk; }).sort(function (a,b) { return String(b.date||'').localeCompare(String(a.date||'')); });
    var total = list.reduce(function (s,q) { return s + Number(q.booksTotal || (typeof w.quoteTotals === 'function' ? w.quoteTotals(q).total : 0)); }, 0);
    c.innerHTML = '<div class="pageheader"><div><h1>Quotations</h1><div class="sub">'+list.length+' quotations · '+money(total)+' · imported from Acacia Books</div></div><div class="actions"><button class="btn" onclick="AcaciaBooksCRM.refresh()">Refresh from Books</button></div></div><div class="panel"><div class="sub">Quotations are created, edited, accepted and issued in Acacia Books. CRM displays a synchronised, read-only copy.</div></div>'+(list.length ? '<div class="tablewrap"><table><thead><tr><th>Number</th><th>Customer</th><th>Date</th><th>Valid until</th><th>Total</th><th>Status</th><th>Linked Deal</th></tr></thead><tbody>'+list.map(function(q){var dl=dealFor(q.deal||q.crmDealId);return '<tr><td>'+esc(q.number)+'</td><td>'+esc(q.customerName||'—')+'</td><td>'+esc(q.date||'—')+'</td><td>'+esc(q.validUntil||'—')+'</td><td>'+money(q.booksTotal || (typeof w.quoteTotals==='function'?w.quoteTotals(q).total:0))+'</td><td>'+esc(q.status||'—')+'</td><td>'+(dl?'<span class="rowlink" onclick="goTo(\'deal-detail\',{type:\'deal\',id:\''+esc(dl.id)+'\'})">'+esc(dl.name)+'</span>':'Not linked')+'</td></tr>';}).join('')+'</tbody></table></div>' : '<div class="panel"><div class="empty">No Books quotations found. Use Refresh from Books after creating a quotation.</div></div>');
  };
  w.openQuoteForm = function () { if (w.toast) w.toast('Quotations must be created in Acacia Books. CRM displays them after synchronisation.'); };
  w.setQuoteStatus = function () { if (w.toast) w.toast('Quotation status is controlled in Acacia Books. Refresh CRM to see the latest status.'); };
  w.editQuoteMeta = function () { if (w.toast) w.toast('Edit this quotation in Acacia Books.'); };
  w.saveQuoteText = function () { if (w.toast) w.toast('Edit quotation notes in Acacia Books.'); };
  w.addQuoteItem = w.addQuoteProduct = w.removeQuoteItem = w.updateQuoteItem = function () { if (w.toast) w.toast('Quotation line items are managed in Acacia Books.'); };
  w.quoteToDeal = function (id) {
    var d = db(), q = (d && d.quotes || []).find(function(x){return String(x.id)===String(id);});
    if (!q) return;
    if (q.deal && dealFor(q.deal)) { w.goTo('deal-detail',{type:'deal',id:q.deal}); return; }
    var options = (d.deals || []).filter(function(x){return x.stage!=='Closed Lost';});
    if (!options.length) { if(w.toast)w.toast('Create a Deal first, then link this Books quotation to it.'); return; }
    var pick = prompt('Enter the Deal name or ID to link this Books quotation:'); if (!pick) return;
    var match = options.find(function(x){return String(x.id)===pick || String(x.name||'').toLowerCase()===pick.toLowerCase();});
    if (!match) { if(w.toast)w.toast('No matching Deal found. No changes made.'); return; }
    q.deal = match.id; q.crmDealId = match.id; if(w.save)w.save(); if(w.renderView)w.renderView();
  };
  w.renderQuoteDetail = function (c) {
    var d = db() || {}, q = (d.quotes || []).find(function(x){return state().detail && String(x.id)===String(state().detail.id);});
    if (!q) { w.goTo('quotes'); return; }
    var dl = dealFor(q.deal || q.crmDealId), total = Number(q.booksTotal || (typeof w.quoteTotals==='function'?w.quoteTotals(q).total:0));
    c.innerHTML = '<div class="pageheader"><div><div class="sub"><span class="rowlink" onclick="goTo(\'quotes\')">← Quotations</span></div><h1>'+esc(q.number)+' <span class="pill">'+esc(q.status||'—')+'</span></h1><div class="sub">'+esc(q.customerName||'—')+' · '+esc(q.date||'—')+' · valid until '+esc(q.validUntil||'—')+'</div></div><div class="actions"><button class="btn" onclick="AcaciaBooksCRM.refresh()">Refresh from Books</button></div></div><div class="panel"><h3>Books quotation details</h3><div class="fieldsgrid"><div><div class="k">Total</div><div class="v">'+money(total)+'</div></div><div><div class="k">Customer</div><div class="v">'+esc(q.customerName||'—')+'</div></div><div><div class="k">Source</div><div class="v">Acacia Books</div></div><div><div class="k">Deal</div><div class="v">'+(dl?esc(dl.name):'Not linked')+'</div></div></div><p class="sub">This is a read-only copy. Make changes to the original quotation in Acacia Books.</p><button class="btn" onclick="quoteToDeal(\''+esc(q.id)+'\')">'+(dl?'Open linked Deal':'Link to existing Deal')+'</button></div><div class="panel"><h3>Line items</h3><div class="tablewrap"><table><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Discount</th></tr></thead><tbody>'+(q.items||[]).map(function(i){return '<tr><td>'+esc(i.desc||'')+'</td><td>'+Number(i.qty||0)+'</td><td>'+money(i.price)+'</td><td>'+Number(i.discount||0)+'%</td></tr>';}).join('')+'</tbody></table></div></div>';
  };

  /* Deals are sales opportunities only: no invoice numbers, tax lines or payment terms. */
  w.openDealForm = function (id) {
    var d = db() || {}, st = state(), old = id ? dealFor(id) : null, stages = st.stages || ['Qualification','Needs Analysis','Proposal','Negotiation','Closed Won','Closed Lost'];
    var escv = function(k){return esc(old && old[k] != null ? old[k] : '');};
    var accountOptions = (d.accounts || []).map(function(a){return '<option value="'+esc(a.id)+'" '+(old&&old.account===a.id?'selected':'')+'>'+esc(a.name)+'</option>';}).join('');
    var contactOptions = (d.contacts || []).map(function(a){return '<option value="'+esc(a.id)+'" '+(old&&old.contact===a.id?'selected':'')+'>'+esc([a.first,a.last].filter(Boolean).join(' ') || a.companyName || a.email)+'</option>';}).join('');
    var body = '<div class="formgrid"><div class="field full"><label>Deal name *</label><input id="crm_deal_name" value="'+escv('name')+'"></div><div class="field"><label>Account</label><select id="crm_deal_account"><option value="">— None —</option>'+accountOptions+'</select></div><div class="field"><label>Contact</label><select id="crm_deal_contact"><option value="">— None —</option>'+contactOptions+'</select></div><div class="field"><label>Expected deal value</label><input id="crm_deal_amount" type="number" min="0" step="0.01" value="'+escv('amount')+'"></div><div class="field"><label>Probability (%)</label><input id="crm_deal_probability" type="number" min="0" max="100" value="'+(old?Number(old.probability||0):20)+'"></div><div class="field"><label>Pipeline stage</label><select id="crm_deal_stage">'+stages.map(function(x){return '<option '+(old&&old.stage===x?'selected':'')+'>'+esc(x)+'</option>';}).join('')+'</select></div><div class="field"><label>Expected closing date</label><input id="crm_deal_closing" type="date" value="'+escv('closing')+'"></div><div class="field"><label>Deal type</label><select id="crm_deal_type">'+['New Business','Upsell','Renewal'].map(function(x){return '<option '+(old&&old.type===x?'selected':'')+'>'+x+'</option>';}).join('')+'</select></div><div class="field"><label>Owner</label><input id="crm_deal_owner" value="'+esc(old?old.owner:((state().user||{}).name||''))+'"></div><div class="field full"><label>Next step</label><input id="crm_deal_next" value="'+escv('nextStep')+'"></div><div class="field full"><label>Description</label><textarea id="crm_deal_description">'+escv('description')+'</textarea></div></div>';
    w.openModal(old?'Edit Deal':'New Deal', body, function(){
      var val = function(id){var el=document.getElementById(id);return el?el.value.trim():'';};
      var name=val('crm_deal_name'); if(!name){if(w.toast)w.toast('Deal name is required.');return false;}
      var probability=Math.max(0,Math.min(100,Number(val('crm_deal_probability')||0)));
      var data={name:name,account:val('crm_deal_account'),contact:val('crm_deal_contact'),amount:Math.max(0,Number(val('crm_deal_amount')||0)),probability:probability,stage:val('crm_deal_stage'),closing:val('crm_deal_closing'),type:val('crm_deal_type'),owner:val('crm_deal_owner'),nextStep:val('crm_deal_next'),description:val('crm_deal_description')};
      if(data.stage==='Closed Won')data.probability=100; if(data.stage==='Closed Lost')data.probability=0;
      if(old){Object.assign(old,data);} else {data.id=typeof w.uid==='function'?w.uid('deal'):'deal_'+Date.now();data.created=typeof w.todayISO==='function'?w.todayISO():new Date().toISOString().slice(0,10);data.source='Manual Entry';d.deals=d.deals||[];d.deals.push(data);}
      if(typeof w.save==='function')w.save(); if(typeof w.goTo==='function')w.goTo('deal-detail',{type:'deal',id:old?old.id:data.id}); return true;
    });
  };
  /* Deal detail is opportunity-focused; financial documents appear only in a separate linked panel. */
  var oldDetail = w.renderDealDetail;
  w.renderDealDetail = function (c) {
    if (typeof oldDetail === 'function') oldDetail(c);
    Array.prototype.slice.call(c.querySelectorAll('.panel')).forEach(function(p){var h=p.querySelector('h3');if(h && /^Invoice\b/i.test(h.textContent.trim()))p.remove();});
    var detail = state().detail, id = detail && detail.id; if (id) c.insertAdjacentHTML('beforeend', docsPanel(id));
  };
  w.crmLinkBooksDocument = function (dealId) {
    var d = db(); if (!d || !dealFor(dealId)) return;
    var type = (w.prompt('Document type: quotation, order or invoice') || '').trim().toLowerCase();
    var key = type === 'quotation' ? 'quote' : type;
    if (['quote','order','invoice'].indexOf(key) < 0) { if(w.toast)w.toast('Choose quotation, order or invoice.'); return; }
    var number = (w.prompt('Enter the exact Books document number') || '').trim(); if (!number) return;
    var doc = null, docId = '';
    if (key === 'quote') { doc = (d.quotes || []).find(function(q){return q.bk && String(q.number) === number;}); docId = doc && (doc.bk || doc.id); }
    else { var list = key === 'order' ? booksDocs().orders : booksDocs().invoices; doc = list.find(function(x){return String(x.no) === number || String(x.id) === number;}); docId = doc && doc.id; }
    if (!doc) { if(w.toast)w.toast('That Books document was not found in the latest CRM sync. Refresh from Books and try again.'); return; }
    d.settings = d.settings || {}; d.settings.crmBooksDocumentLinks = d.settings.crmBooksDocumentLinks || {};
    var linkKey = key + ':' + String(docId);
    var existing = d.settings.crmBooksDocumentLinks[linkKey], documentDeal = linkedDeal(doc) || (key === 'quote' ? doc.deal : '');
    if ((existing && existing !== dealId) || (documentDeal && documentDeal !== dealId)) { if(w.toast)w.toast('This document is already linked to another Deal. Remove that link first.'); return; }
    d.settings.crmBooksDocumentLinks[linkKey] = dealId;
    if (key === 'quote') { doc.deal = dealId; doc.crmDealId = dealId; }
    if (typeof w.save === 'function') w.save(); if (typeof w.renderView === 'function') w.renderView(); if(w.toast)w.toast('Books document linked to Deal.');
  };

  /* Do not turn Books invoices into CRM Deals or push CRM Deals as invoices. */
  w.AcaciaCRMBooksIntegration = { documentRows: documentRows, refresh: function(){ if(w.AcaciaBooksCRM)w.AcaciaBooksCRM.refresh(); } };
})(window);
