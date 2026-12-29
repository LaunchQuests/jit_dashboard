/* Admin Dashboard – manage stores, catalogue, reports, users and access */
(function () {
  const { ic, esc, api, toast, modal, confirmBox, fmtDate, monthLabel, curMonth, scoreCls, watchArt, watchSVG, reportViewer, uploadFile, fileSize, inr, initials } = UI;
  const { tile, DECO } = Dash;
  const { save, del, errBox, uploader, storeForm, brandForm, modelForm, lookEditor, wireLook, mysteryForm } = Forms;
  const storeOf = (S, id) => S.stores.find(s => s.id === id);
  const brandOf = (S, id) => S.brands.find(b => b.id === id);
  const MOD_LABEL = { stores: 'Stores & Reports', training: 'Product Training', reports_training: 'In-Store Training Reports', reports_mystery: 'Mystery Shopping Reports', notify: 'Send Notification', updates: 'Product Updates', help: 'Help & Resources', manage_stores: 'Add & edit stores', manage_products: 'Add & edit products / training', upload_reports: 'Add & edit reports (mystery shopping import)', assessments: 'Assessment reports, employees & transfers' };
  const HL_ICONS = ['gem', 'shield', 'cog', 'droplet', 'users', 'star', 'clock', 'heart', 'tag', 'activity', 'layers', 'link'];
  const lines = v => String(v || '').split('\n').map(s => s.trim()).filter(Boolean);
  const val = (m, s) => m.q(s).value.trim();
  // Phase 2: Super Admin grants individual permissions to other admins
  const PERM_LABEL = { ms_view: 'View mystery shopping reports', ms_link: 'Create & share the mystery shopping link', training_reports: 'View in-store training reports', reports_upload: 'Upload & edit reports', products: 'Product management', brand_story: 'Brand story management', videos: 'Product video management', mechanisms: 'Mechanism management', stores: 'Store & city management', notify: 'Send store notifications & tasks', assessments: 'Assessments, employees & transfers', content: 'Tests, help & resources' };
  const can = (S, p) => !!(S.me.super || (S.perms || []).includes(p));
  const PAGE_OK = { dashboard: () => true, stores: S => can(S, 'stores'), cities: S => can(S, 'stores'), employees: S => can(S, 'assessments'), transfers: S => can(S, 'assessments'), assessments: S => can(S, 'assessments'), tests: S => can(S, 'content'), models: S => can(S, 'products') || can(S, 'videos'), brands: S => can(S, 'products') || can(S, 'brand_story'), features: S => can(S, 'products'), latest: S => can(S, 'products'), mechanisms: S => can(S, 'mechanisms'), reports: S => can(S, 'ms_view') || can(S, 'training_reports') || can(S, 'reports_upload'), mystery: S => S.me.super || can(S, 'ms_link'), updates: S => can(S, 'products'), notifications: S => can(S, 'notify'), todos: S => can(S, 'notify'), users: S => !!S.me.super, help: S => can(S, 'content'), settings: S => !!S.me.super };
  const sw = (id, on, label) => `<label class="check"><span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></span>${label}</label>`;

  // ---------- Dashboard ----------
  function dashboard(page, _, D) {
    const S = D.S, m = curMonth();
    const thisMonth = S.reports.filter(r => r.month === m);
    const withoutReport = S.stores.filter(s => s.active && !thisMonth.some(r => r.storeId === s.id && r.type === 'mystery'));
    const total = S.brands.reduce((t, b) => t + (b.count || 0), 0), withVideo = S.models.filter(x => x.videoFileId || x.videoUrl).length;
    page.innerHTML = `
      <section class="dhero">${watchArt({ look: { case: 'gold', dial: '#1d3561', strap: 'leather-blue' } }, 'JIT')}<div class="in"><h1>${UI.greeting()},<br>${esc(S.me.name)}</h1><p>Manage stores, product content, reports and access from one place.</p></div><div class="slogan">STRONGER<br>STORES<br>STRONGER<br><i></i>BRAND</div></section>
      <div class="tiles t4">
        ${tile({ href: '#/stores', color: 'blue', icon: 'store', title: 'Stores', desc: 'Add, edit, deactivate stores and reset logins', stats: [{ v: S.stores.length, l: 'Total' }, { v: S.stores.filter(s => !s.active).length, l: 'Inactive', alert: S.stores.some(s => !s.active) }], art: DECO.store })}
        ${tile({ href: '#/models', color: 'orange', icon: 'watch', title: 'Brands &amp; Models', desc: 'Product content, images and training videos', stats: [{ v: S.brands.length, l: 'Brands' }, { v: total.toLocaleString('en-IN'), l: 'Watches' }], art: watchArt({ look: { case: 'steel', dial: '#1f3a72', strap: 'bracelet' } }, 'Timex') })}
        ${tile({ href: '#/reports', color: 'red', icon: 'upload', title: 'Upload Reports', desc: 'Training &amp; mystery shopping reports per store', stats: [{ v: thisMonth.length, l: 'This Month' }, { v: withoutReport.length, l: 'Stores pending', alert: !!withoutReport.length }], art: DECO.report('#e5383b') })}
        ${tile({ href: S.me.super ? '#/users' : '#/mechanisms', color: 'green', icon: 'users', title: 'Users &amp; Access', desc: 'Users, store access and module permissions', stats: [{ v: (S.users || []).filter(u => u.role === 'management').length, l: 'Mgmt users' }, { v: (S.users || []).filter(u => u.role === 'admin').length, l: 'Admins' }], art: DECO.users })}
      </div>
      <div class="tiles t3" style="margin-top:14px">
        ${tile({ href: '#/notifications', color: 'purple', icon: 'send', title: 'Send Notification', desc: 'Message all stores, selected stores or management', art: DECO.phone, short: true })}
        ${tile({ href: '#/updates', color: 'teal', tint: 'sky', icon: 'box', title: 'Product Updates', desc: 'Publish launches, brand updates and materials', art: watchArt({ look: { case: 'steel', dial: '#111', strap: 'bracelet', chrono: true } }, 'Tissot'), short: true })}
        ${tile({ href: '#/help', color: 'navy', tint: 'gray', icon: 'book', title: 'Help &amp; Resources', desc: 'FAQs and guides for stores and management', art: DECO.books, short: true })}
      </div>
      <div class="grid-2" style="margin-top:16px">
        <div class="card"><div class="card-h"><h3>Recently uploaded reports</h3><a href="#/reports" style="font-size:14.5px">View All</a></div><div class="rlist" style="padding:6px 18px 10px">${S.reports.slice(0, 6).map(r => `<div class="rrow" data-rid="${r.id}"><div class="ic ${r.type === 'mystery' ? 'red' : 'blue'}">${ic(r.type === 'mystery' ? 'clip' : 'file')}</div><div class="st">${esc(storeOf(S, r.storeId)?.name || '—')}</div><div class="ti">${esc(r.title)}</div><div class="dt">${fmtDate(r.createdAt)}</div><span class="badge ${r.viewCount ? 'viewed' : 'gray'}">${r.viewCount ? 'Viewed' : 'Unread'}</span>${ic('right')}</div>`).join('') || '<div class="empty">No reports yet</div>'}</div></div>
        <div class="card"><div class="card-h"><h3>Needs attention</h3></div><div style="padding:4px 0">
          <a class="upd" href="#/reports" style="color:inherit"><div class="ic red">${ic('clip')}</div><div><b>${withoutReport.length} store(s)</b><p class="muted" style="font-size:13.5px">without a mystery shopping report for ${monthLabel(m)}</p></div></a>
          <a class="upd" href="#/models" style="color:inherit"><div class="ic orange">${ic('video')}</div><div><b>${withVideo} of ${total.toLocaleString('en-IN')} watches</b><p class="muted" style="font-size:13.5px">have a training video – the rest use the automatic presentation. Add YouTube links in the Product Catalogue.</p></div></a>
          <a class="upd" href="#/models" style="color:inherit"><div class="ic blue">${ic('refresh')}</div><div><b>Catalogue ${S.catalog && S.catalog.lastSync ? 'synced ' + fmtDate(S.catalog.lastSync) : 'not synced yet'}</b><p class="muted" style="font-size:13.5px">Products, photos and prices from justintime.in update automatically every day.</p></div></a>
          <a class="upd" href="#/assessments" style="color:inherit"><div class="ic green">${ic('clip')}</div><div><b>Assessment reports</b><p class="muted" style="font-size:13.5px">Employee test results from every store, with Excel export.</p></div></a>
        </div></div>
      </div>`;
    page.querySelectorAll('[data-rid]').forEach(el => el.onclick = () => viewReport(D, S.reports.find(x => x.id === el.dataset.rid)));
    // admins see only the tiles and shortcuts their permissions allow
    page.querySelectorAll('a[href^="#/"]').forEach(a => { const k = a.getAttribute('href').slice(2).split('/')[0]; if (PAGE_OK[k] && !PAGE_OK[k](S)) a.remove(); });
    if (!PAGE_OK.reports(S)) page.querySelectorAll('.grid-2 > .card:first-child').forEach(c => c.remove());
  }

  // ---------- Stores ----------
  function stores(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Stores</h1><p>Add or remove stores, update details and reset store logins.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} Add store</button></div></div>
      <div id="rrq"></div>
      <div class="card"><div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search stores…"></label><select class="select" id="ci"><option value="">All cities</option>${(S.cities || []).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><select class="select" id="st"><option value="">All statuses</option><option value="1">Active</option><option value="0">Inactive</option></select></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Store</th><th>City</th><th>Manager</th><th>Phone</th><th>Reports</th><th>Active</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
    const draw = () => {
      const q = page.querySelector('#q').value.toLowerCase(), st = page.querySelector('#st').value, ci = page.querySelector('#ci').value;
      page.querySelector('#tb').innerHTML = S.stores.filter(s => (!st || String(+s.active) === st) && (!ci || s.cityId === ci) && (s.name + ' ' + (s.code || '') + ' ' + (s.manager || '') + ' ' + (s.address || '')).toLowerCase().includes(q)).map(s => `<tr>
        <td><div class="cell-flex"><div class="avatar" style="width:38px;height:38px;border-radius:10px;background:var(--navy-700)">${ic('store')}</div><div><b>${esc(s.name)}</b><small>${esc([s.code, s.address].filter(Boolean).join(' · '))}</small></div></div></td>
        <td>${esc(s.city || '—')}</td><td>${esc(s.manager || '—')}</td><td>${esc(s.phone || '—')}</td><td>${S.reports.filter(r => r.storeId === s.id).length}</td>
        <td><label class="switch" title="Active"><input type="checkbox" data-act="${s.id}" ${s.active ? 'checked' : ''}><span></span></label></td>
        <td><div class="row-actions"><button class="btn sm ghost" data-rl="${s.id}" title="Create a password reset link">${ic('lock')}</button><button class="btn sm ghost" data-up="${s.id}" title="Upload report">${ic('upload')}</button><button class="btn sm ghost" data-ed="${s.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-del="${s.id}" aria-label="Delete">${ic('trash')}</button></div></td></tr>`).join('') || '<tr><td colspan="7"><div class="empty">No stores</div></td></tr>';
      page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => storeForm(D, storeOf(S, b.dataset.ed)));
      page.querySelectorAll('[data-up]').forEach(b => b.onclick = () => reportForm(D, null, b.dataset.up));
      page.querySelectorAll('[data-rl]').forEach(b => b.onclick = async () => { const st = storeOf(S, b.dataset.rl); if (!(await confirmBox(`Create a one-time password reset link for ${st.name}? Any earlier link for this store stops working.`, { ok: 'Create link' }))) return; try { showResetLink(await api('admin/reset-link/' + st.id, { body: {} })); } catch (ex) { toast(ex.message, 'error'); } });
      page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'stores', storeOf(S, b.dataset.del), 'This permanently removes the store, all of its reports and training progress.'));
      page.querySelectorAll('[data-act]').forEach(c => c.onchange = async () => { try { await api('stores/' + c.dataset.act, { method: 'PUT', body: { active: c.checked } }); toast(c.checked ? 'Store activated' : 'Store deactivated – its logins are signed out'); D.redraw(); } catch (ex) { toast(ex.message, 'error'); } });
    };
    page.querySelector('#q').oninput = draw; page.querySelector('#st').onchange = draw; page.querySelector('#ci').onchange = draw;
    page.querySelector('#add').onclick = () => storeForm(D);
    draw();
    resetRequests(page.querySelector('#rrq'));
  }
  // admin-approved store password reset (Phase 2)
  function showResetLink(r, phone) {
    const msg = `Just In Time Training Hub – password reset for ${r.storeName}.\nOpen this secure link within ${r.expiresInHours} hours to set a new store password (it works once):\n${r.url}`;
    const wa = 'https://wa.me/' + (phone ? String(phone).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1') : '') + '?text=' + encodeURIComponent(msg);
    const m = modal({ title: 'Password reset link', size: 'sm', body: `<p class="muted" style="margin-bottom:10px">Share this link with the ${esc(r.storeName)} manager. It works once and expires in ${r.expiresInHours} hours. It is shown only now.</p><div class="ms-url"><input class="input" id="lu" readonly value="${esc(r.url)}"></div>`, foot: `<button class="btn ghost" id="cp">${ic('copy')} Copy link</button><a class="btn wa" href="${wa}" target="_blank" rel="noopener">${ic('share')} Share on WhatsApp</a>` });
    m.q('#cp').onclick = async () => { try { await navigator.clipboard.writeText(r.url); } catch { m.q('#lu').select(); document.execCommand('copy'); } toast('Link copied'); };
  }
  async function resetRequests(host) {
    let list = [];
    try { list = await api('admin/reset-requests'); } catch { return; }
    const pend = list.filter(r => r.status === 'pending');
    if (!pend.length) { host.innerHTML = ''; return; }
    host.innerHTML = `<div class="card" style="margin-bottom:16px"><div class="card-h"><h3>${ic('lock')} Password reset requests <span class="badge new">${pend.length}</span></h3></div><div class="table-wrap"><table class="t"><thead><tr><th>Store</th><th>Requested by</th><th>Note</th><th>When</th><th></th></tr></thead><tbody>${pend.map(r => `<tr><td><b>${esc(r.storeName)}</b></td><td>${esc(r.name)}${r.phone ? `<br><small class="muted">${esc(r.phone)}</small>` : ''}</td><td class="muted">${esc(r.note || '—')}</td><td class="muted">${fmtDate(r.updatedAt || r.createdAt)}</td><td><div class="row-actions"><button class="btn sm ghost" data-rj="${r.id}">Reject</button><button class="btn sm green" data-ap="${r.id}">${ic('check')} Approve &amp; create link</button></div></td></tr>`).join('')}</tbody></table></div></div>`;
    host.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { const rq = pend.find(x => x.id === b.dataset.ap); try { const r = await api(`admin/reset-requests/${rq.id}/approve`, { body: {} }); showResetLink(r, rq.phone); resetRequests(host); } catch (ex) { toast(ex.message, 'error'); } });
    host.querySelectorAll('[data-rj]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Reject this password reset request?', { ok: 'Reject' }))) return; await api(`admin/reset-requests/${b.dataset.rj}/reject`, { body: {} }).catch(ex => toast(ex.message, 'error')); resetRequests(host); });
  }
  // ---------- Brands ----------
  function brands(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Brands</h1><p>Brands shown in the Store App, in this order.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} Add brand</button></div></div>
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Brand</th><th>Test category</th><th>Watches</th><th>Type</th><th>Order</th><th></th></tr></thead><tbody>${S.brands.map((b, i) => `<tr>
      <td><div class="cell-flex"><div class="thumb">${watchArt(b.imageFileId ? b : b.imageUrl ? { imageUrl: b.imageUrl } : { look: b.look }, b.name)}</div><div><b>${esc(b.name)}</b>${b.active === false ? '<small>Hidden from stores</small>' : ''}</div></div></td><td class="muted">${esc(Hub.SEG[b.segment] || '—')}</td><td>${(b.count || 0).toLocaleString('en-IN')}</td><td>${b.inHouse ? '<span class="badge purple">In-house</span>' : '<span class="badge gray">Partner</span>'}</td>
      <td><div style="display:flex;gap:4px"><button class="icon-btn" data-mv="${b.id}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move up" style="transform:rotate(-90deg)">${ic('right')}</button><button class="icon-btn" data-mv="${b.id}" data-d="1" ${i < S.brands.length - 1 ? '' : 'disabled'} aria-label="Move down" style="transform:rotate(90deg)">${ic('right')}</button></div></td>
      <td><div class="row-actions"><a class="btn sm ghost" href="#/models/${b.id}">${ic('watch')} Models</a><button class="btn sm ghost" data-ed="${b.id}">${ic('edit')} Edit</button><button class="btn sm danger" data-del="${b.id}" aria-label="Delete">${ic('trash')}</button></div></td></tr>`).join('') || '<tr><td colspan="6"><div class="empty">No brands</div></td></tr>'}</tbody></table></div></div>`;
    page.querySelector('#add').onclick = () => brandForm(D);
    page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => brandForm(D, brandOf(S, b.dataset.ed)));
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'brands', brandOf(S, b.dataset.del), 'Delete this brand? Brands with watches imported from justintime.in cannot be deleted – switch them off instead (Edit → Active).'));
    page.querySelectorAll('[data-mv]').forEach(b => b.onclick = async () => {
      const list = [...S.brands], i = list.findIndex(x => x.id === b.dataset.mv), j = i + Number(b.dataset.d);
      [list[i], list[j]] = [list[j], list[i]];
      await Promise.all(list.map((x, k) => x.order !== k ? api('brands/' + x.id, { method: 'PUT', body: { order: k } }) : null));
      D.redraw();
    });
  }
  // ---------- Reports ----------
  function reports(page, _, D) {
    const S = D.S;
    const months = [...new Set(S.reports.map(r => r.month))].sort().reverse();
    page.innerHTML = `<div class="page-h"><div><h1>Reports</h1><p>Upload month-wise In-Store Training and Mystery Shopping reports for each store.</p></div><div class="acts"><button class="btn ghost" id="bulk">${ic('layers')} Bulk upload</button><button class="btn ghost" id="addms">${ic('clip')} Mystery shopping report</button><button class="btn" id="add">${ic('upload')} Upload report</button></div></div>
      <div class="card"><div class="filters"><label class="search"><span class="sr">Search</span>${ic('search')}<input class="input" id="q" placeholder="Search…"></label>
      <select class="select" id="ty"><option value="">All types</option><option value="training">In-Store Training</option><option value="mystery">Mystery Shopping</option></select>
      <select class="select" id="st"><option value="">All stores</option>${S.stores.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
      <select class="select" id="mo"><option value="">All months</option>${months.map(m => `<option value="${m}">${monthLabel(m)}</option>`).join('')}</select></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Store</th><th>Report</th><th>Type</th><th>Month</th><th>Score</th><th>File</th><th>Seen by mgmt</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
    const draw = () => {
      const q = page.querySelector('#q').value.toLowerCase(), ty = page.querySelector('#ty').value, st = page.querySelector('#st').value, mo = page.querySelector('#mo').value;
      page.querySelector('#tb').innerHTML = S.reports.filter(r => (!ty || r.type === ty) && (!st || r.storeId === st) && (!mo || r.month === mo) && ((storeOf(S, r.storeId)?.name || '') + ' ' + r.title).toLowerCase().includes(q)).slice(0, 500).map(r => `<tr class="click" data-v="${r.id}">
        <td><b>${esc(storeOf(S, r.storeId)?.name || '—')}</b></td><td>${esc(r.title)}${r.refId ? `<br><small class="muted">${esc(r.refId)}${r.source === 'link' ? ' · via shopper link' : ''}</small>` : ''}</td><td>${r.type === 'mystery' ? '<span class="badge new">Mystery</span>' : '<span class="badge blue">Training</span>'}</td><td>${monthLabel(r.month)}</td>
        <td>${r.score != null && r.score !== '' ? `<span class="score ${scoreCls(r.score)}">${r.score}%</span>` : '—'}</td><td>${r.fileId ? ic('file') : ''}${(r.photos || []).length ? ` ${ic('image')}<small>${r.photos.length}</small>` : ''}${!r.fileId && !(r.photos || []).length ? '<span class="muted">—</span>' : ''}</td><td>${r.viewCount ? `<span class="badge viewed">${r.viewCount}</span>` : '<span class="badge gray">0</span>'}</td>
        <td><div class="row-actions">${can(S, 'reports_upload') ? `<button class="btn sm ghost" data-ed="${r.id}" aria-label="Edit">${ic('edit')}</button>` : ''}${r.type !== 'mystery' && can(S, 'reports_upload') ? `<button class="btn sm danger" data-del="${r.id}" aria-label="Delete">${ic('trash')}</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="8"><div class="empty">No reports found</div></td></tr>';
      page.querySelectorAll('[data-v]').forEach(tr => tr.onclick = e => { if (e.target.closest('button')) return; viewReport(D, S.reports.find(x => x.id === tr.dataset.v)); });
      page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const r = S.reports.find(x => x.id === b.dataset.ed); (r.type === 'mystery' ? mysteryForm : reportForm)(D, r); });
      page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => softDeleteReport(D, S.reports.find(x => x.id === b.dataset.del)));
    };
    page.querySelectorAll('#q,#ty,#st,#mo').forEach(el => (el.oninput = el.onchange = draw));
    page.querySelector('#add').onclick = () => reportForm(D);
    page.querySelector('#addms').onclick = () => mysteryForm(D);
    page.querySelector('#bulk').onclick = () => bulkUpload(D);
    if (!can(S, 'reports_upload')) page.querySelectorAll('#add,#addms,#bulk').forEach(b => b.remove());
    draw();
  }
  // Report details – the Super Admin deletes mystery shopping reports from here (soft delete, recoverable)
  function viewReport(D, r) {
    const S = D.S;
    const canDel = r.type === 'mystery' ? !!S.me.super : can(S, 'reports_upload');
    return reportViewer(r, storeOf(S, r.storeId), S.files[r.fileId], { onDelete: canDel ? (rep, mm) => softDeleteReport(D, rep, mm) : null });
  }
  function softDeleteReport(D, r, viewer) {
    const st = storeOf(D.S, r.storeId);
    const m = modal({
      title: 'Delete report?', size: 'sm',
      body: `<p><b>${esc(r.title)}</b>${r.refId ? ' · ' + esc(r.refId) : ''}<br><span class="muted">${esc(st ? st.name : '')} · ${monthLabel(r.month)}</span></p><p class="muted" style="margin:10px 0">The report will be removed from all reports, store statistics, averages, graphs and exports. It is archived, not erased – the Super Admin can restore it from Mystery Shopping → Deleted reports.</p><div class="field"><label for="dr">Reason for deleting *</label><textarea class="textarea" id="dr" rows="2" placeholder="e.g. Duplicate submission, wrong store selected"></textarea></div><div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="ok">${ic('trash')} Delete report</button>`
    });
    m.q('#ok').onclick = async () => {
      try { await api(`reports/${r.id}/delete`, { body: { reason: m.q('#dr').value } }); m.close(); viewer && viewer.close(); toast('Report deleted – recorded in the audit log'); await D.refresh(); D.redraw(); }
      catch (ex) { m.q('.modal-err').textContent = ex.message; }
    };
  }

  // ---------- Mystery Shopping: reusable link, scoring, deleted reports & audit (Phase 2) ----------
  async function mystery(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Mystery Shopping</h1><p>One reusable form link for every mystery shopper. Each submission becomes its own report with a unique reference ID.</p></div><div class="acts"><a class="btn ghost" href="#/reports">${ic('file')} View reports</a></div></div>
      <div class="grid-2 eq"><div id="lnk"><div class="card pad"><div class="loading-box"><span class="spin"></span>Loading…</div></div></div><div id="how"></div></div>
      ${S.me.super ? '<div id="scr" style="margin-top:16px"></div><div id="dlt" style="margin-top:16px"></div>' : ''}`;
    page.querySelector('#how').innerHTML = `<div class="card pad"><h3 style="font-size:18px">How it works</h3><ol class="steps" style="margin-top:10px"><li>Copy the link or share it on WhatsApp with any mystery shopper – the same link works for everyone.</li><li>The shopper chooses the city and store, scores each section, adds notes and optional photos.</li><li>Each submission creates a separate report (e.g. MS-${new Date().getFullYear()}-000123) for that store, visible to management with access.</li><li>If the link is shared too widely, the Super Admin resets it. The old link stops working; earlier reports stay.</li></ol></div>`;
    const drawLink = async () => {
      const host = page.querySelector('#lnk');
      try {
        const l = await api('ms-link');
        const msg = `Just In Time – Mystery Shopping form\nPlease use this link to submit your store visit report:\n${l.url}`;
        host.innerHTML = `<div class="card pad ms-link"><div class="ml-h"><span class="ic navy">${ic('link')}</span><div class="grow"><h3>Mystery Shopping Form Link</h3><span class="badge viewed">● Active Link</span></div></div>
          <div class="ms-url"><input class="input" id="lu" readonly value="${esc(l.url)}" aria-label="Mystery shopping link"></div>
          <div class="ml-acts"><button class="btn" id="cp">${ic('copy')} Copy Link</button><button class="btn ghost" id="sh">${ic('share')} Share</button><a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a></div>
          <p class="muted" style="font-size:13.5px;margin-top:10px">Active since ${fmtDate(l.createdAt)} · ${l.submissions} submission${l.submissions === 1 ? '' : 's'} on this link</p>
          ${l.canReset ? `<div class="ml-reset"><div class="grow"><b>${ic('refresh')} Reset / Generate New Link</b><p class="muted">Invalidates the previous link and creates a new reusable link. Earlier reports are kept.</p></div><button class="btn danger sm" id="rs">Reset link</button></div>` : '<p class="help" style="margin-top:10px">Only the Super Admin can reset this link.</p>'}</div>`;
        host.querySelector('#cp').onclick = async () => { try { await navigator.clipboard.writeText(l.url); } catch { host.querySelector('#lu').select(); document.execCommand('copy'); } toast('Link copied'); };
        host.querySelector('#sh').onclick = async () => { if (navigator.share) { try { await navigator.share({ title: 'Just In Time – Mystery Shopping', text: 'Please use this link to submit your store visit report:', url: l.url }); } catch { /* cancelled */ } } else { window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener'); } };
        const rs = host.querySelector('#rs');
        if (rs) rs.onclick = async () => { if (!(await confirmBox('The current link will stop working immediately. Shoppers will need the new link. Earlier reports are not affected.', { danger: true, ok: 'Reset link', title: 'Reset the mystery shopping link?' }))) return; try { await api('ms-link/reset', { body: {} }); toast('New link created – the old link no longer works'); drawLink(); } catch (ex) { toast(ex.message, 'error'); } };
      } catch (ex) { host.innerHTML = `<div class="card pad"><div class="err">${esc(ex.message)}</div></div>`; }
    };
    drawLink();
    if (!S.me.super) return;
    // scoring configuration
    const drawScoring = async () => {
      const host = page.querySelector('#scr');
      const sc = await api('ms-scoring');
      const row = (x = { name: '', max: 10 }) => `<div class="rep-item" data-sr><div class="two" style="grid-template-columns:1fr 120px"><input class="input" data-k="name" placeholder="Section name" value="${esc(x.name)}"><input class="input" data-k="max" type="number" min="1" max="100" value="${esc(x.max)}" aria-label="Maximum points"></div><button type="button" class="icon-btn" data-rm aria-label="Remove">${ic('trash')}</button></div>`;
      host.innerHTML = `<div class="card pad"><div class="ml-h"><span class="ic navy">${ic('settings')}</span><div class="grow"><h3>Scoring configuration</h3><p class="muted" style="font-size:13.5px">Super Admin only. The shopper gives points per section; the overall score is the percentage of total points.</p></div></div>
        <div class="sc-head"><span>Section</span><span>Max points</span></div><div class="rep-list" id="srl">${sc.sections.map(row).join('')}</div>
        <div style="display:flex;gap:12px;align-items:end;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn sm ghost" id="asr">${ic('plus')} Add section</button><div class="field" style="margin:0"><label for="pm">Pass mark (%)</label><input class="input" id="pm" type="number" min="0" max="100" value="${esc(sc.passMark ?? 75)}" style="width:110px"></div><span class="grow"></span><span class="muted" id="tot"></span><button class="btn" id="ssv">${ic('check')} Save scoring</button></div>
        ${sc.updatedAt ? `<p class="help" style="margin-top:8px">Last changed ${fmtDate(sc.updatedAt)} by ${esc(sc.updatedBy || '')}. Changes apply to new submissions; existing reports keep their scores.</p>` : ''}</div>`;
      const wire = () => { host.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { b.closest('[data-sr]').remove(); tot(); }); host.querySelectorAll('[data-k="max"]').forEach(i => i.oninput = tot); };
      const tot = () => { host.querySelector('#tot').textContent = 'Total ' + [...host.querySelectorAll('[data-k="max"]')].reduce((t, i) => t + (Number(i.value) || 0), 0) + ' points'; };
      host.querySelector('#asr').onclick = () => { host.querySelector('#srl').insertAdjacentHTML('beforeend', row()); wire(); tot(); };
      wire(); tot();
      host.querySelector('#ssv').onclick = async () => {
        const sections = [...host.querySelectorAll('[data-sr]')].map(r => ({ name: r.querySelector('[data-k="name"]').value.trim(), max: Number(r.querySelector('[data-k="max"]').value) })).filter(x => x.name);
        try { await api('ms-scoring', { method: 'PUT', body: { sections, passMark: host.querySelector('#pm').value } }); D.S.settings.msScoring = { ...(D.S.settings.msScoring || {}), sections }; toast('Scoring saved'); drawScoring(); } catch (ex) { toast(ex.message, 'error'); }
      };
    };
    drawScoring().catch(ex => { page.querySelector('#scr').innerHTML = `<div class="card pad err">${esc(ex.message)}</div>`; });
    // deleted reports + audit
    const drawDeleted = async () => {
      const host = page.querySelector('#dlt');
      const [dl, au] = await Promise.all([api('admin/reports-deleted'), api('admin/report-audit')]);
      host.innerHTML = `<div class="grid-2 eq"><div class="card"><div class="card-h"><h3>${ic('trash')} Deleted reports (${dl.length})</h3></div><div class="table-wrap"><table class="t"><thead><tr><th>Report</th><th>Store</th><th>Deleted</th><th></th></tr></thead><tbody>${dl.map(r => `<tr class="click" data-dv="${r.id}"><td><b>${esc(r.refId || r.title)}</b><br><small class="muted">${monthLabel(r.month)} · ${r.score != null ? r.score + '%' : '—'}</small></td><td>${esc(storeOf(S, r.storeId)?.name || '—')}</td><td><small>${fmtDate(r.deletedAt)}<br>${esc(r.deletedByName || '')}</small></td><td><button class="btn sm" data-rs="${r.id}">${ic('refresh')} Restore</button></td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">No deleted reports</div></td></tr>'}</tbody></table></div></div>
        <div class="card"><div class="card-h"><h3>${ic('clock')} Deletion audit log</h3></div><div class="table-wrap"><table class="t"><thead><tr><th>Action</th><th>Report</th><th>When / who</th><th>Reason</th></tr></thead><tbody>${au.slice(0, 200).map(a => `<tr><td><span class="badge ${a.action === 'deleted' ? 'red' : a.action === 'restored' ? 'viewed' : 'blue'}">${a.action === 'link-reset' ? 'Link reset' : a.action[0].toUpperCase() + a.action.slice(1)}</span></td><td>${a.reportId ? `<b>${esc(a.refId || a.title || a.reportId)}</b><br><small class="muted">${esc(a.storeName || '')}</small>` : '<span class="muted">Mystery shopping link</span>'}</td><td><small>${fmtDate(a.at)}<br>${esc(a.by)}</small></td><td class="muted">${esc(a.reason || '—')}</td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">Nothing recorded yet</div></td></tr>'}</tbody></table></div></div></div>`;
      host.querySelectorAll('[data-rs]').forEach(b => b.onclick = async e => { e.stopPropagation(); if (!(await confirmBox('Restore this report? It will appear again in reports, statistics and exports.', { ok: 'Restore' }))) return; try { await api(`reports/${b.dataset.rs}/restore`, { body: {} }); toast('Report restored'); await D.refresh(); drawDeleted(); } catch (ex) { toast(ex.message, 'error'); } });
      host.querySelectorAll('[data-dv]').forEach(tr => tr.onclick = e => { if (e.target.closest('button')) return; const r = dl.find(x => x.id === tr.dataset.dv); reportViewer(r, storeOf(S, r.storeId), S.files[r.fileId] || null, { onRestore: async (rep, mm) => { await api(`reports/${rep.id}/restore`, { body: {} }); mm.close(); toast('Report restored'); await D.refresh(); drawDeleted(); } }); });
    };
    drawDeleted().catch(ex => { page.querySelector('#dlt').innerHTML = `<div class="card pad err">${esc(ex.message)}</div>`; });
  }
  function secRow(k = '', v = '') { return `<div class="rep-item" data-sec><div class="two" style="grid-template-columns:1fr 110px"><input class="input" data-k="k" placeholder="Section, e.g. Product Knowledge" value="${esc(k)}"><input class="input" data-k="v" type="number" min="0" max="100" placeholder="%" value="${esc(v)}"></div><button type="button" class="icon-btn" data-rm aria-label="Remove">${ic('trash')}</button></div>`; }
  function reportForm(D, r, presetStore) {
    const S = D.S;
    let file;
    const m = modal({
      title: r ? 'Edit report' : 'Upload report', size: 'wide',
      body: `<div class="form-grid">
        <div class="field"><label>Store *</label><select class="select" id="st">${S.stores.map(s => `<option value="${s.id}" ${(r?.storeId || presetStore) === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Report type *</label><select class="select" id="ty"><option value="training" ${r?.type === 'training' ? 'selected' : ''}>In-Store Training</option><option value="mystery" ${r?.type === 'mystery' ? 'selected' : ''}>Mystery Shopping</option></select></div>
        <div class="field"><label>Month *</label><input class="input" type="month" id="mo" value="${esc(r?.month || curMonth())}"></div>
        <div class="field"><label>Overall score (%)</label><input class="input" type="number" min="0" max="100" id="sc" value="${esc(r?.score ?? '')}"></div>
        <div class="field full"><label>Title</label><input class="input" id="ti" value="${esc(r?.title)}" placeholder="Auto-filled if left blank"></div>
        <div class="field tr-only"><label>Trainer</label><input class="input" id="tn" value="${esc(r?.trainer)}"></div>
        <div class="field tr-only"><label>Attendees</label><input class="input" type="number" min="0" id="at" value="${esc(r?.attendees || '')}"></div>
        <div class="field full"><label>Report file (PDF, image, Excel or Word)</label><div id="fu"></div></div>
        <div class="field full"><label>Observations / notes</label><textarea class="textarea" id="nt">${esc(r?.notes)}</textarea></div></div>
        <label style="font-weight:600;display:block;margin-bottom:8px">Section scores (optional)</label><div class="rep-list" id="secs">${Object.entries(r?.sections || {}).map(([k, v]) => secRow(k, v)).join('')}</div><button type="button" class="btn sm ghost" id="asec" style="margin-top:8px">${ic('plus')} Add section</button>
        <div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${r ? 'Save changes' : 'Upload report'}</button>`,
      onMount: mm => {
        file = uploader(mm.q('#fu'), { accept: '.pdf,image/*,.xlsx,.xls,.csv,.doc,.docx', label: 'Upload report file', fileId: r?.fileId, files: S.files, hint: 'PDF recommended – previewed inline for management' });
        const syncType = () => mm.qa('.tr-only').forEach(e => e.classList.toggle('hidden', mm.q('#ty').value !== 'training'));
        mm.q('#ty').onchange = syncType; syncType();
        const wireRm = () => mm.qa('[data-rm]').forEach(b => b.onclick = () => b.closest('.rep-item').remove());
        mm.q('#asec').onclick = () => { mm.q('#secs').insertAdjacentHTML('beforeend', secRow()); wireRm(); };
        wireRm();
      }
    });
    m.q('#sv').onclick = async () => {
      if (file.busy()) return toast('Please wait for the upload to finish', 'error');
      const type = m.q('#ty').value, month = m.q('#mo').value;
      const sections = {}; m.qa('[data-sec]').forEach(x => { const k = x.querySelector('[data-k=k]').value.trim(), v = x.querySelector('[data-k=v]').value; if (k && v !== '') sections[k] = Math.max(0, Math.min(100, Number(v))); });
      const title = val(m, '#ti') || (type === 'mystery' ? `Mystery Shopping Report – ${monthLabel(month)}` : `In-Store Training Report – ${monthLabel(month)}`);
      const sc = val(m, '#sc');
      const body = { storeId: m.q('#st').value, type, month, title, score: sc === '' ? null : Number(sc), trainer: type === 'training' ? val(m, '#tn') : '', attendees: type === 'training' ? Number(val(m, '#at')) || 0 : 0, notes: val(m, '#nt'), fileId: file.get(), sections };
      if (!month) return (m.q('.modal-err').textContent = 'Choose the report month.');
      try { await save(D, 'reports', r, body, r ? 'Report updated' : 'Report uploaded'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }
  function bulkUpload(D) {
    const S = D.S;
    let rows = [];
    const guess = name => { const n = name.toLowerCase().replace(/[_-]+/g, ' '); return (S.stores.slice().sort((a, b) => b.name.length - a.name.length).find(s => n.includes(s.name.toLowerCase())) || {}).id || ''; };
    const m = modal({
      title: 'Bulk upload reports', size: 'wide',
      body: `<p class="muted" style="margin-bottom:14px">Choose many files at once. Stores are matched automatically from the file name (e.g. <b>Jayanagar_October.pdf</b>) – check each row before uploading.</p>
        <div class="form-grid"><div class="field"><label>Report type</label><select class="select" id="ty"><option value="mystery">Mystery Shopping</option><option value="training">In-Store Training</option></select></div><div class="field"><label>Month</label><input class="input" type="month" id="mo" value="${curMonth()}"></div></div>
        <label class="uploader" style="margin-bottom:14px"><div class="ic">${ic('upload')}</div><div class="grow"><b>Choose report files</b><small>PDF, images, Excel or Word</small></div><input type="file" id="fs" multiple hidden accept=".pdf,image/*,.xlsx,.xls,.csv,.doc,.docx"></label>
        <div class="rep-list" id="rows"></div><div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv" disabled>Upload all</button>`
    });
    const draw = () => {
      m.q('#rows').innerHTML = rows.map((r, i) => `<div class="rep-item"><div class="two" style="grid-template-columns:1fr 200px;align-items:center"><div style="min-width:0"><b style="font-size:14px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.file.name)}</b><small class="muted">${fileSize(r.file.size)} · ${r.status || 'Ready'}</small></div><select class="select" data-i="${i}"><option value="">Select store…</option>${S.stores.map(s => `<option value="${s.id}" ${r.storeId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div><button type="button" class="icon-btn" data-x="${i}" aria-label="Remove">${ic('x')}</button></div>`).join('');
      m.qa('[data-i]').forEach(s => s.onchange = () => { rows[s.dataset.i].storeId = s.value; });
      m.qa('[data-x]').forEach(b => b.onclick = () => { rows.splice(Number(b.dataset.x), 1); draw(); });
      m.q('#sv').disabled = !rows.length;
    };
    m.q('#fs').onchange = e => { rows = rows.concat([...e.target.files].map(f => ({ file: f, storeId: guess(f.name) }))); draw(); };
    m.q('#sv').onclick = async () => {
      if (rows.some(r => !r.storeId)) return (m.q('.modal-err').textContent = 'Select a store for every file.');
      const type = m.q('#ty').value, month = m.q('#mo').value;
      m.q('#sv').disabled = true;
      let ok = 0;
      for (const r of rows) {
        try {
          r.status = 'Uploading…'; draw();
          const f = await uploadFile(r.file);
          await api('reports', { body: { storeId: r.storeId, type, month, fileId: f.id, title: type === 'mystery' ? `Mystery Shopping Report – ${monthLabel(month)}` : `In-Store Training Report – ${monthLabel(month)}` } });
          r.status = 'Uploaded ✓'; ok++;
        } catch (ex) { r.status = 'Failed: ' + ex.message; }
        draw();
      }
      toast(`${ok} of ${rows.length} reports uploaded`, ok === rows.length ? 'ok' : 'error');
      await D.redraw();
      if (ok === rows.length) m.close(); else m.q('#sv').disabled = false;
    };
  }

  // ---------- Product updates ----------
  function updates(page, _, D) {
    const S = D.S;
    const meta = { launch: ['orange', 'star', 'New launch'], brand: ['blue', 'tag', 'Brand update'], material: ['purple', 'book', 'Training material'] };
    page.innerHTML = `<div class="page-h"><div><h1>Product Updates</h1><p>Shown to stores (home screen) and to management.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} New update</button></div></div>
      <div class="card">${S.updates.map(u => { const [c, i, l] = meta[u.kind] || meta.brand; return `<div class="upd"><div class="ic ${c}">${ic(i)}</div><div style="flex:1;min-width:0"><small class="muted">${l}${u.brandId && brandOf(S, u.brandId) ? ' · ' + esc(brandOf(S, u.brandId).name) : ''} · ${fmtDate(u.createdAt)}</small><b style="display:block">${esc(u.title)}</b><p class="muted" style="font-size:14px">${esc(u.body)}</p>${u.fileId && S.files[u.fileId] ? `<small>${ic('file')} ${esc(S.files[u.fileId].name)}</small>` : ''}</div><div class="row-actions"><button class="btn sm ghost" data-ed="${u.id}">${ic('edit')}</button><button class="btn sm danger" data-del="${u.id}" aria-label="Delete">${ic('trash')}</button></div></div>`; }).join('') || '<div class="empty">No updates yet</div>'}</div>`;
    page.querySelector('#add').onclick = () => updateForm(D);
    page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => updateForm(D, S.updates.find(x => x.id === b.dataset.ed)));
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'updates', S.updates.find(x => x.id === b.dataset.del), 'This update will be removed for stores and management.'));
  }
  function updateForm(D, u) {
    const S = D.S;
    let file;
    const m = modal({
      title: u ? 'Edit update' : 'New product update', size: 'wide',
      body: `<div class="form-grid"><div class="field"><label>Type</label><select class="select" id="kd"><option value="launch" ${u?.kind === 'launch' ? 'selected' : ''}>New launch</option><option value="brand" ${u?.kind === 'brand' ? 'selected' : ''}>Brand update</option><option value="material" ${u?.kind === 'material' ? 'selected' : ''}>Training material</option></select></div>
        <div class="field"><label>Brand</label><select class="select" id="br"><option value="">—</option>${S.brands.map(b => `<option value="${b.id}" ${u?.brandId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></div>
        <div class="field full"><label>Linked watch (adds a "Start training" button)</label><input class="input" id="mq" placeholder="Search watch name or model number…" autocomplete="off" value="${esc(u?.modelId ? u.modelId : '')}"><input type="hidden" id="md" value="${esc(u?.modelId || '')}"><div class="pick-list" id="mres" style="max-height:200px;margin-top:6px"></div></div>
        <div class="field full"><label>Title *</label><input class="input" id="ti" value="${esc(u?.title)}"></div>
        <div class="field full"><label>Details</label><textarea class="textarea" id="bd">${esc(u?.body)}</textarea></div>
        <div class="field full"><label>Attachment (optional)</label><div id="fu"></div></div></div><div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${u ? 'Save changes' : 'Publish update'}</button>`,
      onMount: mm => {
        file = uploader(mm.q('#fu'), { label: 'Upload brochure, deck or image', fileId: u?.fileId, files: S.files });
        if (u?.modelId) api('catalog/' + u.modelId).then(x => { mm.q('#mq').value = x.name; }).catch(() => {});
        let t;
        mm.q('#mq').oninput = () => { clearTimeout(t); mm.q('#md').value = ''; t = setTimeout(async () => { const q = mm.q('#mq').value.trim(); if (q.length < 2) { mm.q('#mres').innerHTML = ''; return; } const br = mm.q('#br').value; const r = await api(`catalog?limit=8${br ? '&brand=' + br : ''}&q=${encodeURIComponent(q)}`); mm.q('#mres').innerHTML = r.items.map(x => `<button type="button" class="pick" data-id="${x.id}" data-n="${esc(x.name)}"><span>${esc(x.name)}<br><small class="muted">${esc(x.ref)}</small></span></button>`).join('') || '<p class="muted">No match</p>'; mm.qa('#mres .pick').forEach(b => b.onclick = () => { mm.q('#md').value = b.dataset.id; mm.q('#mq').value = b.dataset.n; mm.q('#mres').innerHTML = ''; }); }, 250); };
      }
    });
    m.q('#sv').onclick = async () => {
      if (file.busy()) return toast('Please wait for the upload to finish', 'error');
      try { await save(D, 'updates', u, { kind: m.q('#kd').value, brandId: m.q('#br').value, modelId: m.q('#md').value, title: val(m, '#ti'), body: val(m, '#bd'), fileId: file.get() }, u ? 'Update saved' : 'Update published'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }

  // ---------- Notifications ----------
  function notifications(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Notifications</h1><p>Message stores (Store App) or management (dashboard bell).</p></div></div>
      <div class="grid-2"><div class="card pad"><form id="nf">
        <div class="field"><label>Send to</label><select class="select" id="au"><option value="stores-all">All stores</option><option value="cities">Stores in selected cities…</option><option value="stores-pick">Selected stores…</option><option value="management">Management users</option></select></div>
        <div class="field hidden" id="cityw"><label>Cities</label><div class="store-pick">${(S.cities || []).filter(c => c.active !== false).map(c => `<label class="check"><input type="checkbox" value="${c.id}">${esc(c.name)} <small class="muted">(${S.stores.filter(s => s.cityId === c.id).length})</small></label>`).join('')}</div></div>
        <div class="field hidden" id="pickw"><label>Stores</label><div class="store-pick">${S.stores.map(s => `<label class="check"><input type="checkbox" value="${s.id}">${esc(s.name)} <small class="muted">${esc(s.city || '')}</small></label>`).join('')}</div></div>
        <div class="field"><label>Title *</label><input class="input" id="ti" maxlength="120"></div>
        <div class="field"><label>Message *</label><textarea class="textarea" id="ms" maxlength="1000"></textarea></div>
        <div class="field"><label>Image (optional)</label><div id="nimg"></div></div>
        <div class="field"><label>More information (optional)</label><textarea class="textarea" id="inf" maxlength="2000" placeholder="Extra details shown when the store opens the notification"></textarea></div>
        <div class="field"><label>Publish</label><select class="select" id="when"><option value="now">Now</option><option value="later">At a date and time…</option></select><input class="input hidden" type="datetime-local" id="pat" style="margin-top:8px"></div>
        <div class="err" id="ne"></div><button class="btn">${ic('send')} Send</button></form></div>
      <div class="card"><div class="card-h"><h3>All notifications</h3><span class="badge gray">${S.notifications.length}</span></div>${S.notifications.map(n => `<div class="upd"><div class="ic ${n.audience === 'management' ? 'green' : n.kind === 'transfer' ? 'navy' : 'purple'}">${ic(n.kind === 'transfer' ? 'swap' : 'send')}</div><div style="flex:1;min-width:0"><b style="font-size:14.5px">${esc(n.title)}</b><p class="muted" style="font-size:13.5px">${esc(n.message)}</p>${n.imageFileId ? `<img src="/api/files/${esc(n.imageFileId)}" alt="" style="max-width:180px;max-height:100px;border-radius:8px;margin:6px 0;object-fit:cover">` : ''}<small class="muted">${esc(n.createdByName)} · ${n.publishAt && n.publishAt > new Date().toISOString() ? '<b>Scheduled ' + fmtDate(n.publishAt) + '</b>' : fmtDate(n.publishAt || n.createdAt)} · ${n.audience === 'management' ? 'Management' : n.target === 'cities' ? (n.cityIds || []).map(id => (S.cities.find(c => c.id === id) || {}).name).filter(Boolean).join(', ') : n.storeIds === 'all' ? 'All stores' : n.storeIds.length + ' store(s)'} · read by ${n.readCount}</small></div><button class="icon-btn" data-del="${n.id}" aria-label="Delete">${ic('trash')}</button></div>`).join('') || '<div class="empty">No notifications</div>'}</div></div>`;
    const img = uploader(page.querySelector('#nimg'), { accept: 'image/*', label: 'Add an image', files: S.files, hint: 'JPG or PNG – stores can tap it to view full size' });
    page.querySelector('#au').onchange = e => { page.querySelector('#pickw').classList.toggle('hidden', e.target.value !== 'stores-pick'); page.querySelector('#cityw').classList.toggle('hidden', e.target.value !== 'cities'); };
    page.querySelector('#when').onchange = e => page.querySelector('#pat').classList.toggle('hidden', e.target.value !== 'later');
    page.querySelector('#nf').onsubmit = async e => {
      e.preventDefault();
      const au = page.querySelector('#au').value;
      try {
        if (img.busy()) throw new Error('Please wait for the image to finish uploading');
        const later = page.querySelector('#when').value === 'later', pat = page.querySelector('#pat').value;
        if (later && !pat) throw new Error('Choose the date and time to publish');
        await api('notifications', { body: { audience: au === 'management' ? 'management' : 'stores', target: au === 'cities' ? 'cities' : au === 'stores-pick' ? 'stores' : 'all', cityIds: au === 'cities' ? [...page.querySelectorAll('#cityw input:checked')].map(x => x.value) : [], storeIds: au === 'stores-pick' ? [...page.querySelectorAll('#pickw input:checked')].map(x => x.value) : 'all', title: page.querySelector('#ti').value, message: page.querySelector('#ms').value, info: page.querySelector('#inf').value, imageFileId: img.get(), publishAt: later ? new Date(pat).toISOString() : '' } });
        toast(later ? 'Notification scheduled' : 'Notification sent'); D.redraw();
      } catch (ex) { page.querySelector('#ne').textContent = ex.message; }
    };
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'notifications', S.notifications.find(n => n.id === b.dataset.del), 'Recipients will no longer see this notification.'));
  }

  // ---------- Users & access ----------
  function users(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Users &amp; Access</h1><p>Super Admin only. Create admin and management accounts and grant or revoke permissions at any time.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} Add user</button></div></div>
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>User</th><th>Role</th><th>Store access</th><th>Modules</th><th>Last login</th><th>Active</th><th></th></tr></thead><tbody>${S.users.map(u => `<tr>
        <td><div class="cell-flex"><div class="avatar" style="width:38px;height:38px;font-size:15px;background:${u.role === 'admin' ? 'var(--navy-900)' : '#1f4d93'}">${initials(u.name)}</div><div><b>${esc(u.name)}</b><small>@${esc(u.username)}${u.title ? ' · ' + esc(u.title) : ''}</small></div></div></td>
        <td>${u.role === 'admin' ? (u.super ? '<span class="badge red">Super Admin</span>' : '<span class="badge orange">Admin</span>') : '<span class="badge blue">Management</span>'}</td>
        <td>${u.role === 'admin' || u.access.stores === 'all' ? 'All stores' : u.access.stores.length + ' store(s)'}</td>
        <td>${u.role === 'admin' ? (u.super ? 'Everything' : ((u.access.perms || []).length + ' of ' + Object.keys(PERM_LABEL).length + ' permissions')) : u.access.modules.length + ' of ' + Object.keys(MOD_LABEL).length}</td><td class="muted">${u.lastLoginAt ? fmtDate(u.lastLoginAt) : 'Never'}</td>
        <td>${u.active ? '<span class="badge viewed">Active</span>' : '<span class="badge gray">Disabled</span>'}</td>
        <td><div class="row-actions"><button class="btn sm ghost" data-ed="${u.id}">${ic('edit')} Edit</button>${u.id !== S.me.id ? `<button class="btn sm danger" data-del="${u.id}" aria-label="Delete">${ic('trash')}</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div></div>`;
    page.querySelector('#add').onclick = () => userForm(D);
    page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => userForm(D, S.users.find(u => u.id === b.dataset.ed)));
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'users', S.users.find(u => u.id === b.dataset.del), 'This user will lose access immediately.'));
  }
  function userForm(D, u) {
    const S = D.S;
    const acc = u?.access || { stores: 'all', modules: Object.keys(MOD_LABEL), perms: [] };
    const m = modal({
      title: u ? 'Edit user' : 'Add user', size: 'wide',
      body: `<div class="form-grid">
        <div class="field"><label>Full name *</label><input class="input" id="nm" value="${esc(u?.name)}"></div>
        <div class="field"><label>Job title</label><input class="input" id="tt" value="${esc(u?.title)}" placeholder="e.g. Brand Owner, Area Manager"></div>
        <div class="field"><label>Username *</label><input class="input" id="un" value="${esc(u?.username)}" autocomplete="off"></div>
        <div class="field"><label>Email</label><input class="input" id="em" type="email" value="${esc(u?.email)}"></div>
        <div class="field"><label>Role</label><select class="select" id="rl" ${u?.id === S.me.id ? 'disabled' : ''}><option value="management" ${u?.role !== 'admin' ? 'selected' : ''}>Management</option><option value="admin" ${u?.role === 'admin' ? 'selected' : ''}>Admin</option></select></div>
        <div class="field"><label>${u ? 'New password' : 'Password *'}</label><input class="input" id="pw" type="text" autocomplete="new-password" placeholder="${u ? 'Leave blank to keep current' : 'Min 6 characters'}"></div>
        <div class="field full">${sw('ac', u ? u.active : true, 'Account active')}</div></div>
        <div id="admw"><div class="fb-note" style="margin-bottom:12px">${ic('shieldk')}<span>A <b>Super Admin</b> has every permission, including user accounts, mystery shopping scoring, deleting mystery shopping reports and resetting the shopper link. Other admins get only the permissions ticked below.</span></div>
          <div style="margin-bottom:12px">${sw('su', u ? !!u.super : false, '<b>Super Admin</b>')}</div>
          <div id="permw"><h4 style="margin:4px 0 10px">Admin permissions</h4><div class="mod-grid">${Object.entries(PERM_LABEL).map(([k, l]) => `<label class="check"><input type="checkbox" data-perm="${k}" ${(acc.perms || []).includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div></div></div>
        <div id="accw"><h4 style="margin:4px 0 10px">Modules</h4><div class="mod-grid">${Object.entries(MOD_LABEL).map(([k, l]) => `<label class="check"><input type="checkbox" data-mod="${k}" ${acc.modules.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div>
        <h4 style="margin:18px 0 10px">Store access</h4><select class="select" id="sa" style="margin-bottom:10px"><option value="all" ${acc.stores === 'all' ? 'selected' : ''}>All stores (including future stores)</option><option value="pick" ${acc.stores !== 'all' ? 'selected' : ''}>Selected stores only</option></select>
        <div class="store-pick ${acc.stores === 'all' ? 'hidden' : ''}" id="sp">${S.stores.map(s => `<label class="check"><input type="checkbox" value="${s.id}" ${acc.stores !== 'all' && acc.stores.includes(s.id) ? 'checked' : ''}>${esc(s.name)}</label>`).join('')}</div></div>
        <div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${u ? 'Save changes' : 'Create user'}</button>`,
      onMount: mm => {
        const sync = () => { const ad = mm.q('#rl').value === 'admin'; mm.q('#accw').classList.toggle('hidden', ad); mm.q('#admw').classList.toggle('hidden', !ad); mm.q('#permw').classList.toggle('hidden', mm.q('#su').checked); };
        mm.q('#rl').onchange = sync; mm.q('#su').onchange = sync; sync();
        if (u?.id === S.me.id) mm.q('#su').disabled = true;
        mm.q('#sa').onchange = e => mm.q('#sp').classList.toggle('hidden', e.target.value === 'all');
      }
    });
    m.q('#sv').onclick = async () => {
      const pw = val(m, '#pw');
      if ((!u && pw.length < 6) || (pw && pw.length < 6)) return (m.q('.modal-err').textContent = 'Password must be at least 6 characters.');
      const body = { name: val(m, '#nm'), title: val(m, '#tt'), username: val(m, '#un'), email: val(m, '#em'), active: m.q('#ac').checked, access: { modules: m.qa('[data-mod]:checked').map(x => x.dataset.mod), perms: m.qa('[data-perm]:checked').map(x => x.dataset.perm), stores: m.q('#sa').value === 'all' ? 'all' : m.qa('#sp input:checked').map(x => x.value) } };
      if (m.q('#rl').value === 'admin' && u?.id !== S.me.id) body.super = m.q('#su').checked;
      if (u?.id !== S.me.id) body.role = m.q('#rl').value;
      if (pw) body.password = pw;
      try { await save(D, 'users', u, body, u ? 'User updated' : 'User created'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }

  // ---------- Help & resources ----------
  function help(page, _, D) {
    const S = D.S;
    page.innerHTML = `<div class="page-h"><div><h1>Help &amp; Resources</h1><p>FAQs and guides shown in the Store App and Management Dashboard.</p></div><div class="acts"><button class="btn" id="add">${ic('plus')} Add article</button></div></div>
      <div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Title</th><th>Category</th><th>Visible to</th><th></th></tr></thead><tbody>${S.resources.map(r => `<tr><td><b>${esc(r.title)}</b><br><small class="muted">${esc(r.body.slice(0, 110))}${r.body.length > 110 ? '…' : ''}</small></td><td>${esc(r.category)}</td><td>${r.audience === 'management' ? '<span class="badge blue">Management</span>' : '<span class="badge gray">Everyone</span>'}</td><td><div class="row-actions"><button class="btn sm ghost" data-ed="${r.id}">${ic('edit')}</button><button class="btn sm danger" data-del="${r.id}" aria-label="Delete">${ic('trash')}</button></div></td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">No articles</div></td></tr>'}</tbody></table></div></div>`;
    const form = r => {
      const m = modal({
        title: r ? 'Edit article' : 'Add article',
        body: `<div class="field"><label>Title *</label><input class="input" id="ti" value="${esc(r?.title)}"></div><div class="form-grid"><div class="field"><label>Category</label><input class="input" id="ct" value="${esc(r?.category || 'General')}" list="cats"><datalist id="cats">${[...new Set(S.resources.map(x => x.category))].map(c => `<option>${esc(c)}</option>`).join('')}</datalist></div><div class="field"><label>Visible to</label><select class="select" id="au"><option value="all">Everyone</option><option value="management" ${r?.audience === 'management' ? 'selected' : ''}>Management only</option></select></div></div><div class="field"><label>Content</label><textarea class="textarea" id="bd" style="min-height:150px">${esc(r?.body)}</textarea></div><div class="err modal-err"></div>`,
        foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">Save</button>`
      });
      m.q('#sv').onclick = async () => { try { await save(D, 'resources', r, { title: val(m, '#ti'), category: val(m, '#ct') || 'General', audience: m.q('#au').value, body: val(m, '#bd') }); m.close(); } catch (ex) { errBox(m, ex); } };
    };
    page.querySelector('#add').onclick = () => form();
    page.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => form(S.resources.find(x => x.id === b.dataset.ed)));
    page.querySelectorAll('[data-del]').forEach(b => b.onclick = () => del(D, 'resources', S.resources.find(x => x.id === b.dataset.del), 'This article will be removed.'));
  }

  // ---------- Settings ----------
  function settings(page, _, D) {
    page.innerHTML = `<div class="page-h"><div><h1>Settings</h1><p>Portal links and data tools.</p></div></div>
      <div class="card pad" style="margin-bottom:16px"><h3 style="font-size:18px">Brand logo</h3><p class="muted" style="font-size:14px;margin:4px 0 14px">Shown on every login screen, header and sidebar. Saving also creates the app icons for phones and laptops.</p>
        <div class="grid-2 eq"><div><div id="lgu"></div><div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap"><button class="btn" id="lgs">${ic('check')} Save logo &amp; update app icons</button><button class="btn ghost" id="lgr">Use default logo</button></div><p class="help" style="margin-top:8px">Use a PNG or SVG with a transparent background, ideally wider than it is tall.</p></div>
        <div><div class="logo-prev dark">${UI.logo('lg')}</div><div class="logo-prev light">${UI.logo('sm')}<span class="muted" style="font-weight:600">Training Hub</span></div><div class="logo-prev icons" id="icp"><img src="/icons/icon-192.png" alt="App icon"><img src="/icons/maskable-512.png" alt="App icon (rounded)" style="border-radius:50%"><span class="help">App icons</span></div></div></div></div>
      <div class="grid-2 eq"><div class="card pad"><h3 style="font-size:18px;margin-bottom:12px">Portals</h3>
        <div class="spec"><div class="r">${ic('store')}<b>Store App</b><span><a href="/" target="_blank">${location.origin}/</a></span></div><div class="r">${ic('chart')}<b>Management</b><span><a href="/management" target="_blank">${location.origin}/management</a></span></div><div class="r">${ic('settings')}<b>Admin</b><span><a href="/admin" target="_blank">${location.origin}/admin</a></span></div></div>
        <p class="help" style="margin-top:12px">Stores can install the Store App on a phone or tablet from the browser menu ("Add to Home Screen").</p></div>
      <div class="card pad"><h3 style="font-size:18px;margin-bottom:6px">Reset sample data</h3><p class="muted" style="font-size:14px">Deletes everything (stores, models, reports, uploads, users) and restores the demo data. Use only before go-live.</p><div class="cred" style="margin:14px 0">Demo logins after reset:<br>Store: any store · <code>store@123</code> · PIN <code>1234</code><br>Management: <code>management</code> / <code>manage@123</code><br>Admin: <code>admin</code> / <code>admin@123</code></div><button class="btn danger" id="rs">${ic('refresh')} Reset all data</button></div></div>`;
    const S = D.S;
    const lg = uploader(page.querySelector('#lgu'), { accept: 'image/png,image/jpeg,image/svg+xml,image/webp', label: 'Upload Just In Time logo', fileId: S.settings?.logoFileId, files: S.files, hint: 'PNG / SVG with transparent background', big: true });
    page.querySelector('#lgs').onclick = async () => {
      if (lg.busy()) return toast('Please wait for the upload to finish', 'error');
      const id = lg.get();
      if (!id) return toast('Upload a logo first', 'error');
      const btn = page.querySelector('#lgs'); btn.disabled = true; btn.textContent = 'Creating app icons…';
      try {
        const icons = await makeIcons('/api/files/' + id);
        await api('settings', { body: { logoFileId: id, icons } });
        toast('Logo saved – app icons updated'); setTimeout(() => location.reload(), 700);
      } catch (ex) { toast(ex.message, 'error'); btn.disabled = false; btn.textContent = 'Save logo & update app icons'; }
    };
    page.querySelector('#lgr').onclick = async () => {
      if (!(await confirmBox('Go back to the built-in Just In Time logo and app icons?', { ok: 'Use default' }))) return;
      await api('settings', { body: { logoFileId: '', icons: {} } }); toast('Default logo restored'); setTimeout(() => location.reload(), 700);
    };
    page.querySelector('#rs').onclick = async () => {
      if (!(await confirmBox('All data and uploaded files will be permanently deleted and replaced with sample data.', { danger: true, ok: 'Reset everything', title: 'Reset all data?' }))) return;
      await api('admin/reset', { body: {} });
      toast('Data reset – please sign in again');
      setTimeout(() => location.reload(), 800);
    };
  }

  // Render app icons from the uploaded logo in the browser and upload them as PNGs
  async function makeIcons(src) {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read the logo image')); i.src = src; });
    const draw = (size, pad, rounded) => {
      const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
      if (rounded) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, size, size); }
      else { x.fillStyle = '#ffffff'; x.beginPath(); const r = size * .18; x.moveTo(r, 0); x.arcTo(size, 0, size, size, r); x.arcTo(size, size, 0, size, r); x.arcTo(0, size, 0, 0, r); x.arcTo(0, 0, size, 0, r); x.fill(); }
      const box = size * (1 - pad * 2), w = img.naturalWidth || 512, h = img.naturalHeight || 512, k = Math.min(box / w, box / h);
      x.drawImage(img, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k);
      return new Promise(r => c.toBlob(r, 'image/png'));
    };
    const specs = { 'icon-192': [192, .1, true], 'icon-512': [512, .1, true], 'maskable-512': [512, .2, true], 'apple-touch-icon': [180, .1, true], 'favicon-32': [32, .04, true] };
    const out = {};
    for (const [name, [size, pad, sq]] of Object.entries(specs)) {
      const blob = await draw(size, pad, sq);
      const f = await uploadFile(new File([blob], name + '.png', { type: 'image/png' }));
      out[name] = f.id;
    }
    return out;
  }

  Dash.start({
    portal: 'admin', label: 'ADMIN', loginTitle: 'Admin Login', loginSub: 'Manage stores, content, reports and access.', loginFoot: 'Authorized administrators only',
    lead: 'Upload reports, add or remove stores, manage brands, models and training videos, and control who sees what.',
    searchPlaceholder: 'Search stores, brands, models, reports, users...',
    userSub: S => S.me.super ? 'Super Admin' : 'Administrator',
    allowed: (S, key) => !PAGE_OK[key] || PAGE_OK[key](S),
    userBtn: S => S.me.name.split(' ')[0],
    bellCount: S => S.notifications.filter(n => n.audience === 'management' && !n.read).length,
    nav: S => [
      { r: 'dashboard', i: 'home', l: 'Dashboard' },
      { r: 'stores', i: 'store', l: 'Stores' },
      { r: 'cities', i: 'map', l: 'Cities' },
      { r: 'employees', i: 'users', l: 'Employees' },
      { r: 'transfers', i: 'swap', l: 'Transfers' },
      { r: 'assessments', i: 'clip', l: 'Assessment Reports' },
      { r: 'tests', i: 'check', l: 'Test Management' },
      { r: 'models', i: 'watch', l: 'Product Catalogue' },
      { r: 'brands', i: 'tag', l: 'Brands' },
      { r: 'features', i: 'book', l: 'Features &amp; Benefits' },
      { r: 'mechanisms', i: 'gear', l: 'Mechanisms' },
      { r: 'latest', i: 'sparkle', l: 'Latest Additions' },
      { r: 'reports', i: 'file', l: 'Store Reports' },
      { r: 'mystery', i: 'link', l: 'Mystery Shopping' },
      { r: 'updates', i: 'box', l: 'Product Updates' },
      { r: 'notifications', i: 'send', l: 'Notifications' },
      { r: 'todos', i: 'checkc', l: 'To-Do Tasks' },
      { r: 'users', i: 'shieldk', l: 'Users &amp; Access' },
      { r: 'help', i: 'book', l: 'Help &amp; Resources' },
      { r: 'settings', i: 'settings', l: 'Settings' }
    ].filter(n => !PAGE_OK[n.r] || PAGE_OK[n.r](S)),
    searchIndex: S => [
      ...S.stores.map(s => ({ g: 'Stores', label: s.name, sub: s.code, href: '#', icon: 'store', action: D => storeForm(D, s) })),
      ...S.brands.map(b => ({ g: 'Brands', label: b.name, sub: 'Models', href: '#/models/' + b.id, icon: 'tag' })),
      ...S.models.map(x => ({ g: 'Watches with training', label: x.name, sub: x.ref, href: '#', icon: 'watch', action: D => Hub.editModel(D, x.id) })),
      ...(S.cities || []).map(c => ({ g: 'Cities', label: c.name, sub: c.state, href: '#/cities', icon: 'map' })),
      ...(S.users || []).map(u => ({ g: 'Users', label: u.name, sub: '@' + u.username, href: '#', icon: 'user', action: D => userForm(D, u) })),
      ...S.reports.slice(0, 300).map(r => ({ g: 'Reports', label: (storeOf(S, r.storeId)?.name || '') + ' – ' + r.title, sub: monthLabel(r.month), href: '#', icon: 'file', action: D => viewReport(D, r) }))
    ],
    pages: { dashboard, stores, brands, models: Hub.catalogue, reports, updates, notifications, users, help, settings, cities: Hub.cities, employees: Hub.employees, transfers: Hub.transfers, assessments: Hub.assessments, tests: Hub.tests, features: Hub.features, latest: Hub.latest, mechanisms: Hub.mechanisms, todos: Hub.todos, mystery }
  });
})();
