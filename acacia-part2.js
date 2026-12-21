/* ===== acacia-crm-plus.js ===== */
/* =========================================================
   ACACIA BOOKS CRM — PLUS
   Loaded after script.js. Adds:
   1. My Day  – overdue, due today, follow-ups, closing soon, stale deals
   2. Quick contact – Call / WhatsApp / Email buttons on lead, account, deal
   3. Notes + tags on leads, accounts and deals
   4. Lost-reason capture when a deal is marked Closed Lost
   5. Insights – win rate, sales cycle, loss reasons, source conversion, leaderboard
   6. Data Quality – find and merge duplicate leads, contacts and accounts
   ========================================================= */
(function(){
  "use strict";

  /* ---------- helpers ---------- */
  const E = s => (typeof esc==="function") ? esc(s) : String(s==null?"":s);
  const digits = s => String(s||"").replace(/\D/g,"");
  function waNumber(p){
    let raw = String(p||"").trim(); if(!raw) return "";
    const plus = raw.startsWith("+");
    let d = digits(raw);
    if(!d) return "";
    if(plus) return d;
    if(d.startsWith("00")) return d.slice(2);
    if(d.startsWith("0")) return "254"+d.slice(1);
    if(d.length===9) return "254"+d;
    return d;
  }
  function daysBetween(aISO, bISO){
    const a = new Date(aISO+"T00:00:00"), b = new Date(bISO+"T00:00:00");
    return Math.round((b-a)/86400000);
  }
  function addDays(iso, n){ const d=new Date(iso+"T00:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
  function ensure(){ if(!DB) return; DB.notes = DB.notes||[]; DB.tags = DB.tags||{}; }
  const isOpenDeal = d => d.stage!=="Closed Won" && d.stage!=="Closed Lost";
  const canEdit = type => canManage(type);

  /* ---------- navigation ---------- */
  const first = NAV[0];
  if(first && !first.items.some(i=>i.id==="myday")) first.items.push({id:"myday", label:"My Day"});
  const rep = NAV.find(s=>s.group==="Reports");
  if(rep && !rep.items.some(i=>i.id==="insights")) rep.items.push({id:"insights", label:"Insights"});
  const st = NAV.find(s=>s.group==="Settings");
  if(st && !st.items.some(i=>i.id==="dataquality")){
    const idx = st.items.findIndex(i=>i.id==="settings");
    st.items.splice(idx<0?st.items.length:idx+1, 0, {id:"dataquality", label:"Data Quality"});
  }
  Object.keys(ROLE_NAV).forEach(r=>{
    const l = ROLE_NAV[r];
    if(!l.includes("myday")) l.push("myday");
    if((r==="Sales Manager"||r==="Marketing") && !l.includes("insights")) l.push("insights");
    if(r==="Sales Manager" && !l.includes("dataquality")) l.push("dataquality");
  });
  if(typeof PALETTE_PAGES!=="undefined"){
    [["myday","My Day"],["insights","Insights"],["dataquality","Data Quality"]].forEach(p=>{
      if(!PALETTE_PAGES.some(x=>x[0]===p[0])) PALETTE_PAGES.push(p);
    });
  }

  /* ---------- MY DAY ---------- */
  function lastTouch(d){
    let best = d.created||"";
    DB.timeline.forEach(t=>{ if((t.entity===d.id||(d.account&&t.entity===d.account)) && t.date>best) best=t.date; });
    DB.activities.forEach(a=>{ if(a.related===d.id && a.due && a.due<=todayISO() && a.due>best) best=a.due; });
    (DB.notes||[]).forEach(n=>{ if(n.entity===d.id && n.date.slice(0,10)>best) best=n.date.slice(0,10); });
    return best;
  }
  function renderMyDay(c){
    ensure();
    const t = todayISO(), soon = addDays(t,7);
    const pick = l => scopeOwn(l).filter(x=>!dayOwner || x.owner===dayOwner);
    const acts = pick(DB.activities).filter(a=>!a.done);
    const overdue = acts.filter(a=>a.due<t).sort((a,b)=>a.due.localeCompare(b.due));
    const today = acts.filter(a=>a.due===t);
    const upcoming = acts.filter(a=>a.due>t && a.due<=soon).sort((a,b)=>a.due.localeCompare(b.due));
    const fu = pick(DB.leads).filter(l=>l.nextFollowup && l.nextFollowup<=t && l.status!=="Converted" && l.status!=="Lost" && l.status!=="Unqualified")
              .sort((a,b)=>a.nextFollowup.localeCompare(b.nextFollowup));
    const open = pick(DB.deals).filter(isOpenDeal);
    const closing = open.filter(d=>d.closing && d.closing<=soon).sort((a,b)=>a.closing.localeCompare(b.closing));
    const stale = open.map(d=>({d, idle:daysBetween(lastTouch(d), t)})).filter(x=>x.idle>=14).sort((a,b)=>b.idle-a.idle);
    const actRow = a=>{
      const od = a.due<t;
      return `<div class="checklist-item">
        <input type="checkbox" onchange="toggleActivity('${a.id}')" ${canEdit('activities')?'':'disabled'}>
        <div class="cltext"><b>${E(a.kind)}</b> · ${E(a.title)} <span style="color:var(--ink-soft);font-size:11.5px;">(${E(a.owner)})</span></div>
        <span class="cltag ${od?'overdue':''}">${od?'Overdue · ':''}${fmtDate(a.due)}</span></div>`;
    };
    const CUR = window.acxCur ? acxCur() : 'KES';
    const money = l => E(CUR) + ' ' + Math.round(l.reduce((s,d)=>s+Number(d.amount||0),0)).toLocaleString();
    const bar = (n,max) => `<div class="md-bar" style="width:${n?Math.max(4,n/(max||1)*100):0}%"></div>`;
    const cols = items => { const m = Math.max(1,...items.map(i=>i[1])); return `<div class="md-cols">${items.map(i=>`<div><div class="md-col"><div class="${i[1]?'md-bar':'md-none'}" style="height:${i[1]?Math.max(10,i[1]/m*100):100}%"></div></div>${i[0]}<br><b>${i[1]}</b></div>`).join('')}</div>`; };
    const block = (title, count, side, body, empty)=>`<details class="md-card" open><summary><b>${title}</b> (${count})</summary><div class="md-body"><div>${side}</div><div>${count? body : `<div class="md-empty">${empty}</div>`}</div></div></details>`;
    const kpi = (label,n,note)=>`<div class="md-card"><div>${label}</div><div class="md-num">${n}</div><div class="md-dim">${note}</div></div>`;
    const days = [0,1,2,3,4,5,6].map(i=>addDays(t,i+1));
    const dayName = d => new Date(d+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short'});
    const count = (l,f) => l.filter(f).length;
    const owners = [...new Set(scopeOwn(DB.activities).map(x=>x.owner).filter(Boolean))];
    const openActs = overdue.length + today.length + upcoming.length;
    c.innerHTML = `<style>.md{background:#fff;color:#0f172a;padding:20px;border-radius:16px;display:grid;gap:12px}.md h1{margin:0;font-size:30px;color:#0f172a}.md-dim{color:#475569;font-size:12px}.md-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}.md-card{border:1px solid #e2e8f0;border-radius:12px;padding:14px;min-width:0}.md summary{cursor:pointer}.md-num{font-size:24px;font-weight:700}.md-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,3fr);gap:16px;margin-top:10px}@media(max-width:700px){.md-body{grid-template-columns:1fr}}.md-empty{text-align:center;color:#475569;padding:20px}.md-bar{height:9px;border-radius:4px;background:repeating-linear-gradient(45deg,#5ab4d6 0 3px,#2f7fa8 3px 6px)}.md-none{background:#e2e8f0;border-radius:4px}.md-cols{display:flex;gap:6px;text-align:center;font-size:11px}.md-cols>div{flex:1}.md-col{height:60px;display:flex;align-items:flex-end}.md-col>div{width:100%}.md-btn{border:1px solid #e2e8f0;background:#f1f5f9;color:#0f172a;border-radius:10px;padding:8px 12px;font-size:12px}</style>
      <div class="md"><div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px"><div><div class="md-dim">Overview — ${fmtDate(t)}</div><h1>My Day</h1><div class="md-dim">${overdue.length} overdue · ${today.length} due today · ${fu.length} lead follow-ups · ${closing.length} deals closing</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><input class="md-btn" type="search" aria-label="Search" placeholder="Search tasks, deals, leads…" oninput="acxDaySearch(this.value)"><select class="md-btn" aria-label="Owner" onchange="acxDayOwner(this.value)"><option value="">All owners</option>${owners.map(o=>`<option ${o===dayOwner?'selected':''}>${E(o)}</option>`).join('')}</select><button class="md-btn" onclick="acxDayExport()">↓ Export</button>${canEdit('activities')?`<button class="md-btn" style="background:#5ee0a0" onclick="openActivityForm('Task')">+ Quick task</button>`:''}</div></div>
      <div class="md-grid">${kpi('Overdue',overdue.length,overdue.length?'Needs action':'On track')}${kpi('Due today',today.length,upcoming.length+' more in 7 days')}${kpi('Deals closing in 7 days',closing.length,money(closing))}${kpi('Stale deals (14+ days)',stale.length,'of '+open.length+' open')}</div>
      ${block('Overdue', overdue.length, `<div class="md-num">${openActs?Math.round(overdue.length/openActs*100):0}%</div><div class="md-dim">of activities due</div>`, overdue.map(actRow).join(''), 'Nothing overdue. Nice.')}
      ${block('Due today', today.length, cols(['Task','Call','Meeting'].map(k=>[k,count(today,x=>x.kind===k)])), today.map(actRow).join(''), 'No tasks, calls or meetings due today.')}
      ${block('Leads to follow up', fu.length, [...new Set(fu.map(l=>l.status))].map(k=>{const n=count(fu,l=>l.status===k); return `<div class="md-dim">${E(k)} · ${n}</div>${bar(n,fu.length)}`;}).join(''), fu.map(l=>`<div class="listrow" style="cursor:pointer" onclick="goTo('lead-detail',{type:'lead',id:'${l.id}'})"><div class="main"><div class="title rowlink">${E(l.name)} · ${E(l.company)}</div><div class="meta">${E(l.status)} · follow-up ${fmtDate(l.nextFollowup)}${l.nextFollowup<t?' (late)':''}</div></div></div>`).join(""), 'No leads waiting for a follow-up.')}
      ${block('Deals closing within 7 days', closing.length, `<div class="md-dim">${money(closing)}</div>`+cols(days.map(d=>[dayName(d),count(closing,x=>x.closing===d)])), closing.map(d=>`<div class="listrow" style="cursor:pointer" onclick="goTo('deal-detail',{type:'deal',id:'${d.id}'})"><div class="main"><div class="title rowlink">${E(d.name)}</div><div class="meta">${fmtMoney(d.amount)} · ${E(d.stage)} · closes ${fmtDate(d.closing)}${d.closing<t?' (past due date)':''}</div></div></div>`).join(""), 'No deals due to close this week.')}
      ${block('Stale deals', stale.length, cols([['14d',14,29],['30d',30,59],['60d',60,89],['90d+',90,1e9]].map(b=>[b[0],count(stale,x=>x.idle>=b[1]&&x.idle<=b[2])])), stale.map(x=>`<div class="listrow" style="cursor:pointer" onclick="goTo('deal-detail',{type:'deal',id:'${x.d.id}'})"><div class="main"><div class="title rowlink">${E(x.d.name)}</div><div class="meta">${fmtMoney(x.d.amount)} · ${E(x.d.stage)} · no activity for ${x.idle} days</div></div></div>`).join(""), 'Every open deal has had recent activity.')}
      ${block('Coming up this week', upcoming.length, cols(days.map(d=>[dayName(d),count(upcoming,x=>x.due===d)])), upcoming.map(actRow).join(''), 'Nothing scheduled for the next 7 days.')}
      </div>`;
    window.acxDayExport = () => {
      const q = v => { v = String(v==null?'':v); if(/^[=+\-@]/.test(v)) v="'"+v; return '"'+v.replace(/"/g,'""')+'"'; };
      const csv = ['Type,Title,Due,Owner'].concat(overdue.concat(today,upcoming).map(x=>[x.kind,x.title,x.due,x.owner].map(q).join(','))).join('\n');
      const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'})); l.download = 'my-day.csv'; l.click();
    };
  }
  let dayOwner = '';
  window.acxDayOwner = v => { dayOwner = v; renderView(); };
  window.acxDaySearch = v => document.querySelectorAll('.md .checklist-item, .md .listrow').forEach(r => { r.style.display = r.textContent.toLowerCase().includes(v.toLowerCase()) ? '' : 'none'; });

  /* ---------- QUICK CONTACT + NOTES + TAGS ---------- */
  function currentEntity(){
    if(!currentDetail) return null;
    if(currentView==="lead-detail"){
      const l = findLead(currentDetail.id); if(!l) return null;
      return {type:"lead", id:l.id, name:l.name, phones:[l.mobile,l.phone], email:l.email, perm:"leads", greet:(l.name||"").split(" ")[0], rec:l};
    }
    if(currentView==="account-detail"){
      const a = findAccount(currentDetail.id); if(!a) return null;
      return {type:"account", id:a.id, name:a.name, phones:[a.phone], email:a.email, perm:"accounts", greet:a.name, rec:a};
    }
    if(currentView==="deal-detail"){
      const d = findDeal(currentDetail.id); if(!d) return null;
      const ct = findContact(d.contact), ac = findAccount(d.account);
      return {type:"deal", id:d.id, name:d.name, phones:[ct&&ct.mobile, ct&&ct.phone, ac&&ac.phone], email:(ct&&ct.email)||(ac&&ac.email),
              perm:"deals", greet:ct?ct.first:(ac?ac.name:""), rec:d, account:d.account};
    }
    return null;
  }
  function quickBar(en){
    const phone = (en.phones.find(p=>digits(p).length>=7)||"");
    const wa = waNumber(phone);
    const me = (CURRENT_USER&&CURRENT_USER.name)||"", co = (CURRENT_USER&&CURRENT_USER.company)||"";
    const msg = `Hello ${en.greet||""}, this is ${me}${co?" from "+co:""}. `;
    const btn = (href, icon, label, kind, target)=> href
      ? `<a class="btn btn-sm crm-q" href="${href}" ${target?'target="_blank" rel="noopener"':''} onclick="crmPlusLog('${kind}')">${icon} ${label}</a>`
      : `<span class="btn btn-sm crm-q off" title="Nothing on file">${icon} ${label}</span>`;
    return `<div class="crm-quickbar" id="crmQuickBar">
      ${btn(phone?"tel:"+String(phone).replace(/[^\d+]/g,""):"", "📞", "Call", "call")}
      ${btn(wa?`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`:"", "💬", "WhatsApp", "whatsapp", true)}
      ${btn(en.email?`mailto:${encodeURIComponent(en.email).replace(/%40/g,"@")}`:"", "✉️", "Email", "email")}
      <span class="crm-tags" id="crmTags"></span>
    </div>`;
  }
  window.crmPlusLog = function(kind){
    const en = currentEntity(); if(!en) return;
    const label = {call:"Call started", whatsapp:"WhatsApp chat opened", email:"Email started"}[kind];
    addTimeline(en.account||en.id, (en.account?"account":en.type), `${label} with ${en.name} (by ${(CURRENT_USER&&CURRENT_USER.name)||"user"})`);
    if(en.type==="lead") en.rec.lastContacted = todayISO();
    save();
  };

  function tagsOf(id){ ensure(); return DB.tags[id]||[]; }
  function paintTags(en){
    const box = document.getElementById("crmTags"); if(!box) return;
    const list = tagsOf(en.id), ed = canEdit(en.perm);
    box.innerHTML = list.map((t,i)=>`<span class="crm-tag">${E(t)}${ed?`<b onclick="crmPlusTag('rm',${i})" title="Remove">×</b>`:""}</span>`).join("")
      + (ed?`<span class="crm-tag add" onclick="crmPlusTag('add')">＋ Tag</span>`:"");
  }
  window.crmPlusTag = function(op, i){
    const en = currentEntity(); if(!en||!canEdit(en.perm)) return; ensure();
    const arr = DB.tags[en.id] = DB.tags[en.id]||[];
    if(op==="add"){
      const v = (window.prompt("New tag (e.g. VIP, Wholesale, Follow-up call):","")||"").trim().slice(0,24);
      if(!v) return;
      if(!arr.some(t=>t.toLowerCase()===v.toLowerCase())) arr.push(v);
    } else if(op==="rm"){ arr.splice(i,1); if(!arr.length) delete DB.tags[en.id]; }
    save(); paintTags(en);
  };

  function notesPanel(en){
    ensure();
    const list = DB.notes.filter(n=>n.entity===en.id).sort((a,b)=>b.date.localeCompare(a.date));
    const ed = canEdit(en.perm);
    return `<div class="panel" id="crmNotes"><h3>Notes <span class="count">(${list.length})</span></h3>
      ${ed?`<div class="crm-noteadd"><textarea id="crmNoteText" rows="2" placeholder="Write a note: what was said, what was agreed..."></textarea><button class="btn btn-primary btn-sm" onclick="crmPlusAddNote()">Add note</button></div>`:""}
      ${list.length? list.map(n=>`<div class="crm-note"><div class="crm-notemeta"><b>${E(n.by)}</b> · ${new Date(n.date).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}
        ${(isAdmin()||n.by===(CURRENT_USER&&CURRENT_USER.name))&&ed?`<span class="crm-notedel" onclick="crmPlusDelNote('${n.id}')">Delete</span>`:""}</div>
        <div>${E(n.text).replace(/\n/g,"<br>")}</div></div>`).join("") : `<div class="empty">No notes yet.</div>`}
    </div>`;
  }
  window.crmPlusAddNote = function(){
    const en = currentEntity(); if(!en||!canEdit(en.perm)) return; ensure();
    const el = document.getElementById("crmNoteText"); const text = (el&&el.value||"").trim();
    if(!text){ toast("Write something first."); return; }
    DB.notes.push({id:uid("note"), entity:en.id, text, by:(CURRENT_USER&&CURRENT_USER.name)||"User", date:new Date().toISOString()});
    save(); renderView(); toast("Note added.");
  };
  window.crmPlusDelNote = function(id){
    if(!confirm("Delete this note?")) return; ensure();
    DB.notes = DB.notes.filter(n=>n.id!==id); save(); renderView();
  };

  function lostPanel(en){
    if(en.type!=="deal" || en.rec.stage!=="Closed Lost") return "";
    const d = en.rec;
    return `<div class="panel"><h3>Why this deal was lost</h3><div class="fieldsgrid">
      <div><div class="k">Reason</div><div class="v">${E(d.lostReason||"Not recorded")}</div></div>
      <div><div class="k">Lost to</div><div class="v">${E(d.competitor||"—")}</div></div>
      <div><div class="k">Closed</div><div class="v">${d.closedDate?fmtDate(d.closedDate):"—"}</div></div></div></div>`;
  }

  /* ---------- LOST REASON ---------- */
  const LOSS_DEFAULTS = ["Price too high","Chose a competitor","No budget","No response","Timing not right","Product did not fit","Went with in-house solution"];
  const _updateDealStage = updateDealStage;
  updateDealStage = function(id, stage){
    const d = findDeal(id);
    if(!d) return _updateDealStage(id, stage);
    const prev = d.stage;
    const finish = ()=>{
      _updateDealStage(id, stage);
      if(stage==="Closed Won"||stage==="Closed Lost"){ d.closedDate = todayISO(); }
      else if(prev==="Closed Won"||prev==="Closed Lost"){ delete d.closedDate; delete d.lostReason; }
      save(); renderView();
    };
    if(stage!=="Closed Lost" || prev==="Closed Lost"){ finish(); return; }
    const body = `<div class="formgrid">
      <div class="field full"><label>Why was this deal lost?</label>
        <select id="f_lostreason" onchange="crmAddNew(this,'lossReasons','loss reason')">${crmCustList("lossReasons",LOSS_DEFAULTS).map(s=>`<option>${E(s)}</option>`).join("")}<option value="__add_new__">➕ Add New...</option></select></div>
      <div class="field full"><label>Lost to (competitor, optional)</label><input id="f_lostto" value="${E(d.competitor||"")}"></div>
    </div>`;
    openModal("Mark deal as lost: "+E(d.name), body, ()=>{
      d.lostReason = val("f_lostreason"); const lt = val("f_lostto"); if(lt) d.competitor = lt;
      finish(); return true;
    }, "Mark as lost");
    renderView(); // snap any dragged card back until confirmed
  };

  /* ---------- INSIGHTS ---------- */
  function bars(rows, fmt){
    const max = Math.max(1, ...rows.map(r=>r.v));
    return rows.length ? rows.map(r=>`<div class="crm-bar"><div class="crm-barlabel">${E(r.k)}</div><div class="crm-bartrack"><div class="crm-barfill" style="width:${Math.max(2,Math.round(r.v/max*100))}%"></div></div><div class="crm-barval">${fmt?fmt(r.v):r.v}</div></div>`).join("") : `<div class="empty">No data yet.</div>`;
  }
  function renderInsights(c){
    ensure();
    const deals = scopeOwn(DB.deals), leads = scopeOwn(DB.leads);
    const won = deals.filter(d=>d.stage==="Closed Won"), lost = deals.filter(d=>d.stage==="Closed Lost"), open = deals.filter(isOpenDeal);
    const closedN = won.length+lost.length;
    const winRate = closedN? Math.round(won.length/closedN*100) : 0;
    const avgWon = won.length? Math.round(won.reduce((s,d)=>s+Number(d.amount||0),0)/won.length) : 0;
    const cycles = won.map(d=>daysBetween(d.created, d.closedDate||d.closing||d.created)).filter(n=>n>=0);
    const avgCycle = cycles.length? Math.round(cycles.reduce((a,b)=>a+b,0)/cycles.length) : 0;
    const weighted = open.reduce((s,d)=>s+Number(d.amount||0)*Number(d.probability||0)/100,0);
    const convRate = leads.length? Math.round(leads.filter(l=>l.status==="Converted").length/leads.length*100) : 0;

    const reasons = {}; lost.forEach(d=>{ const k=d.lostReason||"Not recorded"; reasons[k]=(reasons[k]||0)+1; });
    const reasonRows = Object.keys(reasons).map(k=>({k, v:reasons[k]})).sort((a,b)=>b.v-a.v);

    const src = {}; leads.forEach(l=>{ const k=l.source||"Unknown"; src[k]=src[k]||{n:0,c:0}; src[k].n++; if(l.status==="Converted") src[k].c++; });
    const srcRows = Object.keys(src).map(k=>({k:`${k} (${src[k].c}/${src[k].n})`, v:Math.round(src[k].c/src[k].n*100)})).sort((a,b)=>b.v-a.v);

    const reps = {}; won.forEach(d=>{ const k=d.owner||"Unassigned"; reps[k]=(reps[k]||0)+Number(d.amount||0); });
    const repRows = Object.keys(reps).map(k=>({k, v:reps[k]})).sort((a,b)=>b.v-a.v).slice(0,8);

    const stageRows = PIPELINE_STAGES.filter(s=>s!=="Closed Won"&&s!=="Closed Lost").map(s=>({k:s+" ("+open.filter(d=>d.stage===s).length+")", v:open.filter(d=>d.stage===s).reduce((a,d)=>a+Number(d.amount||0),0)}));

    const comp = {}; lost.forEach(d=>{ if(d.competitor){ comp[d.competitor]=(comp[d.competitor]||0)+1; } });
    const compRows = Object.keys(comp).map(k=>({k, v:comp[k]})).sort((a,b)=>b.v-a.v).slice(0,6);

    c.innerHTML = `
      <div class="pageheader"><div><h1>Insights</h1><div class="sub">How well the pipeline is converting${currentRole()==="Salesperson"?" (your records)":""}</div></div></div>
      <div class="kpi-row">
        <div class="kpi"><div class="label">Win rate</div><div class="value">${winRate}%</div><div class="delta">${won.length} won · ${lost.length} lost</div></div>
        <div class="kpi"><div class="label">Average won deal</div><div class="value">${fmtMoney(avgWon)}</div></div>
        <div class="kpi"><div class="label">Average sales cycle</div><div class="value">${avgCycle} days</div></div>
        <div class="kpi"><div class="label">Lead → deal conversion</div><div class="value">${convRate}%</div></div>
      </div>
      <div class="kpi-row">
        <div class="kpi"><div class="label">Open pipeline</div><div class="value">${fmtMoney(open.reduce((s,d)=>s+Number(d.amount||0),0))}</div></div>
        <div class="kpi"><div class="label">Weighted by probability</div><div class="value">${fmtMoney(Math.round(weighted))}</div></div>
        <div class="kpi"><div class="label">Revenue won</div><div class="value">${fmtMoney(won.reduce((s,d)=>s+Number(d.amount||0),0))}</div></div>
        <div class="kpi"><div class="label">Revenue lost</div><div class="value">${fmtMoney(lost.reduce((s,d)=>s+Number(d.amount||0),0))}</div></div>
      </div>
      <div class="crm-twocol">
        <div class="panel"><h3>Open pipeline by stage</h3>${bars(stageRows, fmtMoney)}</div>
        <div class="panel"><h3>Why deals are lost</h3>${bars(reasonRows)}</div>
        <div class="panel"><h3>Lead source conversion</h3>${bars(srcRows, v=>v+"%")}</div>
        <div class="panel"><h3>Top performers (won revenue)</h3>${bars(repRows, fmtMoney)}</div>
        <div class="panel"><h3>Competitors we lose to</h3>${bars(compRows)}</div>
      </div>`;
  }

  /* ---------- DATA QUALITY (duplicates) ---------- */
  const norm = s => String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
  function groupBy(list, keyFns){
    const used = new Set(), groups = [];
    keyFns.forEach(kf=>{
      const m = {};
      list.forEach(r=>{ const k = kf(r); if(k) (m[k]=m[k]||[]).push(r); });
      Object.keys(m).forEach(k=>{
        const g = m[k].filter(r=>!used.has(r.id));
        if(g.length>1){ g.forEach(r=>used.add(r.id)); groups.push({why:k, rows:g}); }
      });
    });
    return groups;
  }
  const phoneKey = p => { const d = digits(p); return d.length>=9 ? "phone "+d.slice(-9) : ""; };
  function findDupes(){
    return {
      leads: groupBy(DB.leads.filter(l=>l.status!=="Converted"), [r=>r.email?"email "+r.email.toLowerCase().trim():"", r=>phoneKey(r.mobile||r.phone), r=>(norm(r.name)&&norm(r.company))?"name+company "+norm(r.name)+norm(r.company):""]),
      contacts: groupBy(DB.contacts, [r=>r.email?"email "+r.email.toLowerCase().trim():"", r=>phoneKey(r.mobile||r.phone), r=>norm(r.first+r.last).length>3?"name "+norm(r.first+r.last)+"@"+(r.account||""):""]),
      accounts: groupBy(DB.accounts, [r=>norm(r.name).length>2?"name "+norm(r.name):"", r=>phoneKey(r.phone), r=>r.email?"email "+r.email.toLowerCase().trim():""])
    };
  }
  const label = {leads:r=>`${r.name} · ${r.company||""}`, contacts:r=>`${r.first} ${r.last} · ${r.email||r.phone||""}`, accounts:r=>`${r.name} · ${r.phone||r.email||""}`};
  function renderDataQuality(c){
    const dq = findDupes(), total = dq.leads.length+dq.contacts.length+dq.accounts.length;
    const section = (key, title)=>`<div class="panel"><h3>${title} <span class="count">(${dq[key].length} group${dq[key].length===1?"":"s"})</span></h3>
      ${dq[key].length? dq[key].map((g,gi)=>`<div class="crm-dupgroup"><div class="crm-dupwhy">Matched on ${E(g.why.split(" ")[0])}</div>
        ${g.rows.map((r,ri)=>`<div class="listrow"><div class="main"><div class="title">${E(label[key](r))}${ri===0?' <span class="pill status-Qualified">keep</span>':''}</div><div class="meta">Created ${fmtDate(r.created)} · ${E(r.owner||"")}</div></div></div>`).join("")}
        ${isAdmin()||currentRole()==="Sales Manager"?`<div style="margin-top:8px"><button class="btn btn-sm btn-gold" onclick="crmPlusMerge('${key}',${gi})">Merge into first record</button></div>`:""}
      </div>`).join("") : `<div class="empty">No duplicates found.</div>`}</div>`;
    c.innerHTML = `<div class="pageheader"><div><h1>Data Quality</h1><div class="sub">${total? total+" duplicate group"+(total===1?"":"s")+" to review":"Your data looks clean"}</div></div></div>
      ${section("leads","Duplicate leads")}${section("contacts","Duplicate contacts")}${section("accounts","Duplicate accounts")}`;
  }
  window.crmPlusMerge = function(key, gi){
    if(!(isAdmin()||currentRole()==="Sales Manager")) return;
    const g = findDupes()[key][gi]; if(!g) return;
    if(!confirm(`Merge ${g.rows.length} records into "${label[key](g.rows[0])}"? The others will be deleted and everything linked to them moves to the kept record. This cannot be undone.`)) return;
    ensure();
    const keep = g.rows[0], drop = g.rows.slice(1), dropIds = new Set(drop.map(r=>r.id));
    drop.forEach(r=> Object.keys(r).forEach(f=>{ if((keep[f]===undefined||keep[f]===""||keep[f]===null) && r[f]!==undefined && r[f]!=="") keep[f]=r[f]; }));
    const fix = (arr, fields)=> arr.forEach(x=> fields.forEach(f=>{ if(dropIds.has(x[f])) x[f]=keep.id; }));
    fix(DB.deals,["account","contact"]); fix(DB.contacts,["account"]); fix(DB.activities,["related"]); fix(DB.timeline,["entity"]);
    fix(DB.notes,["entity"]); if(DB.quotes) fix(DB.quotes,["account","contact","deal"]);
    drop.forEach(r=>{ const t = DB.tags[r.id]; if(t){ DB.tags[keep.id] = Array.from(new Set((DB.tags[keep.id]||[]).concat(t))); delete DB.tags[r.id]; } });
    DB[key] = DB[key].filter(r=>!dropIds.has(r.id));
    addTimeline(keep.id, key==="accounts"?"account":key.slice(0,-1), `Merged ${drop.length} duplicate record${drop.length>1?"s":""} into this one`);
    save(); toast("Merged."); renderView();
  };

  /* ---------- hook into routing ---------- */
  const _navAllowed = navAllowed;
  navAllowed = function(viewId){
    if(viewId==="myday") return true;
    return _navAllowed(viewId);
  };
  const _renderView = renderView;
  renderView = function(){
    ensure();
    const c = document.getElementById("content");
    if(currentView==="myday"){ c.innerHTML=""; return renderMyDay(c); }
    if(currentView==="insights"){ c.innerHTML=""; return renderInsights(c); }
    if(currentView==="dataquality"){ c.innerHTML=""; return renderDataQuality(c); }
    _renderView();
    const en = currentEntity(); if(!en) return;
    const hdr = c.querySelector(".detail-header");
    if(hdr){
      hdr.insertAdjacentHTML("afterend", quickBar(en)); paintTags(en);
      const lp = lostPanel(en); if(lp) c.insertAdjacentHTML("beforeend", lp);
    }
    if(currentView!=="account-detail" || (typeof accountDetailTab!=="undefined" && accountDetailTab==="overview")){
      c.insertAdjacentHTML("beforeend", notesPanel(en));
    }
  };

  /* make sure sidebar shows the new pages for the logged-in user */
  try{ if(CURRENT_USER) renderNav(); }catch(e){}
})();

;
/* ===== acacia-books-match.js ===== */
/* Acacia CRM ↔ Acacia Books field matching
 * Contacts now capture the same fields as a Books Customer.
 * Deals now capture the same fields as a Books Invoice (with line items, VAT, totals).
 * Each record can be exported in the Books import shape (JSON / CSV).
 */
(function(){
  const TAX_TREATMENTS = ["VAT Registered","Non VAT Registered","Exempt","Export"];
  const PAY_TERMS = [["Due on Receipt",0],["Net 7",7],["Net 15",15],["Net 30",30],["Net 45",45],["Net 60",60]];
  const CURRENCIES = ["KES","USD","EUR","GBP","AUD","CAD","CHF","CNY","JPY","INR","ZAR","NGN","UGX","TZS"];
  const SALUTATIONS = ["","Mr.","Mrs.","Ms.","Miss","Dr.","Prof.","Eng."];
  const ITEM_TYPES = ["product","service","consultation","subscription","software","maintenance","delivery","installation","rental","training","support"];
  const TAX_RATES = [["16","VAT 16%"],["0","Zero Rated"],["8","Other Rates 8%"],["exempt","Exempt"]];
  const BASES = [["accrual","Accrual"],["cash","Cash"]];

  const e = s => (typeof esc==="function"? esc(s) : String(s==null?"":s));
  const opt = (list, cur) => list.map(o=>{ const [v,l] = Array.isArray(o)?o:[o,o]; return `<option value="${e(v)}" ${String(cur)===String(v)?"selected":""}>${e(l||"— Select —")}</option>`; }).join("");
  const money = (n,c) => { try{ return new Intl.NumberFormat("en-KE",{style:"currency",currency:c||"KES"}).format(Number(n||0)); }catch(_){ return (c||"KES")+" "+Number(n||0).toFixed(2); } };
  const termDays = t => (PAY_TERMS.find(p=>p[0]===t)||[0,0])[1];
  const addDays = (iso,d) => { if(!iso) return ""; const x=new Date(iso); x.setDate(x.getDate()+Number(d||0)); return x.toISOString().slice(0,10); };
  const fullName = ct => ct ? [ct.salutation, ct.first, ct.last].filter(Boolean).join(" ") : "";
  const custDisplay = ct => ct ? (ct.companyName || fullName(ct)) : "";

  /* ================= CONTACTS = BOOKS CUSTOMERS ================= */
  window.renderContacts = function(c){
    const rows = scopeOwn(DB.contacts);
    c.innerHTML = `
      <div class="pageheader">
        <div><h1>Contacts</h1><div class="sub">${rows.length} contacts · fields match Books customers</div></div>
        <div class="actions">
          <button class="btn" onclick="abmExportCustomers('csv')">Export to Books (CSV)</button>
          <button class="btn" onclick="abmExportCustomers('json')">Export JSON</button>
          ${canManage('contacts') ? `<button class="btn btn-primary" onclick="openContactForm()">+ New Contact</button>` : ``}
        </div>
      </div>
      <div class="tablewrap"><table>
        <thead><tr><th>Name</th><th>Company</th><th>KRA PIN</th><th>Email</th><th>Phone</th><th>Terms</th><th>Tax</th><th>Currency</th><th></th></tr></thead>
        <tbody>
        ${rows.map(ct=>`<tr>
            <td><div style="display:flex;align-items:center;gap:8px;"><div class="avatarsm">${initials(ct.first+' '+(ct.last||''))}</div>${e(fullName(ct))}</div></td>
            <td>${e(ct.companyName || (findAccount(ct.account)||{}).name || "—")}</td>
            <td>${e(ct.kraPin||"—")}</td>
            <td>${e(ct.email||"—")}</td>
            <td>${e(ct.phone||"—")}</td>
            <td>${e(ct.paymentTerms||"—")}</td>
            <td>${e(ct.taxTreatment||"—")}</td>
            <td>${e(ct.currency||"KES")}</td>
            <td>${canManage('contacts')?`<button class="btn btn-sm" onclick="openContactForm('${ct.id}')">Edit</button>`:""}</td>
          </tr>`).join("") || `<tr><td colspan="9" class="empty">No contacts yet.</td></tr>`}
        </tbody>
      </table></div>`;
  };

  window.openContactForm = function(id){
    const ct = id ? findContact(id) : null;
    const v = k => e(ct && ct[k] != null ? ct[k] : "");
    const body = `<div class="formgrid">
      <div class="field full"><b>Primary contact</b></div>
      <div class="field"><label>Salutation</label><select id="f_sal">${opt(SALUTATIONS, ct&&ct.salutation)}</select></div>
      <div class="field"><label>First name *</label><input id="f_first" value="${v('first')}"></div>
      <div class="field"><label>Last name</label><input id="f_last" value="${v('last')}"></div>
      <div class="field"><label>Job title</label><input id="f_title" value="${v('title')}"></div>
      <div class="field"><label>Company name (Customer name in Books)</label><input id="f_company" value="${v('companyName')}"></div>
      <div class="field"><label>Account</label><select id="f_account"><option value="">— None —</option>${DB.accounts.map(a=>`<option value="${a.id}" ${ct&&ct.account===a.id?"selected":""}>${e(a.name)}</option>`).join("")}</select></div>
      <div class="field"><label>Department</label><input id="f_department" value="${v('department')}"></div>
      <div class="field"><label>Owner / Sales person</label><input id="f_owner" value="${ct?v('owner'):e(CURRENT_USER.name)}"></div>

      <div class="field full"><b>Contact details</b></div>
      <div class="field"><label>Primary email</label><input id="f_email" type="email" value="${v('email')}"></div>
      <div class="field"><label>Secondary email</label><input id="f_email2" type="email" value="${v('email2')}"></div>
      <div class="field"><label>Phone</label><input id="f_phone" value="${v('phone')}"></div>
      <div class="field"><label>Mobile</label><input id="f_mobile" value="${v('mobile')}"></div>
      <div class="field"><label>Website</label><input id="f_web" value="${v('website')}"></div>

      <div class="field full"><b>Tax &amp; billing (as in Books)</b></div>
      <div class="field"><label>KRA PIN</label><input id="f_kra" maxlength="11" placeholder="P051234567X" value="${v('kraPin')}" style="text-transform:uppercase"></div>
      <div class="field"><label>Tax treatment</label><select id="f_taxt">${opt(["",...TAX_TREATMENTS], ct&&ct.taxTreatment)}</select></div>
      <div class="field"><label>Currency</label><select id="f_cur">${opt(CURRENCIES, (ct&&ct.currency)||"KES")}</select></div>
      <div class="field"><label>Payment terms</label><select id="f_terms">${opt(["",...PAY_TERMS.map(p=>p[0])], ct&&ct.paymentTerms)}</select></div>
      <div class="field"><label>Credit limit</label><input id="f_credit" type="number" min="0" value="${v('creditLimit')}"></div>
      <div class="field"><label>Opening balance</label><input id="f_open" type="number" value="${v('openingBalance')}"></div>
      <div class="field"><label><input type="checkbox" id="f_autostmt" ${ct&&ct.autoSendStatement?"checked":""}> Auto-send monthly statement</label></div>

      <div class="field full"><b>Addresses</b></div>
      <div class="field full"><label>Billing address</label><textarea id="f_bill" placeholder="Street, Building, P.O. Box, City, Country">${v('billingAddress')}</textarea></div>
      <div class="field full"><label><input type="checkbox" id="f_same" onchange="if(this.checked)document.getElementById('f_ship').value=document.getElementById('f_bill').value"> Shipping same as billing</label></div>
      <div class="field full"><label>Shipping address</label><textarea id="f_ship">${v('shippingAddress')}</textarea></div>

      <div class="field"><label>Tags (comma separated)</label><input id="f_tags" value="${v('tags')}"></div>
      <div class="field"><label>Source</label><input id="f_src" value="${ct?v('source'):'Manual Entry'}"></div>
      <div class="field full"><label>Remarks</label><textarea id="f_rem">${v('remarks')}</textarea></div>
    </div>`;
    openModal(ct?"Edit Contact / Customer":"New Contact / Customer", body, ()=>{
      const first = val('f_first');
      if(!first){ toast("First name is required."); return false; }
      const email = val('f_email'), email2 = val('f_email2');
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if(email && !re.test(email)){ toast("Primary email looks invalid."); return false; }
      if(email2 && !re.test(email2)){ toast("Secondary email looks invalid."); return false; }
      const kra = val('f_kra').toUpperCase();
      if(kra && !/^[AP]\d{9}[A-Z]$/.test(kra)){ toast("KRA PIN should look like P051234567X."); return false; }
      const data = {
        salutation:val('f_sal'), first, last:val('f_last'), title:val('f_title'), companyName:val('f_company'),
        account:val('f_account'), department:val('f_department'), owner:val('f_owner'),
        email, email2, phone:val('f_phone'), mobile:val('f_mobile'), website:val('f_web'),
        kraPin:kra, taxTreatment:val('f_taxt'), currency:val('f_cur')||"KES", paymentTerms:val('f_terms'),
        creditLimit:Number(val('f_credit')||0), openingBalance:Number(val('f_open')||0),
        autoSendStatement:document.getElementById('f_autostmt').checked,
        billingAddress:val('f_bill'), shippingAddress:val('f_ship'),
        tags:val('f_tags'), source:val('f_src')||"Manual Entry", remarks:val('f_rem')
      };
      if(ct){ Object.assign(ct,data); notify(`Contact updated: ${first} ${data.last}`); }
      else { DB.contacts.push(Object.assign({id:uid("con")}, data)); notify(`New contact created: ${first} ${data.last}`); }
      save(); goTo("contacts"); return true;
    });
  };

  function toBooksCustomer(ct){
    return {
      customerName: custDisplay(ct), salutation: ct.salutation||"", firstName: ct.first||"", lastName: ct.last||"",
      companyName: ct.companyName||"", krapin: ct.kraPin||"", emailPrimary: ct.email||"", emailSecondary: ct.email2||"",
      phone: ct.phone||"", mobile: ct.mobile||"", website: ct.website||"", currency: ct.currency||"KES",
      paymentTerms: ct.paymentTerms||"", taxTreatment: ct.taxTreatment||"", creditLimit: ct.creditLimit||0,
      openingBalance: ct.openingBalance||0, autoSendStatement: !!ct.autoSendStatement,
      billingAddress: ct.billingAddress||"", shippingAddress: ct.shippingAddress||"",
      tags: ct.tags||"", remarks: ct.remarks||"", salesPerson: ct.owner||"", crmId: ct.id
    };
  }

  /* ================= DEALS = BOOKS INVOICES ================= */
  let lines = [];
  function lineCalc(l){
    const gross = Number(l.qty||0) * Number(l.price||0);
    const disc = gross * Number(l.discount||0) / 100;
    const net = gross - disc;
    const rate = l.tax==="exempt" ? 0 : Number(l.tax||0);
    const vat = net * rate / 100;
    return {gross, disc, net, vat, total: net + vat};
  }
  function totals(ls){
    return ls.reduce((a,l)=>{ const c=lineCalc(l); a.sub+=c.gross; a.disc+=c.disc; a.net+=c.net; a.vat+=c.vat; a.total+=c.total; return a; }, {sub:0,disc:0,net:0,vat:0,total:0});
  }
  function nextInvoiceNo(){
    const nums = DB.deals.map(d=>parseInt(String(d.invoiceNumber||"").replace(/\D/g,""),10)).filter(n=>!isNaN(n));
    return "INV-" + String((nums.length?Math.max(...nums):0)+1).padStart(5,"0");
  }

  window.abmRenderLines = function(){
    const cur = val('f_cur') || "KES";
    const prods = (DB.products||[]);
    const tb = document.getElementById("abmLines"); if(!tb) return;
    tb.innerHTML = lines.map((l,i)=>{ const c=lineCalc(l); return `<tr>
      <td><select onchange="abmSetLine(${i},'type',this.value)">${opt(["",...ITEM_TYPES], l.type)}</select></td>
      <td><select onchange="abmPickProduct(${i},this.value)"><option value="">— Custom —</option>${prods.map(p=>`<option value="${p.id}" ${l.productId===p.id?"selected":""}>${e(p.name)}</option>`).join("")}</select>
          <input placeholder="Description" value="${e(l.description)}" oninput="abmSetLine(${i},'description',this.value,true)"></td>
      <td><input type="number" min="0" step="any" style="width:70px" value="${l.qty}" oninput="abmSetLine(${i},'qty',this.value)"></td>
      <td><input type="number" min="0" step="any" style="width:100px" value="${l.price}" oninput="abmSetLine(${i},'price',this.value)"></td>
      <td><input type="number" min="0" max="100" step="any" style="width:60px" value="${l.discount}" oninput="abmSetLine(${i},'discount',this.value)"></td>
      <td><select onchange="abmSetLine(${i},'tax',this.value)">${opt(TAX_RATES, l.tax)}</select></td>
      <td style="text-align:right;white-space:nowrap">${money(c.total,cur)}</td>
      <td><button class="btn btn-sm" type="button" onclick="abmDelLine(${i})">✕</button></td>
    </tr>`; }).join("");
    const t = totals(lines);
    document.getElementById("abmTotals").innerHTML =
      `Sub-total ${money(t.sub,cur)} · Discount ${money(t.disc,cur)} · Taxable ${money(t.net,cur)} · VAT ${money(t.vat,cur)} · <b>Total ${money(t.total,cur)}</b>`;
    const amt = document.getElementById("f_amount"); if(amt && lines.length) amt.value = t.total.toFixed(2);
  };
  window.abmSetLine = function(i,k,v,quiet){ lines[i][k]=v; if(!quiet) abmRenderLines(); else { /* keep focus */ } };
  window.abmPickProduct = function(i,pid){
    const p=(DB.products||[]).find(x=>x.id===pid); lines[i].productId=pid;
    if(p){ lines[i].description=p.name; lines[i].price=Number(p.price||0); }
    abmRenderLines();
  };
  window.abmAddLine = function(){ lines.push({type:"product",productId:"",description:"",qty:1,price:0,discount:0,tax:"16"}); abmRenderLines(); };
  window.abmDelLine = function(i){ lines.splice(i,1); abmRenderLines(); };
  window.abmContactChanged = function(){
    const ct = findContact(val('f_contact')); if(!ct) return;
    if(ct.account) document.getElementById('f_account').value = ct.account;
    if(ct.currency) document.getElementById('f_cur').value = ct.currency;
    if(ct.paymentTerms){ document.getElementById('f_terms').value = ct.paymentTerms; abmDueFromTerms(); }
    if(ct.billingAddress) document.getElementById('f_bill').value = ct.billingAddress;
    if(ct.shippingAddress) document.getElementById('f_ship').value = ct.shippingAddress;
    abmRenderLines();
  };
  window.abmDueFromTerms = function(){
    const d = val('f_invdate'), t = val('f_terms');
    if(d && t){ document.getElementById('f_due').value = addDays(d, termDays(t)); document.getElementById('f_netdays').value = termDays(t); }
  };

  window.openDealForm = function(id){
    const d = id ? findDeal(id) : null;
    const v = k => e(d && d[k] != null ? d[k] : "");
    lines = d && Array.isArray(d.items) ? d.items.map(x=>Object.assign({},x)) : [];
    const today = todayISO();
    const body = `<div class="formgrid">
      <div class="field full"><b>Deal</b></div>
      <div class="field full"><label>Deal name *</label><input id="f_name" value="${v('name')}"></div>
      <div class="field"><label>Contact / Customer</label><select id="f_contact" onchange="abmContactChanged()"><option value="">— None —</option>${DB.contacts.map(ct=>`<option value="${ct.id}" ${d&&d.contact===ct.id?"selected":""}>${e(custDisplay(ct))}${ct.companyName?" ("+e(ct.first+" "+(ct.last||""))+")":""}</option>`).join("")}</select></div>
      <div class="field"><label>Account</label><select id="f_account"><option value="">— None —</option>${DB.accounts.map(a=>`<option value="${a.id}" ${d&&d.account===a.id?"selected":""}>${e(a.name)}</option>`).join("")}</select></div>
      <div class="field"><label>Stage</label><select id="f_stage">${PIPELINE_STAGES.map(s=>`<option ${d&&d.stage===s?"selected":""}>${s}</option>`).join("")}</select></div>
      <div class="field"><label>Probability (%)</label><input id="f_prob" type="number" min="0" max="100" value="${d?d.probability:20}"></div>
      <div class="field"><label>Closing date</label><input id="f_closing" type="date" value="${v('closing')}"></div>
      <div class="field"><label>Deal type</label><select id="f_type" onchange="crmAddNew(this,'dealTypes','deal type')">${crmCustList("dealTypes",["New Business","Upsell","Renewal"]).map(s=>`<option ${d&&d.type===s?"selected":""}>${s}</option>`).join("")}<option value="__add_new__">➕ Add New...</option></select></div>
      <div class="field"><label>Owner / Sales person</label><input id="f_owner" value="${d?v('owner'):e(CURRENT_USER.name)}"></div>

      <div class="field full"><b>Invoice details (as in Books)</b></div>
      <div class="field"><label>Invoice number</label><input id="f_invno" value="${d&&d.invoiceNumber?v('invoiceNumber'):nextInvoiceNo()}"></div>
      <div class="field"><label>Order number</label><input id="f_order" value="${v('orderNumber')}"></div>
      <div class="field"><label>LPO number</label><input id="f_lpo" value="${v('lpo')}"></div>
      <div class="field"><label>Invoice date</label><input id="f_invdate" type="date" value="${d&&d.invoiceDate?v('invoiceDate'):today}" onchange="abmDueFromTerms()"></div>
      <div class="field"><label>Payment terms</label><select id="f_terms" onchange="abmDueFromTerms()">${opt(["",...PAY_TERMS.map(p=>p[0])], d&&d.paymentTerms)}</select></div>
      <div class="field"><label>Net days</label><input id="f_netdays" type="number" min="0" value="${v('netDays')}"></div>
      <div class="field"><label>Due date</label><input id="f_due" type="date" value="${v('dueDate')}"></div>
      <div class="field"><label>Basis</label><select id="f_basis">${opt(BASES, (d&&d.basis)||"accrual")}</select></div>
      <div class="field"><label>Currency</label><select id="f_cur" onchange="abmRenderLines()">${opt(CURRENCIES, (d&&d.currency)||"KES")}</select></div>
      <div class="field"><label>Exchange rate (to KES)</label><input id="f_fx" type="number" step="any" min="0" value="${d&&d.exchangeRate?v('exchangeRate'):1}"></div>
      <div class="field full"><label>Billing address</label><textarea id="f_bill">${v('billingAddress')}</textarea></div>
      <div class="field full"><label>Shipping address</label><textarea id="f_ship">${v('shippingAddress')}</textarea></div>

      <div class="field full"><b>Line items</b>
        <div style="overflow:auto"><table style="width:100%;margin-top:6px">
          <thead><tr><th>Type</th><th>Item / Description</th><th>Qty</th><th>Price</th><th>Disc %</th><th>Tax</th><th>Total</th><th></th></tr></thead>
          <tbody id="abmLines"></tbody></table></div>
        <button class="btn btn-sm" type="button" style="margin-top:6px" onclick="abmAddLine()">+ Add line</button>
        <div id="abmTotals" style="margin-top:8px;font-size:13px"></div>
      </div>
      <div class="field"><label>Deal amount (auto from lines)</label><input id="f_amount" type="number" step="any" value="${d?d.amount:0}"></div>
      <div class="field"><label>Next step</label><input id="f_next" value="${v('nextStep')}"></div>
      <div class="field full"><label>Customer notes (shown on invoice)</label><textarea id="f_notes">${v('customerNotes')}</textarea></div>
      <div class="field full"><label>Terms &amp; conditions</label><textarea id="f_tnc">${v('terms')}</textarea></div>
      <div class="field full"><label>Internal description</label><textarea id="f_desc">${v('description')}</textarea></div>
    </div>`;
    openModal(d?"Edit Deal / Invoice":"New Deal / Invoice", body, ()=>{
      const name = val('f_name');
      if(!name){ toast("Deal name is required."); return false; }
      const bad = lines.find(l=>!l.description || Number(l.qty)<=0 || Number(l.price)<0);
      if(bad){ toast("Each line needs a description, quantity above 0 and a price."); return false; }
      const t = totals(lines);
      const data = {
        name, contact:val('f_contact'), account:val('f_account'), stage:val('f_stage'),
        probability:Number(val('f_prob')||0), closing:val('f_closing'), type:val('f_type'), owner:val('f_owner'),
        invoiceNumber:val('f_invno'), orderNumber:val('f_order'), lpo:val('f_lpo'), invoiceDate:val('f_invdate'),
        paymentTerms:val('f_terms'), netDays:Number(val('f_netdays')||0), dueDate:val('f_due'), basis:val('f_basis'),
        currency:val('f_cur')||"KES", exchangeRate:Number(val('f_fx')||1),
        billingAddress:val('f_bill'), shippingAddress:val('f_ship'),
        items:lines.map(l=>Object.assign({},l,{qty:Number(l.qty),price:Number(l.price),discount:Number(l.discount||0)})),
        subTotal:t.sub, discountTotal:t.disc, taxable:t.net, vat:t.vat, total:t.total,
        amount: lines.length ? Number(t.total.toFixed(2)) : Number(val('f_amount')||0),
        nextStep:val('f_next'), customerNotes:val('f_notes'), terms:val('f_tnc'), description:val('f_desc'),
        source:d?d.source:"Manual Entry", competitor:d?d.competitor:""
      };
      if(d){ Object.assign(d,data); notify(`Deal updated: ${name}`); }
      else { data.id=uid("deal"); data.created=todayISO(); DB.deals.push(data); notify(`New deal created: ${name}`); }
      save(); goTo("deal-detail", {type:'deal', id:d?d.id:data.id}); return true;
    });
    setTimeout(()=>{ if(!lines.length) abmAddLine(); else abmRenderLines(); if(!d) abmDueFromTerms(); }, 0);
  };

  const _origDetail = window.renderDealDetail;
  window.renderDealDetail = function(c){
    _origDetail(c);
    const d = findDeal(currentDetail.id); if(!d) return;
    const cur = d.currency || "KES";
    const ct = findContact(d.contact);
    const items = d.items || [];
    const panel = document.createElement("div");
    panel.className = "panel";
    panel.innerHTML = `<h3>Invoice ${e(d.invoiceNumber||"")}</h3>
      <div class="fieldsgrid">
        <div><div class="k">Customer</div><div class="v">${e(custDisplay(ct)||"—")}</div></div>
        <div><div class="k">KRA PIN</div><div class="v">${e((ct&&ct.kraPin)||"—")}</div></div>
        <div><div class="k">Invoice date</div><div class="v">${d.invoiceDate?fmtDate(d.invoiceDate):"—"}</div></div>
        <div><div class="k">Due date</div><div class="v">${d.dueDate?fmtDate(d.dueDate):"—"}</div></div>
        <div><div class="k">Terms</div><div class="v">${e(d.paymentTerms||"—")}</div></div>
        <div><div class="k">Order / LPO</div><div class="v">${e(d.orderNumber||"—")} / ${e(d.lpo||"—")}</div></div>
        <div><div class="k">Currency</div><div class="v">${e(cur)} @ ${d.exchangeRate||1}</div></div>
        <div><div class="k">Basis</div><div class="v">${e(d.basis||"accrual")}</div></div>
      </div>
      ${items.length?`<div class="tablewrap" style="margin-top:10px"><table>
        <thead><tr><th>Item</th><th>Type</th><th>Qty</th><th>Price</th><th>Disc %</th><th>Tax</th><th style="text-align:right">Total</th></tr></thead>
        <tbody>${items.map(l=>`<tr><td>${e(l.description)}</td><td>${e(l.type||"")}</td><td>${l.qty}</td><td>${money(l.price,cur)}</td><td>${l.discount||0}</td><td>${l.tax==="exempt"?"Exempt":l.tax+"%"}</td><td style="text-align:right">${money(lineCalc(l).total,cur)}</td></tr>`).join("")}</tbody>
      </table></div>
      <div style="text-align:right;margin-top:8px;font-size:13px">Sub-total ${money(d.subTotal,cur)} · Discount ${money(d.discountTotal,cur)} · VAT ${money(d.vat,cur)} · <b>Total ${money(d.total,cur)}</b></div>`:`<div class="empty">No line items yet — edit the deal to add them.</div>`}
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm" onclick="abmExportInvoice('${d.id}','json')">Export invoice to Books (JSON)</button>
        <button class="btn btn-sm" onclick="abmExportInvoice('${d.id}','csv')">Export invoice (CSV)</button>
      </div>`;
    c.appendChild(panel);
  };

  function toBooksInvoice(d){
    const ct = findContact(d.contact) || {};
    return {
      invoiceNumber:d.invoiceNumber||"", customer:custDisplay(ct), customerKraPin:ct.kraPin||"",
      customerEmail:ct.email||"", invoiceDate:d.invoiceDate||"", dueDate:d.dueDate||"", netDays:d.netDays||0,
      paymentTerms:d.paymentTerms||"", orderNumber:d.orderNumber||"", lpo:d.lpo||"", basis:d.basis||"accrual",
      currency:d.currency||"KES", exchangeRate:d.exchangeRate||1, salesPerson:d.owner||"",
      billingAddress:d.billingAddress||"", shippingAddress:d.shippingAddress||"",
      items:(d.items||[]).map(l=>({itemType:l.type, product:l.description, qty:l.qty, price:l.price, discount:l.discount||0, tax:l.tax, total:Number(lineCalc(l).total.toFixed(2))})),
      subTotal:d.subTotal||0, discount:d.discountTotal||0, vat:d.vat||0, total:d.total||d.amount||0,
      notes:d.customerNotes||"", terms:d.terms||"", status:d.stage==="Closed Won"?"Unpaid":"Draft", crmDealId:d.id
    };
  }

  function download(name, text, type){
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
  }
  function toCsv(rows){
    if(!rows.length) return "";
    const keys = Object.keys(rows[0]);
    const q = x => { const s = typeof x==="object" ? JSON.stringify(x) : String(x==null?"":x); return /[",\n]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; };
    return [keys.join(","), ...rows.map(r=>keys.map(k=>q(r[k])).join(","))].join("\n");
  }
  window.abmExportCustomers = function(fmt){
    const rows = scopeOwn(DB.contacts).map(toBooksCustomer);
    if(!rows.length){ toast("No contacts to export."); return; }
    fmt==="csv" ? download("books-customers.csv", toCsv(rows), "text/csv") : download("books-customers.json", JSON.stringify(rows,null,2), "application/json");
  };
  window.abmExportInvoice = function(id, fmt){
    const d = findDeal(id); if(!d) return;
    const inv = toBooksInvoice(d);
    if(fmt==="csv"){
      const flat = (inv.items.length?inv.items:[{}]).map(l=>Object.assign({}, inv, {items:undefined}, l));
      flat.forEach(r=>delete r.items);
      download(`${inv.invoiceNumber||"invoice"}.csv`, toCsv(flat), "text/csv");
    } else download(`${inv.invoiceNumber||"invoice"}.json`, JSON.stringify(inv,null,2), "application/json");
  };
})();

;
/* ===== acacia-bridge.js ===== */
/* acacia-bridge.js (v2) — keeps Customers, Suppliers and Invoices in step with Acacia Books for the same company.
 * Used by Sell, CRM, Expenses, Payroll and Projects (same file). Needs acacia_cross_app_sync.sql (v2) run once in Supabase and
 * acacia-app-inbox.js added to Books.
 *  - Books <-> app: customers / suppliers / invoices, including edits to invoice lines.
 *  - Deletes: customers & suppliers sync both ways. Invoices deleted in Books are removed here; invoices deleted
 *    here are sent to Books as a "review" item (Books must reverse stock / ledger, so you confirm it there).
 *  - Payments recorded in Sell are sent to Books as "payments to post" (you pick the bank in Books).
 *  - Sell stock follows Books invoices (matched by product name / SKU). */
(function (w) {
  'use strict';
  var low = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }
  function h(o) { var s = canon(o), x = 5381, i; for (i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return String(x >>> 0); }
  function hx(s) { var o = '', k; for (k = 1; k <= 4; k++) { var x = 5381 * k, i; for (i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i) * k) | 0; o += ('00000000' + (x >>> 0).toString(16)).slice(-8); } return o; }
  function uuidOf(s) { var x = hx(s); return x.slice(0, 8) + '-' + x.slice(8, 12) + '-4' + x.slice(13, 16) + '-a' + x.slice(17, 20) + '-' + x.slice(20, 32); }
  function numIdOf(s) { return 9000000000000 + (parseInt(hx(s).slice(0, 8), 16) % 900000000); }
  var today = function () { return new Date().toISOString().slice(0, 10); };

  /* Books company ids look like ACC-123 (made in the apps) or company_1790239285132 (made in Books) */
  var isBooksCo = function (id) { return /^(ACC-\d+|company_[A-Za-z0-9_]+)$/i.test(String(id || '')); };
  var APP = null, busy = false, timer = 0, selfSave = false;
  function db() { try { return DB; } catch (e) { try { return (0, eval)('db'); } catch (e2) { try { return (0, eval)('state'); } catch (e3) { return null; } } } }
  function user() { try { return CURRENT_USER; } catch (e) { return null; } }
  function detect() { var d = db(); if (!d) return null; if (d.suppliers && d.expenses) return 'expenses'; if (d.employees && d.payRuns && 'nextEmpSeq' in d) return 'payroll'; if (d.projects && d.tasks && d.timeEntries) return 'projects'; if (d.contacts && d.deals) return 'crm'; if (d.customers && d.invoices && d.seq) return 'sell'; return null; }
  function reg(key) { var d = db(); d._bkReg = d._bkReg || {}; d._bkReg[key] = d._bkReg[key] || {}; return d._bkReg[key]; }

  /* ---------- views used for change detection ---------- */
  var custView = function (b) { return { n: low(b.name), e: low(b.primaryEmail), p: String(b.phone || ''), a: String(b.billingAddress || ''), k: String(b.kraPin || ''), l: r2(b.creditLimit), c: b.currency || 'KES', s: b.salutation || '' }; };
  var invView = function (b) { return { no: String(b.invoiceNumber || ''), d: String(b.date || ''), c: low(b.customer), nd: Number(b.netDays) || 0, t: r2(b.totalKES != null ? b.totalKES : b.total), v: r2(b.vat), cur: b.currency || 'KES', it: (b.items || []).map(function (i) { return [low(i.desc || i.product || i.description), Number(i.qty) || 0, r2(i.price), Number(i.discount) || 0, Number(i.vatRate) || 0]; }) }; };
  var payView = function (b) { return { s: low(b.status), a: r2(b.amountPaid) }; };

  /* ---------- helpers for Books invoice shape (matches Books' own invoice code) ---------- */
  function bookItem(name, sku, qty, price, disc, ratePct, exempt) {
    var unit = price * (1 - (disc || 0) / 100), sub = unit * qty, vat = exempt ? 0 : sub * ratePct / 100;
    var cat = exempt ? 'Exempt' : (ratePct === 16 ? 'General' : (ratePct === 8 ? 'Other' : (ratePct === 0 ? 'Zero' : 'General')));
    return { desc: name, sku: sku || '', warehouse: 'Main', qty: qty, price: price, discount: disc || 0, vatRate: exempt ? 0 : ratePct, category: cat, subtotal: r2(sub), vat: r2(vat), totalWithVat: r2(sub + vat), batch: '', type: 'product' };
  }
  function bookInvoice(base, items, creating, appName) {
    var sub = 0, vat = 0, disc = 0, cat = { General: 0, Other: 0, Zero: 0, Exempt: 0 };
    items.forEach(function (i) { sub += i.subtotal; vat += i.vat; disc += i.qty * i.price * (i.discount / 100); cat[i.category] = (cat[i.category] || 0) + i.subtotal; });
    var total = sub + vat, o = base;
    o.items = items; o.total = r2(total).toFixed(2); o.vat = r2(vat).toFixed(2); o.discount = r2(disc).toFixed(2); o.vatKES = r2(vat); o.totalKES = r2(total);
    o.salesGeneral = r2(cat.General).toFixed(2); o.salesOther = r2(cat.Other).toFixed(2); o.salesZero = r2(cat.Zero).toFixed(2); o.salesExempt = r2(cat.Exempt).toFixed(2);
    o.currency = 'KES'; o.exchangeRate = 1; o.source = appName;
    if (creating) { o.account = ''; o.salesPerson = ''; o.lpo = ''; o.amountPaid = 0; o.balance = r2(total); o.paid = false; o.status = 'Unpaid'; o.createdAt = new Date().toISOString(); }
    return o;
  }
  function pendingPaid(inbox, bookId) { var s = 0; (inbox || []).forEach(function (x) { if (x && x.type === 'payment' && x.status === 'pending' && String(x.invoiceId) === String(bookId)) s += Number(x.amount) || 0; }); return s; }
  function vatCat(i) { var c = Number(i.vatRate) || 0; return { rate: c, exempt: low(i.category) === 'exempt' }; }

  /* ---------------- adapters ---------------- */
  var A = {
    sell: {
      cust: {
        list: function () { return db().customers; },
        nameOf: function (c) { return c.name; },
        toBooks: function (c) { return { salutation: '', name: c.name, primaryEmail: c.email || '', secondaryEmail: '', phone: c.phone || '', billingAddress: c.location || '', shippingAddress: '', kraPin: '', creditLimit: c.credit || 0, currency: 'KES' }; },
        make: function (b) { return { id: 'BK-' + hx(String(b.id)).slice(0, 8), name: b.name, contact: '', phone: b.phone || '', email: b.primaryEmail || '', location: b.billingAddress || '', credit: Number(b.creditLimit) || 0, balance: 0 }; },
        apply: function (c, b) { c.name = b.name; c.phone = b.phone || ''; c.email = b.primaryEmail || ''; c.location = b.billingAddress || ''; c.credit = Number(b.creditLimit) || 0; },
        add: function (c) { db().customers.unshift(c); },
        inUse: function (c) { var d = db(); return d.invoices.some(function (i) { return i.custId === c.id; }) || (d.quotes || []).some(function (q) { return q.custId === c.id; }) || (d.orders || []).some(function (o) { return o.custId === c.id; }); }
      },
      inv: {
        list: function () { return db().invoices; },
        custById: function (id) { return db().customers.find(function (c) { return c.id === id; }); },
        custByName: function (n) { return db().customers.find(function (c) { return low(c.name) === low(n); }); },
        prodFor: function (name, sku) { var P = db().products, ls = low(sku), ln = low(name); var both = P.find(function (p) { return ls && p.sku && low(p.sku) === ls && low(p.name) === ln; }); if (both) return both; var bs = P.filter(function (p) { return ls && p.sku && low(p.sku) === ls; }); if (bs.length === 1) return bs[0]; return P.find(function (p) { return low(p.name) === ln; }); },
        eligible: function (i) { return !!this.custById(i.custId); },
        numberOf: function (i) { return i.id; },
        bookNo: function (i, taken) { var n = String(i.id); return taken[n] ? 'SL-' + n : n; },
        toBooks: function (i, creating, taken) {
          var self = this, c = self.custById(i.custId), items = (i.lines || []).map(function (l) {
            var p = db().products.find(function (x) { return x.id === l.pid; });
            var nm = p ? p.name : (String(l.pid || '').indexOf('BK:') === 0 ? String(l.pid).slice(3) : (l.desc || l.pid || 'Item'));
            return bookItem(nm, p ? p.sku : '', Number(l.qty) || 0, Number(l.price) || 0, Number(l.disc) || 0, p ? Number(p.vat) || 0 : 16, false);
          });
          var base = { invoiceNumber: this.bookNo(i, taken || {}), date: i.date, customer: c ? c.name : '', customerName: c ? c.name : '', netDays: Math.max(0, Math.round((new Date(i.dueDate) - new Date(i.date)) / 86400000)) || 0, dueDate: i.dueDate || i.date };
          return bookInvoice(base, items, creating, 'Sell');
        },
        make: function (b, taken) {
          var self = this, c = this.custByName(b.customer); if (!c) return null;
          var lines = (b.items || []).map(function (i) { var p = self.prodFor(i.desc || i.product, i.sku); return { pid: p ? p.id : 'BK:' + (i.desc || i.product || 'Item'), qty: Number(i.qty) || 1, price: Number(i.price) || 0, disc: Number(i.discount) || 0 }; });
          var sub = lines.reduce(function (s, l) { return s + l.qty * l.price; }, 0), disc = lines.reduce(function (s, l) { return s + l.qty * l.price * (l.disc / 100); }, 0);
          var id = String(b.invoiceNumber || ''), exists = db().invoices.some(function (x) { return x.id === id; });
          var i = { id: id && !exists ? id : (id ? 'B-' + id : 'BK-' + hx(String(b.id)).slice(0, 8)), custId: c.id, lines: lines, date: b.date || today(), subtotal: sub, discount: disc, vat: Number(b.vat) || 0, total: Number(b.totalKES != null ? b.totalKES : b.total) || 0, paid: 0, status: 'Sent' };
          if (db().invoices.some(function (x) { return x.id === i.id; })) i.id = 'BK-' + hx(String(b.id)).slice(0, 8);
          try { i.dueDate = b.dueDate || addDays(i.date, Number(b.netDays) || 0); } catch (e) { i.dueDate = i.date; }
          return i;
        },
        pay: function (i, b, inbox, bookId) { var tot = Number(i.total) || 0, p = Math.min(tot, (Number(b.amountPaid) || (low(b.status) === 'paid' ? tot : 0)) + pendingPaid(inbox, bookId)); i.paid = p; i.status = tot > 0 && p >= tot ? 'Paid' : (p > 0 ? 'Partially Paid' : 'Sent'); },
        apply: function (i, b) { var n = this.make(b); if (!n) return; Object.keys(n).forEach(function (k) { if (k !== 'id' && k !== 'paid' && k !== 'status') i[k] = n[k]; }); },
        add: function (i) { db().invoices.unshift(i); },
        stockMap: function (i) { var m = {}; (i.lines || []).forEach(function (l) { if (db().products.some(function (p) { return p.id === l.pid && !p.bk; })) m[l.pid] = (m[l.pid] || 0) + (Number(l.qty) || 0); }); return m; },
        stock: function (i, adjust) {
          var now = this.stockMap(i), old = (i._bk && i._bk.sk) || {}, ids = {}; Object.keys(now).concat(Object.keys(old)).forEach(function (k) { ids[k] = 1; });
          if (adjust) Object.keys(ids).forEach(function (k) { var d = (now[k] || 0) - (old[k] || 0), p = db().products.find(function (x) { return x.id === k; }); if (p && d) p.stock = Math.max(0, (Number(p.stock) || 0) - d); });
          if (i._bk) i._bk.sk = now;
        },
        inUse: function () { return false; }
      },
      afterRead: function (rows) {
        var d = db(), changed = false;
        var arr = function (k) { try { var v = rows[k] && JSON.parse(rows[k].value); if (typeof v === 'string') v = JSON.parse(v); return Array.isArray(v) ? v : null; } catch (e) { return null; } };
        var inv = arr('inventory'), banks = arr('banks'), coa = arr('chartOfAccounts');
        var names = []; (banks || []).forEach(function (b) { var n = b && (b.name || b.bankName || b.accountName); if (n && names.indexOf(String(n)) < 0) names.push(String(n)); });
        w.AcaciaBooksData = { banks: names, accounts: coa || [] };
        if (inv) {
          var agg = {}, order = [];
          inv.forEach(function (x) {
            if (!x || !x.name) return;
            var sku = String(x.sku || x.code || x.itemCode || ''), key = low(sku) + '|' + low(x.name), a = agg[key];
            if (!a) { a = agg[key] = { name: String(x.name), sku: sku, qty: 0, price: 0, vat: 16, unit: String(x.unit || x.uom || 'piece'), reorder: 0 }; order.push(key); }
            a.qty += parseFloat(x.qty) || 0;
            var pr = Number(x.sellingPrice || x.sellPrice || x.price || 0) || 0; if (pr && !a.price) a.price = pr;
            var vr = x.sellVAT != null ? x.sellVAT : (x.vat != null ? x.vat : (x.vatRate != null ? x.vatRate : x.taxRate));
            if (vr != null && vr !== '') { var vs = String(vr); if (/exempt|zero/i.test(vs)) a.vat = 0; else { var m = vs.match(/\d+(\.\d+)?/); if (m) a.vat = Number(m[0]); } }
            var rl = Number(x.reorderLevel || x.reorder || 0) || 0; if (rl && !a.reorder) a.reorder = rl;
          });
          order.forEach(function (key) {
            var a = agg[key], p = d.products.find(function (x) { return x.bk === key; }); if (!p) { var lg = low(a.sku || a.name); p = d.products.find(function (x) { return x.bk === lg; }); if (p) p.bk = key; }   /* adopt a product saved under the old key instead of duplicating it */
            if (!p) {
              if (d.products.some(function (x) { return !x.bk && ((a.sku && x.sku && low(x.sku) === low(a.sku)) || low(x.name) === low(a.name)); })) return;   /* already a Sell product - leave it alone */
              d.products.unshift({ id: 'P-bk' + hx(key).slice(0, 8), name: a.name, sku: a.sku || ('BK-' + hx(key).slice(0, 6)), price: a.price, vat: a.vat, stock: a.qty, reorder: a.reorder, unit: a.unit, bk: key }); changed = true; return;
            }
            var before = JSON.stringify([p.name, p.sku, p.price, p.vat, p.stock, p.unit, p.reorder]);
            p.name = a.name; p.sku = a.sku || p.sku; p.price = a.price; p.vat = a.vat; p.stock = a.qty; p.unit = a.unit; p.reorder = a.reorder;
            if (JSON.stringify([p.name, p.sku, p.price, p.vat, p.stock, p.unit, p.reorder]) !== before) changed = true;
          });
          ST.extra = order.length + ' items from the Books inventory are available as products (price and stock come from Books).';
        }
        return changed;
      },
      save: function () { saveCompanyData(); },
      render: function () { renderPage(); }
    },
    payroll: {
      key: 'employees',
      view: function (b) { return { n: low(b.name), p: String(b.position || ''), d: String(b.department || ''), e: low(b.email), ph: String(b.phone || ''), j: String(b.joinDate || ''), s: r2(b.salary) }; },
      cust: {
        noExtras: true,
        list: function () { return db().employees; },
        nameOf: function (e) { return e.name; },
        bookIdFor: function (e) { return String(e.empNo || e.id); },
        match: function (e, b) { return low(e.name) === low(b.name) || (String(e.empNo) === String(b.id) && low(e.name) === low(b.name)); },
        toBooks: function (e) { return { name: e.name, id: String(e.empNo || e.id), position: e.jobTitle || '', department: e.department || '', email: e.email || '', phone: e.phone || '', joinDate: e.employmentDate || '', salary: Number(e.basicSalary) || 0 }; },
        make: function (b) {
          var d = db(), dept = b.department || (d.departments && d.departments[0]) || '', title = b.position || (d.jobTitles && d.jobTitles[0]) || '';
          if (dept && Array.isArray(d.departments) && d.departments.indexOf(dept) < 0) d.departments.push(dept);
          if (title && Array.isArray(d.jobTitles) && d.jobTitles.indexOf(title) < 0) d.jobTitles.push(title);
          return { id: 'emp-bk' + hx(String(b.id) + ':' + String(b.name)).slice(0, 7), empNo: String(b.id), name: b.name, department: dept, jobTitle: title, employmentDate: b.joinDate || today(), basicSalary: Number(b.salary) || 0, phone: b.phone || '', email: b.email || '', bankName: '', bankAccount: '', kraPin: '', nssfNo: '', shifNo: '', status: 'Active', allowances: [], deductions: [], leaveBalance: 21 };
        },
        apply: function (e, b) { e.name = b.name; e.department = b.department || e.department; e.jobTitle = b.position || e.jobTitle; e.employmentDate = b.joinDate || e.employmentDate; e.basicSalary = Number(b.salary) || 0; e.phone = b.phone || ''; e.email = b.email || ''; var d = db(); if (e.department && Array.isArray(d.departments) && d.departments.indexOf(e.department) < 0) d.departments.push(e.department); if (e.jobTitle && Array.isArray(d.jobTitles) && d.jobTitles.indexOf(e.jobTitle) < 0) d.jobTitles.push(e.jobTitle); },
        add: function (e) { db().employees.push(e); },
        inUse: function (e) { return (db().payRuns || []).some(function (r) { return (r.employeeIds || []).indexOf(e.id) > -1; }); }
      },
      save: function () { saveState(); },
      render: function () { renderAll(); }
    },
    projects: {
      key: 'projects',
      view: function (b) { return { n: low(b.title), s: String(b.status || ''), p: String(b.priority || ''), sd: String(b.startDate || ''), ed: String(b.endDate || ''), b: r2(b.budget), g: Number(b.progress) || 0, d: String(b.description || '') }; },
      cust: {
        noExtras: true,
        list: function () { return db().projects; },
        nameOf: function (p) { return p.name; },
        toBooks: function (p, creating) {
          var st = p.status === 'Planning' ? 'Not Started' : (p.status || 'Not Started'), pr = p.priority === 'Urgent' ? 'High' : (p.priority || 'Medium');
          var o = { title: p.name, status: st, priority: pr, startDate: p.startDate || '', endDate: p.endDate || '', budget: String(Number(p.budget) || 0), description: p.description || '', progress: Number(p.progress) || 0 };
          if (creating) { o.department = ''; o.type = ''; o.dateCreated = new Date().toLocaleString(); }
          return o;
        },
        okIn: function (list, v, d) { return Array.isArray(list) && list.indexOf(v) > -1 ? v : d; },
        make: function (b) {
          var d = db(), set = d.settings || {}, code = '';
          try { code = (set.projectNumberingPrefix || 'PRJ-') + String(set.nextProjectNumber || 1).padStart(3, '0'); set.nextProjectNumber = (set.nextProjectNumber || 1) + 1; } catch (e) {}
          return { id: 'projects_bk' + hx(String(b.id)).slice(0, 7), name: b.title || 'Untitled', code: code, client: '', manager: '', status: this.okIn(set.projectStatuses, b.status, 'Not Started'), priority: this.okIn(set.priorities, b.priority, 'Medium'), startDate: b.startDate || '', endDate: b.endDate || '', budget: Number(b.budget) || 0, actualCost: 0, labourCost: 0, materialsCost: 0, servicesCost: 0, otherCost: 0, progress: Number(b.progress) || 0, description: b.description || '' };
        },
        apply: function (p, b) { var set = db().settings || {}; p.name = b.title || p.name; p.status = this.okIn(set.projectStatuses, b.status, p.status); p.priority = this.okIn(set.priorities, b.priority, p.priority); p.startDate = b.startDate || ''; p.endDate = b.endDate || ''; p.budget = Number(b.budget) || 0; p.progress = Number(b.progress) || 0; p.description = b.description || ''; },
        add: function (p) { db().projects.push(p); },
        inUse: function (p) { var d = db(); return ['tasks', 'milestones', 'timeEntries', 'issues', 'documents'].some(function (k) { return (d[k] || []).some(function (x) { return x.projectId === p.id; }); }); }
      },
      save: function () { saveState(); },
      render: function () { render(); }
    },
    expenses: {
      key: 'suppliers',
      view: function (b) { return { n: low(b.name), e: low(b.primaryEmail), p: String(b.phone || '') }; },
      cust: {
        list: function () { return db().suppliers; },
        nameOf: function (s) { return s.name; },
        toBooks: function (s) { var c = String(s.contact || '').trim(), em = /@/.test(c); return { salutation: '', name: s.name, primaryEmail: em ? c : '', phone: em ? '' : c, currency: 'KES' }; },
        make: function (b) { return { id: 'sup_bk' + hx(String(b.id)).slice(0, 8), name: b.name, contact: b.primaryEmail || b.phone || '', notes: '' }; },
        apply: function (s, b) { s.name = b.name; s.contact = b.primaryEmail || b.phone || s.contact || ''; },
        add: function (s) { db().suppliers.push(s); },
        inUse: function (s) { return (db().expenses || []).some(function (e) { return e.supplierId === s.id; }); }
      },
      afterRead: function (rows) {
        var d = db(), changed = false;
        var arr = function (k) { try { var v = rows[k] && JSON.parse(rows[k].value); if (typeof v === 'string') v = JSON.parse(v); return Array.isArray(v) ? v : null; } catch (e) { return null; } };
        var coa = arr('chartOfAccounts'), banks = arr('banks'), nAcc = 0;
        if (coa) {
          var byCode = {}, isParent = {}, groups = {}, order = [];
          coa.forEach(function (a) { if (a && a.code != null) byCode[String(a.code)] = a; });
          coa.forEach(function (a) { if (a && a.parentCode != null && a.parentCode !== '') isParent[String(a.parentCode)] = 1; });
          coa.forEach(function (a) {
            if (!a || !a.name || a.active === false || !/expense|cost of/i.test(String(a.type || ''))) return;
            if (a.code != null && isParent[String(a.code)]) return;                 /* header accounts only name a group */
            var par = a.parentName || (a.parentCode != null && byCode[String(a.parentCode)] && byCode[String(a.parentCode)].name) || a.category || 'Expenses';
            if (low(par) === low(a.name)) par = 'Expenses';
            if (!groups[par]) { groups[par] = []; order.push(par); }
            if (groups[par].indexOf(a.name) < 0) { groups[par].push(a.name); nAcc++; }
          });
          if (nAcc) {
            var used = {}; order.forEach(function (g) { groups[g].forEach(function (n) { used[low(n)] = 1; }); });
            var extra = []; (d.expenses || []).forEach(function (e) { if (e.category && !used[low(e.category)] && extra.indexOf(e.category) < 0) extra.push(e.category); });
            var cats = {}; order.forEach(function (g) { cats[g] = groups[g]; }); if (extra.length) cats['Other (not in Books chart of accounts)'] = extra;
            if (h(cats) !== d._bkCat) { d.categories = cats; d._bkCat = h(cats); changed = true; }
          }
        }
        if (banks) {
          try {
            var sel = document.getElementById('f_payaccount');
            if (sel && sel.options) { banks.forEach(function (b) { var n = b && (b.name || b.bankName || b.accountName); if (!n) return; var has = Array.prototype.some.call(sel.options, function (o) { return low(o.value || o.text) === low(n); }); if (!has) { var o = document.createElement('option'); o.value = o.textContent = n; sel.appendChild(o); } }); }
          } catch (e) {}
        }
        ST.extra = coa ? (nAcc ? nAcc + ' expense accounts come from the Books chart of accounts.' : 'Books has no expense accounts yet, so the built-in categories are being used.') : '';
        return changed;
      },
      save: function () { saveDB(); },
      render: function () { try { renderSuppliers(); populateSupplierSelect(); } catch (e) {} try { populateAccountSelect(); } catch (e) {} try { renderCategories(); } catch (e) {} }
    },
    crm: {
      cust: {
        list: function () { return db().contacts; },
        nameOf: function (c) { return c.companyName || [c.salutation, c.first, c.last].filter(Boolean).join(' '); },
        toBooks: function (c) { return { salutation: c.salutation || '', name: this.nameOf(c), primaryEmail: c.email || '', secondaryEmail: c.email2 || '', phone: c.phone || '', billingAddress: c.billingAddress || '', shippingAddress: c.shippingAddress || '', kraPin: c.kraPin || '', creditLimit: c.creditLimit || 0, currency: c.currency || 'KES' }; },
        make: function (b) { var u = user() || {}; return { id: 'con_bk' + hx(String(b.id)).slice(0, 7), salutation: b.salutation || '', first: b.name, last: '', companyName: '', account: '', owner: u.name || '', email: b.primaryEmail || '', email2: b.secondaryEmail || '', phone: b.phone || '', kraPin: b.kraPin || '', currency: b.currency || 'KES', creditLimit: Number(b.creditLimit) || 0, billingAddress: b.billingAddress || '', shippingAddress: b.shippingAddress || '', source: 'Acacia Books', created: today() }; },
        apply: function (c, b) { if (low(b.name) !== low(this.nameOf(c))) { c.first = b.name; c.last = ''; c.companyName = ''; } c.salutation = b.salutation || ''; c.email = b.primaryEmail || ''; c.email2 = b.secondaryEmail || ''; c.phone = b.phone || ''; c.kraPin = b.kraPin || ''; c.currency = b.currency || 'KES'; c.creditLimit = Number(b.creditLimit) || 0; c.billingAddress = b.billingAddress || ''; c.shippingAddress = b.shippingAddress || ''; },
        add: function (c) { db().contacts.push(c); },
        inUse: function (c) { return (db().deals || []).some(function (d) { return d.contact === c.id; }); }
      },
      inv: {
        list: function () { return db().deals; },
        contactById: function (id) { return db().contacts.find(function (c) { return c.id === id; }); },
        contactByName: function (n) { var self = A.crm.cust; return db().contacts.find(function (c) { return low(self.nameOf(c)) === low(n); }); },
        eligible: function (d) { return !!(d.invoiceNumber && d.contact && (d.items || []).length && d.stage === 'Closed Won' && this.contactById(d.contact)); },
        numberOf: function (d) { return d.invoiceNumber; },
        bookNo: function (d, taken) { var n = String(d.invoiceNumber); return taken[n] ? 'CR-' + n : n; },
        toBooks: function (d, creating, taken) {
          var c = this.contactById(d.contact), items = (d.items || []).map(function (l) {
            var ex = l.tax === 'exempt';
            return bookItem(l.description || '', '', Number(l.qty) || 0, Number(l.price) || 0, Number(l.discount) || 0, ex ? 0 : (Number(l.tax) || 0), ex);
          });
          var nm = c ? A.crm.cust.nameOf(c) : '';
          var base = { invoiceNumber: this.bookNo(d, taken || {}), date: d.invoiceDate || d.created || today(), customer: nm, customerName: nm, netDays: Number(d.netDays) || 0, dueDate: d.dueDate || d.invoiceDate || today() };
          var o = bookInvoice(base, items, creating, 'CRM'); if (creating) { o.salesPerson = d.owner || ''; o.lpo = d.lpo || ''; } return o;
        },
        make: function (b) {
          var c = this.contactByName(b.customer); if (!c) return null;
          var u = user() || {}, items = (b.items || []).map(function (i) { return { description: i.desc || i.product || 'Item', type: 'product', qty: Number(i.qty) || 1, price: Number(i.price) || 0, discount: Number(i.discount) || 0, tax: low(i.category) === 'exempt' ? 'exempt' : String(Number(i.vatRate) || 0) }; });
          var sub = 0; items.forEach(function (l) { sub += l.qty * l.price * (1 - l.discount / 100); });
          var tot = Number(b.totalKES != null ? b.totalKES : b.total) || 0;
          var d = { id: 'deal_bk' + hx(String(b.id)).slice(0, 7), name: 'Invoice ' + (b.invoiceNumber || ''), account: c.account || '', contact: c.id, owner: u.name || c.owner || '', probability: 100, closing: b.date || '', type: 'New Business', source: 'Acacia Books', invoiceNumber: b.invoiceNumber || '', invoiceDate: b.date || '', netDays: Number(b.netDays) || 0, dueDate: b.dueDate || b.date || '', basis: 'accrual', currency: b.currency || 'KES', exchangeRate: 1, items: items, created: today(), subTotal: sub, discountTotal: 0, taxable: sub, vat: Number(b.vat) || 0, total: tot, amount: tot };
          return d;
        },
        pay: function (d, b) { d.stage = low(b.status) === 'draft' ? 'Proposal' : 'Closed Won'; },
        apply: function (d, b) { var n = this.make(b); if (!n) return; Object.keys(n).forEach(function (k) { if (k !== 'id' && k !== 'owner' && k !== 'created' && k !== 'stage') d[k] = n[k]; }); },
        add: function (d) { db().deals.push(d); },
        inUse: function () { return false; }
      },
      save: function () { save(); },
      render: function () { renderView(); }
    }
  };


  /* ---------- visible status (so a failure is never silent) ---------- */
  var ST = { state: 'wait', msg: 'Waiting for login…', at: null, company: '', counts: '', err: '' }, pill = null, pop = null;
  function explain(e) {
    var m = String((e && e.message) || e || ''), c = e && e.code, st = e && e.status;
    if (c === 'missing' || st === 404 || /could not find the function|schema cache/i.test(m)) return 'Supabase does not have the sync functions yet. Run acacia_cross_app_sync.sql (latest version) in Supabase > SQL Editor, then press Sync now.';
    if (st === 401 || st === 403 || /permission denied/i.test(m)) return 'Supabase refused the call (permissions). Re-run acacia_cross_app_sync.sql, which re-grants access. Details: ' + m;
    if (c === 'offline') return 'Cannot reach Supabase. Check the internet connection.';
    return m || 'Unknown error';
  }
  function paint() {
    try {
      if (!document.body || !document.createElement) return;
      if (!pill) {
        pill = document.createElement('button'); pill.type = 'button'; pill.id = 'acxBridgePill';
        pill.style.cssText = 'position:fixed;left:12px;bottom:68px;z-index:99990;border:0;border-radius:999px;padding:5px 11px;font:600 11px system-ui,sans-serif;color:#fff;cursor:pointer;opacity:.9;box-shadow:0 2px 8px rgba(0,0,0,.25)';
        pill.onclick = function () { togglePop(); }; document.body.appendChild(pill);
      }
      pill.style.background = ST.state === 'ok' ? '#0f766e' : (ST.state === 'error' || ST.state === 'warn' ? '#b45309' : '#6b7280');
      pill.textContent = ST.state === 'ok' ? '🔗 Books sync ✓' : (ST.state === 'error' ? '⚠ Books sync problem' : (ST.state === 'warn' ? '⚠ Books sync: check' : '🔗 Books sync…'));
      if (ST.state === 'ok') {
        if (pill._last !== 'ok') { pill.style.display = ''; clearTimeout(pill._t); pill._t = setTimeout(function () { if (pill && ST.state === 'ok' && !pop) pill.style.display = 'none'; }, 4000); }
      } else { clearTimeout(pill._t); pill.style.display = ''; }
      pill._last = ST.state;
      if (pop) fillPop();
    } catch (e) {}
  }
  function fillPop() {
    pop.innerHTML = '<div style="font-weight:700;margin-bottom:6px">Books sync</div><div style="margin-bottom:6px">' + String(ST.msg).replace(/</g, '&lt;') + '</div><div style="color:#6b7280;font-size:11px;margin-bottom:8px">Company ID: <b>' + (ST.company || '—') + '</b>' + (ST.at ? ' · last run ' + ST.at.toLocaleTimeString() : '') + (ST.counts ? '<br>' + ST.counts : '') + (ST.extra ? '<br>' + ST.extra : '') + '</div><button id="acxBridgeNow" style="background:#0f766e;color:#fff;border:0;border-radius:6px;padding:5px 10px;cursor:pointer">Sync now</button> <button id="acxBridgeCopy" style="border:1px solid #d1d5db;background:#fff;border-radius:6px;padding:5px 10px;cursor:pointer">Copy details</button> <button id="acxBridgeX" style="border:1px solid #d1d5db;background:#fff;border-radius:6px;padding:5px 10px;cursor:pointer">Close</button>';
    pop.querySelector('#acxBridgeNow').onclick = function () { ST.msg = 'Syncing…'; fillPop(); sync(true); };
    pop.querySelector('#acxBridgeCopy').onclick = function () {
      var u = user() || {}, txt = JSON.stringify({ app: APP, companyId: ST.company, loginEmail: u.email || '', status: ST.state, message: ST.msg, books: ST.counts, extra: ST.extra || '', lastError: ST.err || '', lastRun: ST.at ? ST.at.toISOString() : '', page: (location && location.host || '') + (location && location.pathname || '') }, null, 2), b = this;
      var done = function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy details'; }, 1800); };
      try { navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); }); } catch (e) { fallbackCopy(txt); done(); }
    };
    pop.querySelector('#acxBridgeX').onclick = function () { pop.remove(); pop = null; };
  }
  function fallbackCopy(t) { try { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } catch (e) {} }
  function togglePop() {
    if (pop) { pop.remove(); pop = null; return; }
    pop = document.createElement('div'); pop.style.cssText = 'position:fixed;left:12px;bottom:102px;z-index:99991;background:#fff;color:#111;border:1px solid #e5e7eb;border-radius:10px;padding:12px;width:min(340px,92vw);font:12px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.2)';
    document.body.appendChild(pop); fillPop();
  }
  function setSt(state, msg) { ST.state = state; ST.msg = msg; ST.at = new Date(); paint(); }


  /* Projects: offer Books customers as suggestions in the project "Client" box (still free text) */
  var clientNames = [], clientObs = null;
  function applyClientList() {
    try {
      if (APP !== 'projects' || !document.body || !document.querySelectorAll) return;
      var dl = document.getElementById('acxBooksCustomers');
      if (!dl) { dl = document.createElement('datalist'); dl.id = 'acxBooksCustomers'; document.body.appendChild(dl); }
      var want = clientNames.slice(0, 500).map(function (n) { return String(n).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); });
      var html = want.map(function (n) { return '<option value="' + n + '">'; }).join('');
      if (dl.getAttribute('data-h') !== h(want)) { dl.innerHTML = html; dl.setAttribute('data-h', h(want)); }
      Array.prototype.forEach.call(document.querySelectorAll('input[data-key="client"]'), function (i) { if (i.getAttribute('list') !== 'acxBooksCustomers') i.setAttribute('list', 'acxBooksCustomers'); });
      if (!clientObs && typeof MutationObserver !== 'undefined') { clientObs = new MutationObserver(function () { applyClientList(); }); clientObs.observe(document.body, { childList: true, subtree: true }); }
    } catch (e) {}
  }

  /* ---------------- one sync pass for one kind ---------------- */
  function bookId(appId, isInv) { return isInv ? numIdOf(APP + ':' + appId) : uuidOf(APP + ':' + appId); }
  function removeFrom(list, rec) { var i = list.indexOf(rec); if (i > -1) list.splice(i, 1); }

  async function pass(company, K, vw, rows, key, isInv, inbox, out) {
    var changed = false, pushes = [], deletes = [], later = [], row = rows[key], bArr = [], R = reg(key);
    var have = !!row;                                        /* no row = Books has none yet (nothing may be removed from the app then) */
    if (row) { try { var p = JSON.parse(row.value); if (typeof p === 'string') p = JSON.parse(p); if (!Array.isArray(p)) return false; bArr = p; } catch (e) { return false; } }
    var byId = {}, taken = {}; bArr.forEach(function (b) { if (b && b.id != null) { byId[String(b.id)] = b; if (b.invoiceNumber) taken[String(b.invoiceNumber)] = 1; } });
    var recs = K.list(), linked = {};
    recs.forEach(function (r) { if (r._bk) { linked[String(r._bk.id)] = r; if (!R[String(r._bk.id)]) R[String(r._bk.id)] = { a: r.id, m: 0, t: 0 }; else { R[String(r._bk.id)].a = r.id; R[String(r._bk.id)].m = 0; } } });

    /* deleted in the app? (confirmed on two passes in a row) */
    Object.keys(R).forEach(function (bid) {
      var e = R[bid]; if (e.t) { if (!byId[bid]) delete R[bid]; return; }
      if (recs.some(function (x) { return x.id === e.a; })) { e.m = 0; return; }
      if (!byId[bid]) { delete R[bid]; return; }
      e.m = (e.m || 0) + 1;
      if (e.m >= 2) {
        if (isInv) { out.inbox.push({ id: 'del-' + bid, type: 'invoiceDelete', status: 'pending', app: APP === 'sell' ? 'Sell' : 'CRM', invoiceId: byId[bid].id, invoiceNumber: byId[bid].invoiceNumber, customer: byId[bid].customer, amount: byId[bid].totalKES || byId[bid].total, createdAt: new Date().toISOString() }); e.t = 1; }
        else if (out.usedNames && out.usedNames[low(byId[bid].name)]) { e.t = 1; /* Books still has invoices for this customer: keep it there */ }
        else { deletes.push(bid); (function (b2) { later.push(function () { delete R[b2]; }); })(bid); }
        changed = true;
      }
    });

    /* deleted in Books? (two passes in a row; never remove something still in use here) */
    recs.slice().forEach(function (r) {
      if (!r._bk) return; var id = String(r._bk.id);
      if (!have) return;
      if (byId[id]) { r._bk.m = 0; return; }
      r._bk.m = (r._bk.m || 0) + 1;
      if (r._bk.m >= 2 && !(K.inUse && K.inUse(r))) { removeFrom(recs, r); delete R[id]; delete linked[id]; changed = true; }
    });

    /* linked: Books changed -> apply (incl. lines); app changed -> push */
    K.list().forEach(function (r) {
      if (!r._bk) return;
      var b = byId[String(r._bk.id)]; if (!b) return;
      var bh = h(vw(b)), ph = h(payView(b)), ah = h(vw(K.toBooks(r, false, taken)));
      if (bh !== r._bk.bh) {
        K.apply(r, b); if (isInv && K.stock && APP === 'sell') K.stock(r, true);
        r._bk.bh = bh; r._bk.ah = h(vw(K.toBooks(r, false, taken))); r._bk.ph = ph; changed = true;
        if (isInv) K.pay(r, b, inbox, r._bk.id);
      } else if (isInv && ph !== r._bk.ph) { K.pay(r, b, inbox, r._bk.id); r._bk.ph = ph; changed = true; }
      else if (ah !== r._bk.ah) {
        var o = K.toBooks(r, false, taken); o.id = r._bk.id;
        if (isInv && !o.customer) return;                    /* customer removed here: never blank the customer in Books */
        pushes.push(o);
        (function (rr, oo, aa) { later.push(function () { rr._bk.ah = aa; rr._bk.bh = h(vw(oo)); if (isInv && K.stock && APP === 'sell') K.stock(rr, false); }); })(r, o, ah);
      }
    });

    /* Books records not linked yet: pair with a clearly identical app record, else import */
    bArr.forEach(function (b) {
      if (!b || b.id == null || linked[String(b.id)] || R[String(b.id)]) return;
      var mate = null;
      K.list().forEach(function (r) {
        if (mate || r._bk) return;
        if (isInv) { if (K.eligible(r)) { var t = K.toBooks(r, false, {}); if (String(t.invoiceNumber) === String(b.invoiceNumber) && t.date === b.date && low(t.customer) === low(b.customer) && Math.abs(Number(t.totalKES) - Number(b.totalKES != null ? b.totalKES : b.total)) < 0.01) mate = r; } }
        else if (K.match ? K.match(r, b) : low(K.nameOf(r)) === low(b.name)) mate = r;
      });
      if (mate) { mate._bk = { id: b.id, bh: h(vw(b)), ah: h(vw(K.toBooks(mate, false, taken))), ph: h(payView(b)) }; if (isInv && K.stock && APP === 'sell') K.stock(mate, false); R[String(b.id)] = { a: mate.id, m: 0, t: 0 }; changed = true; linked[String(b.id)] = mate; return; }
      var n = K.make(b, taken); if (!n) return;
      n._bk = { id: b.id, bh: h(vw(b)), ah: '', ph: h(payView(b)), imp: 1 };
      if (!K.list().some(function (x) { return x.id === n.id; })) {
        K.add(n); n._bk.ah = h(vw(K.toBooks(n, false, taken)));
        if (isInv) { K.pay(n, b, inbox, b.id); if (K.stock && APP === 'sell') K.stock(n, true); }
        R[String(b.id)] = { a: n.id, m: 0, t: 0 }; changed = true; linked[String(b.id)] = n;
      }
    });

    /* app records Books has never seen */
    K.list().slice().forEach(function (r) {
      if (r._bk) return;
      if (isInv && !K.eligible(r)) return;
      if (!isInv && !String(K.nameOf(r) || '').trim()) return;
      var o = K.toBooks(r, true, taken); o.id = K.bookIdFor ? K.bookIdFor(r) : bookId(r.id, isInv);
      if (K.bookIdFor && byId[String(o.id)]) o.id = String(o.id) + '-' + hx(String(r.id)).slice(0, 3);   /* same number already used by a different person in Books */
      if (!isInv && !K.noExtras) { o.createdAt = new Date().toISOString(); o.receivables = 0; } else if (isInv) taken[o.invoiceNumber] = 1;
      pushes.push(o);
      (function (rr, oo) { later.push(function () { rr._bk = { id: oo.id, bh: h(vw(oo)), ah: h(vw(K.toBooks(rr, false, taken))), ph: h(payView(oo)) }; if (isInv && K.stock && APP === 'sell') K.stock(rr, false); R[String(oo.id)] = { a: rr.id, m: 0, t: 0 }; }); })(r, o);
    });

    var rpc = w.AcaciaCloud.rpc;
    for (var i = 0; i < pushes.length; i += 100) await rpc('acx_books_upsert', { p_company: company, p_key: key, p_records: pushes.slice(i, i + 100) });
    if (deletes.length) await rpc('acx_books_delete', { p_company: company, p_key: key, p_ids: deletes });
    later.forEach(function (f) { f(); });
    if (pushes.length || deletes.length) changed = true;
    return changed;
  }

  /* Sell payments -> Books "payments to post" */
  function queuePayments(ad, out) {
    if (APP !== 'sell') return false;
    var d = db(), R = reg('pay'), any = false;
    (d.payments || []).forEach(function (p) {
      if (R[p.id]) return;
      var inv = d.invoices.find(function (i) { return i.id === p.invoiceId; }); if (!inv || !inv._bk) return;
      var c = d.customers.find(function (x) { return x.id === inv.custId; });
      out.inbox.push({ id: 'pay-' + p.id, type: 'payment', status: 'pending', app: 'Sell', date: p.date || today(), customer: c ? c.name : '', invoiceId: inv._bk.id, invoiceNumber: ad.inv.bookNo(inv, {}), amount: Number(p.amount) || 0, method: p.method || 'Cash', reference: p.id, createdAt: new Date().toISOString() });
      out.paid.push(p.id); any = true;
    });
    return any;
  }


  /* Payroll: approved pay runs -> Books "payroll to post" (Books works out its own statutory deductions) */
  function queueRuns(out) {
    if (APP !== 'payroll') return false;
    var d = db(), R = reg('run'), any = false;
    (d.payRuns || []).forEach(function (run) {
      if (!run || R[run.id] || ['Approved', 'Posted', 'Paid'].indexOf(run.status) < 0) return;
      var lines = (run.lines || []).map(function (l) {
        var e = (d.employees || []).find(function (x) { return x.id === l.employeeId; });
        return { empId: String((e && e._bk && e._bk.id) || l.empNo || l.employeeId), empNo: l.empNo || '', name: l.name || '', gross: r2(l.gross), net: r2(l.net) };
      }).filter(function (l) { return l.gross > 0; });
      if (!lines.length) return;
      var pd = String(run.payDate || '').slice(0, 7) || today().slice(0, 7);
      out.inbox.push({ id: 'run-' + run.id, type: 'payroll', status: 'pending', app: 'Payroll', period: run.period || pd, month: pd, payDate: run.payDate || '', lines: lines, gross: r2(lines.reduce(function (a, l) { return a + l.gross; }, 0)), net: r2(lines.reduce(function (a, l) { return a + l.net; }, 0)), createdAt: new Date().toISOString() });
      out.runs.push(run.id); any = true;
    });
    return any;
  }

  function readKeys() { var k = ['customers', 'invoices', 'suppliers', 'employees', 'projects', 'appInbox']; if (APP === 'expenses') k.push('chartOfAccounts', 'banks'); if (APP === 'projects') k.push('plans', 'budgets'); if (APP === 'sell') k.push('inventory', 'banks', 'chartOfAccounts'); return k; }

  async function sync(force) {
    if (busy) return; var u = user(); APP = detect();
    if (!u || !APP) return;
    if (!w.AcaciaCloud || !isBooksCo(u.companyId)) { ST.company = u.companyId || ''; setSt('warn', 'This login has no company ID that Books can match (ID "' + (u.companyId || 'none') + '"). Sign in with the same company account that Books uses.'); return; }
    ST.company = u.companyId;
    busy = true;
    try {
      var rows = {}, res = await w.AcaciaCloud.rpc('acx_books_read', { p_company: u.companyId, p_keys: readKeys() });
      (res || []).forEach(function (r) { rows[r.key] = r; });
      if (APP === 'projects' && rows.projects) {
        try { var pj = JSON.parse(rows.projects.value); if (typeof pj === 'string') pj = JSON.parse(pj);
          if (Array.isArray(pj) && pj.some(function (x) { return x && x.id == null; })) {
            await w.AcaciaCloud.rpc('acx_books_upsert', { p_company: u.companyId, p_key: 'projects', p_records: [] });
            rows = {}; ((await w.AcaciaCloud.rpc('acx_books_read', { p_company: u.companyId, p_keys: readKeys() })) || []).forEach(function (r) { rows[r.key] = r; });
          } } catch (e) { throw e; }
      }
      var nB = { c: 0, i: 0, s: 0, e: 0, p: 0 };
      ['customers', 'invoices', 'suppliers', 'employees', 'projects'].forEach(function (k) { try { var a = rows[k] && JSON.parse(rows[k].value); if (typeof a === 'string') a = JSON.parse(a); if (Array.isArray(a)) nB[k[0]] = a.length; } catch (e) {} });
      ST.counts = APP === 'projects' ? 'Books has ' + nB.p + ' projects for this company ID.' : APP === 'payroll' ? 'Books has ' + nB.e + ' employees for this company ID.' : 'Books has ' + nB.c + ' customers, ' + nB.i + ' invoices, ' + nB.s + ' suppliers for this company ID.';
      if (APP === 'projects') { try { var cu = rows.customers && JSON.parse(rows.customers.value); if (typeof cu === 'string') cu = JSON.parse(cu); clientNames = (cu || []).map(function (x) { return x && x.name; }).filter(Boolean).sort(); applyClientList(); } catch (e) {} }
      if (APP === 'projects') {
        var bd = { plans: [], budgets: [] };
        ['plans', 'budgets'].forEach(function (k) { try { var v = rows[k] && JSON.parse(rows[k].value); if (typeof v === 'string') v = JSON.parse(v); if (Array.isArray(v)) bd[k] = v; } catch (e) {} });
        w.AcaciaBooksData = bd; ST.extra = bd.plans.length + ' plans and ' + bd.budgets.length + ' budgets from Books are available in the project form.';
      }
      var inbox = []; try { if (rows.appInbox) { var q = JSON.parse(rows.appInbox.value); if (typeof q === 'string') q = JSON.parse(q); if (Array.isArray(q)) inbox = q; } } catch (e) {}
      var out = { inbox: [], paid: [], runs: [], usedNames: {} }, ad = A[APP], c1 = false, c2 = false, c3 = false;
      try { var iv = rows.invoices && JSON.parse(rows.invoices.value); if (typeof iv === 'string') iv = JSON.parse(iv); (iv || []).forEach(function (x) { if (x && x.customer) out.usedNames[low(x.customer)] = 1; }); } catch (e) {}
      if (ad.cust) c1 = await pass(u.companyId, ad.cust, ad.view || custView, rows, ad.key || 'customers', false, inbox, out);
      if (ad.inv) c2 = await pass(u.companyId, ad.inv, invView, rows, 'invoices', true, inbox, out);
      c3 = queuePayments(ad, out); c3 = queueRuns(out) || c3;
      var keepExtra = ST.extra; ST.extra = APP === 'projects' ? keepExtra : ''; if (ad.afterRead) { try { c3 = ad.afterRead(rows) || c3; } catch (e) { console.warn('[acacia-bridge] accounts', e); } }
      if (out.inbox.length) {
        await w.AcaciaCloud.rpc('acx_books_upsert', { p_company: u.companyId, p_key: 'appInbox', p_records: out.inbox });
        out.paid.forEach(function (id) { reg('pay')[id] = 1; });
        out.runs.forEach(function (id) { reg('run')[id] = 1; });
      }
      setSt((APP === 'projects' ? nB.p : APP === 'payroll' ? nB.e : nB.c + nB.i + nB.s) === 0 ? 'warn' : 'ok', (APP === 'projects' ? nB.p : APP === 'payroll' ? nB.e : nB.c + nB.i + nB.s) === 0 ? 'Connected, but Books has no customers, invoices or suppliers under this company ID (for Payroll: no employees, for Projects: no projects). If Books does have data, Books is using a different company ID than this login — run acacia_sync_diagnose.sql in Supabase to compare.' : 'Connected and in sync.');
      if (c1 || c2 || c3 || out.inbox.length) { selfSave = true; try { ad.save(); } finally { selfSave = false; } try { var a = document.activeElement; if (!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) ad.render(); } catch (e) {} }
    } catch (e) { console.error('[acacia-bridge]', e); ST.err = String((e && (e.message || e.code || e.status)) || e); setSt('error', explain(e)); }
    busy = false;
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(sync, ms || 4000); }

  /* sell: show Books line items by name */
  if (typeof w.prodName === 'function') { var _pn = w.prodName; w.prodName = function (id) { return String(id).indexOf('BK:') === 0 ? String(id).slice(3) : _pn(id); }; }

  var rawSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) { rawSet.apply(this, arguments); try { if (!selfSave && this === w.localStorage && /_(ACC-\d+|company_[A-Za-z0-9_]+)$/i.test(String(k)) && user()) soon(4000); } catch (e) {} };
  setInterval(function () { if (!document.hidden) sync(); }, 20000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) soon(800); });
  setTimeout(function wait() { if (user()) sync(); setTimeout(wait, user() ? 60000 : 1500); }, 1500);
  w.AcaciaBridge = { sync: sync, status: function () { return ST; } };
})(window);

