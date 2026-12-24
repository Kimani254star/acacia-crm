    // --- Initial Data & State ---
    const STAGES = [
      { id: 'Discovery', color: 'bg-sky-400', text: 'text-sky-400', border: 'border-sky-500/30', bgSoft: 'bg-sky-500/10' },
      { id: 'Qualified', color: 'bg-amber-400', text: 'text-amber-400', border: 'border-amber-500/30', bgSoft: 'bg-amber-500/10' },
      { id: 'Proposal', color: 'bg-violet-400', text: 'text-violet-400', border: 'border-violet-500/30', bgSoft: 'bg-violet-500/10' },
      { id: 'Negotiation', color: 'bg-emerald-400', text: 'text-emerald-400', border: 'border-emerald-500/30', bgSoft: 'bg-emerald-500/10' },
    ];

    const OWNERS = {
      'Joseph Mwangi': { initials: 'JM', color: 'bg-indigo-600' }
    };

    const REGISTER_PLANS = {
      starter: { label: 'Starter', monthly: 2500, yearly: 2000 },
      growth: { label: 'Growth Suite', monthly: 6500, yearly: 5200 },
      enterprise: { label: 'Enterprise', monthly: null, yearly: null },
    };

    let state = {
      activeView: 'deals',
      dashboardMenuOpen: true,
      dashboardDateRange: 'Last 30 Days',
      dashboardOwner: 'All owners',
      lastSyncedAt: 'Just now',
      settingsTab: 'limits',
      selectedRoleForLimits: 'Admin',
      fontSearchQuery: '',
      userSearchQuery: '',
      userRoleFilter: 'All roles',
      userStatusFilter: 'All statuses',
      dealTab: 'open',
      viewMode: 'board',
      searchQuery: '',
      filterOwner: 'All owners',
      filterRegion: 'All regions',
      sortBy: 'default',
      draggedDealId: null,
      deals: [],
      tasks: [],
      companies: [],
      contacts: [],
      users: [
        { id: 'u1', name: 'Joseph Mwangi', initials: 'JM', color: 'bg-indigo-600', email: '', role: 'Admin', status: 'Active' }
      ],
      roleLimits: {
        'Admin': { maxDeals: 500, maxContacts: 5000, maxCompanies: 1000, storageGB: 250, monthlyEmails: 50000, dailyApi: 10000, allowExport: true },
        'Manager': { maxDeals: 200, maxContacts: 2000, maxCompanies: 500, storageGB: 100, monthlyEmails: 20000, dailyApi: 5000, allowExport: true },
        'Sales Rep': { maxDeals: 75, maxContacts: 750, maxCompanies: 200, storageGB: 25, monthlyEmails: 5000, dailyApi: 1500, allowExport: false },
        'Viewer': { maxDeals: 10, maxContacts: 100, maxCompanies: 50, storageGB: 5, monthlyEmails: 0, dailyApi: 250, allowExport: false },
      },
      preferences: {
        themeMode: 'dark',
        accentKey: 'indigo',
        density: 'comfortable',
        fontFamily: 'Inter',
        fontSize: 18,
        currency: 'USD',
      },
      moduleConfig: {
        dashboard: { label: 'Dashboard', enabled: true, defaultView: 'executive', autoRefresh: true, showKPIs: true, desc: 'Executive overview, sales analytics, team leaderboard, and forecast.' },
        deals: { label: 'Deals', enabled: true, defaultView: 'board', allowDragDrop: true, showProbability: true, desc: 'Manage sales pipeline with Kanban board and List views.' },
        companies: { label: 'Companies', enabled: true, defaultView: 'table', showARR: true, autoLinkDeals: true, desc: 'Client organizations, accounts, and ARR tracking.' },
        contacts: { label: 'Contacts', enabled: true, defaultView: 'table', requireEmail: true, showLastContacted: true, desc: 'Key stakeholders, decision makers, and email records.' },
        tasks: { label: 'Tasks', enabled: true, defaultView: 'list', showPriority: true, defaultDue: 'Today', desc: 'Follow-ups, reminders, and deal action items.' },
        inbox: { label: 'Inbox', enabled: true, defaultView: 'split', autoSync: true, desc: 'Unified email and message conversations.' },
        calendar: { label: 'Calendar', enabled: true, defaultView: 'month', showDeals: true, desc: 'Meetings, demos, and expected close dates.' },
        sequences: { label: 'Email sequences', enabled: true, defaultView: 'list', trackOpens: true, desc: 'Automated outbound email campaigns.' },
        proposals: { label: 'Proposals', enabled: true, defaultView: 'list', requireApproval: false, desc: 'Sales proposals and pricing tiers.' },
        contracts: { label: 'Contracts', enabled: true, defaultView: 'list', eSignEnabled: true, desc: 'MSAs, SOWs, and contract status.' },
        invoices: { label: 'Invoices', enabled: true, defaultView: 'list', autoRemind: true, desc: 'Billing, invoices, and payment tracking.' },
        payments: { label: 'Payments', enabled: true, defaultView: 'list', currency: 'USD', desc: 'Received payments and revenue ledger.' },
        services: { label: 'Services', enabled: true, defaultView: 'list', catalogMode: 'grid', desc: 'Service offerings and retainer packages.' },
        forecast: { label: 'Forecast', enabled: true, defaultView: 'chart', weightedOnly: true, desc: 'Weighted pipeline and 90-day revenue projections.' },
        reports: { label: 'Reports', enabled: true, defaultView: 'cards', allowExport: true, desc: 'Custom sales and performance reports.' },
        activity: { label: 'Activity', enabled: true, defaultView: 'feed', showSystemLogs: true, desc: 'Workspace audit trail and deal updates.' },
      },
      activities: [],
    };

    let activeCharts = [];
    function destroyActiveCharts() {
      activeCharts.forEach(c => { try { c.destroy(); } catch (e) {} });
      activeCharts = [];
    }

    function logActivity(text, sub, icon = 'activity', color = 'bg-indigo-500/15 text-indigo-400') {
      state.activities.unshift({ id: 'a' + Date.now(), text, sub, time: 'Just now', icon, color });
      if (state.activities.length > 20) state.activities.pop();
    }

    function toggleDashboardSubmenu() {
      state.dashboardMenuOpen = !state.dashboardMenuOpen;
      const menu = document.getElementById('dashboardSubmenu');
      const chev = document.getElementById('dashboardChevron');
      if (menu) menu.classList.toggle('hidden', !state.dashboardMenuOpen);
      if (chev) chev.style.transform = state.dashboardMenuOpen ? 'rotate(0deg)' : 'rotate(-90deg)';
    }

    function getChartPalette() {
      const rootStyle = getComputedStyle(document.documentElement);
      const isLight = document.documentElement.classList.contains('theme-light');
      const accent = (rootStyle.getPropertyValue('--accent') || '#6366f1').trim();
      return {
        isLight,
        accent,
        text: isLight ? '#475569' : '#94a3b8',
        heading: isLight ? '#0f172a' : '#f8fafc',
        grid: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.08)',
        surface: isLight ? '#ffffff' : '#121318',
      };
    }

    function getDashboardDeals() {
      let list = rangedDeals();
      if (state.dashboardOwner !== 'All owners') {
        list = list.filter(d => d.owner === state.dashboardOwner);
      }
      return list;
    }

    function getDateRangeMultiplier() { return 1; }

    const ACCENTS = {
      indigo: { label: 'Indigo', main: '#6366f1', hover: '#7c3aed', soft: 'rgba(99, 102, 241, 0.16)', swatch: 'from-indigo-500 to-violet-600' },
      emerald: { label: 'Emerald', main: '#10b981', hover: '#059669', soft: 'rgba(16, 185, 129, 0.16)', swatch: 'from-emerald-500 to-teal-600' },
      blue: { label: 'Blue', main: '#3b82f6', hover: '#2563eb', soft: 'rgba(59, 130, 246, 0.16)', swatch: 'from-blue-500 to-sky-600' },
      rose: { label: 'Rose', main: '#f43f5e', hover: '#e11d48', soft: 'rgba(244, 63, 94, 0.16)', swatch: 'from-rose-500 to-pink-600' },
      amber: { label: 'Amber', main: '#f59e0b', hover: '#d97706', soft: 'rgba(245, 158, 11, 0.16)', swatch: 'from-amber-500 to-orange-600' },
      cyan: { label: 'Cyan', main: '#06b6d4', hover: '#0891b2', soft: 'rgba(6, 182, 212, 0.16)', swatch: 'from-cyan-500 to-teal-500' },
    };

    const CURRENCIES = {
      USD: { label: 'US Dollar', symbol: '$', rate: 1, decimals: 0 },
      EUR: { label: 'Euro', symbol: '€', rate: 0.92, decimals: 0 },
      GBP: { label: 'British Pound', symbol: '£', rate: 0.79, decimals: 0 },
      KES: { label: 'Kenyan Shilling', symbol: 'KSh ', rate: 129, decimals: 0 },
      NGN: { label: 'Nigerian Naira', symbol: '₦', rate: 1550, decimals: 0 },
      ZAR: { label: 'South African Rand', symbol: 'R ', rate: 18.2, decimals: 0 },
      CAD: { label: 'Canadian Dollar', symbol: 'CA$', rate: 1.38, decimals: 0 },
      AUD: { label: 'Australian Dollar', symbol: 'A$', rate: 1.52, decimals: 0 },
      JPY: { label: 'Japanese Yen', symbol: '¥', rate: 153, decimals: 0 },
      INR: { label: 'Indian Rupee', symbol: '₹', rate: 84, decimals: 0 },
    };

    const FONT_GROUPS = [
      { letter: 'A', fonts: ['Aptos', 'Arial', 'Arial Black'] },
      { letter: 'B', fonts: ['Bahnschrift', 'Baskerville', 'Book Antiqua'] },
      { letter: 'C', fonts: ['Calibri', 'Cambria', 'Century Gothic'] },
      { letter: 'D', fonts: ['Dubai'] },
      { letter: 'E', fonts: ['Ebrima', 'Elephant', 'Engravers MT'] },
      { letter: 'F', fonts: ['Forte', 'Franklin Gothic', 'Freestyle Script'] },
      { letter: 'G', fonts: ['Garamond', 'Georgia', 'Gill Sans MT'] },
      { letter: 'H', fonts: ['Haettenschweiler', 'Helvetica', 'High Tower Text'] },
      { letter: 'I', fonts: ['Impact', 'Ink Free', 'Inter'] },
      { letter: 'J', fonts: ['Javanese Text', 'Jokerman', 'Juice ITC'] },
      { letter: 'K', fonts: ['Kristen ITC', 'Kunstler Script'] },
      { letter: 'L', fonts: ['Lato', 'Lucida Console', 'Lucida Sans'] },
      { letter: 'M', fonts: ['Merriweather', 'Microsoft Sans Serif', 'Montserrat'] },
      { letter: 'N', fonts: ['Noto Sans', 'Noto Serif', 'Nunito'] },
      { letter: 'O', fonts: ['OCR A Extended', 'Old English Text MT', 'Open Sans'] },
      { letter: 'P', fonts: ['Palatino Linotype', 'Playfair Display', 'Poppins'] },
      { letter: 'Q', fonts: ['Quicksand'] },
      { letter: 'R', fonts: ['Roboto', 'Roboto Mono', 'Rockwell'] },
      { letter: 'S', fonts: ['Segoe UI', 'Sitka', 'Stencil'] },
      { letter: 'T', fonts: ['Tahoma', 'Times New Roman', 'Trebuchet MS'] },
      { letter: 'V', fonts: ['Verdana', 'Viner Hand ITC', 'Vivaldi'] },
      { letter: 'W', fonts: ['Wide Latin', 'Wingdings'] },
      { letter: 'Y', fonts: ['Yu Gothic'] },
    ];

    function loadPersistedSettings() {
      try {
        const savedPrefs = localStorage.getItem('acacia_preferences');
        if (savedPrefs) state.preferences = { ...state.preferences, ...JSON.parse(savedPrefs) };
        if (!localStorage.getItem('acacia_font_v3')) { if ((state.preferences.fontSize || 0) < 18) state.preferences.fontSize = 18; localStorage.setItem('acacia_font_v3', '1'); }
        const savedLimits = localStorage.getItem('acacia_role_limits');
        if (savedLimits) state.roleLimits = { ...state.roleLimits, ...JSON.parse(savedLimits) };
        const savedUsers = null; try { const u = JSON.parse(localStorage.getItem('acacia_users') || '[]').filter(x => !/@acacia\.studio$/.test(x.email)); if (u.length) state.users = u; } catch (e) {}
        if (savedUsers) state.users = JSON.parse(savedUsers);
        const savedModules = localStorage.getItem('acacia_module_config');
        if (savedModules) {
          const parsed = JSON.parse(savedModules);
          Object.keys(state.moduleConfig).forEach(k => {
            if (parsed[k]) state.moduleConfig[k] = { ...state.moduleConfig[k], ...parsed[k] };
          });
        }
      } catch (e) {
        console.warn('Could not load saved settings', e);
      }
      applyPreferences();
      applyModuleConfigToSidebar();
    }

    function savePersistedSettings() {
      try {
        localStorage.setItem('acacia_preferences', JSON.stringify(state.preferences));
        localStorage.setItem('acacia_role_limits', JSON.stringify(state.roleLimits));
        localStorage.setItem('acacia_users', JSON.stringify(state.users));
        localStorage.setItem('acacia_module_config', JSON.stringify(state.moduleConfig));
      } catch (e) {
        console.warn('Could not save settings', e);
      }
    }

    function applyModuleConfigToSidebar() {
      Object.entries(state.moduleConfig).forEach(([key, cfg]) => {
        if (key === 'dashboard') {
          const dashBtn = document.querySelector('button[onclick="toggleDashboardSubmenu()"]');
          const dashWrap = dashBtn ? dashBtn.parentElement : null;
          if (dashWrap) dashWrap.classList.toggle('hidden', !cfg.enabled);
          return;
        }
        const navBtn = document.querySelector(`.nav-item[data-nav="${key}"]`);
        if (navBtn) {
          navBtn.classList.toggle('hidden', !cfg.enabled);
          const labelSpan = navBtn.querySelector('span.flex.items-center');
          if (labelSpan && cfg.label) {
            const textNodes = Array.from(labelSpan.childNodes).filter(n => n.nodeType === Node.TEXT_NODE);
            if (textNodes.length > 0) textNodes[textNodes.length - 1].nodeValue = ' ' + cfg.label;
          } else if (cfg.label) {
            const textNodes = Array.from(navBtn.childNodes).filter(n => n.nodeType === Node.TEXT_NODE);
            if (textNodes.length > 0) textNodes[textNodes.length - 1].nodeValue = ' ' + cfg.label;
          }
        }
      });
    }

    function applyPreferences() {
      const root = document.documentElement;
      const { themeMode, accentKey, density, fontFamily, fontSize } = state.preferences;

      root.classList.remove('theme-light', 'theme-oled', 'dark');
      let effectiveMode = themeMode;
      if (themeMode === 'system') {
        effectiveMode = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      }
      if (effectiveMode === 'light') {
        root.classList.add('theme-light');
      } else if (effectiveMode === 'oled') {
        root.classList.add('dark', 'theme-oled');
      } else {
        root.classList.add('dark');
      }

      const accent = ACCENTS[accentKey] || ACCENTS.indigo;
      root.style.setProperty('--accent', accent.main);
      root.style.setProperty('--accent-hover', accent.hover);
      root.style.setProperty('--accent-soft', accent.soft);

      root.style.setProperty('--app-font', `"${fontFamily}", Inter, system-ui, -apple-system, sans-serif`);
      root.style.setProperty('--app-font-size', `${fontSize}px`);

      try {
        const landingIframe = document.getElementById('landingIframe');
        if (landingIframe && landingIframe.contentDocument && landingIframe.contentDocument.body) {
          landingIframe.contentDocument.body.style.fontSize = `${fontSize}px`;
          landingIframe.contentDocument.body.style.fontFamily = `"${fontFamily}", Inter, system-ui, -apple-system, sans-serif`;
        }
      } catch (e) {}

      document.body.classList.toggle('density-compact', density === 'compact');
    }

    function resetAllSettings() {
      state.preferences = {
        themeMode: 'dark',
        accentKey: 'indigo',
        density: 'comfortable',
        fontFamily: 'Inter',
        fontSize: 18,
        currency: 'USD',
      };
      state.roleLimits = {
        'Admin': { maxDeals: 500, maxContacts: 5000, maxCompanies: 1000, storageGB: 250, monthlyEmails: 50000, dailyApi: 10000, allowExport: true },
        'Manager': { maxDeals: 200, maxContacts: 2000, maxCompanies: 500, storageGB: 100, monthlyEmails: 20000, dailyApi: 5000, allowExport: true },
        'Sales Rep': { maxDeals: 75, maxContacts: 750, maxCompanies: 200, storageGB: 25, monthlyEmails: 5000, dailyApi: 1500, allowExport: false },
        'Viewer': { maxDeals: 10, maxContacts: 100, maxCompanies: 50, storageGB: 5, monthlyEmails: 0, dailyApi: 250, allowExport: false },
      };
      savePersistedSettings();
      applyPreferences();
      renderSettingsView();
      showToast('Settings reset to Acacia CRM defaults', 'info');
    }

    // --- Helper Functions ---
    function formatCurrency(val) {
      const code = state.preferences.currency || 'USD';
      const cur = CURRENCIES[code] || CURRENCIES.USD;
      const converted = Number(val) * cur.rate;
      return cur.symbol + converted.toLocaleString('en-US', {
        minimumFractionDigits: cur.decimals,
        maximumFractionDigits: cur.decimals,
      });
    }

    function setCurrency(code) {
      if (!CURRENCIES[code]) return;
      state.preferences.currency = code;
      savePersistedSettings();
      if (state.activeView === 'deals') renderDealsView();
      else if (state.activeView === 'settings') renderSettingsView();
      else if (state.activeView.startsWith('dashboard-')) renderDashboardView(state.activeView.replace('dashboard-', ''));
      showToast(`Currency switched to ${code} (${CURRENCIES[code].label})`, 'info');
    }

    function formatDateShort(dateStr) {
      if (!dateStr) return '—';
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    function showToast(msg, type = 'success') {
      const container = document.getElementById('toastContainer');
      const el = document.createElement('div');
      const icon = type === 'success' ? 'check-circle-2' : type === 'info' ? 'info' : 'trash-2';
      const iconColor = type === 'success' ? 'text-emerald-400' : type === 'info' ? 'text-indigo-400' : 'text-rose-400';
      el.className = 'toast-enter pointer-events-auto flex items-center gap-2.5 bg-elevated border border-border text-slate-100 text-xs px-3.5 py-2.5 rounded-xl shadow-2xl';
      el.innerHTML = `<i data-lucide="${icon}" class="w-4 h-4 ${iconColor} shrink-0"></i><span>${msg}</span>`;
      container.appendChild(el);
      lucide.createIcons();
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        el.style.transition = 'all 0.2s ease';
        setTimeout(() => el.remove(), 220);
      }, 2800);
    }

    function toggleMobileSidebar(open) {
      const sidebar = document.getElementById('sidebar');
      const overlay = document.getElementById('mobileOverlay');
      if (open) {
        sidebar.classList.remove('-translate-x-full');
        overlay.classList.remove('hidden');
      } else {
        sidebar.classList.add('-translate-x-full');
        overlay.classList.add('hidden');
      }
    }

    function handleGlobalSearch(val) {
      state.searchQuery = val;
      if (state.activeView === 'deals') {
        renderDealsView();
      }
    }

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const search = document.getElementById('sidebarSearch');
        if (search) search.focus();
      }
      if (e.key === 'Escape') {
        closeNewDealModal();
        closeDealDrawer();
        closeInviteUserModal();
      }
    });

    function openNewDealModal() {
      const m = document.getElementById('newDealModal');
      if (!m) return;
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    function closeNewDealModal() {
      const m = document.getElementById('newDealModal');
      if (!m) return;
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

    function closeDealDrawer() {
      const d = document.getElementById('dealDrawer');
      if (!d) return;
      d.classList.add('hidden');
      d.classList.remove('flex');
    }

    function handleCreateDeal(e) {
      e.preventDefault();
      const title = document.getElementById('dealTitleInput').value.trim();
      const company = document.getElementById('dealCompanyInput').value.trim();
      const value = Number(document.getElementById('dealValueInput').value) || 10000;
      const stage = document.getElementById('dealStageInput').value;
      const prob = Number(document.getElementById('dealProbInput').value) || 35;
      const owner = document.getElementById('dealOwnerInput').value;
      const region = document.getElementById('dealRegionInput').value;
      const closeDate = document.getElementById('dealCloseInput').value;
      const extra = { source: document.getElementById('dealSourceInput').value.trim(), competitor: document.getElementById('dealCompetitorInput').value.trim(), nextStep: document.getElementById('dealNextInput').value.trim() };
      state.deals.unshift({ ...extra,
        id: 'd' + Date.now(),
        title,
        company,
        value,
        stage,
        prob,
        closeDate,
        owner,
        region,
        favorite: false,
        status: 'open',
        notes: 'Newly created deal.',
        colorIdx: state.deals.length % 6,
      });
      logActivity(`New deal created: ${title}`, `${formatCurrency(value)} · ${company}`, 'plus-circle', 'bg-sky-500/15 text-sky-400');
      document.getElementById('newDealForm').reset();
      closeNewDealModal();
      renderDealsView();
      showToast(`Created deal "${title}"`, 'success');
    }

    function getFilteredDeals() {
      let list = rangedDeals();
      if (state.dealTab === 'open') list = list.filter(d => d.status === 'open');
      if (state.dealTab === 'closed') list = list.filter(d => d.status === 'closed');
      if (state.dealTab === 'favorites') list = list.filter(d => d.favorite);

      if (state.searchQuery.trim()) {
        const q = state.searchQuery.toLowerCase();
        list = list.filter(d =>
          d.title.toLowerCase().includes(q) ||
          d.company.toLowerCase().includes(q) ||
          d.owner.toLowerCase().includes(q)
        );
      }
      if (state.filterOwner !== 'All owners') list = list.filter(d => d.owner === state.filterOwner);
      if (state.filterRegion !== 'All regions') list = list.filter(d => d.region === state.filterRegion);

      if (state.sortBy === 'high') list.sort((a, b) => b.value - a.value);
      if (state.sortBy === 'low') list.sort((a, b) => a.value - b.value);
      if (state.sortBy === 'prob') list.sort((a, b) => b.prob - a.prob);

      return list;
    }

    function updateNavBadges() {
      const openCount = state.deals.filter(d => d.status === 'open').length;
      const navDeals = document.getElementById('navDealsBadge');
      if (navDeals) navDeals.textContent = openCount;

      const navTask = document.getElementById('navTaskBadge');
      if (navTask) navTask.textContent = state.tasks.filter(t => !t.done).length;
    }

    function switchView(viewName) {
      document.getElementById('rangeBar').classList.toggle('hidden', !/^(dashboard|overview|deals|tasks|reports|payments)/.test(viewName));
      state.activeView = viewName;
      toggleMobileSidebar(false);
      document.querySelectorAll('.nav-item').forEach(btn => {
        const isActive = btn.dataset.nav === viewName;
        if (isActive) {
          btn.classList.add('bg-elevated', 'text-white', 'border', 'border-border/80', 'shadow-sm');
          btn.classList.remove('text-slate-400');
          const ic = btn.querySelector('svg');
          if (ic) ic.classList.add('text-indigo-400');
        } else {
          btn.classList.remove('bg-elevated', 'text-white', 'border', 'border-border/80', 'shadow-sm');
          btn.classList.add('text-slate-400');
          const ic = btn.querySelector('svg');
          if (ic) ic.classList.remove('text-indigo-400');
        }
      });

      if (viewName === 'proposals') renderProposalsView();
      else if (viewName === 'contracts') renderContractsView();
      else if (viewName === 'payments') renderPaymentsView();
      else if (viewName === 'services') renderServicesView();
      else if (viewName === 'reports') renderReportsView();
      else if (viewName === 'customer') renderCustomerView();
      else if (viewName === 'leads') { renderLeadsView(); bkBanner('quotes'); }
      else if (viewName === 'deals') { renderDealsView(); bkBanner('orders'); }
      else if (viewName === 'invoices') renderInvoicesView();
      else if (viewName === 'pipeline') renderPipelineView();
      else if (viewName === 'calls') renderActivityView('Call');
      else if (viewName === 'meetings') renderActivityView('Meeting');
      else if (viewName === 'analytics') renderDashboardView('analytics');
      else if (viewName === 'users') renderUsersView();
      else if (viewName === 'myday') renderMyDay();
      else if (viewName === 'leads') renderLeadsView();
      else if (viewName === 'deals') renderDealsView();
      else if (viewName === 'overview' || viewName === 'dashboard-executive') renderDashboardView('executive');
      else if (viewName === 'dashboard-analytics') renderDashboardView('analytics');
      else if (viewName === 'dashboard-team') renderDashboardView('team');
      else if (viewName === 'dashboard-forecast') renderDashboardView('forecast');
      else if (viewName === 'companies') renderCompaniesView();
      else if (viewName === 'contacts') renderContactsView();
      else if (viewName === 'tasks') renderTasksView();
      else if (viewName === 'settings') renderSettingsView();
      else renderPlaceholderView(viewName);
    }

    // --- GLOBAL DATE FILTER ---
    let FY_START_MONTH = Number(localStorage.getItem('acacia_studio_fy') || 6); // set in Settings > General
    const range = { from: '', to: '' };
    const isoDay = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

    function rangeFor(name) {
      const t = new Date(), y = t.getFullYear(), m = t.getMonth(), d = t.getDate();
      const D = (a, b, c) => new Date(a, b, c);
      const q = m - m % 3, fy = m >= FY_START_MONTH ? y : y - 1, mon = d - (t.getDay() + 6) % 7;
      const r = {
        'This financial year': [D(fy, FY_START_MONTH, 1), D(fy + 1, FY_START_MONTH, 0)],
        'Last financial year': [D(fy - 1, FY_START_MONTH, 1), D(fy, FY_START_MONTH, 0)],
        'Year to date': [D(y, 0, 1), t],
        'This month': [D(y, m, 1), D(y, m + 1, 0)],
        'Last month': [D(y, m - 1, 1), D(y, m, 0)],
        'This quarter': [D(y, q, 1), D(y, q + 3, 0)],
        'Last quarter': [D(y, q - 3, 1), D(y, q, 0)],
        'Last 30 days': [D(y, m, d - 29), t],
        'Last 90 days': [D(y, m, d - 89), t],
        'Last 12 months': [D(y - 1, m, d + 1), t],
        'This week': [D(y, m, mon), D(y, m, mon + 6)],
        'Today': [t, t]
      }[name];
      return r ? r.map(isoDay) : ['', ''];
    }
    function inRange(day) { return (!range.from || day >= range.from) && (!range.to || day <= range.to); }
    function rangedDeals() { return state.deals.filter(d => inRange(d.closeDate)); }
    function taskDay(due) {
      const t = new Date();
      if (/^\d{4}-\d{2}-\d{2}/.test(String(due))) return String(due).slice(0, 10);
      if (due === 'Today') return isoDay(t);
      if (due === 'Tomorrow') { t.setDate(t.getDate() + 1); return isoDay(t); }
      const x = new Date(due + ' ' + t.getFullYear());
      return isNaN(x) ? isoDay(t) : isoDay(x);
    }
    function rangedTasks() { return state.tasks.filter(t => inRange(taskDay(t.due))); }
    function applyRange() {
      document.getElementById('rangeFrom').value = range.from;
      document.getElementById('rangeTo').value = range.to;
      switchView(state.activeView);
    }
    function setRange(name) {
      if (name === 'Custom range…') return document.getElementById('rangeFrom').focus();
      [range.from, range.to] = rangeFor(name);
      applyRange();
    }
    function setCustomRange() {
      range.from = document.getElementById('rangeFrom').value;
      range.to = document.getElementById('rangeTo').value;
      document.getElementById('rangeSelect').value = 'Custom range…';
      applyRange();
    }

    // --- LEADS, MY DAY, SAVING ---
    const SAVE_KEYS = ['deals', 'tasks', 'leads', 'companies', 'contacts', 'activities', 'notes', 'webinars', 'audit', 'trash', 'proposals', 'contracts'];
    state.proposals = state.proposals || []; state.contracts = state.contracts || [];
    state.audit = state.audit || []; state.trash = state.trash || [];
    state.notes = state.notes || []; state.webinars = state.webinars || [];
    state.leads = state.leads || [];
    state.activities = state.activities || [];
    try { const s = JSON.parse(localStorage.getItem('acacia_studio_data') || '{}'); SAVE_KEYS.forEach(k => { if (Array.isArray(s[k])) state[k] = s[k]; }); } catch (e) {}
    function saveStudio() { try { localStorage.setItem('acacia_studio_data', JSON.stringify(Object.fromEntries(SAVE_KEYS.map(k => [k, state[k]])))); } catch (e) {} }
    setInterval(() => { auditScan(); saveStudio(); }, 2000);
    window.addEventListener('pagehide', saveStudio);
    const h = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const CARD = 'bg-surface border border-border rounded-xl p-4';
    const FIELD = 'bg-canvas border border-border rounded-lg px-3 py-2 text-xs';

    function addLead() {
      const v = id => document.getElementById(id).value.trim();
      if (!v('ldName') || !v('ldCompany')) return document.getElementById('ldName').focus();
      if (!confirmDup('leads', { name: v('ldName'), company: v('ldCompany'), phone: v('ldPhone'), email: v('ldEmail') }, 'lead')) return;
      state.leads.unshift({ id: 'l' + Date.now(), name: v('ldName'), company: v('ldCompany'), phone: v('ldPhone'), email: v('ldEmail'), value: Math.max(0, Number(v('ldValue')) || 0), followUp: v('ldFollow'), status: 'New' });
      saveStudio(); renderLeadsView();
    }
    function setLead(id, status) { const l = state.leads.find(x => x.id === id); if (l) { l.status = status; saveStudio(); renderLeadsView(); } }
    function convertLead(id) {
      const l = state.leads.find(x => x.id === id);
      if (!l || l.status === 'Converted') return;
      state.deals.unshift({ id: 'd' + Date.now(), title: l.company + ' opportunity', company: l.company, value: l.value, stage: 'Discovery', prob: 25, closeDate: isoDay(new Date(Date.now() + 30 * 864e5)), owner: 'Joseph Mwangi', region: 'Africa', favorite: false, status: 'open', notes: l.name + ' ' + l.phone, colorIdx: 0 });
      l.status = 'Converted'; saveStudio(); updateNavBadges(); renderLeadsView();
    }
    function renderLeadsView() {
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <h1 class="text-2xl font-semibold">Leads</h1>
        <div class="${CARD} flex flex-wrap gap-2">
          <input id="ldName" class="${FIELD}" placeholder="Contact name"><input id="ldCompany" class="${FIELD}" placeholder="Company"><input id="ldPhone" class="${FIELD}" placeholder="Phone"><input id="ldEmail" type="email" class="${FIELD}" placeholder="Email">
          <input id="ldValue" type="number" min="0" class="${FIELD}" placeholder="Value (USD)"><input id="ldFollow" type="date" aria-label="Follow-up date" class="${FIELD}">
          <button class="${FIELD}" onclick="addLead()">+ Add lead</button></div>
        ${state.leads.map(l => `<div class="${CARD} flex flex-wrap items-center justify-between gap-2 text-xs">
          <div><b>${h(l.name)}</b> · ${h(l.company)}<div class="text-slate-400">${h(l.phone)} ${h(l.email)} · ${formatCurrency(l.value)} · follow up ${h(l.followUp || 'not set')}${l.source && l.source !== 'Manual Entry' ? ' · ' + h(l.source) : ''}</div></div>
          ${l.status === 'Converted' ? '<span>Converted</span>' : `<div class="flex gap-2"><select class="${FIELD}" aria-label="Status" onchange="setLead('${h(l.id)}', this.value)">${['New', 'Contacted', 'Qualified', 'Lost'].map(o => `<option ${o === l.status ? 'selected' : ''}>${o}</option>`).join('')}</select><button class="${FIELD}" onclick="convertLead('${h(l.id)}')">Convert to deal</button></div>`}</div>`).join('') || '<p class="text-xs text-slate-400">No leads yet. Add your first one above.</p>'}
      </div>`;
    }
    function doneTask(id) { const t = state.tasks.find(x => x.id === id); if (t) { t.done = true; saveStudio(); updateNavBadges(); renderMyDay(); } }
    function renderMyDay() {
      const today = isoDay(new Date()), week = isoDay(new Date(Date.now() + 7 * 864e5));
      const tasks = state.tasks.filter(t => !t.done && taskDay(t.due) <= today);
      const leads = state.leads.filter(l => l.followUp && l.followUp <= today && !['Converted', 'Lost'].includes(l.status));
      const deals = state.deals.filter(d => d.status === 'open' && d.closeDate <= week);
      const block = (title, rows, empty) => `<div class="${CARD}"><b class="text-sm">${title} (${rows.length})</b>${rows.map(r => `<div class="flex justify-between gap-2 py-2 border-b border-border text-xs">${r}</div>`).join('') || `<p class="text-xs text-slate-400 mt-2">${empty}</p>`}</div>`;
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"><h1 class="text-2xl font-semibold">My Day</h1>
        ${block('Tasks due', tasks.map(t => `<label><input type="checkbox" onchange="doneTask('${h(t.id)}')"> ${h(t.title)}</label><span>${h(t.due)}</span>`), 'Nothing due.')}
        ${block('Leads to follow up', leads.map(l => `<span>${h(l.name)} · ${h(l.company)}</span><span>${h(l.phone)}</span>`), 'No follow-ups due.')}
        ${block('Deals closing within 7 days or overdue', deals.map(d => `<span>${h(d.title)}</span><span>${formatCurrency(d.value)} · ${h(d.closeDate)}</span>`), 'None.')}</div>`;
    }
    setTimeout(() => { updateNavBadges(); switchView(state.activeView); }, 0);

    // --- PIPELINE, CALLS, MEETINGS, USERS ---
    function renderPipelineView() {
      const open = state.deals.filter(d => d.status === 'open');
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-auto p-4 sm:p-6"><h1 class="text-2xl font-semibold mb-4">Pipeline</h1>
        <div class="flex gap-4 items-start">${STAGES.map(st => { const l = open.filter(d => d.stage === st.id); return `<div class="${CARD} min-w-[240px] flex-1"><div class="flex justify-between text-sm mb-1"><b class="${st.text}">${h(st.id)}</b><span>${l.length}</span></div><div class="text-[11px] text-slate-400 mb-3">${formatCurrency(l.reduce((t, d) => t + d.value, 0))}</div>
          ${l.map(d => `<div class="border border-border rounded-lg p-2 mb-2 text-xs"><b>${h(d.title)}</b><div class="text-slate-400">${h(d.company)} · ${formatCurrency(d.value)}</div>
          <select aria-label="Move to stage" class="${FIELD} mt-1 w-full" onchange="moveDeal('${h(d.id)}', this.value)">${STAGES.map(o => `<option ${o.id === d.stage ? 'selected' : ''}>${h(o.id)}</option>`).join('')}</select>
          <details class="mt-1"><summary class="cursor-pointer text-slate-400">Details</summary>${[['source', 'Source'], ['competitor', 'Competitor'], ['nextStep', 'Next step']].map(f => `<input aria-label="${f[1]}" placeholder="${f[1]}" class="${FIELD} mt-1 w-full" value="${h(d[f[0]] || '')}" onchange="setDealField('${h(d.id)}', '${f[0]}', this.value)">`).join('')}</details></div>`).join('') || '<p class="text-[11px] text-slate-400">No deals.</p>'}</div>`; }).join('')}</div></div>`;
    }
    function setDealField(id, k, v) { const d = state.deals.find(x => x.id === id); if (d && ['source', 'competitor', 'nextStep'].includes(k)) { d[k] = v.trim(); saveStudio(); } }
    function moveDeal(id, stage) { const d = state.deals.find(x => x.id === id); if (d) { d.stage = stage; saveStudio(); renderPipelineView(); } }

    function addActivity(kind) {
      const v = id => document.getElementById(id).value.trim();
      if (!v('acTitle')) return document.getElementById('acTitle').focus();
      state.activities.unshift({ id: 'a' + Date.now(), kind, title: v('acTitle'), with: v('acWith'), date: v('acDate'), notes: v('acNotes'), done: false });
      saveStudio(); renderActivityView(kind);
    }
    function toggleActivity(id, kind) { const a = state.activities.find(x => x.id === id); if (a) { a.done = !a.done; saveStudio(); renderActivityView(kind); } }
    function renderActivityView(kind) {
      const list = state.activities.filter(a => a.kind === kind), word = kind === 'Call' ? 'call' : 'meeting';
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"><h1 class="text-2xl font-semibold">${kind}s</h1>
        <div class="${CARD} flex flex-wrap gap-2"><input id="acTitle" class="${FIELD}" placeholder="Subject"><input id="acWith" class="${FIELD}" placeholder="With (person or company)"><input id="acDate" type="datetime-local" aria-label="When" class="${FIELD}"><input id="acNotes" class="${FIELD}" placeholder="Notes"><button class="${FIELD}" onclick="addActivity('${kind}')">+ Log ${word}</button></div>
        ${list.map(a => `<div class="${CARD} flex items-center justify-between gap-2 text-xs ${a.done ? 'opacity-60' : ''}"><div><b>${h(a.title)}</b> · ${h(a.with)}<div class="text-slate-400">${h(a.date.replace('T', ' '))} ${h(a.notes)}</div></div><button class="${FIELD}" onclick="toggleActivity('${h(a.id)}', '${kind}')">${a.done ? 'Reopen' : 'Mark done'}</button></div>`).join('') || `<p class="text-xs text-slate-400">No ${word}s logged yet.</p>`}</div>`;
    }

    function saveUsers() { try { localStorage.setItem('acacia_users', JSON.stringify(state.users)); } catch (e) {} }
    function addUser() {
      const n = document.getElementById('usName').value.trim(), e = document.getElementById('usEmail').value.trim();
      if (!n || !e) return document.getElementById('usName').focus();
      state.users.push({ id: 'u' + Date.now(), name: n, initials: n.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase(), color: 'bg-emerald-600', email: e, role: document.getElementById('usRole').value, status: 'Active' });
      saveUsers(); renderUsersView();
    }
    function setUser(id, key, val) { const u = state.users.find(x => x.id === id); if (u) { u[key] = val; saveUsers(); renderUsersView(); } }
    function renderUsersView() {
      const roles = ['Admin', 'Manager', 'Sales rep', 'Viewer'];
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"><h1 class="text-2xl font-semibold">Users &amp; Roles</h1>
        <div class="${CARD} flex flex-wrap gap-2"><input id="usName" class="${FIELD}" placeholder="Full name"><input id="usEmail" type="email" class="${FIELD}" placeholder="Email"><select id="usRole" class="${FIELD}" aria-label="Role">${roles.map(r => `<option>${r}</option>`).join('')}</select><button class="${FIELD}" onclick="addUser()">+ Add user</button></div>
        ${state.users.map(u => `<div class="${CARD} flex flex-wrap items-center justify-between gap-2 text-xs"><div><b>${h(u.name)}</b><div class="text-slate-400">${h(u.email) || 'no email'}</div></div>
          <div class="flex gap-2"><select class="${FIELD}" aria-label="Role" onchange="setUser('${h(u.id)}', 'role', this.value)">${roles.map(r => `<option ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select>
          <select class="${FIELD}" aria-label="Status" onchange="setUser('${h(u.id)}', 'status', this.value)">${['Active', 'Inactive'].map(r => `<option ${r === u.status ? 'selected' : ''}>${r}</option>`).join('')}</select></div></div>`).join('')}
        <p class="text-[11px] text-slate-400">Roles are saved in this browser as a list. They do not yet control who can sign in or see data.</p></div>`;
    }

    // --- RIGHT SIDEBAR (as in the CRM) ---
    const RS_CSS = `#rsBar{position:fixed;right:0;top:0;bottom:0;width:10rem;z-index:50;display:flex;flex-direction:column;gap:8px;padding:4px;overflow-y:auto;background:#000;color:#fff}
      #rsBar button,#rsBar a{display:flex;align-items:center;gap:6px;min-height:28px;padding:4px;border:0;border-radius:4px;background:transparent;color:#fff;font-size:.875rem;text-align:left;cursor:pointer;text-decoration:none;transition:all .3s}
      #rsBar button:hover,#rsBar a:hover,#rsBar button.on{background:#facc15;color:#000}#rsBar .sep{height:1px;background:rgba(255,255,255,.25);flex:none}
      #rsPanel{position:fixed;top:5rem;right:11rem;width:20rem;max-width:calc(100vw - 12rem);max-height:calc(100vh - 7rem);z-index:51;display:none;flex-direction:column;overflow:hidden;background:#fff;color:#0f172a;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 25px 50px -12px rgba(0,0,0,.4);font-size:.875rem}
      #rsPanel.open{display:flex}#rsHead{padding:12px;color:#fff;font-weight:700;display:flex;justify-content:space-between}#rsHead button{color:#fff}
      #rsBody{padding:12px;overflow-y:auto;display:grid;gap:8px}#rsBody input,#rsBody textarea{font-size:.875rem;width:100%;padding:6px 8px;border:1px solid #d1d5db;border-radius:6px;color:#0f172a;background:#fff;font:inherit}
      .rs-card{border:1px solid #e5e7eb;border-radius:8px;padding:8px}.rs-meta{color:#6b7280;font-size:.6875rem}.rs-btn{padding:6px 12px;border-radius:6px;color:#fff;font-weight:700}
      #appShell{width:calc(100% - 10rem)}#rsBar{padding-top:.5rem;padding-bottom:1rem}@media(max-width:700px){#rsBar{width:48px}#rsBar .rs-l{display:none}#appShell{width:calc(100% - 48px)}#rsPanel{right:56px;max-width:calc(100vw - 64px)}}`;
    const RS_TOOLS = [['notes', '📔', 'Acacia Notebook', '#9333ea'], ['webinar', '🎥', 'Webinars', '#e11d48'], ['team', '💬', 'Team Status', '#1d4ed8'], ['meet', '📹', 'Acacia Meet', '', 'https://acacia-meet.vercel.app/'], ['support', '🎧', 'Support Hub', '#334155'], ['org', '🏢', 'Organization Details', '#047857'], ['-'],
      ['gdocs', '📄', 'Google Docs', '', 'https://docs.google.com/'], ['gsheets', '📊', 'Google Sheets', '', 'https://sheets.google.com/'], ['gphotos', '🖼️', 'Google Photos', '', 'https://photos.google.com/'], ['gcal', '📅', 'Google Calendar', '', 'https://calendar.google.com/']];
    let rsCurrent = null;
    const safeLink = u => /^https?:\/\//i.test(u);
    function buildRightBar() {
      const st = document.createElement('style'); st.textContent = RS_CSS; document.head.appendChild(st);
      const bar = document.createElement('aside'); bar.id = 'rsBar'; bar.setAttribute('aria-label', 'Workspace tools');
      bar.innerHTML = RS_TOOLS.map(t => t[0] === '-' ? '<div class="sep"></div>' : t[4]
        ? `<a href="${t[4]}" target="_blank" rel="noopener noreferrer" title="${t[2]}"><span>${t[1]}</span><span class="rs-l">${t[2]}</span></a>`
        : `<button type="button" data-t="${t[0]}" title="${t[2]}"><span>${t[1]}</span><span class="rs-l">${t[2]}</span></button>`).join('');
      const panel = document.createElement('div'); panel.id = 'rsPanel';
      panel.innerHTML = '<div id="rsHead"><span id="rsTitle"></span><button type="button" aria-label="Close" onclick="rsOpen(null)">✕</button></div><div id="rsBody"></div>';
      document.body.append(bar, panel);
      bar.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) rsOpen(b.dataset.t); });
    }
    function rsOpen(t) {
      if (t === rsCurrent) t = null;
      rsCurrent = t;
      document.getElementById('rsPanel').classList.toggle('open', !!t);
      document.querySelectorAll('#rsBar button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
      if (!t) return;
      const tool = RS_TOOLS.find(x => x[0] === t);
      document.getElementById('rsHead').style.background = tool[3];
      document.getElementById('rsTitle').textContent = tool[1] + ' ' + tool[2];
      rsPaint();
    }
    function rsPaint() {
      const body = document.getElementById('rsBody'), t = rsCurrent;
      if (t === 'notes') body.innerHTML = `<input id="ntTitle" placeholder="Title"><textarea id="ntBody" rows="3" placeholder="Write a note"></textarea><button class="rs-btn" style="background:#9333ea" onclick="addNote()">Save note</button>` +
        (state.notes.map(n => `<div class="rs-card"><button style="float:right" aria-label="Delete note" onclick="delNote('${h(n.id)}')">✕</button><b>${h(n.title)}</b><div class="rs-meta">${h(n.at)}</div><div style="white-space:pre-wrap">${h(n.body)}</div></div>`).join('') || '<div class="rs-meta">No notes yet.</div>');
      if (t === 'webinar') body.innerHTML = `<input id="wbTitle" placeholder="Webinar session title"><input id="wbDate" type="datetime-local" aria-label="Date and time"><input id="wbLink" placeholder="Meeting URL link"><button class="rs-btn" style="background:#e11d48" onclick="addWebinar()">Add session</button>` +
        (state.webinars.slice().sort((a, b) => a.date.localeCompare(b.date)).map(w => `<div class="rs-card"><button style="float:right" aria-label="Delete session" onclick="delWebinar('${h(w.id)}')">✕</button><b>${h(w.title)}</b><div class="rs-meta">${h(w.date.replace('T', ' '))}</div>${safeLink(w.link) ? `<a style="color:#1d4ed8" target="_blank" rel="noopener noreferrer" href="${h(w.link)}">Join webinar</a>` : ''}</div>`).join('') || '<div class="rs-meta">No sessions scheduled.</div>');
      if (t === 'team') body.innerHTML = state.users.map(u => `<div class="rs-card"><b>${h(u.name)}</b><input aria-label="Status for ${h(u.name)}" placeholder="What are you working on?" value="${h(u.mood || '')}" onchange="setMood('${h(u.id)}', this.value)"></div>`).join('') + '<div class="rs-meta">Saved in this browser only. Live team chat is not connected in Studio.</div>';
      if (t === 'support') body.innerHTML = '<div class="rs-meta">Support chat is not connected in Studio yet. In the CRM it talks to your support team through Supabase.</div>';
      if (t === 'org') {
        let o = {}; try { o = JSON.parse(localStorage.getItem('acacia_studio_org') || '{}'); } catch (e) {}
        if (!o.name) o.name = 'JM Developer Limited';
        body.innerHTML = [['Company name', 'name'], ['PIN / Tax ID', 'pin'], ['Industry', 'industry'], ['Location', 'location'], ['Address', 'address'], ['Phone', 'phone'], ['Email', 'email'], ['Currency', 'currency'], ['Fiscal year', 'fiscalYear'], ['Primary contact', 'contact']].map(f => `<label>${f[0]}<input data-org="${f[1]}" value="${h(o[f[1]] || '')}"></label>`).join('') + '<button class="rs-btn" style="background:#047857" onclick="saveOrg()">Save details</button><span id="orgSaved" class="rs-meta"></span>';
      }
    }
    function addNote() { const t = document.getElementById('ntTitle').value.trim(), b = document.getElementById('ntBody').value.trim(); if (!t && !b) return document.getElementById('ntTitle').focus(); state.notes.unshift({ id: 'n' + Date.now(), title: t || 'Untitled', body: b, at: new Date().toLocaleString() }); saveStudio(); rsPaint(); }
    function delNote(id) { state.notes = state.notes.filter(n => n.id !== id); saveStudio(); rsPaint(); }
    function addWebinar() {
      const t = document.getElementById('wbTitle').value.trim(), d = document.getElementById('wbDate').value, l = document.getElementById('wbLink').value.trim();
      if (!t || !d || !l) return alert('Please fill in the title, date and link.');
      if (!safeLink(l)) return alert('The link must start with http:// or https://');
      state.webinars.push({ id: 'w' + Date.now(), title: t, date: d, link: l }); saveStudio(); rsPaint();
    }
    function delWebinar(id) { state.webinars = state.webinars.filter(w => w.id !== id); saveStudio(); rsPaint(); }
    function setMood(id, v) { const u = state.users.find(x => x.id === id); if (u) { u.mood = v.slice(0, 80); saveUsers(); } }
    function saveOrg() {
      const o = {}; document.querySelectorAll('[data-org]').forEach(i => { o[i.dataset.org] = i.value.trim(); });
      try { localStorage.setItem('acacia_studio_org', JSON.stringify(o)); } catch (e) {}
      document.getElementById('orgSaved').textContent = ' Saved';
    }
    buildRightBar();

    // --- SETTINGS: GENERAL + DATA MANAGEMENT (from the CRM) ---
    function renderSettingsGeneral() {
      const num = (id, label, note, val, extra = '') => `<label class="${CARD} grid gap-1 text-xs"><b>${label}</b><span class="text-slate-400">${note}</span><input id="${id}" type="number" min="0" ${extra} value="${val}" class="${FIELD} w-full"></label>`;
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const g = JSON.parse(localStorage.getItem('acacia_studio_general') || '{}');
      return `<div class="grid gap-4 md:grid-cols-2 w-full">
        ${num('gnTarget', 'Quarterly sales target (USD)', 'Drives the target gauge and the monthly goal line on the dashboard.', QUARTER_TARGET)}
        ${num('gnTax', 'Tax rate (%)', 'Default tax on quotes and proposals.', g.tax ?? 16, 'max="100" step="0.1"')}
        ${num('gnValid', 'Quote validity (days)', 'How long a quote stays valid.', g.valid ?? 30, 'max="365"')}
        <label class="${CARD} grid gap-1 text-xs"><b>Financial year starts in</b><span class="text-slate-400">Used by the date filter periods.</span><select id="gnFy" class="${FIELD} w-full">${months.map((m, i) => `<option value="${i}" ${i === FY_START_MONTH ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
        <div class="flex items-center gap-3 md:col-span-2"><button class="${FIELD}" onclick="saveGeneral()">Save settings</button><span id="gnSaved" class="text-xs text-slate-400"></span></div></div>`;
    }
    function saveGeneral() {
      const n = id => Math.max(0, Number(document.getElementById(id).value) || 0);
      QUARTER_TARGET = n('gnTarget') || QUARTER_TARGET; FY_START_MONTH = Math.min(11, n('gnFy'));
      try {
        localStorage.setItem('acacia_studio_target', QUARTER_TARGET); localStorage.setItem('acacia_studio_fy', FY_START_MONTH);
        localStorage.setItem('acacia_studio_general', JSON.stringify({ tax: Math.min(100, n('gnTax')), valid: Math.min(365, n('gnValid')) }));
      } catch (e) {}
      document.getElementById('gnSaved').textContent = 'Saved';
    }
    const CSV_SETS = [['deals', 'Deals'], ['leads', 'Leads'], ['companies', 'Companies'], ['contacts', 'Contacts'], ['tasks', 'Tasks'], ['activities', 'Calls & meetings'], ['notes', 'Notes'], ['webinars', 'Webinars']];
    function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); }
    function exportSet(key) {
      const rows = state[key] || [], cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
      const q = v => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      download('acacia-' + key + '.csv', [cols.join(',')].concat(rows.map(r => cols.map(c => q(r[c])).join(','))).join('\n'), 'text/csv');
    }
    function backupAll() { download('acacia-studio-backup.json', JSON.stringify(Object.fromEntries(SAVE_KEYS.map(k => [k, state[k]])), null, 2), 'application/json'); }
    function restoreAll(input) {
      const f = input.files[0]; if (!f) return;
      f.text().then(t => {
        let d; try { d = JSON.parse(t); } catch (e) { return alert('That file is not a valid backup.'); }
        const keys = SAVE_KEYS.filter(k => Array.isArray(d[k]));
        if (!keys.length) return alert('That file has no Studio data.');
        if (!confirm('Replace the current ' + keys.join(', ') + ' with the backup?')) return;
        keys.forEach(k => { state[k] = d[k]; }); saveStudio(); updateNavBadges(); renderSettingsView();
      });
    }
    function clearAll() {
      if (!confirm('Permanently delete all deals, leads, companies, contacts, tasks, calls, meetings, notes and webinars?' + (cloudConfigOrNull() ? ' Records deleted here are also deleted from your CRM (large deletes are skipped for safety).' : ''))) return;
      if (prompt('Type DELETE to confirm') !== 'DELETE') return;
      SAVE_KEYS.forEach(k => { state[k] = []; }); saveStudio(); updateNavBadges(); renderSettingsView();
    }
    function renderSettingsData() {
      const row = (t, d, body) => `<div class="${CARD} flex flex-wrap items-center justify-between gap-3 text-xs"><div><b>${t}</b><div class="text-slate-400">${d}</div></div><div class="flex flex-wrap gap-2">${body}</div></div>`;
      return `<div class="grid gap-4 w-full">
        ${row('Export to CSV', 'Download any list as a spreadsheet file.', CSV_SETS.map(c => `<button class="${FIELD}" onclick="exportSet('${c[0]}')">${c[1]}</button>`).join(''))}
        ${row('Import from CSV', 'Add leads, contacts or companies. Needs a header row (name, company, email, phone…). Duplicates are skipped.', `<select id="impKind" aria-label="Type" class="${FIELD}"><option value="leads">Leads</option><option value="contacts">Contacts</option><option value="companies">Companies</option></select><input type="file" accept=".csv,text/csv" aria-label="CSV file" class="${FIELD}" onchange="importCsv(this)">`)}
        ${row('Full backup', 'Download every record as one JSON file.', `<button class="${FIELD}" onclick="backupAll()">Backup</button>`)}
        ${row('Restore backup', 'Replace current data with a backup file.', `<input type="file" accept=".json,application/json" aria-label="Backup file" class="${FIELD}" onchange="restoreAll(this)">`)}
        ${row('Clear all data', 'Permanently delete every record in this browser.', `<button class="${FIELD} text-rose-400" onclick="clearAll()">Clear all</button>`)}</div>`;
    }

    // --- CLOUD SYNC (same Supabase project and tables as the CRM) ---
    const SB_URL = 'https://xglsampckermarjpczdf.supabase.co/rest/v1/', SB_ANON = 'sb_publishable_x-dPR7pzhvJgag9soW0I8w_yfKTmi6A';
    const CLOUD_KEY = 'acacia_studio_cloud';
    let cloudMsg = '', cloudBusy = false;
    const cloudCfg = () => { try { return JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null'); } catch (e) { return null; } };
    const cloudSave = c => { try { c ? localStorage.setItem(CLOUD_KEY, JSON.stringify(c)) : localStorage.removeItem(CLOUD_KEY); } catch (e) {} };
    const cloudHeaders = c => ({ apikey: SB_ANON, Authorization: 'Bearer ' + SB_ANON, 'Content-Type': 'application/json', ...(c && c.session ? { 'x-acx-session': c.session } : {}) });
    const CLOUD_KEYS = ['notes', 'webinars', 'proposals', 'contracts'];
    const localBlob = () => JSON.stringify(Object.fromEntries(CLOUD_KEYS.map(k => [k, state[k]])));
    async function why(r) { try { const t = await r.clone().text(); const j = JSON.parse(t); return ' ' + (j.message || j.hint || j.details || t).slice(0, 160); } catch (e) { return ''; } }
    function cloudStatus(msg) { console.log('[Studio cloud]', msg); cloudMsg = msg; const e = document.getElementById('cloudStatus'); if (e) e.textContent = msg; }

    async function cloudConnect() {
      const v = id => document.getElementById(id).value.trim();
      const email = v('clEmail').toLowerCase(), companyRaw = v('clCompany'), company = companyRaw.toLowerCase(), pass = document.getElementById('clPass').value;
      if (!email || !pass) return cloudStatus('Enter your email and password.');
      cloudStatus('Connecting…');
      try {
        const r = await fetch(SB_URL + 'rpc/acx_login', { method: 'POST', headers: cloudHeaders(), body: JSON.stringify({ p_email: email, p_password: pass, p_company: companyRaw || null }) });
        document.getElementById('clPass').value = '';
        if (r.status === 404) return cloudStatus('The login function is missing on the server.');
        if (!r.ok) return cloudStatus('Could not sign in (' + r.status + ').' + await why(r));
        let rows = await r.json(); rows = Array.isArray(rows) ? rows : [];
        if (!rows.length) return cloudStatus('Wrong email, company or password.');
        let row = rows.find(x => company && [String((x.data || {}).companyName || '').toLowerCase(), String(x.company_id || '').toLowerCase()].includes(company));
        if (!row && rows.length === 1) row = rows[0];
        if (!row) return cloudStatus('This login has several companies. Enter the company name.');
        if (!/^[0-9a-f]{64}$/.test(String(row.session || ''))) return cloudStatus('The server did not return a session.');
        const mine = ['deals', 'leads', 'companies', 'contacts', 'tasks', 'activities'].reduce((t, k) => t + state[k].filter(x => !x.crm).length, 0);
        if (mine && !confirm(mine + ' records made in Studio will be added to your CRM. Continue?')) return cloudStatus('Not connected.');
        cloudSave({ companyId: row.company_id, company: (row.data || {}).companyName || row.company_id, email, session: row.session, ts: '', base: '' });
        await syncAll(true); renderSettingsView();
      } catch (e) { cloudStatus('Could not reach the cloud: ' + (e && e.message || e)); }
    }
    async function cloudDisconnect() {
      const c = cloudConfigOrNull();
      if (c) { try { await fetch(SB_URL + 'rpc/acx_logout', { method: 'POST', headers: cloudHeaders(), body: JSON.stringify({ p_token: c.session }) }); } catch (e) {} }
      cloudSave(null); cloudStatus('Disconnected. Your data stays in this browser.'); renderSettingsView();
    }
    const cloudConfigOrNull = () => { const c = cloudCfg(); return c && c.companyId && c.session ? c : null; };
    const unionById = (a, b) => { const m = new Map(); (b || []).forEach(x => m.set(x && x.id, x)); (a || []).forEach(x => m.set(x && x.id, x)); return [...m.values()]; };

    async function cloudSync(force) {
      const c = cloudConfigOrNull(); if (!c) { if (force) cloudStatus('Not connected. Sign in first.'); return; } if (cloudBusy) return;
      cloudBusy = true;
      const q = 'acacia_app_data?key=eq.data&company_id=eq.' + encodeURIComponent(c.companyId) + '&app=eq.Studio';
      try {
        for (let n = 0; n < 3; n++) {
          const local = localBlob();
          const g = await fetch(SB_URL + q + '&select=value,updated_at', { headers: cloudHeaders(c) });
          if (g.status === 401 || g.status === 403) { cloudSave({ ...c, session: '' }); return cloudStatus('Session ended. Sign in again.'); }
          if (!g.ok) return cloudStatus('Could not read cloud data (' + g.status + ').' + await why(g));
          const row = (await g.json())[0];
          let toPush = null, prev = row ? row.updated_at : null;
          if (!row) toPush = local;
          else if (row.updated_at === c.ts) { if (local !== c.base) toPush = local; }
          else {
            let remote = {}; try { remote = JSON.parse(typeof row.value === 'string' ? row.value : JSON.stringify(row.value)); } catch (e) {}
            const dirty = local !== c.base;
            CLOUD_KEYS.forEach(k => { if (Array.isArray(remote[k])) state[k] = dirty ? unionById(state[k], remote[k]) : remote[k]; });
            saveStudio();
            const ae = document.activeElement;
            if (!ae || !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { updateNavBadges(); switchView(state.activeView); }
            if (dirty) toPush = localBlob(); else { c.ts = row.updated_at; c.base = localBlob(); cloudSave(c); }
          }
          if (!toPush) return cloudStatus('Synced ' + new Date().toLocaleTimeString() + ' · ' + c.company);
          const now = new Date().toISOString();
          const w = prev
            ? await fetch(SB_URL + q + '&updated_at=eq.' + encodeURIComponent(prev), { method: 'PATCH', headers: { ...cloudHeaders(c), Prefer: 'return=representation' }, body: JSON.stringify({ value: toPush, updated_at: now }) })
            : await fetch(SB_URL + 'acacia_app_data', { method: 'POST', headers: { ...cloudHeaders(c), Prefer: 'return=representation' }, body: JSON.stringify({ company_id: c.companyId, app: 'Studio', key: 'data', value: toPush, updated_at: now }) });
          if (w.status === 409) continue;
          if (!w.ok) return cloudStatus('Could not save to the cloud (' + w.status + ').' + await why(w));
          const j = await w.json();
          if (!j[0]) continue;
          c.ts = j[0].updated_at; c.base = toPush; cloudSave(c);
          return cloudStatus('Synced ' + new Date().toLocaleTimeString() + ' · ' + c.company);
        }
      } catch (e) { cloudStatus('Could not reach the cloud: ' + (e && e.message || e)); }
      finally { cloudBusy = false; }
    }
    // --- TWO-WAY SYNC WITH THE CRM'S OWN DATA ---
    const KES = () => (CURRENCIES.KES || { rate: 129 }).rate;
    const STAGE_IN = { Qualification: 'Discovery', 'Needs Analysis': 'Qualified', 'Value Proposition': 'Qualified', Proposal: 'Proposal', Negotiation: 'Negotiation' };
    const STAGE_OUT = { Discovery: 'Qualification', Qualified: 'Needs Analysis', Proposal: 'Proposal', Negotiation: 'Negotiation' };
    const nameOf = (list, id) => ((list || []).find(x => x.id === id) || {});
    const near = (a, b) => Math.abs(a - b) < 1;
    function crmToStudio(db) {
      const acc = db.accounts || [];
      return {
        deals: (db.deals || []).map(d => ({ id: d.id, title: d.name, company: nameOf(acc, d.account).name || '', value: (Number(d.amount) || 0) / KES(), stage: STAGE_IN[d.stage] || 'Negotiation', prob: Number(d.probability) || 0, closeDate: d.closing || d.created || '', owner: d.owner || '', region: nameOf(acc, d.account).country || '', favorite: false, status: d.stage === 'Closed Won' ? 'closed' : d.stage === 'Closed Lost' ? 'lost' : 'open', notes: d.description || '', source: d.source || '', competitor: d.competitor || '', nextStep: d.nextStep || '', colorIdx: 0, crm: true })),
        leads: (db.leads || []).map(l => ({ id: l.id, name: l.name || '', company: l.company || '', phone: l.phone || '', email: l.email || '', value: 0, followUp: l.followUp || '', status: l.status || 'New', source: l.source || '', crm: true })),
        companies: acc.map(a => ({ id: a.id, name: a.name || '', industry: a.industry || '', owner: a.owner || '', region: a.country || a.address || '', status: a.status || 'Active', crm: true })),
        contacts: (db.contacts || []).map(c => ({ id: c.id, name: ((c.first || '') + ' ' + (c.last || '')).trim(), company: nameOf(acc, c.account).name || '', email: c.email || '', role: c.title || '', phone: c.phone || '', mobile: c.mobile || '', last: '', crm: true })),
        tasks: (db.activities || []).filter(a => a.kind === 'Task').map(a => ({ id: a.id, title: a.title || '', due: a.due || '', priority: a.priority || 'Medium', dealId: /deal/i.test(a.relatedType || '') ? a.related : '', done: !!a.done, deal: 'General', crm: true })),
        activities: (db.activities || []).filter(a => a.kind === 'Call' || a.kind === 'Meeting').map(a => ({ id: a.id, kind: a.kind, title: a.title || '', with: '', date: a.due || '', notes: '', done: !!a.done, crm: true }))
      };
    }
    function mkAcc(db, name, ctx) {
      name = String(name || '').trim(); if (!name) return '';
      db.accounts = db.accounts || [];
      let a = db.accounts.find(x => String(x.name || '').trim().toLowerCase() === name.toLowerCase());
      if (!a) { a = { id: 'acc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, industry: '', owner: '', type: 'Prospect', status: 'Active', created: today() }; db.accounts.push(a); ctx.n++; }
      return a.id;
    }
    function patchDeal(r, d, db, ctx) {
      const o = { ...r }; o.name = d.title;
      const amt = Math.round(d.value * KES()); if (!near(amt, Number(r.amount) || 0)) o.amount = amt;
      if (d.status === 'closed') { if (r.stage !== 'Closed Won') o.stage = 'Closed Won'; }
      else if (d.status === 'lost') { if (r.stage !== 'Closed Lost') o.stage = 'Closed Lost'; }
      else if (STAGE_IN[r.stage] !== d.stage || /^Closed/.test(r.stage)) o.stage = STAGE_OUT[d.stage] || r.stage;
      if (d.prob !== (Number(r.probability) || 0)) o.probability = d.prob;
      if (d.closeDate && d.closeDate !== (r.closing || r.created || '')) o.closing = d.closeDate;
      if (d.company && d.company !== (nameOf(db.accounts, r.account).name || '')) o.account = mkAcc(db, d.company, ctx);
      ['source', 'competitor', 'nextStep'].forEach(k => { if ((d[k] || '') !== (r[k] || '')) o[k] = d[k] || ''; });
      return o;
    }
    const today = () => isoDay(new Date());
    const newRaw = {
      deals: (d, db, ctx) => ({ id: d.id, name: d.title, account: mkAcc(db, d.company, ctx), contact: '', owner: d.owner || '', amount: Math.round(d.value * KES()), probability: d.prob, closing: d.closeDate || '', stage: d.status === 'closed' ? 'Closed Won' : d.status === 'lost' ? 'Closed Lost' : (STAGE_OUT[d.stage] || 'Qualification'), type: 'New Business', source: d.source || '', competitor: d.competitor || '', nextStep: d.nextStep || '', description: d.notes || '', created: today() }),
      leads: l => ({ id: l.id, name: l.name, company: l.company, phone: l.phone, email: l.email || '', status: l.status || 'New', owner: '', source: l.source || 'Manual Entry', followUp: l.followUp, created: today() }),
      companies: a => ({ id: a.id, name: a.name, industry: a.industry, owner: a.owner, country: a.region, type: 'Prospect', status: a.status || 'Active', created: today() }),
      contacts: (c, db, ctx) => ({ id: c.id, first: c.name.split(' ')[0] || '', last: c.name.split(' ').slice(1).join(' '), title: c.role, account: mkAcc(db, c.company, ctx), email: c.email, phone: c.phone || '', mobile: c.mobile || '', owner: '', source: 'Manual Entry' }),
      tasks: t => ({ id: t.id, kind: 'Task', title: t.title, related: t.dealId || '', relatedType: t.dealId ? 'deal' : '', priority: t.priority || 'Medium', due: taskDay(t.due), owner: '', done: !!t.done }),
      activities: a => ({ id: a.id, kind: a.kind, title: a.title, related: '', relatedType: '', due: (a.date || '').slice(0, 10) || today(), owner: '', done: !!a.done })
    };
    const BELONGS = { deals: () => true, leads: () => true, companies: () => true, contacts: () => true, tasks: x => x.kind === 'Task', activities: x => x.kind === 'Call' || x.kind === 'Meeting' };
    const CRM_ARR = { deals: 'deals', leads: 'leads', companies: 'accounts', contacts: 'contacts', tasks: 'activities', activities: 'activities' };
    function applyStudioToCrm(db, c) {
      const ctx = { n: 0 }, warn = []; let changed = 0;
      const known = c.known || {};
      const upd = (arr, rec, fn) => { const i = arr.findIndex(x => x.id === rec.id); if (i < 0) return; const n = fn(arr[i]); if (JSON.stringify(n) !== JSON.stringify(arr[i])) { arr[i] = n; changed++; } };
      Object.keys(CRM_ARR).forEach(k => {
        const arr = db[CRM_ARR[k]] = db[CRM_ARR[k]] || [];
        // 1. deletes made in Studio (never more than half at once)
        const have = new Set(state[k].map(x => x.id));
        let gone = (known[k] || []).filter(id => !have.has(id) && arr.some(x => x.id === id && BELONGS[k](x)));
        if (k === 'companies') gone = gone.filter(id => !(db.deals || []).some(d => d.account === id) && !(db.contacts || []).some(x => x.account === id));
        if (gone.length >= 5 && gone.length > (known[k] || []).length / 2) { warn.push('Skipped deleting ' + gone.length + ' ' + k + ' (too many at once)'); gone = []; }
        gone.forEach(id => { const i = arr.findIndex(x => x.id === id); if (i >= 0) { arr.splice(i, 1); changed++; } });
        // 2. edits and new records
        state[k].forEach(rec => {
          if (rec.crm) {
            if (k === 'deals') upd(arr, rec, r => patchDeal(r, rec, db, ctx));
            else if (k === 'leads') upd(arr, rec, r => ({ ...r, name: rec.name, company: rec.company, phone: rec.phone, email: rec.email || '', status: rec.status, ...(rec.followUp ? { followUp: rec.followUp } : {}) }));
            else if (k === 'companies') upd(arr, rec, r => ({ ...r, name: rec.name, industry: rec.industry, status: rec.status, ...(rec.owner !== (r.owner || '') ? { owner: rec.owner } : {}), ...(rec.region !== (r.country || r.address || '') ? { country: rec.region } : {}) }));
            else if (k === 'contacts') upd(arr, rec, r => {
              const was = ((r.first || '') + ' ' + (r.last || '')).trim(), o = { ...r, email: rec.email, title: rec.role };
              if ((rec.phone || '') !== (r.phone || '')) o.phone = rec.phone || '';
              if ((rec.mobile || '') !== (r.mobile || '')) o.mobile = rec.mobile || '';
              if (rec.name !== was) { o.first = rec.name.split(' ')[0] || ''; o.last = rec.name.split(' ').slice(1).join(' '); }
              if (rec.company !== (nameOf(db.accounts, r.account).name || '')) o.account = mkAcc(db, rec.company, ctx);
              return o;
            });
            else if (k === 'tasks') upd(arr, rec, r => ({ ...r, title: rec.title, done: !!rec.done, ...(rec.due && taskDay(rec.due) !== r.due ? { due: taskDay(rec.due) } : {}), ...((rec.priority || 'Medium') !== (r.priority || 'Medium') ? { priority: rec.priority } : {}), ...((rec.dealId || '') !== (/deal/i.test(r.relatedType || '') ? r.related : '') ? { related: rec.dealId || '', relatedType: rec.dealId ? 'deal' : '' } : {}) }));
            else if (k === 'activities') upd(arr, rec, r => ({ ...r, title: rec.title, done: !!rec.done }));
          } else if (!arr.some(x => x.id === rec.id)) { arr.push(newRaw[k](rec, db, ctx)); changed++; }
        });
      });
      return { changed: changed + ctx.n, warn };
    }
    async function crmSync(force) {
      const c = cloudConfigOrNull(); if (!c || cloudBusy) return;
      cloudBusy = true;
      const q = 'acacia_app_data?key=eq.data&company_id=eq.' + encodeURIComponent(c.companyId) + '&app=eq.CRM';
      try {
        for (let n = 0; n < 3; n++) {
          const g = await fetch(SB_URL + q + '&select=value,updated_at', { headers: cloudHeaders(c) });
          if (g.status === 401 || g.status === 403) { cloudSave({ ...c, session: '' }); return cloudStatus('Session ended. Sign in again.'); }
          if (!g.ok) return cloudStatus('Could not read CRM data (' + g.status + ').' + await why(g));
          const row = (await g.json())[0];
          if (!row) return cloudStatus('No CRM data found for this company yet. Open the CRM once, sign in and add a record, then sync again.');
          let db; try { db = JSON.parse(typeof row.value === 'string' ? row.value : JSON.stringify(row.value)); } catch (e) { return cloudStatus('The CRM data could not be read.'); }
          if (!db || typeof db !== 'object') return cloudStatus('The CRM data could not be read.');
          const { changed, warn } = applyStudioToCrm(db, c);
          if (changed) {
            const w = await fetch(SB_URL + q + '&updated_at=eq.' + encodeURIComponent(row.updated_at), { method: 'PATCH', headers: { ...cloudHeaders(c), Prefer: 'return=representation' }, body: JSON.stringify({ value: JSON.stringify(db), updated_at: new Date().toISOString() }) });
            if (!w.ok) return cloudStatus('Could not save to the CRM (' + w.status + ').' + await why(w));
            if (!(await w.json())[0]) continue;
          }
          const fresh = crmToStudio(db); Object.assign(state, fresh); saveStudio();
          c.known = Object.fromEntries(Object.keys(fresh).map(k => [k, fresh[k].map(x => x.id)])); cloudSave(c);
          const ae = document.activeElement;
          if (!ae || !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { updateNavBadges(); switchView(state.activeView); }
          return cloudStatus('Synced with the CRM ' + new Date().toLocaleTimeString() + ' · ' + c.company + (warn.length ? '. ' + warn.join('. ') : ''));
        }
      } catch (e) { cloudStatus('Could not reach the cloud: ' + (e && e.message || e)); }
      finally { cloudBusy = false; }
    }
    async function syncAll(force) { await cloudSync(force); await crmSync(force); }
    setInterval(syncAll, 10000);
    setTimeout(syncAll, 3000);
    function renderSettingsCloud() {
      const c = cloudConfigOrNull();
      return `<div class="grid gap-4 md:grid-cols-2 w-full">
        <div class="${CARD} grid gap-3 text-xs"><b>${c ? 'Connected' : 'Connect to your Acacia cloud'}</b>
          <span class="text-slate-400">${c ? h(c.company) + ' · ' + h(c.email) : 'Use the same email, company and password as your Acacia apps. Your password is never saved.'}</span>
          ${c ? `<button class="${FIELD} justify-self-start" onclick="syncAll(true)">Sync now</button><button class="${FIELD} justify-self-start" onclick="cloudDisconnect()">Disconnect</button>`
          : `<input id="clEmail" type="email" autocomplete="username" placeholder="Email" class="${FIELD}"><input id="clCompany" placeholder="Company name" class="${FIELD}"><input id="clPass" type="password" autocomplete="current-password" placeholder="Password" class="${FIELD}"><button class="${FIELD} justify-self-start" onclick="cloudConnect()">Connect</button>`}
          <span id="cloudStatus" class="text-slate-400">${h(cloudMsg)}</span></div>
        <div class="${CARD} text-xs text-slate-400 grid gap-2 content-start"><b class="text-slate-100">How it works</b>
          <p>Studio reads your CRM's deals, leads, accounts, contacts, tasks, calls and meetings, and writes changes back every 10 seconds. Notes and webinars are synced between Studio devices only.</p>
          <p>Deleting a deal, lead, task, call, meeting or contact in Studio also deletes it in the CRM. Companies that still have deals or contacts are kept. If a big batch of records disappears at once, Studio skips the delete as a safety measure. Deal amounts are shown in Studio's currency using its KES rate, so set Studio's currency to KES in Theme.</p></div></div>`;
    }

    // --- SIDEBAR COLOURS (Theme) ---
    const SB_DEFAULT = { bg: '', text: '' };
    const SB_BG = ['#05110e', '#0f2d2b', '#1f5f5b', '#1e3a8a', '#5b21b6', '#7f1d1d', '#334155', '#ffffff'];
    const SB_TEXT = ['#ffffff', '#e2e8f0', '#94a3b8', '#fde68a', '#86efac', '#93c5fd', '#0f172a', '#000000'];
    const isHex = v => /^#[0-9a-f]{6}$/i.test(String(v));
    function sbGet() { try { const o = JSON.parse(localStorage.getItem('acacia_studio_sidebar') || '{}'); return { bg: isHex(o.bg) ? o.bg : '', text: isHex(o.text) ? o.text : '' }; } catch (e) { return { ...SB_DEFAULT }; } }
    function sbApply() {
      const c = sbGet();
      let st = document.getElementById('sbStyle'); if (!st) { st = document.createElement('style'); st.id = 'sbStyle'; document.head.appendChild(st); }
      st.textContent = (c.bg ? '#sidebar,#rsBar{background:' + c.bg + ' !important}' : '') + (c.text ? '#sidebar,#sidebar button,#sidebar a,#sidebar span,#sidebar div,#sidebar i,#rsBar button,#rsBar a,#rsBar span{color:' + c.text + ' !important}#rsBar button:hover,#rsBar a:hover,#rsBar button.on,#rsBar button:hover span,#rsBar a:hover span,#rsBar button.on span{color:#000 !important}' : '');
    }
    function sbSet(kind, val) {
      if (!isHex(val)) return;
      const c = sbGet(); c[kind] = val.toLowerCase();
      try { localStorage.setItem('acacia_studio_sidebar', JSON.stringify(c)); } catch (e) {}
      sbApply(); renderSettingsView();
    }
    function sbReset() { try { localStorage.removeItem('acacia_studio_sidebar'); } catch (e) {} sbApply(); renderSettingsView(); }
    function sbCard() {
      const c = sbGet();
      const row = (kind, title, cur, fallback, swatches) => `<div class="space-y-2"><h3 class="text-xs font-semibold text-white uppercase tracking-wider">${title}</h3>
        <div class="flex items-center gap-3"><input type="color" aria-label="${title}" value="${cur || fallback}" onchange="sbSet('${kind}', this.value)" class="w-16 h-10 bg-transparent border border-border rounded-lg cursor-pointer"><span class="text-xs text-slate-400">${cur || 'default'}</span></div>
        <div class="flex flex-wrap gap-2">${swatches.map(x => `<button type="button" aria-label="${x}" onclick="sbSet('${kind}', '${x}')" class="w-8 h-8 rounded-full border-2 ${x === cur ? 'border-indigo-400' : 'border-border'}" style="background:${x}"></button>`).join('')}</div></div>`;
      return `<div class="bg-surface border border-border rounded-xl p-5 space-y-5">
        ${row('bg', 'Sidebar colour', c.bg, '#ffffff', SB_BG)}${row('text', 'Sidebar text colour', c.text, '#ffffff', SB_TEXT)}
        <button type="button" onclick="sbReset()" class="${FIELD}">Reset sidebar colours</button></div>`;
    }
    sbApply();

    // --- INVOICES (read-only, live from Acacia Books) ---
    const BKI = { rows: null, msg: '', at: '', q: '', status: '', busy: false };
    const bkNum = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
    const bkDay = v => String(v || '').slice(0, 10);
    function bkNormalise(list) {
      const tdy = isoDay(new Date());
      return list.filter(b => b && typeof b === 'object').map(b => {
        const st = String(b.status || '').toLowerCase(), tot = bkNum(b.total), kes = bkNum(b.totalKES);
        const f = tot > 0 && kes > 0 && String(b.currency || 'KES') !== 'KES' ? kes / tot : 1;
        const notRec = /draft|pending|void|cancel|reject/.test(st);
        let paid = bkNum(b.amountPaid); if (st === 'paid' && !paid) paid = tot;
        let bal = b.balance != null && b.balance !== '' ? bkNum(b.balance) : Math.max(tot - paid, 0); if (st === 'paid') bal = 0;
        const date = bkDay(b.date); let due = bkDay(b.dueDate);
        if (!due && date && bkNum(b.netDays)) { const x = new Date(date + 'T00:00:00'); x.setDate(x.getDate() + bkNum(b.netDays)); due = isoDay(x); }
        const open = !notRec && bal > 0.005, overdue = open && !!due && due < tdy;
        const label = /void|cancel|reject/.test(st) ? 'Void' : /pending/.test(st) ? 'Pending approval' : /draft/.test(st) ? 'Draft' : bal <= 0.005 ? 'Paid' : paid > 0.005 ? 'Partially paid' : 'Unpaid';
        return { id: String(b.id), no: b.invoiceNumber || b.id, customer: b.customer || b.customerName || '', date, due, total: Math.round(tot * f), paid: Math.round(paid * f), bal: notRec ? 0 : Math.round(bal * f), status: label, overdue };
      }).sort((a, b) => b.date.localeCompare(a.date));
    }
    function bkParse(row) { try { let v = JSON.parse(row.value); if (typeof v === 'string') v = JSON.parse(v); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
    async function loadInvoices() {
      const c = cloudConfigOrNull();
      if (!c) { BKI.msg = 'Connect to your Acacia cloud in Settings > Cloud Sync to see your Books data.'; BKI.rows = null; return; }
      if (BKI.busy) return; BKI.busy = true; BKI.msg = 'Loading…';
      const KEYS = ['invoices', 'quotes', 'orders', 'customers', 'customerPayments', 'receipts', 'services', 'products', 'inventory'], RAW = {};
      const rpc = async (fn, body) => fetch(SB_URL + 'rpc/' + fn, { method: 'POST', headers: cloudHeaders(c), body: JSON.stringify(body) });
      const take = async r => { let d = await r.json(); d = Array.isArray(d) ? d : (d && d.rows) || []; d.forEach(x => { if (x && x.key) RAW[x.key] = x; }); };
      try {
        let r = await rpc('acx_crm_books_read', { p_company: c.companyId, p_keys: KEYS, p_known: {} });
        if (r.status === 404) r = await rpc('acx_books_read', { p_company: c.companyId, p_keys: KEYS });
        if (r.status === 401 || r.status === 403) { BKI.msg = 'Session ended. Sign in again under Settings > Cloud Sync.'; return; }
        if (r.status === 404) { BKI.msg = 'The Books read function is missing on the server. Run acacia_crm_books_sync.sql in Supabase.'; return; }
        if (!r.ok) { BKI.msg = 'Could not load Books data (' + r.status + ').' + await why(r); return; }
        await take(r);
        // the same fallbacks the CRM uses when the read function leaves keys out
        let miss = KEYS.filter(k => !RAW[k]);
        if (miss.length) { try { const r2 = await rpc('acx_books_read', { p_company: c.companyId, p_keys: miss }); if (r2.ok) await take(r2); } catch (e) {} }
        miss = KEYS.filter(k => !RAW[k]);
        if (miss.length) { try { const r3 = await fetch(SB_URL + 'company_state?select=key,value,updated_at&company_id=eq.' + encodeURIComponent(c.companyId) + '&key=in.(' + miss.join(',') + ')', { headers: cloudHeaders(c) }); if (r3.ok) (await r3.json()).forEach(x => { if (x && x.key) { if (typeof x.value !== 'string') x.value = JSON.stringify(x.value); RAW[x.key] = x; } }); } catch (e) {} }
        BKI.quotes = bkParse(RAW.quotes || {}); BKI.orders = bkParse(RAW.orders || {}); BKI.customers = bkParse(RAW.customers || {});
        const inv0 = bkParse(RAW.invoices || {}), invNo = {}; inv0.forEach(b => { if (b && b.id != null) invNo[String(b.id)] = b.invoiceNumber || ''; });
        const pays = bkParse(RAW.customerPayments || {}), seen = new Set(pays.map(x => x && x.receiptId != null ? String(x.receiptId) : '').filter(Boolean));
        BKI.payments = pays.concat(bkParse(RAW.receipts || {}).filter(x => x && !seen.has(String(x.id)))).filter(x => x && typeof x === 'object').map(x => ({ id: String(x.id || x.receiptNumber), date: bkDay(x.date), customer: x.customer || x.customerName || '', amount: bkNum(x.amount), cur: x.currency || x.transactionCurrency || 'KES', method: x.method || x.paymentMethod || '', ref: x.reference || x.ref || x.receiptNumber || '', bank: x.bank || '', inv: x.invoiceId != null ? invNo[String(x.invoiceId)] || '' : '' })).sort((a, b) => b.date.localeCompare(a.date));
        BKI.services = bkParse(RAW.services || {}).concat(bkParse(RAW.products || {})).filter(x => x && (x.name || x.title || x.service)).map(x => ({ name: x.name || x.title || x.service, sku: x.sku || x.code || '', category: x.category || 'Service', unit: x.unit || 'service', price: bkNum(x.rate || x.price || x.sellingPrice || x.amount), qty: '', type: 'Service' }))
          .concat(bkParse(RAW.inventory || {}).filter(x => x && x.name).map(x => ({ name: x.name, sku: x.sku || x.code || x.itemCode || '', category: x.category || x.itemCategory || x.group || '', unit: x.unit || x.uom || 'unit', price: bkNum(x.sellingPrice || x.sellPrice || x.price), qty: bkNum(x.qty), type: 'Product' })));
        BKI.rows = bkNormalise(inv0); BKI.at = new Date().toLocaleTimeString();
        BKI.counts = BKI.rows.length + ' invoices, ' + BKI.quotes.length + ' quotes, ' + BKI.orders.length + ' orders, ' + BKI.payments.length + ' payments, ' + BKI.services.length + ' products and services';
        const none = KEYS.filter(k => !RAW[k]);
        BKI.msg = !BKI.rows.length && !BKI.quotes.length && !BKI.orders.length ? 'Books returned nothing for this company. Open Books, save an invoice, quote or order, then Refresh.' : (none.length ? 'Books did not return: ' + none.join(', ') + '.' : '');
      } catch (e) { BKI.msg = 'Could not reach the cloud: ' + (e && e.message || e); }
      finally { BKI.busy = false; if (state.activeView === 'invoices') renderInvoicesView(true); else if (state.activeView === 'customer') renderCustomerView(); else if (['leads', 'deals', 'reports', 'payments', 'services'].includes(state.activeView)) switchView(state.activeView); }
    }
    function bkMoney(n) { return 'KSh ' + Math.round(n).toLocaleString('en-KE'); }
    function renderInvoicesView(skipLoad) {
      const all = BKI.rows || [], q = BKI.q.toLowerCase();
      const list = all.filter(i => (!BKI.status || i.status === BKI.status || (BKI.status === 'Overdue' && i.overdue)) && (!q || (String(i.no) + ' ' + i.customer).toLowerCase().includes(q)) && inRange(i.date || '') );
      const t = all.filter(i => !/^(Draft|Void|Pending approval)$/.test(i.status)).reduce((a, i) => ({ inv: a.inv + i.total, paid: a.paid + i.paid, out: a.out + i.bal, od: a.od + (i.overdue ? i.bal : 0), n: a.n + (i.overdue ? 1 : 0) }), { inv: 0, paid: 0, out: 0, od: 0, n: 0 });
      const kpi = (l, v, cls = '') => `<div class="${CARD}"><div class="text-slate-400 text-xs">${l}</div><div class="text-lg font-semibold ${cls}">${v}</div></div>`;
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><h1 class="text-2xl font-semibold">Invoices</h1><p class="text-xs text-slate-400">Live from Acacia Books · read only${BKI.at ? ' · updated ' + h(BKI.at) : ''}</p></div><button class="${FIELD}" onclick="loadInvoices()">Refresh</button></div>
        ${BKI.msg ? `<div class="${CARD} text-xs">${h(BKI.msg)}</div>` : ''}
        <div class="grid gap-3 grid-cols-2 lg:grid-cols-4">${kpi('Invoiced', bkMoney(t.inv))}${kpi('Collected', bkMoney(t.paid))}${kpi('Outstanding', bkMoney(t.out), 'text-amber-400')}${kpi('Overdue (' + t.n + ')', bkMoney(t.od), t.od ? 'text-rose-400' : '')}</div>
        <div class="flex flex-wrap gap-2"><input class="${FIELD}" placeholder="Search number or customer" value="${h(BKI.q)}" oninput="BKI.q=this.value; renderInvoicesView(true); const i = document.querySelector('#viewContainer input'); i.focus(); i.setSelectionRange(i.value.length, i.value.length)"><select class="${FIELD}" aria-label="Status" onchange="BKI.status=this.value; renderInvoicesView(true)">${['', 'Unpaid', 'Partially paid', 'Paid', 'Overdue', 'Draft', 'Void'].map(o => `<option value="${o}" ${o === BKI.status ? 'selected' : ''}>${o || 'All statuses'}</option>`).join('')}</select></div>
        <div class="${CARD} overflow-x-auto p-0"><table class="w-full text-left text-xs"><thead><tr class="border-b border-border text-slate-500">${['Invoice', 'Customer', 'Date', 'Due', 'Total', 'Paid', 'Balance', 'Status'].map(x => `<th class="py-3 px-4 font-medium">${x}</th>`).join('')}</tr></thead>
        <tbody class="divide-y divide-border/70">${list.map(i => `<tr><td class="py-2 px-4 font-medium">${h(i.no)}</td><td class="py-2 px-4">${h(i.customer)}</td><td class="py-2 px-4">${h(i.date)}</td><td class="py-2 px-4">${h(i.due)}</td><td class="py-2 px-4">${bkMoney(i.total)}</td><td class="py-2 px-4">${bkMoney(i.paid)}</td><td class="py-2 px-4">${bkMoney(i.bal)}</td><td class="py-2 px-4 ${i.overdue ? 'text-rose-400' : ''}">${h(i.overdue ? i.status + ' · overdue' : i.status)}</td></tr>`).join('') || `<tr><td colspan="8" class="py-6 px-4 text-slate-400">${BKI.rows ? 'No invoices match.' : 'Nothing loaded yet.'}</td></tr>`}</tbody></table></div></div>`;
      if (!skipLoad && !BKI.busy && (!BKI.rows || Date.now() - (BKI.last || 0) > 60000)) { BKI.last = Date.now(); loadInvoices(); }
    }
    setInterval(() => { if (state.activeView === 'invoices' && document.visibilityState === 'visible') loadInvoices(); }, 60000);

    // --- HISTORY, RECYCLE BIN, CSV IMPORT, DUPLICATE CHECKS ---
    const TRACK = ['deals', 'leads', 'companies', 'contacts', 'tasks', 'activities'];
    const LABEL = { deals: r => r.title, leads: r => r.name, companies: r => r.name, contacts: r => r.name, tasks: r => r.title, activities: r => r.title };
    const KIND_NAME = { deals: 'Deal', leads: 'Lead', companies: 'Company', contacts: 'Contact', tasks: 'Task', activities: 'Call/meeting' };
    let auditPrev = null;
    function logAudit(action, kind, label) {
      state.audit.unshift({ id: 'h' + Date.now() + Math.random().toString(36).slice(2, 5), at: new Date().toISOString(), user: (state.users[0] || {}).name || 'You', action, kind, label: String(label || '').slice(0, 120) });
      if (state.audit.length > 500) state.audit.length = 500;
    }
    function auditScan() {
      const cur = {}; TRACK.forEach(k => { cur[k] = new Map((state[k] || []).map(r => [r.id, r])); });
      if (auditPrev) {
        const made = [], gone = [];
        TRACK.forEach(k => {
          cur[k].forEach((r, id) => { if (!auditPrev[k].has(id)) made.push([k, r]); });
          auditPrev[k].forEach((r, id) => { if (!cur[k].has(id)) gone.push([k, r]); });
        });
        if (made.length > 50 || gone.length > 50) { if (made.length) logAudit('imported', 'records', made.length + ' records added at once'); if (gone.length) logAudit('removed', 'records', gone.length + ' records removed at once'); }
        else {
          made.forEach(([k, r]) => logAudit('created', k, LABEL[k](r)));
          gone.forEach(([k, r]) => { logAudit('deleted', k, LABEL[k](r)); state.trash.unshift({ id: 't' + Date.now() + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), kind: k, rec: r }); });
          if (state.trash.length > 200) state.trash.length = 200;
        }
      }
      auditPrev = cur;
    }
    auditScan();
    function restoreTrash(id) {
      const t = state.trash.find(x => x.id === id); if (!t) return;
      state[t.kind].unshift({ ...t.rec, crm: false });
      state.trash = state.trash.filter(x => x.id !== id);
      auditPrev[t.kind].set(t.rec.id, t.rec); logAudit('restored', t.kind, LABEL[t.kind](t.rec));
      saveStudio(); updateNavBadges(); renderSettingsView();
    }
    function emptyTrash() { if (confirm('Permanently remove everything in the recycle bin?')) { state.trash = []; saveStudio(); renderSettingsView(); } }
    function renderSettingsHistory() {
      const when = iso => new Date(iso).toLocaleString();
      return `<div class="grid gap-4 w-full">
        <div class="${CARD} text-xs"><div class="flex justify-between items-center mb-2"><b>Recycle bin (${state.trash.length})</b><button class="${FIELD}" onclick="emptyTrash()">Empty bin</button></div>
          <p class="text-slate-400 mb-2">Deleted deals, leads, companies, contacts, tasks, calls and meetings. Restoring puts the record back and adds it to your CRM again.</p>
          ${state.trash.map(t => `<div class="flex justify-between items-center gap-2 py-2 border-t border-border"><span><b>${KIND_NAME[t.kind]}</b> · ${h(LABEL[t.kind](t.rec))}<span class="text-slate-400"> · ${h(when(t.at))}</span></span><button class="${FIELD}" onclick="restoreTrash('${h(t.id)}')">Restore</button></div>`).join('') || '<p class="text-slate-400">The bin is empty.</p>'}</div>
        <div class="${CARD} text-xs"><b>History (latest 100)</b><p class="text-slate-400 mb-2">Records created, deleted, restored or imported on this device. Edits are not logged yet.</p>
          ${state.audit.slice(0, 100).map(a => `<div class="py-1.5 border-t border-border"><span class="text-slate-400">${h(when(a.at))}</span> · ${h(a.user)} ${h(a.action)} ${h(KIND_NAME[a.kind] || a.kind)} <b>${h(a.label)}</b></div>`).join('') || '<p class="text-slate-400">Nothing yet.</p>'}</div></div>`;
    }

    function parseCSV(text) {
      const rows = []; let row = [], cur = '', q = false;
      text = text.replace(/^\uFEFF/, '');
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
        else if (c === '"') q = true;
        else if (c === ',') { row.push(cur); cur = ''; }
        else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
        else cur += c;
      }
      row.push(cur); if (row.some(x => x.trim())) rows.push(row);
      return rows;
    }
    const nz = v => String(v || '').trim().toLowerCase();
    const digits = v => String(v || '').replace(/\D/g, '');
    function dupOf(kind, r) {
      return state[kind].find(x => {
        if (kind === 'companies') return nz(x.name) && nz(x.name) === nz(r.name);
        if (kind === 'contacts') return (nz(r.email) && nz(x.email) === nz(r.email)) || (digits(r.phone || r.mobile).length > 6 && [x.phone, x.mobile].some(p => digits(p) === digits(r.phone || r.mobile))) || (nz(r.name) && nz(x.name) === nz(r.name) && nz(x.company) === nz(r.company));
        return (nz(r.email) && nz(x.email) === nz(r.email)) || (digits(r.phone).length > 6 && digits(x.phone) === digits(r.phone)) || (nz(r.name) && nz(x.name) === nz(r.name) && nz(x.company) === nz(r.company));
      });
    }
    function importCsv(input) {
      const f = input.files[0]; if (!f) return;
      const kind = document.getElementById('impKind').value;
      if (f.size > 5e6) { input.value = ''; return alert('That file is over 5 MB. Please split it.'); }
      f.text().then(t => {
        const rows = parseCSV(t); input.value = '';
        if (rows.length < 2) return alert('The file needs a header row and at least one data row.');
        if (rows.length > 5001) return alert('Import up to 5000 rows at a time.');
        const head = rows[0].map(x => nz(x).replace(/[^a-z]/g, '')), col = (...names) => head.findIndex(x => names.includes(x));
        const idx = { name: col('name', 'fullname', 'contact', 'contactname', 'company' === 'x' ? '' : 'companyname'), first: col('first', 'firstname'), last: col('last', 'lastname', 'surname'), company: col('company', 'companyname', 'organisation', 'organization', 'account'), phone: col('phone', 'telephone', 'tel'), mobile: col('mobile', 'cell'), email: col('email', 'emailaddress'), role: col('role', 'title', 'jobtitle'), value: col('value', 'amount'), follow: col('followup', 'followupdate'), industry: col('industry'), region: col('region', 'country', 'location'), owner: col('owner', 'salesperson') };
        const get = (r, k) => (idx[k] >= 0 ? String(r[idx[k]] || '').trim() : '');
        const made = []; let dups = 0, empty = 0;
        rows.slice(1).forEach((r, n) => {
          let rec;
          const name = get(r, 'name') || [get(r, 'first'), get(r, 'last')].filter(Boolean).join(' ');
          const id = (kind[0] + 'i' + Date.now().toString(36) + n);
          if (kind === 'leads') rec = { id, name, company: get(r, 'company'), phone: get(r, 'phone'), email: get(r, 'email'), value: Math.max(0, Number(get(r, 'value')) || 0), followUp: get(r, 'follow'), status: 'New' };
          else if (kind === 'contacts') rec = { id, name, company: get(r, 'company'), role: get(r, 'role'), email: get(r, 'email'), phone: get(r, 'phone'), mobile: get(r, 'mobile'), last: '' };
          else rec = { id, name: get(r, 'company') || name, industry: get(r, 'industry'), owner: get(r, 'owner'), region: get(r, 'region'), status: 'Active' };
          if (!rec.name) { empty++; return; }
          if (dupOf(kind, rec) || made.some(m => dupOf2(kind, m, rec))) { dups++; return; }
          made.push(rec);
        });
        if (!made.length) return alert('Nothing to import. ' + dups + ' duplicates and ' + empty + ' rows without a name were skipped.');
        if (!confirm('Import ' + made.length + ' new ' + kind + '? ' + dups + ' duplicates and ' + empty + ' rows without a name will be skipped.')) return;
        state[kind].unshift(...made); auditScan(); saveStudio(); updateNavBadges(); renderSettingsView();
      });
    }
    function dupOf2(kind, a, b) { const keep = state[kind]; state[kind] = [a]; const r = dupOf(kind, b); state[kind] = keep; return r; }
    function confirmDup(kind, rec, label) { const d = dupOf(kind, rec); return !d || confirm('A ' + label + ' with the same email, phone or name already exists (' + (d.name || '') + '). Add anyway?'); }

    // --- CUSTOMER PAGE ---
    function openCustomer(name) { state.customerName = String(name || ''); switchView('customer'); }
    function renderCustomerView() {
      const name = state.customerName || '', key = nz(name);
      const same = v => nz(v) === key;
      const co = state.companies.find(x => same(x.name)) || {};
      const contacts = state.contacts.filter(x => same(x.company)), deals = state.deals.filter(x => same(x.company)), leads = state.leads.filter(x => same(x.company));
      const calls = state.activities.filter(x => nz(x.with).includes(key) && key);
      const inv = (BKI.rows || []).filter(i => same(i.customer));
      const open = deals.filter(d => d.status === 'open'), won = deals.filter(d => d.status === 'closed');
      const sum = l => l.reduce((t, d) => t + d.value, 0), owed = inv.reduce((t, i) => t + i.bal, 0);
      const kpi = (l, v, c = '') => `<div class="${CARD}"><div class="text-slate-400 text-xs">${l}</div><div class="text-lg font-semibold ${c}">${v}</div></div>`;
      const table = (title, head, rows, empty) => `<div class="${CARD} overflow-x-auto"><b class="text-sm">${title} (${rows.length})</b>${rows.length ? `<table class="w-full text-left text-xs mt-2"><thead><tr class="text-slate-500">${head.map(x => `<th class="py-2 pr-4 font-medium">${x}</th>`).join('')}</tr></thead><tbody class="divide-y divide-border/70">${rows.map(r => `<tr>${r.map(v => `<td class="py-2 pr-4">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<p class="text-xs text-slate-400 mt-2">${empty}</p>`}</div>`;
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div><button class="${FIELD}" onclick="switchView('companies')">← Companies</button></div>
        <div><h1 class="text-2xl font-semibold">${h(name) || 'Customer'}</h1><p class="text-xs text-slate-400">${[co.industry, co.region, co.owner && 'Owner: ' + co.owner].filter(Boolean).map(h).join(' · ') || 'No company record yet. Showing everything linked by name.'}</p></div>
        <div class="grid gap-3 grid-cols-2 lg:grid-cols-4">${kpi('Open deals', formatCurrency(sum(open)) + ' · ' + open.length)}${kpi('Won', formatCurrency(sum(won)))}${kpi('Owes (Books)', BKI.rows ? bkMoney(owed) : '—', owed > 0 ? 'text-amber-400' : '')}${kpi('Contacts', contacts.length)}</div>
        ${table('Contacts', ['Name', 'Role', 'Email', 'Phone', 'Mobile'], contacts.map(c => [h(c.name), h(c.role), h(c.email), h(c.phone), h(c.mobile)]), 'No contacts for this customer.')}
        ${table('Deals', ['Deal', 'Stage', 'Value', 'Close date', 'Status'], deals.map(d => [h(d.title), h(d.stage), formatCurrency(d.value), h(d.closeDate), h(d.status)]), 'No deals yet.')}
        ${table('Leads', ['Name', 'Phone', 'Status', 'Follow-up'], leads.map(l => [h(l.name), h(l.phone), h(l.status), h(l.followUp)]), 'No leads.')}
        ${table('Invoices from Books', ['Invoice', 'Date', 'Due', 'Total', 'Balance', 'Status'], inv.map(i => [h(i.no), h(i.date), h(i.due), bkMoney(i.total), bkMoney(i.bal), h(i.overdue ? i.status + ' · overdue' : i.status)]), BKI.rows ? 'No invoices for this customer in Books.' : (BKI.msg || 'Loading invoices…'))}
        ${table('Calls and meetings', ['Type', 'Subject', 'When', 'Done'], calls.map(a => [h(a.kind), h(a.title), h((a.date || '').replace('T', ' ')), a.done ? 'Yes' : 'No']), 'None logged.')}</div>`;
      if (!BKI.rows && !BKI.busy && cloudConfigOrNull()) loadInvoices();
    }

    // --- LEADS FROM BOOKS QUOTES, DEALS FROM BOOKS ORDERS ---
    const bkKes = b => bkNum(b.totalKES) > 0 ? bkNum(b.totalKES) : bkNum(b.total);
    const bkCust = (id, name) => (BKI.customers || []).find(c => (id != null && String(c.id) === String(id)) || (name && nz(c.name) === nz(name))) || {};
    function bkQuoteCandidates() {
      return (BKI.quotes || []).filter(q => q && q.quoteNumber && q.customer && !/declin|reject|void|cancel|convert/i.test(String(q.status || '')) && !state.leads.some(l => l.source === 'Books quote ' + q.quoteNumber));
    }
    function bkOrderCandidates() {
      return (BKI.orders || []).filter(o => o && o.number && !/void|cancel/i.test(String(o.status || '')) && !state.deals.some(d => String(d.notes || '').includes('Books order ' + o.number + ' ')));
    }
    function leadFromQuote(q, n) {
      const c = bkCust(null, q.customer);
      return { id: 'lq' + Date.now().toString(36) + n, name: String(q.customer), company: String(q.customer), phone: String(c.phone || c.mobile || c.primaryPhone || c.workPhone || ''), email: String(c.primaryEmail || c.email || ''), value: bkKes(q) / KES(), followUp: '', status: 'New', source: 'Books quote ' + q.quoteNumber };
    }
    function dealFromOrder(o, n) {
      const done = !!o.converted || /invoiced|paid|complete|fulfil|deliver/i.test(String(o.status || '') + ' ' + String(o.packageStatus || ''));
      return { id: 'do' + Date.now().toString(36) + n, title: 'Order ' + o.number + ' · ' + (o.customerName || ''), company: String(o.customerName || ''), value: bkKes(o) / KES(), stage: 'Negotiation', prob: done ? 100 : 90, closeDate: String(o.dueDate || o.date || '').slice(0, 10) || isoDay(new Date()), owner: (state.users[0] || {}).name || '', region: '', favorite: false, status: done ? 'closed' : 'open', notes: 'Books order ' + o.number + ' (imported)', source: 'Books order', competitor: '', nextStep: '', colorIdx: 0 };
    }
    function bkImport(kind, only) {
      const list = kind === 'quotes' ? bkQuoteCandidates() : bkOrderCandidates();
      const pick = only == null ? list : list.filter(x => String(x.id) === String(only));
      if (!pick.length) return;
      if (kind === 'quotes') state.leads.unshift(...pick.map(leadFromQuote)); else state.deals.unshift(...pick.map(dealFromOrder));
      auditScan(); saveStudio(); updateNavBadges(); bkClose(); switchView(kind === 'quotes' ? 'leads' : 'deals');
    }
    function bkClose() { const m = document.getElementById('bkModal'); if (m) m.remove(); }
    function bkOpen(kind) {
      bkClose();
      const list = kind === 'quotes' ? bkQuoteCandidates() : bkOrderCandidates(), q = kind === 'quotes';
      const m = document.createElement('div'); m.id = 'bkModal';
      m.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
      m.innerHTML = `<div class="bg-surface border border-border rounded-xl p-5 w-full max-w-2xl max-h-[80vh] overflow-y-auto text-xs space-y-3" role="dialog" aria-label="Import from Books">
        <div class="flex justify-between items-center"><b class="text-sm">${q ? 'Books quotes to add as leads' : 'Books orders to add as deals'} (${list.length})</b><button aria-label="Close" onclick="bkClose()">✕</button></div>
        ${list.map(x => `<div class="flex items-center justify-between gap-2 py-2 border-t border-border"><span><b>${h(q ? x.quoteNumber : x.number)}</b> · ${h(q ? x.customer : x.customerName)}<span class="text-slate-400"> · ${bkMoney(bkKes(x))} · ${h(x.status || '')}</span></span><button class="${FIELD}" onclick="bkImport('${kind}', this.dataset.id)" data-id="${h(x.id)}">Add</button></div>`).join('') || '<p class="text-slate-400">Everything from Books has already been added.</p>'}
        ${list.length > 1 ? `<button class="${FIELD}" onclick="bkImport('${kind}')">Add all ${list.length}</button>` : ''}</div>`;
      document.body.appendChild(m);
    }
    function bkBanner(kind) {
      const c = cloudConfigOrNull(), box = document.getElementById('viewContainer'); if (!box) return;
      let msg = '', btn = '';
      if (!c) msg = 'Connect in Settings > Cloud Sync to pull ' + (kind === 'quotes' ? 'quotes from Books as leads.' : 'orders from Books as deals.');
      else if (!BKI.quotes && !BKI.orders) { msg = BKI.msg || 'Loading from Books…'; if (!BKI.busy && Date.now() - (BKI.last || 0) > 60000) { BKI.last = Date.now(); loadInvoices(); } }
      else { const n = (kind === 'quotes' ? bkQuoteCandidates() : bkOrderCandidates()).length; msg = (BKI.counts ? 'Read from Books: ' + BKI.counts + '. ' : '') + n + ' new Books ' + (kind === 'quotes' ? 'quote' : 'order') + (n === 1 ? '' : 's') + ' can be added as ' + (kind === 'quotes' ? 'leads' : 'deals') + '.'; btn = n ? `<button class="${FIELD}" onclick="bkOpen('${kind}')">Review and add</button>` : ''; }
      box.insertAdjacentHTML('afterbegin', `<div class="shrink-0 px-6 py-2 border-b border-border text-xs flex flex-wrap items-center gap-3"><span>📚 ${h(msg)}</span>${btn}</div>`);
    }

    // --- REPORT CENTRE ---
    const RC = { q: '', tab: 'all', closed: {}, sel: new Set(), cur: null };
    const rcStore = () => { try { const o = JSON.parse(localStorage.getItem('acacia_studio_reports') || '{}'); return { fav: Array.isArray(o.fav) ? o.fav : [], seen: o.seen && typeof o.seen === 'object' ? o.seen : {} }; } catch (e) { return { fav: [], seen: {} }; } };
    const rcSave = o => { try { localStorage.setItem('acacia_studio_reports', JSON.stringify(o)); } catch (e) {} };
    const T = () => ({ d: rangedDeals(), today: isoDay(new Date()) });
    const wonL = () => T().d.filter(d => d.status === 'closed'), lostL = () => T().d.filter(d => d.status === 'lost'), openL = () => T().d.filter(d => d.status === 'open');
    const gsum = l => l.reduce((t, d) => t + d.value, 0), fc = v => formatCurrency(v);
    const grp = (l, fn) => { const g = {}; l.forEach(x => { const k = fn(x) || 'Not set'; (g[k] = g[k] || []).push(x); }); return Object.entries(g); };
    const dealRows = l => l.map(d => [d.title, d.company, fc(d.value), d.stage, d.closeDate, d.owner]);
    const DH = ['Deal', 'Customer', 'Value', 'Stage', 'Close date', 'Owner'];
    const needBooks = fn => () => { if (!BKI.rows) { if (!BKI.busy && cloudConfigOrNull() && Date.now() - (BKI.last || 0) > 60000) { BKI.last = Date.now(); loadInvoices(); } return { note: BKI.msg || 'Connect in Settings > Cloud Sync to use Books reports.', head: [], rows: [] }; } return fn(); };
    const RPT = [];
    const R = (cat, name, fn) => RPT.push({ id: cat.slice(0, 3).toLowerCase() + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), cat, name, fn });
    const S = 'Sales Reports', P = 'Pipeline Reports', L = 'Lead Reports', A = 'Activity Reports', C = 'Customer Reports', DOCS = 'Proposals & Contracts', B = 'Books Reports';
    R(S, 'Revenue Won by Month', () => ({ head: ['Month', 'Deals won', 'Revenue'], rows: grp(wonL(), d => String(d.closeDate).slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0])).map(([m, l]) => [m, l.length, fc(gsum(l))]) }));
    R(S, 'Won Deals', () => ({ head: DH, rows: dealRows(wonL()) }));
    R(S, 'Lost Deals', () => ({ head: DH, rows: dealRows(lostL()) }));
    R(S, 'Sales by Owner', () => ({ head: ['Owner', 'Won', 'Won value', 'Lost', 'Open', 'Open value', 'Win rate'], rows: grp(T().d, d => d.owner).map(([o, l]) => { const w = l.filter(d => d.status === 'closed'), x = l.filter(d => d.status === 'lost'), p = l.filter(d => d.status === 'open'); return [o, w.length, fc(gsum(w)), x.length, p.length, fc(gsum(p)), (w.length + x.length ? Math.round(w.length / (w.length + x.length) * 100) : 0) + '%']; }) }));
    R(S, 'Win and Loss Summary', () => { const all = T().d, row = (n, l) => [n, l.length, fc(gsum(l)), (all.length ? Math.round(l.length / all.length * 100) : 0) + '%']; return { head: ['Outcome', 'Deals', 'Value', 'Share'], rows: [row('Won', wonL()), row('Lost', lostL()), row('Open', openL())] }; });
    R(S, 'Average Deal Size by Owner', () => ({ head: ['Owner', 'Won deals', 'Average won deal'], rows: grp(wonL(), d => d.owner).map(([o, l]) => [o, l.length, fc(gsum(l) / l.length)]) }));
    R(S, 'Top Customers by Revenue', () => ({ head: ['Customer', 'Deals won', 'Revenue'], rows: grp(wonL(), d => d.company).sort((a, b) => gsum(b[1]) - gsum(a[1])).slice(0, 25).map(([c, l]) => [c, l.length, fc(gsum(l))]) }));
    R(S, 'Sales by Region', () => ({ head: ['Region', 'Deals won', 'Revenue'], rows: grp(wonL(), d => d.region).sort((a, b) => gsum(b[1]) - gsum(a[1])).map(([r, l]) => [r, l.length, fc(gsum(l))]) }));
    R(P, 'Open Pipeline by Stage', () => ({ head: ['Stage', 'Deals', 'Value', 'Weighted'], rows: grp(openL(), d => d.stage).map(([s, l]) => [s, l.length, fc(gsum(l)), fc(l.reduce((t, d) => t + d.value * d.prob / 100, 0))]) }));
    R(P, 'Open Deals List', () => ({ head: [...DH, 'Probability'], rows: openL().map(d => [d.title, d.company, fc(d.value), d.stage, d.closeDate, d.owner, d.prob + '%']) }));
    R(P, 'Deals Closing in 30 Days', () => { const lim = isoDay(new Date(Date.now() + 30 * 864e5)), t = T().today; return { head: DH, rows: dealRows(openL().filter(d => d.closeDate >= t && d.closeDate <= lim)) }; });
    R(P, 'Overdue Open Deals', () => ({ head: DH, rows: dealRows(openL().filter(d => d.closeDate && d.closeDate < T().today)) }));
    R(P, 'Weighted Forecast by Month', () => ({ head: ['Month', 'Deals', 'Value', 'Weighted'], rows: grp(openL(), d => String(d.closeDate).slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0])).map(([m, l]) => [m, l.length, fc(gsum(l)), fc(l.reduce((t, d) => t + d.value * d.prob / 100, 0))]) }));
    R(P, 'Pipeline by Owner', () => ({ head: ['Owner', 'Open deals', 'Value', 'Weighted'], rows: grp(openL(), d => d.owner).map(([o, l]) => [o, l.length, fc(gsum(l)), fc(l.reduce((t, d) => t + d.value * d.prob / 100, 0))]) }));
    R(L, 'Leads by Status', () => ({ head: ['Status', 'Leads'], rows: grp(state.leads, l => l.status).map(([s, l]) => [s, l.length]) }));
    R(L, 'Leads by Source', () => ({ head: ['Source', 'Leads'], rows: grp(state.leads, l => l.source || 'Manual Entry').map(([s, l]) => [s, l.length]) }));
    R(L, 'Leads Needing Follow-up', () => ({ head: ['Name', 'Company', 'Phone', 'Follow-up', 'Status'], rows: state.leads.filter(l => l.followUp && l.followUp <= T().today && !['Converted', 'Lost'].includes(l.status)).map(l => [l.name, l.company, l.phone, l.followUp, l.status]) }));
    R(L, 'Lead List', () => ({ head: ['Name', 'Company', 'Phone', 'Email', 'Status', 'Source'], rows: state.leads.map(l => [l.name, l.company, l.phone, l.email, l.status, l.source || '']) }));
    R(L, 'Leads Already Customers', () => ({ head: ['Lead', 'Company', 'Status'], rows: state.leads.filter(l => state.deals.some(d => nz(d.company) === nz(l.company) && l.company)).map(l => [l.name, l.company, l.status]) }));
    const tday = t => taskDay(t.due);
    R(A, 'Tasks by Status', () => { const t0 = T().today, ts = state.tasks; return { head: ['Status', 'Tasks'], rows: [['Open', ts.filter(t => !t.done).length], ['Overdue', ts.filter(t => !t.done && tday(t) < t0).length], ['Due today', ts.filter(t => !t.done && tday(t) === t0).length], ['Done', ts.filter(t => t.done).length]] }; });
    R(A, 'Overdue Tasks', () => ({ head: ['Task', 'Due', 'Priority'], rows: state.tasks.filter(t => !t.done && tday(t) < T().today).map(t => [t.title, tday(t), t.priority || 'Medium']) }));
    R(A, 'Tasks Due This Week', () => { const lim = isoDay(new Date(Date.now() + 7 * 864e5)); return { head: ['Task', 'Due', 'Priority'], rows: state.tasks.filter(t => !t.done && tday(t) >= T().today && tday(t) <= lim).map(t => [t.title, tday(t), t.priority || 'Medium']) }; });
    R(A, 'Tasks by Priority', () => ({ head: ['Priority', 'Open', 'Done'], rows: ['High', 'Medium', 'Low'].map(p => [p, state.tasks.filter(t => (t.priority || 'Medium') === p && !t.done).length, state.tasks.filter(t => (t.priority || 'Medium') === p && t.done).length]) }));
    R(A, 'Calls and Meetings Log', () => ({ head: ['Type', 'Subject', 'When', 'Done'], rows: state.activities.map(a => [a.kind, a.title, String(a.date || '').replace('T', ' '), a.done ? 'Yes' : 'No']) }));
    R(C, 'Company Directory', () => ({ head: ['Company', 'Industry', 'Region', 'Owner', 'Status'], rows: state.companies.map(c => [c.name, c.industry, c.region, c.owner, c.status]) }));
    R(C, 'Contact Directory', () => ({ head: ['Name', 'Company', 'Role', 'Email', 'Phone', 'Mobile'], rows: state.contacts.map(c => [c.name, c.company, c.role, c.email, c.phone, c.mobile]) }));
    R(C, 'Customers With No Deals', () => ({ head: ['Company', 'Industry', 'Owner'], rows: state.companies.filter(c => !state.deals.some(d => nz(d.company) === nz(c.name))).map(c => [c.name, c.industry, c.owner]) }));
    R(C, 'Open Value by Customer', () => ({ head: ['Customer', 'Open deals', 'Open value'], rows: grp(openL(), d => d.company).sort((a, b) => gsum(b[1]) - gsum(a[1])).map(([c, l]) => [c, l.length, fc(gsum(l))]) }));
    R(DOCS, 'Proposals by Status', () => ({ head: ['Status', 'Proposals', 'Value'], rows: PSTAT.map(s => { const l = state.proposals.filter(p => pStatus(p) === s); return [s, l.length, dm(l.reduce((t, p) => t + pTotals(p).total, 0))]; }) }));
    R(DOCS, 'Proposal Register', () => ({ head: ['No.', 'Title', 'Customer', 'Total', 'Valid until', 'Status'], rows: state.proposals.map(p => [p.number, p.title, p.company, dm(pTotals(p).total, p.currency), p.valid, pStatus(p)]) }));
    R(DOCS, 'Active Contracts', () => ({ head: ['No.', 'Title', 'Customer', 'Value', 'Start', 'End'], rows: state.contracts.filter(c => cStatus(c) === 'Active').map(c => [c.number, c.title, c.company, dm(c.value, c.currency), c.start, c.end]) }));
    R(DOCS, 'Contracts Expiring in 90 Days', () => { const lim = isoDay(new Date(Date.now() + 90 * 864e5)); return { head: ['No.', 'Title', 'Customer', 'Ends', 'Auto-renew'], rows: state.contracts.filter(c => cStatus(c) === 'Active' && c.end && c.end <= lim).map(c => [c.number, c.title, c.company, c.end, c.renew ? 'Yes' : 'No']) }; });
    R(B, 'Invoice Register', needBooks(() => ({ head: ['Invoice', 'Customer', 'Date', 'Due', 'Total', 'Paid', 'Balance', 'Status'], rows: BKI.rows.map(i => [i.no, i.customer, i.date, i.due, bkMoney(i.total), bkMoney(i.paid), bkMoney(i.bal), i.status]) })));
    R(B, 'Overdue Invoices', needBooks(() => ({ head: ['Invoice', 'Customer', 'Due', 'Balance'], rows: BKI.rows.filter(i => i.overdue).map(i => [i.no, i.customer, i.due, bkMoney(i.bal)]) })));
    R(B, 'Receivables by Customer', needBooks(() => ({ head: ['Customer', 'Invoices owing', 'Balance'], rows: grp(BKI.rows.filter(i => i.bal > 0), i => i.customer).sort((a, b) => b[1].reduce((t, i) => t + i.bal, 0) - a[1].reduce((t, i) => t + i.bal, 0)).map(([c, l]) => [c, l.length, bkMoney(l.reduce((t, i) => t + i.bal, 0))]) })));
    R(B, 'Receivables Ageing', needBooks(() => { const t0 = new Date(T().today + 'T12:00:00'), b = i => { const n = i.due ? Math.floor((t0 - new Date(i.due + 'T12:00:00')) / 864e5) : 0; return n <= 0 ? 0 : n <= 30 ? 1 : n <= 60 ? 2 : n <= 90 ? 3 : 4; }; return { head: ['Customer', 'Current', '1-30 days', '31-60 days', '61-90 days', '90+ days', 'Total'], rows: grp(BKI.rows.filter(i => i.bal > 0), i => i.customer).map(([c, l]) => { const s = [0, 0, 0, 0, 0]; l.forEach(i => { s[b(i)] += i.bal; }); return [c, ...s.map(bkMoney), bkMoney(s.reduce((x, y) => x + y, 0))]; }) }; }));
    R(B, 'Payments Received', needBooks(() => ({ head: ['Date', 'Customer', 'Amount', 'Method', 'Reference'], rows: (BKI.payments || []).filter(p => inRange(p.date || '')).map(p => [p.date, p.customer, p.cur === 'KES' ? bkMoney(p.amount) : p.cur + ' ' + Math.round(p.amount).toLocaleString(), p.method, p.ref]) })));
    R(B, 'Quotes in Books', needBooks(() => ({ head: ['Quote', 'Customer', 'Date', 'Total', 'Status'], rows: (BKI.quotes || []).map(q => [q.quoteNumber, q.customer, bkDay(q.date), bkMoney(bkKes(q)), q.status || '']) })));
    R(B, 'Sales Orders in Books', needBooks(() => ({ head: ['Order', 'Customer', 'Date', 'Total', 'Status'], rows: (BKI.orders || []).map(o => [o.number, o.customerName, bkDay(o.date), bkMoney(bkKes(o)), o.status || '']) })));
    const CATS = [S, P, L, A, C, DOCS, B];
    function rcFav(id) { const st = rcStore(), i = st.fav.indexOf(id); if (i >= 0) st.fav.splice(i, 1); else st.fav.push(id); rcSave(st); renderReportsView(); }
    function rcOpen(id) { const st = rcStore(); st.seen[id] = new Date().toISOString(); rcSave(st); RC.cur = id; renderReportsView(); }
    function rcBack() { RC.cur = null; renderReportsView(); }
    function rcCat(c) { RC.closed[c] = !RC.closed[c]; renderReportsView(); }
    function rcSel(id, on) { on ? RC.sel.add(id) : RC.sel.delete(id); renderReportsView(); }
    function rcFavSel() { const st = rcStore(); RC.sel.forEach(id => { if (!st.fav.includes(id)) st.fav.push(id); }); rcSave(st); RC.sel.clear(); renderReportsView(); }
    function rcSearch(v) { RC.q = v; renderReportsView(); const i = document.getElementById('rcSearch'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    function rcExport(id) {
      const r = RPT.find(x => x.id === id), d = r.fn(), q = v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      download(r.id + '.csv', [d.head.map(q).join(',')].concat(d.rows.map(x => x.map(q).join(','))).join('\n'), 'text/csv');
    }
    function rcPrint(id) {
      const r = RPT.find(x => x.id === id), d = r.fn(), td = 'style="padding:6px;border-bottom:1px solid #ccc;text-align:left"';
      printDoc(`<div style="font-family:system-ui,sans-serif;color:#000;background:#fff;padding:24px"><h2 style="margin:0">${h(r.name)}</h2><p style="margin:2px 0 14px">${h(r.cat)} · ${h(new Date().toLocaleString())}</p><table style="width:100%;border-collapse:collapse"><thead><tr>${d.head.map(x => `<th ${td}>${h(x)}</th>`).join('')}</tr></thead><tbody>${d.rows.map(x => `<tr>${x.map(c => `<td ${td}>${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    }
    function renderReportsView() {
      const box = document.getElementById('viewContainer'), st = rcStore(), q = nz(RC.q);
      const BT = 'border:1px solid #fcd34d;background:#fef3c7;color:#78350f;font-weight:600';
      if (RC.cur) {
        const r = RPT.find(x => x.id === RC.cur); if (!r) { RC.cur = null; return renderReportsView(); }
        const d = r.fn(), fav = st.fav.includes(r.id);
        box.innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"><div class="flex flex-wrap items-center justify-between gap-2"><div><button class="${FIELD}" onclick="rcBack()">← All reports</button></div>
          <div class="flex gap-2"><button class="${FIELD}" onclick="rcFav('${r.id}')">${fav ? '★ Favourite' : '☆ Add to favourites'}</button><button class="${FIELD}" onclick="rcExport('${r.id}')">Export CSV</button><button class="${FIELD}" onclick="rcPrint('${r.id}')">Print</button></div></div>
          <div><h1 class="text-2xl font-semibold">${h(r.name)}</h1><p class="text-xs text-slate-400">${h(r.cat)} · ${d.rows.length} rows · uses the date range above</p></div>
          ${d.note ? `<div class="${CARD} text-xs">${h(d.note)}</div>` : ''}
          <div class="${CARD} overflow-x-auto p-0"><table class="w-full text-left text-xs"><thead><tr class="border-b border-border text-slate-500">${d.head.map(x => `<th class="py-3 px-4 font-medium">${h(x)}</th>`).join('')}</tr></thead><tbody class="divide-y divide-border/70">${d.rows.map(x => `<tr>${x.map(c => `<td class="py-2 px-4">${h(c)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${Math.max(1, d.head.length)}" class="py-6 px-4 text-slate-400">No data for this report in the selected period.</td></tr>`}</tbody></table></div></div>`;
        return;
      }
      const match = r => !q || nz(r.name + ' ' + r.cat).includes(q), shown = RPT.filter(match), list = (RC.tab === 'fav' ? shown.filter(r => st.fav.includes(r.id)) : shown);
      const when = id => st.seen[id] ? new Date(st.seen[id]).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
      const star = id => `<button type="button" aria-label="Favourite" onclick="rcFav('${id}')" class="shrink-0">${st.fav.includes(id) ? '★' : '☆'}</button>`;
      const tree = `<div class="text-sm font-semibold py-2">⭐ Favorites</div>${RPT.filter(r => st.fav.includes(r.id) && match(r)).map(r => `<div class="flex justify-between items-center gap-2 pl-3 py-1.5 text-xs border-b border-border/50"><button class="text-left truncate" onclick="rcOpen('${r.id}')">📁 ${h(r.name)}</button>${star(r.id)}</div>`).join('')}
        ${CATS.map(c => { const rs = shown.filter(r => r.cat === c); if (!rs.length) return ''; return `<button class="w-full flex justify-between items-center py-2 text-sm font-semibold" onclick="rcCat('${h(c)}')"><span>${RC.closed[c] ? '▶' : '▼'} ${h(c)}</span><span class="text-[11px] text-slate-400">(${rs.length})</span></button>${RC.closed[c] ? '' : rs.map(r => `<div class="flex justify-between items-center gap-2 pl-3 py-1.5 text-xs border-b border-border/50"><button class="text-left truncate" onclick="rcOpen('${r.id}')">📁 ${h(r.name)}</button>${star(r.id)}</div>`).join('')}`; }).join('')}`;
      box.innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
        <div class="text-center"><span class="${CARD} inline-block px-6 py-2 text-xs font-semibold">Total Reports: ${RPT.length}</span></div>
        <input id="rcSearch" class="${FIELD} w-full" style="border-radius:999px;padding:10px 16px" placeholder="🔍 Search Reports..." value="${h(RC.q)}" oninput="rcSearch(this.value)">
        <div class="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
          <aside class="${CARD} max-h-[70vh] overflow-y-auto">${tree}</aside>
          <section class="space-y-3"><div class="flex flex-wrap gap-2 items-center"><button class="${FIELD}" ${RC.tab === 'fav' ? `style="${BT}"` : ''} onclick="RC.tab='fav'; renderReportsView()">⭐ Favorites (${st.fav.length})</button><button class="${FIELD}" ${RC.tab === 'all' ? `style="${BT}"` : ''} onclick="RC.tab='all'; renderReportsView()">All reports</button>
            ${RC.sel.size ? `<span class="text-xs text-slate-400">${RC.sel.size} selected</span><button class="${FIELD}" onclick="rcFavSel()">Add to favourites</button><button class="${FIELD}" onclick="RC.sel.clear(); renderReportsView()">Clear</button>` : ''}</div>
            <div class="${CARD} overflow-x-auto p-0"><table class="w-full text-left text-xs"><thead><tr class="bg-elevated/40 text-slate-300">${['Report Name', 'Category', 'Created By', 'Last Visited'].map(x => `<th class="py-3 px-4 font-semibold">${x}</th>`).join('')}</tr></thead><tbody class="divide-y divide-border/70">
              ${list.map(r => `<tr class="hover:bg-elevated/50"><td class="py-2 px-4"><label class="flex items-center gap-2"><input type="checkbox" aria-label="Select ${h(r.name)}" ${RC.sel.has(r.id) ? 'checked' : ''} onchange="rcSel('${r.id}', this.checked)"><button class="text-left" onclick="rcOpen('${r.id}')">📁 ${h(r.name)}</button></label></td><td class="py-2 px-4">${h(r.cat)}</td><td class="py-2 px-4">System Generated</td><td class="py-2 px-4">${h(when(r.id))}</td></tr>`).join('') || `<tr><td colspan="4" class="py-6 px-4 text-slate-400">${RC.tab === 'fav' && !st.fav.length ? 'No favourites yet. Click a star next to a report.' : 'No reports match your search.'}</td></tr>`}</tbody></table></div></section></div></div>`;
    }

    // --- PAYMENTS AND SERVICES (read-only, from Acacia Books) ---
    const BKP = { q: '' }, BKS = { q: '', type: '' };
    function booksPage(title, sub, body, view) {
      const msg = !cloudConfigOrNull() ? 'Connect in Settings > Cloud Sync to see your Books data.' : BKI.msg;
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"><div class="flex flex-wrap items-center justify-between gap-2"><div><h1 class="text-2xl font-semibold">${title}</h1><p class="text-xs text-slate-400">${sub}${BKI.at ? ' · updated ' + h(BKI.at) : ''}</p></div><button class="${FIELD}" onclick="loadInvoices()">Refresh</button></div>${msg ? `<div class="${CARD} text-xs">${h(msg)}</div>` : ''}${body}</div>`;
      if (!BKI.payments && !BKI.busy && cloudConfigOrNull() && Date.now() - (BKI.last || 0) > 60000) { BKI.last = Date.now(); loadInvoices(); }
    }
    function searchBox(id, val, fn) { return `<input id="${id}" class="${FIELD}" placeholder="Search" value="${h(val)}" oninput="${fn}(this.value)">`; }
    function keepFocus(id) { const i = document.getElementById(id); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    function setPaySearch(v) { BKP.q = v; renderPaymentsView(); keepFocus('paySearch'); }
    function renderPaymentsView() {
      const all = BKI.payments || [], q = nz(BKP.q);
      const list = all.filter(x => inRange(x.date || '') && (!q || nz(x.customer + ' ' + x.ref + ' ' + x.inv + ' ' + x.method).includes(q)));
      const kes = list.filter(x => x.cur === 'KES'), total = kes.reduce((t, x) => t + x.amount, 0);
      const kpi = (l, v) => `<div class="${CARD}"><div class="text-slate-400 text-xs">${l}</div><div class="text-lg font-semibold">${v}</div></div>`;
      booksPage('Payments', 'Customer payments received · live from Acacia Books · read only', `
        <div class="grid gap-3 grid-cols-2">${kpi('Received (KES payments)', bkMoney(total))}${kpi('Payments', list.length)}</div>
        ${searchBox('paySearch', BKP.q, 'setPaySearch')}
        <div class="${CARD} overflow-x-auto p-0"><table class="w-full text-left text-xs"><thead><tr class="border-b border-border text-slate-500">${['Date', 'Customer', 'Amount', 'Method', 'Reference', 'Bank', 'Invoice'].map(x => `<th class="py-3 px-4 font-medium">${x}</th>`).join('')}</tr></thead>
        <tbody class="divide-y divide-border/70">${list.map(x => `<tr><td class="py-2 px-4">${h(x.date)}</td><td class="py-2 px-4">${h(x.customer)}</td><td class="py-2 px-4">${h(x.cur === 'KES' ? bkMoney(x.amount) : x.cur + ' ' + Math.round(x.amount).toLocaleString())}</td><td class="py-2 px-4">${h(x.method)}</td><td class="py-2 px-4">${h(x.ref)}</td><td class="py-2 px-4">${h(x.bank)}</td><td class="py-2 px-4">${h(x.inv)}</td></tr>`).join('') || `<tr><td colspan="7" class="py-6 px-4 text-slate-400">${BKI.payments ? 'No payments match.' : 'Nothing loaded yet.'}</td></tr>`}</tbody></table></div>`);
    }
    function setSvcSearch(v) { BKS.q = v; renderServicesView(); keepFocus('svcSearch'); }
    function renderServicesView() {
      const all = BKI.services || [], q = nz(BKS.q);
      const list = all.filter(x => (!BKS.type || x.type === BKS.type) && (!q || nz(x.name + ' ' + x.sku + ' ' + x.category).includes(q)));
      booksPage('Services', 'Products and services · live from Acacia Books · read only', `
        <div class="flex flex-wrap gap-2">${searchBox('svcSearch', BKS.q, 'setSvcSearch')}<select class="${FIELD}" aria-label="Type" onchange="BKS.type=this.value; renderServicesView()">${['', 'Service', 'Product'].map(o => `<option value="${o}" ${o === BKS.type ? 'selected' : ''}>${o || 'All types'}</option>`).join('')}</select></div>
        <div class="${CARD} overflow-x-auto p-0"><table class="w-full text-left text-xs"><thead><tr class="border-b border-border text-slate-500">${['Name', 'Type', 'SKU', 'Category', 'Unit', 'Price', 'In stock'].map(x => `<th class="py-3 px-4 font-medium">${x}</th>`).join('')}</tr></thead>
        <tbody class="divide-y divide-border/70">${list.map(x => `<tr><td class="py-2 px-4 font-medium">${h(x.name)}</td><td class="py-2 px-4">${h(x.type)}</td><td class="py-2 px-4">${h(x.sku)}</td><td class="py-2 px-4">${h(x.category)}</td><td class="py-2 px-4">${h(x.unit)}</td><td class="py-2 px-4">${x.price ? bkMoney(x.price) : ''}</td><td class="py-2 px-4">${x.type === 'Product' ? h(x.qty) : ''}</td></tr>`).join('') || `<tr><td colspan="7" class="py-6 px-4 text-slate-400">${BKI.services ? 'Nothing found. Stock held per warehouse may not appear here.' : 'Nothing loaded yet.'}</td></tr>`}</tbody></table></div>`);
    }

    // --- TASKS (full manager) ---
    const TK = { f: 'open', q: '', pri: '' };
    const PRI = { High: 0, Medium: 1, Low: 2 };
    function tkAdd() {
      const v = id => document.getElementById(id).value.trim();
      if (!v('tkTitle')) return document.getElementById('tkTitle').focus();
      state.tasks.unshift({ id: 't' + Date.now().toString(36), title: v('tkTitle'), due: v('tkDue') || isoDay(new Date()), priority: v('tkPri') || 'Medium', dealId: v('tkDeal'), done: false, deal: 'General' });
      saveStudio(); renderTasksView();
    }
    function tkSet(id, k, val) { const t = state.tasks.find(x => x.id === id); if (!t) return; if (k === 'title' && !val.trim()) return; t[k] = k === 'done' ? !!val : val; saveStudio(); updateNavBadges(); if (k === 'done' || k === 'due' || k === 'priority') renderTasksView(); }
    function tkDel(id) { state.tasks = state.tasks.filter(x => x.id !== id); saveStudio(); renderTasksView(); }
    function tkClear() { const n = state.tasks.filter(t => t.done).length; if (n && confirm('Delete ' + n + ' completed tasks?')) { state.tasks = state.tasks.filter(t => !t.done); saveStudio(); renderTasksView(); } }
    function tkFilter(k, v) { TK[k] = v; renderTasksView(); if (k === 'q') { const i = document.getElementById('tkSearch'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    function renderTasksView() {
      const t0 = isoDay(new Date()), wk = isoDay(new Date(Date.now() + 7 * 864e5)), day = t => taskDay(t.due);
      const rule = { open: t => !t.done, today: t => !t.done && day(t) === t0, overdue: t => !t.done && day(t) < t0, upcoming: t => !t.done && day(t) > t0 && day(t) <= wk, done: t => t.done, all: () => true };
      const count = k => state.tasks.filter(rule[k]).length, q = nz(TK.q);
      const list = state.tasks.filter(t => rule[TK.f](t) && (!TK.pri || (t.priority || 'Medium') === TK.pri) && (!q || nz(t.title).includes(q))).sort((a, b) => (a.done - b.done) || day(a).localeCompare(day(b)) || (PRI[a.priority || 'Medium'] - PRI[b.priority || 'Medium']));
      const tab = (k, l) => `<button class="${FIELD} ${TK.f === k ? 'border-indigo-400' : ''}" onclick="tkFilter('f', '${k}')">${l} ${count(k)}</button>`;
      const deals = state.deals.filter(d => d.status === 'open');
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2"><h1 class="text-2xl font-semibold">Tasks</h1><button class="${FIELD}" onclick="tkClear()">Clear completed</button></div>
        <div class="${CARD} flex flex-wrap gap-2"><input id="tkTitle" class="${FIELD} flex-1 min-w-[180px]" placeholder="New task"><input id="tkDue" type="date" aria-label="Due date" class="${FIELD}" value="${t0}"><select id="tkPri" aria-label="Priority" class="${FIELD}"><option>Medium</option><option>High</option><option>Low</option></select>
          <select id="tkDeal" aria-label="Related deal" class="${FIELD}"><option value="">No deal</option>${deals.map(d => `<option value="${h(d.id)}">${h(d.title)}</option>`).join('')}</select><button class="${FIELD}" onclick="tkAdd()">+ Add task</button></div>
        <div class="flex flex-wrap gap-2 items-center">${tab('open', 'Open')}${tab('today', 'Today')}${tab('overdue', 'Overdue')}${tab('upcoming', 'Next 7 days')}${tab('done', 'Done')}${tab('all', 'All')}
          <input id="tkSearch" class="${FIELD}" placeholder="Search tasks" value="${h(TK.q)}" oninput="tkFilter('q', this.value)"><select class="${FIELD}" aria-label="Priority filter" onchange="tkFilter('pri', this.value)">${['', 'High', 'Medium', 'Low'].map(o => `<option value="${o}" ${o === TK.pri ? 'selected' : ''}>${o || 'Any priority'}</option>`).join('')}</select></div>
        <div class="${CARD} p-0">${list.map(t => { const od = !t.done && day(t) < t0, dl = state.deals.find(d => d.id === t.dealId);
          return `<div class="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-border/70 text-xs ${t.done ? 'opacity-60' : ''}"><input type="checkbox" aria-label="Done" ${t.done ? 'checked' : ''} onchange="tkSet('${h(t.id)}', 'done', this.checked)">
            <input class="${FIELD} flex-1 min-w-[160px] ${t.done ? 'line-through' : ''}" aria-label="Task" value="${h(t.title)}" onchange="tkSet('${h(t.id)}', 'title', this.value)">
            <input type="date" aria-label="Due" class="${FIELD} ${od ? 'text-rose-400' : ''}" value="${h(day(t))}" onchange="tkSet('${h(t.id)}', 'due', this.value)">
            <select aria-label="Priority" class="${FIELD}" onchange="tkSet('${h(t.id)}', 'priority', this.value)">${['High', 'Medium', 'Low'].map(o => `<option ${o === (t.priority || 'Medium') ? 'selected' : ''}>${o}</option>`).join('')}</select>
            <span class="text-slate-400 w-40 truncate" title="${h(dl ? dl.title : '')}">${dl ? h(dl.title) : ''}</span><button aria-label="Delete task" onclick="tkDel('${h(t.id)}')">✕</button></div>`; }).join('') || '<p class="text-xs text-slate-400 p-4">No tasks here.</p>'}</div></div>`;
    }

    // --- PROPOSALS & CONTRACTS ---
    const DOC = { pq: '', ps: '', cq: '', cs: '' }; let PD = null, CD = null;
    const curOf = code => CURRENCIES[code] || CURRENCIES.USD;
    const dm = (n, code) => curOf(code || state.preferences.currency).symbol + Math.round(n).toLocaleString();
    const nextNo = (list, pre) => pre + String(Math.max(0, ...list.map(x => parseInt(String(x.number).replace(/\D/g, '')) || 0)) + 1).padStart(4, '0');
    const addDays2 = (iso, n) => { const d = new Date((iso || isoDay(new Date())) + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDay(d); };
    const dealOpts = sel => '<option value="">No linked deal</option>' + state.deals.map(d => `<option value="${h(d.id)}" ${d.id === sel ? 'selected' : ''}>${h(d.title)}</option>`).join('');
    const coList = () => `<datalist id="coList">${state.companies.map(c => `<option value="${h(c.name)}">`).join('')}</datalist>`;
    function modal(html) { docClose(); const m = document.createElement('div'); m.id = 'docModal'; m.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto'; m.innerHTML = `<div class="bg-surface border border-border rounded-xl p-5 w-full max-w-3xl text-xs space-y-3" role="dialog">${html}</div>`; document.body.appendChild(m); }
    function docClose() { const m = document.getElementById('docModal'); if (m) m.remove(); }
    const lbl = (t, inner) => `<label class="grid gap-1">${t}${inner}</label>`;
    const inp = (v, on, extra = '') => `<input class="${FIELD} w-full" value="${h(v)}" oninput="${on}" ${extra}>`;
    const statusSel = (list, cur, on) => `<select class="${FIELD} w-full" onchange="${on}">${list.map(o => `<option ${o === cur ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
    const PSTAT = ['Draft', 'Sent', 'Accepted', 'Declined', 'Expired'], CSTAT = ['Draft', 'Active', 'Expired', 'Terminated'];
    const pTotals = p => { const sub = p.items.reduce((t, i) => t + (Number(i.qty) || 0) * (Number(i.price) || 0), 0), tax = sub * (Number(p.tax) || 0) / 100; return { sub, tax, total: sub + tax }; };
    const pStatus = p => (p.status === 'Sent' && p.valid && p.valid < isoDay(new Date())) ? 'Expired' : p.status;

    function propNew(dealId) {
      const d = state.deals.find(x => x.id === dealId) || {};
      PD = { id: 'pr' + Date.now().toString(36), number: nextNo(state.proposals, 'PR-'), title: d.title || '', company: d.company || '', dealId: d.id || '', status: 'Draft', created: isoDay(new Date()), valid: addDays2(null, 30), tax: (JSON.parse(localStorage.getItem('acacia_studio_general') || '{}').tax ?? 16), currency: state.preferences.currency || 'USD', notes: 'Payment due within 30 days of acceptance.', items: [{ desc: d.title || '', qty: 1, price: d.value ? Math.round(d.value * curOf(state.preferences.currency).rate) : 0 }], isNew: true };
      propForm();
    }
    function propEdit(id) { const p = state.proposals.find(x => x.id === id); if (!p) return; PD = JSON.parse(JSON.stringify(p)); propForm(); }
    function propForm() {
      const p = PD;
      modal(`<div class="flex justify-between items-center"><b class="text-sm">${p.isNew ? 'New proposal' : 'Proposal ' + h(p.number)}</b><button aria-label="Close" onclick="docClose()">✕</button></div>
        <div class="grid gap-3 sm:grid-cols-2">${lbl('Title', inp(p.title, 'PD.title=this.value'))}${lbl('Customer', inp(p.company, 'PD.company=this.value', 'list="coList"') + coList())}
          ${lbl('Linked deal', `<select class="${FIELD} w-full" onchange="PD.dealId=this.value">${dealOpts(p.dealId)}</select>`)}${lbl('Status', statusSel(PSTAT, p.status, 'PD.status=this.value'))}
          ${lbl('Valid until', inp(p.valid, 'PD.valid=this.value', 'type="date"'))}${lbl('Tax rate (%)', inp(p.tax, 'PD.tax=Number(this.value)||0; propTot()', 'type="number" min="0" max="100" step="0.1"'))}</div>
        <div id="propItems">${propItemsHtml()}</div><button class="${FIELD}" onclick="PD.items.push({desc:'',qty:1,price:0}); document.getElementById('propItems').innerHTML = propItemsHtml()">+ Add line</button>
        <div id="propTot" class="text-right">${propTotHtml()}</div>
        ${lbl('Terms and notes', `<textarea rows="3" class="${FIELD} w-full" oninput="PD.notes=this.value">${h(p.notes)}</textarea>`)}
        <div class="flex justify-end gap-2"><button class="${FIELD}" onclick="docClose()">Cancel</button><button class="${FIELD}" style="background:#5ee0a0;color:#062015" onclick="propSave()">Save proposal</button></div>`);
    }
    function propItemsHtml() {
      return `<div class="grid gap-2">${PD.items.map((i, n) => `<div class="grid gap-2" style="grid-template-columns:3fr 70px 110px 30px">${inp(i.desc, `PD.items[${n}].desc=this.value`)}${inp(i.qty, `PD.items[${n}].qty=Number(this.value)||0; propTot()`, 'type="number" min="0" aria-label="Quantity"')}${inp(i.price, `PD.items[${n}].price=Number(this.value)||0; propTot()`, 'type="number" min="0" aria-label="Unit price"')}<button aria-label="Remove line" onclick="PD.items.splice(${n},1); document.getElementById('propItems').innerHTML = propItemsHtml(); propTot()">✕</button></div>`).join('')}<div class="grid gap-2 text-slate-500" style="grid-template-columns:3fr 70px 110px 30px"><span>Description</span><span>Qty</span><span>Unit price</span><span></span></div></div>`;
    }
    function propTotHtml() { const t = pTotals(PD); return `Subtotal ${dm(t.sub, PD.currency)} · Tax ${dm(t.tax, PD.currency)} · <b class="text-sm">Total ${dm(t.total, PD.currency)}</b>`; }
    function propTot() { const e = document.getElementById('propTot'); if (e) e.innerHTML = propTotHtml(); }
    function propSave() {
      if (!PD.title.trim() || !PD.company.trim()) return alert('Please enter a title and customer.');
      PD.items = PD.items.filter(i => i.desc.trim() || i.price);
      if (!PD.items.length) return alert('Add at least one line.');
      const old = state.proposals.find(x => x.id === PD.id), becameAccepted = PD.status === 'Accepted' && (!old || old.status !== 'Accepted');
      const rec = { ...PD }; delete rec.isNew;
      if (old) Object.assign(old, rec); else state.proposals.unshift(rec);
      saveStudio(); docClose();
      if (becameAccepted) propAccepted(rec);
      renderProposalsView();
    }
    function propAccepted(p) { const d = state.deals.find(x => x.id === p.dealId); if (d && d.status === 'open' && confirm('Proposal accepted. Mark the linked deal "' + d.title + '" as won?')) { d.status = 'closed'; d.prob = 100; saveStudio(); } }
    function propStatus(id, st) { const p = state.proposals.find(x => x.id === id); if (!p) return; p.status = st; saveStudio(); if (st === 'Accepted') propAccepted(p); renderProposalsView(); }
    function propDup(id) { const p = state.proposals.find(x => x.id === id); if (!p) return; state.proposals.unshift({ ...JSON.parse(JSON.stringify(p)), id: 'pr' + Date.now().toString(36), number: nextNo(state.proposals, 'PR-'), status: 'Draft', created: isoDay(new Date()) }); saveStudio(); renderProposalsView(); }
    function propDel(id) { if (confirm('Delete this proposal?')) { state.proposals = state.proposals.filter(x => x.id !== id); saveStudio(); renderProposalsView(); } }
    function printDoc(html) { const a = document.createElement('div'); a.id = 'printArea'; a.innerHTML = html; document.body.appendChild(a); document.body.classList.add('printing'); window.print(); document.body.classList.remove('printing'); a.remove(); }
    function propPrint(id) {
      const p = state.proposals.find(x => x.id === id); if (!p) return;
      let org = {}; try { org = JSON.parse(localStorage.getItem('acacia_studio_org') || '{}'); } catch (e) {}
      const t = pTotals(p);
      printDoc(`<div style="font-family:system-ui,sans-serif;color:#000;background:#fff;padding:32px;max-width:800px;margin:auto"><h1 style="margin:0">${h(org.name || 'Proposal')}</h1><p style="margin:2px 0 20px">${h([org.address, org.phone, org.email].filter(Boolean).join(' · '))}</p>
        <h2 style="margin:0">Proposal ${h(p.number)}</h2><p><b>${h(p.title)}</b><br>Prepared for: ${h(p.company)}<br>Date: ${h(p.created)} · Valid until: ${h(p.valid)}</p>
        <table style="width:100%;border-collapse:collapse"><thead><tr>${['Description', 'Qty', 'Unit price', 'Amount'].map(x => `<th style="text-align:left;border-bottom:2px solid #000;padding:6px">${x}</th>`).join('')}</tr></thead><tbody>${p.items.map(i => `<tr><td style="padding:6px;border-bottom:1px solid #ccc">${h(i.desc)}</td><td style="padding:6px;border-bottom:1px solid #ccc">${h(i.qty)}</td><td style="padding:6px;border-bottom:1px solid #ccc">${dm(i.price, p.currency)}</td><td style="padding:6px;border-bottom:1px solid #ccc">${dm(i.qty * i.price, p.currency)}</td></tr>`).join('')}</tbody></table>
        <p style="text-align:right">Subtotal ${dm(t.sub, p.currency)}<br>Tax (${h(p.tax)}%) ${dm(t.tax, p.currency)}<br><b style="font-size:18px">Total ${dm(t.total, p.currency)}</b></p><p style="white-space:pre-wrap">${h(p.notes)}</p></div>`);
    }
    function propFromBooks(id) {
      const q = (BKI.quotes || []).find(x => String(x.id) === String(id)); if (!q) return;
      const tot = bkKes(q), st = /accept|won|approved|convert/i.test(q.status || '') ? 'Accepted' : /declin|reject|cancel|void/i.test(q.status || '') ? 'Declined' : /draft/i.test(q.status || '') ? 'Draft' : 'Sent';
      state.proposals.unshift({ id: 'pr' + Date.now().toString(36), number: nextNo(state.proposals, 'PR-'), title: 'Quote ' + q.quoteNumber, company: String(q.customer || ''), dealId: '', status: st, created: bkDay(q.date) || isoDay(new Date()), valid: addDays2(bkDay(q.date), 30), tax: 0, currency: 'KES', notes: 'Imported from Books quote ' + q.quoteNumber, items: [{ desc: 'As per Books quote ' + q.quoteNumber, qty: 1, price: tot }], bkQuote: String(q.quoteNumber) });
      saveStudio(); renderProposalsView();
    }
    function setDocQ(k, v, fn, id) { DOC[k] = v; window[fn](); const i = document.getElementById(id); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    function renderProposalsView() {
      const q = nz(DOC.pq), all = state.proposals.map(p => ({ ...p, st: pStatus(p) })), list = all.filter(p => (!DOC.ps || p.st === DOC.ps) && (!q || nz(p.number + ' ' + p.title + ' ' + p.company).includes(q)));
      const sum = l => l.reduce((t, p) => t + pTotals(p).total, 0), sent = all.filter(p => p.st === 'Sent'), acc = all.filter(p => p.st === 'Accepted'), dec = all.filter(p => p.st === 'Declined');
      const rate = acc.length + dec.length ? Math.round(acc.length / (acc.length + dec.length) * 100) : 0;
      const kpi = (l, v) => `<div class="${CARD}"><div class="text-slate-400 text-xs">${l}</div><div class="text-lg font-semibold">${v}</div></div>`;
      const bk = (BKI.quotes || []).filter(x => x && x.quoteNumber && !state.proposals.some(p => p.bkQuote === String(x.quoteNumber)));
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><h1 class="text-2xl font-semibold">Proposals</h1><p class="text-xs text-slate-400">Build, send, print and track proposals.</p></div><button class="${FIELD}" style="background:#5ee0a0;color:#062015" onclick="propNew()">+ New proposal</button></div>
        <div class="grid gap-3 grid-cols-2 lg:grid-cols-4">${kpi('Drafts', all.filter(p => p.st === 'Draft').length)}${kpi('Awaiting reply', sent.length + ' · ' + dm(sum(sent)))}${kpi('Accepted', acc.length + ' · ' + dm(sum(acc)))}${kpi('Acceptance rate', rate + '%')}</div>
        <div class="flex flex-wrap gap-2"><input id="propSearch" class="${FIELD}" placeholder="Search proposals" value="${h(DOC.pq)}" oninput="setDocQ('pq', this.value, 'renderProposalsView', 'propSearch')"><select class="${FIELD}" aria-label="Status" onchange="DOC.ps=this.value; renderProposalsView()">${['', ...PSTAT].map(o => `<option value="${o}" ${o === DOC.ps ? 'selected' : ''}>${o || 'All statuses'}</option>`).join('')}</select></div>
        <div class="${CARD} overflow-x-auto p-0"><table class="w-full text-left text-xs"><thead><tr class="border-b border-border text-slate-500">${['No.', 'Title', 'Customer', 'Total', 'Valid until', 'Status', ''].map(x => `<th class="py-3 px-4 font-medium">${x}</th>`).join('')}</tr></thead><tbody class="divide-y divide-border/70">
        ${list.map(p => `<tr><td class="py-2 px-4 font-medium">${h(p.number)}</td><td class="py-2 px-4">${h(p.title)}</td><td class="py-2 px-4">${h(p.company)}</td><td class="py-2 px-4">${dm(pTotals(p).total, p.currency)}</td><td class="py-2 px-4">${h(p.valid)}</td>
          <td class="py-2 px-4"><select aria-label="Status" class="${FIELD}" onchange="propStatus('${h(p.id)}', this.value)">${PSTAT.map(o => `<option ${o === p.st ? 'selected' : ''}>${o}</option>`).join('')}</select></td>
          <td class="py-2 px-4 whitespace-nowrap"><button class="${FIELD}" onclick="propEdit('${h(p.id)}')">Edit</button> <button class="${FIELD}" onclick="propPrint('${h(p.id)}')">Print</button> <button class="${FIELD}" onclick="propDup('${h(p.id)}')">Copy</button>${p.st === 'Accepted' ? ` <button class="${FIELD}" onclick="ctrNew('${h(p.id)}')">Contract</button>` : ''} <button aria-label="Delete" onclick="propDel('${h(p.id)}')">✕</button></td></tr>`).join('') || '<tr><td colspan="7" class="py-6 px-4 text-slate-400">No proposals yet. Click New proposal.</td></tr>'}</tbody></table></div>
        ${bk.length ? `<div class="${CARD} text-xs"><b>Quotes in Books (${bk.length})</b>${bk.slice(0, 10).map(x => `<div class="flex justify-between items-center gap-2 py-2 border-t border-border mt-2"><span>${h(x.quoteNumber)} · ${h(x.customer)} · ${bkMoney(bkKes(x))} · ${h(x.status || '')}</span><button class="${FIELD}" onclick="propFromBooks('${h(x.id)}')">Import</button></div>`).join('')}</div>` : ''}</div>`;
      if (!BKI.quotes && !BKI.busy && cloudConfigOrNull() && Date.now() - (BKI.last || 0) > 60000) { BKI.last = Date.now(); loadInvoices(); }
    }

    function ctrNew(proposalId) {
      const p = state.proposals.find(x => x.id === proposalId) || {}, t = p.items ? pTotals(p) : { total: 0 };
      CD = { id: 'ct' + Date.now().toString(36), number: nextNo(state.contracts, 'CT-'), title: p.title || '', company: p.company || '', dealId: p.dealId || '', value: Math.round(t.total), currency: p.currency || state.preferences.currency || 'USD', start: isoDay(new Date()), end: addDays2(null, 365), status: 'Draft', renew: false, notice: 30, terms: '', proposalId: proposalId || '', isNew: true };
      ctrForm();
    }
    function ctrEdit(id) { const c = state.contracts.find(x => x.id === id); if (!c) return; CD = JSON.parse(JSON.stringify(c)); ctrForm(); }
    function ctrForm() {
      const c = CD;
      modal(`<div class="flex justify-between items-center"><b class="text-sm">${c.isNew ? 'New contract' : 'Contract ' + h(c.number)}</b><button aria-label="Close" onclick="docClose()">✕</button></div>
        <div class="grid gap-3 sm:grid-cols-2">${lbl('Title', inp(c.title, 'CD.title=this.value'))}${lbl('Customer', inp(c.company, 'CD.company=this.value', 'list="coList"') + coList())}
          ${lbl('Linked deal', `<select class="${FIELD} w-full" onchange="CD.dealId=this.value">${dealOpts(c.dealId)}</select>`)}${lbl('Status', statusSel(CSTAT, c.status, 'CD.status=this.value'))}
          ${lbl('Value (' + h(c.currency) + ')', inp(c.value, 'CD.value=Number(this.value)||0', 'type="number" min="0"'))}${lbl('Renewal notice (days)', inp(c.notice, 'CD.notice=Number(this.value)||0', 'type="number" min="0"'))}
          ${lbl('Start date', inp(c.start, 'CD.start=this.value', 'type="date"'))}${lbl('End date', inp(c.end, 'CD.end=this.value', 'type="date"'))}</div>
        <label class="flex items-center gap-2"><input type="checkbox" ${c.renew ? 'checked' : ''} onchange="CD.renew=this.checked"> Renews automatically</label>
        ${lbl('Terms and notes', `<textarea rows="4" class="${FIELD} w-full" oninput="CD.terms=this.value">${h(c.terms)}</textarea>`)}
        <div class="flex justify-end gap-2"><button class="${FIELD}" onclick="docClose()">Cancel</button><button class="${FIELD}" style="background:#5ee0a0;color:#062015" onclick="ctrSave()">Save contract</button></div>`);
    }
    function ctrSave() {
      if (!CD.title.trim() || !CD.company.trim()) return alert('Please enter a title and customer.');
      if (CD.end && CD.start && CD.end < CD.start) return alert('The end date is before the start date.');
      const old = state.contracts.find(x => x.id === CD.id), rec = { ...CD }; delete rec.isNew;
      if (old) Object.assign(old, rec); else state.contracts.unshift(rec);
      saveStudio(); docClose(); switchView('contracts');
    }
    function ctrRenew(id) { const c = state.contracts.find(x => x.id === id); if (!c) return; const len = Math.max(30, Math.round((new Date(c.end) - new Date(c.start)) / 864e5)); c.start = addDays2(c.end, 1); c.end = addDays2(c.start, len); c.status = 'Active'; saveStudio(); renderContractsView(); }
    function ctrDel(id) { if (confirm('Delete this contract?')) { state.contracts = state.contracts.filter(x => x.id !== id); saveStudio(); renderContractsView(); } }
    const cStatus = c => (c.status === 'Active' && c.end && c.end < isoDay(new Date())) ? 'Expired' : c.status;
    function renderContractsView() {
      const t0 = isoDay(new Date()), soon = addDays2(null, 60), q = nz(DOC.cq);
      const all = state.contracts.map(c => ({ ...c, st: cStatus(c), expiring: cStatus(c) === 'Active' && c.end && c.end <= soon })), list = all.filter(c => (!DOC.cs || c.st === DOC.cs) && (!q || nz(c.number + ' ' + c.title + ' ' + c.company).includes(q)));
      const active = all.filter(c => c.st === 'Active'), exp = all.filter(c => c.expiring);
      const kpi = (l, v, cls = '') => `<div class="${CARD}"><div class="text-slate-400 text-xs">${l}</div><div class="text-lg font-semibold ${cls}">${v}</div></div>`;
      const valueOf = l => l.reduce((t, c) => t + (c.currency === (state.preferences.currency || 'USD') ? Number(c.value) || 0 : 0), 0);
      document.getElementById('viewContainer').innerHTML = `<div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2"><div><h1 class="text-2xl font-semibold">Contracts</h1><p class="text-xs text-slate-400">Track terms, values and renewals.</p></div><button class="${FIELD}" style="background:#5ee0a0;color:#062015" onclick="ctrNew()">+ New contract</button></div>
        <div class="grid gap-3 grid-cols-2 lg:grid-cols-4">${kpi('Active', active.length)}${kpi('Expiring in 60 days', exp.length, exp.length ? 'text-amber-400' : '')}${kpi('Active value', dm(valueOf(active)))}${kpi('Expired', all.filter(c => c.st === 'Expired').length)}</div>
        ${exp.length ? `<div class="${CARD} text-xs"><b>Renewals due soon</b>${exp.map(c => `<div class="flex justify-between items-center gap-2 py-2 border-t border-border mt-2"><span>${h(c.number)} · ${h(c.company)} · ends ${h(c.end)}</span><button class="${FIELD}" onclick="ctrRenew('${h(c.id)}')">Renew</button></div>`).join('')}</div>` : ''}
        <div class="flex flex-wrap gap-2"><input id="ctrSearch" class="${FIELD}" placeholder="Search contracts" value="${h(DOC.cq)}" oninput="setDocQ('cq', this.value, 'renderContractsView', 'ctrSearch')"><select class="${FIELD}" aria-label="Status" onchange="DOC.cs=this.value; renderContractsView()">${['', ...CSTAT].map(o => `<option value="${o}" ${o === DOC.cs ? 'selected' : ''}>${o || 'All statuses'}</option>`).join('')}</select></div>
        <div class="${CARD} overflow-x-auto p-0"><table class="w-full text-left text-xs"><thead><tr class="border-b border-border text-slate-500">${['No.', 'Title', 'Customer', 'Value', 'Start', 'End', 'Status', ''].map(x => `<th class="py-3 px-4 font-medium">${x}</th>`).join('')}</tr></thead><tbody class="divide-y divide-border/70">
        ${list.map(c => `<tr><td class="py-2 px-4 font-medium">${h(c.number)}</td><td class="py-2 px-4">${h(c.title)}</td><td class="py-2 px-4">${h(c.company)}</td><td class="py-2 px-4">${dm(c.value, c.currency)}</td><td class="py-2 px-4">${h(c.start)}</td><td class="py-2 px-4 ${c.expiring ? 'text-amber-400' : ''}">${h(c.end)}</td><td class="py-2 px-4">${h(c.st)}${c.renew ? ' · auto-renew' : ''}</td>
          <td class="py-2 px-4 whitespace-nowrap"><button class="${FIELD}" onclick="ctrEdit('${h(c.id)}')">Edit</button> <button class="${FIELD}" onclick="ctrRenew('${h(c.id)}')">Renew</button> <button aria-label="Delete" onclick="ctrDel('${h(c.id)}')">✕</button></td></tr>`).join('') || '<tr><td colspan="8" class="py-6 px-4 text-slate-400">No contracts yet. Accept a proposal and click Contract, or add one here.</td></tr>'}</tbody></table></div></div>`;
    }

    // --- DEALS VIEW ---
    function renderDealsView() {
      const container = document.getElementById('viewContainer');
      const filtered = getFilteredDeals();

      const openCount = rangedDeals().filter(d => d.status === 'open').length;
      const closedCount = rangedDeals().filter(d => d.status === 'closed').length;
      const favCount = rangedDeals().filter(d => d.favorite).length;
      const allCount = rangedDeals().length;

      const totalValue = filtered.reduce((sum, d) => sum + d.value, 0);
      const weightedValue = filtered.reduce((sum, d) => sum + (d.value * (d.prob / 100)), 0);

      updateNavBadges();

      container.innerHTML = `
        <header class="px-4 sm:px-6 pt-5 pb-3 border-b border-border/70 shrink-0 bg-canvas">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div class="flex items-center gap-2.5">
              <h1 class="text-lg font-semibold text-white tracking-tight">Deals</h1>
              <span class="text-xs font-medium px-2 py-0.5 rounded-full bg-elevated text-slate-300 border border-border">${filtered.length}</span>
            </div>
            <div class="flex items-center gap-2">
              <select onchange="setCurrency(this.value)" title="Display Currency" class="bg-surface border border-border rounded-lg px-2.5 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-accent cursor-pointer">
                ${Object.entries(CURRENCIES).map(([code, c]) => `<option value="${code}" ${(state.preferences.currency || 'USD') === code ? 'selected' : ''}>${code} (${c.symbol.trim()})</option>`).join('')}
              </select>
              <button onclick="openNewDealModal()" class="inline-flex items-center gap-1.5 text-xs font-medium bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-3.5 py-2 rounded-lg shadow-lg shadow-indigo-500/20 transition-all cursor-pointer">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i> New deal
              </button>
            </div>
          </div>

          <div class="flex items-center gap-5 text-xs overflow-x-auto pb-1">
            ${[
              { id: 'open', label: 'Open deals', count: openCount },
              { id: 'closed', label: 'Closed', count: closedCount },
              { id: 'favorites', label: 'Favorites', count: favCount },
              { id: 'all', label: 'All deals', count: allCount },
            ].map(t => `
              <button onclick="state.dealTab='${t.id}'; renderDealsView();" class="pb-2 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${state.dealTab === t.id ? 'border-accent text-white font-medium' : 'border-transparent text-slate-400 hover:text-slate-200'}">
                ${t.label} <span class="text-[10px] px-1.5 py-0.5 rounded-full ${state.dealTab === t.id ? 'bg-indigo-500/20 text-indigo-300' : 'bg-elevated text-slate-400'}">${t.count}</span>
              </button>
            `).join('')}
          </div>
        </header>

        <div class="px-4 sm:px-6 py-3 border-b border-border/60 flex flex-wrap items-center justify-between gap-2.5 shrink-0 bg-canvas">
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <div class="relative">
              <i data-lucide="search" class="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2"></i>
              <input type="text" value="${state.searchQuery}" oninput="state.searchQuery=this.value; renderDealsView();" placeholder="Search deals..." class="bg-surface border border-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-accent w-44" />
            </div>
            <select onchange="state.filterOwner=this.value; renderDealsView();" class="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-accent">
              <option ${state.filterOwner === 'All owners' ? 'selected' : ''}>All owners</option>
              ${Object.keys(OWNERS).map(o => `<option ${state.filterOwner === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
            <select onchange="state.filterRegion=this.value; renderDealsView();" class="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-accent">
              <option ${state.filterRegion === 'All regions' ? 'selected' : ''}>All regions</option>
              <option ${state.filterRegion === 'North America' ? 'selected' : ''}>North America</option>
              <option ${state.filterRegion === 'Europe' ? 'selected' : ''}>Europe</option>
              <option ${state.filterRegion === 'EMEA' ? 'selected' : ''}>EMEA</option>
              <option ${state.filterRegion === 'APAC' ? 'selected' : ''}>APAC</option>
            </select>
            <select onchange="state.sortBy=this.value; renderDealsView();" class="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-accent">
              <option value="default" ${state.sortBy === 'default' ? 'selected' : ''}>Default order</option>
              <option value="high" ${state.sortBy === 'high' ? 'selected' : ''}>Value: High to Low</option>
              <option value="low" ${state.sortBy === 'low' ? 'selected' : ''}>Value: Low to High</option>
              <option value="prob" ${state.sortBy === 'prob' ? 'selected' : ''}>Highest Probability</option>
            </select>
          </div>
          <div class="flex items-center gap-3 text-xs">
            <div class="hidden xl:flex items-center gap-2 text-slate-400">
              <span>Pipeline: <strong class="text-white font-semibold">${formatCurrency(totalValue)}</strong></span>
              <span class="text-slate-600">·</span>
              <span>Weighted: <strong class="text-indigo-300 font-semibold">${formatCurrency(Math.round(weightedValue))}</strong></span>
            </div>
            <div class="flex items-center bg-surface border border-border rounded-lg p-0.5">
              <button onclick="state.viewMode='board'; renderDealsView();" class="px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-colors ${state.viewMode === 'board' ? 'bg-elevated text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}">
                <i data-lucide="kanban" class="w-3.5 h-3.5"></i> Board
              </button>
              <button onclick="state.viewMode='list'; renderDealsView();" class="px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-colors ${state.viewMode === 'list' ? 'bg-elevated text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}">
                <i data-lucide="list" class="w-3.5 h-3.5"></i> List
              </button>
            </div>
          </div>
        </div>

        <div class="flex-1 overflow-auto p-4 sm:p-6">
          ${state.viewMode === 'board' ? `
            <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start min-h-full">
              ${STAGES.map(stage => {
                const colDeals = filtered.filter(d => d.stage === stage.id);
                const colSum = colDeals.reduce((s, d) => s + d.value, 0);
                return `
                  <div class="kanban-col bg-surface/60 border border-border rounded-xl p-3 flex flex-col gap-2.5 min-h-[200px]">
                    <div class="flex items-center justify-between px-1 pb-1">
                      <div class="flex items-center gap-2">
                        <span class="w-2 h-2 rounded-full ${stage.color}"></span>
                        <span class="text-xs font-semibold text-white">${stage.id}</span>
                        <span class="text-[10px] px-1.5 py-0.5 rounded-full bg-elevated text-slate-400 border border-border">${colDeals.length}</span>
                      </div>
                      <span class="text-[11px] font-medium text-slate-400">${formatCurrency(colSum)}</span>
                    </div>
                    <div class="space-y-2.5">
                      ${colDeals.map(d => {
                        const ownerInfo = OWNERS[d.owner] || { initials: 'JM', color: 'bg-indigo-600' };
                        return `
                          <div class="deal-card bg-elevated border border-border rounded-xl p-3.5 cursor-pointer space-y-2.5">
                            <div class="flex items-start justify-between gap-2">
                              <div>
                                <div class="text-[11px] font-medium text-slate-400">${d.company}</div>
                                <div class="text-xs font-semibold text-white mt-0.5 leading-snug">${d.title}</div>
                              </div>
                              <div class="w-6 h-6 rounded-full ${ownerInfo.color} flex items-center justify-center text-[9px] font-semibold text-white shrink-0" title="${d.owner}">${ownerInfo.initials}</div>
                            </div>
                            <div class="flex items-center justify-between pt-1">
                              <span class="text-sm font-semibold text-white">${formatCurrency(d.value)}</span>
                              <span class="text-[10px] font-medium px-1.5 py-0.5 rounded ${stage.bgSoft} ${stage.text}">${d.prob}%</span>
                            </div>
                            <div class="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-border/60">
                              <span>${d.region}</span>
                              <span>${formatDateShort(d.closeDate)}</span>
                            </div>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="bg-surface border border-border rounded-xl overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr class="border-b border-border text-[11px] uppercase tracking-wider text-slate-500 bg-elevated/40">
                      <th class="py-3 px-4 font-medium">Deal</th>
                      <th class="py-3 px-4 font-medium">Company</th>
                      <th class="py-3 px-4 font-medium">Stage</th>
                      <th class="py-3 px-4 font-medium">Value</th>
                      <th class="py-3 px-4 font-medium">Prob.</th>
                      <th class="py-3 px-4 font-medium">Owner</th>
                      <th class="py-3 px-4 font-medium">Close Date</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border/70">
                    ${filtered.map(d => `
                      <tr class="hover:bg-elevated/40 transition-colors">
                        <td class="py-3 px-4 font-medium text-white">${d.title}</td>
                        <td class="py-3 px-4 text-slate-300">${d.company}</td>
                        <td class="py-3 px-4 text-slate-300">${d.stage}</td>
                        <td class="py-3 px-4 font-semibold text-white">${formatCurrency(d.value)}</td>
                        <td class="py-3 px-4 text-indigo-300">${d.prob}%</td>
                        <td class="py-3 px-4 text-slate-300">${d.owner}</td>
                        <td class="py-3 px-4 text-slate-400">${formatDateShort(d.closeDate)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `}
        </div>
      `;
      lucide.createIcons();
    }

    // --- OVERVIEW DASHBOARD ---
    let QUARTER_TARGET = Number(localStorage.getItem('acacia_studio_target')) || 500000; // set in Settings > General (USD)

    function exportDealsCsv() {
      const cols = ['title','company','value','stage','status','closeDate','owner','region'];
      const csv = [cols.join(',')].concat(getDashboardDeals().map(d => cols.map(c => '"' + String(d[c] ?? '').replace(/"/g, '""') + '"').join(','))).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = 'acacia-deals.csv'; a.click();
    }

    function renderOverview(container) {
      const deals = getDashboardDeals(), money = v => formatCurrency(Math.round(v));
      const sum = l => l.reduce((t, d) => t + d.value, 0);
      const open = deals.filter(d => d.status === 'open'), won = deals.filter(d => d.status === 'closed');
      const now = new Date(), year = range.to ? +range.to.slice(0, 4) : now.getFullYear(), q = Math.floor(now.getMonth() / 3);
      const inYear = won.filter(d => d.closeDate.startsWith(year + '-'));
      const months = Array.from({ length: 12 }, (_, i) => inYear.filter(d => +d.closeDate.slice(5, 7) === i + 1));
      const max = Math.max(1, QUARTER_TARGET / 3, ...months.map(sum));
      const booked = sum(months.slice(q * 3, q * 3 + 3).flat()), pct = booked / QUARTER_TARGET * 100;
      const daysLeft = Math.ceil((new Date(year, q * 3 + 3, 1) - now) / 864e5);
      const soon = open.filter(d => { const x = new Date(d.closeDate) - now; return x > -864e5 && x <= 7 * 864e5; });
      const group = key => Object.entries(open.reduce((m, d) => ((m[d[key]] = m[d[key]] || []).push(d), m), {}));
      const bars = (entries, total) => entries.map(([name, l]) => `
        <div><div class="flex justify-between text-xs mb-1.5"><span>${name} <span class="ov-dim">· ${l.length} deals</span></span><span>${money(sum(l))}</span></div>
        <div class="ov-hatch h-3 rounded" style="width:${Math.max(3, sum(l) / total * 100)}%"></div></div>`).join('') || '<p class="text-xs ov-dim">No open deals yet.</p>';
      const ticks = Array.from({ length: 21 }, (_, i) => `<line x1="100" y1="12" x2="100" y2="38" stroke-width="7" stroke-linecap="round" transform="rotate(${-120 + i * 12} 100 100)" stroke="${i < Math.round(Math.min(pct, 100) / 100 * 21) ? '#5ee0a0' : 'var(--border-color)'}"/>`).join('');
      const kpis = [['briefcase', money(sum(open)), 'Open pipeline', open.length + ' deals'],
        ['scale', money(open.reduce((t, d) => t + d.value * d.prob / 100, 0)), 'Weighted forecast', 'by win probability'],
        ['target', (deals.length ? Math.round(won.length / deals.length * 100) : 0) + '%', 'Won deals', won.length + ' of ' + deals.length],
        ['tag', money(open.length ? sum(open) / open.length : 0), 'Average deal', 'open deals']];

      container.innerHTML = `
      <div class="ov flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div><p class="text-xs ov-dim">Overview — ${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1 class="text-3xl font-semibold tracking-tight">Hello, ${state.dashboardOwner === 'All owners' ? 'Joseph' : state.dashboardOwner.split(' ')[0]}</h1>
            <p class="text-xs ov-dim">${soon.length} deals close this week, worth ${money(sum(soon))}</p></div>
          <div class="flex gap-2">
            <select aria-label="Owner" class="ov-btn" onchange="state.dashboardOwner=this.value; renderDashboardView('executive')">
              ${['All owners', ...Object.keys(OWNERS)].map(o => `<option ${state.dashboardOwner === o ? 'selected' : ''}>${o}</option>`).join('')}</select>
            <button class="ov-btn" onclick="exportDealsCsv()">↓ Export</button>
            <button class="ov-btn ov-main" onclick="openNewDealModal()">+ New deal</button>
          </div>
        </div>
        <div class="grid lg:grid-cols-3 gap-4">
          <section class="ov-card lg:col-span-2 py-6">
            <p class="text-xs ov-dim">Revenue booked · ${year} won deals</p>
            <p class="text-2xl font-semibold mb-3">${money(sum(inYear))}</p>
            <div class="relative flex items-end gap-2 h-80">
              <div class="absolute inset-x-0 border-t border-amber-400/70" style="bottom:${QUARTER_TARGET / 3 / max * 100}%"><span class="absolute right-0 -top-4 text-[10px] text-amber-400">Monthly goal ${money(QUARTER_TARGET / 3)}</span></div>
              ${months.map((l, i) => `<div tabindex="0" class="flex-1 h-full flex items-end" title="${new Date(year, i).toLocaleString('en', { month: 'short' })}: ${money(sum(l))}"><div class="ov-hatch w-full rounded-t-md" style="height:${Math.max(1, sum(l) / max * 100)}%"></div></div>`).join('')}
            </div>
            <div class="flex gap-2 mt-1">${'JFMAMJJASOND'.split('').map(m => `<span class="flex-1 text-center text-[10px] ov-dim">${m}</span>`).join('')}</div>
          </section>
          <section class="ov-card">
            <p class="text-xs ov-dim">Quarter target · Q${q + 1} ${year}</p>
            <svg viewBox="0 0 200 160" class="w-full max-w-[300px] mx-auto my-6">${ticks}
              <text x="100" y="105" text-anchor="middle" font-size="28" font-weight="600" fill="var(--text-primary)">${pct.toFixed(1)}%</text>
              <text x="100" y="124" text-anchor="middle" font-size="11" fill="var(--text-secondary)">of ${money(QUARTER_TARGET)}</text></svg>
            <div class="grid grid-cols-2 gap-2 text-xs">
              <div class="ov-btn"><span class="ov-dim">Booked</span><br><b>${money(booked)}</b></div>
              <div class="ov-btn"><span class="ov-dim">To go · ${daysLeft} days</span><br><b>${money(Math.max(0, QUARTER_TARGET - booked))}</b></div></div>
          </section>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${kpis.map(([icon, v, label, note]) => `
          <section class="ov-card py-8"><i data-lucide="${icon}" class="w-4 h-4 text-emerald-400 mb-3"></i><p class="text-xl font-semibold">${v}</p><p class="text-xs">${label}</p><p class="text-[11px] ov-dim">${note}</p></section>`).join('')}</div>
        <div class="grid lg:grid-cols-2 gap-4">
          <section class="ov-card space-y-4 min-h-[220px]"><div class="flex justify-between text-sm"><span>Pipeline by stage</span><button class="text-xs text-emerald-400" onclick="switchView('deals')">View deals</button></div>${bars(group('stage'), sum(open))}</section>
          <section class="ov-card space-y-4 min-h-[220px]"><p class="text-sm">Top markets</p>${bars(group('region').sort((a, b) => sum(b[1]) - sum(a[1])), sum(open))}</section>
        </div>
      </div>`;
      if (window.lucide) lucide.createIcons();
    }

    // --- DASHBOARD SUBMODULE VIEW ---
    function renderDashboardView(subTab = 'executive') {
      destroyActiveCharts();
      const container = document.getElementById('viewContainer');
      if (subTab === 'executive') return renderOverview(container);
      const deals = getDashboardDeals();
      const openDeals = deals.filter(d => d.status === 'open');
      const closedDeals = deals.filter(d => d.status === 'closed');
      const mult = getDateRangeMultiplier();

      const totalPipe = openDeals.reduce((s, d) => s + d.value, 0);
      const weightedPipe = openDeals.reduce((s, d) => s + (d.value * (d.prob / 100)), 0);
      const winRate = deals.length > 0 ? Math.round((closedDeals.length / deals.length) * 100) : 0;
      const avgDeal = openDeals.length > 0 ? Math.round(totalPipe / openDeals.length) : 0;

      container.innerHTML = `
        <header class="px-4 sm:px-6 pt-5 pb-3 border-b border-border/70 shrink-0 bg-canvas">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h1 class="text-lg font-semibold text-white tracking-tight">Dashboard</h1>
              <p class="text-xs text-slate-400 mt-0.5">Live pipeline analytics and team performance · Synced ${state.lastSyncedAt}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select onchange="state.dashboardOwner=this.value; renderDashboardView('${subTab}');" class="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-accent">
                <option ${state.dashboardOwner === 'All owners' ? 'selected' : ''}>All owners</option>
                ${Object.keys(OWNERS).map(o => `<option ${state.dashboardOwner === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <button onclick="openNewDealModal()" class="inline-flex items-center gap-1.5 text-xs font-medium bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-3 py-1.5 rounded-lg shadow-lg transition-all">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i> New deal
              </button>
            </div>
          </div>

          <div class="flex items-center gap-5 text-xs overflow-x-auto pb-1">
            ${[
              { id: 'executive', view: 'dashboard-executive', label: 'Executive Overview' },
              { id: 'analytics', view: 'dashboard-analytics', label: 'Sales Analytics' },
              { id: 'team', view: 'dashboard-team', label: 'Team Performance' },
              { id: 'forecast', view: 'dashboard-forecast', label: 'Activity & Forecast' },
            ].map(t => `
              <button onclick="switchView('${t.view}')" class="pb-2 border-b-2 whitespace-nowrap transition-colors ${subTab === t.id ? 'border-accent text-white font-medium' : 'border-transparent text-slate-400 hover:text-slate-200'}">
                ${t.label}
              </button>
            `).join('')}
          </div>
        </header>

        <div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div class="bg-surface border border-border rounded-xl p-4">
              <div class="text-[11px] text-slate-400 mb-1">Total Pipeline</div>
              <div class="text-lg font-semibold text-white tracking-tight">${formatCurrency(totalPipe)}</div>
            </div>
            <div class="bg-surface border border-border rounded-xl p-4">
              <div class="text-[11px] text-slate-400 mb-1">Weighted Forecast</div>
              <div class="text-lg font-semibold text-indigo-300 tracking-tight">${formatCurrency(Math.round(weightedPipe))}</div>
            </div>
            <div class="bg-surface border border-border rounded-xl p-4">
              <div class="text-[11px] text-slate-400 mb-1">Win Rate</div>
              <div class="text-lg font-semibold text-white tracking-tight">${winRate}%</div>
            </div>
            <div class="bg-surface border border-border rounded-xl p-4">
              <div class="text-[11px] text-slate-400 mb-1">Avg Deal Size</div>
              <div class="text-lg font-semibold text-white tracking-tight">${formatCurrency(avgDeal)}</div>
            </div>
            <div class="bg-surface border border-border rounded-xl p-4">
              <div class="text-[11px] text-slate-400 mb-1">Active Deals</div>
              <div class="text-lg font-semibold text-white tracking-tight">${openDeals.length}</div>
              <div class="text-[10px] text-slate-500 mt-1.5">${closedDeals.length} closed won</div>
            </div>
          </div>

          <div id="dashboardSubContent"></div>
        </div>
      `;

      const subEl = document.getElementById('dashboardSubContent');
      if (subTab === 'executive') renderExecutiveSubContent(subEl, openDeals, mult);
      else if (subTab === 'analytics') renderAnalyticsSubContent(subEl, openDeals);
      else if (subTab === 'team') renderTeamSubContent(subEl);
      else if (subTab === 'forecast') renderForecastSubContent(subEl, openDeals);

      lucide.createIcons();
    }

    function renderExecutiveSubContent(el, openDeals, mult) {
      el.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="lg:col-span-2 bg-surface border border-border rounded-xl p-5">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h2 class="text-sm font-semibold text-white">Monthly Revenue &amp; Pipeline Trend</h2>
                <p class="text-[11px] text-slate-400 mt-0.5">Performance overview</p>
              </div>
            </div>
            <div class="h-64 w-full"><canvas id="execTrendChart"></canvas></div>
          </div>
          <div class="bg-surface border border-border rounded-xl p-5">
            <h2 class="text-sm font-semibold text-white mb-1">Deals by Stage</h2>
            <p class="text-[11px] text-slate-400 mb-4">Distribution of open deals</p>
            <div class="h-56 w-full flex items-center justify-center"><canvas id="execDonutChart"></canvas></div>
          </div>
        </div>
      `;

      const pal = getChartPalette();
      const baseTrend = [0,0,0,0,0,0];
      const pipeTrend = [0,0,0,0,0,0];

      const trendCtx = document.getElementById('execTrendChart');
      if (trendCtx && window.Chart) {
        activeCharts.push(new Chart(trendCtx, {
          type: 'line',
          data: {
            labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            datasets: [
              { label: 'Pipeline ($K)', data: pipeTrend, borderColor: pal.accent, backgroundColor: pal.accent + '22', fill: true, tension: 0.35, borderWidth: 2, pointRadius: 3 },
              { label: 'Closed Revenue ($K)', data: baseTrend, borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.12)', fill: true, tension: 0.35, borderWidth: 2, pointRadius: 3 },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: pal.text, boxWidth: 10, font: { size: 11 } } } },
            scales: {
              x: { grid: { color: pal.grid }, ticks: { color: pal.text, font: { size: 11 } } },
              y: { grid: { color: pal.grid }, ticks: { color: pal.text, font: { size: 11 }, callback: v => '$' + v + 'K' } },
            },
          },
        }));
      }

      const donutCtx = document.getElementById('execDonutChart');
      if (donutCtx && window.Chart) {
        activeCharts.push(new Chart(donutCtx, {
          type: 'doughnut',
          data: {
            labels: STAGES.map(s => s.id),
            datasets: [{
              data: STAGES.map(s => openDeals.filter(d => d.stage === s.id).length),
              backgroundColor: ['#38bdf8', '#fbbf24', '#a78bfa', '#34d399'],
              borderColor: pal.surface,
              borderWidth: 3,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: { legend: { position: 'bottom', labels: { color: pal.text, boxWidth: 10, font: { size: 11 } } } },
          },
        }));
      }
    }

    function renderAnalyticsSubContent(el, openDeals) {
      el.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="bg-surface border border-border rounded-xl p-5">
            <h2 class="text-sm font-semibold text-white mb-1">Stage Conversion Funnel</h2>
            <p class="text-[11px] text-slate-400 mb-4">Active opportunity volume moving through the pipeline</p>
            <div class="h-64 w-full"><canvas id="funnelBarChart"></canvas></div>
          </div>
          <div class="bg-surface border border-border rounded-xl p-5">
            <h2 class="text-sm font-semibold text-white mb-1">Deal Value Distribution by Stage</h2>
            <p class="text-[11px] text-slate-400 mb-4">Total USD value held in each stage</p>
            <div class="h-64 w-full"><canvas id="valueBarChart"></canvas></div>
          </div>
        </div>
      `;

      const pal = getChartPalette();
      const funnelCtx = document.getElementById('funnelBarChart');
      if (funnelCtx && window.Chart) {
        activeCharts.push(new Chart(funnelCtx, {
          type: 'bar',
          data: {
            labels: STAGES.map(s => s.id),
            datasets: [{ label: 'Deals Count', data: STAGES.map(s => openDeals.filter(d => d.stage === s.id).length), backgroundColor: ['#38bdf8', '#fbbf24', '#a78bfa', '#34d399'], borderRadius: 6 }],
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { color: pal.grid }, ticks: { color: pal.text, stepSize: 1 } },
              y: { grid: { display: false }, ticks: { color: pal.text } },
            },
          },
        }));
      }

      const valCtx = document.getElementById('valueBarChart');
      if (valCtx && window.Chart) {
        activeCharts.push(new Chart(valCtx, {
          type: 'bar',
          data: {
            labels: STAGES.map(s => s.id),
            datasets: [{ label: 'Stage Value ($)', data: STAGES.map(s => openDeals.filter(d => d.stage === s.id).reduce((sum, d) => sum + d.value, 0)), backgroundColor: pal.accent, borderRadius: 6 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { color: pal.text } },
              y: { grid: { color: pal.grid }, ticks: { color: pal.text, callback: v => '$' + (v / 1000) + 'K' } },
            },
          },
        }));
      }
    }

    function renderTeamSubContent(el) {
      const rows = state.users.map(u => {
        const userDeals = rangedDeals().filter(d => d.owner === u.name);
        const openVal = userDeals.filter(d => d.status === 'open').reduce((s, d) => s + d.value, 0);
        const wonVal = userDeals.filter(d => d.status === 'closed').reduce((s, d) => s + d.value, 0);
        const roleLimit = (state.roleLimits[u.role] && state.roleLimits[u.role].maxDeals) || u.dealLimit || 50;
        const quotaPct = Math.min(100, Math.round((userDeals.length / Math.max(1, roleLimit)) * 100));
        return { ...u, count: userDeals.length, openVal, wonVal, roleLimit, quotaPct };
      }).sort((a, b) => (b.openVal + b.wonVal) - (a.openVal + a.wonVal));

      el.innerHTML = `
        <div class="bg-surface border border-border rounded-xl overflow-hidden">
          <div class="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h2 class="text-sm font-semibold text-white">Sales Rep Leaderboard</h2>
              <p class="text-[11px] text-slate-400 mt-0.5">Live pipeline, closed won revenue, and deal capacity linked to Settings role limits</p>
            </div>
            <button onclick="state.settingsTab='limits'; switchView('settings');" class="text-xs text-indigo-400 hover:text-indigo-300 font-medium">Configure limits →</button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="border-b border-border text-[11px] uppercase tracking-wider text-slate-500 bg-elevated/40">
                  <th class="py-3 px-4 font-medium">Member</th>
                  <th class="py-3 px-4 font-medium">Role</th>
                  <th class="py-3 px-4 font-medium">Deals Owned</th>
                  <th class="py-3 px-4 font-medium">Open Pipeline</th>
                  <th class="py-3 px-4 font-medium">Closed Won</th>
                  <th class="py-3 px-4 font-medium w-48">Quota / Limit Usage</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/70">
                ${rows.map(r => `
                  <tr class="hover:bg-elevated/40 transition-colors">
                    <td class="py-3 px-4">
                      <div class="flex items-center gap-2.5">
                        <div class="w-7 h-7 rounded-full ${r.color} flex items-center justify-center text-[10px] font-semibold text-white shrink-0">${r.initials}</div>
                        <div>
                          <div class="font-medium text-white">${r.name}</div>
                          <div class="text-[11px] text-slate-400">${r.email}</div>
                        </div>
                      </div>
                    </td>
                    <td class="py-3 px-4 text-slate-300">${r.role}</td>
                    <td class="py-3 px-4 text-white font-medium">${r.count} <span class="text-slate-500 font-normal">/ ${r.roleLimit}</span></td>
                    <td class="py-3 px-4 text-indigo-300 font-semibold">${formatCurrency(r.openVal)}</td>
                    <td class="py-3 px-4 text-emerald-400 font-semibold">${formatCurrency(r.wonVal)}</td>
                    <td class="py-3 px-4">
                      <div class="flex items-center gap-2">
                        <div class="flex-1 h-2 bg-canvas rounded-full overflow-hidden">
                          <div class="h-full rounded-full transition-all" style="width:${Math.max(4, r.quotaPct)}%; background-color: ${r.quotaPct > 85 ? '#f43f5e' : 'var(--accent)'}"></div>
                        </div>
                        <span class="text-[11px] text-slate-400 w-9 text-right">${r.quotaPct}%</span>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderForecastSubContent(el, openDeals) {
      const weightedTotal = openDeals.reduce((s, d) => s + d.value * (d.prob / 100), 0);
      el.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="lg:col-span-2 bg-surface border border-border rounded-xl p-5">
            <h2 class="text-sm font-semibold text-white mb-1">90-Day Weighted Pipeline Forecast</h2>
            <p class="text-[11px] text-slate-400 mb-4">Projected revenue weighted by current deal probabilities</p>
            <div class="h-64 w-full"><canvas id="forecastChart"></canvas></div>
          </div>

          <div class="space-y-4">
            <div class="bg-surface border border-border rounded-xl p-5">
              <h2 class="text-sm font-semibold text-white mb-3">Recent Activity</h2>
              <div class="space-y-3 text-xs max-h-56 overflow-y-auto pr-1">
                ${state.activities.map(a => `
                  <div class="flex gap-2.5">
                    <div class="w-6 h-6 rounded-full ${a.color} flex items-center justify-center shrink-0"><i data-lucide="${a.icon}" class="w-3.5 h-3.5"></i></div>
                    <div class="min-w-0">
                      <div class="text-slate-200 font-medium leading-snug">${a.text}</div>
                      <div class="text-[11px] text-slate-500 mt-0.5">${a.sub} · ${a.time}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="bg-surface border border-border rounded-xl p-5">
              <h2 class="text-sm font-semibold text-white mb-3">Upcoming Tasks</h2>
              <div class="space-y-2 text-xs">
                ${rangedTasks().slice(0, 4).map(t => `
                  <label class="flex items-start gap-2.5 cursor-pointer p-1.5 rounded-lg hover:bg-elevated/50 transition-colors">
                    <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTaskFromDashboard('${t.id}')" class="mt-0.5 rounded border-border bg-canvas text-indigo-600 focus:ring-0" />
                    <span class="${t.done ? 'line-through text-slate-500' : 'text-slate-200'} flex-1">${t.title}</span>
                    <span class="text-[10px] text-slate-500 shrink-0">${t.due}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      const pal = getChartPalette();
      const fCtx = document.getElementById('forecastChart');
      if (fCtx && window.Chart) {
        const d30 = Math.round(weightedTotal * 0.32);
        const d60 = Math.round(weightedTotal * 0.68);
        const d90 = Math.round(weightedTotal);
        activeCharts.push(new Chart(fCtx, {
          type: 'bar',
          data: {
            labels: ['Next 30 Days', '31–60 Days', '61–90 Days'],
            datasets: [
              { label: 'Weighted Forecast ($)', data: [d30, d60, d90], backgroundColor: pal.accent, borderRadius: 8 },
              { label: 'Best Case ($)', data: [Math.round(d30 * 1.25), Math.round(d60 * 1.22), Math.round(d90 * 1.28)], backgroundColor: '#10b98188', borderRadius: 8 },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: pal.text, boxWidth: 10, font: { size: 11 } } } },
            scales: {
              x: { grid: { display: false }, ticks: { color: pal.text } },
              y: { grid: { color: pal.grid }, ticks: { color: pal.text, callback: v => '$' + Math.round(v / 1000) + 'K' } },
            },
          },
        }));
      }
    }

    function toggleTaskFromDashboard(id) {
      const t = state.tasks.find(x => x.id === id);
      if (t) {
        t.done = !t.done;
        updateNavBadges();
        renderDashboardView('forecast');
      }
    }

    // --- COMPANIES VIEW ---
    function renderCompaniesView() {
      const container = document.getElementById('viewContainer');
      container.innerHTML = `
        <header class="px-6 py-5 border-b border-border/70 shrink-0 flex items-center justify-between">
          <div>
            <h1 class="text-lg font-semibold text-white">Companies <span class="text-xs font-normal text-slate-400 ml-1">48</span></h1>
            <p class="text-xs text-slate-400 mt-0.5">Accounts and client organizations in your workspace.</p>
          </div>
        </header>
        <div class="flex-1 overflow-y-auto p-6">
          <div class="bg-surface border border-border rounded-xl overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="border-b border-border text-[11px] uppercase tracking-wider text-slate-500 bg-elevated/40">
                    <th class="py-3 px-4 font-medium">Company</th>
                    <th class="py-3 px-4 font-medium">Industry</th>
                    <th class="py-3 px-4 font-medium">Est. ARR</th>
                    <th class="py-3 px-4 font-medium">Region</th>
                    <th class="py-3 px-4 font-medium">Owner</th>
                    <th class="py-3 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border/70">
                  ${state.companies.map(c => `
                    <tr class="hover:bg-elevated/50 transition-colors">
                      <td class="py-3 px-4 font-medium text-white"><button type="button" class="hover:underline text-left" onclick="openCustomer(this.dataset.n)" data-n="${h(c.name)}">${h(c.name)}</button></td>
                      <td class="py-3 px-4 text-slate-400">${h(c.industry)}</td>
                      <td class="py-3 px-4 text-slate-200 font-medium">${h(c.arr || '—')}</td>
                      <td class="py-3 px-4 text-slate-400">${h(c.region)}</td>
                      <td class="py-3 px-4 text-slate-300">${h(c.owner)}</td>
                      <td class="py-3 px-4">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${h(c.status)}</span>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      lucide.createIcons();
    }

    // --- CONTACTS VIEW ---
    function addContact() {
      const v = id => document.getElementById(id).value.trim();
      if (!v('ctName')) return document.getElementById('ctName').focus();
      if (!confirmDup('contacts', { name: v('ctName'), company: v('ctCompany'), email: v('ctEmail'), phone: v('ctPhone'), mobile: v('ctMobile') }, 'contact')) return;
      state.contacts.unshift({ id: 'c' + Date.now(), name: v('ctName'), company: v('ctCompany'), role: v('ctRole'), email: v('ctEmail'), phone: v('ctPhone'), mobile: v('ctMobile'), last: '' });
      saveStudio(); renderContactsView();
    }
    function setContactField(id, k, val) { const c = state.contacts.find(x => x.id === id); if (c && ['phone', 'mobile', 'email', 'role'].includes(k)) { c[k] = val.trim(); saveStudio(); } }
    function deleteContact(id) { if (!confirm('Delete this contact?')) return; state.contacts = state.contacts.filter(x => x.id !== id); saveStudio(); renderContactsView(); }
    function renderContactsView() {
      const cell = (c, k, type = 'text') => `<input type="${type}" aria-label="${k}" class="${FIELD} w-full min-w-[110px]" value="${h(c[k] || '')}" onchange="setContactField('${h(c.id)}', '${k}', this.value)">`;
      document.getElementById('viewContainer').innerHTML = `
        <header class="px-6 py-5 border-b border-border/70 shrink-0">
          <h1 class="text-lg font-semibold text-white">Contacts <span class="text-xs font-normal text-slate-400 ml-1">${state.contacts.length}</span></h1>
          <p class="text-xs text-slate-400 mt-0.5">Key stakeholders and decision makers.</p>
        </header>
        <div class="flex-1 overflow-y-auto p-6 space-y-4">
          <div class="${CARD} flex flex-wrap gap-2"><input id="ctName" class="${FIELD}" placeholder="Full name"><input id="ctCompany" class="${FIELD}" placeholder="Company"><input id="ctRole" class="${FIELD}" placeholder="Role"><input id="ctEmail" type="email" class="${FIELD}" placeholder="Email"><input id="ctPhone" class="${FIELD}" placeholder="Phone"><input id="ctMobile" class="${FIELD}" placeholder="Mobile"><button class="${FIELD}" onclick="addContact()">+ Add contact</button></div>
          <div class="bg-surface border border-border rounded-xl overflow-hidden"><div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead><tr class="border-b border-border text-[11px] uppercase tracking-wider text-slate-500 bg-elevated/40">${['Name', 'Role', 'Company', 'Email', 'Phone', 'Mobile', ''].map(t => `<th class="py-3 px-4 font-medium">${t}</th>`).join('')}</tr></thead>
              <tbody class="divide-y divide-border/70">${state.contacts.map(c => `<tr class="hover:bg-elevated/50 transition-colors">
                <td class="py-2 px-4 font-medium text-white">${h(c.name)}</td><td class="py-2 px-4">${cell(c, 'role')}</td><td class="py-2 px-4 text-slate-200"><button type="button" class="hover:underline text-left" onclick="openCustomer(this.dataset.n)" data-n="${h(c.company)}">${h(c.company)}</button></td>
                <td class="py-2 px-4">${cell(c, 'email', 'email')}</td><td class="py-2 px-4">${cell(c, 'phone')}</td><td class="py-2 px-4">${cell(c, 'mobile')}</td>
                <td class="py-2 px-4"><button aria-label="Delete contact" onclick="deleteContact('${h(c.id)}')">✕</button></td></tr>`).join('') || '<tr><td colspan="7" class="py-6 px-4 text-slate-400">No contacts yet.</td></tr>'}</tbody>
            </table></div></div></div>`;
    }

    // --- TASKS VIEW ---

    function toggleTask(id) {
      const t = state.tasks.find(x => x.id === id);
      if (t) {
        t.done = !t.done;
        renderTasksView();
      }
    }

    function addQuickTask(e) {
      e.preventDefault();
      const input = document.getElementById('quickTaskInput');
      const val = input.value.trim();
      if (!val) return;
      state.tasks.unshift({ id: 't' + Date.now(), title: val, due: 'Today', priority: 'Medium', done: false, deal: 'General' });
      renderTasksView();
      showToast('Task added', 'success');
    }

    // --- SETTINGS VIEW ---
    function renderSettingsView() {
      const container = document.getElementById('viewContainer');
      const tabs = [
        { id: 'general', label: 'General', icon: 'sliders-horizontal' },
        { id: 'limits', label: 'Limits for User', icon: 'gauge' },
        { id: 'users', label: 'Users', icon: 'users' },
        { id: 'modules', label: 'Modules', icon: 'blocks' },
        { id: 'theme', label: 'Theme', icon: 'palette' },
        { id: 'fonts', label: 'Fonts', icon: 'type' },
        { id: 'cloud', label: 'Cloud Sync', icon: 'cloud' },
        { id: 'history', label: 'History & Trash', icon: 'history' },
        { id: 'data', label: 'Data Management', icon: 'database' },
      ];

      let bodyHtml = '';
      if (state.settingsTab === 'history') bodyHtml = renderSettingsHistory();
      else if (state.settingsTab === 'cloud') bodyHtml = renderSettingsCloud();
      else if (state.settingsTab === 'general') bodyHtml = renderSettingsGeneral();
      else if (state.settingsTab === 'data') bodyHtml = renderSettingsData();
      else if (state.settingsTab === 'limits') bodyHtml = renderSettingsLimits();
      else if (state.settingsTab === 'users') bodyHtml = renderSettingsUsers();
      else if (state.settingsTab === 'modules') bodyHtml = renderSettingsModules();
      else if (state.settingsTab === 'theme') bodyHtml = renderSettingsTheme();
      else if (state.settingsTab === 'fonts') bodyHtml = renderSettingsFonts();

      container.innerHTML = `
        <header class="px-4 sm:px-6 pt-5 pb-3 border-b border-border/70 shrink-0 bg-canvas">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h1 class="text-lg font-semibold text-white tracking-tight">Settings</h1>
              <p class="text-xs text-slate-400 mt-0.5">Manage user limits, team access, theme preferences, and typography.</p>
            </div>
            <button onclick="resetAllSettings()" class="inline-flex items-center gap-1.5 text-xs font-medium bg-surface hover:bg-elevated text-slate-300 border border-border px-3 py-2 rounded-lg transition-colors">
              <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Reset to Default
            </button>
          </div>
          <div class="flex items-center gap-2 overflow-x-auto pb-1">
            ${tabs.map(t => `
              <button onclick="state.settingsTab='${t.id}'; renderSettingsView();" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${state.settingsTab === t.id ? 'bg-accent text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-elevated'}">
                <i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i> ${t.label}
              </button>
            `).join('')}
          </div>
        </header>
        <div class="flex-1 overflow-y-auto p-4 sm:p-6">
          <div class="w-full">${bodyHtml}</div>
        </div>
      `;
      lucide.createIcons();
    }

    function renderSettingsLimits() {
      const role = state.selectedRoleForLimits;
      const limits = state.roleLimits[role];
      const roles = ['Admin', 'Manager', 'Sales Rep', 'Viewer'];
      const items = [
        { key: 'maxDeals', label: 'Max Deals per User', unit: 'deals', max: 1000, step: 5, used: 14, desc: 'Maximum active and closed deals a user can own.' },
        { key: 'maxContacts', label: 'Max Contacts per User', unit: 'contacts', max: 10000, step: 50, used: 156, desc: 'Upper bound on contact records assigned to this role.' },
        { key: 'maxCompanies', label: 'Max Companies per User', unit: 'companies', max: 2000, step: 10, used: 48, desc: 'Limit on company accounts created or managed.' },
        { key: 'storageGB', label: 'Storage Quota (GB)', unit: 'GB', max: 500, step: 5, used: 12, desc: 'Allocated cloud storage for proposals, contracts, and assets.' },
        { key: 'monthlyEmails', label: 'Monthly Email Sends / Sequences', unit: 'emails', max: 100000, step: 500, used: 2480, desc: 'Outbound automated sequence sends per billing cycle.' },
        { key: 'dailyApi', label: 'Daily API Requests Limit', unit: 'req/day', max: 25000, step: 250, used: 1840, desc: 'Rate limit for integrations and webhook sync calls.' },
      ];

      return `
        <div class="space-y-5">
          <div class="bg-surface border border-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-semibold text-white">Role Quota Configuration</h2>
              <p class="text-xs text-slate-400 mt-0.5">Select a role below to customize resource limits and permissions.</p>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 bg-canvas p-1 rounded-lg border border-border">
              ${roles.map(r => `
                <button onclick="state.selectedRoleForLimits='${r}'; renderSettingsView();" class="px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${role === r ? 'bg-elevated text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}">${r}</button>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${items.map(item => {
              const val = limits[item.key];
              const pct = val > 0 ? Math.min(100, Math.round((item.used / val) * 100)) : 100;
              return `
                <div class="bg-surface border border-border rounded-xl p-4 space-y-3">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <div class="text-xs font-semibold text-white">${item.label}</div>
                      <div class="text-[11px] text-slate-400 mt-0.5">${item.desc}</div>
                    </div>
                    <input type="number" min="0" max="${item.max}" step="${item.step}" value="${val}" onchange="updateRoleLimit('${role}', '${item.key}', Number(this.value))" class="w-24 bg-canvas border border-border rounded-lg px-2.5 py-1.5 text-xs text-right font-semibold text-white focus:outline-none focus:border-accent" />
                  </div>
                  <input type="range" min="0" max="${item.max}" step="${item.step}" value="${val}" oninput="updateRoleLimit('${role}', '${item.key}', Number(this.value), true)" class="w-full accent-indigo-500 cursor-pointer" />
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="text-slate-400">Current usage: ${item.used.toLocaleString()} ${item.unit}</span>
                      <span class="font-medium ${pct > 85 ? 'text-rose-400' : 'text-indigo-400'}">${pct}%</span>
                    </div>
                    <div class="w-full h-1.5 bg-canvas rounded-full overflow-hidden">
                      <div class="h-full rounded-full transition-all" style="width:${pct}%; background-color: ${pct > 85 ? '#f43f5e' : 'var(--accent)'}"></div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="bg-surface border border-border rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <div class="text-xs font-semibold text-white">Export / CSV Download Permission</div>
              <div class="text-[11px] text-slate-400 mt-0.5">Allow <span class="text-slate-200 font-medium">${role}</span> users to export deals, contacts, and reports to CSV.</div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer shrink-0">
              <input type="checkbox" ${limits.allowExport ? 'checked' : ''} onchange="updateRoleLimit('${role}', 'allowExport', this.checked)" class="sr-only peer">
              <div class="w-11 h-6 bg-canvas border border-border rounded-full peer peer-checked:bg-indigo-600 after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-[18px] after:w-[18px] after:transition-all peer-checked:after:translate-x-5"></div>
            </label>
          </div>

          <div class="flex justify-end">
            <button onclick="savePersistedSettings(); showToast('Limits saved for ${role}', 'success');" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accentHover text-white text-xs font-medium shadow-lg transition-all">
              <i data-lucide="save" class="w-3.5 h-3.5"></i> Save ${role} Limits
            </button>
          </div>
        </div>
      `;
    }

    function updateRoleLimit(role, key, value) {
      if (!state.roleLimits[role]) return;
      state.roleLimits[role][key] = value;
      savePersistedSettings();
      renderSettingsView();
    }

    function renderSettingsUsers() {
      const q = state.userSearchQuery.toLowerCase();
      const filteredUsers = state.users.filter(u => {
        const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
        const matchRole = state.userRoleFilter === 'All roles' || u.role === state.userRoleFilter;
        const matchStatus = state.userStatusFilter === 'All statuses' || u.status === state.userStatusFilter;
        return matchQ && matchRole && matchStatus;
      });

      return `
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
              <div class="relative flex-1 max-w-xs">
                <i data-lucide="search" class="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2"></i>
                <input type="text" value="${state.userSearchQuery}" oninput="state.userSearchQuery=this.value; renderSettingsView();" placeholder="Search users..." class="w-full bg-surface border border-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-accent" />
              </div>
              <select onchange="state.userRoleFilter=this.value; renderSettingsView();" class="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-accent">
                <option ${state.userRoleFilter === 'All roles' ? 'selected' : ''}>All roles</option>
                <option ${state.userRoleFilter === 'Admin' ? 'selected' : ''}>Admin</option>
                <option ${state.userRoleFilter === 'Manager' ? 'selected' : ''}>Manager</option>
                <option ${state.userRoleFilter === 'Sales Rep' ? 'selected' : ''}>Sales Rep</option>
                <option ${state.userRoleFilter === 'Viewer' ? 'selected' : ''}>Viewer</option>
              </select>
              <select onchange="state.userStatusFilter=this.value; renderSettingsView();" class="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-accent">
                <option ${state.userStatusFilter === 'All statuses' ? 'selected' : ''}>All statuses</option>
                <option ${state.userStatusFilter === 'Active' ? 'selected' : ''}>Active</option>
                <option ${state.userStatusFilter === 'Invited' ? 'selected' : ''}>Invited</option>
                <option ${state.userStatusFilter === 'Suspended' ? 'selected' : ''}>Suspended</option>
              </select>
            </div>
            <button onclick="openInviteUserModal()" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent hover:bg-accentHover text-white text-xs font-medium shadow-lg transition-all">
              <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Invite User
            </button>
          </div>

          <div class="bg-surface border border-border rounded-xl overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="border-b border-border text-[11px] uppercase tracking-wider text-slate-500 bg-elevated/40">
                    <th class="py-3 px-4 font-medium">User</th>
                    <th class="py-3 px-4 font-medium">Role</th>
                    <th class="py-3 px-4 font-medium">Status</th>
                    <th class="py-3 px-4 font-medium">Deals vs. Limit</th>
                    <th class="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border/70">
                  ${filteredUsers.length === 0 ? `
                    <tr><td colspan="5" class="py-8 text-center text-slate-500">No users match your filters.</td></tr>
                  ` : filteredUsers.map(u => {
                    const userDealsCount = state.deals.filter(d => d.owner === u.name).length;
                    const statusBadge = u.status === 'Active'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : u.status === 'Invited'
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-400 border-rose-500/30';
                    return `
                      <tr class="hover:bg-elevated/40 transition-colors">
                        <td class="py-3 px-4">
                          <div class="flex items-center gap-2.5">
                            <div class="w-7 h-7 rounded-full ${u.color} flex items-center justify-center text-[10px] font-semibold text-white shrink-0">${u.initials}</div>
                            <div>
                              <div class="font-medium text-white">${u.name}</div>
                              <div class="text-[11px] text-slate-400">${u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td class="py-3 px-4">
                          <select onchange="updateUserRole('${u.id}', this.value)" class="bg-canvas border border-border rounded-md px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-accent">
                            ${['Admin', 'Manager', 'Sales Rep', 'Viewer'].map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                          </select>
                        </td>
                        <td class="py-3 px-4">
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-medium border ${statusBadge}">${u.status}</span>
                        </td>
                        <td class="py-3 px-4 text-slate-300">
                          <span class="font-semibold text-white">${userDealsCount}</span> / ${u.dealLimit} deals
                        </td>
                        <td class="py-3 px-4 text-right">
                          <div class="inline-flex items-center gap-1">
                            <button onclick="toggleUserStatus('${u.id}')" title="Toggle Active/Suspended" class="px-2 py-1 rounded-md text-[11px] bg-canvas hover:bg-elevated border border-border text-slate-300 transition-colors">
                              ${u.status === 'Suspended' ? 'Activate' : 'Suspend'}
                            </button>
                            <button onclick="removeUser('${u.id}')" title="Remove user" class="p-1.5 rounded-md text-rose-400 hover:bg-rose-500/10 transition-colors">
                              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    function openInviteUserModal() {
      const m = document.getElementById('inviteUserModal');
      m.classList.remove('hidden');
      m.classList.add('flex');
      document.getElementById('invName').focus();
    }

    function closeInviteUserModal() {
      const m = document.getElementById('inviteUserModal');
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

    function handleInviteUser(e) {
      e.preventDefault();
      const name = document.getElementById('invName').value.trim();
      const email = document.getElementById('invEmail').value.trim();
      const role = document.getElementById('invRole').value;
      const dealLimit = Number(document.getElementById('invDealLimit').value) || 50;
      const storageLimit = Number(document.getElementById('invStorageLimit').value) || 25;
      const initials = name.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
      const colors = ['bg-indigo-600', 'bg-emerald-600', 'bg-amber-600', 'bg-rose-600', 'bg-cyan-600', 'bg-violet-600'];
      state.users.push({ id: 'u' + Date.now(), name, initials, color: colors[state.users.length % colors.length], email, role, status: 'Invited', dealLimit, storageLimit });
      document.getElementById('inviteUserForm').reset();
      closeInviteUserModal();
      savePersistedSettings();
      renderSettingsView();
      showToast(`Invited ${name} to Acacia CRM`, 'success');
    }

    function updateUserRole(userId, newRole) {
      const u = state.users.find(x => x.id === userId);
      if (u) {
        u.role = newRole;
        savePersistedSettings();
        showToast(`${u.name}'s role updated to ${newRole}`, 'info');
      }
    }

    function toggleUserStatus(userId) {
      const u = state.users.find(x => x.id === userId);
      if (u) {
        u.status = u.status === 'Suspended' ? 'Active' : 'Suspended';
        savePersistedSettings();
        renderSettingsView();
        showToast(`${u.name} is now ${u.status}`, 'info');
      }
    }

    function removeUser(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      state.users = state.users.filter(x => x.id !== userId);
      savePersistedSettings();
      renderSettingsView();
      showToast(`Removed ${u.name} from workspace`, 'delete');
    }

    function renderSettingsModules() {
      const entries = Object.entries(state.moduleConfig);
      return `
        <div class="space-y-5">
          <div class="bg-surface border border-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-semibold text-white">Module Builder &amp; Admin Customization</h2>
              <p class="text-xs text-slate-400 mt-0.5">Enable/disable modules in the sidebar, rename them, and customize default behaviors to match your workflow.</p>
            </div>
            <button onclick="savePersistedSettings(); applyModuleConfigToSidebar(); showToast('Module configurations applied!', 'success');" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent hover:bg-accentHover text-white text-xs font-medium shadow-lg transition-all">
              <i data-lucide="check" class="w-3.5 h-3.5"></i> Save &amp; Apply All
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${entries.map(([key, cfg]) => `
              <div class="bg-surface border ${cfg.enabled ? 'border-border' : 'border-border/50 opacity-70'} rounded-xl p-4 space-y-3 transition-all">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 mb-1">
                      <input type="text" value="${cfg.label}" onchange="updateModuleConfig('${key}', 'label', this.value)" class="bg-canvas border border-border rounded-md px-2 py-1 text-xs font-semibold text-white focus:outline-none focus:border-accent w-40" title="Rename module in sidebar" />
                      <span class="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-elevated text-slate-400 border border-border">${key}</span>
                    </div>
                    <p class="text-[11px] text-slate-400 leading-relaxed">${cfg.desc || 'Workspace module'}</p>
                  </div>
                  <label class="relative inline-flex items-center cursor-pointer shrink-0" title="Show/Hide in Sidebar">
                    <input type="checkbox" ${cfg.enabled ? 'checked' : ''} onchange="updateModuleConfig('${key}', 'enabled', this.checked)" class="sr-only peer">
                    <div class="w-10 h-5 bg-canvas border border-border rounded-full peer peer-checked:bg-indigo-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-[16px] after:w-[16px] after:transition-all peer-checked:after:translate-x-5"></div>
                  </label>
                </div>

                <div class="pt-2 border-t border-border/60 flex flex-wrap items-center gap-3 text-[11px]">
                  <div class="flex items-center gap-1.5">
                    <span class="text-slate-500">Default View:</span>
                    <select onchange="updateModuleConfig('${key}', 'defaultView', this.value)" class="bg-canvas border border-border rounded-md px-2 py-1 text-slate-200 focus:outline-none focus:border-accent">
                      ${key === 'deals'
                        ? `<option value="board" ${cfg.defaultView === 'board' ? 'selected' : ''}>Board (Kanban)</option><option value="list" ${cfg.defaultView === 'list' ? 'selected' : ''}>List (Table)</option>`
                        : key === 'dashboard'
                          ? `<option value="executive" ${cfg.defaultView === 'executive' ? 'selected' : ''}>Executive</option><option value="analytics" ${cfg.defaultView === 'analytics' ? 'selected' : ''}>Analytics</option><option value="team" ${cfg.defaultView === 'team' ? 'selected' : ''}>Team</option><option value="forecast" ${cfg.defaultView === 'forecast' ? 'selected' : ''}>Forecast</option>`
                          : `<option value="${cfg.defaultView}" selected>${cfg.defaultView}</option><option value="list">list</option><option value="cards">cards</option>`
                      }
                    </select>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    function updateModuleConfig(key, field, value) {
      if (!state.moduleConfig[key]) return;
      state.moduleConfig[key][field] = value;
      if (key === 'deals' && field === 'defaultView') state.viewMode = value;
      savePersistedSettings();
      applyModuleConfigToSidebar();
      renderSettingsView();
      if (field === 'enabled') showToast(`${state.moduleConfig[key].label} module ${value ? 'enabled' : 'hidden'}`, 'info');
      else if (field === 'label') showToast(`Renamed module to "${value}"`, 'success');
    }

    function renderSettingsTheme() {
      const { themeMode, accentKey, density } = state.preferences;
      const modes = [
        { id: 'dark', label: 'Dark', desc: 'Default Acacia studio look', preview: 'bg-[#0b0c10] border-[#1e2028]' },
        { id: 'light', label: 'Light', desc: 'Bright daytime workspace', preview: 'bg-white border-slate-200' },
        { id: 'oled', label: 'Midnight OLED', desc: 'Pure black high contrast', preview: 'bg-black border-zinc-800' },
        { id: 'system', label: 'System', desc: 'Match device appearance', preview: 'bg-gradient-to-br from-slate-900 to-slate-100 border-slate-500' },
      ];

      return `
        <div class="space-y-6">
          ${sbCard()}
          <div class="bg-surface border border-border rounded-xl p-5 space-y-4">
            <div>
              <h2 class="text-sm font-semibold text-white">Appearance Mode</h2>
              <p class="text-xs text-slate-400 mt-0.5">Choose how Acacia CRM looks across your workspace.</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              ${modes.map(m => `
                <button onclick="setPreference('themeMode', '${m.id}')" class="text-left p-3 rounded-xl border transition-all ${themeMode === m.id ? 'border-accent ring-2 ring-indigo-500/30 bg-elevated' : 'border-border bg-canvas hover:border-slate-600'}">
                  <div class="h-16 rounded-lg border mb-2.5 ${m.preview} flex items-end p-2">
                    <div class="w-1/2 h-2 rounded-full" style="background-color: var(--accent)"></div>
                  </div>
                  <div class="text-xs font-semibold text-white">${m.label}</div>
                  <div class="text-[11px] text-slate-400 mt-0.5">${m.desc}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="bg-surface border border-border rounded-xl p-5 space-y-4">
            <div>
              <h2 class="text-sm font-semibold text-white">Accent Color</h2>
              <p class="text-xs text-slate-400 mt-0.5">Updates primary buttons, highlights, active tabs, and drag states.</p>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              ${Object.entries(ACCENTS).map(([key, acc]) => `
                <button onclick="setPreference('accentKey', '${key}')" class="flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${accentKey === key ? 'border-accent bg-elevated' : 'border-border bg-canvas hover:border-slate-600'}">
                  <div class="w-8 h-8 rounded-full bg-gradient-to-br ${acc.swatch} shadow-lg flex items-center justify-center">
                    ${accentKey === key ? '<i data-lucide="check" class="w-4 h-4 text-white"></i>' : ''}
                  </div>
                  <span class="text-[11px] font-medium text-slate-200">${acc.label}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="bg-surface border border-border rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 class="text-sm font-semibold text-white">UI Density</h2>
              <p class="text-xs text-slate-400 mt-0.5">Switch between spacious cards or a tighter high-information layout.</p>
            </div>
            <div class="flex items-center gap-1.5 bg-canvas p-1 rounded-lg border border-border">
              <button onclick="setPreference('density', 'comfortable')" class="px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${density === 'comfortable' ? 'bg-elevated text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}">Comfortable</button>
              <button onclick="setPreference('density', 'compact')" class="px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${density === 'compact' ? 'bg-elevated text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}">Compact</button>
            </div>
          </div>

          <div class="bg-surface border border-border rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 class="text-sm font-semibold text-white">Display Currency</h2>
              <p class="text-xs text-slate-400 mt-0.5">Convert all deal values, pipeline totals, and dashboard KPIs in real time.</p>
            </div>
            <select onchange="setCurrency(this.value)" class="bg-canvas border border-border rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-accent min-w-[200px]">
              ${Object.entries(CURRENCIES).map(([code, c]) => `<option value="${code}" ${(state.preferences.currency || 'USD') === code ? 'selected' : ''}>${code} — ${c.label} (${c.symbol.trim()})</option>`).join('')}
            </select>
          </div>
        </div>
      `;
    }

    function setPreference(key, value) {
      state.preferences[key] = value;
      savePersistedSettings();
      applyPreferences();
      renderSettingsView();
      if (key === 'fontFamily') showToast(`Font changed to ${value}`, 'success');
      if (key === 'themeMode') showToast(`Theme switched to ${value}`, 'info');
    }

    function renderSettingsFonts() {
      const { fontFamily, fontSize } = state.preferences;
      const q = (state.fontSearchQuery || '').trim().toLowerCase();

      const filteredGroups = FONT_GROUPS.map(g => ({
        letter: g.letter,
        fonts: g.fonts.filter(f => !q || f.toLowerCase().includes(q)),
      })).filter(g => g.fonts.length > 0);

      return `
        <div class="space-y-6">
          <div class="bg-surface border border-border rounded-xl p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 class="text-sm font-semibold text-white">Typography &amp; Font Family</h2>
                <p class="text-xs text-slate-400 mt-0.5">Active font: <span class="text-indigo-400 font-semibold">${fontFamily}</span> · Base size: <span class="text-white font-semibold">${fontSize}px</span></p>
              </div>
              <div class="flex items-center gap-3 min-w-[220px]">
                <span class="text-xs text-slate-400 shrink-0">Size</span>
                <input type="range" min="12" max="22" step="1" value="${fontSize}" oninput="setPreference('fontSize', Number(this.value))" class="w-full accent-indigo-500 cursor-pointer" />
                <span class="text-xs font-semibold text-white w-9 text-right">${fontSize}px</span>
              </div>
            </div>
            <div class="p-4 rounded-xl bg-canvas border border-border" style="font-family: '${fontFamily}', Inter, system-ui, sans-serif;">
              <div class="text-base font-semibold text-white">The quick brown fox jumps over the lazy dog</div>
              <div class="text-xs text-slate-400 mt-1">Acacia CRM Pipeline · KSh 125,000 · 0123456789 · Synced across app &amp; landing page</div>
            </div>
          </div>

          <div class="relative max-w-sm">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input type="text" value="${state.fontSearchQuery || ''}" oninput="state.fontSearchQuery=this.value; renderSettingsView();" placeholder="Search fonts (e.g. Inter, Poppins, Roboto)..." class="w-full bg-surface border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-accent" />
          </div>

          <div class="space-y-5">
            ${filteredGroups.length === 0 ? `
              <div class="bg-surface border border-border rounded-xl p-8 text-center text-xs text-slate-500">No fonts match "${state.fontSearchQuery}".</div>
            ` : filteredGroups.map(group => `
              <div class="space-y-2">
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">${group.letter}</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  ${group.fonts.map(f => {
                    const isSelected = fontFamily === f;
                    return `
                      <button type="button" onclick="setPreference('fontFamily', '${f}')" class="text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${isSelected ? 'border-accent bg-elevated ring-2 ring-indigo-500/25' : 'border-border bg-surface hover:border-slate-600'}">
                        <div class="min-w-0">
                          <div class="text-sm font-semibold text-white truncate" style="font-family: '${f}', sans-serif;">${f}</div>
                          <div class="text-[11px] text-slate-400 truncate mt-0.5" style="font-family: '${f}', sans-serif;">Aa Bb Cc 123</div>
                        </div>
                        ${isSelected ? '<i data-lucide="check-circle-2" class="w-4 h-4 text-indigo-400 shrink-0"></i>' : ''}
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    function renderPlaceholderView(name) {
      const container = document.getElementById('viewContainer');
      const title = name.charAt(0).toUpperCase() + name.slice(1);
      container.innerHTML = `
        <header class="px-6 py-5 border-b border-border/70 shrink-0">
          <h1 class="text-lg font-semibold text-white">${title}</h1>
        </header>
        <div class="flex-1 flex items-center justify-center p-6">
          <div class="bg-surface border border-border rounded-2xl p-8 max-w-sm w-full text-center">
            <div class="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center mx-auto mb-3">
              <i data-lucide="sparkles" class="w-5 h-5"></i>
            </div>
            <h2 class="text-sm font-semibold text-white mb-1">${title} workspace</h2>
            <p class="text-xs text-slate-400 mb-4">This module is synced with your Acacia CRM pipeline. Return to Deals to manage active opportunities.</p>
            <button onclick="switchView('deals')" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">Go to Deals</button>
          </div>
        </div>
      `;
      lucide.createIcons();
    }

    // --- Landing Page Overlay ---
    function showLandingPage() {
      const lp = document.getElementById('landingPageOverlay');
      if (lp) lp.classList.remove('hidden');
    }

    function hideLandingPage() {
      const lp = document.getElementById('landingPageOverlay');
      if (lp) lp.classList.add('hidden');
    }

    window.addEventListener('message', (e) => {
      if (e.data && e.data.acx === 'register') {
        openLoginModal('register', e.data.plan || null);
      } else if (e.data && e.data.acx === 'login') {
        openLoginModal('login');
      }
    });

    function initExactLandingPage() {
      const iframe = document.getElementById('landingIframe');
      if (!iframe) return;
      const bodyFontSize = (state.preferences && state.preferences.fontSize) || 14;
      const bodyFontFamily = (state.preferences && state.preferences.fontFamily) || 'Inter';
      iframe.srcdoc = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acacia Enterprise</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css"><style>*{margin:0;padding:0;box-sizing:border-box;font-family:inherit;scroll-behavior:smooth}html{font-size:${bodyFontSize}px}body{background:#fff;color:#1e293b;overflow-x:hidden;line-height:1.5;font-family:"${bodyFontFamily}",Inter,system-ui,-apple-system,sans-serif;font-size:${bodyFontSize}px}a{text-decoration:none}ul{list-style:none}header{position:fixed;top:0;left:0;width:100%;height:80px;background:#ffffffe6;backdrop-filter:blur(20px);display:flex;align-items:center;justify-content:space-between;padding:0 5%;z-index:1000;border-bottom:1px solid #f1f5f9}.logo{display:flex;align-items:center;gap:12px}.logoText h2{font-size:22px;font-weight:800;color:#0f172a;letter-spacing:-.5px}.logoText span{display:block;font-size:11px;font-weight:500;color:#64748b;text-transform:uppercase;letter-spacing:.5px}nav ul{display:flex;align-items:center;gap:20px}nav a{font-size:14px;font-weight:500;color:#475569;transition:color .2s;cursor:pointer}nav a:hover,nav a.active{color:#2563eb;font-weight:700}.actions{display:flex;align-items:center;gap:14px}.signIn{font-size:15px;font-weight:600;color:#0f172a;padding:10px 16px;background:0 0;border:0;cursor:pointer;font-family:inherit}.signIn:hover{color:#2563eb}.getStarted{padding:11px 20px;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;font-weight:600;box-shadow:0 4px 12px #2563eb33;transition:all .2s}.getStarted:hover{background:#1d4ed8}.page-view{display:none;min-height:calc(100vh - 96px)}.page-view.active-page{display:block}.hero.active-page{display:flex}.hero{margin-top:80px;min-height:85vh;align-items:center;justify-content:space-between;padding:80px 5%;position:relative;overflow:hidden;background:#0f172a}.hero-slider-wrapper{position:absolute;top:0;left:0;width:100%;height:100%;z-index:1}.hero-slide{position:absolute;top:0;left:0;width:100%;height:100%;background-size:cover;background-position:center;opacity:0;transition:opacity 1.2s ease-in-out}.hero-slide.active{opacity:1}.hero-slider-wrapper:before{content:"";position:absolute;top:0;left:0;width:100%;height:100%;background:linear-gradient(to right,#0f172ad9 40%,#0f172a80);z-index:2}.leftHero{width:50%;position:relative;z-index:3}.badge{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;background:#2563eb26;border:1px solid rgba(37,99,235,.3);border-radius:99px;font-size:13px;font-weight:600;color:#60a5fa;margin-bottom:24px}.leftHero h1{font-size:48px;font-weight:800;line-height:1.15;color:#fff;margin-bottom:20px}.leftHero p{font-size:16px;line-height:1.6;color:#cbd5e1;margin-bottom:24px}.heroButtons{display:flex;gap:14px}.primary{padding:13px 26px;background:#2563eb;border-radius:8px;color:#fff;font-size:15px;font-weight:600;cursor:pointer;display:inline-block}.secondary{padding:13px 26px;border:1px solid rgba(255,255,255,.2);background:#ffffff0d;border-radius:8px;color:#fff;font-size:15px;font-weight:600;cursor:pointer}.rightHero{width:44%;display:flex;justify-content:center;position:relative;z-index:3}.preview{width:100%;max-width:460px;background:#1e293bb3;backdrop-filter:blur(12px);border-radius:16px;padding:28px;border:1px solid rgba(255,255,255,.1)}.preview h2{font-size:20px;color:#fff;margin-bottom:20px;font-weight:700}.item{display:flex;justify-content:space-between;align-items:center;padding:14px;background:#0f172a99;border-radius:8px;margin-bottom:10px}.item span{font-size:14px;color:#94a3b8}.item strong{font-size:22px;color:#60a5fa;font-weight:700}.section{padding:120px 5% 80px}.section-alt{padding:120px 5% 80px;background:#f8fafc;border-top:1px solid #f1f5f9;border-bottom:1px solid #f1f5f9}.sectionTitle{text-align:center;margin-bottom:50px}.sectionTitle span{display:inline-block;padding:6px 14px;background:#dbeafe;color:#2563eb;border-radius:99px;font-size:12px;font-weight:600;margin-bottom:14px;text-transform:uppercase}.sectionTitle h2{font-size:34px;font-weight:800;color:#0f172a;margin-bottom:12px}.sectionTitle p{max-width:700px;margin:auto;font-size:16px;color:#64748b}.solutions-grid,.modules,.pricing-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.solution-card,.module{background:#fff;padding:28px;border-radius:12px;border:1px solid #e2e8f0;transition:transform .2s,box-shadow .2s}.module:hover,.solution-card:hover{transform:translateY(-3px);box-shadow:0 12px 28px -12px rgba(15,23,42,.12);border-color:#bfdbfe}.sol-icon,.icon{width:48px;height:48px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:16px;background:#eff6ff;color:#2563eb}.solution-card h3,.module h3{font-size:19px;font-weight:700;color:#0f172a;margin-bottom:10px}.solution-card p,.module p{font-size:14px;color:#64748b;line-height:1.6}.module-link{display:inline-flex;align-items:center;gap:6px;margin-top:14px;font-size:13px;font-weight:600;color:#2563eb}.local-bullets{margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;display:flex;flex-direction:column;gap:7px}.local-bullets li{display:flex;align-items:flex-start;gap:8px;font-size:13px;color:#334155}.local-bullets i{color:#16a34a;margin-top:3px;font-size:12px}.compliance-banner{margin-top:36px;background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#fff;border-radius:16px;padding:32px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px}.compliance-banner h3{font-size:22px;font-weight:800;margin-bottom:6px}.compliance-banner p{color:#cbd5e1;font-size:14px;max-width:600px}.stat-pills{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}.stat-pill{background:#ffffff1a;border:1px solid rgba(255,255,255,.15);padding:6px 12px;border-radius:99px;font-size:12px;font-weight:600;color:#93c5fd}.faq-controls{max-width:860px;margin:0 auto 28px;display:flex;flex-direction:column;gap:14px}.faq-search-wrap{position:relative}.faq-search-wrap i{position:absolute;left:16px;top:50%;transform:translateY(-50%);color:#94a3b8}.faq-search{width:100%;padding:13px 16px 13px 42px;border-radius:12px;border:1px solid #cbd5e1;background:#fff;font-size:14px;color:#0f172a;outline:none;transition:border-color .2s,box-shadow .2s}.faq-search:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.12)}.faq-cats{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.faq-cat-btn{border:1px solid #e2e8f0;background:#fff;color:#475569;padding:7px 14px;border-radius:99px;font-size:13px;font-weight:600;cursor:pointer;transition:all .2s}.faq-cat-btn:hover{border-color:#bfdbfe;color:#2563eb}.faq-cat-btn.active{background:#2563eb;border-color:#2563eb;color:#fff}.faq-list{max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:12px}.faq-item{background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;transition:border-color .2s,box-shadow .2s}.faq-item.open{border-color:#93c5fd;box-shadow:0 8px 24px -14px rgba(37,99,235,.22)}.faq-q{width:100%;background:transparent;border:0;padding:18px 22px;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:16px;cursor:pointer;font-size:15px;font-weight:700;color:#0f172a}.faq-q i{color:#2563eb;transition:transform .2s;flex-shrink:0}.faq-item.open .faq-q i{transform:rotate(180deg)}.faq-a{display:none;padding:14px 22px 18px;font-size:14px;color:#475569;line-height:1.7;border-top:1px solid #f1f5f9}.faq-item.open .faq-a{display:block}.faq-cta{max-width:860px;margin:36px auto 0;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px}.billing-toggle{display:inline-flex;align-items:center;background:#e2e8f0;padding:4px;border-radius:99px;margin-top:20px;gap:4px}.billing-btn{border:0;background:transparent;padding:8px 18px;border-radius:99px;font-size:13px;font-weight:700;color:#475569;cursor:pointer;transition:all .2s}.billing-btn.active{background:#fff;color:#0f172a;box-shadow:0 2px 6px rgba(15,23,42,.1)}.save-pill{background:#dcfce7;color:#15803d;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;margin-left:6px}.price-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;display:flex;flex-direction:column;position:relative;transition:transform .2s,box-shadow .2s}.price-card:hover{transform:translateY(-4px);box-shadow:0 16px 32px -12px rgba(15,23,42,.12)}.price-card.featured{border:2px solid #2563eb;box-shadow:0 20px 40px -16px rgba(37,99,235,.22)}.popular-badge{position:absolute;top:-13px;left:50%;transform:translateX(-50%);background:#2563eb;color:#fff;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;padding:4px 14px;border-radius:99px}.price-card h3{font-size:21px;font-weight:800;color:#0f172a;margin-bottom:6px}.price-desc{font-size:14px;color:#64748b;margin-bottom:20px}.price-amount{display:flex;align-items:baseline;gap:4px;margin-bottom:22px}.price-amount strong{font-size:36px;font-weight:800;color:#0f172a;letter-spacing:-1px}.price-amount span{font-size:14px;color:#64748b}.price-features{list-style:none;margin-bottom:28px;flex:1}.price-features li{display:flex;align-items:flex-start;gap:10px;font-size:14px;color:#334155;margin-bottom:11px}.price-features i{color:#16a34a;margin-top:3px}.price-btn{display:block;text-align:center;padding:12px 20px;border-radius:10px;font-size:14px;font-weight:700;border:1px solid #cbd5e1;color:#0f172a;background:#fff;cursor:pointer;transition:all .2s}.price-btn:hover{border-color:#2563eb;color:#2563eb;background:#eff6ff}.price-card.featured .price-btn{background:#2563eb;border-color:#2563eb;color:#fff}.price-card.featured .price-btn:hover{background:#1d4ed8}.adv-wrap{max-width:1160px;margin:0 auto;display:grid;grid-template-columns:1.25fr .85fr;gap:24px;align-items:start}.adv-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;box-shadow:0 10px 28px -18px rgba(15,23,42,.18)}.adv-card h3{font-size:19px;font-weight:800;color:#0f172a;margin-bottom:6px}.adv-sub{font-size:13px;color:#64748b;margin-bottom:20px}.adv-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin-bottom:20px}.adv-field label{display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:6px}.adv-field select,.adv-field input[type="number"]{width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;color:#0f172a;background:#fff}.adv-addons{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:20px}.adv-addon{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid #e2e8f0;border-radius:12px;cursor:pointer;background:#f8fafc;transition:border-color .2s,background .2s}.adv-addon.active{border-color:#2563eb;background:#eff6ff}.adv-addon input{margin-top:3px;accent-color:#2563eb}.adv-addon strong{display:block;font-size:13px;color:#0f172a}.adv-addon span{display:block;font-size:12px;color:#64748b}.adv-summary-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:14px;color:#334155}.adv-summary-total{display:flex;justify-content:space-between;align-items:baseline;padding:16px 0 6px;font-size:15px;font-weight:800;color:#0f172a}.adv-summary-total strong{font-size:30px;color:#2563eb;letter-spacing:-.5px}.adv-table{width:100%;border-collapse:collapse;margin-top:28px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;font-size:13px}.adv-table th,.adv-table td{padding:12px 16px;text-align:left;border-bottom:1px solid #f1f5f9}.adv-table th{background:#f8fafc;color:#475569;font-weight:700}@media(max-width:1024px){.adv-wrap{grid-template-columns:1fr}.adv-grid,.adv-addons{grid-template-columns:1fr}}.signDrop{position:relative}.ddMenu{display:none;position:absolute;right:0;top:100%;margin-top:6px;width:270px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;box-shadow:0 20px 40px #0f172a2e;padding:8px;z-index:2000}.signDrop.open .ddMenu{display:block}.ddHead{font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;padding:8px 12px 6px}.ddItem{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:8px;font-size:14px;font-weight:600;color:#0f172a}.ddItem:hover{background:#eff6ff;color:#2563eb}.ddItem i{width:18px;text-align:center;color:#2563eb}footer{background:#020617;color:#94a3b8;padding:48px 5% 24px}.bottomFooter{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px}@media(max-width:1024px){.hero{flex-direction:column;text-align:center}.leftHero,.rightHero{width:100%}.solutions-grid,.modules,.pricing-grid{grid-template-columns:1fr}nav ul{display:none}}</style></head><body><header><div class="logo"><a href="#home" onclick="showPage('home');return false;" style="display:flex;align-items:center;gap:12px"><div style="width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800">AB</div><div class="logoText"><h2>Acacia Enterprise</h2><span>Unified Business Platform</span></div></a></div><nav><ul><li><a href="#home" data-page="home" class="active" onclick="showPage('home');return false;">Home</a></li><li><a href="#book-features" data-page="book-features" onclick="showPage('book-features');return false;">Features</a></li><li><a href="#suite" data-page="suite" onclick="showPage('suite');return false;">Apps</a></li><li><a href="#pricing" data-page="pricing" onclick="showPage('pricing');return false;">Pricing</a></li><li><a href="#book-local" data-page="book-local" onclick="showPage('book-local');return false;">Local Rules</a></li><li><a href="#book-faq" data-page="book-faq" onclick="showPage('book-faq');return false;">FAQ</a></li></ul></nav><div class="actions"><div class="signDrop" id="signDrop"><button type="button" class="signIn" onclick="document.getElementById('signDrop').classList.toggle('open')">Sign In <i class="fa-solid fa-chevron-down" style="font-size:11px"></i></button><div class="ddMenu"><div class="ddHead">Sign in to an app</div><a href="#" class="ddItem" onclick="parent.postMessage({acx:'login'},'*');return false;"><i class="fa-solid fa-book"></i><span>Acacia Books</span></a><a href="#" class="ddItem" onclick="parent.postMessage({acx:'login'},'*');return false;"><i class="fa-solid fa-users-gear"></i><span>CRM &amp; Engagement</span></a><a href="https://acacia-pos.vercel.app/" target="_blank" class="ddItem"><i class="fa-solid fa-cash-register"></i><span>Point of Sale</span></a><a href="https://acacia-mail.vercel.app/" target="_blank" class="ddItem"><i class="fa-solid fa-envelope-open-text"></i><span>Secure Mail Router</span></a><a href="https://sales-xi-cyan.vercel.app/#revenue" target="_blank" class="ddItem"><i class="fa-solid fa-cart-shopping"></i><span>Sales &amp; Distribution</span></a></div></div><a href="#" class="signIn" onclick="parent.postMessage({acx:'register'},'*');return false;">Create Account</a><a href="#" class="getStarted" onclick="parent.postMessage({acx:'login'},'*');return false;">Login to CRM</a></div></header><section class="hero page-view active-page" id="home"><div class="hero-slider-wrapper"><div class="hero-slide active" style="background-image:url('https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1920&q=80')"></div><div class="hero-slide" style="background-image:url('https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1920&q=80')"></div><div class="hero-slide" style="background-image:url('https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&q=80')"></div></div><div class="leftHero"><div class="badge"><i class="fa-solid fa-book-open"></i> Accounting &amp; business management. One login. Nine connected apps.</div><h1>Your business books, clean, current, and in your control.</h1><p>Acacia Books is complete accounting and business management software. Record your sales, purchases, stock, cash, bank, mobile money, payroll, and taxes in one place, and let the system turn those everyday entries into accurate financial statements you can trust.</p><div class="heroButtons"><a href="#" class="primary" onclick="parent.postMessage({acx:'register'},'*');return false;">Create Account</a><a href="#" class="secondary" onclick="parent.postMessage({acx:'login'},'*');return false;">Open Acacia Books / CRM</a><a href="#suite" class="secondary" onclick="showPage('suite');return false;">Explore All Apps</a></div></div><div class="rightHero"><div class="preview"><h2>Operational Integrity</h2><div class="item"><span>Organizations Engaged</span><strong>500+</strong></div><div class="item"><span>Active Sessions Today</span><strong>25,000+</strong></div><div class="item"><span>Connected Apps</span><strong>9</strong></div><div class="item"><span>Core SLA Guarantee</span><strong>99.99%</strong></div></div></div></section><section class="section-alt page-view" id="book-features"><div class="sectionTitle"><span>Inside Acacia Books</span><h2>Everything you need to run and account for a business</h2><p>Nine connected feature areas sharing one live ledger—no double entry, no broken spreadsheets, and real-time visibility from sales floor to balance sheet.</p></div><div class="solutions-grid"><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-gauge-high"></i></div><h3>Executive Dashboard</h3><p>Live overview of sales, receivables, payables, stock value, expenses, cash flow, and net profit in one view.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Real-time revenue &amp; margin KPIs</span></li><li><i class="fa-solid fa-circle-check"></i><span>Cash, bank &amp; M-Pesa balances at a glance</span></li><li><i class="fa-solid fa-circle-check"></i><span>Filter by branch, owner, or date range</span></li><li><i class="fa-solid fa-circle-check"></i><span>Actionable alerts for overdue items</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-file-invoice-dollar"></i></div><h3>Customers &amp; Sales</h3><p>Manage the full quote-to-cash cycle with professional branded documents and automated reminders.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Quotations, sales orders &amp; tax invoices</span></li><li><i class="fa-solid fa-circle-check"></i><span>Credit notes, receipts &amp; recurring billing</span></li><li><i class="fa-solid fa-circle-check"></i><span>Customer statements &amp; aging analysis</span></li><li><i class="fa-solid fa-circle-check"></i><span>Instant PDF export &amp; email delivery</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-truck-field"></i></div><h3>Purchases &amp; Suppliers</h3><p>Control spend from requisition to supplier payment with clean three-way matching.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Purchase orders &amp; goods received notes</span></li><li><i class="fa-solid fa-circle-check"></i><span>Supplier bills &amp; debit notes</span></li><li><i class="fa-solid fa-circle-check"></i><span>Vendor aging &amp; payment scheduling</span></li><li><i class="fa-solid fa-circle-check"></i><span>Automated expense categorization</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-boxes-stacked"></i></div><h3>Inventory &amp; Warehousing</h3><p>Track stock quantities, costs, and movements across every store, van, or warehouse in real time.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Multi-warehouse stock transfers</span></li><li><i class="fa-solid fa-circle-check"></i><span>Low-stock &amp; reorder level alerts</span></li><li><i class="fa-solid fa-circle-check"></i><span>Batch, serial &amp; expiry tracking</span></li><li><i class="fa-solid fa-circle-check"></i><span>Weighted average &amp; FIFO valuation</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-building-columns"></i></div><h3>Cash, Bank &amp; M-Pesa</h3><p>Keep every shilling accounted for with unified ledgers and fast statement reconciliation.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Multiple bank, petty cash &amp; M-Pesa accounts</span></li><li><i class="fa-solid fa-circle-check"></i><span>Auto-match deposits to open invoices</span></li><li><i class="fa-solid fa-circle-check"></i><span>Internal transfers &amp; bank charges</span></li><li><i class="fa-solid fa-circle-check"></i><span>Daily shift &amp; float reconciliation</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-book-open"></i></div><h3>Core Accounting &amp; GL</h3><p>Automated double-entry bookkeeping that turns everyday operations into audit-ready statements.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Flexible chart of accounts &amp; journals</span></li><li><i class="fa-solid fa-circle-check"></i><span>Profit &amp; Loss, Balance Sheet &amp; Trial Balance</span></li><li><i class="fa-solid fa-circle-check"></i><span>Cash flow &amp; equity statements</span></li><li><i class="fa-solid fa-circle-check"></i><span>Period locking &amp; closing entries</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-people-roof"></i></div><h3>Payroll &amp; HR</h3><p>Pay your team accurately and on time with statutory deductions handled automatically.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>PAYE, SHIF, NSSF, NITA &amp; Housing Levy</span></li><li><i class="fa-solid fa-circle-check"></i><span>Digital payslips &amp; bank upload files</span></li><li><i class="fa-solid fa-circle-check"></i><span>Loans, advances, bonuses &amp; deductions</span></li><li><i class="fa-solid fa-circle-check"></i><span>Employee records &amp; leave balances</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-users-gear"></i></div><h3>CRM &amp; Deal Pipeline</h3><p>Track leads, companies, contacts, and opportunities with visual Kanban boards and forecasting.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Drag-and-drop deal stages &amp; probabilities</span></li><li><i class="fa-solid fa-circle-check"></i><span>Activity timeline, tasks &amp; follow-ups</span></li><li><i class="fa-solid fa-circle-check"></i><span>Role-based team quotas &amp; limits</span></li><li><i class="fa-solid fa-circle-check"></i><span>Weighted 90-day revenue forecast</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-chart-pie"></i></div><h3>180+ Reports &amp; Tax</h3><p>Generate instant management, tax, and operational reports with export to PDF, Excel, or CSV.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>VAT, WHT &amp; eTIMS summary reports</span></li><li><i class="fa-solid fa-circle-check"></i><span>Sales by product, customer &amp; rep</span></li><li><i class="fa-solid fa-circle-check"></i><span>Profitability by branch or project</span></li><li><i class="fa-solid fa-circle-check"></i><span>Scheduled executive report packs</span></li></ul></div></div><div class="compliance-banner"><div><h3>One platform. Zero duplicate data entry.</h3><p>Every invoice, receipt, stock movement, and payroll run posts straight to your books automatically—giving owners, accountants, and sales teams the exact same live numbers.</p><div class="stat-pills"><span class="stat-pill"><i class="fa-solid fa-check"></i> 180+ Built-in Reports</span><span class="stat-pill"><i class="fa-solid fa-check"></i> Multi-Branch Ready</span><span class="stat-pill"><i class="fa-solid fa-check"></i> Role-Based Permissions</span><span class="stat-pill"><i class="fa-solid fa-check"></i> Cloud &amp; Mobile Ready</span></div></div><a href="#" class="primary" onclick="parent.postMessage({acx:'login'},'*');return false;">Try Acacia Workspace</a></div></section><section class="section page-view" id="suite"><div class="sectionTitle"><span>The Acacia Suite</span><h2>All 9 Connected Apps in One Ecosystem</h2><p>Books is the heart. Every other app shares the same login, data, and real-time sync.</p></div><div class="modules"><div class="module"><div class="icon"><i class="fa-solid fa-book"></i></div><h3>Acacia Books</h3><p>Complete double-entry accounting, financial statements, bank &amp; M-Pesa reconciliation, and KRA eTIMS.</p><a href="#" class="module-link" onclick="parent.postMessage({acx:'login'},'*');return false;">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-users-gear"></i></div><h3>CRM &amp; Customers</h3><p>Leads, accounts, deal pipeline, quotes, activities, and weighted sales forecasting.</p><a href="#" class="module-link" onclick="parent.postMessage({acx:'login'},'*');return false;">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-cash-register"></i></div><h3>Point of Sale</h3><p>Fast touch checkout with cash, M-Pesa, card, instant receipts, and offline support.</p><a href="https://acacia-pos.vercel.app/" target="_blank" class="module-link">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-envelope-open-text"></i></div><h3>Acacia Mail</h3><p>Business mailbox with folders, labels, schedule send, shared calendar, and notes.</p><a href="https://acacia-mail.vercel.app/" target="_blank" class="module-link">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-cart-shopping"></i></div><h3>Sales &amp; Distribution</h3><p>Order routing, field sales reps, delivery tracking, and live revenue monitoring.</p><a href="https://sales-xi-cyan.vercel.app/#revenue" target="_blank" class="module-link">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-boxes-stacked"></i></div><h3>Inventory &amp; Warehouse</h3><p>Multi-warehouse stock levels, transfers, reorder alerts, batch tracking, and valuation.</p><a href="#" class="module-link" onclick="parent.postMessage({acx:'login'},'*');return false;">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-people-roof"></i></div><h3>Payroll &amp; HR</h3><p>Automated PAYE, SHIF, NSSF, NITA, Housing Levy, payslips, and leave management.</p><a href="#" class="module-link" onclick="parent.postMessage({acx:'login'},'*');return false;">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-truck-field"></i></div><h3>Purchases &amp; Vendors</h3><p>Purchase orders, supplier bills, goods received notes, and vendor aging reports.</p><a href="#" class="module-link" onclick="parent.postMessage({acx:'login'},'*');return false;">Open app <i class="fa-solid fa-arrow-right"></i></a></div><div class="module"><div class="icon"><i class="fa-solid fa-chart-line"></i></div><h3>Analytics &amp; Reports</h3><p>180+ ready-made financial, sales, tax, and operational reports with live dashboards.</p><a href="#" class="module-link" onclick="parent.postMessage({acx:'login'},'*');return false;">Open app <i class="fa-solid fa-arrow-right"></i></a></div></div></section><section class="section-alt page-view" id="pricing"><div class="sectionTitle"><span>Simple Pricing</span><h2>Plans built to grow with your business</h2><p>No hidden fees. Start with what you need and scale across the Acacia suite anytime.</p><div class="billing-toggle"><button type="button" class="billing-btn active" id="btnMonthly" onclick="setBilling('monthly')">Monthly</button><button type="button" class="billing-btn" id="btnYearly" onclick="setBilling('yearly')">Yearly <span class="save-pill">Save 20%</span></button></div></div><div class="pricing-grid"><div class="price-card"><h3>Starter</h3><p class="price-desc">For small teams and growing businesses getting organized.</p><div class="price-amount"><strong data-monthly="KSh 2,500" data-yearly="KSh 2,000">KSh 2,500</strong><span>/ month</span></div><ul class="price-features"><li><i class="fa-solid fa-check"></i><span>Up to 3 users included</span></li><li><i class="fa-solid fa-check"></i><span>Acacia Books Core Accounting</span></li><li><i class="fa-solid fa-check"></i><span>Quotations, Invoices &amp; Receipts</span></li><li><i class="fa-solid fa-check"></i><span>M-Pesa &amp; Bank Reconciliation</span></li><li><i class="fa-solid fa-check"></i><span>Email &amp; Chat Support</span></li></ul><a href="#" class="price-btn" onclick="parent.postMessage({acx:'register',plan:'starter'},'*');return false;">Start with Starter</a></div><div class="price-card featured"><div class="popular-badge">Most Popular</div><h3>Growth Suite</h3><p class="price-desc">Full power of Acacia Books, CRM, and POS connected together.</p><div class="price-amount"><strong data-monthly="KSh 6,500" data-yearly="KSh 5,200">KSh 6,500</strong><span>/ month</span></div><ul class="price-features"><li><i class="fa-solid fa-check"></i><span>Up to 15 users included</span></li><li><i class="fa-solid fa-check"></i><span>Everything in Starter</span></li><li><i class="fa-solid fa-check"></i><span>Full Acacia CRM &amp; Deal Pipeline</span></li><li><i class="fa-solid fa-check"></i><span>KRA eTIMS Integration &amp; Payroll</span></li><li><i class="fa-solid fa-check"></i><span>Multi-Warehouse Inventory &amp; POS</span></li><li><i class="fa-solid fa-check"></i><span>Priority Support</span></li></ul><a href="#" class="price-btn" onclick="parent.postMessage({acx:'register',plan:'growth'},'*');return false;">Get Growth Suite</a></div><div class="price-card"><h3>Enterprise</h3><p class="price-desc">Tailored controls, SLAs, and onboarding for larger organizations.</p><div class="price-amount"><strong>Custom</strong><span>/ tailored plan</span></div><ul class="price-features"><li><i class="fa-solid fa-check"></i><span>Unlimited users &amp; branches</span></li><li><i class="fa-solid fa-check"></i><span>All 9 connected Acacia apps</span></li><li><i class="fa-solid fa-check"></i><span>Custom API &amp; ERP integrations</span></li><li><i class="fa-solid fa-check"></i><span>Dedicated account manager</span></li><li><i class="fa-solid fa-check"></i><span>99.99% uptime SLA guarantee</span></li></ul><a href="#" class="price-btn" onclick="parent.postMessage({acx:'register',plan:'enterprise'},'*');return false;">Contact Sales</a></div></div><div class="sectionTitle" style="margin-top:64px"><span>Custom Estimator</span><h2>Interactive Suite &amp; Seat Estimator</h2><p>Configure users, branches, billing cycle, add-ons, and VAT/volume discounts to model your exact Acacia Enterprise investment.</p></div><div class="adv-wrap"><div class="adv-card"><h3>Configure Your Workspace</h3><p class="adv-sub">Base tiers include KSh 2,500 (Starter) and KSh 6,500 (Growth Suite) monthly before 20% annual savings.</p><div class="adv-grid"><div class="adv-field"><label for="advTier">Base Plan</label><select id="advTier" onchange="calcAdvancePricing()"><option value="starter">Starter (up to 3 seats incl.)</option><option value="growth" selected>Growth Suite (up to 15 seats incl.)</option><option value="enterprise">Enterprise Base (25 seats incl.)</option></select></div><div class="adv-field"><label for="advCycle">Billing Cycle</label><select id="advCycle" onchange="calcAdvancePricing()"><option value="monthly">Monthly</option><option value="yearly" selected>Yearly (Save 20%)</option></select></div><div class="adv-field"><label for="advUsers">Total Users / Seats</label><input type="number" id="advUsers" min="1" max="500" value="20" oninput="calcAdvancePricing()"></div><div class="adv-field"><label for="advBranches">Branches / Warehouses</label><input type="number" id="advBranches" min="1" max="100" value="2" oninput="calcAdvancePricing()"></div><div class="adv-field"><label for="advCurrency">Currency</label><select id="advCurrency" onchange="calcAdvancePricing()"><option value="KES" selected>KES (KSh)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option></select></div><div class="adv-field"><label for="advVat">Include 16% VAT</label><select id="advVat" onchange="calcAdvancePricing()"><option value="yes" selected>Yes (Tax-inclusive estimate)</option><option value="no">No (Excl. VAT)</option></select></div></div><div class="adv-addons"><label class="adv-addon active" id="addonEtimsWrap"><input type="checkbox" id="addonEtims" checked onchange="calcAdvancePricing()"><div><strong>KRA eTIMS &amp; Daraja Sync</strong><span>+KSh 1,200 / mo · Real-time QR &amp; STK push</span></div></label><label class="adv-addon active" id="addonPayrollWrap"><input type="checkbox" id="addonPayroll" checked onchange="calcAdvancePricing()"><div><strong>Payroll &amp; Statutory Pack</strong><span>+KSh 1,500 / mo · PAYE, SHIF, NSSF, Housing</span></div></label><label class="adv-addon" id="addonPosWrap"><input type="checkbox" id="addonPos" onchange="calcAdvancePricing()"><div><strong>Offline POS &amp; Van Sales</strong><span>+KSh 1,800 / mo · Multi-lane checkout</span></div></label><label class="adv-addon" id="addonSlaWrap"><input type="checkbox" id="addonSla" onchange="calcAdvancePricing()"><div><strong>Dedicated SLA &amp; Onboarding</strong><span>+KSh 4,500 / mo · Priority 99.99% support</span></div></label></div></div><div class="adv-card"><h3>Estimated Investment</h3><p class="adv-sub" id="advMeta">Growth Suite · Yearly billing</p><div class="adv-summary-row"><span>Base &amp; Extra Seats</span><strong id="advBaseOut">KSh 0</strong></div><div class="adv-summary-row"><span>Branch Add-ons</span><strong id="advBranchOut">KSh 0</strong></div><div class="adv-summary-row"><span>Selected Modules</span><strong id="advAddonOut">KSh 0</strong></div><div class="adv-summary-row"><span>Volume Discount</span><strong id="advDiscOut" style="color:#16a34a">KSh 0</strong></div><div class="adv-summary-row"><span>VAT (16%)</span><strong id="advVatOut">KSh 0</strong></div><div class="adv-summary-total"><span>Total / month</span><strong id="advTotalOut">KSh 0</strong></div><div style="font-size:12px;color:#64748b;margin-bottom:16px" id="advAnnualOut">Billed annually: KSh 0 / yr</div><a href="#" class="price-btn" onclick="parent.postMessage({acx:'register',plan:document.getElementById('advTier').value},'*');return false;">Proceed with Estimate in CRM</a></div></div><table class="adv-table"><thead><tr><th>Tier</th><th>Included Seats</th><th>Extra Seat / mo</th><th>Extra Branch / mo</th><th>Best For</th></tr></thead><tbody><tr><td>Starter</td><td>3</td><td>KSh 600</td><td>KSh 900</td><td>Micro-businesses &amp; single shop</td></tr><tr><td>Growth Suite</td><td>15</td><td>KSh 500</td><td>KSh 750</td><td>Multi-branch SMEs &amp; CRM teams</td></tr><tr><td>Enterprise</td><td>25</td><td>KSh 400</td><td>KSh 600</td><td>Distributed operations &amp; custom SLA</td></tr></tbody></table></section><section class="section page-view" id="book-local"><div class="sectionTitle"><span>Made For How You Trade</span><h2>Local rules and local money, built in</h2><p>Designed from the ground up for Kenyan and East African tax compliance, mobile money workflows, and statutory payroll—no clunky third-party workarounds.</p></div><div class="solutions-grid"><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-file-shield"></i></div><h3>KRA eTIMS Integration</h3><p>Submit tax-compliant electronic invoices and credit notes directly from Acacia Books and POS in real time.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Real-time eTIMS QR code &amp; CU invoice numbering</span></li><li><i class="fa-solid fa-circle-check"></i><span>Automatic stock item &amp; HS code synchronization</span></li><li><i class="fa-solid fa-circle-check"></i><span>Credit notes linked to original eTIMS receipts</span></li><li><i class="fa-solid fa-circle-check"></i><span>Offline queue retry when connectivity drops</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-mobile-screen"></i></div><h3>M-Pesa &amp; Mobile Money</h3><p>Collect payments via Paybill, Till, or STK Push and reconcile every transaction automatically against bank statements.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Instant C2B &amp; STK Push payment confirmation</span></li><li><i class="fa-solid fa-circle-check"></i><span>Auto-match receipts to open customer invoices</span></li><li><i class="fa-solid fa-circle-check"></i><span>Multi-account cash, bank, and M-Pesa ledgers</span></li><li><i class="fa-solid fa-circle-check"></i><span>Daily shift &amp; float reconciliation summaries</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-people-roof"></i></div><h3>Kenyan Payroll Statutories</h3><p>Run accurate monthly payroll with all statutory deductions calculated automatically per employee.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Automated PAYE, SHIF, NSSF, NITA &amp; Housing Levy</span></li><li><i class="fa-solid fa-circle-check"></i><span>Ready-to-upload iTax P9, P10 &amp; bank schedules</span></li><li><i class="fa-solid fa-circle-check"></i><span>Digital payslips delivered via email &amp; portal</span></li><li><i class="fa-solid fa-circle-check"></i><span>Loans, advances, allowances &amp; leave tracking</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-percent"></i></div><h3>VAT &amp; Withholding Tax</h3><p>Handle standard, zero-rated, and exempt VAT alongside automated WHT certificates and tax schedules.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Input &amp; output VAT control accounts</span></li><li><i class="fa-solid fa-circle-check"></i><span>16%, 8%, 0%, and Exempt tax code presets</span></li><li><i class="fa-solid fa-circle-check"></i><span>Withholding tax (WHT) tracking per supplier</span></li><li><i class="fa-solid fa-circle-check"></i><span>One-click monthly VAT return working papers</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-coins"></i></div><h3>Multi-Currency &amp; FX</h3><p>Invoice international clients and pay foreign suppliers in USD, EUR, GBP, UGX, TZS, and more while reporting in KES.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Daily exchange rates &amp; manual rate overrides</span></li><li><i class="fa-solid fa-circle-check"></i><span>Realized &amp; unrealized FX gain/loss posting</span></li><li><i class="fa-solid fa-circle-check"></i><span>Dual-currency invoices &amp; customer statements</span></li><li><i class="fa-solid fa-circle-check"></i><span>Consolidated group reporting in base currency</span></li></ul></div><div class="solution-card"><div class="sol-icon"><i class="fa-solid fa-shield-halved"></i></div><h3>Audit Trail &amp; Controls</h3><p>Stay audit-ready year-round with immutable logs, role-based approvals, and Kenya Data Protection compliance.</p><ul class="local-bullets"><li><i class="fa-solid fa-circle-check"></i><span>Timestamped user activity &amp; edit history</span></li><li><i class="fa-solid fa-circle-check"></i><span>Maker-checker approval workflows for payments</span></li><li><i class="fa-solid fa-circle-check"></i><span>Period locking after monthly tax filing</span></li><li><i class="fa-solid fa-circle-check"></i><span>Encrypted automated daily cloud backups</span></li></ul></div></div><div class="compliance-banner"><div><h3>Built for Kenya. Ready for East Africa.</h3><p>Every local rule is updated automatically as regulations evolve—so your finance team spends less time on spreadsheets and more time growing the business.</p><div class="stat-pills"><span class="stat-pill"><i class="fa-solid fa-check"></i> KRA eTIMS Ready</span><span class="stat-pill"><i class="fa-solid fa-check"></i> M-Pesa Daraja 2.0</span><span class="stat-pill"><i class="fa-solid fa-check"></i> SHIF &amp; Housing Levy</span><span class="stat-pill"><i class="fa-solid fa-check"></i> IFRS-Aligned</span></div></div><a href="#" class="primary" onclick="parent.postMessage({acx:'login'},'*');return false;">Launch Acacia Workspace</a></div></section><section class="section-alt page-view" id="book-faq"><div class="sectionTitle"><span>Good Questions</span><h2>Frequently Asked Questions</h2><p>Find quick answers about Acacia Books, CRM, KRA eTIMS compliance, M-Pesa integration, pricing, and security.</p></div><div class="faq-controls"><div class="faq-search-wrap"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="faqSearch" class="faq-search" placeholder="Search questions (e.g. eTIMS, M-Pesa, pricing, payroll, backup)..." oninput="filterFaq()"></div><div class="faq-cats"><button type="button" class="faq-cat-btn active" onclick="setFaqCat('all',this)">All</button><button type="button" class="faq-cat-btn" onclick="setFaqCat('general',this)">General</button><button type="button" class="faq-cat-btn" onclick="setFaqCat('compliance',this)">eTIMS &amp; Tax</button><button type="button" class="faq-cat-btn" onclick="setFaqCat('payments',this)">M-Pesa &amp; Billing</button><button type="button" class="faq-cat-btn" onclick="setFaqCat('security',this)">Security &amp; Setup</button></div></div><div class="faq-list" id="faqList"><div class="faq-item open" data-cat="general"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>How do the 9 connected Acacia apps work together?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">Every app in the Acacia Enterprise suite shares a single login, user directory, and real-time database. When a sale closes in CRM or Point of Sale, inventory automatically adjusts, an eTIMS-ready invoice is posted in Acacia Books, and executive dashboards update immediately—with zero manual exports.</div></div><div class="faq-item" data-cat="compliance"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>Is Acacia Books fully compliant with KRA eTIMS?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">Yes. Acacia Books and Point of Sale connect directly to KRA eTIMS so invoices, receipts, credit notes, customers, and stock items are transmitted automatically with valid QR codes and control unit numbers. If your internet drops, entries queue safely and sync automatically once you are back online.</div></div><div class="faq-item" data-cat="payments"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>Does Acacia support M-Pesa Paybill, Till, and STK Push reconciliation?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">Absolutely. You can connect your M-Pesa Paybill or Buy Goods Till to trigger STK Push prompts, receive instant payment confirmations, and automatically match mobile money deposits to open customer invoices and cashbooks.</div></div><div class="faq-item" data-cat="compliance"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>Are Kenyan statutory payroll deductions updated automatically?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">Yes. PAYE, SHIF, NSSF, NITA, and the Affordable Housing Levy are calculated automatically per employee. Whenever statutory rates or tax bands change, we push platform updates so your monthly payroll runs stay accurate without manual formula edits.</div></div><div class="faq-item" data-cat="payments"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>Can I switch between Starter, Growth Suite, and Enterprise plans?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">Yes. You can upgrade or downgrade your plan at any time. Switching from Monthly to Yearly billing saves you 20% immediately, and your existing data, users, and history carry over seamlessly with no downtime.</div></div><div class="faq-item" data-cat="general"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>Can I manage multiple branches, warehouses, or companies?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">Yes. Acacia supports multi-branch operations and multi-warehouse inventory transfers with separate stock valuations, branch-level P&amp;L reports, and consolidated executive views for management.</div></div><div class="faq-item" data-cat="security"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>How is my business data secured and backed up?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">All data is encrypted in transit (TLS 1.3) and at rest, protected by role-based access controls, audit logs, and automated daily cloud backups. Admins can set strict limits per role for deals, contacts, storage, and CSV exports directly inside Settings.</div></div><div class="faq-item" data-cat="security"><button type="button" class="faq-q" onclick="toggleFaq(this)"><span>Can we import our existing customers, stock, and opening balances?</span><i class="fa-solid fa-chevron-down"></i></button><div class="faq-a">Yes. You can import customers, suppliers, products, chart of accounts, and opening balances using simple CSV/Excel templates. Our onboarding team is also available to help migrate from legacy desktop accounting software or spreadsheets.</div></div></div><div class="faq-cta"><div><h3 style="font-size:19px;font-weight:800;color:#0f172a;margin-bottom:4px">Still have questions?</h3><p style="font-size:14px;color:#64748b">Sign in to explore the live Acacia CRM workspace or reach our team for a guided walkthrough.</p></div><a href="#" class="primary" onclick="parent.postMessage({acx:'login'},'*');return false;">Sign In to Acacia CRM</a></div></section><footer><div class="bottomFooter"><p>&copy; 2026 Acacia Enterprise Platform Ecosystem.</p><p>System Status: <span style="color:#16a34a;font-weight:700">● Online Operational Grid</span></p></div></footer><script>function showPage(id){document.querySelectorAll('.page-view').forEach(function(el){el.classList.remove('active-page');});var target=document.getElementById(id);if(target){target.classList.add('active-page');}document.querySelectorAll('nav a[data-page]').forEach(function(a){a.classList.toggle('active',a.getAttribute('data-page')===id);});window.scrollTo({top:0,behavior:'smooth'});}function setBilling(mode){document.getElementById('btnMonthly').classList.toggle('active',mode==='monthly');document.getElementById('btnYearly').classList.toggle('active',mode==='yearly');document.querySelectorAll('[data-monthly]').forEach(function(el){el.textContent=el.getAttribute(mode==='yearly'?'data-yearly':'data-monthly');});}var activeFaqCat='all';function toggleFaq(btn){var item=btn.closest('.faq-item');if(item)item.classList.toggle('open');}function setFaqCat(cat,btn){activeFaqCat=cat;document.querySelectorAll('.faq-cat-btn').forEach(function(b){b.classList.remove('active');});if(btn)btn.classList.add('active');filterFaq();}function filterFaq(){var q=(document.getElementById('faqSearch').value||'').toLowerCase().trim();document.querySelectorAll('.faq-item').forEach(function(item){var catOk=activeFaqCat==='all'||item.getAttribute('data-cat')===activeFaqCat;var textOk=!q||item.textContent.toLowerCase().indexOf(q)!==-1;item.style.display=(catOk&&textOk)?'block':'none';});}function calcAdvancePricing(){var tiers={starter:{base:2500,seats:3,seatFee:600,branchFee:900,label:'Starter'},growth:{base:6500,seats:15,seatFee:500,branchFee:750,label:'Growth Suite'},enterprise:{base:14500,seats:25,seatFee:400,branchFee:600,label:'Enterprise'}};var tKey=document.getElementById('advTier').value;var cycle=document.getElementById('advCycle').value;var users=Math.max(1,parseInt(document.getElementById('advUsers').value||'1',10));var branches=Math.max(1,parseInt(document.getElementById('advBranches').value||'1',10));var cur=document.getElementById('advCurrency').value;var incVat=document.getElementById('advVat').value==='yes';var t=tiers[tKey];var extraSeats=Math.max(0,users-t.seats);var extraBranches=Math.max(0,branches-1);var baseSubtotal=t.base+(extraSeats*t.seatFee);var branchSubtotal=extraBranches*t.branchFee;var addons=[{id:'addonEtims',wrap:'addonEtimsWrap',fee:1200},{id:'addonPayroll',wrap:'addonPayrollWrap',fee:1500},{id:'addonPos',wrap:'addonPosWrap',fee:1800},{id:'addonSla',wrap:'addonSlaWrap',fee:4500}];var addonSubtotal=0;addons.forEach(function(a){var el=document.getElementById(a.id);var wrap=document.getElementById(a.wrap);if(el&&el.checked){addonSubtotal+=a.fee;if(wrap)wrap.classList.add('active');}else if(wrap){wrap.classList.remove('active');}});var gross=baseSubtotal+branchSubtotal+addonSubtotal;var cycleFactor=cycle==='yearly'?0.8:1;var afterCycle=gross*cycleFactor;var volRate=users>=50?0.1:users>=30?0.05:0;var volDisc=afterCycle*volRate;var net=afterCycle-volDisc;var vat=incVat?net*0.16:0;var total=net+vat;var rate=cur==='USD'?1/129:cur==='EUR'?0.92/129:1;var sym=cur==='USD'?'$':cur==='EUR'?'€':'KSh ';var fmt=function(n){var v=n*rate;return sym+(cur==='KES'?Math.round(v).toLocaleString():v.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}));};document.getElementById('advMeta').textContent=t.label+' · '+(cycle==='yearly'?'Yearly (20% off)':'Monthly')+' · '+users+' users, '+branches+' branch(es)';document.getElementById('advBaseOut').textContent=fmt(baseSubtotal*cycleFactor);document.getElementById('advBranchOut').textContent=fmt(branchSubtotal*cycleFactor);document.getElementById('advAddonOut').textContent=fmt(addonSubtotal*cycleFactor);document.getElementById('advDiscOut').textContent=(volDisc>0?'-':'')+fmt(volDisc);document.getElementById('advVatOut').textContent=fmt(vat);document.getElementById('advTotalOut').textContent=fmt(total);document.getElementById('advAnnualOut').textContent=(cycle==='yearly'?'Billed annually: '+fmt(total*12)+' / yr':'Month-to-month billing (switch to Yearly to save 20%)');}setTimeout(calcAdvancePricing,50);<\/script></body></html>`;
    }

    // --- Pricing Plan Preview inside Create Account ---
    function updateRegisterPlanPreview() {
      const planKey = (document.getElementById('registerPlan') && document.getElementById('registerPlan').value) || 'growth';
      const billing = (document.getElementById('registerBilling') && document.getElementById('registerBilling').value) || 'yearly';
      const summary = document.getElementById('registerPlanSummary');
      const plan = REGISTER_PLANS[planKey] || REGISTER_PLANS.growth;
      if (!summary) return;
      if (plan.monthly === null) {
        summary.innerHTML = `Selected: <strong class="text-slate-900">${plan.label}</strong> · Custom tailored pricing`;
        return;
      }
      const price = billing === 'yearly' ? plan.yearly : plan.monthly;
      const note = billing === 'yearly' ? 'billed yearly, 20% off' : 'billed monthly';
      summary.innerHTML = `Selected: <strong class="text-slate-900">${plan.label}</strong> · KSh ${price.toLocaleString()} / mo (${note})`;
    }

    // --- Acacia Login / Create Account Modal ---
    function setAuthMode(mode) {
      const isRegister = mode === 'register';
      const title = document.getElementById('authModalTitle');
      const submitBtn = document.getElementById('authSubmitBtn');
      const tabLogin = document.getElementById('tabAuthLogin');
      const tabReg = document.getElementById('tabAuthRegister');
      const extra = document.getElementById('registerExtraFields');
      const forgotBtn = document.getElementById('forgotPasswordBtn');
      const switchBtn = document.getElementById('switchAuthLinkBtn');
      const fullNameInput = document.getElementById('registerFullName');
      const confirmPwdInput = document.getElementById('registerConfirmPassword');
      const planInput = document.getElementById('registerPlan');
      const billingInput = document.getElementById('registerBilling');

      if (title) title.textContent = isRegister ? 'Create account' : 'Login';
      if (submitBtn) {
        submitBtn.textContent = isRegister ? 'Create account' : 'Login';
        submitBtn.dataset.mode = isRegister ? 'register' : 'login';
      }
      if (extra) extra.classList.toggle('hidden', !isRegister);
      if (fullNameInput) fullNameInput.required = isRegister;
      if (confirmPwdInput) confirmPwdInput.required = isRegister;
      if (planInput) planInput.required = isRegister;
      if (billingInput) billingInput.required = isRegister;
      if (isRegister) updateRegisterPlanPreview();
      if (forgotBtn) forgotBtn.classList.toggle('hidden', isRegister);
      if (switchBtn) {
        switchBtn.textContent = isRegister ? 'Already have an account? Login' : 'Need an account? Create account';
      }
      if (tabLogin && tabReg) {
        if (isRegister) {
          tabReg.className = 'px-3 py-1 rounded-md bg-white text-slate-900 shadow-sm cursor-pointer';
          tabLogin.className = 'px-3 py-1 rounded-md text-slate-600 hover:text-slate-900 cursor-pointer';
        } else {
          tabLogin.className = 'px-3 py-1 rounded-md bg-white text-slate-900 shadow-sm cursor-pointer';
          tabReg.className = 'px-3 py-1 rounded-md text-slate-600 hover:text-slate-900 cursor-pointer';
        }
      }
    }

    function openLoginModal(mode = 'login', presetPlan = null) {
      const modal = document.getElementById('loginModal');
      if (!modal) return;
      if (presetPlan && REGISTER_PLANS[presetPlan]) {
        const planInput = document.getElementById('registerPlan');
        if (planInput) planInput.value = presetPlan;
      }
      setAuthMode(mode);
      updateRegisterPlanPreview();
      try {
        const saved = JSON.parse(localStorage.getItem('acacia_remembered_login') || 'null');
        if (saved) {
          document.getElementById('loginEmail').value = saved.email || 'adminacaciabooks@gmail.com';
          document.getElementById('loginCompany').value = saved.company || 'Tech Guru Limited';
          document.getElementById('loginRole').value = saved.role || 'Admin';
          document.getElementById('loginRemember').checked = true;
        }
      } catch (e) {}
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      lucide.createIcons();
      setTimeout(() => {
        const pwd = document.getElementById('loginPassword');
        if (pwd) pwd.focus();
      }, 50);
    }

    function closeLoginModal() {
      const modal = document.getElementById('loginModal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function handleAcaciaLogin(e) {
      e.preventDefault();
      const mode = (document.getElementById('authSubmitBtn') && document.getElementById('authSubmitBtn').dataset.mode) || 'login';
      const email = document.getElementById('loginEmail').value.trim();
      const company = document.getElementById('loginCompany').value.trim();
      const role = document.getElementById('loginRole').value;
      const remember = document.getElementById('loginRemember').checked;
      const pwd = document.getElementById('loginPassword').value;
      const plan = (document.getElementById('registerPlan') && document.getElementById('registerPlan').value) || 'growth';
      const billingCycle = (document.getElementById('registerBilling') && document.getElementById('registerBilling').value) || 'yearly';

      if (mode === 'register') {
        const fullName = (document.getElementById('registerFullName').value || '').trim();
        const confirmPwd = document.getElementById('registerConfirmPassword').value;
        if (pwd !== confirmPwd) {
          showToast('Passwords do not match.', 'error');
          return;
        }
        try {
          const accounts = JSON.parse(localStorage.getItem('acacia_accounts') || '[]');
          accounts.push({ fullName, email, company, role, plan, billingCycle, createdAt: new Date().toISOString() });
          localStorage.setItem('acacia_accounts', JSON.stringify(accounts));
        } catch (err) {}
      }

      try {
        if (remember) {
          localStorage.setItem('acacia_remembered_login', JSON.stringify({ email, company, role }));
        } else {
          localStorage.removeItem('acacia_remembered_login');
        }
        localStorage.setItem('loggedInUser', JSON.stringify({
          email,
          company,
          role,
          ...(mode === 'register' ? { plan, billingCycle } : {}),
        }));
      } catch (err) {}

      closeLoginModal();
      hideLandingPage();
      const planLabel = (REGISTER_PLANS[plan] && REGISTER_PLANS[plan].label) || plan;
      showToast(
        mode === 'register'
          ? `Account created for ${company} — ${planLabel} (${billingCycle})`
          : `Signed in as ${role} (${company})`,
        'success'
      );
    }

    function handleLogout() {
      try {
        localStorage.removeItem('loggedInUser');
      } catch (err) {}
      showLandingPage();
      showToast('You have been logged out.', 'info');
    }

    window.addEventListener('DOMContentLoaded', () => {
      try {
        loadPersistedSettings();
        initExactLandingPage();
        renderDealsView();
        if (localStorage.getItem('loggedInUser')) {
          hideLandingPage();
        } else {
          showLandingPage();
        }
      } catch (err) {
        console.error('Acacia CRM init error:', err);
        renderDealsView();
      }
    });

// --- INSTALL AS AN APP (works on https or localhost) ---
(function () {
  var standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  let deferred = null, pill = null;
  const hidden = () => { try { return Date.now() < Number(localStorage.getItem('acx_install_hidden') || 0); } catch (e) { return false; } };
  const hide = (days) => { if (days) { try { localStorage.setItem('acx_install_hidden', Date.now() + days * 864e5); } catch (e) {} } if (pill) { pill.remove(); pill = null; } };
  function show(label, onclick) {
    if (pill || standalone() || hidden() || !document.body) return;
    pill = document.createElement('div');
    const narrow = window.innerWidth <= 700;
    pill.style.cssText = 'position:fixed;bottom:16px;right:' + (narrow ? '64px' : 'calc(10rem + 16px)') + ';z-index:70;display:flex;align-items:center;gap:6px;background:#6366f1;color:#fff;border-radius:999px;padding:9px 8px 9px 16px;font:600 13px system-ui,Segoe UI,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer;max-width:calc(100vw - 80px)';
    pill.innerHTML = '<span></span><button type="button" aria-label="Dismiss" style="padding:0 8px;opacity:.85;font-size:16px;line-height:1;background:none;border:0;color:inherit;cursor:pointer">&times;</button>';
    pill.firstChild.textContent = label;
    pill.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') return hide(7); onclick(); });
    document.body.appendChild(pill);
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; show('Install app', () => { if (!deferred) return; deferred.prompt(); deferred.userChoice.then(() => { deferred = null; hide(); }, () => {}); }); });
  window.addEventListener('appinstalled', () => hide());
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
  if (ios) window.addEventListener('load', () => setTimeout(() => show('Install: tap Share, then Add to Home Screen', () => hide(7)), 2500));
})();
