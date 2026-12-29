/* Shared dashboard shell for Management and Admin portals */
(function () {
  const { ic, esc, api, toast, modal, fmtDate, initials, watchArt } = UI;

  function start(cfg) {
    const root = document.getElementById('root');
    const D = { S: null, cfg, refresh, render: null, go: h => { location.hash = h; } };
    UI.setUnauthorized(() => { if (D.S) { D.S = null; login(); } });

    async function refresh() { D.S = await api('bootstrap', { noAuthRedirect: true }); return D.S; }

    function login() {
      root.innerHTML = `
      <main class="login">
        <section class="login-hero">
          ${UI.logo('lg')}
          <h1>Training Hub</h1>
          <div class="tag">${esc(cfg.label)}</div>
          <p class="lead">${esc(cfg.lead)}</p>
        </section>
        <section class="login-card">
          <h2>${esc(cfg.loginTitle)}</h2>
          <p class="sub">${esc(cfg.loginSub)}</p>
          <form id="lf" novalidate>
            <div class="field"><label for="lu">Username</label><input class="input" id="lu" autocomplete="username" placeholder="Enter username" required></div>
            <div class="field"><label for="lp">Password</label><div class="input-wrap"><input class="input" id="lp" type="password" placeholder="Enter password" autocomplete="current-password" required><button type="button" class="icon-btn" id="eye" aria-label="Show password">${ic('eye')}</button></div></div>
            <div class="err" id="le" role="alert"></div>
            <button class="btn lg" id="lb">Sign In</button>
          </form>
          <p class="foot">${esc(cfg.loginFoot)}</p>
          <a class="get-app" href="/install?app=${cfg.portal}"><img src="/icons/icon-192.png" alt=""><div><b>Download the app</b><small>Android · iPhone · Laptop</small></div><span class="os">${ic('download')}</span></a>
          <div class="portal-links"><a href="/">Store App</a><span class="muted">·</span>${cfg.portal === 'admin' ? '<a href="/management">Management login</a>' : '<a href="/admin">Admin login</a>'}</div>
        </section>
        <div class="login-foot">STRONGER STORES<br>STRONGER BRAND</div>
      </main>`;
      const pw = root.querySelector('#lp');
      root.querySelector('#eye').onclick = e => { const s = pw.type === 'password'; pw.type = s ? 'text' : 'password'; e.currentTarget.innerHTML = ic(s ? 'eyeoff' : 'eye'); };
      root.querySelector('#lf').onsubmit = async e => {
        e.preventDefault();
        const err = root.querySelector('#le'), btn = root.querySelector('#lb'), u = root.querySelector('#lu').value.trim();
        err.textContent = '';
        if (!u || !pw.value) return (err.textContent = 'Enter your username and password.');
        btn.disabled = true; btn.textContent = 'Signing in…';
        try { await api('auth/login', { body: { portal: cfg.portal, username: u, password: pw.value }, noAuthRedirect: true }); await boot(); }
        catch (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Sign In'; }
      };
      root.querySelector('#lu').focus();
    }

    function shell() {
      const S = D.S;
      root.innerHTML = `
      <div class="dash">
        <aside class="side" id="side">
          <a class="logo" href="#/dashboard">${UI.logo('inside')}<div><b>Training Hub</b><small>${esc(cfg.label)}</small></div></a>
          <nav id="nav" aria-label="Main"></nav>
          <div class="me"><div class="avatar">${initials(S.me.name).slice(0, 1)}</div><div><b>${esc(S.me.name)}</b><small>${esc(cfg.userSub(S))}</small></div></div>
          <button class="out" id="logout">${ic('logout')}<span>Logout</span></button>
        </aside>
        <div class="side-backdrop hidden" id="sb"></div>
        <div class="dmain">
          <header class="topbar">
            <button class="icon-btn menu-btn" id="menu" aria-label="Menu">${ic('menu')}</button>
            <div class="search" id="gs"><span class="sr">Search</span>${ic('search')}<input class="input" id="gq" placeholder="${esc(cfg.searchPlaceholder)}" autocomplete="off"><div class="search-results hidden" id="gr"></div></div>
            <div class="right">
              <div class="rel"><button class="icon-btn" id="bell" aria-label="Notifications">${ic('bell')}<span class="dot hidden" id="bdot"></span></button></div>
              <div class="rel"><button class="userbtn" id="ub"><span class="avatar">${initials(S.me.name).slice(0, 1)}</span><span>${esc(cfg.userBtn(S))}</span>${ic('down')}</button></div>
            </div>
          </header>
          <main class="content" id="page"></main>
        </div>
      </div>`;
      const side = root.querySelector('#side'), sb = root.querySelector('#sb');
      const closeSide = () => { side.classList.remove('open'); sb.classList.add('hidden'); };
      root.querySelector('#menu').onclick = () => { side.classList.add('open'); sb.classList.remove('hidden'); };
      sb.onclick = closeSide;
      side.addEventListener('click', e => { if (e.target.closest('nav a')) closeSide(); });
      root.querySelector('#logout').onclick = logout;
      root.querySelector('#bell').onclick = bellPanel;
      root.querySelector('#ub').onclick = userMenu;
      wireSearch();
      drawNav();
    }
    function drawNav() {
      const S = D.S, nav = root.querySelector('#nav');
      if (!nav) return;
      const route = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'dashboard';
      nav.innerHTML = cfg.nav(S).map(n => `<a href="#/${n.r}" class="${n.r === route || (n.match || []).includes(route) ? 'on' : ''}" title="${esc(n.l.replace(/<br>/g, ' '))}">${ic(n.i)}<span>${n.l}</span>${n.badge ? `<em class="cnt">${n.badge}</em>` : ''}</a>`).join('');
      const bc = cfg.bellCount(S);
      const d = root.querySelector('#bdot');
      d.textContent = bc; d.classList.toggle('hidden', !bc);
    }
    async function logout() {
      if (!(await UI.confirmBox('Sign out of the dashboard?', { ok: 'Logout' }))) return;
      await api('auth/logout', { body: {} }).catch(() => {});
      D.S = null; location.hash = ''; login();
    }
    function popup(host, html) {
      const ex = host.querySelector('.pop-panel');
      if (ex) { ex.remove(); return null; }
      document.querySelectorAll('.pop-panel').forEach(p => p.remove());
      const p = document.createElement('div');
      p.className = 'pop-panel'; p.innerHTML = html;
      host.appendChild(p);
      const off = ev => { if (!p.contains(ev.target) && !host.contains(ev.target)) { p.remove(); document.removeEventListener('click', off); } };
      setTimeout(() => document.addEventListener('click', off));
      return p;
    }
    function bellPanel(e) {
      e.stopPropagation();
      const S = D.S;
      const notifs = S.notifications.filter(n => cfg.portal === 'admin' || n.audience === 'management');
      const newReps = cfg.portal === 'management' ? S.reports.filter(r => !r.viewed).slice(0, 8) : [];
      const store = id => S.stores.find(s => s.id === id);
      const p = popup(e.currentTarget.parentElement, `<div class="ph">Notifications <button class="btn sm ghost" id="mra">Mark all read</button></div><div class="pl">
        ${notifs.map(n => `<div class="nitem ${n.read ? '' : 'unread'}" data-n="${n.id}"><div class="ic ${n.read ? 'navy' : 'blue'}">${ic('megaphone')}</div><div><b>${esc(n.title)}</b><p>${esc(n.message)}</p><small>${esc(n.createdByName || '')} · ${fmtDate(n.createdAt)}${n.audience === 'stores' ? ' · to stores' : ''}</small></div></div>`).join('')}
        ${newReps.map(r => `<div class="nitem unread" data-r="${r.id}"><div class="ic ${r.type === 'mystery' ? 'red' : 'blue'}">${ic(r.type === 'mystery' ? 'clip' : 'file')}</div><div><b>New report · ${esc(store(r.storeId)?.name || '')}</b><p>${esc(r.title)}</p><small>${fmtDate(r.createdAt)}</small></div></div>`).join('')}
        ${!notifs.length && !newReps.length ? '<div class="empty">You\'re all caught up</div>' : ''}</div>`);
      if (!p) return;
      p.querySelector('#mra').onclick = async () => { await api('notifications/all/read', { body: {} }); S.notifications.forEach(n => (n.read = true)); p.remove(); drawNav(); };
      p.querySelectorAll('[data-n]').forEach(el => el.onclick = async () => { const n = S.notifications.find(x => x.id === el.dataset.n); if (!n.read) { await api(`notifications/${n.id}/read`, { body: {} }); n.read = true; el.classList.remove('unread'); drawNav(); } });
      p.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { p.remove(); cfg.openReport && cfg.openReport(D, el.dataset.r); });
    }
    function userMenu(e) {
      e.stopPropagation();
      const S = D.S;
      const p = popup(e.currentTarget.parentElement, `<div class="ph"><span>${esc(S.me.name)}<br><small class="muted" style="font-weight:400">@${esc(S.me.username)} · ${esc(S.me.role)}</small></span></div><div class="pl">
        <div class="nitem" id="cp"><div class="ic navy">${ic('key')}</div><div><b>Change password</b><small>Update your login password</small></div></div>
        <div class="nitem" id="lo"><div class="ic red">${ic('logout')}</div><div><b>Logout</b><small>Sign out of this device</small></div></div></div>`);
      if (!p) return;
      p.querySelector('#lo').onclick = () => { p.remove(); logout(); };
      p.querySelector('#cp').onclick = () => { p.remove(); changePassword(); };
    }
    function changePassword() {
      const m = modal({
        title: 'Change password',
        body: `<div class="field"><label>Current password</label><input class="input" type="password" id="c1" autocomplete="current-password"></div><div class="field"><label>New password</label><input class="input" type="password" id="c2" autocomplete="new-password"><span class="help">At least 6 characters.</span></div><div class="field"><label>Confirm new password</label><input class="input" type="password" id="c3" autocomplete="new-password"></div><div class="err" id="ce"></div>`,
        foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="cs">Update password</button>'
      });
      m.q('#cs').onclick = async () => {
        const [a, b, c] = ['#c1', '#c2', '#c3'].map(s => m.q(s).value);
        if (b !== c) return (m.q('#ce').textContent = 'New passwords do not match.');
        try { await api('me/password', { body: { current: a, next: b } }); m.close(); toast('Password updated'); }
        catch (ex) { m.q('#ce').textContent = ex.message; }
      };
    }
    function wireSearch() {
      const q = root.querySelector('#gq'), box = root.querySelector('#gr');
      let items = [], act = -1;
      const draw = () => {
        const v = q.value.trim().toLowerCase();
        if (!v) { box.classList.add('hidden'); return; }
        const all = cfg.searchIndex(D.S).filter(x => (x.label + ' ' + (x.sub || '')).toLowerCase().includes(v));
        const groups = {};
        all.forEach(x => { (groups[x.g] ||= []).push(x); });
        items = [];
        box.innerHTML = Object.entries(groups).map(([g, xs]) => `<div class="sr-g">${esc(g)}</div>` + xs.slice(0, 6).map(x => { items.push(x); return `<a href="${x.href}" data-i="${items.length - 1}">${ic(x.icon || 'search')}<span>${esc(x.label)}</span><small>${esc(x.sub || '')}</small></a>`; }).join('')).join('') || '<div class="empty" style="padding:20px">No results</div>';
        box.classList.remove('hidden'); act = -1;
      };
      q.oninput = draw;
      q.onfocus = draw;
      q.onkeydown = e => {
        const links = [...box.querySelectorAll('a')];
        if (e.key === 'ArrowDown') { act = Math.min(links.length - 1, act + 1); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { act = Math.max(0, act - 1); e.preventDefault(); }
        else if (e.key === 'Enter' && links[Math.max(0, act)]) { links[Math.max(0, act)].click(); return; }
        else if (e.key === 'Escape') { box.classList.add('hidden'); q.blur(); return; }
        links.forEach((l, i) => l.classList.toggle('act', i === act));
      };
      box.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const it = items[a.dataset.i]; box.classList.add('hidden'); q.value = ''; if (it && it.action) { e.preventDefault(); it.action(D); } });
      document.addEventListener('click', e => { if (!root.querySelector('#gs')?.contains(e.target)) box.classList.add('hidden'); });
    }

    D.render = UI.router(parts => {
      if (!D.S) return;
      drawNav();
      const page = root.querySelector('#page');
      const key = parts[0] || 'dashboard';
      const fn = cfg.pages[key];
      window.scrollTo(0, 0);
      if (!fn || (cfg.allowed && !cfg.allowed(D.S, key))) { location.hash = '#/dashboard'; return; }
      fn(page, parts.slice(1), D);
    });
    D.redraw = async () => { await refresh(); drawNav(); D.render(); };
    D.drawNav = drawNav;

    async function boot() {
      try { await refresh(); } catch { return login(); }
      shell();
      if (!location.hash || location.hash === '#') location.hash = '#/dashboard'; else D.render();
    }
    boot();
    return D;
  }

  // Tile helper
  function tile({ href, color, icon, title, desc, stats = [], count, art, tint, short }) {
    return `<a class="tile tint-${tint || color} ${short ? 'short' : ''}" href="${href}" style="color:inherit">
      ${count ? `<span class="cnt">${count}</span>` : ''}
      <div class="tic ic ${color}">${ic(icon)}</div>
      <h3>${title} ${ic('right')}</h3><p>${desc}</p>
      ${stats.length ? `<div class="stats">${stats.map(s => `<div class="stat ${s.alert ? 'alert' : ''}"><b>${s.v}</b><small>${s.l}</small></div>`).join('')}</div>` : ''}
      ${art ? `<div class="art">${art}</div>` : ''}</a>`;
  }
  // Decorative illustrations for tiles
  const DECO = {
    store: `<svg class="deco" viewBox="0 0 160 120"><rect x="10" y="30" width="150" height="90" fill="#dfe7f1"/><rect x="10" y="22" width="150" height="14" fill="#25364d"/><rect x="20" y="44" width="40" height="70" fill="#f7f2e8" stroke="#b7c3d3"/><rect x="66" y="44" width="40" height="70" fill="#fbf6ea" stroke="#b7c3d3"/><rect x="112" y="44" width="40" height="70" fill="#f7f2e8" stroke="#b7c3d3"/><g fill="#c9a96a"><circle cx="30" cy="60" r="3"/><circle cx="44" cy="60" r="3"/><circle cx="80" cy="60" r="3"/><circle cx="94" cy="60" r="3"/><circle cx="124" cy="60" r="3"/><circle cx="138" cy="60" r="3"/></g><rect x="22" y="86" width="36" height="4" fill="#9aa8bb"/><rect x="68" y="86" width="36" height="4" fill="#9aa8bb"/><rect x="114" y="86" width="36" height="4" fill="#9aa8bb"/></svg>`,
    report: (c) => `<svg class="deco" viewBox="0 0 160 120"><rect x="40" y="8" width="96" height="120" rx="6" fill="#fff" stroke="${c}" stroke-opacity=".25" transform="rotate(8 88 60)"/><g transform="rotate(8 88 60)" fill="${c}" fill-opacity=".25"><rect x="54" y="26" width="60" height="5" rx="2"/><rect x="54" y="38" width="46" height="5" rx="2"/><rect x="62" y="80" width="10" height="30"/><rect x="78" y="68" width="10" height="42"/><rect x="94" y="56" width="10" height="54"/></g></svg>`,
    clip: `<svg class="deco" viewBox="0 0 160 120"><rect x="44" y="10" width="90" height="118" rx="8" fill="#fff" stroke="#9fb3c8" stroke-width="2" transform="rotate(10 90 60)"/><g transform="rotate(10 90 60)" stroke="#7a8da3" stroke-width="3" fill="none"><polyline points="58 40 63 45 72 35"/><polyline points="58 62 63 67 72 57"/><polyline points="58 84 63 89 72 79"/><line x1="80" y1="40" x2="118" y2="40"/><line x1="80" y1="62" x2="118" y2="62"/><line x1="80" y1="84" x2="118" y2="84"/></g><rect x="74" y="2" width="34" height="14" rx="4" fill="#9fb3c8" transform="rotate(10 90 60)"/></svg>`,
    phone: `<svg class="deco" viewBox="0 0 160 120"><rect x="56" y="6" width="62" height="118" rx="12" fill="#22324a" transform="rotate(14 87 65)"/><rect x="61" y="14" width="52" height="100" rx="8" fill="#3d7be0" transform="rotate(14 87 65)"/><rect x="34" y="62" width="86" height="40" rx="8" fill="#fff" stroke="#e3e8ef"/><circle cx="54" cy="82" r="11" fill="#e8453c"/><path d="M49 86h10l-1.5-2v-4a3.5 3.5 0 0 0-7 0v4z" fill="#fff"/><rect x="72" y="74" width="38" height="5" rx="2" fill="#c7d2e0"/><rect x="72" y="85" width="28" height="5" rx="2" fill="#c7d2e0"/></svg>`,
    books: `<svg class="deco" viewBox="0 0 160 120"><g><rect x="20" y="78" width="130" height="18" rx="3" fill="#5d6b7c"/><rect x="20" y="78" width="130" height="5" fill="#e8ecf1"/><rect x="28" y="58" width="122" height="20" rx="3" fill="#7a8899"/><rect x="28" y="58" width="122" height="5" fill="#f0f3f6"/><rect x="36" y="38" width="112" height="20" rx="3" fill="#4d5a6a"/><rect x="36" y="38" width="112" height="5" fill="#e8ecf1"/><rect x="20" y="96" width="130" height="20" rx="3" fill="#8794a5"/><rect x="20" y="96" width="130" height="5" fill="#f0f3f6"/></g></svg>`,
    users: `<svg class="deco" viewBox="0 0 160 120"><circle cx="70" cy="50" r="20" fill="#c9d6ea"/><rect x="38" y="76" width="64" height="44" rx="22" fill="#c9d6ea"/><circle cx="112" cy="58" r="16" fill="#dbe4f2"/><rect x="88" y="80" width="50" height="40" rx="20" fill="#dbe4f2"/></svg>`
  };

  window.Dash = { start, tile, DECO };
})();