;
/* ===== acacia-books-crm.js ===== */
/* acacia-books-crm.js — brings the rest of Books' sales data into the CRM (customers are handled by acacia-bridge.js).
 * Needs acacia_crm_books_sync.sql run once in Supabase.
 *  1 Customers ............ (acacia-bridge.js) + Books customer ID kept on each contact
 *  2 Products & services .. imported into Products (SKU, description, price, VAT rate); used by quotations
 *  3 Invoices ............. shown on the customer profile + "Invoices & Payments" page
 *  4 Payments received .... amount, date, method, reference
 *  5 Outstanding balances . unpaid / overdue invoices, "Overdue follow-up" page, dashboard summary
 *  6 Credit notes ......... issued / applied / unapplied
 *  7 Quotes & sales orders  Books quotations are imported into Quotations; Books sales orders are listed per customer
 *  8 Company & branches ... branch of each customer (from where its invoices were issued)
 *  9 Sales reps ........... the Books sales person becomes the contact's rep (and owner when a CRM user has the same name)
 * Books remains the source of truth: these records refresh from Books. */
(function (w) {
  'use strict';
  var KEYS = ['customers', 'invoices', 'inventory', 'services', 'products', 'receipts', 'customerPayments', 'creditNotes', 'creditNoteApplications', 'quotes', 'orders', 'branches', 'warehouses', 'orgInfo', 'acaciaOrgProfile', 'exchangeRates'];
  var low = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
  var num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  var iso = function (v) { return String(v || '').slice(0, 10); };
  var today = function () { return new Date().toISOString().slice(0, 10); };
  var E = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var M = function (n) { return 'KSh ' + Math.round(Number(n) || 0).toLocaleString('en-KE'); };
  function addDays(d, n) { if (!d) return ''; var x = new Date(iso(d) + 'T00:00:00'); if (isNaN(x)) return ''; x.setDate(x.getDate() + (Number(n) || 0)); return x.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000); }
  function hx(s) { var o = '', k; for (k = 1; k <= 4; k++) { var x = 5381 * k, i; for (i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i) * k) | 0; o += ('00000000' + (x >>> 0).toString(16)).slice(-8); } return o; }
  function canon(v) { if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'; if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}'; return JSON.stringify(v); }
  function h(o) { var s = canon(o), x = 5381, i; for (i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return String(x >>> 0); }
  var isBooksCo = function (id) { return /^(ACC-\d+|company_[A-Za-z0-9_]+)$/i.test(String(id || '')); };
  function user() { try { return CURRENT_USER; } catch (e) { return null; } }
  function db() { try { return DB; } catch (e) { return null; } }
  function cname(ct) { return ct.companyName || [ct.salutation, ct.first, ct.last].filter(Boolean).join(' '); }

  var RAW = {}, KNOWN = {}, BK = null, busy = false, selfSave = false, timer = 0;
  var ST = { state: 'wait', msg: 'Waiting for login…', at: null };
  var L = { tab: 'invoices', q: '', branch: '', rep: '', status: '' };

  /* ---------- reading rows ---------- */
  function parseRow(k) { var r = RAW[k]; if (!r) return null; try { var v = JSON.parse(r.value); if (typeof v === 'string') v = JSON.parse(v); return v; } catch (e) { return null; } }
  function arr(k) { var v = parseRow(k); return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function cacheKey() { var u = user(); return 'acx_crm_books_' + (u ? u.companyId : ''); }
  function readCache() { try { var c = JSON.parse(localStorage.getItem(cacheKey()) || 'null'); if (c && c.rows) { RAW = c.rows; Object.keys(RAW).forEach(function (k) { KNOWN[k] = RAW[k].updated_at; }); return true; } } catch (e) {} return false; }
  function writeCache() { try { var s = JSON.stringify({ rows: RAW }); if (s.length < 1800000) localStorage.setItem(cacheKey(), s); else localStorage.removeItem(cacheKey()); } catch (e) {} }

  /* ---------- normalise Books data ---------- */
  function taxOf(v) { if (v == null || v === '') return null; var s = String(v); if (/exempt/i.test(s)) return { rate: 0, label: 'Exempt' }; if (/zero/i.test(s)) return { rate: 0, label: 'Zero rated' }; var m = s.match(/\d+(\.\d+)?/); return m ? { rate: Number(m[0]), label: 'VAT ' + Number(m[0]) + '%' } : null; }
  function itemsOf(list) { return (list || []).map(function (i) { return { d: i.desc || i.description || i.product || i.name || i.item || '', q: num(i.qty != null ? i.qty : i.quantity), p: num(i.price != null ? i.price : (i.rate != null ? i.rate : i.unitPrice)), t: num(i.totalWithVat != null ? i.totalWithVat : (i.total != null ? i.total : i.subtotal)), wh: i.warehouse || '' }; }); }

  /* Books documents keep their own currency and exchangeRate (KSh for 1 unit). CRM figures are all in KSh. */
  function curOf(o) { return String((o && (o.currency || o.transactionCurrency)) || 'KES').trim().toUpperCase() || 'KES'; }
  function rateOf(o) {
    var c = curOf(o); if (c === 'KES') return 1;
    var r = num(o.exchangeRate || o.currencyRate || o.fxRate || (o.fxSnapshot && o.fxSnapshot.rate));
    if (r > 0 && r !== 1) return r;
    var t = parseRow('exchangeRates') || {}, a = num(t[c]), k = num(t.KES) || 1;     /* no rate on the document: use Books' rate table */
    return a > 0 && a / k !== 1 ? a / k : (r > 0 ? r : 1);
  }

  function build() {
    var d = db(); if (!d) return null;
    var custs = arr('customers'), invsRaw = arr('invoices'), warehouses = arr('warehouses'), branchesRaw = parseRow('branches');
    var byBid = {}, byName = {}, bName = {}, phones = {};
    (d.contacts || []).forEach(function (ct) { if (ct._bk && ct._bk.id != null) byBid[String(ct._bk.id)] = ct; var n = low(cname(ct)); if (n && !byName[n]) byName[n] = ct; });
    custs.forEach(function (c) { if (c.id != null) bName[String(c.id)] = c.name; if (c.name) phones[low(c.name)] = { phone: c.phone || '', email: c.primaryEmail || '' }; });
    function find(id, name) { var ct = id != null && id !== '' ? byBid[String(id)] : null; if (ct) return ct; var n = low(name || (id != null ? bName[String(id)] : '')); return n ? (byName[n] || null) : null; }
    var whBranch = {}; warehouses.forEach(function (x) { if (x.name) whBranch[low(x.name)] = x.branch || x.branchName || ''; });
    var branches = []; (Array.isArray(branchesRaw) ? branchesRaw : []).forEach(function (b) { var n = typeof b === 'string' ? b : (b && (b.name || b.branchName)); if (n && branches.indexOf(String(n)) < 0) branches.push(String(n)); });
    warehouses.forEach(function (x) { var b = x.branch || x.branchName; if (b && branches.indexOf(String(b)) < 0) branches.push(String(b)); });

    var invById = {}, tdy = today();
    var invoices = invsRaw.map(function (b) {
      var st = low(b.status), totDoc = num(b.total), fx = rateOf(b), kes = num(b.totalKES);
      if (curOf(b) !== 'KES' && fx !== 1 && Math.abs(kes - totDoc) < 0.01) kes = 0;      /* totalKES still holds the foreign figure */
      var f = totDoc > 0 && kes > 0 ? kes / totDoc : fx;
      var tot = kes > 0 ? kes : totDoc * f;
      var notRec = /draft|pending|void|cancel|reject/.test(st);
      var paid = num(b.amountPaid); if (st === 'paid' && !paid) paid = totDoc;
      var bal = b.balance != null && b.balance !== '' ? num(b.balance) : Math.max(totDoc - paid, 0); if (st === 'paid') bal = 0;
      paid = r2(paid * f); bal = r2(bal * f);
      var date = iso(b.date), due = iso(b.dueDate) || addDays(date, num(b.netDays));
      var open = !notRec && bal > 0.005, od = open && due && due < tdy;
      var label = /void|cancel|reject/.test(st) ? 'Void' : /pending/.test(st) ? 'Pending approval' : /draft/.test(st) ? 'Draft' : (bal <= 0.005 ? 'Paid' : (paid > 0.005 ? 'Partially paid' : 'Unpaid'));
      var items = itemsOf(b.items), br = b.branch || ''; if (!br) items.some(function (i) { var x = whBranch[low(i.wh)]; if (x) { br = x; return true; } return false; });
      var ct = find(b.customerId, b.customer || b.customerName);
      var rec = { id: String(b.id), no: b.invoiceNumber || b.id, date: date, due: due, customer: b.customer || b.customerName || (ct ? cname(ct) : ''), ctId: ct ? ct.id : '', total: r2(tot), paid: paid, bal: notRec ? 0 : bal, status: label, open: open, overdue: !!od, days: od ? daysBetween(due, tdy) : 0, rep: b.salesPerson || '', branch: br, cur: curOf(b), fx: f, lpo: b.lpo || '', orderId: String(b.sourceOrderId || ''), items: items };
      invById[rec.id] = rec; return rec;
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

    var payments = [], seen = {};
    arr('customerPayments').forEach(function (p) { if (p.receiptId != null) seen[String(p.receiptId)] = 1; });
    function addPay(p, id) { var inv = p.invoiceId != null ? invById[String(p.invoiceId)] : null, ct = find(p.customerId, p.customer); if (!ct && inv && inv.ctId) ct = { id: inv.ctId }; payments.push({ id: String(id), date: iso(p.date), customer: p.customer || (inv && inv.customer) || '', ctId: ct ? ct.id : '', amount: r2(num(p.amount) * (p.currency || p.transactionCurrency ? rateOf(p) : (inv ? inv.fx : 1))), method: p.method || p.paymentMethod || '', ref: p.reference || p.ref || '', bank: p.bank || '', inv: inv ? inv.no : (p.openingBalance ? 'Opening balance' : (p.invoiceNumber || '')), rep: inv ? inv.rep : '', branch: inv ? inv.branch : '' }); }
    arr('customerPayments').forEach(function (p) { addPay(p, p.id); });
    arr('receipts').forEach(function (r) { if (!seen[String(r.id)]) addPay(r, r.receiptNumber || r.id); });
    payments.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

    var appBy = {}; arr('creditNoteApplications').forEach(function (a) { var k = low(a.creditNoteNumber || a.creditNumber || a.creditNoteId); appBy[k] = (appBy[k] || 0) + num(a.amount); });
    var credits = arr('creditNotes').map(function (c) {
      var no = c.creditNumber || c.number || c.creditNoteNumber || c.id, cfx = rateOf(c), cdoc = num(c.total), ckes = num(c.totalKES);
      if (cfx !== 1 && Math.abs(ckes - cdoc) < 0.01) ckes = 0;
      var tot = r2(ckes > 0 ? ckes : cdoc * cfx), applied = r2((appBy[low(no)] || 0) * cfx), ref = 0;
      if (c.refundAmount != null && c.refundAmount !== '') ref = num(c.refundAmount) * cfx; else if (typeof c.refunded === 'number') ref = c.refunded * cfx; else if (c.refunded === true || /refund/i.test(c.status || '')) ref = Math.max(tot - applied, 0);
      var un = Math.max(r2(tot - applied - ref), 0), ct = find(c.customerId, c.customer);
      return { id: String(c.id), no: no, date: iso(c.date), customer: c.customer || (ct ? cname(ct) : ''), ctId: ct ? ct.id : '', inv: c.invoiceNumber || '', total: tot, applied: applied, refunded: r2(ref), unapplied: un, status: un <= 0.005 ? (ref > 0 && applied <= 0 ? 'Refunded' : 'Applied') : (applied > 0 ? 'Partly applied' : 'Open'), reason: c.reason || c.notes || '' };
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

    var orders = arr('orders').map(function (o) {
      var ct = find(o.customerId, o.customerName || o.customer), st = o.status || '';
      return { id: String(o.id), no: o.number || o.orderNumber || o.id, date: iso(o.date), due: iso(o.dueDate), customer: o.customerName || o.customer || (ct ? cname(ct) : ''), ctId: ct ? ct.id : '', total: r2(num(o.total) * rateOf(o)), status: o.converted ? 'Invoiced' : (st || 'Open'), rawStatus: st, converted: !!o.converted, quoteNo: o.sourceQuoteNumber || '', items: itemsOf(o.items) };
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

    /* rep + branch per customer */
    var repOf = {}, branchOf = {}, bt = {};
    invoices.slice().reverse().forEach(function (i) { if (!i.ctId) return; if (i.rep) repOf[i.ctId] = i.rep; if (i.branch) { bt[i.ctId] = bt[i.ctId] || {}; bt[i.ctId][i.branch] = (bt[i.ctId][i.branch] || 0) + 1; } });
    Object.keys(bt).forEach(function (id) { var best = '', n = 0; Object.keys(bt[id]).forEach(function (b) { if (bt[id][b] > n) { n = bt[id][b]; best = b; } }); branchOf[id] = best; });
    var fill = function (list) { list.forEach(function (x) { if (!x.rep) x.rep = repOf[x.ctId] || ''; if (!x.branch) x.branch = branchOf[x.ctId] || ''; }); };
    fill(payments); fill(credits); fill(orders);
    var org = parseRow('orgInfo') || parseRow('acaciaOrgProfile') || {};
    var company = (org && (org.name || org.companyName || org.legalName)) || ((user() || {}).company) || '';
    return { invoices: invoices, payments: payments, credits: credits, orders: orders, repOf: repOf, branchOf: branchOf, branches: branches, phones: phones, company: company, count: { inv: invoices.length, pay: payments.length, cn: credits.length, ord: orders.length } };
  }

  /* ---------- write into CRM records ---------- */
  function ownerFor(rep) { if (!rep) return ''; try { var u = user(), list = (typeof getUsers === 'function' ? getUsers() : []).filter(function (x) { return x.companyId === u.companyId; }); var m = list.filter(function (x) { return low(x.name) === low(rep) || (x.email && low(x.email) === low(rep)); })[0]; return m ? m.name : ''; } catch (e) { return ''; } }
  function applyProducts() {
    var d = db(), ch = false, items = {}, order = [];
    d.products = d.products || [];
    function put(key, o) { if (!items[key]) { items[key] = o; order.push(key); } else if (o.type === 'Product') { items[key].qty += o.qty; if (!items[key].price && o.price) items[key].price = o.price; } }
    function tx(x) { return taxOf(x.sellVAT != null ? x.sellVAT : (x.vat != null ? x.vat : (x.vatRate != null ? x.vatRate : (x.taxRate != null ? x.taxRate : x.tax)))); }
    var haveInv = !!RAW.inventory, haveSvc = !!RAW.services || !!RAW.products;
    arr('inventory').forEach(function (x) { if (!x.name) return; var sku = String(x.sku || x.code || x.itemCode || ''), t = tx(x); put('p:' + low(sku) + '|' + low(x.name), { name: String(x.name), sku: sku, category: x.category || x.itemCategory || x.group || '', unit: x.unit || x.uom || 'unit', description: x.description || x.desc || x.notes || '', price: num(x.sellingPrice || x.sellPrice || x.price), tax: t, qty: num(x.qty), type: 'Product' }); });
    arr('services').concat(arr('products')).forEach(function (x) { var n = x.name || x.title || x.service; if (!n) return; var t = tx(x); put('s:' + low(x.sku || n), { name: String(n), sku: String(x.sku || x.code || ''), category: x.category || 'Service', unit: x.unit || 'service', description: x.description || x.desc || '', price: num(x.rate || x.price || x.sellingPrice || x.amount), tax: t, qty: 0, type: 'Service' }); });
    order.forEach(function (key) {
      var a = items[key], rec = { name: a.name, sku: a.sku, category: a.category, unit: a.unit, description: a.description, price: a.price, taxRate: a.tax ? a.tax.rate : null, taxLabel: a.tax ? a.tax.label : '', stock: a.qty, type: a.type }, hh = h(rec);
      var p = d.products.filter(function (x) { return x.bk === key; })[0];
      if (!p && /^p:/.test(key)) { var lg = 'p:' + low(a.sku || a.name); p = d.products.filter(function (x) { return x.bk === lg; })[0]; if (p) p.bk = key; }
      if (!p) {
        if (d.products.some(function (x) { return !x.bk && ((a.sku && x.sku && low(x.sku) === low(a.sku)) || low(x.name) === low(a.name)); })) return;   /* a CRM product with the same SKU/name already exists: leave it alone */
        d.products.push(Object.assign({ id: 'pr_bk' + hx(key).slice(0, 8), active: true, bk: key, _bkh: hh, source: 'Acacia Books' }, rec)); ch = true;
      } else if (p._bkh !== hh) { Object.assign(p, rec); p._bkh = hh; p.source = 'Acacia Books'; ch = true; }
    });
    var before = d.products.length;
    d.products = d.products.filter(function (p) { if (!p.bk) return true; if (items[p.bk]) return true; if (/^p:/.test(p.bk)) return !haveInv; return !haveSvc; });
    if (d.products.length !== before) ch = true;
    return ch;
  }
  function applyQuotes() {
    var d = db(), ch = false, list = arr('quotes'), have = !!RAW.quotes, keep = {};
    d.quotes = d.quotes || [];
    var byBid = {}, byName = {}; (d.contacts || []).forEach(function (ct) { if (ct._bk && ct._bk.id != null) byBid[String(ct._bk.id)] = ct; var n = low(cname(ct)); if (n && !byName[n]) byName[n] = ct; });
    var rep = BK && BK.repOf || {};
    var seenNo = {};
    list.forEach(function (b) {
      var no = b.quoteNumber || b.number || b.id; if (!no) return; seenNo[no] = (seenNo[no] || 0) + 1; var key = 'bkq:' + no + (seenNo[no] > 1 ? '#' + seenNo[no] : ''); keep[key] = 1;
      var ct = (b.customerId != null && byBid[String(b.customerId)]) || byName[low(b.customer || b.customerName)] || null;
      var fx = rateOf(b), cur = curOf(b);
      var its = (b.items || []).map(function (i) {
        var qty = num(i.qty != null ? i.qty : (i.quantity != null ? i.quantity : 1)) || 1, price = num(i.price != null ? i.price : (i.rate != null ? i.rate : i.unitPrice));
        if (!price && (i.amount != null || i.total != null)) price = num(i.amount != null ? i.amount : i.total) / qty;
        var o = { desc: i.desc || i.description || i.product || i.name || i.item || 'Item', qty: qty, price: r2(price * fx), discount: num(i.discount) };
        if (low(i.category) === 'exempt') o.taxRate = 0; else if (i.vatRate != null && i.vatRate !== '') o.taxRate = num(i.vatRate);
        return o;
      });
      var sub = its.reduce(function (s, i) { return s + i.qty * i.price * (1 - i.discount / 100); }, 0), vat = num(b.vat) * fx, taxRate;
      if (vat > 0 && sub > 0) taxRate = r2(vat / sub * 100); else { var f = its.filter(function (i) { return i.taxRate != null; })[0]; taxRate = f ? f.taxRate : num((d.settings || {}).taxRate); }
      var vu = String(b.validity || b.validUntil || b.expiry || ''), valid = /^\d{4}-\d{2}-\d{2}/.test(vu) ? vu.slice(0, 10) : (num(vu) > 0 ? addDays(iso(b.date), num(vu)) : '');
      var s = low(b.status), status = /convert|accept|won|approved/.test(s) ? 'Accepted' : /declin|reject|lost|cancel|void/.test(s) ? 'Declined' : /expire/.test(s) ? 'Expired' : /draft/.test(s) ? 'Draft' : 'Sent';
      var rec = { number: String(no), account: ct ? (ct.account || '') : '', contact: ct ? ct.id : '', customerName: ct ? cname(ct) : (b.customer || b.customerName || ''), date: iso(b.date) || today(), validUntil: valid, taxRate: taxRate, status: status, items: its, notes: [b.notes || '', cur !== 'KES' ? 'Quoted in Books as ' + cur + ' ' + num(b.total).toLocaleString('en-KE') + ' at KSh ' + fx + ' per ' + cur + '.' : ''].filter(Boolean).join(' '), currency: cur, booksTotal: r2(num(b.total) * fx) }, hh = h(rec);
      var q = d.quotes.filter(function (x) { return x.bk === key; })[0];
      if (!q) { d.quotes.push(Object.assign({ id: 'qt_bk' + hx(key).slice(0, 8), deal: '', owner: ownerFor(ct ? rep[ct.id] : '') || (ct && ct.owner) || (user() || {}).name || '', terms: 'Payment due within 30 days of acceptance.', bk: key, _bkh: hh, source: 'Acacia Books' }, rec)); ch = true; }
      else if (q._bkh !== hh) {
        var was = q.booksTotal;
        Object.assign(q, rec); q._bkh = hh; ch = true;
        /* leads made from this quotation follow the new figure, unless someone changed it by hand */
        (d.leads || []).forEach(function (l) { if (l.bkQuote === rec.number && num(l.revenue) === num(was)) l.revenue = rec.booksTotal; });
      }
    });
    if (have) { var n0 = d.quotes.length; d.quotes = d.quotes.filter(function (q) { return !q.bk || keep[q.bk] || q.deal; }); if (d.quotes.length !== n0) ch = true; }
    return ch;
  }
  function applyContacts() {
    var d = db(), ch = false; if (!BK) return false;
    (d.contacts || []).forEach(function (ct) {
      var bid = ct._bk && ct._bk.id != null ? String(ct._bk.id) : '', rep = BK.repOf[ct.id] || '', br = BK.branchOf[ct.id] || '';
      if (bid && ct.booksId !== bid) { ct.booksId = bid; ch = true; }
      if (rep && (ct.salesRep || '') !== rep) { ct.salesRep = rep; ch = true; }
      if (br && (ct.branch || '') !== br) { ct.branch = br; ch = true; }
      if (rep) { var u = ownerFor(rep); if (u && ct.owner !== u && (ct._bkOwner === undefined ? ct.source === 'Acacia Books' : ct.owner === ct._bkOwner)) { ct.owner = u; ct._bkOwner = u; ch = true; } }
    });
    d.settings = d.settings || {};
    if (h(BK.branches) !== d.settings._bkBr) { d.settings.booksBranches = BK.branches; d.settings._bkBr = h(BK.branches); ch = true; }
    return ch;
  }
  function persist(ch) { if (!ch) return; selfSave = true; try { save(); } catch (e) {} selfSave = false; }

  /* ---------- sync ---------- */
  function explain(e) { var m = String((e && e.message) || e || ''), st = e && e.status; if (st === 404 || (e && e.code === 'missing') || /could not find the function|schema cache/i.test(m)) return 'Supabase does not have acx_crm_books_read yet. Run acacia_crm_books_sync.sql in Supabase > SQL Editor, then press Refresh.'; if (st === 401 || st === 403 || /permission denied/i.test(m)) return 'Supabase refused the call. Re-run acacia_crm_books_sync.sql (it re-grants access). ' + m; if (e && e.code === 'offline') return 'Cannot reach Supabase. Check the internet connection.'; return m || 'Unknown error'; }
  async function sync(force) {
    if (busy) return; var u = user(), d = db(); if (!u || !d) return;
    if (!w.AcaciaCloud || !isBooksCo(u.companyId)) { ST = { state: 'warn', msg: 'This login has no company ID that Books can match.', at: new Date() }; return; }
    busy = true;
    try {
      var res;
      try { res = await w.AcaciaCloud.rpc('acx_crm_books_read', { p_company: u.companyId, p_keys: KEYS.concat(['orgInfo_' + u.companyId]), p_known: force === true ? {} : KNOWN }); }
      catch (e) { if (e && (e.status === 404 || e.code === 'missing')) { res = await w.AcaciaCloud.rpc('acx_books_read', { p_company: u.companyId, p_keys: KEYS }); } else throw e; }
      var got = 0; (res || []).forEach(function (r) { RAW[r.key] = r; KNOWN[r.key] = r.updated_at; got++; });
      /* The read function may only return some keys: ask the plain reader for any of quotes / orders it left out */
      var miss = ['quotes', 'orders'].filter(function (k) { return !RAW[k]; });
      if (miss.length) { try { var r2 = await w.AcaciaCloud.rpc('acx_books_read', { p_company: u.companyId, p_keys: miss }); (r2 || []).forEach(function (r) { if (r && r.key) { RAW[r.key] = r; KNOWN[r.key] = r.updated_at; got++; } }); } catch (e2) { console.warn('[acacia-books-crm] quotes/orders fallback', e2); } }
      /* last resort: read Books' company rows directly when the read functions leave quotes / orders out */
      var gone = ['quotes', 'orders', 'exchangeRates'].filter(function (k) { return !RAW[k]; });
      if (gone.length && w.AcaciaCloud.req) { try {
        var rs = await w.AcaciaCloud.req('company_state?select=key,value,updated_at&company_id=eq.' + encodeURIComponent(u.companyId) + '&key=in.(' + gone.join(',') + ')');
        if (rs.ok) (await rs.json()).forEach(function (r) { if (typeof r.value !== 'string') r.value = JSON.stringify(r.value); RAW[r.key] = r; got++; });
      } catch (e3) { console.warn('[acacia-books-crm] direct read', e3); } }
      /* Books keeps stock per warehouse (inventory_<warehouse>): join them into the one list this module reads */
      (function () { var all = [], any = false, last = null; Object.keys(RAW).forEach(function (k) { if (k.indexOf('inventory_') !== 0) return; var v = parseRow(k); if (Array.isArray(v)) { any = true; v.forEach(function (x) { if (x && typeof x === 'object') { if (!x.warehouse) x.warehouse = k.slice(10); all.push(x); } }); if (!last || String(RAW[k].updated_at) > String(last)) last = RAW[k].updated_at; } }); if (any) RAW.inventory = { key: 'inventory', value: JSON.stringify(all), updated_at: last }; })();
      if (got || !BK || force === true) {
        if (got) writeCache();
        BK = build();
        var ch = false; ch = applyProducts() || ch; ch = applyQuotes() || ch; ch = applyContacts() || ch; persist(ch);
        ST = { state: 'ok', msg: BK.count.inv + ' invoices, ' + BK.count.pay + ' payments, ' + BK.count.cn + ' credit notes, ' + BK.count.ord + ' sales orders read from Books.', at: new Date() };
        if (got || ch) { try { var a = document.activeElement; if (!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) renderView(); } catch (e) {} }
      } else ST.at = new Date();
    } catch (e) { console.error('[acacia-books-crm]', e); ST = { state: 'error', msg: explain(e), at: new Date() }; try { if (/^bk/.test(currentView)) renderView(); } catch (e2) {} }
    busy = false;
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(sync, ms || 3000); }

  /* ---------- scoping ---------- */
  function mine(rec) { var u = user(), role = ''; try { role = currentRole(); } catch (e) {} if (!u || !/^Salesperson$/i.test(String(role))) return true; var d = db(); return !!(rec.ctId && (d.contacts || []).some(function (c) { return c.id === rec.ctId && c.owner === u.name; })); }
  function totals(inv) { var t = { inv: 0, paid: 0, out: 0, od: 0, nOd: 0 }; inv.forEach(function (i) { if (/^(Draft|Void|Pending approval)$/.test(i.status)) return; t.inv += i.total; t.paid += i.paid; t.out += i.bal; if (i.overdue) { t.od += i.bal; t.nOd++; } }); return t; }
  function unapplied(cr) { return cr.reduce(function (s, c) { return s + c.unapplied; }, 0); }

  /* ---------- rendering helpers ---------- */
  var PILL = { Paid: '#dcfce7;color:#166534', 'Partially paid': '#fef3c7;color:#92400e', Unpaid: '#fee2e2;color:#991b1b', Overdue: '#fecaca;color:#7f1d1d', Draft: '#e5e7eb;color:#374151', Void: '#e5e7eb;color:#374151', 'Pending approval': '#e0e7ff;color:#3730a3', Applied: '#dcfce7;color:#166534', 'Partly applied': '#fef3c7;color:#92400e', Open: '#e0e7ff;color:#3730a3', Refunded: '#e5e7eb;color:#374151', Invoiced: '#dcfce7;color:#166534' };
  var pill = function (t) { return '<span class="pill" style="background:' + (PILL[t] || '#e5e7eb;color:#374151') + '">' + E(t) + '</span>'; };
  function tbl(head, rows, empty) { return rows.length ? '<div class="tablewrap"><table><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : '<div class="empty" style="padding:14px 4px;">' + empty + '</div>'; }
  function kpis(list) { return '<div style="display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 12px;">' + list.map(function (k) { return '<div style="flex:1;min-width:120px;border:1px solid var(--line,#e5e7eb);border-radius:10px;padding:8px 12px;background:var(--paper,#fff);"><div style="font-size:11px;color:var(--ink-soft,#6b7280);">' + k[0] + '</div><div style="font-size:16px;font-weight:700;' + (k[2] ? 'color:' + k[2] : '') + '">' + k[1] + '</div></div>'; }).join('') + '</div>'; }
  var invRow = function (i, withCust) { return '<tr>' + (withCust ? '<td>' + custLink(i) + '</td>' : '') + '<td>' + E(i.no) + (i.lpo ? '<div style="font-size:11px;color:var(--ink-soft)">LPO ' + E(i.lpo) + '</div>' : '') + '</td><td>' + E(i.date) + '</td><td>' + E(i.due || '—') + '</td><td>' + M(i.total) + '</td><td>' + M(i.paid) + '</td><td><b>' + M(i.bal) + '</b></td><td>' + pill(i.status) + (i.overdue ? ' ' + pill('Overdue') + ' <span style="font-size:11px;color:#991b1b">' + i.days + 'd</span>' : '') + '</td></tr>'; };
  var invHead = function (withCust) { return (withCust ? ['Customer'] : []).concat(['Invoice', 'Date', 'Due', 'Total', 'Paid', 'Balance', 'Status']); };
  var payRow = function (p, withCust) { return '<tr>' + (withCust ? '<td>' + custLink(p) + '</td>' : '') + '<td>' + E(p.date) + '</td><td>' + M(p.amount) + '</td><td>' + E(p.method || '—') + '</td><td>' + E(p.ref || '—') + '</td><td>' + E(p.inv || '—') + '</td></tr>'; };
  var payHead = function (withCust) { return (withCust ? ['Customer'] : []).concat(['Date', 'Amount', 'Method', 'Reference', 'Invoice']); };
  var crRow = function (c, withCust) { return '<tr>' + (withCust ? '<td>' + custLink(c) + '</td>' : '') + '<td>' + E(c.no) + '</td><td>' + E(c.date) + '</td><td>' + E(c.inv || '—') + '</td><td>' + M(c.total) + '</td><td>' + M(c.applied) + '</td><td>' + (c.refunded ? M(c.refunded) : '—') + '</td><td><b>' + M(c.unapplied) + '</b></td><td>' + pill(c.status) + '</td></tr>'; };
  var crHead = function (withCust) { return (withCust ? ['Customer'] : []).concat(['Credit note', 'Date', 'Invoice', 'Amount', 'Applied', 'Refunded', 'Unapplied', 'Status']); };
  var ordRow = function (o, withCust) { return '<tr>' + (withCust ? '<td>' + custLink(o) + '</td>' : '') + '<td>' + E(o.no) + '</td><td>' + E(o.date) + '</td><td>' + E(o.due || '—') + '</td><td>' + (o.items.length) + '</td><td>' + M(o.total) + '</td><td>' + pill(o.status) + (o.quoteNo ? ' <span style="font-size:11px;color:var(--ink-soft)">from ' + E(o.quoteNo) + '</span>' : '') + '</td></tr>'; };
  var ordHead = function (withCust) { return (withCust ? ['Customer'] : []).concat(['Order', 'Date', 'Due', 'Lines', 'Total', 'Status']); };
  function custLink(r) { return r.ctId ? '<span class="rowlink" onclick="previewContact(\'' + E(r.ctId) + '\')">' + E(r.customer || '—') + '</span>' : E(r.customer || '—'); }

  function section(title, count, body, open) { return '<details ' + (open ? 'open' : '') + ' style="margin-top:8px;border-top:1px solid var(--line,#e5e7eb);padding-top:6px;"><summary style="cursor:pointer;font-weight:600;padding:4px 0;">' + title + ' <span style="font-weight:400;color:var(--ink-soft,#6b7280)">(' + count + ')</span></summary>' + body + '</details>'; }
  function panelFor(ids) {
    if (!BK) return '';
    var set = {}; ids.forEach(function (i) { set[i] = 1; });
    var inv = BK.invoices.filter(function (x) { return set[x.ctId]; }), pay = BK.payments.filter(function (x) { return set[x.ctId]; }), cr = BK.credits.filter(function (x) { return set[x.ctId]; }), ord = BK.orders.filter(function (x) { return set[x.ctId]; });
    var d = db(), qts = (d.quotes || []).filter(function (q) { return q.bk && set[q.contact]; });
    if (!inv.length && !pay.length && !cr.length && !ord.length && !qts.length) return '<div style="margin-top:14px;border-top:2px solid var(--gold,#c9a227);padding-top:8px;"><b>From Acacia Books</b><div class="empty" style="padding:8px 0;">No invoices, payments or orders in Books for this customer yet.</div></div>';
    var t = totals(inv), un = unapplied(cr), cts = (d.contacts || []).filter(function (c) { return set[c.id]; }), meta = [];
    var reps = {}, brs = {}; cts.forEach(function (c) { if (c.salesRep) reps[c.salesRep] = 1; if (c.branch) brs[c.branch] = 1; });
    if (Object.keys(reps).length) meta.push('Sales rep: <b>' + E(Object.keys(reps).join(', ')) + '</b>'); if (Object.keys(brs).length) meta.push('Branch: <b>' + E(Object.keys(brs).join(', ')) + '</b>'); if (BK.company) meta.push('Company: <b>' + E(BK.company) + '</b>');
    var qrows = qts.map(function (q) { var tt = typeof quoteTotals === 'function' ? quoteTotals(q).total : 0; return '<tr><td><span class="rowlink" onclick="closeModal();goTo(\'quote-detail\',{type:\'quote\',id:\'' + q.id + '\'})">' + E(q.number) + '</span></td><td>' + E(q.date) + '</td><td>' + E(q.validUntil || '—') + '</td><td>' + M(tt) + '</td><td>' + E(q.status) + '</td></tr>'; });
    return '<div style="margin-top:14px;border-top:2px solid var(--gold,#c9a227);padding-top:8px;"><b>From Acacia Books</b>' + (meta.length ? '<div style="font-size:12px;color:var(--ink-soft,#6b7280);margin-top:2px;">' + meta.join(' · ') + '</div>' : '') +
      kpis([['Invoiced', M(t.inv)], ['Paid', M(t.paid)], ['Outstanding', M(t.out), t.out > 0.005 ? '#b45309' : ''], ['Overdue', M(t.od), t.od > 0.005 ? '#991b1b' : ''], ['Credit available', M(un)], ['Net balance', M(Math.max(t.out - un, 0))]]) +
      section('Invoices', inv.length, tbl(invHead(), inv.slice(0, 100).map(function (i) { return invRow(i); }), 'No invoices.'), true) +
      section('Payments received', pay.length, tbl(payHead(), pay.slice(0, 100).map(function (p) { return payRow(p); }), 'No payments.'), false) +
      section('Credit notes &amp; refunds', cr.length, tbl(crHead(), cr.map(function (c) { return crRow(c); }), 'No credit notes.'), false) +
      section('Sales orders', ord.length, tbl(ordHead(), ord.map(function (o) { return ordRow(o); }), 'No sales orders.'), false) +
      section('Quotations from Books', qts.length, tbl(['Quote', 'Date', 'Valid until', 'Total', 'Status'], qrows, 'No quotations.'), false) + '</div>';
  }

  /* ---------- pages ---------- */
  function head(title, sub) { var s = ST.state === 'ok' ? '' : '<div style="margin:8px 0;padding:8px 12px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:13px;">' + E(ST.msg) + '</div>'; return '<div class="pageheader"><div><h1>' + title + '</h1><div class="sub">' + sub + (ST.at ? ' · checked ' + ST.at.toLocaleTimeString() : '') + '</div></div><div class="actions"><button class="btn" onclick="AcaciaBooksCRM.refresh()">Refresh from Books</button></div></div>' + s; }
  function pageLedger(c) {
    if (!BK) { c.innerHTML = head('Invoices &amp; Payments', 'Waiting for Books data…') + '<div class="panel"><div class="empty">' + E(ST.msg) + '</div></div>'; return; }
    var q = low(L.q), flt = function (r) { return mine(r) && (!L.branch || r.branch === L.branch) && (!L.rep || r.rep === L.rep) && (!q || low([r.customer, r.no, r.inv, r.ref].join(' ')).indexOf(q) > -1); };
    var inv = BK.invoices.filter(flt).filter(function (i) { return !L.status || (L.status === 'Overdue' ? i.overdue : (L.status === 'Open' ? i.open : i.status === L.status)); }), pay = BK.payments.filter(flt), cr = BK.credits.filter(flt), ord = BK.orders.filter(flt), t = totals(inv.filter(function (i) { return true; }));
    var reps = {}; BK.invoices.forEach(function (i) { if (i.rep) reps[i.rep] = 1; });
    var sel = function (id, cur, opts, all) { return '<select onchange="AcaciaBooksCRM.set(\'' + id + '\',this.value)" style="padding:6px 8px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);"><option value="">' + all + '</option>' + opts.map(function (o) { return '<option ' + (cur === o ? 'selected' : '') + ' value="' + E(o) + '">' + E(o) + '</option>'; }).join('') + '</select>'; };
    var tabs = [['invoices', 'Invoices', inv.length], ['payments', 'Payments', pay.length], ['credits', 'Credit notes', cr.length], ['orders', 'Sales orders', ord.length]];
    var body = L.tab === 'payments' ? tbl(payHead(1), pay.slice(0, 500).map(function (p) { return payRow(p, 1); }), 'No payments.') : L.tab === 'credits' ? tbl(crHead(1), cr.slice(0, 500).map(function (x) { return crRow(x, 1); }), 'No credit notes.') : L.tab === 'orders' ? tbl(ordHead(1), ord.slice(0, 500).map(function (o) { return ordRow(o, 1); }), 'No sales orders.') : tbl(invHead(1), inv.slice(0, 500).map(function (i) { return invRow(i, 1); }), 'No invoices match.');
    c.innerHTML = head('Invoices &amp; Payments', E(BK.company || 'Books') + ' · live from Acacia Books') +
      kpis([['Invoiced', M(t.inv)], ['Collected', M(t.paid)], ['Outstanding', M(t.out), '#b45309'], ['Overdue (' + t.nOd + ')', M(t.od), t.od > 0 ? '#991b1b' : ''], ['Unapplied credit', M(unapplied(cr))]]) +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px;align-items:center;"><input placeholder="Search customer / number" value="' + E(L.q) + '" onchange="AcaciaBooksCRM.set(\'q\',this.value)" style="padding:6px 10px;border:1px solid var(--line);border-radius:var(--radius);background:var(--paper);min-width:200px;">' +
      sel('branch', L.branch, BK.branches, 'All branches') + sel('rep', L.rep, Object.keys(reps).sort(), 'All sales reps') + (L.tab === 'invoices' ? sel('status', L.status, ['Open', 'Overdue', 'Unpaid', 'Partially paid', 'Paid', 'Draft'], 'All statuses') : '') + '</div>' +
      '<div class="tabs">' + tabs.map(function (x) { return '<div class="tab ' + (L.tab === x[0] ? 'active' : '') + '" onclick="AcaciaBooksCRM.set(\'tab\',\'' + x[0] + '\')">' + x[1] + ' (' + x[2] + ')</div>'; }).join('') + '</div>' + body;
  }
  function overdueGroups() {
    var g = {}; BK.invoices.forEach(function (i) { if (!i.overdue || !mine(i)) return; var k = i.ctId || ('n:' + low(i.customer)); var x = g[k] = g[k] || { ctId: i.ctId, name: i.customer, rep: i.rep, branch: i.branch, n: 0, amt: 0, oldest: 0, nos: [] }; x.n++; x.amt += i.bal; x.oldest = Math.max(x.oldest, i.days); x.nos.push(i.no); });
    return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.amt - a.amt; });
  }
  function contactInfo(g) { var d = db(), ct = g.ctId && (d.contacts || []).filter(function (c) { return c.id === g.ctId; })[0], p = BK.phones[low(g.name)] || {}; return { phone: (ct && ct.phone) || p.phone || '', email: (ct && ct.email) || p.email || '' }; }
  function waNum(p) { var raw = String(p || '').trim(), d = raw.replace(/\D/g, ''); if (!d) return ''; if (raw.indexOf('+') === 0) return d; if (d.indexOf('00') === 0) return d.slice(2); if (d.charAt(0) === '0') return '254' + d.slice(1); if (d.length === 9) return '254' + d; return d; }
  function pageOverdue(c) {
    if (!BK) { c.innerHTML = head('Overdue follow-up', 'Waiting for Books data…') + '<div class="panel"><div class="empty">' + E(ST.msg) + '</div></div>'; return; }
    var gs = overdueGroups(), tot = gs.reduce(function (s, g) { return s + g.amt; }, 0);
    var rows = gs.map(function (g, ix) { var ci = contactInfo(g), msg = encodeURIComponent('Hello ' + g.name + ', a friendly reminder that ' + g.n + ' invoice(s) (' + g.nos.slice(0, 5).join(', ') + ') totalling ' + M(g.amt) + ' are overdue. Kindly let us know when payment will be made. Thank you.');
      return '<tr><td>' + (g.ctId ? '<span class="rowlink" onclick="previewContact(\'' + E(g.ctId) + '\')">' + E(g.name) + '</span>' : E(g.name)) + '</td><td>' + E(g.rep || '—') + '</td><td>' + E(g.branch || '—') + '</td><td>' + g.n + '</td><td><b style="color:#991b1b">' + M(g.amt) + '</b></td><td>' + g.oldest + ' days</td><td style="white-space:nowrap">' +
        (ci.phone ? '<a class="btn btn-sm" href="tel:' + E(ci.phone) + '">Call</a> <a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/' + waNum(ci.phone) + '?text=' + msg + '">WhatsApp</a> ' : '') + (ci.email ? '<a class="btn btn-sm" href="mailto:' + E(ci.email) + '?subject=' + encodeURIComponent('Overdue invoices') + '&body=' + msg + '">Email</a> ' : '') + '<button class="btn btn-sm btn-primary" onclick="AcaciaBooksCRM.task(' + ix + ')">+ Follow-up task</button></td></tr>'; });
    c.innerHTML = head('Overdue follow-up', gs.length + ' customers · ' + M(tot) + ' overdue') + tbl(['Customer', 'Sales rep', 'Branch', 'Overdue invoices', 'Overdue amount', 'Oldest', 'Follow up'], rows, 'Nothing is overdue. 🎉');
    c._g = gs; w.AcaciaBooksCRM._groups = gs;
  }
  /* ---------- hooks into the CRM ---------- */
  try {
    var sales = NAV.filter(function (s) { return s.group === 'Sales'; })[0];
    if (sales) { if (!sales.items.some(function (i) { return i.id === 'bkledger'; })) sales.items.push({ id: 'bkledger', label: 'Invoices & Payments' }); if (!sales.items.some(function (i) { return i.id === 'bkoverdue'; })) sales.items.push({ id: 'bkoverdue', label: 'Overdue follow-up' }); }
    Object.keys(ROLE_NAV).forEach(function (r) { if (r === 'Marketing') return; ['bkledger', 'bkoverdue'].forEach(function (p) { if (ROLE_NAV[r].indexOf(p) < 0) ROLE_NAV[r].push(p); }); });
    if (typeof PALETTE_PAGES !== 'undefined') [['bkledger', 'Invoices & Payments'], ['bkoverdue', 'Overdue follow-up']].forEach(function (p) { if (!PALETTE_PAGES.some(function (x) { return x[0] === p[0]; })) PALETTE_PAGES.push(p); });
  } catch (e) { console.warn('[acacia-books-crm] nav', e); }

  var _rv = renderView;
  renderView = function () {
    var c = document.getElementById('content');
    if (currentView === 'bkledger') { c.innerHTML = ''; return pageLedger(c); }
    if (currentView === 'bkoverdue') { c.innerHTML = ''; return pageOverdue(c); }
    _rv();
    try {
      if (currentView === 'account-detail' && (typeof accountDetailTab === 'undefined' || accountDetailTab === 'overview') && currentDetail && currentDetail.id) {
        var ids = (db().contacts || []).filter(function (x) { return x.account === currentDetail.id; }).map(function (x) { return x.id; });
        if (ids.length) c.insertAdjacentHTML('beforeend', '<div class="panel" style="margin-top:16px;">' + panelFor(ids) + '</div>');
      }
    } catch (e) { console.warn('[acacia-books-crm] render', e); }
  };

  var _pc = previewContact;
  previewContact = function (id) {
    _pc(id);
    try { var body = document.querySelector('#modalBox .modal-body'); if (body) body.insertAdjacentHTML('beforeend', panelFor([id])); var box = document.getElementById('modalBox'); if (box) box.style.maxWidth = box.style.maxWidth || '980px'; } catch (e) { console.warn('[acacia-books-crm] preview', e); }
  };

  /* quotations: per-line VAT (from Books products) */
  var _qt = quoteTotals;
  quoteTotals = function (q) {
    var sub = 0, tax = 0; (q.items || []).forEach(function (i) { var l = Number(i.qty || 0) * Number(i.price || 0) * (1 - Number(i.discount || 0) / 100); sub += l; var r = i.taxRate != null && i.taxRate !== '' ? Number(i.taxRate) : Number(q.taxRate || 0); tax += l * r / 100; });
    return { sub: sub, tax: tax, total: sub + tax };
  };
  addQuoteProduct = function (id) {
    var q = findQuote(id); if (!q) return; var sel = document.getElementById('qAddProduct'), p = DB.products.find(function (x) { return x.id === (sel && sel.value); });
    if (!p) { toast('Pick a product first.'); return; }
    q.items = q.items || []; var it = { desc: p.name + (p.sku ? ' (' + p.sku + ')' : ''), qty: 1, price: Number(p.price || 0), discount: 0, productId: p.id }; if (p.taxRate != null && p.taxRate !== '') it.taxRate = Number(p.taxRate);
    q.items.push(it); save(); renderView();
  };

  /* products page: show type, VAT rate, stock and source */
  renderProducts = function (c) {
    var canEdit = canManage('products'), list = DB.products;
    var rows = list.map(function (p) { return '<tr><td><span class="rowlink" onclick="openProductForm(\'' + p.id + '\')">' + E(p.name) + '</span>' + (p.description ? '<div style="font-size:11px;color:var(--ink-soft)">' + E(String(p.description).slice(0, 90)) + '</div>' : '') + '</td><td>' + E(p.sku || '—') + '</td><td>' + E(p.type || '—') + '</td><td>' + E(p.category || '—') + '</td><td>' + fmtMoney(p.price) + '</td><td>' + (p.taxRate != null ? E(p.taxLabel || (p.taxRate + '%')) : '—') + '</td><td>' + E(p.unit || 'unit') + '</td><td>' + (p.type === 'Product' && p.bk ? Number(p.stock || 0) : '—') + '</td><td>' + (p.bk ? '<span class="pill" style="background:#e0f2f1;color:#0f766e">Books</span>' : '<span class="pill" style="background:#e5e7eb;color:#374151">CRM</span>') + '</td><td><span class="pill ' + (p.active === false ? 'status-Unqualified' : 'status-Qualified') + '">' + (p.active === false ? 'Inactive' : 'Active') + '</span></td><td style="text-align:right;">' + (canEdit ? '<button class="btn btn-sm" onclick="openProductForm(\'' + p.id + '\')">Edit</button> <button class="btn btn-sm btn-danger" onclick="deleteProduct(\'' + p.id + '\')">Delete</button>' : '') + '</td></tr>'; }).join('');
    c.innerHTML = '<div class="pageheader"><div><h1>Products &amp; Services</h1><div class="sub">' + list.length + ' items — ' + list.filter(function (p) { return p.bk; }).length + ' synced from Books (prices, VAT and stock follow Books) · used to build quotations.</div></div><div class="actions"><button class="btn" onclick="exportCSV(\'products\')">Export CSV</button>' + (canEdit ? '<button class="btn btn-primary" onclick="openProductForm()">+ New Product</button>' : '') + '</div></div>' +
      (list.length ? '<div class="tablewrap"><table><thead><tr><th>Name</th><th>SKU</th><th>Type</th><th>Category</th><th>Unit price</th><th>VAT</th><th>Unit</th><th>Stock</th><th>Source</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="panel"><div class="empty">No products yet. Add a product, or add items in Acacia Books and they will appear here.</div></div>');
  };

  /* ---------- public api ---------- */
  w.AcaciaBooksCRM = {
    refresh: function () { ST.msg = 'Refreshing…'; return sync(true); },
    /* Revenue read from Books for the dashboard / targets: invoices issued (not draft/void/pending) less credit notes, plus payments collected. null until Books has been read. */
    /* Books documents (invoices, orders, payments, credit notes) for the flow panels, limited to what this user may see. */
    docs: function () { if (!BK) return null; return { invoices: BK.invoices.filter(mine), orders: BK.orders.filter(mine), payments: BK.payments.filter(mine), credits: BK.credits.filter(mine) }; },
    revenue: function () {
      if (!BK) return null;
      var skip = /^(Draft|Void|Pending approval)$/, rec = [], col = [];
      BK.invoices.filter(mine).forEach(function (i) { if (skip.test(i.status)) return; rec.push({ id: 'bk-inv-' + i.id, no: i.no, date: i.date, closing: i.date, amount: i.total, owner: i.rep || '', customer: i.customer, kind: 'invoice' }); });
      BK.credits.filter(mine).forEach(function (c) { if (!c.total) return; rec.push({ id: 'bk-cn-' + c.id, no: c.no, date: c.date, closing: c.date, amount: -c.total, owner: c.rep || '', customer: c.customer, kind: 'credit' }); });
      BK.payments.filter(mine).forEach(function (p) { col.push({ date: p.date, amount: p.amount, owner: p.rep || '' }); });
      return { records: rec, collected: col, at: ST.at };
    },
    sync: sync, status: function () { return ST; },
    info: function () { return { company: (user() || {}).companyId || '', quotes: RAW.quotes ? arr('quotes').length : -1, orders: RAW.orders ? arr('orders').length : -1, invoices: RAW.invoices ? arr('invoices').length : -1, read: !!BK }; },
    set: function (k, v) { L[k] = v; if (k === 'tab') { L.status = ''; } renderView(); },
    task: function (ix) {
      var g = (w.AcaciaBooksCRM._groups || [])[ix]; if (!g) return; var title = 'Follow up overdue invoices — ' + g.name + ' (' + M(g.amt) + ')', d = db();
      if ((d.activities || []).some(function (a) { return !a.done && a.title === title; })) { toast('A follow-up task for this customer already exists.'); return; }
      d.activities.push({ id: uid('act'), kind: 'Task', title: title, related: '', relatedType: '', due: today(), owner: (user() || {}).name || '', done: false }); save(); toast('Follow-up task created.');
    },
    _t: { build: build, applyProducts: applyProducts, applyQuotes: applyQuotes, applyContacts: applyContacts, panelFor: panelFor, set: function (r) { RAW = r; BK = build(); return BK; } }
  };

  /* ---------- schedule ---------- */
  var cached = false;
  setTimeout(function wait() {
    var u = user(), d = db();
    if (u && d && !cached) { cached = true; if (readCache()) { try { BK = build(); } catch (e) {} } }
    if (u && d) sync(); setTimeout(wait, u ? 30000 : 1500);
  }, 2500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) soon(800); });
})(window);

;
/* ===== acacia-help.js ===== */
/* Acacia Support popup — same help options as Acacia Books: Navigate, AI Assistant, Chat, Email.
   Self-contained: injects its own styles and button, reads this app's own menu (NAV / goTo) to jump to screens. */
(function () {
  'use strict';
  if (window.__acxHelp) return; window.__acxHelp = true;
  var CFG = {
 "app": "CRM",
 "title": "Acacia CRM",
 "email": "developeracaciabooks@gmail.com,adminacaciabooks@gmail.com",
 "screens": [
  {
   "id": "dashboard",
   "module": "Dashboard",
   "desc": "overview of leads, deals and activity.",
   "tip": "The landing view shows your key numbers.",
   "keywords": [
    "home",
    "overview",
    "kpi"
   ]
  },
  {
   "id": "leads",
   "module": "Leads",
   "desc": "people and companies you may sell to.",
   "tip": "Under Leads, click Leads.",
   "keywords": [
    "lead",
    "new lead",
    "add lead",
    "prospect"
   ]
  },
  {
   "id": "lead-sources",
   "module": "Lead Sources",
   "desc": "where your leads come from.",
   "tip": "Under Leads, click Lead Sources.",
   "keywords": [
    "source",
    "lead source",
    "campaign"
   ]
  },
  {
   "id": "lead-scoring",
   "module": "Lead Scoring",
   "desc": "rank leads by how likely they are to buy.",
   "tip": "Under Leads, click Lead Scoring.",
   "keywords": [
    "score",
    "scoring",
    "rank",
    "hot lead"
   ]
  },
  {
   "id": "accounts",
   "module": "Accounts",
   "desc": "customer and company records.",
   "tip": "Under Sales, click Accounts.",
   "keywords": [
    "account",
    "company",
    "customer",
    "client"
   ]
  },
  {
   "id": "contacts",
   "module": "Contacts",
   "desc": "people at your accounts.",
   "tip": "Under Sales, click Contacts.",
   "keywords": [
    "contact",
    "person",
    "phone",
    "email address"
   ]
  },
  {
   "id": "deals",
   "module": "Deals",
   "desc": "sales opportunities and their value.",
   "tip": "Under Sales, click Deals.",
   "keywords": [
    "deal",
    "opportunity",
    "sale",
    "quote"
   ]
  },
  {
   "id": "pipeline",
   "module": "Pipeline",
   "desc": "deals by stage.",
   "tip": "Under Sales, click Pipeline.",
   "keywords": [
    "pipeline",
    "stage",
    "funnel",
    "kanban"
   ]
  },
  {
   "id": "forecast",
   "module": "Forecast",
   "desc": "expected sales for coming periods.",
   "tip": "Under Sales, click Forecast.",
   "keywords": [
    "forecast",
    "target",
    "projection",
    "revenue"
   ]
  },
  {
   "id": "tasks",
   "module": "Tasks",
   "desc": "follow-ups and to-dos.",
   "tip": "Under Activities, click Tasks.",
   "keywords": [
    "task",
    "follow up",
    "follow-up",
    "todo",
    "reminder"
   ]
  },
  {
   "id": "calls",
   "module": "Calls",
   "desc": "log and plan phone calls.",
   "tip": "Under Activities, click Calls.",
   "keywords": [
    "call",
    "phone call",
    "log call"
   ]
  },
  {
   "id": "meetings",
   "module": "Meetings",
   "desc": "log and plan meetings.",
   "tip": "Under Activities, click Meetings.",
   "keywords": [
    "meeting",
    "appointment",
    "visit"
   ]
  },
  {
   "id": "calendar",
   "module": "Calendar",
   "desc": "activities by date.",
   "tip": "Under Activities, click Calendar.",
   "keywords": [
    "calendar",
    "schedule"
   ]
  },
  {
   "id": "reports",
   "module": "Reports",
   "desc": "sales and activity reports.",
   "tip": "Under Reports, click Reports.",
   "keywords": [
    "report",
    "export"
   ]
  },
  {
   "id": "analytics",
   "module": "Analytics",
   "desc": "charts and trends for sales performance.",
   "tip": "Under Reports, click Analytics.",
   "keywords": [
    "analytics",
    "chart",
    "trend",
    "performance"
   ]
  },
  {
   "id": "settings",
   "module": "Settings",
   "desc": "your CRM settings.",
   "tip": "Click Settings at the bottom of the sidebar.",
   "keywords": [
    "setting",
    "configure",
    "users",
    "preferences"
   ]
  }
 ],
 "general": [
  {
   "module": "Sign in & data sync",
   "keywords": [
    "sync",
    "syncing",
    "another device",
    "other computer",
    "phone",
    "data missing",
    "lost data",
    "login",
    "sign in",
    "same email",
    "company name",
    "teammate",
    "team member"
   ],
   "answer": "☁️ <b>Sign in & data sync</b>\n\nSign in with the same <b>email and company name</b> on any computer or phone and you get the same company data.\n1. Changes are saved to the cloud a few seconds after you make them.\n2. The app also checks for your teammates' changes about every 30 seconds.\n3. If two people edit at once, both sets of changes are kept (records are merged, not replaced).\n4. If you are offline, your work is kept in this browser and syncs when you are back online."
  }
 ]
};

  /* ---------- knowledge base: one entry per screen + a few general ones ---------- */
  var KB = CFG.screens.map(function (s) {
    var m = s.module.toLowerCase();
    return {
      module: s.module, tab: s.id,
      keywords: (s.keywords || []).concat([m, 'navigate ' + m, 'open ' + m, 'where is ' + m]),
      answer: (s.icon || '📍') + ' <b>' + s.module + '</b> — ' + s.desc + '\n\nHow to get there:\n1. Open the left sidebar.\n2. Click <b>' + s.module + '</b>.\n3. ' + s.tip
    };
  }).concat(CFG.general || []);

  var history = [];
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- app hooks ---------- */
  function loggedIn() { try { return typeof CURRENT_USER !== 'undefined' && !!CURRENT_USER; } catch (e) { return false; } }
  function currentId() {
    try {
      if (CFG.app === 'Projects') return route.section;
      if (CFG.app === 'CRM') return currentView;
      if (CFG.app === 'Sell') return currentPage;
      if (CFG.app === 'Payroll') return ui.view;
      if (CFG.app === 'Expenses') { var a = document.querySelector('.nav-item.active[data-view]'); return a ? a.getAttribute('data-view') : null; }
    } catch (e) {}
    return null;
  }
  function currentScreen() {
    var id = currentId();
    for (var i = 0; i < CFG.screens.length; i++) if (CFG.screens[i].id === id) return CFG.screens[i];
    return null;
  }
  function go(id) {
    try {
      if (CFG.app === 'Expenses') { var n = document.querySelector('.nav-item[data-view="' + id + '"]'); if (n) n.click(); }
      else if (typeof goTo === 'function') goTo(id);
    } catch (e) { console.error(e); }
    $('acxhPop').classList.remove('open');
  }

  /* ---------- styles + markup ---------- */
  var css = '' +
    '#acxhFab{position:fixed;right:16px;bottom:16px;z-index:9000;padding:6px 14px;border-radius:9999px;border:0;background:#1e3a8a;color:#fff;font:600 14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer;box-shadow:0 25px 50px -12px rgba(0,0,0,.25);display:none;transition:transform .15s,background .15s}' +
    '#acxhFab:hover{background:#1e40af;transform:scale(1.05)}' +
    '#acxhPop{position:fixed;right:16px;bottom:80px;z-index:9001;width:384px;max-width:calc(100vw - 24px);background:#fff;color:#0f172a;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 25px 50px -12px rgba(0,0,0,.25);overflow:hidden;display:none;flex-direction:column;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '#acxhPop.open{display:flex}' +
    '#acxhPop *{box-sizing:border-box}' +
    '.acxh-head{display:flex;align-items:center;justify-content:space-between;padding:12px;background:#fff;border-bottom:1px solid #e5e7eb;box-shadow:0 4px 6px -1px rgba(0,0,0,.1)}' +
    '.acxh-who{display:flex;align-items:center;gap:10px}.acxh-av{position:relative;width:32px;height:32px;border-radius:50%;background:#f3f4f6;border:1px solid #d1d5db;display:flex;align-items:center;justify-content:center;font-size:14px}' +
    '.acxh-av i{position:absolute;right:0;bottom:0;width:10px;height:10px;background:#34d399;border:2px solid #fff;border-radius:50%}' +
    '.acxh-head b{display:block;font-size:14px;font-weight:700;letter-spacing:.025em;line-height:1;color:#000}.acxh-head small{display:block;color:#6b7280;font-size:12px;line-height:1.2;margin-top:2px}' +
    '.acxh-x{border:0;background:none;color:#64748b;font-size:16px;cursor:pointer;width:28px;height:28px;border-radius:8px}.acxh-x:hover{background:#f1f5f9;color:#000}' +
    '.acxh-ctx{display:none;justify-content:space-between;gap:8px;background:#eff6ff;border-bottom:1px solid #dbeafe;color:#1e3a8a;padding:6px 12px;font-size:12.5px}' +
    '.acxh-ctx.show{display:flex}.acxh-ctx button{border:0;background:none;color:#1e3a8a;font-weight:600;text-decoration:underline;cursor:pointer;font-size:12.5px}' +
    '.acxh-pane{display:none;flex-direction:column}.acxh-pane.show{display:flex}' +
    '.acxh-menu{padding:12px;background:#f8fafc}.acxh-menu p{margin:0 0 8px;color:#64748b;font-size:13px}' +
    '.acxh-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '.acxh-card{display:flex;flex-direction:column;gap:2px;text-align:left;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;cursor:pointer;font:inherit;box-shadow:0 1px 2px rgba(0,0,0,.05)}' +
    '.acxh-card:hover{background:#eff6ff;border-color:#93c5fd}.acxh-card b{font-size:13.5px}.acxh-card span{color:#64748b;font-size:12px}' +
    '.acxh-bar{display:flex;gap:8px;align-items:center;padding:8px;border-bottom:1px solid #e2e8f0;background:#fff}' +
    '.acxh-back{border:0;background:none;color:#475569;font-weight:600;cursor:pointer;padding:4px 6px;border-radius:6px;font-size:13px}.acxh-back:hover{background:#f1f5f9}' +
    '.acxh-bar input,.acxh-send input{flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:7px 10px;font:inherit;font-size:13.5px;min-width:0;background:#f8fafc;color:#0f172a}' +
    '.acxh-bar input:focus,.acxh-send input:focus{outline:2px solid #2563eb;background:#fff}' +
    '.acxh-list{height:300px;overflow-y:auto;padding:8px;background:#f8fafc;display:flex;flex-direction:column;gap:6px}' +
    '.acxh-item{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:9px 10px;cursor:pointer;font:inherit;font-weight:600;color:#0f172a}' +
    '.acxh-item:hover{background:#eff6ff;border-color:#93c5fd}.acxh-item i{color:#94a3b8;font-style:normal}' +
    '.acxh-box{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:10px;line-height:1.5}' +
    '.acxh-go{display:block;width:100%;margin-top:8px;background:#1e3a8a;color:#fff;border:0;border-radius:8px;padding:8px 10px;font:inherit;font-weight:600;cursor:pointer}.acxh-go:hover{background:#1d4ed8}' +
    '.acxh-msgs{height:260px;overflow-y:auto;padding:10px;background:#f8fafc;display:flex;flex-direction:column;gap:8px}' +
    '.acxh-me{align-self:flex-end;background:#1e3a8a;color:#fff;border-radius:10px;padding:8px 10px;max-width:85%}' +
    '.acxh-bot{align-self:flex-start;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;max-width:90%;line-height:1.5}' +
    '.acxh-send{display:flex;gap:6px;padding:8px;border-top:1px solid #e2e8f0;background:#fff}' +
    '.acxh-send button{border:0;background:#1e3a8a;color:#fff;border-radius:8px;padding:0 14px;font:inherit;font-weight:600;cursor:pointer}' +
    '.acxh-esc{display:none;gap:6px;padding:0 8px 8px;background:#fff}.acxh-esc.show{display:flex}' +
    '.acxh-esc button{flex:1;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:6px;font:inherit;font-size:12.5px;cursor:pointer}.acxh-esc button:hover{background:#f1f5f9}';

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var fab = document.createElement('button');
    fab.id = 'acxhFab'; fab.type = 'button'; fab.title = 'Help & Support'; fab.textContent = 'Support';
    var pop = document.createElement('div'); pop.id = 'acxhPop';
    pop.innerHTML =
      '<div class="acxh-head"><div class="acxh-who"><div class="acxh-av">🤖<i></i></div><div><b>Acacia Support</b><small>How can we help?</small></div></div><button class="acxh-x" data-a="close" type="button">✕</button></div>' +
      '<div class="acxh-ctx" id="acxhCtx"></div>' +
      '<div class="acxh-pane acxh-menu show" id="acxhMenu"><p>Pick how you\'d like help:</p><div class="acxh-grid">' +
        '<button class="acxh-card" data-a="nav" type="button"><span>🧭</span><b>Navigate</b><span>Find any module & how to get there</span></button>' +
        '<button class="acxh-card" data-a="ai" type="button"><span>🤖</span><b>AI Assistant</b><span>Ask a question, get an instant answer</span></button>' +
        '<button class="acxh-card" data-a="chat" type="button"><span>💬</span><b>Chat</b><span>Live chat with our team</span></button>' +
        '<button class="acxh-card" data-a="email" type="button"><span>✉️</span><b>Email</b><span>Send us an email about this screen</span></button>' +
      '</div></div>' +
      '<div class="acxh-pane" id="acxhNav"><div class="acxh-bar"><button class="acxh-back" data-a="menu" type="button">← Back</button><input id="acxhSearch" placeholder="Search modules…" autocomplete="off"></div><div class="acxh-list" id="acxhRes"></div></div>' +
      '<div class="acxh-pane" id="acxhAI"><div class="acxh-bar"><button class="acxh-back" data-a="menu" type="button">← Back</button><b style="font-size:13px">🤖 AI Assistant</b></div><div class="acxh-msgs" id="acxhMsgs"></div>' +
        '<div class="acxh-esc" id="acxhEsc"><button data-a="email" type="button">✉️ Email support</button><button data-a="chat" type="button">💬 Chat with us</button></div>' +
        '<form class="acxh-send" id="acxhForm"><input id="acxhQ" placeholder="Ask about ' + esc(CFG.title) + '…" autocomplete="off"><button type="submit">Send</button></form></div>';
    document.body.appendChild(fab); document.body.appendChild(pop);

    fab.addEventListener('click', toggle);
    pop.addEventListener('click', function (e) {
      var t = e.target.closest('[data-a],[data-m],[data-go]'); if (!t) return;
      if (t.dataset.go) return go(t.dataset.go);
      if (t.dataset.m) return showDetail(t.dataset.m);
      var a = t.dataset.a;
      if (a === 'close') pop.classList.remove('open');
      else if (a === 'menu') show('menu');
      else if (a === 'nav') show('nav');
      else if (a === 'ai') show('ai');
      else if (a === 'chat') openChat();
      else if (a === 'email') openEmail();
      else if (a === 'ctx') { show('nav'); showDetail(t.dataset.name); }
    });
    $('acxhSearch').addEventListener('input', function () { renderList(this.value); });
    $('acxhForm').addEventListener('submit', function (e) { e.preventDefault(); ask(); });
    setInterval(function () { fab.style.display = loggedIn() ? 'block' : 'none'; if (!loggedIn()) pop.classList.remove('open'); }, 1000);
  }

  function show(mode) {
    ['Menu', 'Nav', 'AI'].forEach(function (n) { $('acxh' + n).classList.remove('show'); });
    if (mode === 'nav') { $('acxhNav').classList.add('show'); $('acxhSearch').value = ''; renderList(''); $('acxhSearch').focus(); }
    else if (mode === 'ai') { $('acxhAI').classList.add('show'); initAI(); $('acxhQ').focus(); }
    else $('acxhMenu').classList.add('show');
  }
  function toggle() {
    var pop = $('acxhPop'), opening = !pop.classList.contains('open');
    pop.classList.toggle('open');
    if (opening) { updateCtx(); show('menu'); }
  }
  function updateCtx() {
    var bar = $('acxhCtx'), s = currentScreen();
    if (!s) { bar.className = 'acxh-ctx'; bar.innerHTML = ''; return; }
    bar.className = 'acxh-ctx show';
    bar.innerHTML = '<span>📍 You\'re in <b>' + esc(s.module) + '</b></span><button data-a="ctx" data-name="' + esc(s.module) + '" type="button">Get help with this</button>';
  }

  /* ---------- navigate ---------- */
  function renderList(q) {
    var t = (q || '').toLowerCase().trim(), box = $('acxhRes');
    var rows = KB.filter(function (e) { return e.tab && (!t || e.module.toLowerCase().indexOf(t) > -1 || e.keywords.some(function (k) { return k.toLowerCase().indexOf(t) > -1; })); });
    box.innerHTML = rows.length ? rows.map(function (e) { return '<button class="acxh-item" data-m="' + esc(e.module) + '" type="button"><span>' + esc(e.module) + '</span><i>›</i></button>'; }).join('')
      : '<div style="text-align:center;color:#94a3b8;padding:30px 0">No matching screens. Try a shorter keyword.</div>';
  }
  function showDetail(name) {
    var e = KB.filter(function (x) { return x.module === name; })[0]; if (!e) return;
    $('acxhRes').innerHTML = '<div class="acxh-box"><button class="acxh-back" data-a="nav" type="button" style="padding:0 0 6px">← All screens</button><div>' + e.answer.replace(/\n/g, '<br>') + '</div>' +
      (e.tab ? '<button class="acxh-go" data-go="' + esc(e.tab) + '" type="button">Take me there →</button>' : '') + '</div>';
  }

  /* ---------- AI assistant ---------- */
  function initAI() {
    var m = $('acxhMsgs'); if (m.childNodes.length) return;
    m.innerHTML = '<div class="acxh-bot">👋 <b>Hello!</b> I\'m Acacia AI Support. Ask me how to do something in ' + esc(CFG.title) + ', or where to find a screen.</div>';
  }
  function say(who, html, tab) {
    var m = $('acxhMsgs'), d = document.createElement('div');
    d.className = who === 'me' ? 'acxh-me' : 'acxh-bot';
    d.innerHTML = html + (tab ? '<button class="acxh-go" data-go="' + esc(tab) + '" type="button">📍 Take me there</button>' : '');
    m.appendChild(d); m.scrollTop = m.scrollHeight; return d;
  }
  function search(q) {
    var n = (q || '').toLowerCase(), best = null, score = 0;
    KB.forEach(function (e) {
      var s = 0;
      e.keywords.forEach(function (k) { k = k.toLowerCase(); if (n.indexOf(k) > -1) s += k.indexOf(' ') > -1 ? 2 : 1; });
      if (s > score) { score = s; best = e; }
    });
    return best;
  }
  async function ask() {
    var inp = $('acxhQ'), q = inp.value.trim(); if (!q) return;
    inp.value = ''; say('me', esc(q)); history.push({ role: 'user', text: q });
    var hit = search(q), esc_ = $('acxhEsc');
    if (hit) { history.push({ role: 'assistant', text: hit.answer }); say('bot', hit.answer.replace(/\n/g, '<br>'), hit.tab); esc_.classList.remove('show'); return; }
    var typing = say('bot', '…');
    try {
      var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 5000);
      var r = await fetch('/api/support', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, history: history, app: CFG.app }), signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error('bad');
      var j = await r.json();
      if (j.supportRequired || !j.answer) throw new Error('none');
      history.push({ role: 'assistant', text: j.answer });
      typing.innerHTML = esc(j.answer).replace(/\n/g, '<br>'); esc_.classList.remove('show');
    } catch (e) {
      typing.innerHTML = 'I couldn\'t find an exact answer for that.<br><br>Please contact our support team below.';
      esc_.classList.add('show');
    }
    $('acxhMsgs').scrollTop = $('acxhMsgs').scrollHeight;
  }

  /* ---------- email + live chat ---------- */
  function openEmail() {
    var s = currentScreen(), n = s ? CFG.title + ' – ' + s.module : CFG.title;
    var subj = encodeURIComponent('Support request - ' + n);
    var body = encodeURIComponent('Hi Acacia support team,\n\nI need help with: ' + n + '\n\n(Describe your issue here)\n');
    window.location.href = 'mailto:' + CFG.email + '?subject=' + subj + '&body=' + body;
  }
  function openChat() {
    var start = function () { $('acxhPop').classList.remove('open'); window.acxOpenSupportPanel(); };
    try {
      var A = window.AcaciaCloud;
      window.ACX_APP = CFG.app;
      if (A && A.URL && !window.__SUPA_URL__) { window.__SUPA_URL__ = A.URL; window.__SUPA_KEY__ = A.KEY; }
      window.acxSession = window.acxSession || function () { try { return CURRENT_USER && CURRENT_USER.companyId ? { companyId: String(CURRENT_USER.companyId), obj: CURRENT_USER } : null; } catch (e) { return null; } };
    } catch (e) {}
    if (window.acxOpenSupportPanel) return start();
    var s = document.createElement('script'); s.src = 'acacia-support.js';
    s.onload = function () { if (window.acxOpenSupportPanel) start(); else alert('Support chat loaded but did not start correctly. Please refresh and try again, or use Email.'); };
    s.onerror = function () { alert('Live chat is not available in this app yet. Please use Email, or ask the AI Assistant.'); };
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

;
/* ===== acacia-sidebar.js ===== */
/* acacia-sidebar.js - right-hand tools bar, styled like the Acacia Books right sidebar (black, emoji + word labels).
   Buttons (same order as Inventory): Notebook, Webinars, Team Status (chat), Support, Organization Details | Docs, Sheets, Photos, Calendar.
   Self-contained (own CSS + markup). Notes / saved webinars use the same localStorage keys as Books (acaciaNotes, acaciaWebinars).
   Team chat uses the acx_team_* functions (sql/acacia_team.sql); Organization Details reads the Books profile via acx_books_read. */
(function () {
  'use strict';
  if (window.__acxSidebar) return; window.__acxSidebar = true;

  var NOTES = 'acaciaNotes', WEB = 'acaciaWebinars';
  var bar, panel, head, titleEl, body, current = null, noteCat = 'Work';
  var teamTimer = null, peer = null, roster = [], lastN = -1;

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')); }
  function user() {
    try { if (typeof currentUser === 'function') { var u = currentUser(); if (u) return u; } } catch (e) {}
    try { if (typeof CURRENT_USER !== 'undefined' && CURRENT_USER) return CURRENT_USER; } catch (e) {}
    try { if (window.acxSession) { var s = window.acxSession(); if (s) return s.obj || s; } } catch (e) {}
    return null;
  }
  function companyId() { var u = user(); return u && (u.companyId || u.company_id) ? String(u.companyId || u.company_id) : ''; }
  function cloud() { var A = window.AcaciaCloud || {}; return { url: window.__SUPA_URL__ || A.URL, key: window.__SUPA_KEY__ || A.KEY }; }
  function rpc(fn, args) {
    var c = cloud();
    if (!c.url || !c.key) return Promise.reject(new Error('Not connected'));
    return fetch(c.url + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('Request failed (' + r.status + ')'));
        return j;
      });
    });
  }

  /* ---------- look (mirrors the Inventory sidebar + panels) ---------- */
  var css =
    '#acxsbBar{position:fixed;right:0;top:0;bottom:0;width:10rem;z-index:8990;display:none;flex-direction:column;align-items:stretch;gap:8px;padding:4px;overflow-y:auto;overflow-x:hidden;background:#000;color:#fff;box-sizing:border-box}' +
    '#acxsbBar button{width:100%;min-height:28px;flex:none;display:flex;align-items:center;justify-content:flex-start;gap:6px;text-align:left;border:0;background:transparent;color:#fff;border-radius:4px;font-size:14px;line-height:1.25;cursor:pointer;transition:all .3s;padding:4px;font-family:inherit}' +
    '#acxsbBar button:hover,#acxsbBar button.on{background:#facc15;color:#000;box-shadow:0 10px 15px -3px rgba(0,0,0,.2)}' +
    '#acxsbBar .sep{width:100%;height:1px;background:rgba(255,255,255,.25);margin:2px 0;flex:none}' +
    'body.acxsb-on .acxsb-pad{margin-right:10rem!important;margin-left:0!important;width:auto!important;max-width:none!important;min-width:0!important;box-sizing:border-box}#rightSidebar{display:none!important}' +
    'body.acxsb-on #acxhFab{right:11rem!important}body.acxsb-on #acxhPop{right:11rem!important}body.acxsb-on #acxsRoot{right:11rem!important}' +
    '#acxsbPanel{position:fixed;top:5rem;right:11rem;width:20rem;max-width:calc(100vw - 12rem);max-height:calc(100vh - 7rem);z-index:8991;display:none;flex-direction:column;overflow:hidden;background:#fff;color:#0f172a;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 25px 50px -12px rgba(0,0,0,.25);font-size:12px;line-height:1.4;font-family:inherit}' +
    '#acxsbPanel.open{display:flex}#acxsbPanel *{box-sizing:border-box;font-family:inherit}#acxsbPanel button,#acxsbPanel input,#acxsbPanel select{font-family:inherit}' +
    '#acxsbHead{padding:12px;color:#fff;font-weight:700;display:flex;justify-content:space-between;align-items:center;flex:none}' +
    '#acxsbHead button{background:none;border:0;color:#fff;font-weight:700;font-size:14px;cursor:pointer;opacity:.9}#acxsbHead button:hover{opacity:1}' +
    '#acxsbBody{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden}' +
    '.sb-top{padding:8px;background:#f8fafc;border-bottom:1px solid #e5e7eb;flex:none}' +
    '.sb-list{flex:1;overflow-y:auto;padding:12px;background:rgba(248,250,252,.6);min-height:120px}' +
    '.sb-foot{padding:8px;background:#fff;border-top:1px solid #f3f4f6;display:flex;gap:4px;flex:none}' +
    '#acxsbPanel input,#acxsbPanel textarea,#acxsbPanel select{height:32px;padding:0 8px;border:1px solid #d1d5db;border-radius:6px;outline:none;font:inherit;background:#fff;color:#0f172a;width:100%}' +
    '#acxsbPanel input:focus,#acxsbPanel select:focus{border-color:#64748b}' +
    '.sb-btn{height:32px;padding:0 12px;border:0;border-radius:6px;color:#fff;font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap}' +
    '.sb-btn.o{background:#fff;color:#6b7280;border:1px solid #e5e7eb;font-weight:500;padding:0 8px}.sb-btn.o:hover{background:#f9fafb}' +
    '.sb-chip{padding:4px 8px;border:0;border-radius:6px;font-weight:500;font-size:12px;cursor:pointer}' +
    '.sb-chip.sel{outline:2px solid currentColor}' +
    '.sb-card{background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:8px;margin-bottom:8px}' +
    '.sb-meta{color:#6b7280;font-size:11px}' +
    '.sb-x{float:right;border:0;background:none;color:#9ca3af;cursor:pointer;font-size:12px}.sb-x:hover{color:#dc2626}' +
    '.sb-empty{text-align:center;color:#94a3b8;padding:16px 0}' +
    '.sb-tm{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:6px 8px;margin-bottom:6px;cursor:pointer;font:inherit;color:#0f172a}.sb-tm:hover{border-color:#94a3b8}' +
    '.sb-dot{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none}' +
    '.sb-av{width:28px;height:28px;border-radius:50%;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;flex:none}' +
    '.sb-bd{margin-left:auto;background:#dc2626;color:#fff;border-radius:999px;font-size:10px;font-weight:700;padding:1px 6px}' +
    '.sb-msg{display:flex;margin:4px 0}.sb-msg.me{justify-content:flex-end}' +
    '.sb-b{max-width:84%;padding:6px 10px;border-radius:12px;background:#f1f5f9;white-space:pre-wrap;word-wrap:break-word}.sb-msg.me .sb-b{background:#1d4ed8;color:#fff}' +
    '.sb-b small{display:block;font-size:10px;opacity:.65;margin-top:2px}' +
    '.sb-kv{margin:0 0 4px}.sb-kv b{color:#334155}' +
    '.sb-a{color:#1d4ed8}' +
    '#acxsbBadge{display:none;position:absolute;top:50%;right:6px;transform:translateY(-50%);background:#dc2626;color:#fff;border-radius:999px;font-weight:700;font-size:9px;line-height:1;padding:2px 4px}' +
    '@media (max-width:700px){#acxsbBar{width:48px}#acxsbBar button{justify-content:center}#acxsbBar .acxsb-l{display:none}body.acxsb-on .acxsb-pad{margin-right:48px!important;margin-left:0!important;width:auto!important;max-width:none!important}body.acxsb-on #acxhFab,body.acxsb-on #acxhPop,body.acxsb-on #acxsRoot{right:64px!important}#acxsbBadge{top:-2px;right:2px;transform:none}#acxsbPanel{right:8px;left:8px;width:auto;max-width:none}}';

  var TOOLS = [
    ['notes', '📔', 'Acacia Notebook'], ['webinar', '🎥', 'Webinars'], ['team', '💬', 'Team Status'], ['meet', '📹', 'Acacia Meet', 'https://acacia-meet.vercel.app/'], ['support', '🎧', 'Support Hub'], ['org', '🏢', 'Organization Details'],
    ['-'],
    ['gdocs', '📄', 'Google Docs', 'https://docs.google.com/'], ['gsheets', '📊', 'Google Sheets', 'https://sheets.google.com/'],
    ['gphotos', '🖼️', 'Google Photos', 'https://photos.google.com/'], ['gcal', '📅', 'Google Calendar', 'https://calendar.google.com/']
  ];
  var COLORS = { notes: '#9333ea', webinar: '#e11d48', team: '#1d4ed8', org: '#047857' };

  function build() {
    var st = document.createElement('style'); st.id = 'acxsbCss'; st.textContent = css; document.head.appendChild(st);
    bar = document.createElement('aside'); bar.id = 'acxsbBar';
    bar.innerHTML = TOOLS.map(function (t) {
      if (t[0] === '-') return '<div class="sep"></div>';
      var badge = t[0] === 'team' ? '<i id="acxsbBadge" style="font-style:normal"></i>' : '';
      return '<button type="button" data-t="' + t[0] + '" title="' + t[2] + '" style="position:relative"><span>' + t[1] + '</span><span class="acxsb-l">' + t[2] + '</span>' + badge + '</button>';
    }).join('');
    panel = document.createElement('div'); panel.id = 'acxsbPanel';
    panel.innerHTML = '<div id="acxsbHead"><span id="acxsbTitle"></span><button type="button" data-c="1">✕</button></div><div id="acxsbBody"></div>';
    document.body.appendChild(bar); document.body.appendChild(panel);
    head = $('acxsbHead'); titleEl = $('acxsbTitle'); body = $('acxsbBody');
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]'); if (!b) return;
      var t = b.getAttribute('data-t');
      if (t === 'support') { closePanel(); var f = $('acxhFab'); if (typeof window.toggleSupportPopup === 'function') window.toggleSupportPopup(); else if (f) f.click(); return; }
      for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i][0] === t && TOOLS[i][3]) { closePanel(); window.open(TOOLS[i][3], '_blank', 'noopener'); return; }
      openTool(t);
    });
    panel.addEventListener('click', function (e) { if (e.target.closest('[data-c]')) closePanel(); });
    setInterval(tick, 1000); setInterval(bgTick, 30000); setTimeout(bgTick, 4000);
  }
  var padded = [];
  function appTopbar() {
    var list = document.querySelectorAll('#topbar, .topbar, header');
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (r.height > 0 && r.width > 0 && r.top <= 2 && r.height < 140) return list[i];
    }
    return null;
  }
  function unpad() { padded.forEach(function (n) { n.classList.remove('acxsb-pad'); }); padded = []; }
  function tick() {
    var on = !!user();
    bar.style.display = on ? 'flex' : 'none';
    document.body.classList.toggle('acxsb-on', on);
    if (!on) { unpad(); closePanel(); return; }
    var tb = appTopbar(), t = 0;
    if (tb) {
      t = Math.max(0, Math.round(tb.getBoundingClientRect().bottom));
      var P = tb.parentNode;
      if (P && (padded.length === 0 || padded[0].parentNode !== P || padded.length !== P.children.length - 1 - (bar.parentNode === P ? 1 : 0) - (panel.parentNode === P ? 1 : 0))) {
        unpad();
        [].forEach.call(P.children, function (c) {
          if (c === tb || c === bar || c === panel || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') return;
          c.classList.add('acxsb-pad'); padded.push(c);
        });
      }
    }
    bar.style.top = t + 'px';
    panel.style.top = Math.max(80, t + 12) + 'px';
  }
  function stopTeamPoll() { if (teamTimer) { clearInterval(teamTimer); teamTimer = null; } }
  function closePanel() {
    stopTeamPoll(); panel.classList.remove('open'); current = null;
    [].forEach.call(bar.querySelectorAll('button.on'), function (b) { b.classList.remove('on'); });
  }
  function openTool(t) {
    if (current === t) return closePanel();
    closePanel(); current = t; panel.classList.add('open');
    head.style.background = COLORS[t] || '#334155';
    var b = bar.querySelector('[data-t="' + t + '"]'); if (b) b.classList.add('on');
    if (t === 'notes') notes(); else if (t === 'webinar') webinars(); else if (t === 'team') team(); else if (t === 'org') org();
  }

  /* ---------- Notebook ---------- */
  var CATS = { Work: ['#f3e8ff', '#7e22ce'], Personal: ['#dbeafe', '#1d4ed8'], Ideas: ['#fef3c7', '#b45309'] };
  function loadNotes() {
    return (jget(NOTES, []) || []).map(function (e) {
      return { text: e.text || '', category: e.category || 'Work', pinned: !!e.pinned, date: e.date || new Date().toLocaleString(), ts: typeof e.ts === 'number' ? e.ts : 0 };
    });
  }
  function notes() {
    titleEl.textContent = '📔 Acacia Notebook';
    body.innerHTML =
      '<div class="sb-top" style="display:flex;gap:4px">' + Object.keys(CATS).map(function (c) {
        return '<button type="button" class="sb-chip' + (c === noteCat ? ' sel' : '') + '" data-cat="' + c + '" style="background:' + CATS[c][0] + ';color:' + CATS[c][1] + '">' + c + '</button>';
      }).join('') + '</div>' +
      '<div class="sb-list" id="acxsbNl"></div>' +
      '<div class="sb-foot"><input id="acxsbNt" type="text" placeholder="Write a note..." style="flex:1"><button class="sb-btn" id="acxsbNs" type="button" style="background:#9333ea">Save</button><button class="sb-btn o" id="acxsbNc" type="button">Clear</button></div>';
    [].forEach.call(body.querySelectorAll('[data-cat]'), function (b) { b.onclick = function () { noteCat = b.getAttribute('data-cat'); notes(); }; });
    var all = loadNotes().map(function (n, i) { n._i = i; return n; }).sort(function (a, b) { return (b.pinned - a.pinned) || (b.ts - a.ts); });
    $('acxsbNl').innerHTML = all.length ? all.map(function (n) {
      var c = CATS[n.category] || CATS.Work;
      return '<div class="sb-card"><button class="sb-x" data-del="' + n._i + '" type="button" title="Delete">✕</button>' +
        '<span class="sb-meta"><span style="background:' + c[0] + ';color:' + c[1] + ';border-radius:4px;padding:1px 6px;font-weight:600">' + esc(n.category) + '</span> ' + esc(n.date) + '</span>' +
        '<div style="white-space:pre-wrap;margin-top:4px">' + esc(n.text) + '</div></div>';
    }).join('') : '<div class="sb-empty">No notes yet.</div>';
    var save = function () {
      var t = $('acxsbNt').value.trim(); if (!t) return;
      var a = loadNotes(); a.push({ text: t, category: noteCat, pinned: false, date: new Date().toLocaleString(), ts: Date.now() }); jset(NOTES, a); notes();
    };
    $('acxsbNs').onclick = save; $('acxsbNt').onkeydown = function (e) { if (e.key === 'Enter') save(); };
    $('acxsbNc').onclick = function () { if (confirm('Clear all notes?')) { jset(NOTES, []); notes(); } };
    [].forEach.call(body.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () { var a = loadNotes(); a.splice(parseInt(b.getAttribute('data-del'), 10), 1); jset(NOTES, a); notes(); };
    });
  }

  /* ---------- Webinars ---------- */
  function webinars() {
    titleEl.textContent = '🎥 Webinar Scheduler';
    body.innerHTML =
      '<div class="sb-top"><input id="acxsbWt" type="text" placeholder="Webinar Session Title" style="margin-bottom:6px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px"><input id="acxsbWd" type="datetime-local"><input id="acxsbWl" type="text" placeholder="Meeting URL Link"></div>' +
      '<div style="display:flex;gap:6px"><button class="sb-btn" id="acxsbWa" type="button" style="flex:1;background:#e11d48">Add Session</button><button class="sb-btn o" id="acxsbWc" type="button">Clear</button></div></div>' +
      '<div class="sb-list" id="acxsbWl2"></div>';
    var devRows = null;
    var paint = function (dev) {
      var mine = jget(WEB, []) || [], h = '';
      if (dev && dev.length) {
        h += '<div class="sb-meta" style="margin-bottom:6px"><b>From the Acacia team</b></div>' + dev.map(function (w) {
          var done = w.status === 'completed' || Date.now() > new Date(w.starts_at).getTime() + (w.duration_min || 60) * 60000;
          var act = done ? (safeUrl(w.recording_url) ? '<a href="' + esc(w.recording_url) + '" target="_blank" rel="noopener" class="sb-a">▶ Watch recording</a>' : '<span class="sb-meta">Session ended</span>')
            : (safeUrl(w.join_url) ? '<a href="' + esc(w.join_url) + '" target="_blank" rel="noopener" class="sb-a">Join webinar</a>' : '<span class="sb-meta">Join link coming soon</span>');
          return '<div class="sb-card"><b>' + esc(w.title) + '</b><div class="sb-meta">' + esc(new Date(w.starts_at).toLocaleString()) + (w.host ? ' · ' + esc(w.host) : '') + '</div>' + act + '</div>';
        }).join('');
      }
      h += '<div class="sb-meta" style="margin:' + (h ? '10px' : '0') + ' 0 6px"><b>My sessions</b></div>' + (mine.length ? mine.map(function (w, i) {
        return '<div class="sb-card"><button class="sb-x" data-wd="' + i + '" type="button">✕</button><b>' + esc(w.title) + '</b><div class="sb-meta">' + esc(new Date(w.date).toLocaleString()) + '</div>' +
          (safeUrl(w.link) ? '<a href="' + esc(w.link) + '" target="_blank" rel="noopener" class="sb-a">Join webinar</a>' : '') + '</div>';
      }).join('') : '<div class="sb-empty">No sessions scheduled.</div>');
      var box = $('acxsbWl2'); if (!box) return; box.innerHTML = h;
      [].forEach.call(box.querySelectorAll('[data-wd]'), function (b) {
        b.onclick = function () { var a = jget(WEB, []) || []; a.splice(parseInt(b.getAttribute('data-wd'), 10), 1); jset(WEB, a); paint(devRows); };
      });
    };
    paint(null);
    $('acxsbWa').onclick = function () {
      var t = $('acxsbWt').value.trim(), d = $('acxsbWd').value, l = $('acxsbWl').value.trim();
      if (!t || !d || !l) return alert('Please fill in title, date and link.');
      if (!safeUrl(l)) return alert('The link must start with http:// or https://');
      var a = jget(WEB, []) || []; a.push({ title: t, date: d, link: l }); jset(WEB, a);
      $('acxsbWt').value = ''; $('acxsbWd').value = ''; $('acxsbWl').value = ''; paint(devRows);
    };
    $('acxsbWc').onclick = function () { if (confirm('Clear all your sessions?')) { jset(WEB, []); paint(devRows); } };
    var c = cloud(); if (!c.url || !c.key) return;
    fetch(c.url + '/rest/v1/acacia_webinars?status=in.(scheduled,completed)&order=starts_at.desc&limit=30', { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (rows) {
        var cid = companyId().toLowerCase();
        devRows = (rows || []).filter(function (r) { return !r.company_ids || !r.company_ids.length || r.company_ids.map(function (x) { return String(x).toLowerCase(); }).indexOf(cid) > -1; });
        if (current === 'webinar') paint(devRows);
      }).catch(function () {});
  }

  /* ---------- Team Status + chat ---------- */
  var STATUS = [
    { id: 'available', label: 'Available', color: '#16a34a' }, { id: 'busy', label: 'Busy', color: '#dc2626' },
    { id: 'away', label: 'Away', color: '#d97706' }, { id: 'offline', label: 'Offline', color: '#6b7280' }
  ];
  var AVC = ['#ef4444', '#f97316', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777'];
  function me() {
    var u = user(); if (!u) return null;
    var key = String(u.email || u.username || u.user || u.login || u.login_id || '').trim().toLowerCase();
    if (!key) return null;
    return { key: key, name: String(u.name || u.fullName || u.username || key.replace(/@.*$/, '')), company: companyId() };
  }
  function stInfo(id) { for (var i = 0; i < STATUS.length; i++) if (STATUS[i].id === id) return STATUS[i]; return STATUS[3]; }
  function colorFor(k) { for (var a = 0, i = 0; i < k.length; i++) a = (31 * a + k.charCodeAt(i)) >>> 0; return AVC[a % AVC.length]; }
  function ini(n) { n = String(n || '?').trim(); var p = n.split(/\s+/); return (p.length > 1 ? p[0][0] + p[1][0] : n.slice(0, 2)).toUpperCase(); }
  function setBadge(n) { var b = $('acxsbBadge'); if (!b) return; b.style.display = n > 0 ? 'inline-block' : 'none'; b.textContent = n > 99 ? '99+' : String(n); }
  function myStatus() { return localStorage.getItem('acxsbStatus') || 'available'; }
  function pushStatus(st) {
    var m = me(); if (!m) return Promise.resolve();
    return rpc('acx_team_set_status', { p_company: m.company, p_user: m.key, p_name: m.name, p_status: st || myStatus() }).catch(function () {});
  }
  function team() {
    var m = me();
    titleEl.textContent = '💬 Team Status';
    if (!m) { body.innerHTML = '<div class="sb-list sb-empty">Please sign in again.</div>'; return; }
    peer = null; lastN = -1;
    var st = myStatus(); pushStatus(st);
    body.innerHTML =
      '<div class="sb-top"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><div class="sb-av" style="background:' + colorFor(m.key) + '">' + esc(ini(m.name)) + '</div>' +
      '<div style="flex:1;min-width:0"><b>' + esc(m.name) + '</b><div class="sb-meta">You</div></div>' +
      '<select id="acxsbSt" style="width:auto">' + STATUS.map(function (s) { return '<option value="' + s.id + '"' + (s.id === st ? ' selected' : '') + '>' + s.label + '</option>'; }).join('') + '</select></div>' +
      '<input id="acxsbTs" type="search" placeholder="Search teammates..." autocomplete="off"></div>' +
      '<div class="sb-list" id="acxsbTl"><div class="sb-meta">Loading...</div></div>';
    $('acxsbSt').onchange = function () { localStorage.setItem('acxsbStatus', this.value); pushStatus(this.value).then(loadRoster); };
    $('acxsbTs').oninput = drawRoster;
    loadRoster(); stopTeamPoll(); teamTimer = setInterval(loadRoster, 6000);
  }
  function loadRoster() {
    var m = me(); if (!m || peer) return;
    Promise.all([rpc('acx_team_roster', { p_company: m.company }), rpc('acx_team_unread', { p_company: m.company, p_me: m.key })]).then(function (r) {
      var un = {}; (r[1] || []).forEach(function (x) { un[x.from_key] = x.n; });
      roster = (r[0] || []).filter(function (x) { return x.user_key !== m.key; }).map(function (x) { x.unread = un[x.user_key] || 0; return x; });
      drawRoster();
    }).catch(function (e) {
      var l = $('acxsbTl'); if (l && !peer) l.innerHTML = '<div class="sb-meta">Could not load your team.<br>' + esc(e.message) + '<br>Ask the developer to run <b>acacia_team.sql</b> in Supabase.</div>';
    });
  }
  function drawRoster() {
    var l = $('acxsbTl'); if (!l || peer) return;
    var q = ($('acxsbTs') && $('acxsbTs').value || '').toLowerCase().trim();
    var rows = roster.filter(function (x) { return !q || String(x.name || x.user_key).toLowerCase().indexOf(q) > -1; });
    rows.sort(function (a, b) { return (b.unread - a.unread) || ((a.status === 'offline') - (b.status === 'offline')) || String(a.name || a.user_key).localeCompare(String(b.name || b.user_key)); });
    l.innerHTML = rows.length ? rows.map(function (x) {
      var s = stInfo(x.status), nm = x.name || x.user_key;
      return '<button type="button" class="sb-tm" data-k="' + esc(x.user_key) + '"><div class="sb-av" style="background:' + colorFor(x.user_key) + '">' + esc(ini(nm)) + '</div>' +
        '<div style="min-width:0"><b>' + esc(nm) + '</b><div class="sb-meta"><span class="sb-dot" style="background:' + s.color + '"></span> ' + s.label + '</div></div>' +
        (x.unread ? '<span class="sb-bd">' + x.unread + '</span>' : '') + '</button>';
    }).join('') : '<div class="sb-empty">No teammates yet. People appear here after they sign in to any Acacia app.</div>';
    [].forEach.call(l.querySelectorAll('[data-k]'), function (b) {
      b.onclick = function () { var k = b.getAttribute('data-k'); openConv(roster.filter(function (x) { return x.user_key === k; })[0]); };
    });
  }
  function openConv(p) {
    var m = me(); if (!m || !p) return;
    peer = p; lastN = -1; stopTeamPoll();
    var s = stInfo(p.status), nm = p.name || p.user_key;
    titleEl.textContent = '💬 ' + nm;
    body.innerHTML =
      '<div class="sb-top" style="display:flex;align-items:center;gap:8px"><button class="sb-btn o" id="acxsbBk" type="button">←</button><div class="sb-av" style="background:' + colorFor(p.user_key) + '">' + esc(ini(nm)) + '</div>' +
      '<div><b>' + esc(nm) + '</b><div class="sb-meta"><span class="sb-dot" style="background:' + s.color + '"></span> ' + s.label + '</div></div></div>' +
      '<div class="sb-list" id="acxsbMs" style="min-height:200px"><div class="sb-meta">Loading...</div></div>' +
      '<div class="sb-foot"><input id="acxsbMi" type="text" placeholder="Type a message..." autocomplete="off" style="flex:1"><button class="sb-btn" id="acxsbMsend" type="button" style="background:#1d4ed8">Send</button></div>' +
      '<div class="sb-meta" id="acxsbMe" style="color:#dc2626;padding:0 8px 6px"></div>';
    $('acxsbBk').onclick = function () { stopTeamPoll(); team(); };
    var send = function () {
      var t = ($('acxsbMi').value || '').trim(); if (!t) return;
      $('acxsbMsend').disabled = true;
      rpc('acx_team_send', { p_company: m.company, p_from: m.key, p_from_name: m.name, p_to: p.user_key, p_body: t }).then(function () {
        $('acxsbMi').value = ''; $('acxsbMsend').disabled = false; $('acxsbMe').textContent = ''; pullThread();
      }).catch(function (e) { $('acxsbMsend').disabled = false; $('acxsbMe').textContent = 'Could not send: ' + e.message; });
    };
    $('acxsbMsend').onclick = send;
    $('acxsbMi').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } };
    pullThread(); teamTimer = setInterval(pullThread, 4000);
    setTimeout(function () { var i = $('acxsbMi'); if (i) i.focus(); }, 50);
  }
  function pullThread() {
    var m = me(); if (!m || !peer) return;
    rpc('acx_team_thread', { p_company: m.company, p_me: m.key, p_peer: peer.user_key }).then(function (rows) {
      rows = rows || []; var box = $('acxsbMs'); if (!box || rows.length === lastN) return;
      lastN = rows.length;
      box.innerHTML = rows.length ? rows.map(function (x) {
        return '<div class="sb-msg ' + (x.from_key === m.key ? 'me' : '') + '"><div class="sb-b">' + esc(x.body) + '<small>' + esc(new Date(x.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })) + '</small></div></div>';
      }).join('') : '<div class="sb-empty">Say hello 👋</div>';
      box.scrollTop = box.scrollHeight;
      rpc('acx_team_mark_read', { p_company: m.company, p_me: m.key, p_peer: peer.user_key }).catch(function () {});
    }).catch(function () {});
  }
  function bgTick() {
    var m = me(); if (!m) return;
    pushStatus();
    rpc('acx_team_unread', { p_company: m.company, p_me: m.key }).then(function (rows) {
      setBadge((rows || []).reduce(function (a, x) { return a + (x.n || 0); }, 0));
    }).catch(function () {});
  }

  /* ---------- Organization Details (Books organization profile) ---------- */
  function org() {
    titleEl.textContent = '🏢 Organization Details';
    var cid = companyId(), u = user() || {}, fb = u.companyName || u.company || '';
    body.innerHTML = '<div class="sb-list"><div class="sb-meta">Loading...</div></div>';
    var show = function (h) { if (current === 'org') body.innerHTML = '<div class="sb-list">' + h + '</div>'; };
    rpc('acx_books_read', { p_company: cid, p_keys: ['orgInfo', 'orgInfo_' + cid] }).then(function (rows) {
      var info = null;
      (rows || []).sort(function (a, b) { return new Date(b.updated_at) - new Date(a.updated_at); }).some(function (r) {
        try { var v = r.value; if (typeof v === 'string') v = JSON.parse(v); if (typeof v === 'string') v = JSON.parse(v); if (v && typeof v === 'object') { info = v; return true; } } catch (e) {}
        return false;
      });
      if (!info) return show('<div class="sb-kv"><b>Company:</b> ' + esc(fb || cid) + '</div><div class="sb-kv"><b>Company ID:</b> ' + esc(cid) + '</div><div class="sb-meta" style="margin-top:8px">No organization profile found yet. Fill it in under Organization Profile in Acacia Books.</div>');
      var F = [['Company Name', 'name'], ['PIN/Tax ID', 'pin'], ['Industry', 'industry'], ['Location', 'location'], ['Address', 'address'], ['Phone', 'phone'], ['Email', 'email'],
        ['Currency', 'currency'], ['Base Currency', 'baseCurrency'], ['Fiscal Year', 'fiscalYear'], ['Report Basis', 'reportBasis'], ['Language', 'language'], ['Time Zone', 'timeZone'],
        ['Date Format', 'dateFormat'], ['Primary Contact', 'primaryContact'], ['Primary Email', 'primaryContactEmail'], ['Company ID', 'companyId']];
      var h = ((info.logo && /^data:image\//i.test(String(info.logo))) || safeUrl(info.logo)) ? '<div style="text-align:center;margin-bottom:8px"><img src="' + esc(info.logo) + '" alt="Logo" style="width:72px;height:72px;object-fit:contain;border:1px solid #e5e7eb;border-radius:8px;background:#fff"></div>' : '';
      F.forEach(function (f) { if (info[f[1]]) h += '<div class="sb-kv"><b>' + f[0] + ':</b> ' + esc(info[f[1]]) + '</div>'; });
      if (Array.isArray(info.additionalFields) && info.additionalFields.length) {
        h += '<div class="sb-meta" style="margin:8px 0 4px;border-top:1px solid #e5e7eb;padding-top:6px"><b>Additional Information</b></div>';
        info.additionalFields.forEach(function (f) { h += '<div class="sb-kv"><b>' + esc(f.label) + ':</b> ' + esc(f.value) + '</div>'; });
      }
      show(h || '<div class="sb-meta">Organization profile is empty.</div>');
    }).catch(function (e) {
      show('<div class="sb-kv"><b>Company:</b> ' + esc(fb || cid) + '</div><div class="sb-kv"><b>Company ID:</b> ' + esc(cid) + '</div><div class="sb-meta" style="margin-top:8px">Could not load the organization profile (' + esc(e.message) + '). Ask the developer to run the latest SQL.</div>');
    });
  }

  /* ---------- Bell + Training (register): loads acacia-whatsnew.js from this folder and starts it for the logged-in user ---------- */
  (function () {
    var last = '', loading = false;
    function start() {
      var u = user(), lid = u && (u.email || u.username || u.loginId), cid = companyId();
      var key = lid && cid ? String(lid).toLowerCase() + '|' + cid : '';
      if (key === last) return; last = key;
      var b = document.getElementById('awnBell'), p = document.getElementById('awnPanel');
      if (!key) { if (b) b.style.display = 'none'; if (p) p.classList.remove('open'); return; }
      if (b) b.style.display = '';
      window.AcaciaWhatsNew.init({ loginId: lid, companyId: cid, userName: u.fullName || u.name || '', keepJoinUrl: true });
    }
    function tick() {
      if (window.AcaciaWhatsNew) return start();
      if (loading) return; loading = true; window.__awnNoAuto = true;
      var s = document.createElement('script'); s.src = 'acacia-whatsnew.js'; s.onload = start; document.head.appendChild(s);
    }
    setInterval(tick, 2000);
  })();

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
