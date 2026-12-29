/* Management Dashboard – centralized store monitoring */
(function () {
  const { ic, esc, api, toast, modal, fmtDate, monthLabel, monthShort, curMonth, scoreCls, watchArt, reportViewer, barChart, initials } = UI;
  const { tile, DECO } = Dash;
  const has = (S, m) => S.me.access && S.me.access.modules.includes(m);
  const storeOf = (S, id) => S.stores.find(s => s.id === id);
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const repIcon = r => r.type === 'mystery' ? ['red', 'clip'] : ['blue', 'file'];
  const MOD_PAGE = { stores: 'stores', training: 'training', 'reports-training': 'reports_training', 'reports-mystery': 'reports_mystery', notify: 'notify', updates: 'updates', help: 'help' , assessments: 'assessments', employees: 'assessments', transfers: 'assessments', todos: 'notify' };

  function openReport(D, id) {
    const S = D.S;
    const r = S.reports.find(x => x.id === id);
    if (!r) return;
    reportViewer(r, storeOf(S, r.storeId), S.files[r.fileId], {
      onOpen: () => { if (!r.viewed) { r.viewed = true; api(`reports/${r.id}/viewed`, { body: {} }).then(() => { D.drawNav(); const el = document.querySelector(`[data-rid="${r.id}"] .badge`); if (el) { el.className = 'badge viewed'; el.textContent = 'Viewed'; } }).catch(() => {}); } }
    });
  }
  function reportRows(S, list) {
    return list.map(r => { const [c, i] = repIcon(r); return `<div class="rrow" data-rid="${r.id}"><div class="ic ${c}">${ic(i)}</div><div class="st">${esc(storeOf(S, r.storeId)?.name || '—')}</div><div class="ti">${esc(r.title)}</div><div class="dt">${fmtDate(r.createdAt)}</div><span class="badge ${r.viewed ? 'viewed' : 'new'}">${r.viewed ? 'Viewed' : 'New'}</span>${ic('right')}</div>`; }).join('');
  }
  function bindRows(page, D) { page.querySelectorAll('[data-rid]').forEach(el => el.onclick = () => openReport(D, el.dataset.rid)); }

  // ---------- Dashboard ----------
  function dashboard(page, _, D) {
    const S = D.S;
    const m = curMonth();
    const tr = S.reports.filter(r => r.type === 'training'), ms = S.reports.filter(r => r.type === 'mystery');
    const pend = l => l.filter(r => !r.viewed).length;
    const name = S.me.name.split(/[\s–-]/)[0] || S.me.name;
    const latestUpdates = S.updates.length;
    page.innerHTML = `
      <section class="dhero">${watchArt({ look: { case: 'steel', dial: '#1f3f7a', strap: 'bracelet' } }, 'Seiko')}<div class="in"><h1>${UI.greeting()},<br>${esc(name)}</h1><p>Here's an overview of training activities across all stores.</p></div><div class="slogan">STRONGER<br>STORES<br>STRONGER<br><i></i>BRAND</div></section>
      <div class="tiles t4">
        ${has(S, 'stores') ? tile({ href: '#/stores', color: 'blue', icon: 'store', title: 'Store Management', desc: 'View all stores, store profiles and overall performance', stats: [{ v: S.stores.length, l: 'Total Stores' }], art: DECO.store }) : ''}
        ${has(S, 'training') ? tile({ href: '#/training', color: 'orange', icon: 'play', title: 'Product Training', desc: 'Browse watch brands, models and training videos', stats: [{ v: S.brands.length, l: 'Brands' }, { v: S.brands.reduce((t, b) => t + (b.count || 0), 0).toLocaleString('en-IN'), l: 'Watches' }], art: watchArt({ look: { case: 'steel', dial: '#1f3a72', strap: 'bracelet' } }, 'Timex') }) : ''}
        ${has(S, 'reports_training') ? tile({ href: '#/reports-training', color: 'red', icon: 'file', title: 'In-Store Training Reports', desc: 'View training reports conducted at stores', stats: [{ v: tr.filter(r => r.month === m).length, l: 'This Month' }, { v: pend(tr), l: 'Pending', alert: true }], count: pend(tr) || '', art: DECO.report('#e5383b') }) : ''}
        ${has(S, 'reports_mystery') ? tile({ href: '#/reports-mystery', color: 'green', icon: 'clip', title: 'Mystery Shopping Reports', desc: 'View mystery shopping reports and store scores', stats: [{ v: ms.filter(r => r.month === m).length, l: 'This Month' }, { v: pend(ms), l: 'Pending', alert: true }], count: pend(ms) || '', art: DECO.clip }) : ''}
      </div>
      <div class="tiles t3" style="margin-top:14px">
        ${has(S, 'notify') ? tile({ href: '#/notify', color: 'purple', icon: 'send', title: 'Send Notification', desc: 'Send updates and messages to all stores instantly', art: DECO.phone, short: true }) : ''}
        ${has(S, 'updates') ? tile({ href: '#/updates', color: 'teal', tint: 'sky', icon: 'file', title: 'View Product Updates', desc: 'New product launches, brand updates and materials', art: watchArt({ look: { case: 'steel', dial: '#111', strap: 'bracelet', chrono: true } }, 'Tissot'), short: true, stats: latestUpdates ? [] : [] }) : ''}
        ${has(S, 'help') ? tile({ href: '#/help', color: 'navy', tint: 'gray', icon: 'book', title: 'Help &amp; Resources', desc: 'User guides, FAQs and support materials', art: DECO.books, short: true }) : ''}
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-h"><h3>Latest Store Reports &amp; Updates</h3><a href="#/${has(S, 'reports_mystery') && !has(S, 'reports_training') ? 'reports-mystery' : 'reports-training'}" style="font-size:14.5px">View All</a></div>
        <div class="rlist" style="padding:6px 18px 10px">${reportRows(S, S.reports.slice(0, 6)) || '<div class="empty">No reports yet</div>'}</div>
      </div>`;
    bindRows(page, D);
  }

  // ---------- Stores ----------
  function stores(page, parts, D) {
    if (parts[0]) return storeDetail(page, parts[0], D);
    const S = D.S, m = curMonth();
    const latestScore = sid => { const r = S.reports.filter(x => x.storeId === sid && x.type === 'mystery').sort((a, b) => b.month.localeCompare(a.month))[0]; return r ? r.score : null; };
    const completion = sid => Object.values((S.progress[sid] || {}).models || {}).filter(v => v >= 90).length;
    const msThis = S.reports.filter(r => r.type === 'mystery' && r.month === m).map(r => r.score).filter(x => x != null);
    page.innerHTML = `<div class="page-h"><div><h1>Stores &amp; Reports</h1><p>Select a store to view its monthly reports and progress.</p></div>${has(S, 'manage_stores') ? `<div class="acts"><button class="btn" id="addst">${ic('plus')} Add store</button></div>` : ''}</div>
      <div class="kpis"><div class="kpi"><small>Total stores</small><b>${S.stores.length}</b></div><div class="kpi"><small>Active stores</small><b>${S.stores.filter(s => s.active).length}</b></div><div class="kpi"><small>Avg. mystery score (${monthShort(m)})</small><b class="score ${msThis.length ? scoreCls(avg(msThis)) : ''}">${msThis.length ? avg(msThis) + '%' : '—'}</b></div><div class="kpi"><small>Watches trained (all stores)</small><b>${S.stores.reduce((t, s) => t + completion(s.id), 0)}</b></div></div>
      <div class="card" style="margin-top:16px"><div class="filters"><label class="search"><span class="sr">Search stores</span>${ic('search')}<input class="input" id="q" placeholder="Search store name, code or manager…"></label><select class="select" id="sort"><option value="name">Sort: Name</option><option value="score">Sort: Mystery score</option><option value="training">Sort: Watches trained</option><option value="new">Sort: New reports</option></select></div>
      <div style="padding:16px"><div class="store-grid" id="sg"></div></div></div>`;
    const draw = () => {
      const q = page.querySelector('#q').value.toLowerCase(), sort = page.querySelector('#sort').value;
      let list = S.stores.filter(s => (s.name + ' ' + (s.code || '') + ' ' + (s.manager || '')).toLowerCase().includes(q)).map(s => ({ s, score: latestScore(s.id), comp: completion(s.id), nw: S.reports.filter(r => r.storeId === s.id && !r.viewed).length, total: S.reports.filter(r => r.storeId === s.id).length }));
      list.sort((a, b) => sort === 'score' ? (b.score ?? -1) - (a.score ?? -1) : sort === 'training' ? b.comp - a.comp : sort === 'new' ? b.nw - a.nw : a.s.name.localeCompare(b.s.name));
      page.querySelector('#sg').innerHTML = list.map(({ s, score, comp, nw, total }) => `<a class="card store-card" href="#/stores/${s.id}" style="color:inherit"><div class="top"><div class="avatar" style="background:var(--navy-700);border-radius:12px">${ic('store')}</div><div style="flex:1;min-width:0"><h4>${esc(s.name)}</h4><small class="muted">${esc([s.code, s.city].filter(Boolean).join(' · '))}${s.manager ? ' · ' + esc(s.manager) : ''}</small></div>${nw ? `<span class="badge new">${nw} new</span>` : ''}${s.active ? '' : '<span class="badge gray">Inactive</span>'}</div>
        <div class="meta"><div><b class="score ${score != null ? scoreCls(score) : ''}">${score != null ? score + '%' : '—'}</b><small>Mystery score</small></div><div><b>${comp}</b><small>Watches trained</small></div><div><b>${total}</b><small>Reports</small></div></div></a>`).join('') || `<div class="empty" style="grid-column:1/-1">${ic('store')}No stores found</div>`;
    };
    page.querySelector('#q').oninput = draw; page.querySelector('#sort').onchange = draw;
    const addst = page.querySelector('#addst'); if (addst) addst.onclick = () => Forms.storeForm(D);
    draw();
  }
  function storeDetail(page, id, D) {
    const S = D.S, s = storeOf(S, id);
    if (!s) { location.hash = '#/stores'; return; }
    const reps = S.reports.filter(r => r.storeId === id).sort((a, b) => b.month.localeCompare(a.month) || b.createdAt.localeCompare(a.createdAt));
    const months = [];
    for (let i = 5; i >= 0; i--) months.push(curMonth(-i));
    const chartRows = months.map(mo => {
      const t = reps.find(r => r.month === mo && r.type === 'training'), y = reps.find(r => r.month === mo && r.type === 'mystery');
      return { label: monthShort(mo), a: t ? t.score : null, b: y ? y.score : null };
    });
    const p = (S.progress[id] || {}).models || {};
    const doneN = Object.values(p).filter(v => v >= 90).length, progN = Object.values(p).filter(v => v > 0 && v < 90).length;
    const years = [...new Set(reps.map(r => r.month.slice(0, 4)))];
    let year = years[0] || String(new Date().getFullYear()), typeF = 'all';
    page.innerHTML = `<div class="crumbs"><a class="back" href="#/stores">${ic('left')}</a><a href="#/stores">Stores &amp; Reports</a> / <span>${esc(s.name)}</span></div>
      <div class="page-h" style="padding-top:6px"><div><h1>${esc(s.name)}</h1><p>${esc([s.code, [s.address, s.city, s.state, s.pincode].filter(Boolean).join(', '), s.manager && 'Manager: ' + s.manager, s.phone].filter(Boolean).join(' · '))}</p></div><div class="acts">${s.mapUrl ? `<a class="btn ghost" href="${esc(s.mapUrl)}" target="_blank" rel="noopener">${ic('external')} Map</a>` : ''}${has(S, 'manage_stores') ? `<button class="btn ghost" id="edst">${ic('edit')} Edit store</button>` : ''}${has(S, 'notify') ? `<a class="btn ghost" href="#/notify/${s.id}">${ic('send')} Message store</a>` : ''}</div></div>
      <div class="grid-2">
        <div class="card"><div class="card-h"><h3>Score trend – last 6 months</h3><div class="legend"><span><i style="background:var(--blue)"></i>Training</span><span><i style="background:var(--green)"></i>Mystery</span></div></div><div style="padding:10px 20px 18px">${barChart(chartRows)}</div></div>
        <div class="card"><div class="card-h"><h3>Training &amp; assessments</h3>${has(S, 'assessments') ? `<a href="#/assessments" style="font-size:14px">All results</a>` : ''}</div><div style="padding:8px 20px 16px"><div class="kv" style="grid-template-columns:repeat(3,1fr)"><div><small>Watches trained</small><b>${doneN}</b></div><div><small>In progress</small><b>${progN}</b></div><div><small>Employees</small><b id="ecount">—</b></div></div><div id="asl" style="margin-top:12px"></div></div></div>
      </div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h3>Monthly reports</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><select class="select" id="yr" style="height:38px;width:auto">${(years.length ? years : [year]).map(y => `<option>${y}</option>`).join('')}</select><select class="select" id="tf" style="height:38px;width:auto"><option value="all">All reports</option>${has(S, 'reports_training') ? '<option value="training">In-Store Training</option>' : ''}${has(S, 'reports_mystery') ? '<option value="mystery">Mystery Shopping</option>' : ''}</select></div></div><div style="padding:16px" id="mb"></div></div>`;
    const draw = () => {
      const list = reps.filter(r => r.month.startsWith(year) && (typeF === 'all' || r.type === typeF));
      const ms = [...new Set(list.map(r => r.month))];
      page.querySelector('#mb').innerHTML = ms.map(mo => `<div class="month-block"><div class="mh"><span>${monthLabel(mo)}</span><span class="badge gray">${list.filter(r => r.month === mo).length} report(s)</span></div><div style="padding:0 12px">${reportRows(S, list.filter(r => r.month === mo))}</div></div>`).join('') || `<div class="empty">${ic('file')}No reports for this period.</div>`;
      bindRows(page, D);
    };
    const edst = page.querySelector('#edst'); if (edst) edst.onclick = () => Forms.storeForm(D, s);
    if (has(S, 'assessments')) {
      api('employees?store=' + id + '&status=active').then(l => { const el = page.querySelector('#ecount'); if (el) el.textContent = l.length; }).catch(() => {});
      api('assessments?limit=6&store=' + id).then(r => { const el = page.querySelector('#asl'); if (!el) return; el.innerHTML = `<p class="muted" style="font-size:13px;margin-bottom:6px">Latest tests${r.avg != null ? ' · average ' + r.avg + '%' : ''}</p>` + (r.items.map(a => `<div class="tp" style="margin-top:6px"><div class="row"><span>${esc(a.employeeName)} · ${esc(a.categoryTitle)}</span><b class="score ${scoreCls(a.score)}">${a.correct}/${a.total}</b></div></div>`).join('') || '<p class="muted">No tests taken yet.</p>'); }).catch(() => {});
    }
    page.querySelector('#yr').onchange = e => { year = e.target.value; draw(); };
    page.querySelector('#tf').onchange = e => { typeF = e.target.value; draw(); };
    draw();
  }

  // ---------- Reports ----------
  function reportsPage(type) {
    return (page, _, D) => {
      const S = D.S;
      const all = S.reports.filter(r => r.type === type);
      const months = [...new Set(all.map(r => r.month))].sort().reverse();
      const title = type === 'mystery' ? 'Mystery Shopping Reports' : 'In-Store Training Reports';
      const canAdd = type === 'mystery' && has(S, 'upload_reports');
      page.innerHTML = `<div class="page-h"><div><h1>${title}</h1><p>${type === 'mystery' ? 'Mystery shopping reports and store scores, month-wise.' : 'Training sessions conducted at stores, month-wise.'}</p></div>${canAdd ? `<div class="acts"><button class="btn" id="addms">${ic('plus')} Add mystery shopping report</button></div>` : ''}</div>
        <div class="card"><div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search store or report…"></label>
        <select class="select" id="st"><option value="">All stores</option>${S.stores.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
        <select class="select" id="mo"><option value="">All months</option>${months.map(m => `<option value="${m}">${monthLabel(m)}</option>`).join('')}</select>
        <select class="select" id="vs"><option value="">All statuses</option><option value="new">New</option><option value="viewed">Viewed</option></select></div>
        <div class="table-wrap"><table class="t"><thead><tr><th>Store</th><th>Report</th><th>Month</th><th>Score</th><th>Uploaded</th><th>Status</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
      const draw = () => {
        const q = page.querySelector('#q').value.toLowerCase(), st = page.querySelector('#st').value, mo = page.querySelector('#mo').value, vs = page.querySelector('#vs').value;
        const list = all.filter(r => (!st || r.storeId === st) && (!mo || r.month === mo) && (!vs || (vs === 'new' ? !r.viewed : r.viewed)) && (!q || ((storeOf(S, r.storeId)?.name || '') + ' ' + r.title).toLowerCase().includes(q)));
        page.querySelector('#tb').innerHTML = list.map(r => `<tr class="click" data-rid="${r.id}"><td><b>${esc(storeOf(S, r.storeId)?.name || '—')}</b></td><td>${esc(r.title)}</td><td>${monthLabel(r.month)}</td><td>${r.score != null && r.score !== '' ? `<span class="score ${scoreCls(r.score)}">${r.score}%</span>` : '—'}</td><td class="muted">${fmtDate(r.createdAt)}</td><td><span class="badge ${r.viewed ? 'viewed' : 'new'}">${r.viewed ? 'Viewed' : 'New'}</span></td><td>${canAdd ? `<button class="btn sm ghost" data-edr="${r.id}" aria-label="Edit report">${ic('edit')}</button>` : ic('right')}</td></tr>`).join('') || `<tr><td colspan="7"><div class="empty">No reports match the filters.</div></td></tr>`;
        bindRows(page, D);
        page.querySelectorAll('[data-edr]').forEach(b => b.onclick = e => { e.stopPropagation(); Forms.mysteryForm(D, S.reports.find(x => x.id === b.dataset.edr)); });
      };
      const addms = page.querySelector('#addms'); if (addms) addms.onclick = () => Forms.mysteryForm(D, null, page.querySelector('#st').value);
      page.querySelectorAll('#q,#st,#mo,#vs').forEach(el => (el.oninput = el.onchange = draw));
      draw();
    };
  }

  // ---------- Products & Training (catalogue, add/edit watches, YouTube training) ----------
  async function featuresView(page) {
    page.innerHTML = '<div class="loading-box"><span class="spin"></span>Loading…</div>';
    const list = await api('features');
    page.innerHTML = `<div class="page-h"><div><h1>Features &amp; Benefits</h1><p>The library sales staff use in the Store App. Admin manages the content.</p></div></div><div class="card"><div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search features…"></label></div><div id="fl" style="padding:14px 16px"></div></div>`;
    const draw = () => { const q = page.querySelector('#q').value.toLowerCase(); page.querySelector('#fl').innerHTML = `<div class="fb-grid">${list.filter(f => (f.name + ' ' + f.benefit + ' ' + f.group).toLowerCase().includes(q)).map(f => `<article class="fb-card"><small class="muted">${esc(f.group)}</small><h4>${esc(f.name)}</h4><p class="ex">${esc(f.explanation)}</p><div class="fb-row"><span class="lbl green">Customer benefit</span><p>${esc(f.benefit)}</p></div><div class="fb-row"><span class="lbl blue">How to explain it</span><p class="say">${esc(f.selling)}</p></div></article>`).join('')}</div>`; };
    page.querySelector('#q').oninput = draw; draw();
  }
  async function modelPreview(S, id, D) {
    let m; try { m = await api('catalog/' + id); } catch (ex) { return UI.toast(ex.message, 'error'); }
    const b = S.brands.find(x => x.id === m.brandId) || { name: m.brandName };
    const sp = m.specs || {};
    const notDone = S.stores.filter(s => !(((S.progress[s.id] || {}).models || {})[m.id] >= 90));
    const yt = UI.youTubeId(m.videoUrl);
    const media = m.videoFileId ? `<video controls playsinline src="/api/files/${m.videoFileId}" style="width:100%;border-radius:12px;background:#000;aspect-ratio:16/9"></video>`
      : yt ? `<div class="player" style="aspect-ratio:16/9"><iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0" title="Training video" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
      : `<div style="height:260px;background:var(--bg-2);border-radius:12px;padding:12px">${watchArt(m, b.name)}</div>`;
    const can = D && has(S, 'manage_products');
    const pm = modal({
      title: m.name, size: 'wide',
      body: `<div class="grid-2 eq"><div>${media}${!yt && !m.videoFileId ? `<p class="help" style="margin-top:8px">${m.videoUrl ? 'Video link: ' + esc(m.videoUrl) : 'No training video yet – stores see the smart presentation.'}</p>` : ''}<p style="margin-top:14px;color:var(--text-2)">${esc(m.overview)}</p>
        <div class="spec" style="margin-top:10px">${Object.entries({ Reference: m.ref, ...sp, MRP: UI.inr(m.price) }).filter(([, v]) => v).map(([k, v]) => `<div class="r">${ic('check')}<b>${k}</b><span>${esc(v)}</span></div>`).join('')}</div></div>
        <div><h4 style="margin-bottom:10px">Key Highlights</h4><div class="hl-list">${((m.highlights || []).length ? m.highlights : (m.features || []).slice(0, 5).map(f => ({ icon: 'star', title: f.name, desc: f.benefit }))).map(h => `<div class="hl"><div class="ic">${ic(h.icon || 'star')}</div><div><b>${esc(h.title)}</b><p>${esc(h.desc)}</p></div></div>`).join('') || '<p class="muted">No highlights yet.</p>'}</div>
        <h4 style="margin:16px 0 8px">Stores yet to complete (${notDone.length})</h4><div style="display:flex;flex-wrap:wrap;gap:6px">${notDone.map(s => `<span class="badge gray">${esc(s.name)}</span>`).join('') || '<span class="badge viewed">All stores completed</span>'}</div></div></div>`,
      foot: can ? `<button class="btn ghost" data-close>Close</button><button class="btn ghost" id="pv">${ic('video')} ${yt || m.videoFileId ? 'Change video' : 'Add YouTube video'}</button><button class="btn" id="pe">${ic('edit')} Edit watch</button>` : ''
    });
    if (can) { pm.q('#pe').onclick = () => { pm.close(); Forms.modelForm(D, m); }; pm.q('#pv').onclick = () => { pm.close(); Forms.modelForm(D, m, null, 0, { focus: '#vl' }); }; }
  }

  // ---------- Notifications ----------
  function notify(page, parts, D) {
    const S = D.S;
    const pre = parts[0];
    const sent = S.notifications.filter(n => n.createdBy === S.me.id);
    page.innerHTML = `<div class="page-h"><div><h1>Send Notification</h1><p>Send updates and messages to stores instantly. Stores see them in the Store App.</p></div></div>
      <div class="grid-2"><div class="card pad"><form id="nf">
        <div class="field"><label>Send to</label><select class="select" id="to"><option value="all">All my stores (${S.stores.length})</option><option value="pick" ${pre ? 'selected' : ''}>Selected stores…</option></select></div>
        <div class="field ${pre ? '' : 'hidden'}" id="pickw"><label>Stores</label><div class="store-pick">${S.stores.map(s => `<label class="check"><input type="checkbox" value="${s.id}" ${s.id === pre ? 'checked' : ''}>${esc(s.name)}</label>`).join('')}</div></div>
        <div class="field"><label>Title</label><input class="input" id="ti" maxlength="120" placeholder="e.g. Complete Q Timex training this week"></div>
        <div class="field"><label>Message</label><textarea class="textarea" id="ms" maxlength="1000" placeholder="Write your message to the store teams…"></textarea></div>
        <div class="err" id="ne"></div><button class="btn">${ic('send')} Send notification</button></form></div>
      <div class="card"><div class="card-h"><h3>Sent by you</h3><span class="badge gray">${sent.length}</span></div><div>${sent.map(n => `<div class="upd"><div class="ic purple">${ic('send')}</div><div style="flex:1;min-width:0"><b style="font-size:14.5px">${esc(n.title)}</b><p class="muted" style="font-size:13.5px">${esc(n.message)}</p><small class="muted">${fmtDate(n.createdAt)} · ${n.storeIds === 'all' ? 'All stores' : n.storeIds.length + ' store(s)'} · read by ${n.readCount}</small></div><button class="icon-btn" data-del="${n.id}" aria-label="Delete">${ic('trash')}</button></div>`).join('') || '<div class="empty">Nothing sent yet</div>'}</div></div></div>`;
    page.querySelector('#to').onchange = e => page.querySelector('#pickw').classList.toggle('hidden', e.target.value !== 'pick');
    page.querySelector('#nf').onsubmit = async e => {
      e.preventDefault();
      const to = page.querySelector('#to').value;
      const ids = [...page.querySelectorAll('.store-pick input:checked')].map(x => x.value);
      try {
        await api('notifications', { body: { audience: 'stores', storeIds: to === 'all' ? 'all' : ids, title: page.querySelector('#ti').value, message: page.querySelector('#ms').value } });
        toast('Notification sent'); await D.redraw();
      } catch (ex) { page.querySelector('#ne').textContent = ex.message; }
    };
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (await UI.confirmBox('Delete this notification? Stores will no longer see it.', { danger: true, ok: 'Delete' })) { await api('notifications/' + b.dataset.del, { method: 'DELETE' }); toast('Deleted'); D.redraw(); } });
  }

  // ---------- Updates / Help ----------
  function updates(page, _, D) {
    const S = D.S;
    const meta = { launch: ['orange', 'star', 'New launch'], brand: ['blue', 'tag', 'Brand update'], material: ['purple', 'book', 'Training material'] };
    page.innerHTML = `<div class="page-h"><div><h1>Product Updates</h1><p>New product launches, brand updates and training materials.</p></div></div>
      <div class="card">${S.updates.map(u => { const [c, i, l] = meta[u.kind] || ['navy', 'box', 'Update']; const b = S.brands.find(x => x.id === u.brandId); const f = u.fileId && S.files[u.fileId]; return `<div class="upd"><div class="ic ${c}">${ic(i)}</div><div style="flex:1;min-width:0"><small class="muted">${l}${b ? ' · ' + esc(b.name) : ''} · ${fmtDate(u.createdAt, false)}</small><b style="display:block">${esc(u.title)}</b><p class="muted" style="font-size:14px">${esc(u.body)}</p>${f ? `<a class="btn sm ghost" style="margin-top:8px" href="/api/files/${f.id}" target="_blank" rel="noopener">${ic('file')} ${esc(f.name)}</a>` : ''}</div></div>`; }).join('') || '<div class="empty">No updates yet</div>'}</div>`;
  }
  function help(page, _, D) {
    const S = D.S;
    const cats = [...new Set(S.resources.map(r => r.category))];
    page.innerHTML = `<div class="page-h"><div><h1>Help &amp; Resources</h1><p>User guides, FAQs and support materials.</p></div></div>
      <div class="grid-2 eq">${cats.map(c => `<div class="card"><div class="card-h"><h3>${esc(c)}</h3></div><div style="padding:4px 20px 8px">${S.resources.filter(r => r.category === c).map(r => `<details class="faq"><summary style="cursor:pointer;font-weight:600">${esc(r.title)}</summary><p>${esc(r.body)}</p></details>`).join('')}</div></div>`).join('') || '<div class="card"><div class="empty">No resources yet</div></div>'}
      <div class="card pad"><h3 style="font-size:18px">Your access</h3><p class="muted" style="margin-top:6px;font-size:14px">Access is assigned by the Admin. Contact your administrator to change it.</p><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px">${S.me.access.modules.map(m => `<span class="badge blue">${esc(MOD_LABEL[m] || m)}</span>`).join('')}</div><p style="margin-top:12px;font-size:14px"><b>Stores:</b> ${S.me.access.stores === 'all' ? 'All stores' : S.stores.map(s => esc(s.name)).join(', ')}</p></div></div>`;
  }
  const MOD_LABEL = { stores: 'Stores & Reports', training: 'Product Training', reports_training: 'In-Store Training Reports', reports_mystery: 'Mystery Shopping Reports', notify: 'Send Notification', updates: 'Product Updates', help: 'Help & Resources', manage_stores: 'Add & edit stores', manage_products: 'Add & edit products / training', upload_reports: 'Add & edit reports (mystery shopping import)' };

  Dash.start({
    portal: 'management', label: 'MANAGEMENT', loginTitle: 'Management Login', loginSub: 'Centralized view of training across all stores.', loginFoot: 'Authorized management access only',
    lead: 'Monitor store-wise, month-wise training and mystery shopping reports, track progress and keep every location on brand.',
    searchPlaceholder: 'Search stores, brands, models, reports...',
    userSub: S => S.me.title || 'Brand Owner View',
    userBtn: () => 'Management',
    bellCount: S => S.notifications.filter(n => n.audience === 'management' && !n.read).length + S.reports.filter(r => !r.viewed).length,
    openReport,
    allowed: (S, key) => (key === 'training' || key === 'features' || key === 'preview' || key === 'mechanisms') ? (has(S, 'training') || has(S, 'manage_products')) : key === 'stores' ? (has(S, 'stores') || has(S, 'manage_stores')) : (!MOD_PAGE[key] || has(S, MOD_PAGE[key])),
    nav: S => [
      { r: 'dashboard', i: 'home', l: 'Dashboard' },
      (has(S, 'stores') || has(S, 'manage_stores')) && { r: 'stores', i: 'store', l: 'Stores &amp; Reports' },
      (has(S, 'training') || has(S, 'manage_products')) && { r: 'training', i: 'watch', l: has(S, 'manage_products') ? 'Products &amp; Training' : 'Product Training' },
      has(S, 'reports_training') && { r: 'reports-training', i: 'file', l: 'In-Store Training<br>Reports', badge: S.reports.filter(r => r.type === 'training' && !r.viewed).length || '' },
      has(S, 'reports_mystery') && { r: 'reports-mystery', i: 'clip', l: 'Mystery Shopping<br>Reports', badge: S.reports.filter(r => r.type === 'mystery' && !r.viewed).length || '' },
      has(S, 'assessments') && { r: 'assessments', i: 'clip', l: 'Assessment Reports' },
      has(S, 'assessments') && { r: 'employees', i: 'users', l: 'Employees' },
      has(S, 'assessments') && { r: 'transfers', i: 'swap', l: 'Transfers' },
      (has(S, 'training') || has(S, 'manage_products')) && { r: 'features', i: 'book', l: 'Features &amp; Benefits' },
      (has(S, 'training') || has(S, 'manage_products')) && { r: 'mechanisms', i: 'gear', l: 'Mechanisms' },
      has(S, 'notify') && { r: 'notify', i: 'send', l: 'Send Notification' },
      has(S, 'notify') && { r: 'todos', i: 'checkc', l: 'To-Do Tasks' },
      has(S, 'updates') && { r: 'updates', i: 'box', l: 'Product Updates' },
      has(S, 'help') && { r: 'help', i: 'book', l: 'Help &amp; Resources' }
    ].filter(Boolean),
    searchIndex: S => [
      ...(has(S, 'stores') ? S.stores.map(s => ({ g: 'Stores', label: s.name, sub: s.code, href: '#/stores/' + s.id, icon: 'store' })) : []),
      ...S.brands.map(b => ({ g: 'Brands', label: b.name, sub: (b.count || 0).toLocaleString('en-IN') + ' watches', href: '#/training/' + b.id, icon: 'watch' })),
      ...S.models.map(m => ({ g: 'Models', label: m.name, sub: m.ref, href: '#', icon: 'watch', action: D => modelPreview(S, m.id, D) })),
      ...S.reports.map(r => ({ g: 'Reports', label: (storeOf(S, r.storeId)?.name || '') + ' – ' + r.title, sub: monthLabel(r.month), href: '#', icon: r.type === 'mystery' ? 'clip' : 'file', action: D => openReport(D, r.id) }))
    ],
    pages: { dashboard, stores, training: Hub.catalogue, mechanisms: Hub.mechanisms, todos: Hub.todos, assessments: Hub.assessments, employees: Hub.employees, transfers: Hub.transfers, features: featuresView, preview: (page, parts, D) => { location.hash = '#/training'; modelPreview(D.S, parts[0], D); }, 'reports-training': reportsPage('training'), 'reports-mystery': reportsPage('mystery'), notify, updates, help }
  });
})();
