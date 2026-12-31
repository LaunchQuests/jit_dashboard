/* Store App (Training Hub) – tablet-first.
   Home → 01 Product Training · 02 Features & Benefits · 03 Mechanisms · 04 Latest Additions · 05 Test / Assessment (PIN)
   Menu → Employee Management (PIN) · To-Do List · Notifications · Store Profile · Help · Logout
   Store Reports are not part of the Store App: only Admin and Management see reports. */
(function () {
  const { ic, esc, watchArt, api, toast, modal, fmtDate, monthLabel, inr, youTubeId, vimeoId, reportViewer, scoreCls, confirmBox } = UI;
  const root = document.getElementById('root');
  let S = null;          // bootstrap data
  let cleanup = null;    // per-page teardown (players, timers)
  let DIR = null;        // central cities + stores (dropdowns)

  UI.setUnauthorized(() => { if (S) { S = null; showLogin(); } });

  const prog = id => (S.progress.models || {})[id] || 0;
  const isFav = id => (S.progress.favorites || []).includes(id);
  const store = (k, v) => { const key = `jit_${k}_${S ? S.me.id : ''}`; if (v === undefined) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } } localStorage.setItem(key, JSON.stringify(v)); };
  // Product Training, Features & Benefits and Mechanisms screens are shared with the Management Dashboard (js/learn.js)
  async function directory() { if (!DIR) { try { DIR = await api('directory'); store('dir', DIR); } catch (e) { DIR = store('dir') || { cities: [], stores: [] }; } } return DIR; }
  const LEARN = Learn({ S: () => S, prog, isFav, store, setCleanup: f => { cleanup = f; } });
  const { brandById, brandArt, SEG, getModel, loading, crumbs, errBox, modelCard, pageBrands, pageBrand, pageTrain, pageModel, pageFeatures, pageMechanisms, pageMechanism } = LEARN;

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
    updateBell(); updateNet();
  }
  function updateNet() { const n = root.querySelector('#net'); if (n) n.classList.toggle('hidden', navigator.onLine); }
  window.addEventListener('online', () => { updateNet(); flushOutbox(true); });
  window.addEventListener('offline', updateNet);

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
      x.classList.toggle('on', r === route || (r === 'brands' && ['brand', 'train', 'model', 'brands', 'search'].includes(route)) || (r === 'mechanisms' && route === 'mechanism'));
    });
    root.querySelectorAll('.drawer a[data-m]').forEach(x => x.classList.toggle('on', x.dataset.m === route));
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
    const i = T.info || { storeId: S.me.id, cityId: S.me.cityId, name: '', joinDate: '', employeeId: '' };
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




  // ---------------- HELP ----------------
  function pageHelp(page) {
    const cats = [...new Set(S.resources.map(r => r.category))];
    page.innerHTML = `<div class="wrap"><div class="page-h" style="padding-top:20px"><div><h1 class="section-title">Help</h1><p class="section-sub">Guides and answers for using the Training Hub.</p></div></div>
      <div class="grid-2"><div>${cats.map(c => `<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>${esc(c)}</h3></div><div style="padding:4px 20px 8px">${S.resources.filter(r => r.category === c).map(r => `<details class="faq"><summary style="cursor:pointer;font-weight:600">${esc(r.title)}</summary><p>${esc(r.body)}</p></details>`).join('')}</div></div>`).join('') || '<div class="card"><div class="empty">No help articles yet.</div></div>'}</div>
      <div><div class="card pad"><h3 style="font-size:18px">Your store</h3><div class="spec" style="margin-top:8px"><div class="r">${ic('store')}<b>Store</b><span>${esc(S.me.name)} ${S.me.code ? '(' + esc(S.me.code) + ')' : ''}</span></div>${S.me.cityName ? `<div class="r">${ic('map')}<b>City</b><span>${esc(S.me.cityName)}</span></div>` : ''}${S.me.address ? `<div class="r">${ic('home')}<b>Address</b><span>${esc(S.me.address)}</span></div>` : ''}${S.me.manager ? `<div class="r">${ic('user')}<b>Manager</b><span>${esc(S.me.manager)}</span></div>` : ''}</div>
      <p class="muted" style="font-size:13.5px;margin-top:12px">Forgot the store password? Use <a href="#/profile">Store Profile → Request password reset</a>. Your admin approves it and sends a secure reset link.</p></div></div></div></div>`;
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
      try { await api(`todos/${t.id}/done`, { body: { done: !t.done, by: '' } }); toast(t.done ? 'Task reopened' : 'Task done'); pageTodo(page); }
      catch (ex) { toast(ex.message, 'error'); }
    });
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Delete this task?', { danger: true, ok: 'Delete' }))) return; await api('todos/' + b.dataset.del, { method: 'DELETE' }).catch(ex => toast(ex.message, 'error')); pageTodo(page); });
    page.querySelector('#add').onclick = () => {
      const m = modal({ title: 'Add task', body: `<div class="field"><label for="tt">Task *</label><input class="input" id="tt" maxlength="160"></div><div class="field"><label for="tdd">Details</label><textarea class="textarea" id="tdd" rows="2"></textarea></div><div class="form-grid"><div class="field"><label for="tdu">Due date</label><input class="input" type="date" id="tdu" min="${today}"></div><div class="field"><label for="tp">Priority</label><select class="select" id="tp"><option value="normal">Normal</option><option value="high">High</option></select></div></div><div class="err modal-err"></div>`, foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Add task</button>' });
      m.q('#sv').onclick = async () => {
        try { await api('todos', { body: { title: m.q('#tt').value, details: m.q('#tdd').value, dueDate: m.q('#tdu').value, priority: m.q('#tp').value, by: '' } }); m.close(); toast('Task added'); pageTodo(page); }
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
      <div class="card pad" style="margin-top:16px"><h3 style="font-size:18px">Manager access</h3><p class="muted" style="margin:6px 0 12px">${me.unlocked ? 'Manager access is unlocked on this device. It locks automatically after 30 minutes.' : 'Employee Management and Test / Assessment need the manager PIN.'}</p>${me.unlocked ? `<button class="btn ghost" id="lk">${ic('lock')} Lock now</button>` : ''}</div></div>`;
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
