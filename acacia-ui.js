/* Acacia Appearance - sidebar colour, sidebar text colour, font and font size.
 * Same feature as the Appearance card in the Developer site, shared by every module.
 *
 * Each site sets, BEFORE loading this file:
 *   window.ACACIA_APPEARANCE = { sidebar: '.sidebar', items: '.sidebar .nav-item' };
 * and puts <div data-acacia-appearance></div> wherever the Appearance card should show.
 * Settings are saved in localStorage ("acacia_appearance") and applied on every page load.
 * The right-hand tools bar (#acxsbBar from acacia-sidebar.js, or Plans' own #rightSidebar) follows the same
 * sidebar colour / text colour / font / font size. Override with window.ACACIA_APPEARANCE.rightbar / rightitems.
 * Anything left unset keeps the site's original look.
 */
(function () {
  var CFG = window.ACACIA_APPEARANCE || {};
  var KEY = "acacia_appearance";
  var SB = CFG.sidebar || ".sidebar";
  var IT = CFG.items || (SB + " button, " + SB + " a, " + SB + " .nav-item");
  var RB = CFG.rightbar || "#acxsbBar, #rightSidebar";
  var RBI = CFG.rightitems || "#acxsbBar button, #rightSidebar button, #rightSidebar a";
  function sel(list, suffix) { return list.split(",").map(function (x) { return x.trim() + (suffix || ""); }).join(","); }
  var PRESETS = [
    ["#0A1615", "#E7ECEB"], ["#0E2B29", "#E7ECEB"], ["#22615D", "#F1F7F6"], ["#1e3a8a", "#E8EEFF"],
    ["#4c1d95", "#F1E9FF"], ["#7f1d1d", "#FFEDED"], ["#374151", "#F3F4F6"], ["#ffffff", "#0e2b29"]
  ];
  var FONTS = [
    ["Default", [["", "Site default"]]],
    ["A", [["Aptos, 'Segoe UI', sans-serif", "Aptos"], ["Arial, Helvetica, sans-serif", "Arial"], ["'Arial Black', Gadget, sans-serif", "Arial Black"]]],
    ["B", [["Bahnschrift, 'Segoe UI', sans-serif", "Bahnschrift"], ["Baskerville, 'Baskerville Old Face', serif", "Baskerville"], ["'Book Antiqua', Palatino, serif", "Book Antiqua"]]],
    ["C", [["Calibri, Candara, sans-serif", "Calibri"], ["Cambria, 'Hoefler Text', 'Liberation Serif', Georgia, serif", "Cambria"], ["'Century Gothic', sans-serif", "Century Gothic"]]],
    ["D", [["Dubai, 'Segoe UI', sans-serif", "Dubai"]]],
    ["E", [["Ebrima, 'Segoe UI', sans-serif", "Ebrima"], ["Elephant, serif", "Elephant"], ["'Engravers MT', serif", "Engravers MT"]]],
    ["F", [["Forte, cursive", "Forte"], ["'Franklin Gothic Medium', 'Franklin Gothic', sans-serif", "Franklin Gothic"], ["'Freestyle Script', cursive", "Freestyle Script"]]],
    ["G", [["Garamond, serif", "Garamond"], ["Georgia, 'Times New Roman', serif", "Georgia"], ["'Gill Sans MT', 'Gill Sans', sans-serif", "Gill Sans MT"]]],
    ["H", [["Haettenschweiler, Impact, sans-serif", "Haettenschweiler"], ["Helvetica, Arial, sans-serif", "Helvetica"], ["'High Tower Text', Georgia, serif", "High Tower Text"]]],
    ["I", [["Impact, 'Arial Black', sans-serif", "Impact"], ["'Ink Free', cursive", "Ink Free"], ["'Inter', system-ui, sans-serif", "Inter"]]],
    ["J", [["'Javanese Text', serif", "Javanese Text"], ["Jokerman, fantasy", "Jokerman"], ["'Juice ITC', fantasy", "Juice ITC"]]],
    ["K", [["'Kristen ITC', cursive", "Kristen ITC"], ["'Kunstler Script', cursive", "Kunstler Script"]]],
    ["L", [["'Lato', system-ui, sans-serif", "Lato"], ["'Lucida Console', Monaco, monospace", "Lucida Console"], ["'Lucida Sans', 'Lucida Sans Unicode', sans-serif", "Lucida Sans"]]],
    ["M", [["'Merriweather', Georgia, serif", "Merriweather"], ["'Microsoft Sans Serif', Tahoma, sans-serif", "Microsoft Sans Serif"], ["'Montserrat', system-ui, sans-serif", "Montserrat"]]],
    ["N", [["'Noto Sans', system-ui, sans-serif", "Noto Sans"], ["'Noto Serif', Georgia, serif", "Noto Serif"], ["'Nunito', system-ui, sans-serif", "Nunito"]]],
    ["O", [["'OCR A Extended', 'OCR A Std', monospace", "OCR A Extended"], ["'Old English Text MT', fantasy", "Old English Text MT"], ["'Open Sans', system-ui, sans-serif", "Open Sans"]]],
    ["P", [["'Palatino Linotype', Palatino, serif", "Palatino Linotype"], ["'Playfair Display', Georgia, serif", "Playfair Display"], ["'Poppins', system-ui, sans-serif", "Poppins"]]],
    ["Q", [["'Quicksand', system-ui, sans-serif", "Quicksand"]]],
    ["R", [["'Roboto', system-ui, sans-serif", "Roboto"], ["'Roboto Mono', ui-monospace, 'Courier New', monospace", "Roboto Mono"], ["Rockwell, 'Courier Bold', serif", "Rockwell"]]],
    ["S", [["'Segoe UI', Roboto, sans-serif", "Segoe UI"], ["Sitka, 'Sitka Text', Georgia, serif", "Sitka"], ["Stencil, fantasy", "Stencil"]]],
    ["T", [["Tahoma, Geneva, sans-serif", "Tahoma"], ["'Times New Roman', Times, serif", "Times New Roman"], ["'Trebuchet MS', sans-serif", "Trebuchet MS"]]],
    ["V", [["Verdana, Geneva, sans-serif", "Verdana"], ["'Viner Hand ITC', cursive", "Viner Hand ITC"], ["Vivaldi, cursive", "Vivaldi"]]],
    ["W", [["'Wide Latin', fantasy", "Wide Latin"], ["Wingdings, fantasy", "Wingdings"]]],
    ["Y", [["'Yu Gothic', 'Meiryo', sans-serif", "Yu Gothic"]]]
  ];
  var SIZES = [["", "Site default"], ["0.7rem", "Extra small"], ["0.8rem", "Small"], ["1rem", "Large"], ["1.125rem", "Extra large"], ["1.25rem", "Huge"]];
  var WEBFONT_URL = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=Open+Sans:wght@400;600;700&family=Lato:wght@400;700&family=Poppins:wght@400;500;600;700&family=Montserrat:wght@400;500;600;700&family=Nunito:wght@400;600;700&family=Quicksand:wght@400;600;700&family=Merriweather:wght@400;700&family=Playfair+Display:wght@400;600;700&family=Noto+Sans:wght@400;500;600;700&family=Noto+Serif:wght@400;600;700&family=Roboto+Mono:wght@400;500&display=swap";

  function get() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }

  function loadWebFont(font) {
    if (!font || !/^'(Inter|Roboto|Open Sans|Lato|Poppins|Montserrat|Nunito|Quicksand|Merriweather|Playfair Display|Noto Sans|Noto Serif|Roboto Mono)'/.test(font)) return;
    if (document.getElementById("acap-fonts")) return;
    var l = document.createElement("link");
    l.id = "acap-fonts"; l.rel = "stylesheet"; l.href = WEBFONT_URL;
    document.head.appendChild(l);
  }

  /* ---------- apply ---------- */
  function css(a) {
    var out = [];
    var bg = a.sbBg, tx = a.sbText;
    if (bg && !tx) {
      var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(bg);
      if (m) { var L = (0.299 * parseInt(m[1], 16) + 0.587 * parseInt(m[2], 16) + 0.114 * parseInt(m[3], 16)) / 255; tx = L > 0.6 ? "#0e2b29" : "#f3f6f5"; }
    }
    if (bg) out.push(SB + "," + RB + "{background:" + bg + " !important;}");
    if (tx) {
      out.push(SB + "," + SB + " *:not(svg):not(svg *){color:" + tx + " !important;}");
      out.push(RB.split(",").map(function (x) { x = x.trim(); return x + "," + x + " *:not(svg):not(svg *):not(#acxsbBadge)"; }).join(",") + "{color:" + tx + " !important;}");
      out.push(SB + " .disabled{opacity:.5;}");
      out.push(sel(RBI) + "{background:transparent !important;}");
      out.push(sel(RBI, ":hover") + "," + sel(RBI, ".on") + "{background:color-mix(in srgb," + tx + " 18%,transparent) !important;}");
      out.push(IT + "{background:transparent !important;}");
      out.push(IT.split(",").map(function (s) { return s.trim() + ":hover"; }).join(",") + "{background:color-mix(in srgb," + tx + " 14%,transparent) !important;}");
      out.push(IT.split(",").map(function (s) { s = s.trim(); return s + ".active," + s + ".sb-active"; }).join(",") + "{background:color-mix(in srgb," + tx + " 24%,transparent) !important;}");
    } else if (bg) {
      /* background changed but text left alone: keep a readable default */
    }
    if (a.font) out.push("body,body *:not(i):not(.fa):not(svg):not(svg *){font-family:" + a.font + " !important;}");
    if (a.fs) {
      out.push("body p,body td,body th,body li,body label,body input,body select,body textarea,body button,body a,body small," + SB + " *:not(svg):not(svg *)," + RB.split(",").map(function (x) { return x.trim() + " *:not(svg):not(svg *)"; }).join(",") + "{font-size:" + a.fs + " !important;}");
    }
    return out.join("\n");
  }
  function apply() {
    var a = get();
    var st = document.getElementById("acap-style");
    if (!st) { st = document.createElement("style"); st.id = "acap-style"; (document.head || document.documentElement).appendChild(st); }
    st.textContent = css(a);
    if (a.font) loadWebFont(a.font);
    syncControls();
  }

  /* ---------- UI ---------- */
  function toHex(c) {
    var m = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(c || "");
    if (!m) return null;
    return "#" + [m[1], m[2], m[3]].map(function (n) { return ("0" + (+n).toString(16)).slice(-2); }).join("");
  }
  function siteDefaults() {
    var d = { bg: "#0a1615", text: "#e7eceb" };
    try {
      var s = document.querySelector(SB.split(",")[0]);
      if (s) {
        /* temporarily read the original look: computed values already include overrides only if set */
        var cs = getComputedStyle(s);
        d.bg = toHex(cs.backgroundColor) || d.bg;
        d.text = toHex(cs.color) || d.text;
        var it = document.querySelector(IT.split(",")[0]);
        if (it) d.text = toHex(getComputedStyle(it).color) || d.text;
      }
    } catch (e) {}
    return d;
  }
  function esc(s) { return String(s).replace(/"/g, "&quot;"); }
  /* ---------- Theme picker (Light / Dark / System Default) - same cards as Books > Settings ---------- */
  var THEMES = [
    ["light", "Light", "#f8fafc", "#2563eb"],
    ["dark", "Dark", "#111827", "#60a5fa"],
    ["system", "System Default", "#ffffff", "#6b7280"]
  ];
  function themeHTML() {
    var cur = (window.AcaciaTheme && window.AcaciaTheme.get()) || "light";
    return '<div><label class="acap-l">Theme</label><div class="acx-theme-grid">' + THEMES.map(function (t) {
      var on = t[0] === cur;
      return '<button type="button" class="acx-theme-card' + (on ? " acx-theme-active" : "") + '" data-acx-theme-choice="' + t[0] + '">' +
        '<span class="acx-theme-check" style="display:' + (on ? "block" : "none") + '">\u2713</span>' +
        '<span class="acx-theme-swatch"><span style="background:' + t[2] + '"></span><span style="background:' + t[3] + '"></span></span>' +
        '<span class="acx-theme-label">' + t[1] + '</span></button>';
    }).join("") + '</div></div>';
  }
  function cardHTML() {
    var fonts = FONTS.map(function (g) {
      return '<optgroup label="' + g[0] + '">' + g[1].map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] ? ' style="font-family:' + esc(o[0]) + '"' : "") + ">" + o[1] + "</option>"; }).join("") + "</optgroup>";
    }).join("");
    var sizes = SIZES.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("");
    var sw = PRESETS.map(function (p, i) { return '<button type="button" class="acap-sw" data-acap-preset="' + i + '" title="' + p[0] + '" style="background:' + p[0] + '"></button>'; }).join("");
    return '' +
      '<div class="acap-card">' +
      '<div class="acap-head"><h3>🎨 Appearance</h3><span class="acap-tag">Theme</span></div>' +
      '<div class="acap-body">' +
      themeHTML() +
      '<div><label class="acap-l">Sidebar colour</label><div class="acap-row"><input type="color" data-acap="sbBg"><span class="acap-v" data-acap-val="sbBg"></span></div><div class="acap-sws">' + sw + '</div></div>' +
      '<div><label class="acap-l">Sidebar text colour</label><div class="acap-row"><input type="color" data-acap="sbText"><span class="acap-v" data-acap-val="sbText"></span></div></div>' +
      '<div><label class="acap-l">Font</label><select data-acap="font">' + fonts + '</select></div>' +
      '<div><label class="acap-l">Font size</label><select data-acap="fs">' + sizes + '</select></div>' +
      '<button type="button" class="acap-reset" data-acap-reset>Reset appearance</button>' +
      '<p class="acap-note">Changes apply instantly and are remembered on this device.</p>' +
      '</div></div>';
  }
  function syncControls() {
    var a = get(), d = null;
    document.querySelectorAll("[data-acap]").forEach(function (el) {
      var k = el.getAttribute("data-acap"), v = a[k];
      if (el.type === "color") {
        if (!v) { d = d || siteDefaults(); v = k === "sbBg" ? d.bg : d.text; }
        el.value = v;
      } else { el.value = v || ""; }
    });
    document.querySelectorAll("[data-acap-val]").forEach(function (el) {
      var k = el.getAttribute("data-acap-val");
      el.textContent = a[k] || "site default";
    });
  }
  function mount() {
    document.querySelectorAll("[data-acacia-appearance]:not([data-acap-ready])").forEach(function (el) {
      el.setAttribute("data-acap-ready", "1");
      el.innerHTML = cardHTML();
    });
    syncControls();
    if (window.AcaciaTheme) window.AcaciaTheme.set(window.AcaciaTheme.get());
  }
  function setKey(k, v) {
    var a = get();
    if (v) a[k] = v; else delete a[k];
    save(a); apply();
  }

  document.addEventListener("input", function (e) {
    var el = e.target; if (!el || !el.getAttribute) return;
    var k = el.getAttribute("data-acap");
    if (k && el.type === "color") setKey(k, el.value);
  });
  document.addEventListener("change", function (e) {
    var el = e.target; if (!el || !el.getAttribute) return;
    var k = el.getAttribute("data-acap");
    if (k && el.tagName === "SELECT") setKey(k, el.value);
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-acap-preset],[data-acap-reset]") : null;
    if (!t) return;
    if (t.hasAttribute("data-acap-reset")) { try { localStorage.removeItem(KEY); } catch (x) {} apply(); return; }
    var p = PRESETS[+t.getAttribute("data-acap-preset")];
    var a = get(); a.sbBg = p[0]; a.sbText = p[1]; save(a); apply();
  });

  /* ---------- styles for the card (neutral, works on any site/theme) ---------- */
  var base = document.createElement("style");
  base.id = "acap-base";
  base.textContent =
      ".acx-theme-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;margin-top:6px}" +
      ".acx-theme-card{position:relative;text-align:left;padding:8px;border:2px solid rgba(128,128,128,.3);border-radius:10px;background:transparent;color:inherit;cursor:pointer;font:inherit;transition:box-shadow .15s,border-color .15s}" +
      ".acx-theme-card:hover{box-shadow:0 2px 8px rgba(0,0,0,.15)}" +
      ".acx-theme-card.acx-theme-active{border-color:#2563eb;box-shadow:0 0 0 2px #2563eb inset}" +
      ".acx-theme-swatch{display:flex;height:2.5rem;width:100%;border-radius:.5rem;overflow:hidden;border:1px solid rgba(0,0,0,.1)}" +
      ".acx-theme-swatch span{flex:1}.acx-theme-swatch span:last-child{flex:0 0 30%}" +
      ".acx-theme-check{position:absolute;top:6px;right:8px;font-size:13px;font-weight:700;color:#2563eb;z-index:1}" +
      ".acx-theme-label{display:block;margin-top:8px;font-size:13px;font-weight:600}" +
    ".acap-card{border:1px solid rgba(128,128,128,.28);border-radius:10px;padding:18px 20px;max-width:560px;background:transparent;color:inherit;margin-bottom:16px}" +
    ".acap-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(128,128,128,.22);padding-bottom:10px;margin-bottom:14px}" +
    ".acap-head h3{margin:0;font-size:15px;font-weight:700}" +
    ".acap-tag{font-size:11px;padding:2px 8px;border-radius:5px;background:rgba(128,128,128,.16)}" +
    ".acap-body{display:flex;flex-direction:column;gap:14px}" +
    ".acap-l{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.7;margin-bottom:5px}" +
    ".acap-row{display:flex;align-items:center;gap:10px}" +
    ".acap-row input[type=color]{width:56px;height:36px;padding:2px;border:1px solid rgba(128,128,128,.4);border-radius:6px;background:transparent;cursor:pointer}" +
    ".acap-v{font-size:12px;opacity:.65}" +
    ".acap-sws{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}" +
    ".acap-sw{width:26px;height:26px;border-radius:50%;border:2px solid rgba(128,128,128,.45);padding:0;cursor:pointer}" +
    ".acap-sw:hover{transform:scale(1.12)}" +
    ".acap-card select{width:100%;padding:8px 10px;border:1px solid rgba(128,128,128,.4);border-radius:7px;background:transparent;color:inherit;font-size:13px}" +
    ".acap-card select option,.acap-card select optgroup{color:#222;background:#fff}" +
    ".acap-reset{width:100%;padding:9px 12px;border:1px solid rgba(128,128,128,.45);border-radius:7px;background:transparent;color:inherit;font-size:13px;cursor:pointer}" +
    ".acap-reset:hover{background:rgba(128,128,128,.12)}" +
    ".acap-note{margin:0;font-size:11.5px;opacity:.6}";
  (document.head || document.documentElement).appendChild(base);

  /* ---------- boot ---------- */
  apply();
  function boot() {
    mount(); apply();
    try {
      new MutationObserver(function () {
        if (document.querySelector("[data-acacia-appearance]:not([data-acap-ready])")) mount();
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.AcaciaAppearance = { apply: apply, mount: mount, reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} apply(); } };
})();

