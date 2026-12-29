/* Training Hub pages shared by the Admin and Management dashboards:
   product catalogue, cities, employees, transfers, assessment reports, tests, features & benefits, latest additions */
(function () {
  const { ic, esc, api, toast, modal, confirmBox, fmtDate, scoreCls, watchArt, inr } = UI;
  const { save, del, errBox, uploader, modelForm, brandForm } = Forms;
  const SEG = { fashion: 'Fashion Brand', manufacturer: 'Watch Manufacturer Brand', luxury: 'Luxury Brand' };
  const isAdmin = D => D.S.me.role === 'admin';
  const MOD2PERM = { manage_products: 'products', manage_stores: 'stores', assessments: 'assessments', upload_reports: 'reports_upload', notify: 'notify' };
  const can = (D, mod) => isAdmin(D) ? !!(D.S.me.super || (D.S.perms || []).includes(MOD2PERM[mod] || mod)) : ((D.S.me.access || {}).modules || []).includes(mod);
  const brandOf = (S, id) => S.brands.find(b => b.id === id) || {};
  const cityOf = (S, id) => (S.cities || []).find(c => c.id === id) || {};
  const storeOf = (S, id) => S.stores.find(s => s.id === id) || {};
  const loading = el => { el.innerHTML = '<div class="loading-box"><span class="spin"></span>Loading…</div>'; };
  const opt = (v, l, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(l)}</option>`;
  const cityOpts = (S, sel, all = 'All cities') => `<option value="">${all}</option>` + (S.cities || []).map(c => opt(c.id, c.name, c.id === sel)).join('');
  const storeOpts = (S, city, sel, all = 'All stores') => `<option value="">${all}</option>` + S.stores.filter(s => !city || s.cityId === city).map(s => opt(s.id, s.name, s.id === sel)).join('');

  async function editModel(D, id, tab = 0, opts) {
    try { const m = await api('catalog/' + id); modelForm(D, m, null, tab, opts); }
    catch (ex) { toast(ex.message, 'error'); }
  }

  // ---------- Product catalogue (all watches, paged) ----------
  const CF = { q: '', brand: '', cat: '', video: false, stock: false, hidden: false, page: 1 };
  function catalogue(page, parts, D) {
    const S = D.S, admin = isAdmin(D), edit = can(D, 'manage_products');
    if (parts[0] && parts[0] !== CF.brand) { CF.brand = parts[0]; CF.page = 1; }
    const meta = S.catalog || {};
    page.innerHTML = `<div class="page-h"><div><h1>Product Catalogue</h1><p>All watches from justintime.in plus watches added here. Add a YouTube training video, photos, specifications and selling points to any watch.</p></div><div class="acts">${edit ? `<button class="btn ghost" id="addb">${ic('tag')} Add brand</button><button class="btn" id="add">${ic('plus')} Add watch</button>` : ''}</div></div>
      ${admin ? '<div class="card pad sync-card" id="sync"></div>' : `<p class="muted" style="margin:-6px 0 12px;font-size:13.5px">${meta.lastSync ? `Synced with justintime.in ${fmtDate(meta.lastSync)} · ${(meta.products || 0).toLocaleString('en-IN')} products` : ''}</p>`}
      <div class="card"><div class="filters">
        <label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search name, collection or model number…" value="${esc(CF.q)}"></label>
        <select class="select" id="br"><option value="">All brands (${S.brands.length})</option>${S.brands.map(b => opt(b.id, `${b.name} (${(b.count || 0).toLocaleString('en-IN')})`, b.id === CF.brand)).join('')}</select>
        <select class="select" id="ct"><option value="">All categories</option></select>
        <label class="check"><input type="checkbox" id="vd" ${CF.video ? 'checked' : ''}> Has training video</label>
        <label class="check"><input type="checkbox" id="sk" ${CF.stock ? 'checked' : ''}> In stock online</label>
        ${edit ? `<label class="check"><input type="checkbox" id="hd" ${CF.hidden ? 'checked' : ''}> Include hidden</label>` : ''}
      </div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Watch</th><th>Brand</th><th>Category</th><th>MRP</th><th>Training</th>${edit ? '<th>Visible</th><th></th>' : ''}</tr></thead><tbody id="tb"></tbody></table></div>
      <div class="pager" id="pg"></div></div>`;
    const tb = page.querySelector('#tb'), pg = page.querySelector('#pg');
    const load = async () => {
      loading(tb);
      const qs = new URLSearchParams({ page: CF.page, limit: 50 });
      if (CF.q) qs.set('q', CF.q); if (CF.brand) qs.set('brand', CF.brand); if (CF.cat) qs.set('cat', CF.cat);
      if (CF.video) qs.set('video', '1'); if (CF.stock) qs.set('stock', '1'); if (CF.hidden && edit) qs.set('all', '1');
      try {
        const r = await api('catalog?' + qs);
        const ct = page.querySelector('#ct');
        ct.innerHTML = '<option value="">All categories</option>' + Object.entries(r.facets.cat).sort((a, b) => b[1] - a[1]).map(([k, n]) => opt(k, `${k} (${n})`, k === CF.cat)).join('');
        tb.innerHTML = r.items.map(x => `<tr class="${x.active && x.listed ? '' : 'dim'}">
          <td><div class="cell-flex"><div class="thumb">${watchArt(x, brandOf(S, x.brandId).name)}</div><div><b>${esc(x.collection || x.name)}</b><small>${esc(x.collection ? x.name : '')}</small><small>${esc(x.ref)}${x.source === 'jit' ? '' : ' · <span class="badge purple" style="height:20px;font-size:11px">Added here</span>'}</small></div></div></td>
          <td>${esc(brandOf(S, x.brandId).name || '—')}</td><td>${esc(x.category || '—')}</td><td>${inr(x.price) || '—'}${x.available ? '' : '<br><small class="muted">Out of stock</small>'}</td>
          <td>${x.hasVideo ? '<span class="badge blue">Video</span>' : '<span class="badge gray">Presentation</span>'}${edit ? '' : ` <button class="btn sm ghost" data-pv="${x.id}">${ic('eye')} View</button>`}</td>
          ${edit ? `<td>${x.listed ? `<label class="switch"><input type="checkbox" data-act="${x.id}" ${x.active ? 'checked' : ''}><span></span></label>` : '<span class="badge gray" title="No longer on justintime.in">Removed</span>'}</td>
          <td><div class="row-actions"><button class="btn sm ghost" data-vid="${x.id}">${ic('video')} ${x.hasVideo ? 'Video' : 'Add video'}</button><button class="btn sm ghost" data-ed="${x.id}">${ic('edit')} Edit</button>${x.source !== 'jit' && admin ? `<button class="btn sm danger" data-del="${x.id}" aria-label="Delete">${ic('trash')}</button>` : ''}</div></td>` : ''}</tr>`).join('') || `<tr><td colspan="7"><div class="empty">${ic('search')}No watches match these filters.</div></td></tr>`;
        pg.innerHTML = `<span class="muted">${r.total.toLocaleString('en-IN')} watches · page ${r.page} of ${Math.max(1, r.pages)}</span><div><button class="btn sm ghost" id="pv" ${r.page <= 1 ? 'disabled' : ''}>${ic('left')} Previous</button> <button class="btn sm ghost" id="nx" ${r.page >= r.pages ? 'disabled' : ''}>Next ${ic('right')}</button></div>`;
        pg.querySelector('#pv').onclick = () => { CF.page--; load(); };
        pg.querySelector('#nx').onclick = () => { CF.page++; load(); };
        tb.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => { location.hash = '#/preview/' + b.dataset.pv; });
        tb.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editModel(D, b.dataset.ed));
        tb.querySelectorAll('[data-vid]').forEach(b => b.onclick = () => editModel(D, b.dataset.vid, 0, { focus: '#vl' }));
        tb.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { const x = r.items.find(i => i.id === b.dataset.del); await del(D, 'models', x, 'The watch, its photo and training video will be removed.'); });
        tb.querySelectorAll('[data-act]').forEach(c => c.onchange = async () => { try { await api('models/' + c.dataset.act, { method: 'PUT', body: { active: c.checked } }); toast(c.checked ? 'Watch visible in the Store App' : 'Watch hidden from the Store App'); } catch (ex) { toast(ex.message, 'error'); c.checked = !c.checked; } });
      } catch (ex) { tb.innerHTML = `<tr><td colspan="7"><div class="empty">${esc(ex.message)}</div></td></tr>`; }
    };
    let t;
    page.querySelector('#q').oninput = e => { CF.q = e.target.value.trim(); CF.page = 1; clearTimeout(t); t = setTimeout(load, 300); };
    page.querySelector('#br').onchange = e => { CF.brand = e.target.value; CF.cat = ''; CF.page = 1; load(); };
    page.querySelector('#ct').onchange = e => { CF.cat = e.target.value; CF.page = 1; load(); };
    page.querySelector('#vd').onchange = e => { CF.video = e.target.checked; CF.page = 1; load(); };
    page.querySelector('#sk').onchange = e => { CF.stock = e.target.checked; CF.page = 1; load(); };
    const hd = page.querySelector('#hd'); if (hd) hd.onchange = e => { CF.hidden = e.target.checked; CF.page = 1; load(); };
    if (edit) { page.querySelector('#add').onclick = () => modelForm(D, null, CF.brand); page.querySelector('#addb').onclick = () => brandForm(D); }
    if (admin) syncCard(page.querySelector('#sync'), D);
    load();
  }
  async function syncCard(box, D) {
    let timer = null;
    const draw = async () => {
      let s;
      try { s = await api('admin/catalog/status'); } catch (ex) { box.innerHTML = `<div class="err">${esc(ex.message)}</div>`; return; }
      const c = s.counts, e = s.enrich || {};
      box.innerHTML = `<div class="sync-row"><div class="ic blue">${ic('refresh')}</div><div class="grow"><b>justintime.in catalogue</b>
        <p class="muted">${s.running ? `<span class="spin sm"></span> Syncing… ${esc(s.phase || '')} ${s.page ? '(page ' + s.page + ')' : ''} · ${(s.seen || 0).toLocaleString('en-IN')} products read` : s.last && s.last.lastSync ? `Last synced ${fmtDate(s.last.lastSync)} · syncs automatically every day` : 'Not synced yet'}${s.error ? ` · <span class="err">${esc(s.error)}</span>` : ''}</p></div>
        <button class="btn ghost sm" id="sn" ${s.running ? 'disabled' : ''}>${ic('refresh')} Sync now</button></div>
        <div class="sync-stats"><div><b>${c.listed.toLocaleString('en-IN')}</b><span>Watches</span></div><div><b>${c.inStock.toLocaleString('en-IN')}</b><span>In stock online</span></div><div><b>${(c.brands || D.S.brands.length).toLocaleString('en-IN')}</b><span>Brands</span></div><div><b>${c.enriched.toLocaleString('en-IN')}</b><span>Full specifications</span></div></div>
        <div class="sync-row" style="margin-top:10px"><div class="grow"><label class="check"><span class="switch"><input type="checkbox" id="en" ${s.enrichEnabled ? 'checked' : ''}><span></span></span>Fetch full specifications from each product page</label>
        <p class="help">${e.running ? `Running · ${(e.done || 0).toLocaleString('en-IN')} done this session${e.current ? ' · now: ' + esc(e.current) : ''}` : s.enrichEnabled ? 'Waiting – runs slowly in the background so the website is not overloaded.' : 'Off'}${e.lastError ? ' · last error: ' + esc(e.lastError) : ''}. Dial size, movement, glass, strap, water resistance and warranty.</p></div></div>`;
      box.querySelector('#sn').onclick = async () => { await api('admin/catalog/sync', { body: {} }); toast('Catalogue sync started'); setTimeout(draw, 800); };
      box.querySelector('#en').onchange = async ev => { await api('admin/catalog/enrich', { body: { on: ev.target.checked } }); toast(ev.target.checked ? 'Specification fetching switched on' : 'Specification fetching switched off'); draw(); };
      clearTimeout(timer);
      if ((s.running || e.running) && document.body.contains(box)) timer = setTimeout(draw, 4000);
    };
    draw();
  }

  // ---------- Cities ----------
  function cities(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Cities</h1><p>Central city list used by every store, employee and test dropdown.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} Add city</button></div></div>
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>City</th><th>State</th><th>Stores</th><th>Active</th><th></th></tr></thead><tbody>${S.cities.map(c => {
        const st = S.stores.filter(s => s.cityId === c.id);
        return `<tr><td><div class="cell-flex"><div class="avatar" style="width:38px;height:38px;border-radius:10px;background:var(--navy-700)">${ic('map')}</div><b>${esc(c.name)}</b></div></td><td>${esc(c.state || '—')}</td>
        <td>${st.length ? `<button class="btn sm ghost" data-st="${c.id}">${st.length} store${st.length > 1 ? 's' : ''}</button>` : '<span class="muted">None</span>'}</td>
        <td><label class="switch"><input type="checkbox" data-act="${c.id}" ${c.active !== false ? 'checked' : ''}><span></span></label></td>
        <td><div class="row-actions"><button class="btn sm ghost" data-ed="${c.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-del="${c.id}" aria-label="Delete">${ic('trash')}</button></div></td></tr>`;
      }).join('') || '<tr><td colspan="5"><div class="empty">No cities</div></td></tr>'}</tbody></table></div></div>`;
    const form = c => {
      const m = modal({ title: c ? 'Edit city' : 'Add city', size: 'sm', body: `<div class="field"><label>City name *</label><input class="input" id="nm" value="${esc(c?.name)}"></div><div class="field"><label>State</label><input class="input" id="sa" value="${esc(c?.state || 'Karnataka')}"></div><label class="check"><span class="switch"><input type="checkbox" id="ac" ${c ? (c.active !== false ? 'checked' : '') : 'checked'}><span></span></span>Active</label><div class="err modal-err"></div>`, foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${c ? 'Save' : 'Add city'}</button>` });
      m.q('#sv').onclick = async () => { try { await save(D, 'cities', c, { name: m.q('#nm').value.trim(), state: m.q('#sa').value.trim(), active: m.q('#ac').checked }, c ? 'City updated' : 'City added'); m.close(); } catch (ex) { errBox(m, ex); } };
    };
    page.querySelector('#add').onclick = () => form();
    page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => form(cityOf(S, b.dataset.ed)));
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'cities', cityOf(S, b.dataset.del), 'Delete this city? Cities that still have stores cannot be deleted – deactivate them instead.'));
    page.querySelectorAll('[data-act]').forEach(c => c.onchange = async () => { try { await api('cities/' + c.dataset.act, { method: 'PUT', body: { active: c.checked } }); toast(c.checked ? 'City activated' : 'City deactivated'); D.redraw(); } catch (ex) { toast(ex.message, 'error'); } });
    page.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const c = cityOf(S, b.dataset.st); modal({ title: 'Stores in ' + c.name, body: `<div class="spec">${S.stores.filter(s => s.cityId === c.id).map(s => `<div class="r">${ic('store')}<b>${esc(s.name)}</b><span>${esc([s.code, s.address].filter(Boolean).join(' · '))}${s.active ? '' : ' · inactive'}</span></div>`).join('')}</div>` }); });
  }

  // ---------- Employees ----------
  const EMP_ST = { active: ['viewed', 'Active'], transfer_pending: ['blue', 'Transfer pending'], resigned: ['gray', 'Resigned'] };
  const EF = { city: '', store: '', status: '', q: '' };
  async function employees(page, _, D) {
    const S = D.S, admin = isAdmin(D);
    page.innerHTML = `<div class="page-h"><div><h1>Employees</h1><p>Employee master for every store – unique employee IDs, test results and full history.</p></div><div class="acts">${admin ? `<button class="btn" id="add">${ic('userplus')} Add employee</button>` : ''}</div></div>
      <div class="card"><div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search name or employee ID…" value="${esc(EF.q)}"></label><select class="select" id="ci">${cityOpts(S, EF.city)}</select><select class="select" id="st">${storeOpts(S, EF.city, EF.store)}</select><select class="select" id="ss"><option value="">All statuses</option>${Object.entries(EMP_ST).map(([k, [, l]]) => opt(k, l, k === EF.status)).join('')}</select></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>Store</th><th>Joined</th><th>Tests</th><th>Last score</th><th>Status</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
    const tb = page.querySelector('#tb');
    let list = [];
    const draw = () => {
      const q = EF.q.toLowerCase();
      const rows = list.filter(e => !q || (e.name + ' ' + e.code).toLowerCase().includes(q));
      tb.innerHTML = rows.map(e => `<tr><td><b>${esc(e.name)}</b><br><small class="muted">${esc(e.code)} · ${esc(e.designation)}</small></td><td>${esc(e.storeName)}<br><small class="muted">${esc(e.cityName)}</small></td><td>${e.joinDate ? fmtDate(e.joinDate, false) : '—'}</td><td>${e.tests}</td><td>${e.lastScore != null ? `<span class="score ${scoreCls(e.lastScore)}">${e.lastScore}%</span>` : '—'}</td>
        <td><span class="badge ${EMP_ST[e.status][0]}">${EMP_ST[e.status][1]}</span>${e.resignDate ? `<br><small class="muted">${fmtDate(e.resignDate, false)}</small>` : ''}</td>
        <td><div class="row-actions"><button class="btn sm ghost" data-h="${e.id}">${ic('clock')} History</button>${admin ? `<button class="btn sm ghost" data-e="${e.id}" aria-label="Edit">${ic('edit')}</button>${e.status === 'resigned' ? `<button class="btn sm ghost" data-re="${e.id}">Reactivate</button>` : ''}` : ''}</div></td></tr>`).join('') || '<tr><td colspan="7"><div class="empty">No employees match.</div></td></tr>';
      tb.querySelectorAll('[data-h]').forEach(b => b.onclick = () => history(b.dataset.h, D));
      tb.querySelectorAll('[data-e]').forEach(b => b.onclick = () => empForm(D, list.find(e => e.id === b.dataset.e), load));
      tb.querySelectorAll('[data-re]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Reactivate this employee at their last store?', { ok: 'Reactivate' }))) return; try { await api(`employees/${b.dataset.re}/reactivate`, { body: {} }); toast('Employee reactivated'); load(); } catch (ex) { toast(ex.message, 'error'); } });
    };
    const load = async () => {
      loading(tb);
      const qs = new URLSearchParams(); if (EF.city) qs.set('city', EF.city); if (EF.store) qs.set('store', EF.store); if (EF.status) qs.set('status', EF.status);
      try { list = await api('employees?' + qs); draw(); } catch (ex) { tb.innerHTML = `<tr><td colspan="7"><div class="empty">${esc(ex.message)}</div></td></tr>`; }
    };
    page.querySelector('#q').oninput = e => { EF.q = e.target.value; draw(); };
    page.querySelector('#ci').onchange = e => { EF.city = e.target.value; EF.store = ''; page.querySelector('#st').innerHTML = storeOpts(S, EF.city, ''); load(); };
    page.querySelector('#st').onchange = e => { EF.store = e.target.value; load(); };
    page.querySelector('#ss').onchange = e => { EF.status = e.target.value; load(); };
    const add = page.querySelector('#add'); if (add) add.onclick = () => empForm(D, null, load);
    load();
  }
  function empForm(D, e, reload) {
    const S = D.S;
    const st = e ? storeOf(S, e.storeId) : {};
    const m = modal({
      title: e ? 'Edit employee' : 'Add employee',
      body: `<div class="form-grid"><div class="field full"><label>Full name *</label><input class="input" id="en" value="${esc(e?.name)}"></div>
        <div class="field"><label>City *</label><select class="select" id="ec">${cityOpts(S, st.cityId || '', 'Select city')}</select></div>
        <div class="field"><label>Store *</label><select class="select" id="es"></select></div>
        <div class="field"><label>Joining date</label><input class="input" type="date" id="ej" value="${esc(e?.joinDate)}"></div>
        <div class="field"><label>Designation</label><input class="input" id="ed" value="${esc(e?.designation || 'Sales Associate')}"></div></div>
        ${e ? '<p class="help">Changing the store here moves the employee immediately (recorded in their history). Stores can also request transfers themselves.</p>' : ''}<div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${e ? 'Save' : 'Add employee'}</button>`
    });
    const fill = () => { m.q('#es').innerHTML = storeOpts(S, m.q('#ec').value, e?.storeId, 'Select store'); };
    m.q('#ec').onchange = fill; fill();
    m.q('#sv').onclick = async () => {
      const body = { name: m.q('#en').value.trim(), storeId: m.q('#es').value, joinDate: m.q('#ej').value, designation: m.q('#ed').value.trim() };
      if (!body.storeId) return (m.q('.modal-err').textContent = 'Choose the store.');
      try { await api(e ? 'employees/' + e.id : 'employees', { method: e ? 'PUT' : 'POST', body }); toast(e ? 'Employee updated' : 'Employee added'); m.close(); reload(); } catch (ex) { errBox(m, ex); }
    };
  }
  async function history(id, D) {
    const m = modal({ title: 'Employee history', size: 'wide', body: '<div class="loading-box"><span class="spin"></span>Loading…</div>' });
    try {
      const h = await api(`employees/${id}/history`);
      const ev = { joined: 'Joined', assessment: 'Assessment', transfer_requested: 'Transfer requested', transferred: 'Transferred', transfer_rejected: 'Transfer rejected', transfer_cancelled: 'Transfer cancelled', resigned: 'Resigned', reactivated: 'Reactivated', moved: 'Moved by admin' };
      const sn = sid => storeOf(D.S, sid).name || '';
      m.q('.modal-b').innerHTML = `<div class="kv"><div><small>Name</small><b>${esc(h.name)}</b></div><div><small>Employee ID</small><b>${esc(h.code)}</b></div><div><small>Store</small><b>${esc(h.storeName)}</b></div><div><small>City</small><b>${esc(h.cityName)}</b></div><div><small>Joining date</small><b>${h.joinDate ? fmtDate(h.joinDate, false) : '—'}</b></div><div><small>Status</small><b>${EMP_ST[h.status][1]}${h.resignDate ? ' · ' + fmtDate(h.resignDate, false) : ''}</b></div></div>
        <h4 style="margin:18px 0 8px">Assessments (${h.assessments.length})</h4>${h.assessments.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Date</th><th>Category</th><th>Score</th><th>Store</th><th></th></tr></thead><tbody>${h.assessments.map(a => `<tr><td>${fmtDate(a.submittedAt)}</td><td>${esc(a.categoryTitle)}</td><td><span class="score ${scoreCls(a.score)}">${a.correct}/${a.total} · ${a.score}%</span></td><td>${esc(a.storeName)}</td><td><button class="btn sm ghost" data-as="${a.id}">Answers</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No assessments yet.</p>'}
        <h4 style="margin:18px 0 8px">Product training (${h.training.length})</h4>${h.training.length ? `<div class="sec-scores">${h.training.slice(0, 40).map(t => `<div class="s"><span>${esc(t.name)}</span><b style="text-align:right">${t.percent}%</b><div class="progress"><i style="width:${t.percent}%"></i></div></div>`).join('')}</div>` : '<p class="muted">No individual product training recorded yet.</p>'}
        <h4 style="margin:18px 0 8px">Timeline</h4><ul class="timeline">${[...(h.history || [])].reverse().map(x => `<li><b>${ev[x.type] || esc(x.type)}</b> <span class="muted">${fmtDate(x.date || x.at, false)}</span><p>${x.fromStoreId || x.toStoreId ? `${esc(sn(x.fromStoreId))} → ${esc(sn(x.toStoreId))}` : ''}${x.note ? ' ' + esc(x.note) : ''}${x.by ? ` <span class="muted">· ${esc(x.by)}</span>` : ''}</p></li>`).join('')}</ul>`;
      m.qa('[data-as]').forEach(b => b.onclick = () => assessmentDetail(b.dataset.as));
    } catch (ex) { m.q('.modal-b').innerHTML = `<div class="err">${esc(ex.message)}</div>`; }
  }

  // ---------- Transfers ----------
  async function transfers(page, _, D) {
    page.innerHTML = `<div class="page-h"><div><h1>Employee Transfers</h1><p>Transfer requests between stores. The destination store manager accepts or rejects each request in the Store App.</p></div></div>
      <div class="card"><div class="filters"><select class="select" id="fs"><option value="">All statuses</option>${['pending', 'accepted', 'rejected', 'cancelled'].map(s => opt(s, s[0].toUpperCase() + s.slice(1))).join('')}</select></div><div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>From</th><th>To</th><th>Effective</th><th>Requested</th><th>Status</th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
    const tb = page.querySelector('#tb');
    loading(tb);
    let list = [];
    const draw = () => {
      const f = page.querySelector('#fs').value;
      tb.innerHTML = list.filter(t => !f || t.status === f).map(t => `<tr><td><b>${esc(t.employeeName)}</b><br><small class="muted">${esc(t.employeeCode)}</small></td><td>${esc(t.fromStoreName)}<br><small class="muted">${esc(t.fromCity)}</small></td><td>${esc(t.toStoreName)}<br><small class="muted">${esc(t.toCity)}</small></td><td>${fmtDate(t.effectiveDate, false)}</td><td>${fmtDate(t.createdAt)}<br><small class="muted">${esc(t.requestedBy || '')}</small></td><td><span class="badge ${t.status === 'accepted' ? 'viewed' : t.status === 'pending' ? 'blue' : 'gray'}">${t.status[0].toUpperCase() + t.status.slice(1)}</span>${t.decisionNote ? `<br><small class="muted">${esc(t.decisionNote)}</small>` : ''}</td></tr>`).join('') || '<tr><td colspan="6"><div class="empty">No transfers.</div></td></tr>';
    };
    page.querySelector('#fs').onchange = draw;
    try { list = await api('transfers'); draw(); } catch (ex) { tb.innerHTML = `<tr><td colspan="6"><div class="empty">${esc(ex.message)}</div></td></tr>`; }
  }

  // ---------- Assessment reports ----------
  const AF = { city: '', store: '', category: '', from: '', to: '', q: '', employee: '' };
  async function assessments(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Assessment Reports</h1><p>Every employee test submitted from the Store App, recorded against the individual employee.</p></div><div class="acts"><a class="btn" id="xl" href="#">${ic('download')} Export to Excel</a></div></div>
      <div class="tiles-mini" id="kp"></div>
      <div class="card"><div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Employee name or ID…" value="${esc(AF.q)}"></label>
        <select class="select" id="ci">${cityOpts(S, AF.city)}</select><select class="select" id="st">${storeOpts(S, AF.city, AF.store)}</select>
        <select class="select" id="ca"><option value="">All categories</option>${Object.entries(SEG).map(([k, l]) => opt(k, l, k === AF.category)).join('')}</select>
        <label class="dl">From <input class="input" type="date" id="fr" value="${AF.from}"></label><label class="dl">To <input class="input" type="date" id="to" value="${AF.to}"></label></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>Store</th><th>Category</th><th>Score</th><th>Correct</th><th>Date &amp; time</th><th>Status</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
    const tb = page.querySelector('#tb');
    const qs = () => { const p = new URLSearchParams(); Object.entries(AF).forEach(([k, v]) => v && p.set(k, v)); return p; };
    const load = async () => {
      loading(tb);
      page.querySelector('#xl').href = '/api/assessments/export.xlsx?' + qs();
      try {
        const r = await api('assessments?limit=500&' + qs());
        const good = r.items.filter(a => a.score >= 70).length;
        page.querySelector('#kp').innerHTML = `<div class="card pad"><small>Tests</small><b>${r.total}</b></div><div class="card pad"><small>Average score</small><b>${r.avg == null ? '—' : r.avg + '%'}</b></div><div class="card pad"><small>Scored 70% or more</small><b>${good}</b></div><div class="card pad"><small>Employees tested</small><b>${new Set(r.items.map(a => a.employeeId)).size}</b></div>`;
        tb.innerHTML = r.items.map(a => `<tr><td><b>${esc(a.employeeName)}</b><br><small class="muted">${esc(a.employeeCode)}</small></td><td>${esc(a.storeName)}<br><small class="muted">${esc(a.cityName)}</small></td><td>${esc(a.categoryTitle)}</td><td><span class="score ${scoreCls(a.score)}">${a.score}%</span></td><td>${a.correct}/${a.total}</td><td>${fmtDate(a.submittedAt)}</td><td><span class="badge viewed">Completed</span></td><td><div class="row-actions"><button class="btn sm ghost" data-v="${a.id}">Answers</button><button class="btn sm ghost" data-h="${a.employeeId}">${ic('clock')}</button></div></td></tr>`).join('') || '<tr><td colspan="8"><div class="empty">No assessments match these filters.</div></td></tr>';
        if (r.total > r.items.length) tb.insertAdjacentHTML('beforeend', `<tr><td colspan="8" class="muted">Showing the latest ${r.items.length} of ${r.total}. Export to Excel for the full list.</td></tr>`);
        tb.querySelectorAll('[data-v]').forEach(b => b.onclick = () => assessmentDetail(b.dataset.v));
        tb.querySelectorAll('[data-h]').forEach(b => b.onclick = () => history(b.dataset.h, D));
      } catch (ex) { tb.innerHTML = `<tr><td colspan="8"><div class="empty">${esc(ex.message)}</div></td></tr>`; }
    };
    let t;
    page.querySelector('#q').oninput = e => { AF.q = e.target.value.trim(); clearTimeout(t); t = setTimeout(load, 300); };
    page.querySelector('#ci').onchange = e => { AF.city = e.target.value; AF.store = ''; page.querySelector('#st').innerHTML = storeOpts(S, AF.city, ''); load(); };
    [['#st', 'store'], ['#ca', 'category'], ['#fr', 'from'], ['#to', 'to']].forEach(([s, k]) => page.querySelector(s).onchange = e => { AF[k] = e.target.value; load(); });
    load();
  }
  async function assessmentDetail(id) {
    const m = modal({ title: 'Assessment answers', size: 'wide', body: '<div class="loading-box"><span class="spin"></span>Loading…</div>' });
    try {
      const a = await api('assessments/' + id);
      m.q('.modal-b').innerHTML = `<div class="kv"><div><small>Employee</small><b>${esc(a.employeeName)} (${esc(a.employeeCode)})</b></div><div><small>Store</small><b>${esc(a.storeName)}, ${esc(a.cityName)}</b></div><div><small>Category</small><b>${esc(a.categoryTitle)}</b></div><div><small>Score</small><b class="score ${scoreCls(a.score)}">${a.correct}/${a.total} · ${a.score}%</b></div><div><small>Joining date</small><b>${a.joinDate ? fmtDate(a.joinDate, false) : '—'}</b></div><div><small>Submitted</small><b>${fmtDate(a.submittedAt)}</b></div></div>
        <ol class="review" style="margin-top:16px">${(a.answers || []).map(r => `<li class="${r.ok ? '' : 'miss'}"><div class="grow"><b>${esc(r.q)}</b>${r.options ? `<p>Answer: ${esc((r.chosen || []).map(i => r.options[i]).join(', ') || '—')}${r.ok ? '' : ` · <span class="good">Correct: ${esc((r.correct || []).map(i => r.options[i]).join(', '))}</span>`}</p>` : ''}</div>${r.ok ? `<span class="badge viewed">${ic('check')} Correct</span>` : '<span class="badge new">Wrong</span>'}</li>`).join('')}</ol>`;
    } catch (ex) { m.q('.modal-b').innerHTML = `<div class="err">${esc(ex.message)}</div>`; }
  }

  // ---------- Test management ----------
  async function tests(page, parts, D) {
    const cat = SEG[parts[0]] ? parts[0] : 'fashion';
    page.innerHTML = `<div class="page-h"><div><h1>Test Management</h1><p>Edit the standard questions for each test category. Store managers can add their own extra questions in the Store App – the standard questions always remain.</p></div></div>
      <div class="tabs big">${Object.entries(SEG).map(([k, l]) => `<a class="tab ${k === cat ? 'on' : ''}" href="#/tests/${k}">${l}</a>`).join('')}</div><div id="tb"></div>`;
    const box = page.querySelector('#tb'); loading(box);
    let data;
    try { data = await api('admin/tests'); } catch (ex) { box.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; return; }
    const t = data.tests[cat];
    const qs = t.questions.map(q => ({ ...q }));
    const custom = data.custom.filter(q => q.category === cat);
    const draw = () => {
      box.innerHTML = `<div class="card pad"><div class="form-grid"><div class="field"><label>Test title</label><input class="input" id="tt" value="${esc(t.title)}"></div><div class="field"><label>Short description</label><input class="input" id="td" value="${esc(t.desc)}"></div></div>
        <h3 style="margin:10px 0">Standard questions (${qs.length})</h3><div class="tq-list">${qs.map((q, i) => `<div class="tq" data-i="${i}"><div class="tq-h"><b>Q${i + 1}</b><div class="row-actions"><button type="button" class="icon-btn" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Move up" style="transform:rotate(-90deg)">${ic('right')}</button><button type="button" class="icon-btn" data-rm="${i}" aria-label="Remove">${ic('trash')}</button></div></div>
          <textarea class="textarea" data-k="q" rows="2">${esc(q.q)}</textarea>
          <div class="tq-opts">${q.options.map((o, k) => `<label class="qopt"><input type="${q.multi ? 'checkbox' : 'radio'}" name="c${i}" data-ok="${k}" ${q.correct.includes(k) ? 'checked' : ''} aria-label="Correct answer"><input class="input" data-o="${k}" value="${esc(o)}"></label>`).join('')}</div>
          <div class="tq-f"><button type="button" class="btn sm ghost" data-ao="${i}" ${q.options.length >= 6 ? 'disabled' : ''}>${ic('plus')} Option</button>${q.options.length > 2 ? `<button type="button" class="btn sm ghost" data-ro="${i}">Remove last option</button>` : ''}<label class="check"><input type="checkbox" data-mu="${i}" ${q.multi ? 'checked' : ''}> More than one correct answer</label></div></div>`).join('')}</div>
        <button class="btn ghost" id="aq" style="margin-top:10px">${ic('plus')} Add question</button>
        <div class="err" id="te"></div><div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn" id="sv">Save ${esc(SEG[cat])} test</button></div></div>
        <div class="card" style="margin-top:16px"><div class="card-h"><h3>Store extra questions (${custom.length})</h3></div>${custom.map(q => `<div class="upd"><div style="flex:1"><b>${esc(q.q)}</b><p class="muted" style="font-size:13px">${esc(q.storeName)} · ${q.options.map((o, k) => (q.correct.includes(k) ? '✓ ' : '') + esc(o)).join(' · ')}</p></div><button class="icon-btn" data-dc="${q.id}" aria-label="Delete">${ic('trash')}</button></div>`).join('') || '<div class="empty">No store has added extra questions for this category.</div>'}</div>`;
      const collect = () => box.querySelectorAll('.tq').forEach(el => { const q = qs[+el.dataset.i]; q.q = el.querySelector('[data-k=q]').value; q.options = [...el.querySelectorAll('[data-o]')].map(x => x.value); q.correct = [...el.querySelectorAll('[data-ok]')].filter(x => x.checked).map(x => +x.dataset.ok); });
      box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { collect(); qs.splice(+b.dataset.rm, 1); draw(); });
      box.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { collect(); const i = +b.dataset.up; [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]]; draw(); });
      box.querySelectorAll('[data-ao]').forEach(b => b.onclick = () => { collect(); qs[+b.dataset.ao].options.push(''); draw(); });
      box.querySelectorAll('[data-ro]').forEach(b => b.onclick = () => { collect(); const q = qs[+b.dataset.ro]; q.options.pop(); q.correct = q.correct.filter(k => k < q.options.length); draw(); });
      box.querySelectorAll('[data-mu]').forEach(b => b.onchange = () => { collect(); const q = qs[+b.dataset.mu]; q.multi = b.checked; if (!q.multi) q.correct = q.correct.slice(0, 1); draw(); });
      box.querySelector('#aq').onclick = () => { collect(); qs.push({ q: '', options: ['', '', '', ''], correct: [0], multi: false }); draw(); box.querySelector('.tq:last-child textarea').focus(); };
      box.querySelector('#sv').onclick = async () => {
        collect();
        try { await api('admin/tests/' + cat, { method: 'PUT', body: { title: box.querySelector('#tt').value, desc: box.querySelector('#td').value, questions: qs } }); toast('Test saved – stores get the new questions straight away'); tests(page, [cat], D); }
        catch (ex) { box.querySelector('#te').textContent = ex.message; }
      };
      box.querySelectorAll('[data-dc]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Delete this store question?', { danger: true, ok: 'Delete' }))) return; await api('admin/tests/custom/' + b.dataset.dc, { method: 'DELETE' }); toast('Question deleted'); tests(page, [cat], D); });
    };
    draw();
  }

  // ---------- Features & Benefits ----------
  async function features(page, _, D) {
    loading(page);
    let all;
    try { all = await api('features'); } catch (ex) { page.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; return; }
    const list = [...all].sort((a, b) => a.group.localeCompare(b.group) || (a.order || 0) - (b.order || 0));
    const groups = [...new Set(list.map(f => f.group))];
    page.innerHTML = `<div class="page-h"><div><h1>Features &amp; Benefits</h1><p>The searchable library staff use while talking to customers. Features are also matched to watches automatically by keyword.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} Add feature</button></div></div>
      <div class="card"><div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search features…"></label><select class="select" id="g"><option value="">All groups</option>${groups.map(g => opt(g, g)).join('')}</select></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Feature</th><th>Group</th><th>Customer benefit</th><th>Active</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
    const draw = () => {
      const q = page.querySelector('#q').value.toLowerCase(), g = page.querySelector('#g').value;
      page.querySelector('#tb').innerHTML = list.filter(f => (!g || f.group === g) && (f.name + ' ' + f.benefit + ' ' + (f.keywords || []).join(' ')).toLowerCase().includes(q)).map(f => `<tr><td><b>${esc(f.name)}</b><br><small class="muted">${esc((f.keywords || []).join(', '))}</small></td><td>${esc(f.group)}</td><td style="max-width:380px">${esc(f.benefit)}</td><td><label class="switch"><input type="checkbox" data-act="${f.id}" ${f.active !== false ? 'checked' : ''}><span></span></label></td><td><div class="row-actions"><button class="btn sm ghost" data-ed="${f.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-del="${f.id}" aria-label="Delete">${ic('trash')}</button></div></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">No features</div></td></tr>';
      page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => featureForm(D, list.find(f => f.id === b.dataset.ed), groups));
      page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'features', list.find(f => f.id === b.dataset.del), 'This feature will be removed from the library.'));
      page.querySelectorAll('[data-act]').forEach(c => c.onchange = async () => { await api('features/' + c.dataset.act, { method: 'PUT', body: { active: c.checked } }); toast(c.checked ? 'Feature shown' : 'Feature hidden'); });
    };
    page.querySelector('#q').oninput = draw; page.querySelector('#g').onchange = draw;
    page.querySelector('#add').onclick = () => featureForm(D, null, groups);
    draw();
  }
  function featureForm(D, f, groups) {
    const m = modal({
      title: f ? 'Edit feature' : 'Add feature', size: 'wide',
      body: `<div class="form-grid"><div class="field"><label>Feature name *</label><input class="input" id="nm" value="${esc(f?.name)}" placeholder="e.g. Sapphire Crystal"></div>
        <div class="field"><label>Group *</label><input class="input" id="gr" list="grs" value="${esc(f?.group)}"><datalist id="grs">${groups.map(g => `<option>${esc(g)}</option>`).join('')}</datalist></div>
        <div class="field full"><label>Simple explanation</label><textarea class="textarea" id="ex">${esc(f?.explanation)}</textarea></div>
        <div class="field full"><label>Customer benefit</label><textarea class="textarea" id="bn">${esc(f?.benefit)}</textarea></div>
        <div class="field full"><label>How to explain it to the customer (selling example)</label><textarea class="textarea" id="se">${esc(f?.selling)}</textarea></div>
        <div class="field full"><label>Technical description</label><textarea class="textarea" id="te">${esc(f?.technical)}</textarea></div>
        <div class="field full"><label>Matching keywords (comma separated)</label><input class="input" id="kw" value="${esc((f?.keywords || []).join(', '))}" placeholder="e.g. sapphire"><span class="help">Watches whose specifications contain these words show this feature on their product page.</span></div></div><div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${f ? 'Save' : 'Add feature'}</button>`
    });
    m.q('#sv').onclick = async () => {
      const v = s => m.q(s).value.trim();
      try { await save(D, 'features', f, { name: v('#nm'), group: v('#gr'), explanation: v('#ex'), benefit: v('#bn'), selling: v('#se'), technical: v('#te'), keywords: v('#kw').split(',').map(s => s.trim()).filter(Boolean) }, f ? 'Feature updated' : 'Feature added'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }

  // ---------- Latest additions ----------
  async function latest(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Latest Additions</h1><p>New brands and watches appear here automatically, newest first. Publish an announcement to highlight an addition in the Store App.</p></div><div class="acts"><button class="btn" id="add">${ic('megaphone')} Publish announcement</button></div></div>
      <div class="card" id="ls"></div><div style="text-align:center;margin:14px"><button class="btn ghost hidden" id="more">Load older</button></div>`;
    const box = page.querySelector('#ls'), more = page.querySelector('#more');
    let pg = 0, items = [];
    const draw = () => {
      box.innerHTML = items.map(x => `<div class="upd"><div class="thumb" style="width:52px;height:52px">${x.model ? watchArt(x.model, x.brandName) : `<div class="ic ${x.kind === 'brand' ? 'purple' : 'orange'}">${ic('sparkle')}</div>`}</div><div style="flex:1;min-width:0"><small class="muted">${x.kind === 'brand' ? 'New brand' : 'New watch'} · ${fmtDate(x.at)}${x.auto ? ' · automatic' : ''}</small><b style="display:block">${esc(x.brandName)}${x.model ? ' · ' + esc(x.model.collection || x.model.name) : ''}</b><p class="muted" style="font-size:13.5px">${esc(x.title ? x.title + ' – ' : '')}${esc(x.message)}</p></div>${x.id && !x.auto ? `<button class="icon-btn" data-del="${x.id}" aria-label="Delete">${ic('trash')}</button>` : ''}</div>`).join('') || '<div class="empty">No additions yet.</div>';
      box.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Remove this announcement from Latest Additions?', { danger: true, ok: 'Remove' }))) return; await api('additions/' + b.dataset.del, { method: 'DELETE' }); toast('Removed'); latest(page, _, D); });
    };
    const load = async () => { try { const r = await api(`latest?limit=30&page=${pg + 1}`); pg = r.page; items.push(...r.items); draw(); more.classList.toggle('hidden', pg >= r.pages); } catch (ex) { box.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; } };
    more.onclick = load;
    page.querySelector('#add').onclick = () => {
      const m = modal({
        title: 'Publish announcement', size: 'wide',
        body: `<div class="form-grid"><div class="field"><label>Brand *</label><select class="select" id="br">${S.brands.map(b => opt(b.id, b.name)).join('')}</select></div>
          <div class="field"><label>Watch (optional)</label><input class="input" id="mq" placeholder="Search watch name or model number…" autocomplete="off"><input type="hidden" id="mid"><div class="pick-list" id="mres" style="max-height:200px;margin-top:6px"></div></div>
          <div class="field full"><label>Title</label><input class="input" id="ti" maxlength="120" placeholder="e.g. New Tissot PRX collection now in stores"></div>
          <div class="field full"><label>Message *</label><textarea class="textarea" id="ms" maxlength="300"></textarea></div></div><div class="err modal-err"></div>`,
        foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Publish</button>'
      });
      let t;
      m.q('#mq').oninput = () => { clearTimeout(t); m.q('#mid').value = ''; t = setTimeout(async () => { const q = m.q('#mq').value.trim(); if (q.length < 2) { m.q('#mres').innerHTML = ''; return; } const r = await api(`catalog?limit=8&brand=${m.q('#br').value}&q=${encodeURIComponent(q)}`); m.q('#mres').innerHTML = r.items.map(x => `<button type="button" class="pick" data-id="${x.id}" data-n="${esc(x.name)}"><span>${esc(x.name)}<br><small class="muted">${esc(x.ref)}</small></span></button>`).join('') || '<p class="muted">No match in this brand</p>'; m.qa('#mres .pick').forEach(b => b.onclick = () => { m.q('#mid').value = b.dataset.id; m.q('#mq').value = b.dataset.n; m.q('#mres').innerHTML = ''; }); }, 250); };
      m.q('#sv').onclick = async () => {
        const mid = m.q('#mid').value;
        try { await save(D, 'additions', null, { kind: mid ? 'model' : 'brand', brandId: m.q('#br').value, modelId: mid, title: m.q('#ti').value.trim(), message: m.q('#ms').value.trim() }, 'Announcement published'); m.close(); } catch (ex) { errBox(m, ex); }
      };
    };
    load();
  }


  // ---------- Mechanisms library (Phase 2) – same content management as Features & Benefits ----------
  const MKINDS = { architecture: 'Movement type', winding: 'Winding method', energy: 'Energy source', advanced: 'Specialised technology', complication: 'Complication' };
  const canP = (D, p) => !!(D.S.me.super || (D.S.perms || []).includes(p));
  const mArt = m => m.imageFileId ? `<img src="/api/files/${esc(m.imageFileId)}" alt="" style="width:100%;height:100%;object-fit:contain">` : UI.mechArt(m.diagram || m.key);
  async function mechanisms(page, parts, D) {
    loading(page);
    let list, comps;
    try { [list, comps] = await Promise.all([api('mechanisms'), api('comparisons')]); } catch (ex) { page.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; return; }
    const edit = canP(D, 'mechanisms');
    const tab = parts[0] === 'compare' ? 'compare' : 'library';
    page.innerHTML = `<div class="page-h"><div><h1>Mechanisms</h1><p>The movement library in the Store App. Add mechanisms, sub-categories, images, diagrams, videos and comparisons – no developer needed.</p></div><div class="acts">${edit ? `<button class="btn ghost" id="addc">${ic('layers')} Add comparison</button><button class="btn" id="add">${ic('plus')} Add mechanism</button>` : ''}</div></div>
      <div class="tabs" style="margin-bottom:14px"><a class="tab ${tab === 'library' ? 'on' : ''}" href="#/mechanisms">Library (${list.length})</a><a class="tab ${tab === 'compare' ? 'on' : ''}" href="#/mechanisms/compare">Comparisons (${comps.length})</a></div>
      <div class="card" id="box"></div>`;
    const box = page.querySelector('#box');
    const name = id => (list.find(m => m.id === id) || {}).name || '—';
    if (tab === 'library') {
      box.innerHTML = `<div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search mechanisms…"></label><select class="select" id="k"><option value="">All categories</option>${Object.entries(MKINDS).map(([k, l]) => opt(k, l)).join('')}</select></div>
        <div class="table-wrap"><table class="t"><thead><tr><th>Mechanism</th><th>Category</th><th>Content</th><th>Order</th><th>Published</th><th></th></tr></thead><tbody id="tb"></tbody></table></div>`;
      const draw = () => {
        const q = box.querySelector('#q').value.toLowerCase(), k = box.querySelector('#k').value;
        const rows = list.filter(m => (!k || m.kind === k) && (m.name + ' ' + (m.tagline || '')).toLowerCase().includes(q));
        box.querySelector('#tb').innerHTML = rows.map(m => `<tr><td><div class="cell-flex"><div class="thumb mech-thumb">${mArt(m)}</div><div><b>${esc(m.name)}</b><small>${m.parentId ? 'Under ' + esc(name(m.parentId)) + ' · ' : ''}${esc(m.tagline || '')}</small></div></div></td><td>${esc(MKINDS[m.kind] || '')}${m.featured ? '<br><span class="badge blue">Home card</span>' : ''}</td>
          <td class="muted"><small>${(m.steps || []).length} steps · ${(m.types || []).length} types${m.videoUrl || m.videoFileId ? ' · video' : ''}${m.imageFileId ? ' · image' : ''}</small></td>
          <td>${edit ? `<div style="display:flex;gap:4px"><button class="icon-btn" data-mv="${m.id}" data-d="-1" aria-label="Move up" style="transform:rotate(-90deg)">${ic('right')}</button><button class="icon-btn" data-mv="${m.id}" data-d="1" aria-label="Move down" style="transform:rotate(90deg)">${ic('right')}</button></div>` : m.order}</td>
          <td>${edit ? `<label class="switch"><input type="checkbox" data-pub="${m.id}" ${m.published !== false ? 'checked' : ''}><span></span></label>` : (m.published !== false ? 'Yes' : 'No')}</td>
          <td><div class="row-actions">${edit ? `<button class="btn sm ghost" data-ed="${m.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-del="${m.id}" aria-label="Delete">${ic('trash')}</button>` : `<button class="btn sm ghost" data-ed="${m.id}">View</button>`}</div></td></tr>`).join('') || '<tr><td colspan="6"><div class="empty">No mechanisms</div></td></tr>';
        box.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => mechanismForm(D, list.find(m => m.id === b.dataset.ed), list, !edit));
        box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'mechanisms', list.find(m => m.id === b.dataset.del), 'This mechanism will be removed from the Store App library. To hide it temporarily, switch off Published instead.'));
        box.querySelectorAll('[data-pub]').forEach(c => c.onchange = async () => { try { await api('mechanisms/' + c.dataset.pub, { method: 'PUT', body: { published: c.checked } }); list.find(m => m.id === c.dataset.pub).published = c.checked; toast(c.checked ? 'Published to stores' : 'Hidden from stores'); } catch (ex) { toast(ex.message, 'error'); c.checked = !c.checked; } });
        box.querySelectorAll('[data-mv]').forEach(b => b.onclick = async () => {
          const arr = [...list].sort((a, c) => (a.order ?? 0) - (c.order ?? 0)), i = arr.findIndex(x => x.id === b.dataset.mv), j = i + Number(b.dataset.d);
          if (j < 0 || j >= arr.length) return;
          [arr[i], arr[j]] = [arr[j], arr[i]];
          await Promise.all(arr.map((x, n) => x.order !== n ? api('mechanisms/' + x.id, { method: 'PUT', body: { order: n } }).then(() => { x.order = n; }) : null));
          list.sort((a, c) => a.order - c.order); draw();
        });
      };
      box.querySelector('#q').oninput = draw; box.querySelector('#k').onchange = draw; draw();
    } else {
      box.innerHTML = `<div class="table-wrap"><table class="t"><thead><tr><th>Comparison</th><th>Compares</th><th>Rows</th><th>Published</th><th></th></tr></thead><tbody>${comps.map(c => `<tr><td><b>${esc(c.title)}</b><br><small class="muted">${esc(c.summary || '')}</small></td><td>${esc(name(c.leftId))} vs ${esc(name(c.rightId))}</td><td>${(c.rows || []).length}</td><td>${c.published !== false ? '<span class="badge viewed">Yes</span>' : '<span class="badge gray">No</span>'}</td><td><div class="row-actions">${edit ? `<button class="btn sm ghost" data-ce="${c.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-cd="${c.id}" aria-label="Delete">${ic('trash')}</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">No comparisons</div></td></tr>'}</tbody></table></div>`;
      box.querySelectorAll('[data-ce]').forEach(b => b.onclick = () => comparisonForm(D, comps.find(c => c.id === b.dataset.ce), list));
      box.querySelectorAll('[data-cd]').forEach(b => b.onclick = () => del(D, 'comparisons', comps.find(c => c.id === b.dataset.cd), 'This comparison will be removed.'));
    }
    const a = page.querySelector('#add'); if (a) a.onclick = () => mechanismForm(D, null, list);
    const ac = page.querySelector('#addc'); if (ac) ac.onclick = () => comparisonForm(D, null, list);
  }
  function mechanismForm(D, m, list, readOnly) {
    const S = D.S;
    const tRow = (t = {}) => `<div class="rep-item" data-ty><div class="three"><input class="input" data-k="name" placeholder="Type, e.g. Micro-Rotor" value="${esc(t.name)}"><textarea class="textarea" data-k="how" rows="2" placeholder="How it works">${esc(t.how)}</textarea><textarea class="textarea" data-k="benefit" rows="2" placeholder="Customer benefit">${esc(t.benefit)}</textarea></div><button type="button" class="icon-btn" data-rm aria-label="Remove">${ic('trash')}</button></div>`;
    const ln = a => esc((a || []).join('\n'));
    let img, vid;
    const mm = modal({
      title: readOnly ? m.name : m ? 'Edit mechanism' : 'Add mechanism', size: 'wide',
      body: `<div class="tabs" role="tablist" style="margin-bottom:14px">${['Basics', 'How it works & types', 'Selling', 'Media & links'].map((l, i) => `<button class="tab ${i ? '' : 'on'}" data-tb="${i}">${l}</button>`).join('')}</div>
      <fieldset ${readOnly ? 'disabled' : ''} style="border:0;padding:0;margin:0">
      <div data-p="0"><div class="form-grid"><div class="field"><label>Name *</label><input class="input" id="nm" value="${esc(m?.name)}" placeholder="e.g. Automatic Mechanism"></div>
        <div class="field"><label>Category *</label><select class="select" id="kd">${Object.entries(MKINDS).map(([k, l]) => opt(k, l, (m?.kind || 'architecture') === k)).join('')}</select><span class="help">Keeps movement types, winding methods, energy sources and complications apart.</span></div>
        <div class="field"><label>Sub-category of</label><select class="select" id="pa"><option value="">— Top level —</option>${list.filter(x => x.id !== m?.id).map(x => opt(x.id, x.name, m?.parentId === x.id)).join('')}</select></div>
        <div class="field"><label>Short line</label><input class="input" id="tg" value="${esc(m?.tagline)}" placeholder="e.g. Self-winding mechanical watches"></div>
        <div class="field full"><label>Simple explanation *</label><textarea class="textarea" id="su" rows="3">${esc(m?.summary)}</textarea></div>
        <div class="field full"><label>Important note for staff</label><input class="input" id="im" value="${esc(m?.important)}" placeholder="e.g. Kinetic is not the same as automatic"></div>
        <div class="field">${'<label class="check"><span class="switch"><input type="checkbox" id="pb" ' + (m?.published !== false ? 'checked' : '') + '><span></span></span>Published in the Store App</label>'}</div>
        <div class="field">${'<label class="check"><span class="switch"><input type="checkbox" id="ft" ' + (m?.featured ? 'checked' : '') + '><span></span></span>Show as a main card</label>'}</div></div></div>
      <div data-p="1" class="hidden"><div class="field"><label>How it works – one step per line</label><textarea class="textarea" id="st" rows="5">${ln(m?.steps)}</textarea></div>
        <div class="field"><label>Types heading</label><input class="input" id="tt" value="${esc(m?.typesTitle)}" placeholder="e.g. Different types of automatic mechanisms"></div>
        <label style="font-weight:600;display:block;margin-bottom:8px">Types</label><div class="rep-list" id="tys">${(m?.types || []).map(tRow).join('')}</div><button type="button" class="btn sm ghost" id="aty" style="margin:8px 0 14px">${ic('plus')} Add type</button>
        <div class="field"><label>Note under the types</label><textarea class="textarea" id="tn" rows="2">${esc(m?.typeNote)}</textarea></div>
        <div class="field"><label>How the types differ</label><textarea class="textarea" id="df" rows="3">${esc(m?.differences)}</textarea></div></div>
      <div data-p="2" class="hidden"><div class="form-grid"><div class="field"><label>Advantages – one per line</label><textarea class="textarea" id="ad" rows="4">${ln(m?.advantages)}</textarea></div><div class="field"><label>Limitations – one per line</label><textarea class="textarea" id="li" rows="4">${ln(m?.limitations)}</textarea></div>
        <div class="field"><label>Customer benefits – one per line</label><textarea class="textarea" id="be" rows="4">${ln(m?.benefits)}</textarea></div><div class="field"><label>Which customers it suits – one per line</label><textarea class="textarea" id="sui" rows="4">${ln(m?.suits)}</textarea></div>
        <div class="field full"><label>Simple salesperson explanation</label><textarea class="textarea" id="sa" rows="3">${esc(m?.salesExplanation)}</textarea></div>
        <div class="field full"><label>Example brands or models (verified only) – one per line</label><textarea class="textarea" id="ex" rows="3">${ln(m?.examples)}</textarea></div></div></div>
      <div data-p="3" class="hidden"><div class="form-grid"><div class="field"><label>Image or diagram</label><div id="iu"></div><span class="help">Optional. Without an image the built-in diagram below is used.</span></div>
        <div class="field"><label>Built-in diagram</label><select class="select" id="dg">${UI.MECH_DIAGRAMS.map(k => opt(k, k, (m?.diagram || 'mechanical') === k)).join('')}</select><div class="mech-prev" id="dgp"></div></div>
        <div class="field"><label>YouTube video link</label><input class="input" id="vu" value="${esc(m?.videoUrl)}" placeholder="https://youtu.be/…"></div><div class="field"><label>Or upload a video</label><div id="vfu"></div></div>
        <div class="field full"><label>Related mechanisms</label><div class="store-pick">${list.filter(x => x.id !== m?.id).map(x => `<label class="check"><input type="checkbox" data-rel="${x.id}" ${(m?.related || []).includes(x.id) ? 'checked' : ''}>${esc(x.name)}</label>`).join('')}</div></div></div></div>
      </fieldset><div class="err modal-err"></div>`,
      foot: readOnly ? '<button class="btn" data-close>Close</button>' : `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${m ? 'Save changes' : 'Add mechanism'}</button>`,
      onMount: x => {
        x.qa('[data-tb]').forEach(b => b.onclick = () => { x.qa('[data-tb]').forEach(t => t.classList.toggle('on', t === b)); x.qa('[data-p]').forEach(p => p.classList.toggle('hidden', p.dataset.p !== b.dataset.tb)); });
        const wire = () => x.qa('[data-rm]').forEach(b => b.onclick = () => b.closest('[data-ty]').remove());
        x.q('#aty').onclick = () => { x.q('#tys').insertAdjacentHTML('beforeend', tRow()); wire(); }; wire();
        const dp = () => { x.q('#dgp').innerHTML = UI.mechArt(x.q('#dg').value); }; x.q('#dg').onchange = dp; dp();
        img = uploader(x.q('#iu'), { accept: 'image/*', label: 'Upload image or diagram', fileId: m?.imageFileId, files: S.files });
        vid = uploader(x.q('#vfu'), { accept: 'video/mp4,video/webm', label: 'Upload video (MP4)', fileId: m?.videoFileId, files: S.files });
      }
    });
    const sv = mm.q('#sv'); if (!sv) return;
    sv.onclick = async () => {
      if (img.busy() || vid.busy()) return toast('Please wait for the upload to finish', 'error');
      const v = s => mm.q(s).value.trim(), L = s => v(s).split('\n').map(z => z.trim()).filter(Boolean);
      const body = { name: v('#nm'), kind: v('#kd'), parentId: v('#pa'), tagline: v('#tg'), summary: v('#su'), important: v('#im'), published: mm.q('#pb').checked, featured: mm.q('#ft').checked,
        steps: L('#st'), typesTitle: v('#tt'), types: mm.qa('[data-ty]').map(r => ({ name: r.querySelector('[data-k="name"]').value.trim(), how: r.querySelector('[data-k="how"]').value.trim(), benefit: r.querySelector('[data-k="benefit"]').value.trim() })).filter(t => t.name), typeNote: v('#tn'), differences: v('#df'),
        advantages: L('#ad'), limitations: L('#li'), benefits: L('#be'), suits: L('#sui'), salesExplanation: v('#sa'), examples: L('#ex'),
        diagram: v('#dg'), imageFileId: img.get() || '', videoUrl: v('#vu'), videoFileId: vid.get() || '', related: mm.qa('[data-rel]:checked').map(c => c.dataset.rel) };
      if (!m) body.order = list.length;
      try { await save(D, 'mechanisms', m, body, m ? 'Mechanism updated' : 'Mechanism added'); mm.close(); } catch (ex) { errBox(mm, ex); }
    };
  }
  function comparisonForm(D, c, list) {
    const row = (r = {}) => `<div class="rep-item" data-cr><div class="three"><input class="input" data-k="aspect" placeholder="Aspect, e.g. Energy source" value="${esc(r.aspect)}"><input class="input" data-k="left" placeholder="Left" value="${esc(r.left)}"><input class="input" data-k="right" placeholder="Right" value="${esc(r.right)}"></div><button type="button" class="icon-btn" data-rm aria-label="Remove">${ic('trash')}</button></div>`;
    const mopts = sel => list.map(x => opt(x.id, x.name, x.id === sel)).join('');
    const m = modal({
      title: c ? 'Edit comparison' : 'Add comparison', size: 'wide',
      body: `<div class="form-grid"><div class="field full"><label>Title *</label><input class="input" id="ti" value="${esc(c?.title)}" placeholder="e.g. Automatic vs Kinetic"></div>
        <div class="field"><label>Left *</label><select class="select" id="lf">${mopts(c?.leftId)}</select></div><div class="field"><label>Right *</label><select class="select" id="rt">${mopts(c?.rightId || (list[1] || {}).id)}</select></div></div>
        <label style="font-weight:600;display:block;margin-bottom:8px">Rows</label><div class="rep-list" id="rws">${(c?.rows || [{}, {}, {}]).map(row).join('')}</div><button type="button" class="btn sm ghost" id="arw" style="margin:8px 0 14px">${ic('plus')} Add row</button>
        <div class="field"><label>Summary for staff</label><input class="input" id="su" value="${esc(c?.summary)}"></div>
        <label class="check"><span class="switch"><input type="checkbox" id="pb" ${c?.published !== false ? 'checked' : ''}><span></span></span>Published in the Store App</label><div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Save</button>`,
      onMount: x => { const wire = () => x.qa('[data-rm]').forEach(b => b.onclick = () => b.closest('[data-cr]').remove()); x.q('#arw').onclick = () => { x.q('#rws').insertAdjacentHTML('beforeend', row()); wire(); }; wire(); }
    });
    m.q('#sv').onclick = async () => {
      const rows = m.qa('[data-cr]').map(r => ({ aspect: r.querySelector('[data-k="aspect"]').value.trim(), left: r.querySelector('[data-k="left"]').value.trim(), right: r.querySelector('[data-k="right"]').value.trim() })).filter(r => r.aspect);
      try { await save(D, 'comparisons', c, { title: m.q('#ti').value.trim(), leftId: m.q('#lf').value, rightId: m.q('#rt').value, rows, summary: m.q('#su').value.trim(), published: m.q('#pb').checked }, 'Comparison saved'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }

  // ---------- To-Do tasks for stores (Phase 2) ----------
  async function todos(page, _, D) {
    const S = D.S;
    loading(page);
    let list;
    try { list = await api('todos'); } catch (ex) { page.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; return; }
    const edit = canP(D, 'notify');
    const today = new Date().toISOString().slice(0, 10);
    page.innerHTML = `<div class="page-h"><div><h1>To-Do Tasks</h1><p>Assign tasks to all stores, cities or selected stores. Stores tick them off in the Store App's To-Do List.</p></div><div class="acts">${edit ? `<button class="btn" id="add">${ic('plus')} Assign task</button>` : ''}</div></div>
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Task</th><th>Assigned to</th><th>Due</th><th>Completed</th><th></th></tr></thead><tbody>${list.map(t => `<tr class="click" data-v="${t.id}"><td><b>${esc(t.title)}</b>${t.priority === 'high' ? ' <span class="badge red">High</span>' : ''}<br><small class="muted">${esc(t.createdByName || '')} · ${fmtDate(t.createdAt)}</small></td><td>${t.scope === 'all' ? 'All stores' : t.scope === 'cities' ? esc(t.cityIds.map(id => cityOf(S, id).name).join(', ')) : t.targetCount + ' store(s)'}</td><td class="${t.dueDate && t.dueDate < today && t.doneCount < t.targetCount ? 'bad' : 'muted'}">${t.dueDate ? fmtDate(t.dueDate, false) : '—'}</td><td><div class="progress" style="width:120px"><i style="width:${t.targetCount ? t.doneCount / t.targetCount * 100 : 0}%"></i></div><small>${t.doneCount} of ${t.targetCount}</small></td><td><div class="row-actions">${edit ? `<button class="btn sm danger" data-del="${t.id}" aria-label="Delete">${ic('trash')}</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">No tasks assigned yet</div></td></tr>'}</tbody></table></div></div>`;
    page.querySelectorAll('[data-v]').forEach(tr => tr.onclick = e => { if (e.target.closest('button')) return; const t = list.find(x => x.id === tr.dataset.v); modal({ title: t.title, body: `${t.details ? `<p style="margin-bottom:12px">${esc(t.details)}</p>` : ''}<div class="table-wrap"><table class="t"><thead><tr><th>Store</th><th>Status</th></tr></thead><tbody>${t.stores.map(s => `<tr><td>${esc(s.name)}</td><td>${s.done ? `<span class="badge viewed">Done</span> <small class="muted">${fmtDate(s.done.at)}${s.done.by ? ' · ' + esc(s.done.by) : ''}</small>` : '<span class="badge gray">Open</span>'}</td></tr>`).join('')}</tbody></table></div>` }); });
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Delete this task for all stores?', { danger: true, ok: 'Delete' }))) return; try { await api('todos/' + b.dataset.del, { method: 'DELETE' }); toast('Task deleted'); todos(page, _, D); } catch (ex) { toast(ex.message, 'error'); } });
    const add = page.querySelector('#add');
    if (add) add.onclick = () => {
      const allStores = isAdmin(D) || (S.me.access || {}).stores === 'all';
      const m = modal({
        title: 'Assign task', size: 'wide',
        body: `<div class="form-grid"><div class="field full"><label>Task *</label><input class="input" id="ti" maxlength="160" placeholder="e.g. Set up the new Titan Edge display"></div>
          <div class="field full"><label>Details</label><textarea class="textarea" id="de" rows="2"></textarea></div>
          <div class="field"><label>Due date</label><input class="input" type="date" id="du" min="${today}"></div><div class="field"><label>Priority</label><select class="select" id="pr"><option value="normal">Normal</option><option value="high">High</option></select></div>
          <div class="field full"><label>Send to</label><select class="select" id="sc">${allStores ? '<option value="all">All stores</option><option value="cities">Selected cities</option>' : ''}<option value="stores">Selected stores</option></select></div></div>
          <div class="store-pick hidden" id="cp">${(S.cities || []).map(c => `<label class="check"><input type="checkbox" value="${c.id}">${esc(c.name)}</label>`).join('')}</div>
          <div class="store-pick ${allStores ? 'hidden' : ''}" id="sp">${S.stores.filter(s => s.active).map(s => `<label class="check"><input type="checkbox" value="${s.id}">${esc(s.name)}</label>`).join('')}</div><div class="err modal-err"></div>`,
        foot: '<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Assign task</button>',
        onMount: x => { x.q('#sc').onchange = e => { x.q('#cp').classList.toggle('hidden', e.target.value !== 'cities'); x.q('#sp').classList.toggle('hidden', e.target.value !== 'stores'); }; }
      });
      m.q('#sv').onclick = async () => {
        try { await api('todos', { body: { title: m.q('#ti').value, details: m.q('#de').value, dueDate: m.q('#du').value, priority: m.q('#pr').value, scope: m.q('#sc').value, cityIds: m.qa('#cp input:checked').map(i => i.value), storeIds: m.qa('#sp input:checked').map(i => i.value) } }); m.close(); toast('Task assigned'); todos(page, _, D); }
        catch (ex) { m.q('.modal-err').textContent = ex.message; }
      };
    };
  }

  window.Hub = { catalogue, cities, employees, transfers, assessments, tests, features, latest, editModel, history, SEG, mechanisms, todos };
})();
