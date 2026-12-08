/* Acacia CRM growth pack: customer portal workspace, commissions, email workspace,
   support centre, expanded insights and mobile refinements. Uses the existing CRM store.
   Secure portal authentication and provider-backed email delivery require server endpoints. */
(function (w) {
  'use strict';
  if (w.AcaciaGrowth) return;
  const esc = s => (typeof window.esc === 'function' ? window.esc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
  const money = n => typeof w.fmtMoney === 'function' ? w.fmtMoney(Number(n || 0)) : 'KES ' + Number(n || 0).toLocaleString('en-KE');
  const me = () => CURRENT_USER || {};
  const store = () => { if (!DB) return null; DB.growth = DB.growth || { commissionRules: {}, commissionPayments: [], portalInvites: [], emailLog: [] }; return DB.growth; };
  const persist = msg => { if (typeof w.save === 'function') w.save(); if (msg && typeof w.toast === 'function') w.toast(msg); };
  const uid = p => (typeof w.uid === 'function' ? w.uid(p || 'gr') : (p || 'gr') + '_' + Date.now() + '_' + Math.random().toString(36).slice(2,8));
  const card = (title, sub, body) => `<section class="panel"><h3>${title}</h3><div class="muted" style="margin:-5px 0 14px">${sub}</div>${body}</section>`;
  const field = (label, id, type='text', value='') => `<label class="field"><span>${label}</span><input id="${id}" type="${type}" value="${esc(value)}"></label>`;
  const btn = (label, fn, cls='btn btn-primary btn-sm') => `<button class="${cls}" type="button" onclick="${fn}">${label}</button>`;
  const rows = arr => arr.length ? arr.join('') : '<tr><td colspan="6" class="muted">No records yet.</td></tr>';

  function commissions(c) {
    const g=store(), deals=(DB.deals||[]), users=(typeof w.companyUsers==='function'?w.companyUsers():[]);
    const won=deals.filter(d=>d.stage==='Closed Won');
    const owners=[...new Set(won.map(d=>d.owner||'Unassigned').concat(users.map(u=>u.name)))].filter(Boolean);
    const total=won.reduce((s,d)=>s+Number(d.amount||0),0);
    const earned=won.reduce((s,d)=>s+Number(d.amount||0)*Number(g.commissionRules[d.owner||'']||0)/100,0);
    const trs=won.map(d=>{const pct=Number(g.commissionRules[d.owner||'']||0), amt=Number(d.amount||0)*pct/100, paid=g.commissionPayments.some(x=>x.dealId===d.id);return `<tr><td>${esc(d.name)}</td><td>${esc(d.owner||'Unassigned')}</td><td>${money(d.amount)}</td><td>${pct.toFixed(2)}%</td><td>${money(amt)}</td><td><span class="pill ${paid?'success':'warning'}">${paid?'Paid':'Unpaid'}</span> ${!paid?`<button class="btn btn-sm" onclick="acxCommissionPay('${esc(d.id)}')">Mark paid</button>`:''}</td></tr>`;});
    c.innerHTML=`<div class="pagehead"><div><h1>Sales Commissions</h1><p>Calculate commission from Closed Won deals and track payment status.</p></div></div>
      <div class="kpi-grid"><div class="kpi"><div class="kpi-label">Won revenue</div><div class="kpi-value">${money(total)}</div></div><div class="kpi"><div class="kpi-label">Estimated commission</div><div class="kpi-value">${money(earned)}</div></div><div class="kpi"><div class="kpi-label">Won deals</div><div class="kpi-value">${won.length}</div></div></div>
      ${card('Commission rates','Set a percentage for each salesperson. Rates apply to Closed Won deal amounts.',`<div class="formgrid">${owners.map((o,i)=>`<label class="field"><span>${esc(o)} (%)</span><input type="number" min="0" max="100" step="0.01" id="acx_rate_${i}" value="${Number(g.commissionRules[o]||0)}"></label>`).join('')}</div>${btn('Save commission rates',`acxSaveRates(${JSON.stringify(owners).replace(/"/g,'&quot;')})`)}`)}
      ${card('Commission ledger','Commission is calculated from deal owner and won amount. Review before marking payment.',`<div class="table-wrap"><table><thead><tr><th>Deal</th><th>Owner</th><th>Deal value</th><th>Rate</th><th>Commission</th><th>Payment</th></tr></thead><tbody>${rows(trs)}</tbody></table></div>${btn('Export commission CSV','acxCommissionExport()','btn btn-sm')}`)}`;
  }
  function portal(c) {
    const g=store(), invites=g.portalInvites, accounts=DB.accounts||[], contacts=DB.contacts||[];
    c.innerHTML=`<div class="pagehead"><div><h1>Customer Portal</h1><p>Prepare customer-facing access and review the information intended for sharing.</p></div></div>
      <div class="notice" style="padding:12px;border-radius:10px;background:var(--panel-2,var(--surface));margin-bottom:14px"><b>Connection status: setup required.</b> Secure customer sign-in, private document access and live deal synchronisation need a server-side portal endpoint. This workspace does not expose CRM records publicly or create fake access links.</div>
      ${card('Prepare a customer invitation','Choose a contact and create an invitation record for your portal rollout.',`<div class="formgrid"><label class="field"><span>Customer contact</span><select id="acx_portal_contact"><option value="">Select contact</option>${contacts.map(x=>`<option value="${esc(x.id)}">${esc((x.first||'')+' '+(x.last||''))} — ${esc(x.email||'No email')}</option>`).join('')}</select></label><label class="field"><span>Portal access</span><select id="acx_portal_scope"><option value="quotes">Quotations and deal progress</option><option value="account">Account summary</option></select></label></div><p class="muted">Invitation is saved as pending setup; no public URL or login is issued until secure backend support is connected.</p>${btn('Save invitation','acxPortalInvite()')}`)}
      ${card('Invitation register','Pending invitations prepared for the future secure portal.',`<div class="table-wrap"><table><thead><tr><th>Contact</th><th>Email</th><th>Access</th><th>Status</th><th>Created</th></tr></thead><tbody>${rows(invites.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${esc(x.scope)}</td><td><span class="pill warning">${esc(x.status)}</span></td><td>${esc(x.created)}</td></tr>`))}</tbody></table></div>`)}`;
  }
  function email(c) {
    const contacts=DB.contacts||[], accounts=DB.accounts||[];
    c.innerHTML=`<div class="pagehead"><div><h1>Email Workspace</h1><p>Prepare customer emails, launch your configured mail app and keep a CRM activity log.</p></div></div>
      <div class="notice" style="padding:12px;border-radius:10px;background:var(--panel-2,var(--surface));margin-bottom:14px"><b>Delivery mode: email application.</b> This version opens your default mail app using a mailto draft. Direct sending, delivery tracking and templates require an email provider/API connection.</div>
      ${card('Compose email','Select a contact or enter a recipient. The message is not sent until you send it in your email application.',`<div class="formgrid"><label class="field"><span>Contact</span><select id="acx_mail_contact" onchange="acxMailPick()"><option value="">Choose contact (optional)</option>${contacts.map(x=>`<option value="${esc(x.id)}">${esc((x.first||'')+' '+(x.last||''))} — ${esc(x.email||'No email')}</option>`).join('')}</select></label>${field('To','acx_mail_to','email')}${field('Subject','acx_mail_subject') }<label class="field" style="grid-column:1/-1"><span>Message</span><textarea id="acx_mail_body" rows="7" style="width:100%"></textarea></label></div>${btn('Open in email app','acxMailSend()')}`)}
      ${card('Email activity log','Emails launched from this workspace are recorded as prepared, not confirmed delivered.',`<div class="table-wrap"><table><thead><tr><th>Recipient</th><th>Subject</th><th>Status</th><th>Date</th></tr></thead><tbody>${rows((store().emailLog||[]).slice().reverse().map(x=>`<tr><td>${esc(x.to)}</td><td>${esc(x.subject)}</td><td>Opened in mail app</td><td>${esc(x.date)}</td></tr>`))}</tbody></table></div>`)}`;
  }
  function support(c) {
    c.innerHTML=`<div class="pagehead"><div><h1>Customer Support</h1><p>Open the Acacia Support conversation panel and manage customer assistance.</p></div></div>
      ${card('Support conversations','The existing Acacia Support panel connects to its configured ticket service.',`<p>Use the support panel to create a conversation, reply to existing tickets and follow updates.</p>${btn('Open support chat','acxGrowthOpenSupport()')}`)}
      ${card('Support follow-up','Track customer issues as CRM activities until a dedicated agent ticket queue is connected.',`<p>Create a task or call against the customer account/contact from the relevant record page. Use the Activities section to assign an owner and due date.</p>${btn('Go to tasks',"goTo('tasks')",'btn btn-sm')}`)}`;
  }
  function insights(c) {
    const deals=DB.deals||[], leads=DB.leads||[], won=deals.filter(d=>d.stage==='Closed Won'), open=deals.filter(d=>!/^Closed/.test(d.stage));
    const total=arr=>arr.reduce((s,x)=>s+Number(x.amount||0),0), byOwner={};
    won.forEach(d=>{const k=d.owner||'Unassigned';byOwner[k]=(byOwner[k]||0)+Number(d.amount||0);});
    const ownerRows=Object.keys(byOwner).sort((a,b)=>byOwner[b]-byOwner[a]).map(k=>`<tr><td>${esc(k)}</td><td>${money(byOwner[k])}</td></tr>`);
    const src={}; leads.forEach(l=>{const k=l.source||'Unspecified';src[k]=(src[k]||0)+1;});
    const sourceRows=Object.keys(src).sort((a,b)=>src[b]-src[a]).map(k=>`<tr><td>${esc(k)}</td><td>${src[k]}</td></tr>`);
    c.innerHTML=`<div class="pagehead"><div><h1>Growth Insights</h1><p>Sales performance, lead sources and pipeline health from your CRM records.</p></div></div>
      <div class="kpi-grid"><div class="kpi"><div class="kpi-label">Won revenue</div><div class="kpi-value">${money(total(won))}</div></div><div class="kpi"><div class="kpi-label">Open pipeline</div><div class="kpi-value">${money(total(open))}</div></div><div class="kpi"><div class="kpi-label">Lead conversion</div><div class="kpi-value">${leads.length?Math.round(leads.filter(l=>l.status==='Converted').length/leads.length*100):0}%</div></div><div class="kpi"><div class="kpi-label">Open deals</div><div class="kpi-value">${open.length}</div></div></div>
      <div class="grid-2">${card('Won revenue by salesperson','Based on Closed Won deals.',`<table><thead><tr><th>Salesperson</th><th>Revenue</th></tr></thead><tbody>${rows(ownerRows)}</tbody></table>`)}${card('Lead sources','Number of leads attributed to each source.',`<table><thead><tr><th>Source</th><th>Leads</th></tr></thead><tbody>${rows(sourceRows)}</tbody></table>`)}</div>
      ${card('Pipeline quality','Current open pipeline grouped by stage.',`<div class="table-wrap"><table><thead><tr><th>Stage</th><th>Deals</th><th>Value</th></tr></thead><tbody>${rows([...new Set(open.map(d=>d.stage))].map(s=>{const a=open.filter(d=>d.stage===s);return `<tr><td>${esc(s)}</td><td>${a.length}</td><td>${money(total(a))}</td></tr>`;}))}</tbody></table></div>`)}`;
  }
  function addNav() {
    if (!Array.isArray(NAV)) return;
    if (NAV.some(s=>(s.items||[]).some(i=>i.id==='commissions'))) return;
    NAV.push({group:'Growth',items:[{id:'customer-portal',label:'Customer Portal'},{id:'commissions',label:'Sales Commissions'},{id:'email-workspace',label:'Email Workspace'},{id:'support-centre',label:'Customer Support'},{id:'growth-insights',label:'Growth Insights'}]});
    if (typeof NAV_DETAIL_BASE !== 'undefined') Object.assign(NAV_DETAIL_BASE, {'customer-portal':'customer-portal',commissions:'commissions','email-workspace':'email-workspace','support-centre':'support-centre','growth-insights':'growth-insights'});
    if (typeof ROLE_NAV !== 'undefined') {
      ROLE_NAV['Sales Manager'].push('customer-portal','commissions','email-workspace','support-centre','growth-insights');
      ROLE_NAV['Salesperson'].push('email-workspace','growth-insights');
      ROLE_NAV['Marketing'].push('email-workspace','growth-insights');
      ROLE_NAV['Support'].push('customer-portal','email-workspace','support-centre');
    }
    if (typeof renderNav === 'function') renderNav();
  }
  function addViews() {
    const old=renderView; if(typeof old!=='function'||old._growthWrapped)return;
    const wrap=function(){const v=currentView; if(['commissions','customer-portal','email-workspace','support-centre','growth-insights'].includes(v)){const c=document.getElementById('content'); if(!c)return; c.innerHTML=''; ({commissions, 'customer-portal':portal,'email-workspace':email,'support-centre':support,'growth-insights':insights})[v](c);return;} return old.apply(this,arguments);}; wrap._growthWrapped=true; renderView=wrap;
  }
  w.acxSaveRates=function(names){names.forEach((n,i)=>{const el=document.getElementById('acx_rate_'+i);if(el)store().commissionRules[n]=Math.max(0,Math.min(100,Number(el.value)||0));});persist('Commission rates saved.');renderView();};
  w.acxCommissionPay=function(id){const d=(DB.deals||[]).find(x=>String(x.id)===String(id));if(!d)return;const g=store();if(!g.commissionPayments.some(x=>x.dealId===id))g.commissionPayments.push({dealId:id,paidAt:new Date().toISOString(),paidBy:me().name||me().email});persist('Commission marked paid.');renderView();};
  w.acxCommissionExport=function(){const g=store(),a=(DB.deals||[]).filter(d=>d.stage==='Closed Won'),lines=[['Deal','Owner','Deal value','Rate','Commission','Status'],...a.map(d=>{const r=Number(g.commissionRules[d.owner||'']||0);return[d.name,d.owner,d.amount,r+'%',Number(d.amount||0)*r/100,g.commissionPayments.some(x=>x.dealId===d.id)?'Paid':'Unpaid'];})];const csv=lines.map(r=>r.map(v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"').join(',')).join('\r\n');const blob=new Blob([csv],{type:'text/csv'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='acacia-commission-ledger.csv';link.click();URL.revokeObjectURL(url);};
  w.acxPortalInvite=function(){const id=document.getElementById('acx_portal_contact').value,ct=(DB.contacts||[]).find(x=>String(x.id)===String(id));if(!ct){alert('Select a customer contact first.');return;}const g=store();g.portalInvites.push({id:uid('pi'),name:[ct.first,ct.last].filter(Boolean).join(' '),email:ct.email||'',scope:document.getElementById('acx_portal_scope').value,status:'Pending secure portal setup',created:new Date().toLocaleString('en-KE')});persist('Invitation preparation saved. No login link has been issued.');renderView();};
  w.acxGrowthOpenSupport=function(){if(w.acxOpenSupportPanel){w.acxOpenSupportPanel();return;}const s=document.createElement('script');s.src='acacia-support.js';s.onload=function(){if(w.acxOpenSupportPanel)w.acxOpenSupportPanel();else alert('Support panel could not be started.');};s.onerror=function(){alert('Could not load the support panel.');};document.head.appendChild(s);};
  w.acxMailPick=function(){const id=document.getElementById('acx_mail_contact').value,ct=(DB.contacts||[]).find(x=>String(x.id)===String(id));if(ct){document.getElementById('acx_mail_to').value=ct.email||'';}};
  w.acxMailSend=function(){const to=document.getElementById('acx_mail_to').value.trim(),subject=document.getElementById('acx_mail_subject').value.trim(),body=document.getElementById('acx_mail_body').value;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)){alert('Enter a valid recipient email.');return;}store().emailLog.push({to,subject,date:new Date().toLocaleString('en-KE')});persist('Email draft prepared. Complete sending in your email application.');w.location.href='mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);renderView();};
  w.AcaciaGrowth={init:function(){addNav();addViews();},version:'1.0.0'};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(w.AcaciaGrowth.init,0));else setTimeout(w.AcaciaGrowth.init,0);
  const style=document.createElement('style');style.textContent=`@media(max-width:840px){#content .formgrid{grid-template-columns:1fr!important}#content .table-wrap{overflow-x:auto}#content table{min-width:620px}#content .pagehead{gap:10px;align-items:flex-start;flex-wrap:wrap}#content .kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}#content .grid-2{grid-template-columns:1fr!important}#content button,#content input,#content select,#content textarea{min-height:40px}}@media(max-width:480px){#content .kpi-grid{grid-template-columns:1fr 1fr!important}#content .panel{padding:13px!important}}`;document.head.appendChild(style);
})(window);
