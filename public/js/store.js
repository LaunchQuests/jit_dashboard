/* Store App (Training Hub) – tablet-first.
   Home → 01 Product Training · 02 Features & Benefits · 03 Mechanisms · 04 Latest Additions · 05 Test / Assessment (PIN)
   Menu → Employee Management (PIN) · To-Do List · Notifications · Store Profile · Store reports (PIN) · Help · Logout */
(function () {
  const { ic, esc, watchArt, api, toast, modal, fmtDate, monthLabel, inr, youTubeId, vimeoId, reportViewer, scoreCls, confirmBox } = UI;
  const root = document.getElementById('root');
  let S = null;          // bootstrap data
  let cleanup = null;    // per-page teardown (players, timers)
  let DIR = null;        // central cities + stores (dropdowns)
  const modelCache = new Map();

  UI.setUnauthorized(() => { if (S) { S = null; showLogin(); } });

  const brandById = id => S.brands.find(b => b.id === id);
  const prog = id => (S.progress.models || {})[id] || 0;
  const isFav = id => (S.progress.favorites || []).includes(id);
  const store = (k, v) => { const key = `jit_${k}_${S ? S.me.id : ''}`; if (v === undefined) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } } localStorage.setItem(key, JSON.stringify(v)); };
  const learner = () => store('learner');
  const brandArt = b => b.imageFileId ? watchArt(b, b.name) : b.imageUrl ? watchArt({ imageUrl: b.imageUrl, name: b.name }, b.name) : watchArt({ look: b.look }, b.name);
  const SEG = { fashion: 'Fashion Brand', manufacturer: 'Watch Manufacturer', luxury: 'Luxury Brand' };
  async function directory() { if (!DIR) { try { DIR = await api('directory'); store('dir', DIR); } catch (e) { DIR = store('dir') || { cities: [], stores: [] }; } } return DIR; }
  async function getModel(id) {
    if (modelCache.has(id)) return modelCache.get(id);
    const m = await api('catalog/' + id);
    modelCache.set(id, m);
    return m;
  }
  const loading = (page, label = 'Loading…') => { page.innerHTML = `<div class="wrap"><div class="loading-box"><span class="spin"></span>${esc(label)}</div></div>`; };
  const crumbs = (items) => `<div class="crumbs"><a class="back" href="${items[items.length - 2] ? items[items.length - 2][1] : '#/home'}" aria-label="Back">${ic('left')}</a>${items.map(([l, h], i) => i < items.length - 1 ? `<a href="${h}">${esc(l)}</a> / ` : `<span>${esc(l)}</span>`).join('')}</div>`;
  const errBox = (page, ex, retry) => { page.innerHTML = `<div class="wrap"><div class="card pad empty-state">${ic(ex.offline ? 'wifioff' : 'alert')}<h3>${ex.offline ? 'You are offline' : 'Something went wrong'}</h3><p class="muted">${esc(ex.message)}</p><button class="btn" id="retry">${ic('refresh')} Try again</button></div></div>`; page.querySelector('#retry').onclick = retry; };

  // ---------------- LOGIN ----------------
  async function showLogin() {
    if (cleanup) { cleanup(); cleanup = null; }
    root.innerHTML = `
    <main class="login">
      <section class="login-hero">
        ${UI.logo('lg')}
        <h1>Training Hub</h1>
        <div class="tag">KNOW MORE. SELL BETTER.</div>
        <p class="lead">Product training, features &amp; benefits, the latest arrivals and team assessments – in one place for every Just In Time store.</p>
      </section>
      <section class="login-card">
        <h2>Store Login</h2>
        <p class="sub">Sign in with your store's Training Hub login.</p>
        <form id="lf" novalidate>
          <div class="field"><label for="lc">City</label><select class="select" id="lc"><option value="">All cities</option></select></div>
          <div class="field"><label for="ls">Store Name</label><select class="select" id="ls" required><option value="">Loading stores…</option></select></div>
          <div class="field"><label for="lp">Password</label><div class="input-wrap"><input class="input" id="lp" type="password" placeholder="Enter password" autocomplete="current-password" required><button type="button" class="icon-btn" id="eye" aria-label="Show password">${ic('eye')}</button></div></div>
          <div class="err" id="le" role="alert"></div>
          <button class="btn lg" id="lb">Sign In</button>
          <button type="button" class="linkbtn forgot" id="fp">Forgot password?</button>
        </form>
        <p class="foot">Authorized store access only</p>
        <a class="get-app" href="/install?app=store"><img src="/icons/icon-192.png" alt=""><div><b>Download the app</b><small>Android · iPhone · Tablet · Laptop</small></div><span class="os">${ic('download')}</span></a>
        <div class="portal-links"><a href="/management">Management login</a><span class="muted">·</span><a href="/admin">Admin login</a></div>
      </section>
      <div class="login-foot">A STRONGER TEAM<br>A STRONGER BRAND</div>
    </main>`;
    const sel = root.querySelector('#ls'), csel = root.querySelector('#lc');
    let stores = [];
    const last = localStorage.getItem('jit_last_store');
    const fill = () => { const c = csel.value; sel.innerHTML = '<option value="">Select your store</option>' + stores.filter(s => !c || s.cityId === c).map(s => `<option value="${s.id}" ${s.id === last ? 'selected' : ''}>${esc(s.name)}</option>`).join(''); };
    try {
      stores = await fetch('/api/public/stores').then(r => r.json());
      const cities = [...new Map(stores.filter(s => s.cityId).map(s => [s.cityId, s.cityName])).entries()].sort((a, b) => String(a[1]).localeCompare(b[1]));
      csel.innerHTML = '<option value="">All cities</option>' + cities.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
      csel.closest('.field').classList.toggle('hidden', cities.length < 2);
      const ls = stores.find(s => s.id === last); if (ls && ls.cityId && cities.length > 1) csel.value = ls.cityId;
      fill();
    } catch { sel.innerHTML = '<option value="">Unable to load stores – check the connection</option>'; }
    csel.onchange = fill;
    root.querySelector('#fp').onclick = () => resetRequest(sel.value, stores);
    const pw = root.querySelector('#lp');
    root.querySelector('#eye').onclick = e => { const show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; e.currentTarget.innerHTML = ic(show ? 'eyeoff' : 'eye'); };
    root.querySelector('#lf').onsubmit = async e => {
      e.preventDefault();
      const err = root.querySelector('#le'), btn = root.querySelector('#lb');
      err.textContent = '';
      if (!sel.value) return (err.textContent = 'Please select your store.');
      if (!pw.value) return (err.textContent = 'Please enter the store password.');
      btn.disabled = true; btn.textContent = 'Signing in…';
      try {
        await api('auth/login', { body: { portal: 'store', storeId: sel.value, password: pw.value }, noAuthRedirect: true });
        localStorage.setItem('jit_last_store', sel.value);
        await boot();
      } catch (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Sign In'; }
    };
  }

  // ---------------- SHELL ----------------
  const NAV = [
    ['home', 'home', 'Home'],
    ['brands', 'watch', 'Product<br>Training'],
    ['features', 'book', 'Features &amp;<br>Benefits'],
    ['mechanisms', 'gear', 'Mechanisms'],
    ['latest', 'sparkle', 'Latest<br>Additions'],
    ['test', 'clip', 'Test /<br>Assessment', true],
    ['employees', 'users', 'Employee<br>Management', true],
    ['todo', 'checkc', 'To-Do<br>List'],
    ['notifications', 'bell', 'Notifications']
  ];
  // hamburger menu (client Phase 2 home screen)
  const MENU = [
    ['employees', 'users', 'Employee Management', 'Manager access', true],
    ['todo', 'checkc', 'To-Do List', 'Tasks from Central Admin and your store'],
    ['notifications', 'bell', 'Notifications', 'Announcements and updates'],
    ['profile', 'store', 'Store Profile', 'Store details and password'],
    ['reports/training', 'file', 'Store Reports', 'Manager access', true],
    ['help', 'help', 'Help', 'Guides and answers']
  ];
  function shell() {
    root.innerHTML = `
    <div class="app">
      <aside class="drawer" id="drawer" aria-label="Menu" aria-hidden="true"><div class="dr-h">${UI.logo('sm')}<div class="grow"><b>${esc(S.me.name)}</b><small>${esc(S.me.cityName || '')}</small></div><button class="icon-btn" id="drx" aria-label="Close menu">${ic('x')}</button></div>
        <nav>${MENU.map(([r, i, l, sub, locked]) => `<a href="#/${r}" data-m="${r}"><span class="ic navy">${ic(i)}</span><span class="grow"><b>${l}</b><small>${sub}</small></span>${locked ? ic(S.me.unlocked ? 'unlock' : 'lock', 'lock') : ic('right')}</a>`).join('')}</nav>
        <a href="#" class="dr-out" id="logout2">${ic('logout')}<span>Logout</span></a></aside>
      <div class="rail-backdrop hidden" id="db"></div>
      <nav class="rail" id="rail" aria-label="Main">
        ${NAV.map(([r, i, l, locked]) => `<a href="#/${r}" data-r="${r}">${ic(i)}<span>${l}</span>${locked ? `<span class="lockwrap">${ic(S.me.unlocked ? 'unlock' : 'lock', 'lock')}</span>` : ''}</a>`).join('')}
        <div class="spacer"></div>
        <a href="#" id="logout">${ic('logout')}<span>Logout</span></a>
      </nav>
      <div class="rail-backdrop hidden" id="rb"></div>
      <div class="app-main">
        <header class="app-head">
          <a class="logo" href="#/home">${UI.logo('sm')}<span>Training Hub</span></a>
          <button class="learner" id="lrn" title="Who is learning? Training progress is saved for this person.">${ic('user')}<span id="lrnn">${esc((learner() || {}).name || 'Who is learning?')}</span>${ic('down')}</button>
          <div class="net hidden" id="net" title="You are offline">${ic('wifioff')}<span>Offline</span></div>
          <div class="rel"><button class="icon-btn" id="bell" aria-label="Notifications">${ic('bell')}<span class="dot hidden" id="bdot"></span></button></div>
          <button class="icon-btn menu-btn" id="menu" aria-label="Menu">${ic('menu')}</button>
        </header>
        <main class="app-body" id="page"></main>
      </div>
    </div>`;
    const rail = root.querySelector('#rail'), rb = root.querySelector('#rb');
    const closeRail = () => { rail.classList.remove('open'); rb.classList.add('hidden'); };
    const drawer = root.querySelector('#drawer'), db = root.querySelector('#db');
    const closeDrawer = () => { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); db.classList.add('hidden'); };
    root.querySelector('#menu').onclick = () => { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); db.classList.remove('hidden'); };
    db.onclick = closeDrawer; root.querySelector('#drx').onclick = closeDrawer;
    drawer.addEventListener('click', e => { if (e.target.closest('a')) closeDrawer(); });
    rb.onclick = closeRail;
    rail.addEventListener('click', e => { if (e.target.closest('a')) closeRail(); });
    const logout = async e => {
      e.preventDefault();
      if (!(await confirmBox('Sign out of the Training Hub on this device?', { ok: 'Logout' }))) return;
      await api('auth/logout', { body: {} }).catch(() => {});
      S = null; location.hash = ''; showLogin();
    };
    root.querySelector('#logout').onclick = logout; root.querySelector('#logout2').onclick = logout;
    root.querySelector('#bell').onclick = toggleNotifs;
    root.querySelector('#lrn').onclick = pickLearner;
    updateBell(); updateNet();
  }
  function updateNet() { const n = root.querySelector('#net'); if (n) n.classList.toggle('hidden', navigator.onLine); }
  window.addEventListener('online', () => { updateNet(); flushOutbox(true); });
  window.addEventListener('offline', updateNet);

  async function pickLearner() {
    let list = [];
    try { list = await api('employees?names=1'); store('names', list); } catch { list = store('names') || []; }
    const cur = learner();
    const m = modal({
      title: 'Who is learning?', size: 'sm',
      body: `<p class="muted" style="margin-bottom:12px">Training progress on this tablet is saved for the selected salesperson.</p>
        <div class="pick-list">${list.map(e => `<button class="pick ${cur && cur.id === e.id ? 'on' : ''}" data-id="${e.id}">${ic('user')}<span>${esc(e.name)}</span>${cur && cur.id === e.id ? ic('check') : ''}</button>`).join('') || '<p class="muted">No employees yet. The manager can add them in Employee Management.</p>'}
        <button class="pick ${!cur ? 'on' : ''}" data-id="">${ic('users')}<span>Store team (no individual)</span></button></div>`
    });
    m.qa('.pick').forEach(b => b.onclick = () => {
      const e = list.find(x => x.id === b.dataset.id);
      store('learner', e ? { id: e.id, name: e.name } : null);
      root.querySelector('#lrnn').textContent = e ? e.name : 'Who is learning?';
      m.close(); toast(e ? `Learning as ${e.name}` : 'Learning as the store team');
    });
  }

  function updateBell() {
    const n = S.notifications.filter(x => !x.read).length;
    const d = root.querySelector('#bdot');
    if (!d) return;
    d.textContent = n; d.classList.toggle('hidden', !n);
    const r = root.querySelector('.rail a[data-r="notifications"]');
    if (r) { let c = r.querySelector('.cnt'); if (!c) { c = document.createElement('span'); c.className = 'cnt'; r.appendChild(c); } c.textContent = n; c.classList.toggle('hidden', !n); }
  }
  const notifIcon = n => n.kind === 'transfer' ? ['purple', 'swap'] : ['blue', 'megaphone'];
  function notifRow(n, full) {
    const [col, icon] = notifIcon(n);
    return `<div class="nitem ${n.read ? '' : 'unread'}" data-id="${n.id}"><div class="ic ${n.read ? 'navy' : col}">${ic(icon)}</div><div class="grow"><b>${esc(n.title)}</b><p>${esc(n.message)}</p>${full && n.info ? `<p class="muted" style="margin-top:4px">${esc(n.info)}</p>` : ''}${n.imageFileId ? `<button class="nimg" data-img="${n.imageFileId}" aria-label="Open image"><img src="/api/files/${esc(n.imageFileId)}" alt="" loading="lazy"></button>` : ''}<small>${esc(n.createdByName || '')} · ${fmtDate(n.publishAt || n.createdAt)}</small></div>${n.read ? '' : '<span class="udot" aria-label="Unread"></span>'}</div>`;
  }
  function openImage(id) { modal({ title: 'Image', size: 'wide', body: `<img src="/api/files/${esc(id)}" alt="" style="width:100%;border-radius:10px">` }); }
  async function markRead(n, el) { if (n.read) return; n.read = true; el && el.classList.remove('unread'); el && el.querySelector('.udot') && el.querySelector('.udot').remove(); updateBell(); api(`notifications/${n.id}/read`, { body: {} }).catch(() => {}); }
  function wireNotifs(host) {
    host.querySelectorAll('.nitem').forEach(el => el.onclick = e => {
      const n = S.notifications.find(x => x.id === el.dataset.id);
      const im = e.target.closest('[data-img]'); if (im) openImage(im.dataset.img);
      markRead(n, el);
      if (n.kind === 'transfer' && !im) location.hash = '#/employees/transfers';
    });
  }
  function toggleNotifs(e) {
    e.stopPropagation();
    const host = e.currentTarget.parentElement;
    const open = host.querySelector('.pop-panel');
    if (open) return open.remove();
    const p = document.createElement('div');
    p.className = 'pop-panel';
    p.innerHTML = `<div class="ph">Notifications <button class="btn sm ghost" id="mra">Mark all read</button></div><div class="pl">${S.notifications.slice(0, 15).map(n => notifRow(n)).join('') || '<div class="empty">No notifications</div>'}</div><a class="pf" href="#/notifications">View all notifications ${ic('right')}</a>`;
    host.appendChild(p);
    const off = ev => { if (!p.contains(ev.target)) { p.remove(); document.removeEventListener('click', off); } };
    setTimeout(() => document.addEventListener('click', off));
    p.querySelector('#mra').onclick = async ev => { ev.stopPropagation(); await api('notifications/all/read', { body: {} }).catch(() => {}); S.notifications.forEach(n => (n.read = true)); p.remove(); updateBell(); };
    p.querySelector('.pf').onclick = () => p.remove();
    wireNotifs(p);
  }

  // ---------------- ROUTER ----------------
  const render = UI.router(parts => {
    if (!S) return;
    if (cleanup) { cleanup(); cleanup = null; }
    const [a, b] = parts;
    const route = a || 'home';
    root.querySelectorAll('.rail a[data-r]').forEach(x => {
      const r = x.dataset.r;
      x.classList.toggle('on', r === route || (r === 'brands' && ['brand', 'train', 'model', 'brands', 'search'].includes(route)) || (r === 'mechanisms' && route === 'mechanism') || (r.startsWith('reports') && route === 'reports'));
    });
    root.querySelectorAll('.drawer a[data-m]').forEach(x => x.classList.toggle('on', x.dataset.m === route || (x.dataset.m.startsWith('reports') && route === 'reports')));
    const page = root.querySelector('#page');
    window.scrollTo(0, 0);
    if (route === 'home') return pageHome(page);
    if (route === 'brands') return pageBrands(page);
    if (route === 'brand' && brandById(b)) return pageBrand(page, brandById(b));
    if (route === 'train' && b) return withModel(page, b, pageTrain);
    if (route === 'model' && b) return withModel(page, b, pageModel);
    if (route === 'features') return pageFeatures(page, b ? decodeURIComponent(b) : '');
    if (route === 'latest') return pageLatest(page);
    if (route === 'mechanisms') return pageMechanisms(page, b || '');
    if (route === 'mechanism' && b) return pageMechanism(page, b);
    if (route === 'todo') return pageTodo(page);
    if (route === 'profile') return pageProfile(page);
    if (route === 'test') return pageTest(page, b);
    if (route === 'employees') return pageEmployees(page, b || 'active');
    if (route === 'notifications') return pageNotifications(page);
    if (route === 'reports') return pageReports(page, b === 'mystery' ? 'mystery' : 'training');
    if (route === 'help') return pageHelp(page);
    location.hash = '#/home';
  });
  async function withModel(page, id, fn) {
    loading(page);
    try { const m = await getModel(id); fn(page, m); } catch (ex) { errBox(page, ex, () => withModel(page, id, fn)); }
  }

  // ---------------- HOME ----------------
  const HOME = [
    ['#/brands', 'blue', 'watch', 'Product Training', 'Brands, models, product videos and pictures'],
    ['#/features', 'purple', 'book', 'Features & Benefits', 'Watch features and customer benefits'],
    ['#/mechanisms', 'navy', 'gear', 'Mechanisms', 'Automatic, manual, quartz, solar and other movements'],
    ['#/latest', 'orange', 'sparkle', 'Latest Additions', 'New brands, models and training updates'],
    ['#/test', 'green', 'clip', 'Test / Assessment', 'Manager password required', true]
  ];
  function pageHome(page) {
    const unread = S.notifications.filter(n => !n.read);
    const pendingT = (S.transfersPending || 0);
    page.innerHTML = `
      <section class="hero hero-home"><div class="hero-in"><small class="kicker">JUST IN TIME</small><h1>Welcome, ${esc(S.me.name)}</h1><p>${S.me.cityName ? esc(S.me.cityName) + ' · ' : ''}Store Training Hub</p></div>${watchArt({ look: { case: 'gold', dial: '#1d3561', strap: 'leather-blue' } }, '')}</section>
      <div class="wrap">
        ${unread.length ? `<a class="card pad notice" href="#/notifications"><div class="ic blue">${ic('megaphone')}</div><div class="grow"><b>${esc(unread[0].title)}</b><p class="muted">${esc(unread[0].message)}</p></div>${unread.length > 1 ? `<span class="badge blue">+${unread.length - 1} more</span>` : ic('right')}</a>` : ''}
        <div class="home-list">${HOME.map(([href, col, icon, title, sub, locked], i) => `<a class="home-row" href="${href}"><span class="ic ${col}">${ic(icon)}</span><span class="grow"><b>${esc(title)}</b><small>${locked ? ic(S.me.unlocked ? 'unlock' : 'lock', 'lock') : ''}${esc(sub)}</small></span><span class="num">${String(i + 1).padStart(2, '0')}</span></a>`).join('')}</div>
        <div class="home-quick">
          <a class="mgr-card" href="#/employees"><div class="ic navy">${ic('users')}</div><div class="grow"><b>Employee Management</b><p>Manager access</p></div>${pendingT ? `<span class="badge new">${pendingT} transfer${pendingT > 1 ? 's' : ''}</span>` : ''}<span class="lk">${ic(S.me.unlocked ? 'unlock' : 'lock')}</span></a>
          <a class="mgr-card" href="#/todo"><div class="ic navy">${ic('checkc')}</div><div class="grow"><b>To-Do List</b><p id="todoc">Tasks for your store</p></div>${ic('right')}</a>
          <a class="mgr-card" href="#/notifications"><div class="ic navy">${ic('bell')}</div><div class="grow"><b>Notifications</b><p>Updates from Central Admin</p></div>${unread.length ? `<span class="badge new">${unread.length} new</span>` : ''}${ic('right')}</a>
        </div>
        <section class="store-sec">
          <div class="sec-h"><h2>Latest Additions</h2><a href="#/latest">View all ${ic('right')}</a></div>
          <div class="strip" id="lstrip"><div class="loading-box"><span class="spin"></span>Loading…</div></div>
        </section>
      </div>`;
    api('latest?limit=10').then(r => {
      const el = page.querySelector('#lstrip'); if (!el) return;
      el.innerHTML = r.items.map(x => x.model ? `<a class="strip-card" href="#/model/${x.model.id}">${watchArt(x.model, x.brandName)}<small>${esc(x.brandName)}</small><b>${esc(x.model.collection || x.model.name)}</b><span class="muted">${fmtDate(x.at, false)}</span></a>` : '').join('') || '<div class="empty">No new additions yet.</div>';
    }).catch(() => { const el = page.querySelector('#lstrip'); if (el) el.innerHTML = '<div class="empty">Latest additions will appear when you are online.</div>'; });
    api('todos').then(list => { const el = page.querySelector('#todoc'); const open = list.filter(t => !t.done).length; if (el) el.textContent = open ? `${open} open task${open > 1 ? 's' : ''}` : 'All tasks done'; }).catch(() => {});
  }
  const hubCard = (href, col, icon, title, desc, meta) => `<a class="hub-card ${col}" href="${href}"><div class="ic ${col}">${ic(icon)}</div><b>${esc(title)}</b><p>${esc(desc)}</p><small>${esc(meta)}</small><span class="go">${ic('right')}</span></a>`;
  const brandCard = b => `<a class="brand-card" href="#/brand/${b.id}">${b.inHouse ? '<span class="ribbon">IN-HOUSE</span>' : ''}${brandArt(b)}<b>${esc(b.name)}</b><small>${(b.count || 0).toLocaleString('en-IN')} models</small></a>`;

  // ---------------- PRODUCT TRAINING ----------------
  let browse = { q: '', seg: '' };
  function pageBrands(page) {
    page.innerHTML = `<div class="wrap">${crumbs([['Home', '#/home'], ['Product Training', '#/brands']])}
      <div class="page-h"><div><h1 class="section-title">Product Training</h1><p class="section-sub">Select a brand to explore its watches, or search the full catalogue.</p></div></div>
      <div class="toolbar"><label class="search grow"><span class="sr">Search all watches</span>${ic('search')}<input class="input" id="gq" placeholder="Search any watch – brand, collection or model number…" value="${esc(browse.q)}" autocomplete="off"></label></div>
      <div class="chips" style="margin-bottom:14px"><button class="chip ${!browse.seg ? 'on' : ''}" data-s="">All brands</button>${Object.entries(SEG).map(([k, l]) => `<button class="chip ${browse.seg === k ? 'on' : ''}" data-s="${k}">${l}</button>`).join('')}<button class="chip ${browse.seg === 'inhouse' ? 'on' : ''}" data-s="inhouse">In-house</button></div>
      <div id="res"></div></div>`;
    const res = page.querySelector('#res');
    const drawBrands = () => { const list = S.brands.filter(b => !browse.seg || (browse.seg === 'inhouse' ? b.inHouse : b.segment === browse.seg)); res.innerHTML = `<div class="brand-grid">${list.map(brandCard).join('')}</div>`; };
    let timer = null, seq = 0;
    const search = async () => {
      const q = browse.q.trim();
      if (q.length < 2) return drawBrands();
      const my = ++seq;
      res.innerHTML = '<div class="loading-box"><span class="spin"></span>Searching…</div>';
      try {
        const r = await api('catalog?limit=48&q=' + encodeURIComponent(q));
        if (my !== seq) return;
        res.innerHTML = `<p class="muted" style="margin-bottom:10px">${r.total.toLocaleString('en-IN')} watches match “${esc(q)}”</p><div class="model-grid">${r.items.map(modelCard).join('')}</div>` + (r.total > r.items.length ? `<p class="muted" style="margin-top:12px">Showing the first ${r.items.length}. Add more words to narrow the search.</p>` : '');
        if (!r.items.length) res.innerHTML = `<div class="empty">${ic('search')}No watches match “${esc(q)}”.</div>`;
      } catch (ex) { res.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; }
    };
    page.querySelector('#gq').oninput = e => { browse.q = e.target.value; clearTimeout(timer); timer = setTimeout(search, 300); };
    page.querySelectorAll('[data-s]').forEach(c => c.onclick = () => { browse.seg = c.dataset.s; browse.q = ''; page.querySelector('#gq').value = ''; page.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === c)); drawBrands(); });
    browse.q.trim().length >= 2 ? search() : drawBrands();
  }
  function modelCard(m) {
    const p = prog(m.id);
    return `<a class="model-card" href="#/model/${m.id}">${isFav(m.id) ? `<span class="fav">${ic('heart')}</span>` : ''}${p >= 90 ? `<span class="done" title="Training completed">${ic('checkc')}</span>` : ''}${m.hasVideo ? `<span class="vid" title="Training video">${ic('play')}</span>` : ''}${watchArt(m, (brandById(m.brandId) || {}).name)}<small class="bn">${esc((brandById(m.brandId) || {}).name || '')}</small><b>${esc(m.collection || m.name)}</b><small>${esc(m.ref)}</small>${m.price ? `<span class="pr">${inr(m.price)}</span>` : ''}${m.available === false ? '<span class="oos">Out of stock online</span>' : ''}${p > 0 && p < 90 ? `<span class="pbar"><i style="width:${p}%"></i></span>` : ''}</a>`;
  }
  let bf = {};
  function pageBrand(page, b) {
    if (bf.brand !== b.id) bf = { brand: b.id, cat: '', gender: '', stock: false, q: '', items: [], page: 0, total: 0, facets: null };
    page.innerHTML = `<div class="wrap">${crumbs([['Product Training', '#/brands'], [b.name, '#/brand/' + b.id]])}
      <div class="brand-head"><div class="bn">${esc(b.name)}</div><div class="tg">${esc(b.tagline || SEG[b.segment] || '')}${b.inHouse ? ' · In-house brand' : ''}</div>${b.description ? `<p class="ds">${esc(b.description)}</p>` : `<p class="ds">${(b.count || 0).toLocaleString('en-IN')} watches available for training.</p>`}${brandArt(b)}</div>
      ${b.story ? `<details class="card pad brand-story"><summary>${ic('book')} <b>Brand story</b><span class="muted"> – tap to read</span></summary><p>${esc(b.story).replace(/\n/g, '<br>')}</p></details>` : ''}
      <div class="toolbar wrapf"><div class="chips" id="cats"></div>
        <select class="select sm" id="gd" aria-label="Gender"><option value="">All</option></select>
        <label class="check"><span class="switch"><input type="checkbox" id="stk" ${bf.stock ? 'checked' : ''}><span></span></span>In stock online</label>
        <label class="search"><span class="sr">Search models</span>${ic('search')}<input class="input" id="q" placeholder="Search collection or model number…" value="${esc(bf.q)}"></label></div>
      <p class="muted" id="cnt" style="margin-bottom:10px"></p>
      <div class="model-grid" id="mg"></div>
      <div style="text-align:center;margin:18px 0"><button class="btn ghost hidden" id="more">Load more watches</button></div></div>`;
    const mg = page.querySelector('#mg'), more = page.querySelector('#more');
    const drawFacets = () => {
      const f = bf.facets; if (!f) return;
      page.querySelector('#cats').innerHTML = `<button class="chip ${!bf.cat ? 'on' : ''}" data-c="">All models</button>` + Object.entries(f.cat).sort((a, c) => c[1] - a[1]).map(([k, n]) => `<button class="chip ${bf.cat === k ? 'on' : ''}" data-c="${esc(k)}">${esc(k)} <em>${n}</em></button>`).join('');
      page.querySelectorAll('[data-c]').forEach(c => c.onclick = () => { bf.cat = c.dataset.c; load(true); });
      const g = page.querySelector('#gd');
      g.innerHTML = '<option value="">Men &amp; Women</option>' + Object.keys(f.gender).map(k => `<option ${bf.gender === k ? 'selected' : ''}>${esc(k)}</option>`).join('');
    };
    const load = async reset => {
      if (reset) { bf.items = []; bf.page = 0; mg.innerHTML = '<div class="loading-box" style="grid-column:1/-1"><span class="spin"></span>Loading watches…</div>'; }
      more.disabled = true;
      try {
        const qs = new URLSearchParams({ brand: b.id, page: bf.page + 1, limit: 36 });
        if (bf.cat) qs.set('cat', bf.cat); if (bf.gender) qs.set('gender', bf.gender); if (bf.stock) qs.set('stock', '1'); if (bf.q) qs.set('q', bf.q);
        const r = await api('catalog?' + qs);
        bf.page = r.page; bf.total = r.total; bf.items.push(...r.items);
        if (!bf.facetsFor || bf.facetsFor !== b.id + bf.gender + bf.stock + bf.q) { if (!bf.cat) { bf.facets = r.facets; bf.facetsFor = b.id + bf.gender + bf.stock + bf.q; } }
        drawFacets();
        page.querySelector('#cnt').textContent = `${r.total.toLocaleString('en-IN')} watch${r.total === 1 ? '' : 'es'}`;
        mg.innerHTML = bf.items.map(modelCard).join('') || `<div class="empty" style="grid-column:1/-1">${ic('search')}No watches match these filters.</div>`;
        more.classList.toggle('hidden', bf.items.length >= r.total);
      } catch (ex) { mg.innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(ex.message)}</div>`; }
      more.disabled = false;
    };
    let t = null;
    page.querySelector('#q').oninput = e => { bf.q = e.target.value.trim(); clearTimeout(t); t = setTimeout(() => load(true), 300); };
    page.querySelector('#gd').onchange = e => { bf.gender = e.target.value; load(true); };
    page.querySelector('#stk').onchange = e => { bf.stock = e.target.checked; load(true); };
    more.onclick = () => load(false);
    if (bf.items.length) { drawFacets(); page.querySelector('#cnt').textContent = `${bf.total.toLocaleString('en-IN')} watches`; mg.innerHTML = bf.items.map(modelCard).join(''); more.classList.toggle('hidden', bf.items.length >= bf.total); }
    else load(true);
  }

  // ---------------- TRAINING (video or smart presentation) ----------------
  const specVal = (m, ...keys) => { const s = m.specs || {}; for (const k of keys) { const hit = Object.keys(s).find(x => x.toLowerCase() === k.toLowerCase()); if (hit && s[hit]) return s[hit]; } return ''; };
  function highlightsOf(m) {
    if ((m.highlights || []).length) return m.highlights;
    const icon = f => /water/i.test(f.name) ? 'droplet' : /crystal|glass/i.test(f.name) ? 'gem' : /movement|quartz|automatic|solar/i.test(f.name) ? 'cog' : /steel|titanium|ceramic|case|bezel/i.test(f.name) ? 'shield' : /strap|bracelet|leather/i.test(f.name) ? 'link' : 'star';
    return (m.features || []).slice(0, 6).map(f => ({ icon: icon(f), title: f.name, desc: f.benefit }));
  }
  const sellingOf = m => (m.sellingPoints || []).length ? m.sellingPoints : (m.features || []).slice(0, 4).map(f => f.selling.replace(/^“|”$/g, ''));
  function slidesFor(m, b) {
    const bn = b ? b.name : m.brandName;
    const s = [{ k: 'Introduction', t: `${bn} ${m.collection || ''}`.trim(), d: m.name, say: `${bn} ${m.collection || ''}. ${m.name}. Reference ${m.ref}.` }];
    highlightsOf(m).forEach(h => s.push({ k: 'Feature & benefit', t: h.title, d: h.desc, say: `${h.title}. ${h.desc}` }));
    const sz = specVal(m, 'Dial Diameter', 'Case Size'), mv = specVal(m, 'Movement'), wr = specVal(m, 'Water Resistance'), st = specVal(m, 'Strap Material'), gl = specVal(m, 'Glass Material');
    s.push({ k: 'Specifications', t: [sz, mv].filter(Boolean).join(' · ') || m.category, d: [wr && 'Water resistance ' + wr, st && st + ' strap', gl && gl + ' glass'].filter(Boolean).join(' · '), say: `Key specifications. ${[sz && sz + ' dial', mv && mv + ' movement', wr && wr + ' water resistance', st && st + ' strap', gl && gl + ' glass'].filter(Boolean).join(', ')}.` });
    sellingOf(m).forEach((p, i) => s.push({ k: `Selling point ${i + 1}`, t: p, d: 'Use this when talking to the customer.', say: p }));
    const w = specVal(m, 'Warranty');
    s.push({ k: 'Close the sale', t: 'Invite the customer to try it on', d: `Mention the ${w || 'manufacturer warranty'} and gift packaging.`, say: `Finally, invite the customer to try the watch on, and mention the ${w || 'manufacturer warranty'}.` });
    return s;
  }
  function saveProgress(m, v) {
    S.progress.models[m.id] = Math.max(prog(m.id), v); S.progress.lastModelId = m.id;
    const l = learner();
    api('progress', { body: { modelId: m.id, percent: v, employeeId: l ? l.id : '' } }).catch(() => {});
  }
  function pageTrain(page, m) {
    const b = brandById(m.brandId) || { id: m.brandId, name: m.brandName };
    const file = m.videoFileId && S.files[m.videoFileId];
    const yt = youTubeId(m.videoUrl), vm = vimeoId(m.videoUrl);
    const direct = !yt && !vm && m.videoUrl && /^https?:\/\//.test(m.videoUrl);
    const mode = file || (m.videoFileId && !file) ? 'video' : yt || vm ? 'embed' : direct ? 'video' : 'present';
    const src = m.videoFileId ? `/api/files/${m.videoFileId}` : m.videoUrl;
    const hls = highlightsOf(m), sps = sellingOf(m), l = learner();
    page.innerHTML = `<div class="wrap">
      ${crumbs([[b.name, '#/brand/' + b.id], [m.collection || m.name, '#/model/' + m.id], ['Training', '#']])}
      <div class="video-page">
        <div>
          <div class="vp-title"><h1>How to Present This Watch</h1><p>${esc(b.name)} ${esc(m.collection || '')} · ${esc(m.ref)}${l ? ` · Learning as <b>${esc(l.name)}</b>` : ''}</p></div>
          <div style="margin-top:14px" id="pw"></div>
          <div class="tp"><div class="row"><span>Training progress</span><b id="pp">${prog(m.id)}%</b></div><div class="progress"><i id="pbar" style="width:${prog(m.id)}%"></i></div></div>
          ${mode === 'embed' ? `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px"><button class="btn ghost sm" id="mark">${ic('checkc')} Mark training as completed</button>${yt ? '<span class="help">Progress is saved automatically as you watch.</span>' : ''}</div>` : ''}
          <a class="btn lg" href="#/model/${m.id}" style="margin-top:16px">View Product Details ${ic('right')}</a>
        </div>
        <div class="vp-side">
          <h2 class="sub-h">Key Features &amp; Benefits</h2>
          <div class="hl-list">${hls.map(h => `<div class="hl"><div class="ic">${ic(h.icon || 'star')}</div><div><b>${esc(h.title)}</b><p>${esc(h.desc)}</p></div></div>`).join('') || '<p class="muted">Specifications for this watch are being added.</p>'}</div>
          ${sps.length ? `<div class="sp-box" style="margin-top:12px"><h4>Selling Points for Customers</h4><ul>${sps.map(p => `<li>${ic('check')}<span>${esc(p)}</span></li>`).join('')}</ul></div>` : ''}
        </div>
      </div></div>`;

    let saved = prog(m.id), pending = saved;
    const setProg = pct => {
      pct = Math.min(100, Math.round(pct >= 90 ? 100 : pct));
      if (pct <= pending) return;
      pending = pct;
      page.querySelector('#pp').textContent = pct + '%';
      page.querySelector('#pbar').style.width = pct + '%';
      if (pct - saved >= 5 || pct === 100) flush();
    };
    const flush = () => {
      if (pending <= saved) return;
      const v = pending; saved = v;
      saveProgress(m, v);
      if (v === 100) toast('Training completed – great job!');
    };
    if (S.progress.lastModelId !== m.id) saveProgress(m, 0);

    const pw = page.querySelector('#pw');
    if (mode === 'embed') {
      const url = yt ? `https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}` : `https://player.vimeo.com/video/${vm}`;
      pw.innerHTML = `<div class="player"><iframe id="ytf" src="${url}" title="${esc(m.name)} training video" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
      page.querySelector('#mark').onclick = () => setProg(100);
      let poll = null;
      if (yt) {
        const start = () => {
          let maxT = 0;
          const p = new YT.Player('ytf', { events: { onStateChange: e => { if (e.data === YT.PlayerState.ENDED) setProg(100); } } });
          poll = setInterval(() => {
            try {
              if (p.getPlayerState && p.getPlayerState() === YT.PlayerState.PLAYING) {
                const d = p.getDuration(); maxT = Math.max(maxT, p.getCurrentTime());
                if (d) setProg(maxT / d * 100);
              }
            } catch { /* player not ready */ }
          }, 1000);
        };
        if (window.YT && window.YT.Player) start();
        else {
          const prev = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = () => { prev && prev(); start(); };
          if (!document.getElementById('yt-api')) { const sc = document.createElement('script'); sc.id = 'yt-api'; sc.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(sc); }
        }
      }
      cleanup = () => { clearInterval(poll); flush(); };
      return;
    }
    if (mode === 'video') return mountVideo(pw, src, m, setProg, flush);
    mountPresentation(pw, slidesFor(m, b), m, b, setProg, flush);
  }

  function fmtT(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function controls(isPresent) {
    return `<div class="ctrl"><button class="play" aria-label="Play">${ic('play')}</button><span class="time">0:00 / 0:00</span><div class="seek" role="slider" aria-label="Seek" tabindex="0"><i style="width:0"></i></div><button class="vol" aria-label="${isPresent ? 'Narration' : 'Mute'}">${ic('volume')}</button><button class="fs" aria-label="Fullscreen">${ic('full')}</button></div>`;
  }
  function wireControls(box, ctl) {
    const playB = box.querySelector('.play'), big = box.querySelector('.big-play'), time = box.querySelector('.time'), bar = box.querySelector('.seek i'), seek = box.querySelector('.seek'), vol = box.querySelector('.vol');
    const sync = () => {
      playB.innerHTML = ic(ctl.playing() ? 'pause' : 'play');
      big.classList.toggle('hidden', ctl.playing());
      const d = ctl.duration() || 0, c = ctl.current() || 0;
      time.textContent = fmtT(c) + ' / ' + fmtT(d);
      bar.style.width = (d ? c / d * 100 : 0) + '%';
      vol.innerHTML = ic(ctl.muted() ? 'mute' : 'volume');
    };
    playB.onclick = big.onclick = () => { ctl.toggle(); sync(); };
    vol.onclick = () => { ctl.setMuted(!ctl.muted()); sync(); };
    seek.onclick = e => { const r = seek.getBoundingClientRect(); ctl.seek((e.clientX - r.left) / r.width); sync(); };
    seek.onkeydown = e => { const d = ctl.duration() || 1; if (e.key === 'ArrowRight') ctl.seek((ctl.current() + 5) / d); if (e.key === 'ArrowLeft') ctl.seek((ctl.current() - 5) / d); sync(); };
    box.querySelector('.fs').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : (box.requestFullscreen ? box.requestFullscreen() : box.webkitRequestFullscreen && box.webkitRequestFullscreen()); };
    return sync;
  }
  function mountVideo(host, src, m, setProg, flush) {
    host.innerHTML = `<div class="player"><video playsinline preload="metadata" src="${esc(src)}"></video><button class="big-play" aria-label="Play video">${ic('play')}</button>${controls(false)}</div>`;
    const box = host.querySelector('.player'), v = box.querySelector('video');
    let maxT = 0;
    const ctl = { playing: () => !v.paused && !v.ended, toggle: () => (v.paused ? v.play() : v.pause()), duration: () => v.duration || 0, current: () => v.currentTime, seek: f => { v.currentTime = Math.max(0, Math.min(1, f)) * (v.duration || 0); }, muted: () => v.muted, setMuted: x => { v.muted = x; } };
    const sync = wireControls(box, ctl);
    v.addEventListener('timeupdate', () => { sync(); if (v.duration) { maxT = Math.max(maxT, v.currentTime); setProg(maxT / v.duration * 100); } });
    ['play', 'pause', 'loadedmetadata', 'volumechange'].forEach(ev => v.addEventListener(ev, sync));
    v.addEventListener('ended', () => { setProg(100); sync(); });
    v.addEventListener('click', () => { ctl.toggle(); });
    v.addEventListener('error', () => { box.insertAdjacentHTML('beforeend', '<div class="tag" style="background:#b3261e">Video could not be loaded</div>'); });
    cleanup = () => { v.pause(); flush(); };
  }
  function mountPresentation(host, slides, m, b, setProg, flush) {
    const per = 7;
    const dur = slides.length * per;
    host.innerHTML = `<div class="player"><div class="stage">${watchArt(m, b.name)}<div class="cap"><small></small><b></b><p></p></div></div><span class="tag">${ic('video', '').replace('class="i ', 'class="i " style="width:14px;height:14px;vertical-align:-2px" ')} Smart training presentation</span><button class="big-play" aria-label="Play presentation">${ic('play')}</button>${controls(true)}</div>`;
    const box = host.querySelector('.player'), art = box.querySelector('.stage .watch-art'), cap = box.querySelector('.cap');
    let t = 0, playing = false, muted = !('speechSynthesis' in window), timer = null, lastIdx = -1, maxT = 0, lastTick = 0;
    const moves = ['scale(1)', 'scale(1.18) translateX(-14%) rotate(-6deg)', 'scale(1.35) translateY(8%)', 'scale(1.1) translateX(16%) rotate(8deg)', 'scale(1.5) translateY(-6%)'];
    const speak = s => { if (muted || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.say); u.rate = 1; u.lang = 'en-IN'; speechSynthesis.speak(u); };
    const show = (force) => {
      const i = Math.min(slides.length - 1, Math.floor(t / per));
      if (i === lastIdx && !force) return;
      lastIdx = i;
      const s = slides[i];
      cap.style.opacity = 0;
      setTimeout(() => { cap.querySelector('small').textContent = s.k; cap.querySelector('b').textContent = s.t; cap.querySelector('p').textContent = s.d; cap.style.opacity = 1; }, 180);
      art.style.transform = moves[i % moves.length];
      if (playing) speak(s);
    };
    const tick = now => {
      if (!playing) return;
      const dt = Math.min(0.5, (now - lastTick) / 1000); lastTick = now;
      t = Math.min(dur, t + dt);
      maxT = Math.max(maxT, t);
      setProg(maxT / dur * 100);
      show(); sync();
      if (t >= dur) { playing = false; setProg(100); if ('speechSynthesis' in window) speechSynthesis.cancel(); sync(); return; }
      timer = requestAnimationFrame(tick);
    };
    const ctl = {
      playing: () => playing,
      toggle: () => {
        playing = !playing;
        if (playing) { if (t >= dur) { t = 0; lastIdx = -1; } lastTick = performance.now(); show(true); timer = requestAnimationFrame(tick); }
        else { cancelAnimationFrame(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
      },
      duration: () => dur, current: () => t,
      seek: f => { t = Math.max(0, Math.min(1, f)) * dur; show(true); },
      muted: () => muted, setMuted: x => { muted = x; if (x && 'speechSynthesis' in window) speechSynthesis.cancel(); else if (playing) speak(slides[lastIdx]); }
    };
    const sync = wireControls(box, ctl);
    show(true); sync();
    cleanup = () => { playing = false; cancelAnimationFrame(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); flush(); };
  }



  // ---------------- PRODUCT DETAILS ----------------
  const SPEC_ICON = [[/water/i, 'droplet'], [/glass|crystal/i, 'gem'], [/movement|calibre|caliber/i, 'cog'], [/diameter|case size|thickness|case shape/i, 'ring'], [/dial colou?r/i, 'palette'], [/dial/i, 'clock'], [/strap|bracelet|buckle|clasp|band/i, 'link'], [/warranty/i, 'shield'], [/gender/i, 'user'], [/display|function/i, 'grid'], [/material/i, 'layers']];
  const specIcon = k => (SPEC_ICON.find(([re]) => re.test(k)) || [0, 'tag'])[1];
  const LEGACY = { warranty: 'Warranty', movement: 'Movement', caseMaterial: 'Case Material', caseSize: 'Case Size', waterResistance: 'Water Resistance', strap: 'Strap / Bracelet', dialColour: 'Dial Colour', functions: 'Functions' };
  function pageModel(page, m, tab = 'Overview') {
    const b = brandById(m.brandId) || { id: m.brandId, name: m.brandName };
    const sp = Object.entries(m.specs || {}).filter(([, v]) => v).map(([k, v]) => [LEGACY[k] || k, v]);
    const specTable = rows => `<div class="spec">${rows.map(([k, v]) => `<div class="r">${ic(specIcon(k))}<b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>`;
    const key = sp.filter(([k]) => /water|glass|movement|diameter|case size|strap material|warranty/i.test(k)).slice(0, 6);
    const imgs = (m.images && m.images.length ? m.images : (m.imageUrl ? [m.imageUrl] : []));
    const featHtml = (m.features || []).map(f => `<div class="fb-item"><div class="fb-h"><b>${esc(f.name)}</b><a href="#/features/${encodeURIComponent(f.group)}" class="muted">${esc(f.group)}</a></div><p><span class="lbl">Customer benefit</span>${esc(f.benefit)}</p><p class="say"><span class="lbl">Say it like this</span>${esc(f.selling)}</p></div>`).join('');
    const tabs = {
      Overview: () => `${m.overview ? `<p class="ov">${esc(m.overview)}</p>` : ''}${key.length ? specTable(key) : ''}${(m.keyHighlights || []).length ? `<div class="spec"><div class="r">${ic('star')}<b>Key Highlights</b><ul>${m.keyHighlights.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div></div>` : ''}${(m.features || []).length ? `<h4 class="tab-sub">Features &amp; benefits of this watch</h4><div class="fb-chips">${m.features.map(f => `<span class="chip on sm">${esc(f.name)}</span>`).join('')}</div>` : ''}`,
      Specifications: () => specTable([['Brand', b.name], ['Collection', m.collection], ['Model number', m.ref], ['Category', m.category], ['Gender', m.gender], ...sp.filter(([k]) => !/^gender$/i.test(k))].filter(([, v]) => v)) + `${m.specsSource === 'derived' ? '<p class="help" style="margin-top:8px">Full specifications from justintime.in are being added for this watch.</p>' : ''}`,
      'Features & Benefits': () => featHtml || '<p class="muted">No features matched yet. See the full library in Features &amp; Benefits.</p>',
      ...((m.howToSet || []).length || (m.faqs || []).length ? { 'How to Set & FAQ': () => `${(m.howToSet || []).length ? `<ol class="steps">${m.howToSet.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${(m.faqs || []).map(f => `<div class="faq"><b>${esc(f.q)}</b><p>${esc(f.a)}</p></div>`).join('')}` } : {}),
      More: () => `${sellingOf(m).length ? `<div class="sp-box"><h4>Selling Points for Customers</h4><ul>${sellingOf(m).map(p => `<li>${ic('check')}<span>${esc(p)}</span></li>`).join('')}</ul></div>` : ''}
        ${(m.related || []).length ? `<h4 style="margin:20px 0 10px">More from ${esc(b.name)}${m.collection ? ' ' + esc(m.collection) : ''}</h4><div class="related">${m.related.map(modelCard).join('')}</div>` : ''}`
    };
    page.innerHTML = `<div class="wrap">${crumbs([[b.name, '#/brand/' + b.id], [m.collection || m.name, '#']])}
      <div class="pd"><div class="pd-gal"><div class="pd-img" id="main">${imgs.length ? `<img src="${esc(imgs[0])}" alt="${esc(b.name + ' ' + m.name)}" referrerpolicy="no-referrer">` : watchArt(m, b.name)}</div>${imgs.length > 1 ? `<div class="thumbs">${imgs.slice(0, 7).map((u, i) => `<button class="${i ? '' : 'on'}" data-i="${i}" aria-label="Photo ${i + 1}"><img src="${esc(u.replace(/width=\d+/, 'width=160'))}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('')}</div>` : ''}</div>
      <div class="pd-info"><div class="nm"><div><small class="bn">${esc(b.name)}${b.inHouse ? ' · In-house' : ''}</small><h1>${esc(m.collection ? m.collection : m.name)}</h1><div class="sub">${esc(m.collection ? m.name : '')}</div><div class="ref">${esc(m.ref)}</div>${m.price ? `<div class="price">${inr(m.price)}${m.compareAt > m.price ? ` <s class="muted">${inr(m.compareAt)}</s>` : ''}</div>` : ''}<div class="stock ${m.available === false ? 'no' : 'yes'}">${m.available === false ? 'Out of stock online' : 'In stock online'}</div></div><button class="icon-btn" id="fav" aria-label="Save model" style="color:${isFav(m.id) ? 'var(--red)' : 'var(--text)'}">${ic('heart')}</button></div>
      <div class="tabs" role="tablist">${Object.keys(tabs).map(t => `<button class="tab ${t === tab ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
      <div id="tc">${tabs[tab]()}</div>
      <div class="pd-acts"><a class="btn" href="#/train/${m.id}">${ic('play')} ${prog(m.id) >= 90 ? 'Watch training again' : (m.videoUrl || m.videoFileId ? 'Watch training video' : 'Start training presentation')}</a>${m.url ? `<a class="btn ghost" href="${esc(m.url)}" target="_blank" rel="noopener">${ic('external')} View on justintime.in</a>` : ''}</div></div></div></div>`;
    page.querySelectorAll('.tab').forEach(t => t.onclick = () => { page.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t)); page.querySelector('#tc').innerHTML = tabs[t.dataset.t](); });
    page.querySelectorAll('.thumbs button').forEach(bt => bt.onclick = () => { page.querySelector('#main img').src = imgs[+bt.dataset.i]; page.querySelectorAll('.thumbs button').forEach(x => x.classList.toggle('on', x === bt)); });
    const favB = page.querySelector('#fav');
    favB.onclick = async () => {
      try {
        const p = await api('favorites', { body: { modelId: m.id } });
        S.progress.favorites = p.favorites;
        favB.style.color = isFav(m.id) ? 'var(--red)' : 'var(--text)';
        toast(isFav(m.id) ? 'Saved to your models' : 'Removed from saved models');
      } catch (ex) { toast(ex.message, 'error'); }
    };
  }

  // ---------------- FEATURES & BENEFITS ----------------
  let FEATS = null, fq = '';
  async function pageFeatures(page, group) {
    if (!FEATS) {
      loading(page);
      try { FEATS = await api('features'); store('features', FEATS); }
      catch (ex) { FEATS = store('features'); if (!FEATS) return errBox(page, ex, () => pageFeatures(page, group)); }
    }
    const groups = [...new Set(FEATS.map(f => f.group))];
    page.innerHTML = `<div class="wrap">${crumbs([['Home', '#/home'], ['Features & Benefits', '#/features']])}
      <div class="page-h"><div><h1 class="section-title">Features &amp; Benefits</h1><p class="section-sub">Understand each watch feature and explain its benefit to the customer.</p></div></div>
      <div class="toolbar"><label class="search grow"><span class="sr">Search features</span>${ic('search')}<input class="input" id="fq" placeholder="Search a feature – e.g. sapphire, 10 ATM, chronograph, automatic…" value="${esc(fq)}" autocomplete="off"></label></div>
      <div class="chips" style="margin-bottom:16px"><button class="chip ${!group ? 'on' : ''}" data-g="">All</button>${groups.map(g => `<button class="chip ${g === group ? 'on' : ''}" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      <div class="fb-note">${ic('alert')}<span><b>Remember:</b> water resistance is not the same as waterproof. Always explain the manufacturer's rating and usage instructions – a 50M rating does not mean the watch is safe for diving.</span></div>
      <div id="fl"></div></div>`;
    const draw = () => {
      const words = fq.toLowerCase().split(/\s+/).filter(Boolean);
      const list = FEATS.filter(f => (!group || f.group === group) && words.every(w => `${f.name} ${f.explanation} ${f.benefit} ${f.selling} ${f.technical} ${(f.keywords || []).join(' ')}`.toLowerCase().includes(w)));
      const by = {}; list.forEach(f => (by[f.group] ||= []).push(f));
      page.querySelector('#fl').innerHTML = Object.entries(by).map(([g, fs]) => `<h3 class="fb-group">${esc(g)}</h3><div class="fb-grid">${fs.map(f => `<article class="fb-card"><h4>${esc(f.name)}</h4>
        <p class="ex">${esc(f.explanation)}</p>
        <div class="fb-row"><span class="lbl green">Customer benefit</span><p>${esc(f.benefit)}</p></div>
        <div class="fb-row"><span class="lbl blue">How to explain it</span><p class="say">${esc(f.selling)}</p></div>
        ${f.technical ? `<details><summary>Technical description</summary><p>${esc(f.technical)}</p></details>` : ''}</article>`).join('')}</div>`).join('') || `<div class="empty">${ic('search')}No features match “${esc(fq)}”.</div>`;
    };
    page.querySelector('#fq').oninput = e => { fq = e.target.value; draw(); };
    page.querySelectorAll('[data-g]').forEach(c => c.onclick = () => { location.hash = c.dataset.g ? '#/features/' + encodeURIComponent(c.dataset.g) : '#/features'; });
    draw();
  }

  // ---------------- LATEST ADDITIONS ----------------
  async function pageLatest(page) {
    page.innerHTML = `<div class="wrap">${crumbs([['Home', '#/home'], ['Latest Additions', '#/latest']])}
      <div class="page-h"><div><h1 class="section-title">Latest Additions</h1><p class="section-sub">New brands, models and product updates – newest first. Tap any update to open its training.</p></div></div>
      <div class="tl" id="tl"><div class="loading-box"><span class="spin"></span>Loading…</div></div>
      <div style="text-align:center;margin:18px 0"><button class="btn ghost hidden" id="more">View previous updates</button></div></div>`;
    const tl = page.querySelector('#tl'), more = page.querySelector('#more');
    let pg = 0, items = [];
    const load = async () => {
      more.disabled = true;
      try {
        const r = await api(`latest?limit=20&page=${pg + 1}`);
        pg = r.page; items.push(...r.items); store('latest', items.slice(0, 40));
        draw(); more.classList.toggle('hidden', pg >= r.pages);
      } catch (ex) {
        if (!items.length) { items = store('latest') || []; draw(); if (!items.length) tl.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; }
        else toast(ex.message, 'error');
      }
      more.disabled = false;
    };
    const draw = () => {
      let lastDay = '';
      tl.innerHTML = items.map(x => {
        const d = String(x.at).slice(0, 10), head = d !== lastDay ? `<div class="tl-day">${fmtDate(x.at, false)}</div>` : '';
        lastDay = d;
        const href = x.model ? `#/model/${x.model.id}` : `#/brand/${x.brandId}`;
        return head + `<a class="tl-item" href="${href}"><div class="tl-img">${x.model ? watchArt(x.model, x.brandName) : (x.imageUrl ? watchArt({ imageUrl: x.imageUrl }, x.brandName) : `<div class="ic orange">${ic('sparkle')}</div>`)}</div><div class="grow"><span class="badge ${x.kind === 'brand' ? 'purple' : 'orange'}">${x.kind === 'brand' ? 'New brand' : 'New model'}</span><b>${esc(x.brandName)}${x.model ? ' · ' + esc(x.model.collection || x.model.name) : ''}</b>${x.model ? `<small>${esc(x.model.name)} · ${esc(x.model.ref)}</small>` : ''}<p>${esc(x.title ? x.title + ' – ' : '')}${esc(x.message)}</p><small class="muted">Added ${fmtDate(x.at, false)}</small></div>${ic('right')}</a>`;
      }).join('') || '<div class="empty">No additions yet.</div>';
    };
    more.onclick = load;
    load();
  }

  // ---------------- TEST / ASSESSMENT ----------------
  const OUTBOX = 'jit_outbox';
  const outbox = () => { try { return JSON.parse(localStorage.getItem(OUTBOX) || '[]'); } catch { return []; } };
  const setOutbox = l => localStorage.setItem(OUTBOX, JSON.stringify(l));
  let flushing = false;
  async function flushOutbox(announce) {
    if (flushing || !S) return 0;
    const list = outbox().filter(x => x.storeKey === S.me.id);
    if (!list.length) return 0;
    flushing = true; let n = 0;
    try {
      for (const item of list) {
        try {
          const { storeKey, ...body } = item;
          const r = await api('assessments', { body });
          setOutbox(outbox().filter(x => x.clientId !== item.clientId)); n++;
          if (announce) toast(`Saved result uploaded: ${r.employeeName} scored ${r.correct}/${r.total}`);
        } catch (e) { if (e.offline) break; setOutbox(outbox().filter(x => x.clientId !== item.clientId)); toast('A saved test could not be uploaded: ' + e.message, 'error'); }
      }
    } finally { flushing = false; }
    return n;
  }
  const T = { step: 'home' };
  async function pageTest(page, sub) {
    if (!S.me.unlocked && T.step !== 'quiz' && T.step !== 'review' && T.step !== 'result') return pinGate(page, 'Test / Assessment', 'Tests are started by the store manager. Enter the 4-digit manager PIN, then hand the tablet to the salesperson.');
    if (sub === 'home' || !T.cat || !sub) Object.assign(T, { step: 'home' });
    if (T.step === 'home') return testHome(page);
    if (T.step === 'form') return testForm(page);
    if (T.step === 'quiz') return testQuiz(page);
    if (T.step === 'review') return testReview(page);
    if (T.step === 'result') return testResult(page);
  }
  const go = (page, step) => { T.step = step; if (location.hash !== '#/test/run') location.hash = '#/test/run'; else pageTest(page, 'run'); window.scrollTo(0, 0); };
  async function testHome(page) {
    let meta = null;
    try { meta = await api('tests'); store('tests', meta); } catch { meta = store('tests'); }
    await flushOutbox(true);
    const pend = outbox().filter(x => x.storeKey === S.me.id);
    page.innerHTML = `<div class="wrap">${crumbs([['Home', '#/home'], ['Test / Assessment', '#/test']])}
      <div class="page-h"><div><h1 class="section-title">Test / Assessment</h1><p class="section-sub">Choose a category, hand the tablet to the salesperson and review the score immediately.</p></div><div class="acts"><button class="btn" id="addq">${ic('plus')} Add Questions</button></div></div>
      ${pend.length ? `<div class="fb-note warn">${ic('wifioff')}<span><b>${pend.length} test result${pend.length > 1 ? 's' : ''} waiting to upload.</b> They will be sent automatically when the internet connection returns.</span><button class="btn sm ghost" id="sync">Upload now</button></div>` : ''}
      <div class="test-grid">${(meta || []).map(t => `<button class="test-card" data-c="${t.key}"><div class="ic">${ic(t.icon || 'clip')}</div><b>${esc(t.title)}</b><small>${t.count} questions</small><p>${esc(t.desc || '')}</p><span class="btn sm">Start test ${ic('right')}</span></button>`).join('') || '<div class="empty">Tests will load when you are online.</div>'}</div>
      <div class="card" style="margin-top:22px"><div class="card-h"><h3>Recent results – ${esc(S.me.name)}</h3></div><div id="recent"><div class="loading-box"><span class="spin"></span>Loading…</div></div></div></div>`;
    page.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { Object.assign(T, { cat: b.dataset.c, catTitle: (meta.find(x => x.key === b.dataset.c) || {}).title, info: null, answers: {}, idx: 0, questions: null, result: null }); go(page, 'form'); });
    page.querySelector('#addq').onclick = () => customQuestions(meta);
    const sy = page.querySelector('#sync'); if (sy) sy.onclick = async () => { const n = await flushOutbox(true); if (!n) toast('Still offline – results are saved on this tablet', 'error'); render(); };
    try {
      const r = await api('assessments?limit=15');
      page.querySelector('#recent').innerHTML = r.items.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>Category</th><th>Score</th><th>Date</th><th></th></tr></thead><tbody>${r.items.map(a => `<tr><td><b>${esc(a.employeeName)}</b><br><small class="muted">${esc(a.employeeCode)}</small></td><td>${esc(a.categoryTitle)}</td><td><span class="score ${scoreCls(a.score)}">${a.correct}/${a.total}</span></td><td class="muted">${fmtDate(a.submittedAt)}</td><td><button class="btn sm ghost" data-wa="${a.id}" aria-label="Share on WhatsApp">${ic('share')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No tests taken yet.</div>';
      page.querySelectorAll('[data-wa]').forEach(b => b.onclick = () => { const a = r.items.find(x => x.id === b.dataset.wa); window.open(waLink(a), '_blank', 'noopener'); });
    } catch (ex) { page.querySelector('#recent').innerHTML = `<div class="empty">${esc(ex.message)}</div>`; }
  }
  async function testForm(page) {
    const dir = await directory();
    let names = [];
    try { names = await api('employees?names=1'); store('names', names); } catch { names = store('names') || []; }
    const i = T.info || { storeId: S.me.id, cityId: S.me.cityId, name: (learner() || {}).name || '', joinDate: '', employeeId: (learner() || {}).id || '' };
    if (i.employeeId && !i.joinDate) i.joinDate = (names.find(n => n.id === i.employeeId) || {}).joinDate || '';
    page.innerHTML = `<div class="wrap narrow">${crumbs([['Test / Assessment', '#/test/home'], [T.catTitle, '#']])}
      <div class="card pad test-form"><div class="steps-h"><span class="on">1 Employee details</span><span>2 Questions</span><span>3 Result</span></div>
      <h1 class="section-title" style="font-size:24px">Employee details</h1><p class="muted" style="margin-bottom:16px">The salesperson fills this in before starting. Store and city come from the central list.</p>
      <form id="ef" novalidate><div class="form-grid">
        <div class="field full"><label for="fn">Full name *</label><input class="input lg" id="fn" list="emps" autocomplete="off" value="${esc(i.name)}" placeholder="Type or pick your name"><datalist id="emps">${names.map(n => `<option value="${esc(n.name)}">`).join('')}</datalist><small class="help" id="fnh">${i.employeeId ? 'Existing employee – the result will be added to their record.' : 'New names are added to the employee list automatically.'}</small></div>
        <div class="field"><label for="fc">City *</label><select class="select lg" id="fc">${dir.cities.map(c => `<option value="${c.id}" ${c.id === i.cityId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="fs">Store name *</label><select class="select lg" id="fs"></select></div>
        <div class="field"><label for="fj">Employee joining date *</label><input class="input lg" id="fj" type="date" max="${new Date().toISOString().slice(0, 10)}" value="${esc(i.joinDate)}"></div>
        <div class="field"><label for="fk">Test category *</label><select class="select lg" id="fk">${Object.entries(SEG).map(([k, l]) => `<option value="${k}" ${k === T.cat ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div><div class="err" id="fe" role="alert"></div>
      <div class="test-nav"><a class="btn ghost lg" href="#/test/home">Cancel</a><button class="btn lg">Start test ${ic('right')}</button></div></form></div></div>`;
    const fc = page.querySelector('#fc'), fsel = page.querySelector('#fs'), fn = page.querySelector('#fn'), fj = page.querySelector('#fj');
    const fillStores = () => { fsel.innerHTML = dir.stores.filter(s => s.cityId === fc.value).map(s => `<option value="${s.id}" ${s.id === i.storeId ? 'selected' : ''}>${esc(s.name)}</option>`).join('') || '<option value="">No stores in this city</option>'; };
    fc.onchange = fillStores; fillStores();
    fn.oninput = () => { const hit = names.find(n => n.name.toLowerCase() === fn.value.trim().toLowerCase()); i.employeeId = hit ? hit.id : ''; if (hit && hit.joinDate && !fj.value) fj.value = hit.joinDate; page.querySelector('#fnh').textContent = hit ? 'Existing employee – the result will be added to their record.' : 'New names are added to the employee list automatically.'; };
    page.querySelector('#ef').onsubmit = async e => {
      e.preventDefault();
      const err = page.querySelector('#fe');
      const name = fn.value.trim().replace(/\s+/g, ' ');
      if (name.split(' ').length < 1 || name.length < 2) return (err.textContent = 'Enter the employee\'s full name.');
      if (!fc.value) return (err.textContent = 'Select the city.');
      if (!fsel.value) return (err.textContent = 'Select the store.');
      if (!fj.value) return (err.textContent = 'Select the employee joining date.');
      if (fj.value > new Date().toISOString().slice(0, 10)) return (err.textContent = 'The joining date cannot be in the future.');
      T.cat = page.querySelector('#fk').value; T.catTitle = SEG[T.cat];
      T.info = { name, employeeId: i.employeeId, storeId: fsel.value, cityId: fc.value, joinDate: fj.value, storeName: fsel.selectedOptions[0].text, cityName: fc.selectedOptions[0].text };
      try { const t = await api('tests/' + T.cat); T.questions = t.questions; T.catTitle = t.title; store('test_' + T.cat, t); }
      catch (ex) { const t = store('test_' + T.cat); if (!t) return (err.textContent = ex.message); T.questions = t.questions; T.catTitle = t.title; }
      T.answers = {}; T.idx = 0; T.startedAt = new Date().toISOString();
      go(page, 'quiz');
    };
  }
  function testQuiz(page) {
    const qs = T.questions, q = qs[T.idx], chosen = T.answers[q.id] || [];
    const answered = qs.filter(x => (T.answers[x.id] || []).length).length;
    page.innerHTML = `<div class="wrap narrow">
      <div class="quiz-top"><div><small class="muted">${esc(T.catTitle)} · ${esc(T.info.name)}</small><h2>Question ${T.idx + 1} of ${qs.length}</h2></div><button class="btn ghost sm" id="rv">Review answers</button></div>
      <div class="progress quiz-prog"><i style="width:${answered / qs.length * 100}%"></i></div>
      <div class="qdots">${qs.map((x, k) => `<button class="${k === T.idx ? 'cur' : ''} ${(T.answers[x.id] || []).length ? 'done' : ''}" data-k="${k}" aria-label="Question ${k + 1}">${k + 1}</button>`).join('')}</div>
      <div class="card pad quiz-card"><p class="qtext">${esc(q.q)}</p>${q.multi ? '<p class="help">Select all answers that apply.</p>' : ''}
        <div class="opts" role="${q.multi ? 'group' : 'radiogroup'}">${q.options.map((o, k) => `<button class="opt ${chosen.includes(k) ? 'on' : ''}" data-o="${k}" role="${q.multi ? 'checkbox' : 'radio'}" aria-checked="${chosen.includes(k)}"><span class="mk">${String.fromCharCode(65 + k)}</span><span>${esc(o)}</span></button>`).join('')}</div></div>
      <div class="test-nav"><button class="btn ghost lg" id="prev" ${T.idx ? '' : 'disabled'}>${ic('left')} Previous</button>${T.idx < qs.length - 1 ? `<button class="btn lg" id="next">Next ${ic('right')}</button>` : `<button class="btn lg" id="next">Review &amp; submit ${ic('right')}</button>`}</div></div>`;
    page.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.o; let cur = T.answers[q.id] || [];
      cur = q.multi ? (cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k]) : [k];
      T.answers[q.id] = cur;
      testQuiz(page);
    });
    page.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { T.idx = +b.dataset.k; testQuiz(page); });
    page.querySelector('#prev').onclick = () => { T.idx--; testQuiz(page); };
    page.querySelector('#next').onclick = () => { if (T.idx < qs.length - 1) { T.idx++; testQuiz(page); } else go(page, 'review'); };
    page.querySelector('#rv').onclick = () => go(page, 'review');
  }
  function testReview(page) {
    const qs = T.questions, missing = qs.filter(x => !(T.answers[x.id] || []).length);
    page.innerHTML = `<div class="wrap narrow">${crumbs([['Test / Assessment', '#/test/home'], ['Review answers', '#']])}
      <div class="card pad"><h1 class="section-title" style="font-size:24px">Review your answers</h1><p class="muted">${esc(T.info.name)} · ${esc(T.catTitle)} · ${qs.length - missing.length} of ${qs.length} answered</p>
      ${missing.length ? `<div class="fb-note warn" style="margin-top:12px">${ic('alert')}<span><b>${missing.length} question${missing.length > 1 ? 's' : ''} not answered.</b> All questions must be answered before submitting.</span></div>` : ''}
      <ol class="review">${qs.map((x, k) => { const a = T.answers[x.id] || []; return `<li class="${a.length ? '' : 'miss'}"><div class="grow"><b>${esc(x.q)}</b><p>${a.length ? a.map(i => esc(x.options[i])).join(', ') : '<em>Not answered</em>'}</p></div><button class="btn sm ghost" data-k="${k}">${a.length ? 'Change' : 'Answer'}</button></li>`; }).join('')}</ol>
      <div class="err" id="se" role="alert"></div>
      <div class="test-nav"><button class="btn ghost lg" id="back">${ic('left')} Back to questions</button><button class="btn lg green" id="sub" ${missing.length ? 'disabled' : ''}>${ic('check')} Submit Test</button></div></div></div>`;
    page.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { T.idx = +b.dataset.k; go(page, 'quiz'); });
    page.querySelector('#back').onclick = () => { T.idx = missing.length ? qs.indexOf(missing[0]) : qs.length - 1; go(page, 'quiz'); };
    page.querySelector('#sub').onclick = async () => {
      const btn = page.querySelector('#sub'); btn.disabled = true; btn.textContent = 'Submitting…';
      const body = { clientId: (crypto.randomUUID ? crypto.randomUUID() : 'c' + Date.now() + Math.random()), category: T.cat, employeeId: T.info.employeeId, name: T.info.name, storeId: T.info.storeId, cityId: T.info.cityId, joinDate: T.info.joinDate, answers: T.answers, questionIds: qs.map(x => x.id), startedAt: T.startedAt, completedAt: new Date().toISOString() };
      try { T.result = await api('assessments', { body }); T.offline = false; go(page, 'result'); }
      catch (ex) {
        if (ex.offline) { setOutbox([...outbox(), { ...body, storeKey: S.me.id }]); T.result = null; T.offline = true; go(page, 'result'); }
        else { page.querySelector('#se').textContent = ex.message; btn.disabled = false; btn.innerHTML = `${ic('check')} Submit Test`; }
      }
    };
  }
  function waLink(a) {
    const d = new Date(a.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const msg = `Employee Assessment Completed\n\nEmployee: ${a.employeeName}${a.employeeCode ? ' (' + a.employeeCode + ')' : ''}\nStore: ${a.storeName}\nCity: ${a.cityName}\nCategory: ${a.categoryTitle}\nScore: ${a.correct}/${a.total}\nStatus: Completed\nDate: ${d}`;
    return 'https://wa.me/?text=' + encodeURIComponent(msg);
  }
  function testResult(page) {
    const a = T.result;
    if (!a) {
      page.innerHTML = `<div class="wrap narrow"><div class="card pad result-card"><div class="res-ic warn">${ic('wifioff')}</div><h1>Test saved on this tablet</h1><p class="muted">There is no internet connection right now. ${esc(T.info.name)}'s answers are saved and will be uploaded and scored automatically when the connection returns. The result will then appear under Recent results.</p>
        <div class="test-nav center"><button class="btn lg" id="again">${ic('refresh')} Conduct another test</button><a class="btn ghost lg" href="#/test/home">Back to Test home</a></div></div></div>`;
    } else {
      const pass = a.score >= 70;
      page.innerHTML = `<div class="wrap narrow"><div class="card pad result-card">
        <div class="res-ic ${pass ? 'ok' : 'mid'}">${ic(pass ? 'checkc' : 'clip')}</div>
        <small class="muted">Assessment Completed</small>
        <div class="big-score ${scoreCls(a.score)}">${a.correct} / ${a.total}</div>
        <p class="who"><b>Employee:</b> ${esc(a.employeeName)} <span class="muted">(${esc(a.employeeCode)})</span></p>
        <p class="who"><b>Store:</b> ${esc(a.storeName)} · <b>City:</b> ${esc(a.cityName)}</p>
        <p class="who"><b>Category:</b> ${esc(a.categoryTitle)}</p>
        <div class="res-rows"><div><span>Correct answers</span><b class="good">${a.correct}</b></div><div><span>Incorrect answers</span><b class="bad">${a.incorrect}</b></div><div><span>Score</span><b>${a.score}%</b></div><div><span>Completed</span><b>${fmtDate(a.submittedAt)}</b></div></div>
        <span class="badge viewed">Test Completed</span>
        <div class="test-nav center"><a class="btn lg wa" href="${waLink(a)}" target="_blank" rel="noopener">${ic('share')} Share Result on WhatsApp</a><button class="btn ghost lg" id="again">${ic('refresh')} Conduct another test</button></div>
        <a href="#/test/home" class="muted" style="display:inline-block;margin-top:10px">Back to Test home</a></div></div>`;
    }
    page.querySelector('#again').onclick = () => { T.info = null; T.answers = {}; T.result = null; go(page, 'form'); };
  }
  async function requirePin() {
    if (S.me.unlocked) return true;
    return new Promise(resolve => {
      let done = false;
      const m = modal({
        title: 'Manager PIN', size: 'sm',
        body: `<p class="muted">Enter the 4-digit manager PIN to continue.</p><form id="pf"><div class="pin-inputs">${[0, 1, 2, 3].map(i => `<input inputmode="numeric" maxlength="1" pattern="[0-9]" aria-label="PIN digit ${i + 1}" autocomplete="off">`).join('')}</div><div class="err" id="pe" role="alert"></div><button class="btn lg" style="width:100%;margin-top:10px">Unlock</button></form>`,
        onClose: () => { if (!done) resolve(false); }
      });
      wirePin(m.el, async pin => { await api('store/unlock', { body: { pin } }); S.me.unlocked = true; done = true; m.close(); shell(); resolve(true); });
    });
  }
  function wirePin(host, onPin) {
    const ins = [...host.querySelectorAll('.pin-inputs input')];
    setTimeout(() => ins[0].focus(), 50);
    const submit = async () => { try { await onPin(ins.map(x => x.value).join('')); } catch (ex) { host.querySelector('#pe').textContent = ex.message; ins.forEach(x => (x.value = '')); ins[0].focus(); } };
    ins.forEach((inp, i) => {
      inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && ins[i + 1]) ins[i + 1].focus(); if (ins.every(x => x.value)) submit(); };
      inp.onkeydown = e => { if (e.key === 'Backspace' && !inp.value && ins[i - 1]) ins[i - 1].focus(); };
      inp.onpaste = e => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4); if (d.length === 4) { e.preventDefault(); d.split('').forEach((c, j) => (ins[j].value = c)); submit(); } };
    });
    host.querySelector('#pf').onsubmit = e => { e.preventDefault(); submit(); };
  }
  async function customQuestions(meta) {
    if (!(await requirePin())) return;
    let cat = T.cat || 'fashion';
    const m = modal({ title: 'Add questions', size: 'wide', body: '<div id="cqb"></div>' });
    const host = m.q('#cqb');
    const draw = async () => {
      host.innerHTML = '<div class="loading-box"><span class="spin"></span>Loading…</div>';
      let list = [];
      try { list = await api(`tests/${cat}/custom`); } catch (ex) { host.innerHTML = `<div class="err">${esc(ex.message)}</div>`; return; }
      host.innerHTML = `<p class="muted" style="margin-bottom:10px">Extra questions are added after the 10 standard questions for your store. The standard questions always stay.</p>
        <div class="chips" style="margin-bottom:12px">${Object.entries(SEG).map(([k, l]) => `<button class="chip ${k === cat ? 'on' : ''}" data-cat="${k}">${l}</button>`).join('')}</div>
        <div class="cq-list">${list.map((q, i) => `<div class="cq"><div class="grow"><b>${i + 1}. ${esc(q.q)}</b><p>${q.options.map((o, k) => `<span class="${q.correct.includes(k) ? 'ok' : ''}">${String.fromCharCode(65 + k)}. ${esc(o)}</span>`).join('')}</p></div><button class="icon-btn" data-ed="${q.id}" aria-label="Edit">${ic('edit')}</button><button class="icon-btn" data-del="${q.id}" aria-label="Delete">${ic('trash')}</button></div>`).join('') || '<div class="empty">No extra questions yet for this category.</div>'}</div>
        <div class="card pad cq-form" id="cqf"></div>`;
      host.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; draw(); });
      host.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Remove this question?', { danger: true, ok: 'Remove' }))) return; await api(`tests/${cat}/custom/${b.dataset.del}`, { method: 'DELETE' }); toast('Question removed'); draw(); });
      host.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => form(list.find(x => x.id === b.dataset.ed)));
      form(null);
    };
    const form = q => {
      const f = host.querySelector('#cqf');
      const opts = q ? q.options : ['', '', '', ''];
      f.innerHTML = `<h4 style="margin-bottom:10px">${q ? 'Edit question' : 'New question'}</h4>
        <div class="field"><label for="qq">Question *</label><textarea class="textarea" id="qq" rows="2">${esc(q ? q.q : '')}</textarea></div>
        <label style="font-weight:600;display:block;margin-bottom:6px">Answer options – select the correct one *</label>
        <div id="qo">${opts.map((o, k) => optRow(o, k, q ? q.correct.includes(k) : k === 0, q && q.multi)).join('')}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px"><button type="button" class="btn sm ghost" id="ao">${ic('plus')} Add option</button><label class="check"><input type="checkbox" id="qm" ${q && q.multi ? 'checked' : ''}> More than one correct answer</label></div>
        <div class="err" id="qe"></div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:10px">${q ? '<button class="btn ghost" id="qc">Cancel edit</button>' : ''}<button class="btn" id="qs">${q ? 'Save question' : 'Add question'}</button></div>`;
      const sync = () => { const multi = f.querySelector('#qm').checked; f.querySelectorAll('[data-ok]').forEach(x => (x.type = multi ? 'checkbox' : 'radio')); };
      f.querySelector('#qm').onchange = sync;
      f.querySelector('#ao').onclick = () => { const n = f.querySelectorAll('.qopt').length; if (n >= 6) return; f.querySelector('#qo').insertAdjacentHTML('beforeend', optRow('', n, false, f.querySelector('#qm').checked)); };
      const qc = f.querySelector('#qc'); if (qc) qc.onclick = () => form(null);
      f.querySelector('#qs').onclick = async () => {
        const rows = [...f.querySelectorAll('.qopt')];
        const options = [], correct = [];
        rows.forEach(r => { const v = r.querySelector('input[type=text]').value.trim(); if (v) { if (r.querySelector('[data-ok]').checked) correct.push(options.length); options.push(v); } });
        const body = { q: f.querySelector('#qq').value, options, correct, multi: f.querySelector('#qm').checked };
        try { await api(`tests/${cat}/custom${q ? '/' + q.id : ''}`, { method: q ? 'PUT' : 'POST', body }); toast(q ? 'Question updated' : 'Question added'); draw(); }
        catch (ex) { f.querySelector('#qe').textContent = ex.message; }
      };
    };
    const optRow = (v, k, ok, multi) => `<div class="qopt"><input data-ok type="${multi ? 'checkbox' : 'radio'}" name="qok" ${ok ? 'checked' : ''} aria-label="Correct answer"><input class="input" type="text" value="${esc(v)}" placeholder="Option ${String.fromCharCode(65 + k)}"></div>`;
    draw();
  }

  // ---------------- EMPLOYEE MANAGEMENT (manager PIN) ----------------
  function pinGate(page, title, text) {
    page.innerHTML = `<div class="wrap"><div class="pin-box card pad"><div class="lockic">${ic('lock')}</div><h2>${esc(title)}</h2><p class="muted" style="margin-top:6px">${esc(text)}</p>
      <form id="pf"><div class="pin-inputs">${[0, 1, 2, 3].map(i => `<input inputmode="numeric" maxlength="1" pattern="[0-9]" aria-label="PIN digit ${i + 1}" autocomplete="off">`).join('')}</div><div class="err" id="pe" role="alert"></div><button class="btn lg" style="margin-top:10px">Unlock</button></form></div></div>`;
    wirePin(page, async pin => { await api('store/unlock', { body: { pin } }); await refresh(); shell(); render(); });
  }
  const EMP_ST = { active: ['viewed', 'Active'], transfer_pending: ['blue', 'Transfer pending'], resigned: ['gray', 'Resigned'] };
  async function pageEmployees(page, tab) {
    if (!S.me.unlocked) return pinGate(page, 'Employee Management', 'Only the store manager can add employees, record resignations and manage transfers. Enter the 4-digit manager PIN.');
    loading(page);
    let emps, trs;
    try { [emps, trs] = await Promise.all([api('employees'), api('transfers')]); }
    catch (ex) { if (/PIN/.test(ex.message)) { S.me.unlocked = false; shell(); return pinGate(page, 'Employee Management', 'Your manager session has ended. Enter the PIN again.'); } return errBox(page, ex, () => pageEmployees(page, tab)); }
    const dir = await directory();
    const incoming = trs.filter(t => t.toStoreId === S.me.id && t.status === 'pending');
    const active = emps.filter(e => e.status !== 'resigned'), former = emps.filter(e => e.status === 'resigned');
    S.transfersPending = incoming.length;
    page.innerHTML = `<div class="wrap">
      <div class="page-h" style="padding-top:20px"><div><h1 class="section-title">Employee Management</h1><p class="section-sub">${esc(S.me.name)}${S.me.cityName ? ' · ' + esc(S.me.cityName) : ''} · manager access</p></div><div class="acts"><button class="btn ghost sm" id="lock">${ic('lock')} Lock</button><button class="btn" id="add">${ic('userplus')} Add employee</button></div></div>
      ${incoming.length ? `<div class="card transfer-in">${incoming.map(t => `<div class="tr-row"><div class="ic purple">${ic('swap')}</div><div class="grow"><b>Transfer request: ${esc(t.employeeName)} <span class="muted">(${esc(t.employeeCode)})</span></b><p>From ${esc(t.fromStoreName)}, ${esc(t.fromCity)} · effective ${fmtDate(t.effectiveDate, false)}${t.note ? ' · “' + esc(t.note) + '”' : ''}</p></div><button class="btn sm ghost" data-rej="${t.id}">Reject</button><button class="btn sm green" data-acc="${t.id}">Accept transfer</button></div>`).join('')}</div>` : ''}
      <div class="tabs big" role="tablist">${[['active', `Active employees (${active.length})`], ['transfers', `Transfers (${trs.length})`], ['former', `Former employees (${former.length})`]].map(([k, l]) => `<a class="tab ${tab === k ? 'on' : ''}" href="#/employees/${k}">${l}</a>`).join('')}</div>
      <div id="tb"></div></div>`;
    const tb = page.querySelector('#tb');
    const empRow = e => `<tr><td><b>${esc(e.name)}</b><br><small class="muted">${esc(e.code)} · ${esc(e.designation || '')}</small></td><td>${e.joinDate ? fmtDate(e.joinDate, false) : '—'}</td><td>${e.lastScore != null ? `<span class="score ${scoreCls(e.lastScore)}">${e.lastScore}%</span> <small class="muted">${e.tests} test${e.tests === 1 ? '' : 's'}</small>` : '<span class="muted">No tests</span>'}</td><td><span class="badge ${EMP_ST[e.status][0]}">${EMP_ST[e.status][1]}</span>${e.status === 'resigned' ? `<br><small class="muted">Last day ${fmtDate(e.resignDate, false)}</small>` : ''}</td>
      <td><div class="row-actions"><button class="btn sm ghost" data-h="${e.id}">${ic('clock')} History</button>${e.status === 'active' ? `<button class="btn sm ghost" data-e="${e.id}" aria-label="Edit">${ic('edit')}</button><button class="btn sm ghost" data-t="${e.id}">${ic('swap')} Transfer</button><button class="btn sm ghost danger-t" data-r="${e.id}">${ic('userx')} Resigned</button>` : ''}</div></td></tr>`;
    const table = list => list.length ? `<div class="card"><div class="table-wrap"><table class="t emp-t"><thead><tr><th>Employee</th><th>Joined</th><th>Last test</th><th>Status</th><th></th></tr></thead><tbody>${list.map(empRow).join('')}</tbody></table></div></div>` : '<div class="card"><div class="empty">No employees here.</div></div>';
    if (tab === 'active') tb.innerHTML = table(active);
    if (tab === 'former') tb.innerHTML = `<p class="muted" style="margin-bottom:10px">Former employees' test results and training history are kept permanently.</p>` + table(former);
    if (tab === 'transfers') tb.innerHTML = trs.length ? `<div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>From</th><th>To</th><th>Effective</th><th>Status</th><th></th></tr></thead><tbody>${trs.map(t => `<tr><td><b>${esc(t.employeeName)}</b><br><small class="muted">${esc(t.employeeCode)}</small></td><td>${esc(t.fromStoreName)}<br><small class="muted">${esc(t.fromCity)}</small></td><td>${esc(t.toStoreName)}<br><small class="muted">${esc(t.toCity)}</small></td><td>${fmtDate(t.effectiveDate, false)}</td><td><span class="badge ${t.status === 'accepted' ? 'viewed' : t.status === 'pending' ? 'blue' : 'gray'}">${t.status[0].toUpperCase() + t.status.slice(1)}</span>${t.decisionNote ? `<br><small class="muted">${esc(t.decisionNote)}</small>` : ''}</td><td>${t.status === 'pending' && t.fromStoreId === S.me.id ? `<button class="btn sm ghost" data-can="${t.id}">Cancel request</button>` : ''}${t.status === 'pending' && t.toStoreId === S.me.id ? `<button class="btn sm green" data-acc="${t.id}">Accept</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>` : '<div class="card"><div class="empty">No transfers yet.</div></div>';
    const reload = () => pageEmployees(page, tab);
    page.querySelector('#lock').onclick = async () => { await api('store/lock', { body: {} }).catch(() => {}); S.me.unlocked = false; shell(); render(); };
    page.querySelector('#add').onclick = () => empForm(null, dir, reload);
    page.querySelectorAll('[data-e]').forEach(b => b.onclick = () => empForm(emps.find(e => e.id === b.dataset.e), dir, reload));
    page.querySelectorAll('[data-h]').forEach(b => b.onclick = () => empHistory(b.dataset.h));
    page.querySelectorAll('[data-t]').forEach(b => b.onclick = () => transferForm(emps.find(e => e.id === b.dataset.t), dir, reload));
    page.querySelectorAll('[data-r]').forEach(b => b.onclick = () => resignForm(emps.find(e => e.id === b.dataset.r), reload));
    const decide = async (id, action) => {
      let note = '';
      if (action === 'reject') { note = await promptText('Reject transfer', 'Reason (optional)'); if (note === null) return; }
      else if (action === 'cancel') { if (!(await confirmBox('Cancel this transfer request?', { ok: 'Cancel request' }))) return; }
      else if (!(await confirmBox('Accept this employee into your store? They will move to your active employee list.', { ok: 'Accept transfer' }))) return;
      try { await api(`transfers/${id}/${action}`, { body: { note } }); toast(action === 'accept' ? 'Transfer accepted' : action === 'reject' ? 'Transfer rejected' : 'Transfer request cancelled'); reload(); }
      catch (ex) { toast(ex.message, 'error'); }
    };
    page.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => decide(b.dataset.acc, 'accept'));
    page.querySelectorAll('[data-rej]').forEach(b => b.onclick = () => decide(b.dataset.rej, 'reject'));
    page.querySelectorAll('[data-can]').forEach(b => b.onclick = () => decide(b.dataset.can, 'cancel'));
  }
  function promptText(title, label) {
    return new Promise(resolve => {
      let done = false;
      const m = modal({ title, size: 'sm', body: `<div class="field"><label for="pt">${esc(label)}</label><textarea class="textarea" id="pt" rows="3"></textarea></div>`, foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="ok">Confirm</button>', onClose: () => { if (!done) resolve(null); } });
      m.q('#ok').onclick = () => { done = true; const v = m.q('#pt').value.trim(); m.close(); resolve(v); };
    });
  }
  function empForm(e, dir, reload) {
    const city = dir.cities.find(c => c.id === S.me.cityId);
    const m = modal({
      title: e ? 'Edit employee' : 'Add employee',
      body: `<div class="form-grid">
        <div class="field full"><label for="en">Employee full name *</label><input class="input" id="en" value="${esc(e ? e.name : '')}"></div>
        <div class="field"><label>Employee ID</label><input class="input" value="${esc(e ? e.code : 'Generated automatically')}" disabled></div>
        <div class="field"><label for="ed">Designation / role</label><input class="input" id="ed" list="roles" value="${esc(e ? e.designation : 'Sales Associate')}"><datalist id="roles"><option>Sales Associate</option><option>Senior Sales Associate</option><option>Assistant Store Manager</option><option>Store Manager</option><option>Cashier</option></datalist></div>
        <div class="field"><label>City</label><select class="select" disabled><option>${esc(city ? city.name : S.me.cityName || '')}</option></select></div>
        <div class="field"><label>Store name</label><select class="select" disabled><option>${esc(S.me.name)}</option></select></div>
        <div class="field"><label for="ej">Joining date *</label><input class="input" id="ej" type="date" max="${new Date().toISOString().slice(0, 10)}" value="${esc(e ? e.joinDate : '')}"></div>
        <div class="field"><label>Employment status</label><select class="select" disabled><option>${e ? EMP_ST[e.status][1] : 'Active'}</option></select></div>
      </div><p class="help">Store and city come from the central store list. To move someone to another store, use Transfer.</p><div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${e ? 'Save changes' : 'Add employee'}</button>`
    });
    m.q('#sv').onclick = async () => {
      const body = { name: m.q('#en').value.trim(), designation: m.q('#ed').value.trim(), joinDate: m.q('#ej').value };
      if (!body.name) return (m.q('.modal-err').textContent = 'Enter the employee\'s full name.');
      if (!body.joinDate) return (m.q('.modal-err').textContent = 'Select the joining date.');
      try { await api(e ? `employees/${e.id}` : 'employees', { method: e ? 'PUT' : 'POST', body }); m.close(); toast(e ? 'Employee updated' : 'Employee added'); reload(); }
      catch (ex) { m.q('.modal-err').textContent = ex.message; }
    };
  }
  function transferForm(e, dir, reload) {
    const m = modal({
      title: 'Transfer ' + e.name,
      body: `<p class="muted" style="margin-bottom:12px">The destination store manager must accept the transfer before ${esc(e.name)} moves. All test results and training history move with the employee.</p>
        <div class="form-grid"><div class="field"><label for="tc">Destination city *</label><select class="select" id="tc">${dir.cities.map(c => `<option value="${c.id}" ${c.id === S.me.cityId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="ts">Destination store *</label><select class="select" id="ts"></select></div>
        <div class="field"><label for="td">Effective transfer date *</label><input class="input" id="td" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div class="field full"><label for="tn">Note for the destination manager</label><textarea class="textarea" id="tn" rows="2"></textarea></div></div><div class="err modal-err"></div>`,
      foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Send transfer request</button>'
    });
    const fill = () => { m.q('#ts').innerHTML = '<option value="">Select store</option>' + dir.stores.filter(s => s.cityId === m.q('#tc').value && s.id !== e.storeId).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join(''); };
    m.q('#tc').onchange = fill; fill();
    m.q('#sv').onclick = async () => {
      if (!m.q('#ts').value) return (m.q('.modal-err').textContent = 'Select the destination store.');
      try { await api('transfers', { body: { employeeId: e.id, toStoreId: m.q('#ts').value, effectiveDate: m.q('#td').value, note: m.q('#tn').value } }); m.close(); toast('Transfer request sent to the destination store'); reload(); }
      catch (ex) { m.q('.modal-err').textContent = ex.message; }
    };
  }
  function resignForm(e, reload) {
    const m = modal({
      title: 'Mark ' + e.name + ' as resigned', size: 'sm',
      body: `<p class="muted" style="margin-bottom:12px">${esc(e.name)} will be removed from the active list. Their test results, training history and records are kept permanently.</p>
        <div class="field"><label for="rd">Last working date *</label><input class="input" id="rd" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div class="field"><label for="rr">Reason (optional)</label><input class="input" id="rr"></div><div class="err modal-err"></div>`,
      foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="sv">Mark as resigned</button>'
    });
    m.q('#sv').onclick = async () => {
      try { await api(`employees/${e.id}/resign`, { body: { date: m.q('#rd').value, reason: m.q('#rr').value } }); m.close(); toast(e.name + ' marked as resigned'); reload(); }
      catch (ex) { m.q('.modal-err').textContent = ex.message; }
    };
  }
  async function empHistory(id) {
    const m = modal({ title: 'Employee history', size: 'wide', body: '<div class="loading-box"><span class="spin"></span>Loading…</div>' });
    try { m.q('.modal-b').innerHTML = historyHtml(await api(`employees/${id}/history`)); }
    catch (ex) { m.q('.modal-b').innerHTML = `<div class="err">${esc(ex.message)}</div>`; }
  }
  function historyHtml(h) {
    const ev = { joined: 'Joined', assessment: 'Assessment', transfer_requested: 'Transfer requested', transferred: 'Transferred', transfer_rejected: 'Transfer rejected', transfer_cancelled: 'Transfer cancelled', resigned: 'Resigned', reactivated: 'Reactivated', moved: 'Moved by admin' };
    const sn = id => (DIR && DIR.stores.find(s => s.id === id) || {}).name || '';
    return `<div class="kv"><div><small>Name</small><b>${esc(h.name)}</b></div><div><small>Employee ID</small><b>${esc(h.code)}</b></div><div><small>Current store</small><b>${esc(h.storeName)}</b></div><div><small>City</small><b>${esc(h.cityName)}</b></div><div><small>Joining date</small><b>${h.joinDate ? fmtDate(h.joinDate, false) : '—'}</b></div><div><small>Status</small><b>${EMP_ST[h.status][1]}${h.resignDate ? ' · ' + fmtDate(h.resignDate, false) : ''}</b></div></div>
      <h4 style="margin:18px 0 8px">Assessments (${h.assessments.length})</h4>${h.assessments.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Date</th><th>Category</th><th>Score</th><th>Store</th></tr></thead><tbody>${h.assessments.map(a => `<tr><td>${fmtDate(a.submittedAt)}</td><td>${esc(a.categoryTitle)}</td><td><span class="score ${scoreCls(a.score)}">${a.correct}/${a.total}</span></td><td>${esc(a.storeName)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No assessments yet.</p>'}
      <h4 style="margin:18px 0 8px">Product training (${h.training.length})</h4>${h.training.length ? `<div class="sec-scores">${h.training.slice(0, 30).map(t => `<div class="s"><span>${esc(t.name)}</span><b style="text-align:right">${t.percent}%</b><div class="progress"><i style="width:${t.percent}%"></i></div></div>`).join('')}</div>` : '<p class="muted">No individual training recorded yet. Select the employee under “Who is learning?” before training.</p>'}
      <h4 style="margin:18px 0 8px">Timeline</h4><ul class="timeline">${[...(h.history || [])].reverse().map(x => `<li><b>${ev[x.type] || x.type}</b> <span class="muted">${fmtDate(x.date || x.at, false)}</span><p>${x.type === 'transferred' || x.type.startsWith('transfer') ? `${esc(sn(x.fromStoreId))} → ${esc(sn(x.toStoreId))}` : ''}${x.note ? ' ' + esc(x.note) : ''}${x.by ? ` <span class="muted">· ${esc(x.by)}</span>` : ''}</p></li>`).join('')}</ul>`;
  }

  // ---------------- NOTIFICATIONS ----------------
  function pageNotifications(page) {
    page.innerHTML = `<div class="wrap">${crumbs([['Home', '#/home'], ['Notifications', '#/notifications']])}
      <div class="page-h"><div><h1 class="section-title">Notifications</h1><p class="section-sub">Announcements and updates from Central Admin.</p></div><div class="acts"><button class="btn ghost sm" id="mra">${ic('check')} Mark all read</button></div></div>
      <div class="card nlist">${S.notifications.map(n => notifRow(n, true)).join('') || '<div class="empty">No notifications yet.</div>'}</div></div>`;
    wireNotifs(page);
    page.querySelector('#mra').onclick = async () => { await api('notifications/all/read', { body: {} }).catch(() => {}); S.notifications.forEach(n => (n.read = true)); updateBell(); pageNotifications(page); };
  }

  // ---------------- REPORTS (manager PIN) ----------------
  function pageReports(page, type) {
    const label = type === 'mystery' ? 'Mystery Shopping Reports' : 'Training Reports';
    if (!S.me.unlocked) return pinGate(page, label, 'Reports are for the store manager only. Enter the 4-digit manager PIN to unlock.');
    const list = S.reports.filter(r => r.type === type).sort((a, b) => b.month.localeCompare(a.month) || b.createdAt.localeCompare(a.createdAt));
    const months = [...new Set(list.map(r => r.month))];
    page.innerHTML = `<div class="wrap"><div class="page-h" style="padding-top:20px"><div><h1 class="section-title">${label}</h1><p class="section-sub">${esc(S.me.name)} · month-wise reports shared by the admin team</p></div><button class="btn ghost sm" id="lock">${ic('lock')} Lock reports</button></div>
      ${months.length ? months.map(mo => `<div class="month-block"><div class="mh"><span>${monthLabel(mo)}</span><span class="badge gray">${list.filter(r => r.month === mo).length} report(s)</span></div>${list.filter(r => r.month === mo).map(r => `<div class="rrow" data-id="${r.id}" style="padding:12px 16px;border-radius:0"><div class="ic ${type === 'mystery' ? 'red' : 'blue'}">${ic(type === 'mystery' ? 'clip' : 'file')}</div><div class="st">${r.score != null && r.score !== '' ? `<span class="score ${scoreCls(r.score)}">${r.score}%</span>` : '—'}</div><div class="ti">${esc(r.title)}</div><div class="dt">${fmtDate(r.createdAt)}</div><span></span>${ic('right')}</div>`).join('')}</div>`).join('') : `<div class="card"><div class="empty">${ic('file')}No ${label.toLowerCase()} yet.</div></div>`}</div>`;
    page.querySelector('#lock').onclick = async () => { await api('store/lock', { body: {} }); await refresh(); shell(); render(); };
    page.querySelectorAll('.rrow').forEach(el => el.onclick = () => { const r = S.reports.find(x => x.id === el.dataset.id); reportViewer(r, S.me, S.files[r.fileId]); });
  }



  // ---------------- HELP ----------------
  function pageHelp(page) {
    const cats = [...new Set(S.resources.map(r => r.category))];
    page.innerHTML = `<div class="wrap"><div class="page-h" style="padding-top:20px"><div><h1 class="section-title">Help</h1><p class="section-sub">Guides and answers for using the Training Hub.</p></div></div>
      <div class="grid-2"><div>${cats.map(c => `<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>${esc(c)}</h3></div><div style="padding:4px 20px 8px">${S.resources.filter(r => r.category === c).map(r => `<details class="faq"><summary style="cursor:pointer;font-weight:600">${esc(r.title)}</summary><p>${esc(r.body)}</p></details>`).join('')}</div></div>`).join('') || '<div class="card"><div class="empty">No help articles yet.</div></div>'}</div>
      <div><div class="card pad"><h3 style="font-size:18px">Your store</h3><div class="spec" style="margin-top:8px"><div class="r">${ic('store')}<b>Store</b><span>${esc(S.me.name)} ${S.me.code ? '(' + esc(S.me.code) + ')' : ''}</span></div>${S.me.cityName ? `<div class="r">${ic('map')}<b>City</b><span>${esc(S.me.cityName)}</span></div>` : ''}${S.me.address ? `<div class="r">${ic('home')}<b>Address</b><span>${esc(S.me.address)}</span></div>` : ''}${S.me.manager ? `<div class="r">${ic('user')}<b>Manager</b><span>${esc(S.me.manager)}</span></div>` : ''}</div>
      <p class="muted" style="font-size:13.5px;margin-top:12px">Forgot the store password? Use <a href="#/profile">Store Profile → Request password reset</a>. Your admin approves it and sends a secure reset link.</p></div></div></div></div>`;
  }

  // ---------------- MECHANISMS ----------------
  const MKIND = { '': 'All', architecture: 'Movement types', winding: 'Winding methods', energy: 'Energy sources', advanced: 'Specialised', complication: 'Complications', compare: 'Compare' };
  let MECH = null, COMP = null;
  async function mechData() {
    if (!MECH) {
      try { [MECH, COMP] = await Promise.all([api('mechanisms'), api('comparisons')]); store('mech', { MECH, COMP }); }
      catch (e) { const c = store('mech'); if (!c) throw e; ({ MECH, COMP } = c); }
    }
    return { MECH, COMP };
  }
  const mechImg = m => m.imageFileId ? `<img class="mech-img" src="/api/files/${esc(m.imageFileId)}" alt="${esc(m.name)}" loading="lazy">` : UI.mechArt(m.diagram || m.key, { label: m.name });
  const mechCard = m => `<a class="mech-card" href="#/mechanism/${m.id}"><div class="mc-art">${mechImg(m)}</div><div class="mc-b"><small>${esc(MKIND[m.kind] || '')}</small><b>${esc(m.name)}</b><p>${esc(m.tagline || '')}</p></div></a>`;
  async function pageMechanisms(page, tab) {
    loading(page);
    try { await mechData(); } catch (ex) { return errBox(page, ex, () => pageMechanisms(page, tab)); }
    const featured = MECH.filter(m => m.featured);
    const list = tab && tab !== 'compare' ? MECH.filter(m => m.kind === tab) : MECH;
    page.innerHTML = `<div class="wrap">${crumbs([['Home', '#/home'], ['Mechanisms', '#/mechanisms']])}
      <div class="page-h"><div><h1 class="section-title">Mechanisms</h1><p class="section-sub">How watch movements work, how they differ, and how to explain them to customers.</p></div></div>
      <div class="chips" style="margin-bottom:16px">${Object.entries(MKIND).filter(([k]) => k === '' || k === 'compare' ? (k !== 'compare' || COMP.length) : MECH.some(m => m.kind === k)).map(([k, l]) => `<a class="chip ${tab === k ? 'on' : ''}" href="#/mechanisms${k ? '/' + k : ''}">${l}</a>`).join('')}</div>
      ${tab === 'compare' ? compareHtml() : `${!tab && featured.length ? `<h2 class="home-h">Main mechanisms</h2><div class="mech-grid">${featured.map(mechCard).join('')}</div><h2 class="home-h" style="margin-top:22px">Full library</h2>` : ''}
      <div class="mech-list">${(tab ? list : list.filter(m => !m.featured)).map(m => `<a class="mech-row" href="#/mechanism/${m.id}"><span class="mr-art">${mechImg(m)}</span><span class="grow"><b>${esc(m.name)}</b><small>${esc(MKIND[m.kind] || '')} · ${esc(m.tagline || '')}</small></span>${ic('right')}</a>`).join('') || '<div class="empty">Nothing here yet.</div>'}</div>`}
      <p class="muted mech-note">${ic('help')}<span>A <b>complication</b> (such as a chronograph) is an extra function – not a power source. Automatic and manual are <b>winding methods</b> of a mechanical movement; solar and kinetic are <b>energy sources</b> for quartz movements.</span></p></div>`;
  }
  function compareHtml(list = COMP) {
    const name = id => (MECH.find(m => m.id === id) || {}).name || '';
    return list.map(c => `<div class="card cmp"><div class="card-h"><h3>${esc(c.title)}</h3></div><div class="table-wrap"><table class="t cmp-t"><thead><tr><th></th><th>${esc(name(c.leftId))}</th><th>${esc(name(c.rightId))}</th></tr></thead><tbody>${(c.rows || []).map(r => `<tr><th>${esc(r.aspect)}</th><td>${esc(r.left)}</td><td>${esc(r.right)}</td></tr>`).join('')}</tbody></table></div>${c.summary ? `<p class="cmp-sum">${ic('sparkle')} ${esc(c.summary)}</p>` : ''}</div>`).join('') || '<div class="empty">No comparisons yet.</div>';
  }
  async function pageMechanism(page, id) {
    loading(page);
    try { await mechData(); } catch (ex) { return errBox(page, ex, () => pageMechanism(page, id)); }
    const m = MECH.find(x => x.id === id);
    if (!m) { location.hash = '#/mechanisms'; return; }
    const li = a => (a || []).length ? `<ul class="mech-ul">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const sec = (n, title, body) => body ? `<section class="mech-sec"><h3><span class="n">${n}</span>${esc(title)}</h3>${body}</section>` : '';
    const vid = m.videoFileId ? `<video controls preload="metadata" src="/api/files/${esc(m.videoFileId)}"></video>` : youTubeId(m.videoUrl || '') ? `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${youTubeId(m.videoUrl)}" title="${esc(m.name)}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>` : '';
    const kids = MECH.filter(x => x.parentId === m.id);
    const related = (m.related || []).map(rid => MECH.find(x => x.id === rid)).filter(Boolean);
    const cmps = COMP.filter(c => c.leftId === m.id || c.rightId === m.id);
    page.innerHTML = `<div class="wrap narrow-l">${crumbs([['Mechanisms', '#/mechanisms'], [m.name, '#']])}
      <div class="mech-hero card"><div class="mh-art">${mechImg(m)}</div><div class="mh-b"><small class="kicker">${esc(MKIND[m.kind] || '')}</small><h1>${esc(m.name)}</h1>${m.tagline ? `<p class="lead">${esc(m.tagline)}</p>` : ''}</div></div>
      ${m.important ? `<div class="fb-note">${ic('help')}<span>${esc(m.important)}</span></div>` : ''}
      <div class="card pad mech-body">
        ${sec(1, 'What it is', `<p>${esc(m.summary || '')}</p>`)}
        ${vid ? `<section class="mech-sec">${vid}</section>` : ''}
        ${sec(2, 'How it works', (m.steps || []).length > 1 ? `<ol class="steps">${m.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p>${esc((m.steps || [])[0] || '')}</p>`)}
        ${(m.types || []).length ? sec(3, m.typesTitle || 'Different types', `<div class="table-wrap"><table class="t mech-types"><thead><tr><th>Type</th><th>How it works</th><th>Customer benefit</th></tr></thead><tbody>${m.types.map(t => `<tr><th>${esc(t.name)}</th><td>${esc(t.how)}</td><td>${esc(t.benefit)}</td></tr>`).join('')}</tbody></table></div>${m.typeNote ? `<p class="muted" style="margin-top:8px">${esc(m.typeNote)}</p>` : ''}`) : ''}
        ${kids.length ? sec('+', 'Sub-categories', `<div class="mech-list">${kids.map(k => `<a class="mech-row" href="#/mechanism/${k.id}"><span class="mr-art">${mechImg(k)}</span><span class="grow"><b>${esc(k.name)}</b><small>${esc(k.tagline || '')}</small></span>${ic('right')}</a>`).join('')}</div>`) : ''}
        ${sec(4, 'How the types differ', m.differences ? `<p>${esc(m.differences)}</p>` : '')}
        ${(m.advantages || []).length || (m.limitations || []).length ? `<div class="mech-two">${sec(5, 'Advantages', li(m.advantages))}${sec(6, 'Limitations', li(m.limitations))}</div>` : ''}
        ${sec(7, 'Customer benefits', li(m.benefits))}
        ${sec(8, 'Which customers it suits', li(m.suits))}
        ${m.salesExplanation ? `<section class="mech-say"><small>${ic('megaphone')} How to explain it to a customer</small><p>${esc(m.salesExplanation)}</p></section>` : ''}
        ${sec(9, 'Examples', (m.examples || []).length ? li(m.examples) : '')}
      </div>
      ${cmps.length ? `<h2 class="home-h">Comparisons</h2>${compareHtml(cmps)}` : ''}
      ${related.length ? `<h2 class="home-h">Related</h2><div class="mech-grid">${related.map(mechCard).join('')}</div>` : ''}
    </div>`;
  }

  // ---------------- TO-DO LIST ----------------
  async function pageTodo(page) {
    loading(page);
    let list;
    try { list = await api('todos'); } catch (ex) { return errBox(page, ex, () => pageTodo(page)); }
    const today = new Date().toISOString().slice(0, 10);
    const open = list.filter(t => !t.done), done = list.filter(t => t.done);
    const row = t => `<div class="todo ${t.done ? 'done' : ''} ${!t.done && t.dueDate && t.dueDate < today ? 'late' : ''}"><button class="tick" data-t="${t.id}" aria-label="${t.done ? 'Mark as not done' : 'Mark as done'}">${t.done ? ic('check') : ''}</button>
      <div class="grow"><b>${esc(t.title)}</b>${t.details ? `<p>${esc(t.details)}</p>` : ''}<small>${t.priority === 'high' ? '<span class="badge red">High priority</span> ' : ''}${t.dueDate ? `${ic('clock')} Due ${fmtDate(t.dueDate, false)} · ` : ''}${t.mine ? 'Added by your store' : 'From ' + esc(t.createdByName || 'Central Admin')}${t.done && t.doneInfo ? ` · done${t.doneInfo.by ? ' by ' + esc(t.doneInfo.by) : ''} ${fmtDate(t.doneInfo.at)}` : ''}</small></div>
      ${t.mine ? `<button class="icon-btn" data-del="${t.id}" aria-label="Delete task">${ic('trash')}</button>` : ''}</div>`;
    page.innerHTML = `<div class="wrap narrow-l">${crumbs([['Home', '#/home'], ['To-Do List', '#/todo']])}
      <div class="page-h"><div><h1 class="section-title">To-Do List</h1><p class="section-sub">Tasks from Central Admin and management, plus your store's own tasks.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} Add task</button></div></div>
      <div class="card todo-list">${open.map(row).join('') || `<div class="empty">${ic('checkc')}No open tasks. Well done!</div>`}</div>
      ${done.length ? `<h2 class="home-h">Completed (${done.length})</h2><div class="card todo-list">${done.slice(0, 30).map(row).join('')}</div>` : ''}</div>`;
    page.querySelectorAll('[data-t]').forEach(b => b.onclick = async () => {
      const t = list.find(x => x.id === b.dataset.t);
      try { await api(`todos/${t.id}/done`, { body: { done: !t.done, by: (learner() || {}).name || '' } }); toast(t.done ? 'Task reopened' : 'Task done'); pageTodo(page); }
      catch (ex) { toast(ex.message, 'error'); }
    });
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Delete this task?', { danger: true, ok: 'Delete' }))) return; await api('todos/' + b.dataset.del, { method: 'DELETE' }).catch(ex => toast(ex.message, 'error')); pageTodo(page); });
    page.querySelector('#add').onclick = () => {
      const m = modal({ title: 'Add task', body: `<div class="field"><label for="tt">Task *</label><input class="input" id="tt" maxlength="160"></div><div class="field"><label for="tdd">Details</label><textarea class="textarea" id="tdd" rows="2"></textarea></div><div class="form-grid"><div class="field"><label for="tdu">Due date</label><input class="input" type="date" id="tdu" min="${today}"></div><div class="field"><label for="tp">Priority</label><select class="select" id="tp"><option value="normal">Normal</option><option value="high">High</option></select></div></div><div class="err modal-err"></div>`, foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Add task</button>' });
      m.q('#sv').onclick = async () => {
        try { await api('todos', { body: { title: m.q('#tt').value, details: m.q('#tdd').value, dueDate: m.q('#tdu').value, priority: m.q('#tp').value, by: (learner() || {}).name || '' } }); m.close(); toast('Task added'); pageTodo(page); }
        catch (ex) { m.q('.modal-err').textContent = ex.message; }
      };
    };
  }

  // ---------------- STORE PROFILE ----------------
  function pageProfile(page) {
    const me = S.me;
    const r = (icon, k, v) => v ? `<div class="r">${ic(icon)}<b>${k}</b><span>${esc(v)}</span></div>` : '';
    page.innerHTML = `<div class="wrap narrow-l">${crumbs([['Home', '#/home'], ['Store Profile', '#/profile']])}
      <div class="page-h"><div><h1 class="section-title">Store Profile</h1><p class="section-sub">Your store's details in the Training Hub.</p></div></div>
      <div class="card pad"><div class="profile-h"><div class="ic navy">${ic('store')}</div><div><h2>${esc(me.name)}</h2><p class="muted">${esc(me.cityName || '')}${me.code ? ' · Code ' + esc(me.code) : ''}</p></div></div>
        <div class="spec">${r('home', 'Address', [me.address, me.cityName, me.state, me.pincode].filter(Boolean).join(', '))}${r('user', 'Store manager', me.manager)}${r('phone', 'Phone', me.phone)}</div>
        ${me.mapUrl ? `<a class="btn ghost" href="${esc(me.mapUrl)}" target="_blank" rel="noopener" style="margin-top:12px">${ic('map')} Open in Maps</a>` : ''}
        <p class="muted" style="margin-top:12px;font-size:13.5px">Store details are kept by Central Admin. Ask your admin team to correct anything here.</p></div>
      <div class="card pad" style="margin-top:16px"><h3 style="font-size:18px">Store password</h3><p class="muted" style="margin:6px 0 12px">If the store password needs to change, send a request. Your admin approves it and shares a secure, one-time reset link (valid for 24 hours).</p><button class="btn" id="rq">${ic('lock')} Request password reset</button></div>
      <div class="card pad" style="margin-top:16px"><h3 style="font-size:18px">Manager access</h3><p class="muted" style="margin:6px 0 12px">${me.unlocked ? 'Manager access is unlocked on this device. It locks automatically after 30 minutes.' : 'Employee Management, Test / Assessment and Store Reports need the manager PIN.'}</p>${me.unlocked ? `<button class="btn ghost" id="lk">${ic('lock')} Lock now</button>` : ''}</div></div>`;
    page.querySelector('#rq').onclick = () => resetRequest(me.id, [{ id: me.id, name: me.name }]);
    const lk = page.querySelector('#lk'); if (lk) lk.onclick = async () => { await api('store/lock', { body: {} }).catch(() => {}); S.me.unlocked = false; shell(); render(); };
  }
  function resetRequest(storeId, stores) {
    const m = modal({
      title: 'Request password reset', size: 'sm',
      body: `<p class="muted" style="margin-bottom:12px">Your admin team will check the request and share a secure reset link with you (for example on WhatsApp).</p>
        <div class="field"><label for="rs">Store *</label><select class="select" id="rs">${stores.map(s => `<option value="${s.id}" ${s.id === storeId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="rn">Your name *</label><input class="input" id="rn" autocomplete="name"></div>
        <div class="field"><label for="rp">Mobile number</label><input class="input" id="rp" inputmode="tel" autocomplete="tel"></div>
        <div class="field"><label for="rt">Note</label><input class="input" id="rt" placeholder="Optional"></div><div class="err modal-err"></div>`,
      foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Send request</button>'
    });
    m.q('#sv').onclick = async () => {
      try {
        const r = await fetch('/api/public/reset-request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ storeId: m.q('#rs').value, name: m.q('#rn').value, phone: m.q('#rp').value, note: m.q('#rt').value }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Could not send the request');
        m.close(); toast('Request sent. Your admin will share a reset link.');
      } catch (ex) { m.q('.modal-err').textContent = ex.message; }
    };
  }



  // ---------------- BOOT ----------------
  async function refresh() { S = await api('bootstrap', { noAuthRedirect: true }); }
  async function boot() {
    try { await refresh(); } catch (ex) { if (ex.offline && store('boot')) { S = store('boot'); } else return showLogin(); }
    try { const keep = { ...S, notifications: S.notifications.slice(0, 30) }; localStorage.setItem(`jit_boot_${S.me.id}`, JSON.stringify(keep)); } catch { /* storage full */ }
    shell();
    directory();
    flushOutbox(true);
    if (!location.hash || location.hash === '#') location.hash = '#/home'; else render();
    // count incoming transfers for the home screen badge (manager unlocked or not)
    api('transfers').then(t => { S.transfersPending = t.filter(x => x.toStoreId === S.me.id && x.status === 'pending').length; if ((location.hash || '').startsWith('#/home') && S.transfersPending) render(); }).catch(() => {});
  }
  boot();
})();