;
/* acacia-support.js - customer-side live chat with the Acacia developer panel (Support Hub).
   Upload this file in the SAME folder as each app's index.html (Books, CRM, Sell, Expenses, Payroll, Projects).
   Defines window.acxOpenSupportPanel(). Messages are stored in Supabase (acacia_tickets / acacia_ticket_messages)
   through the acx_ticket_* functions from acacia_support_chat.sql, and appear in the panel under Support. */
(function () {
  'use strict';
  if (window.__acxSupport) return;
  window.__acxSupport = true;

  var root = null, view = 'list', current = null, timer = null, lastCount = -1, sending = false;
  var tickets = [], msgs = [];

  function cfg() {
    var A = window.AcaciaCloud || {};
    return { url: window.__SUPA_URL__ || A.URL, key: window.__SUPA_KEY__ || A.KEY };
  }
  function session() {
    var s = null;
    try { s = window.acxSession && window.acxSession(); } catch (e) {}
    if (!s || !s.companyId) return null;
    var o = s.obj || {};
    var email = String(o.email || o.username || o.user || o.login || '').trim().toLowerCase();
    return {
      companyId: String(s.companyId),
      companyName: String(o.companyName || o.company || o.companyname || ''),
      name: String(o.name || o.fullName || o.fullname || o.displayName || o.username || email || 'Customer'),
      email: email,
      app: String(window.ACX_APP || 'Books')
    };
  }
  function rpc(fn, args) {
    var c = cfg();
    if (!c.url || !c.key) return Promise.reject(new Error('Support is not connected to the cloud yet.'));
    return fetch(c.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('Request failed (' + r.status + ')'));
        return j;
      });
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ago(d) {
    var m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
    if (m < 2) return 'just now'; if (m < 90) return m + ' min ago';
    var h = Math.round(m / 60); if (h < 36) return h + ' h ago';
    return Math.round(h / 24) + ' d ago';
  }

  function css() {
    if (document.getElementById('acxsCss')) return;
    var st = document.createElement('style'); st.id = 'acxsCss';
    st.textContent =
      '#acxsRoot{position:fixed;right:18px;bottom:18px;width:370px;max-width:calc(100vw - 24px);height:540px;max-height:calc(100vh - 36px);z-index:2147483200;background:#fff;color:#111;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.28);display:flex;flex-direction:column;overflow:hidden;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid #e5e7eb}' +
      '#acxsRoot *{box-sizing:border-box}' +
      '.acxs-h{background:#22615D;color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px}' +
      '.acxs-h b{flex:1;font-size:15px}.acxs-h small{display:block;opacity:.8;font-weight:400;font-size:11px}' +
      '.acxs-h button{background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer;padding:2px 6px;border-radius:6px}' +
      '.acxs-h button:hover{background:rgba(255,255,255,.18)}' +
      '.acxs-b{flex:1;overflow:auto;padding:12px;background:#f7f7f5}' +
      '.acxs-new{width:100%;padding:11px;border:0;border-radius:10px;background:#22615D;color:#fff;font-weight:600;cursor:pointer;margin-bottom:10px}' +
      '.acxs-item{background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;margin-bottom:8px;cursor:pointer}' +
      '.acxs-item:hover{border-color:#22615D}.acxs-item .t{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.acxs-item .m{font-size:12px;color:#6b7280;margin-top:2px;display:flex;gap:8px;align-items:center}' +
      '.acxs-pill{font-size:11px;padding:1px 8px;border-radius:999px;background:#e5e7eb;color:#374151}' +
      '.acxs-pill.open{background:#dcfce7;color:#166534}.acxs-pill.reply{background:#fee2e2;color:#991b1b}' +
      '.acxs-row{display:flex;margin:6px 0}.acxs-row.me{justify-content:flex-end}' +
      '.acxs-msg{max-width:82%;padding:8px 12px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word;background:#fff;border:1px solid #e5e7eb}' +
      '.acxs-row.me .acxs-msg{background:#22615D;color:#fff;border-color:#22615D}' +
      '.acxs-msg small{display:block;font-size:10px;opacity:.65;margin-top:3px}' +
      '.acxs-empty{color:#6b7280;text-align:center;padding:22px 10px;font-size:13px}' +
      '.acxs-f{padding:10px;border-top:1px solid #e5e7eb;background:#fff;display:flex;gap:8px;align-items:flex-end}' +
      '.acxs-f textarea{flex:1;resize:none;border:1px solid #d1d5db;border-radius:10px;padding:8px 10px;font:inherit;max-height:100px;outline:none}' +
      '.acxs-f textarea:focus{border-color:#22615D}' +
      '.acxs-f button{border:0;background:#22615D;color:#fff;border-radius:10px;padding:9px 14px;font-weight:600;cursor:pointer}' +
      '.acxs-f button:disabled{opacity:.5;cursor:default}' +
      '.acxs-err{color:#b91c1c;font-size:12px;padding:6px 12px;background:#fef2f2}';
    document.head.appendChild(st);
  }

  function build() {
    css();
    if (root) root.remove();
    root = document.createElement('div'); root.id = 'acxsRoot';
    document.body.appendChild(root);
  }
  function close() {
    stopPoll();
    if (root) { root.remove(); root = null; }
  }
  function stopPoll() { if (timer) { clearInterval(timer); timer = null; } }
  function startPoll(fn, ms) { stopPoll(); timer = setInterval(fn, ms); }
  function setErr(t) {
    var e = root && root.querySelector('.acxs-err');
    if (e) { e.textContent = t || ''; e.style.display = t ? 'block' : 'none'; }
  }

  /* ---------- list view ---------- */
  function showList() {
    view = 'list'; current = null; lastCount = -1;
    var s = session();
    root.innerHTML =
      '<div class="acxs-h"><b>Acacia Support<small>Chat with the developer team</small></b><button id="acxsX" title="Close">&times;</button></div>' +
      '<div class="acxs-b" id="acxsBody"><div class="acxs-empty">Loading your conversations...</div></div><div class="acxs-err" style="display:none"></div>';
    root.querySelector('#acxsX').onclick = close;
    var load = function () {
      rpc('acx_ticket_list', { p_company: s.companyId, p_email: s.email }).then(function (rows) {
        tickets = rows || [];
        if (view !== 'list') return;
        if (!tickets.length && lastCount === -1) { lastCount = 0; return openThread(null); }
        lastCount = tickets.length; drawList();
      }).catch(function (e) {
        if (view !== 'list') return;
        var b = root.querySelector('#acxsBody');
        if (b && lastCount === -1) b.innerHTML = '<div class="acxs-empty">Could not load conversations.<br><small>' + esc(e.message) + '</small><br><br>Ask the developer to run <b>acacia_support_chat.sql</b> in Supabase.</div>';
      });
    };
    load(); startPoll(load, 8000);
  }
  function drawList() {
    var b = root.querySelector('#acxsBody'); if (!b) return;
    b.innerHTML = '<button class="acxs-new" id="acxsNew">+ New conversation</button>' +
      tickets.map(function (t) {
        var reply = t.status !== 'resolved' && t.last_sender === 'support';
        return '<div class="acxs-item" data-id="' + esc(t.id) + '"><div class="t">' + esc(t.subject || 'Support request') + '</div>' +
          '<div class="m"><span class="acxs-pill ' + (reply ? 'reply' : (t.status === 'resolved' ? '' : 'open')) + '">' +
          (reply ? 'New reply' : (t.status === 'resolved' ? 'Resolved' : 'Open')) + '</span><span>' + ago(t.updated_at) + '</span></div></div>';
      }).join('');
    b.querySelector('#acxsNew').onclick = function () { openThread(null); };
    [].forEach.call(b.querySelectorAll('.acxs-item'), function (el) {
      el.onclick = function () {
        var id = el.getAttribute('data-id');
        openThread(tickets.filter(function (t) { return String(t.id) === id; })[0]);
      };
    });
  }

  /* ---------- thread view ---------- */
  function openThread(t) {
    view = 'thread'; current = t || null; msgs = []; lastCount = -1;
    var s = session(), hasList = tickets.length > 0;
    root.innerHTML =
      '<div class="acxs-h">' + (hasList ? '<button id="acxsBack" title="Back">&larr;</button>' : '') +
      '<b>' + esc(t ? (t.subject || 'Support request') : 'New conversation') + '<small>' + esc(s.app) + ' &middot; ' + esc(s.email) + '</small></b><button id="acxsX" title="Close">&times;</button></div>' +
      '<div class="acxs-b" id="acxsBody"></div><div class="acxs-err" style="display:none"></div>' +
      '<div class="acxs-f"><textarea id="acxsIn" rows="1" placeholder="Type your message..."></textarea><button id="acxsSend">Send</button></div>';
    root.querySelector('#acxsX').onclick = close;
    var back = root.querySelector('#acxsBack'); if (back) back.onclick = showList;
    var ta = root.querySelector('#acxsIn');
    ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
    root.querySelector('#acxsSend').onclick = send;
    drawThread();
    if (t) { pull(); startPoll(pull, 4000); } else stopPoll();
    setTimeout(function () { ta.focus(); }, 50);
  }
  function drawThread() {
    var b = root && root.querySelector('#acxsBody'); if (!b) return;
    if (!msgs.length) {
      b.innerHTML = '<div class="acxs-empty">' + (current ? 'No messages yet.' : 'Hi! Tell us what you need help with and a developer will reply here.') + '</div>';
      return;
    }
    b.innerHTML = msgs.map(function (m) {
      var me = m.sender === 'customer';
      return '<div class="acxs-row ' + (me ? 'me' : '') + '"><div class="acxs-msg">' + esc(m.body) +
        '<small>' + (me ? 'You' : 'Support') + ' &middot; ' + ago(m.created_at) + '</small></div></div>';
    }).join('');
    b.scrollTop = b.scrollHeight;
  }
  function pull() {
    if (!current || view !== 'thread') return;
    var s = session(); if (!s) return;
    rpc('acx_ticket_messages', { p_ticket: current.id, p_email: s.email }).then(function (rows) {
      rows = rows || [];
      if (view !== 'thread' || rows.length === lastCount) return;
      lastCount = rows.length; msgs = rows; drawThread();
    }).catch(function () {});
  }
  function send() {
    if (sending) return;
    var ta = root.querySelector('#acxsIn'), btn = root.querySelector('#acxsSend');
    var text = (ta.value || '').trim(); if (!text) return;
    var s = session();
    if (!s || !s.email) { setErr('Please sign in again, then reopen support.'); return; }
    sending = true; btn.disabled = true; setErr('');
    var p;
    if (current) {
      p = rpc('acx_ticket_post', { p_ticket: current.id, p_email: s.email, p_body: text });
    } else {
      var subject = text.replace(/\s+/g, ' ').slice(0, 70);
      p = rpc('acx_ticket_create', {
        p_company: s.companyId, p_company_name: s.companyName, p_app: s.app,
        p_name: s.name, p_email: s.email, p_subject: subject, p_body: text
      }).then(function (id) { current = { id: id, subject: subject, status: 'open' }; });
    }
    p.then(function () {
      ta.value = ''; sending = false; btn.disabled = false;
      msgs.push({ sender: 'customer', body: text, created_at: new Date().toISOString() });
      lastCount = msgs.length; drawThread();
      var h = root.querySelector('.acxs-h b'); if (h && current) h.firstChild.nodeValue = current.subject || 'Support request';
      startPoll(pull, 4000);
    }).catch(function (e) {
      sending = false; btn.disabled = false;
      setErr('Could not send: ' + e.message);
    });
  }

  /* ---------- public entry ---------- */
  window.acxOpenSupportPanel = function () {
    var s = session();
    build();
    if (!s || !s.email) {
      root.innerHTML = '<div class="acxs-h"><b>Acacia Support</b><button id="acxsX">&times;</button></div>' +
        '<div class="acxs-b"><div class="acxs-empty">Please sign in to chat with support.</div></div>';
      root.querySelector('#acxsX').onclick = close;
      return;
    }
    showList();
  };
  window.acxCloseSupportPanel = close;
})();
