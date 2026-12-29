/* Shared forms used by the Admin and Management dashboards: stores, brands, watch models & product training */
(function () {
  const { ic, esc, api, toast, modal, confirmBox, watchSVG, uploadFile, fileSize, youTubeId } = UI;
  const brandOf = (S, id) => S.brands.find(b => b.id === id);
  const HL_ICONS = ['gem', 'shield', 'cog', 'droplet', 'users', 'star', 'clock', 'heart', 'tag', 'activity', 'layers', 'link'];
  const lines = v => String(v || '').split('\n').map(s => s.trim()).filter(Boolean);
  const val = (m, s) => m.q(s).value.trim();
  const sw = (id, on, label) => `<label class="check"><span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></span>${label}</label>`;

  async function save(D, coll, item, body, okMsg) {
    const r = item ? await api(`${coll}/${item.id}`, { method: 'PUT', body }) : await api(coll, { body });
    toast(okMsg || 'Saved'); await D.redraw();
    return r;
  }
  async function del(D, coll, item, msg) {
    if (!(await confirmBox(msg, { danger: true, ok: 'Delete', title: 'Delete ' + (item.name || item.title || 'item') + '?' }))) return;
    try { await api(`${coll}/${item.id}`, { method: 'DELETE' }); toast('Deleted'); await D.redraw(); } catch (ex) { toast(ex.message, 'error'); }
  }
  const errBox = (m, ex) => { m.q('.err.modal-err').textContent = ex.message; };

  // Reusable uploader widget. Returns { get(): fileId|'' , busy() }
  function uploader(host, { accept, label, fileId, files, hint, big, onUpload, icon }) {
    let cur = fileId || '', busy = false;
    const draw = (msg) => {
      const f = cur && (files[cur] || { name: 'Uploaded file', size: 0 });
      const isImg = f && /^image\//.test(f.mime || '');
      host.innerHTML = `<div class="uploader ${big ? 'big' : ''}" tabindex="0" role="button">${isImg ? `<img class="up-thumb" src="/api/files/${esc(cur)}" alt="Uploaded photo">` : `<div class="ic">${ic(f ? 'file' : (icon || (big ? 'watch' : 'upload')))}</div>`}<div class="grow"><b>${f ? esc(f.name) : esc(label)}</b><small>${msg || (f ? (f.size ? fileSize(f.size) + ' · ' : '') + 'Click to replace' : hint || 'Click or drop a file here')}</small><div class="bar ${busy ? '' : 'hidden'}"><i></i></div></div>${f ? `<button type="button" class="icon-btn" data-rm aria-label="Remove file">${ic('x')}</button>` : ''}<input type="file" accept="${accept || ''}" hidden></div>`;
      const box = host.querySelector('.uploader'), inp = host.querySelector('input');
      box.onclick = e => { if (e.target.closest('[data-rm]')) { cur = ''; draw(); return; } if (!busy) inp.click(); };
      box.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
      box.ondragover = e => { e.preventDefault(); box.classList.add('drag'); };
      box.ondragleave = () => box.classList.remove('drag');
      box.ondrop = e => { e.preventDefault(); box.classList.remove('drag'); if (e.dataTransfer.files[0]) go(e.dataTransfer.files[0]); };
      inp.onchange = () => inp.files[0] && go(inp.files[0]);
    };
    const go = async file => {
      busy = true; draw('Uploading ' + file.name + '…');
      try {
        const f = await uploadFile(file, p => { const b = host.querySelector('.bar i'); if (b) b.style.width = Math.round(p * 100) + '%'; });
        files[f.id] = f; cur = f.id; busy = false; draw(); onUpload && onUpload(f);
      } catch (ex) { busy = false; draw(); toast(ex.message, 'error'); }
    };
    draw();
    return { get: () => cur, busy: () => busy, set: id => { cur = id || ''; draw(); } };
  }

  function storeForm(D, s) {
    const m = modal({
      title: s ? 'Edit store' : 'Add store', size: 'wide',
      body: `<div class="form-grid">
        <div class="field"><label>Store name *</label><input class="input" id="nm" value="${esc(s?.name)}" placeholder="e.g. Jayanagar"></div>
        <div class="field"><label>Store code</label><input class="input" id="cd" value="${esc(s?.code)}" placeholder="e.g. BLR-013"></div>
        <div class="field full" style="margin:6px 0 4px"><b>Location</b></div>
        <div class="field full"><label>Address / area</label><input class="input" id="ad" value="${esc(s?.address)}" placeholder="e.g. 4th Block, Jayanagar"></div>
        <div class="field"><label>City *</label><select class="select" id="ci">${(D.S.cities || []).filter(c => c.active !== false || c.id === s?.cityId).map(c => `<option value="${c.id}" ${(s?.cityId || '') === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><span class="help">Cities are managed centrally by Admin.</span></div>
        <div class="field"><label>State</label><input class="input" id="stt" value="${esc(s?.state || 'Karnataka')}"></div>
        <div class="field"><label>PIN code</label><input class="input" id="pc" inputmode="numeric" maxlength="6" value="${esc(s?.pincode)}"></div>
        <div class="field"><label>Google Maps link</label><input class="input" id="map" value="${esc(s?.mapUrl)}" placeholder="Paste the store's Maps share link"></div>
        <div class="field full" style="margin:6px 0 4px"><b>Contact &amp; login</b></div>
        <div class="field"><label>Store manager</label><input class="input" id="mg" value="${esc(s?.manager)}"></div>
        <div class="field"><label>Phone</label><input class="input" id="ph" value="${esc(s?.phone)}"></div>
        <div class="field"><label>${s ? 'New store password' : 'Store password *'}</label><input class="input" id="pw" type="text" autocomplete="new-password" placeholder="${s ? 'Leave blank to keep current' : 'Min 6 characters'}"></div>
        <div class="field"><label>${s ? 'New manager PIN' : 'Manager PIN (4 digits)'}</label><input class="input" id="pin" inputmode="numeric" maxlength="4" placeholder="${s ? 'Leave blank to keep current' : '1234'}"><span class="help">Unlocks reports in the Store App.</span></div>
        <div class="field full">${sw('ac', s ? s.active : true, 'Store is active (store can log in)')}</div>
      </div><div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${s ? 'Save changes' : 'Add store'}</button>`
    });
    m.q('#sv').onclick = async () => {
      const pw = val(m, '#pw'), pin = val(m, '#pin');
      if ((!s && pw.length < 6) || (pw && pw.length < 6)) return (m.q('.modal-err').textContent = 'Password must be at least 6 characters.');
      const mapv = val(m, '#map'); if (mapv && !/^https?:\/\//.test(mapv)) return (m.q('.modal-err').textContent = 'The Maps link should start with https://');
      if (pin && !/^\d{4}$/.test(pin)) return (m.q('.modal-err').textContent = 'PIN must be 4 digits.');
      const body = { name: val(m, '#nm'), code: val(m, '#cd'), address: val(m, '#ad'), cityId: m.q('#ci').value, state: val(m, '#stt'), pincode: val(m, '#pc'), mapUrl: val(m, '#map'), manager: val(m, '#mg'), phone: val(m, '#ph'), active: m.q('#ac').checked };
      if (pw) body.password = pw; if (pin) body.pin = pin;
      try { await save(D, 'stores', s, body, s ? 'Store updated' : 'Store added'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }

  function lookEditor(look = {}, brandName = '') {
    return `<div class="look-row"><div class="watch-art" id="lp">${watchSVG(look, brandName)}</div><div class="form-grid">
      <div class="field"><label>Case</label><select class="select" id="lc">${[['steel', 'Steel'], ['gold', 'Gold'], ['rose', 'Rose gold'], ['black', 'Black']].map(([v, l]) => `<option value="${v}" ${look.case === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>Dial colour</label><input type="color" class="color-in" id="ld" value="${look.dial && /^#[0-9a-f]{6}$/i.test(look.dial) ? look.dial : '#1a1a1a'}"></div>
      <div class="field"><label>Strap</label><select class="select" id="ls">${[['bracelet', 'Steel bracelet'], ['leather-black', 'Black leather'], ['leather-brown', 'Brown leather'], ['leather-blue', 'Blue leather'], ['rubber', 'Rubber']].map(([v, l]) => `<option value="${v}" ${look.strap === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>Bezel</label><select class="select" id="lb">${[['', 'None'], ['black', 'Black'], ['blue', 'Blue'], ['pepsi', 'Blue / Red'], ['gold', 'Gold']].map(([v, l]) => `<option value="${v}" ${(look.bezel || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field full">${sw('lch', look.chrono, 'Chronograph sub-dials')}</div></div></div><p class="help" style="margin-top:-6px">Illustration used when no product photo is uploaded.</p>`;
  }
  function wireLook(m, brandName) {
    const get = () => ({ case: m.q('#lc').value, dial: m.q('#ld').value, strap: m.q('#ls').value, bezel: m.q('#lb').value, chrono: m.q('#lch').checked });
    const redraw = () => { m.q('#lp').innerHTML = watchSVG(get(), typeof brandName === 'function' ? brandName() : brandName); };
    ['#lc', '#ld', '#ls', '#lb', '#lch'].forEach(s => m.q(s).addEventListener('input', redraw));
    return { get, redraw };
  }
  function brandForm(D, b) {
    const S = D.S;
    let img, look;
    const m = modal({
      title: b ? 'Edit brand' : 'Add brand', size: 'wide',
      body: `<div class="form-grid"><div class="field"><label>Brand name *</label><input class="input" id="nm" value="${esc(b?.name)}"></div><div class="field" style="align-self:end">${sw('ih', b?.inHouse, 'In-house brand')}</div>
        <div class="field"><label>Test category</label><select class="select" id="sg">${[['fashion', 'Fashion Brand'], ['manufacturer', 'Watch Manufacturer Brand'], ['luxury', 'Luxury Brand']].map(([k, l]) => `<option value="${k}" ${(b?.segment || 'manufacturer') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field" style="align-self:end">${sw('bac', b ? b.active !== false : true, 'Active (shown in the Store App)')}</div>
        <div class="field full"><label>Tagline</label><input class="input" id="tg" value="${esc(b?.tagline)}" placeholder="e.g. Timeless Style. Everyday Reliability."></div>
        <div class="field full"><label>Short description</label><textarea class="textarea" id="ds">${esc(b?.description)}</textarea></div>
        <div class="field full"><label>Brand story</label><textarea class="textarea" id="bs" rows="6" placeholder="Heritage, founding year, what the brand stands for, signature collections – shown on the brand page in the Store App">${esc(b?.story)}</textarea></div>
        <div class="field full"><label>Brand image (optional)</label><div id="up"></div></div></div>
        <h4 style="margin:6px 0 12px">Illustration</h4>${lookEditor(b?.look || {}, b?.name || '')}<div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${b ? 'Save changes' : 'Add brand'}</button>`,
      onMount: mm => { img = uploader(mm.q('#up'), { accept: 'image/*', label: 'Add brand image', fileId: b?.imageFileId, files: S.files, hint: 'Shown on the brand tile in the Store App – PNG/JPG on a light background', big: true }); look = wireLook(mm, () => mm.q('#nm').value); }
    });
    m.q('#sv').onclick = async () => {
      if (img.busy()) return toast('Please wait for the upload to finish', 'error');
      try { await save(D, 'brands', b, { name: val(m, '#nm'), tagline: val(m, '#tg'), description: val(m, '#ds'), story: val(m, '#bs'), inHouse: m.q('#ih').checked, segment: m.q('#sg').value, active: m.q('#bac').checked, imageFileId: img.get(), look: look.get() }, b ? 'Brand updated' : 'Brand added'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }

  function hlRow(h = {}) {
    return `<div class="rep-item" data-hl><div class="two"><select class="select" data-k="icon">${HL_ICONS.map(i => `<option ${h.icon === i ? 'selected' : ''}>${i}</option>`).join('')}</select><input class="input" data-k="title" placeholder="Title, e.g. Durable build" value="${esc(h.title)}"></div><button type="button" class="icon-btn" data-rm aria-label="Remove">${ic('trash')}</button><input class="input" data-k="desc" placeholder="Short description" value="${esc(h.desc)}" style="grid-column:1/-1"></div>`;
  }
  function faqRow(f = {}) {
    return `<div class="rep-item" data-faq><input class="input" data-k="q" placeholder="Customer question" value="${esc(f.q)}"><button type="button" class="icon-btn" data-rm aria-label="Remove">${ic('trash')}</button><input class="input" data-k="a" placeholder="Answer" value="${esc(f.a)}" style="grid-column:1/-1"></div>`;
  }
  function modelForm(D, x, presetBrand, startTab = 0, opts = {}) {
    const S = D.S;
    const sp = x?.specs || {};
    let img, vid, look;
    const LEG = { warranty: 'Warranty', movement: 'Movement', caseMaterial: 'Case Material', caseSize: 'Dial Diameter', waterResistance: 'Water Resistance', strap: 'Strap Material', dialColour: 'Dial Colour', functions: 'Display' };
    const SPK = ['Movement', 'Dial Diameter', 'Case Shape', 'Case Thickness', 'Dial Colour', 'Dial Material', 'Display', 'Glass Material', 'Strap Material', 'Strap Colour', 'Strap Width', 'Buckle Type', 'Water Resistance', 'Warranty'];
    const spRows = Object.entries(sp).filter(([, v]) => v).map(([k, v]) => [LEG[k] || k, v]);
    SPK.forEach(k => { if (!spRows.some(([kk]) => kk.toLowerCase() === k.toLowerCase())) spRows.push([k, '']); });
    const isJit = x && x.source === 'jit';
    const m = modal({
      title: x ? 'Edit watch – ' + x.name : 'Add watch / product', size: 'xl',
      body: `<div class="tabs" id="ftabs" style="margin-bottom:18px">${['Watch details', 'Video file & illustration', 'Specifications', 'Highlights & selling points', 'How to set & FAQ'].map((t, i) => `<button type="button" class="tab ${i ? '' : 'on'}" data-p="${i}">${t}</button>`).join('')}</div>
      <section data-pane="0"><div class="form-grid">
        <div class="field full"><label>Watch photo <span class="muted" style="font-weight:400">– shown in the catalogue and product page</span></label><div id="iu"></div></div>
        <div class="field"><label>Brand *</label><select class="select" id="br">${S.brands.map(b => `<option value="${b.id}" ${(x?.brandId || presetBrand) === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Category</label><input class="input" id="ct" list="cats" value="${esc(x?.category || 'Analog')}"><datalist id="cats">${['Analog', 'Chronograph', 'Multi-Function', 'Automatic', 'Digital', 'Analog-Digital', 'Smart Watch', 'Watch Accessories'].map(c => `<option>${c}</option>`).join('')}</datalist></div>
        <div class="field"><label>Model name *</label><input class="input" id="nm" value="${esc(x?.name)}" placeholder="e.g. Q Timex Reissue 38mm"></div>
        <div class="field"><label>Reference / model number</label><input class="input" id="rf" value="${esc(x?.ref)}" placeholder="e.g. TW2T80700UJ"></div>
        <div class="field"><label>MRP (₹)</label><input class="input" id="pr" type="number" min="0" value="${esc(x?.price ?? '')}"></div>
        <div class="field"><label>Collection</label><input class="input" id="cl" value="${esc(x?.collection)}" placeholder="e.g. Ballade"></div>
        <div class="field"><label>Gender</label><select class="select" id="gd">${['Unisex', 'Men', 'Women'].map(g => `<option ${x?.gender === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
        <div class="field full"><label>YouTube training video link</label><input class="input" id="vl" value="${esc(x?.videoUrl)}" placeholder="https://www.youtube.com/watch?v=…  or  https://youtu.be/…"><span class="help">Paste any YouTube link (Unlisted videos work too). Vimeo and direct .mp4 links are also supported.</span><div id="ytp"></div></div>
        <div class="field full"><label>Overview (shown on product details)</label><textarea class="textarea" id="ov">${esc(x?.overview)}</textarea></div>
        <div class="field full"><label>${x ? 'Announce this update in Latest Additions (optional)' : 'Message for Latest Additions'}</label><input class="input" id="ann" maxlength="300" placeholder="${x ? 'e.g. Training video now available' : 'e.g. New arrival – perfect for gifting this season'}"><span class="help">${x ? 'Leave blank to save without an announcement.' : 'New watches appear in Latest Additions automatically. Add a message to highlight it.'}</span></div>
        <div class="field full">${sw('ac', x ? x.active !== false : true, 'Visible in Store App')}</div></div></section>
      <section data-pane="1" class="hidden"><div class="form-grid">
        <div class="field full"><label>…or upload a video file instead</label><div id="vu"></div><span class="help">MP4 recommended, up to 1 GB. An uploaded file is used instead of the link. With no video at all, stores get an auto-generated narrated presentation from the highlights and selling points.</span></div>
</div>
        <h4 style="margin:10px 0 12px">Illustration (when no photo)</h4>${lookEditor(x?.look || {}, '')}</section>
      <section data-pane="2" class="hidden">${isJit ? `<p class="help" style="margin-bottom:12px">${ic('refresh')} Imported from justintime.in${x.specsSource === 'site' ? '' : ' (basic details – full specifications are fetched automatically)'}. Your edits here are kept when the catalogue syncs again.</p>` : ''}<div class="form-grid" id="sps">${spRows.map(([k, v]) => spRow(k, v)).join('')}</div><button type="button" class="btn sm ghost" id="asp" style="margin:8px 0 14px">${ic('plus')} Add specification</button><div class="form-grid">
        <div class="field full"><label>Key highlights (one per line)</label><textarea class="textarea" id="kh" placeholder="Iconic Q retro design&#10;Stainless steel bracelet">${esc((x?.keyHighlights || []).join('\n'))}</textarea></div></div></section>
      <section data-pane="3" class="hidden"><label style="font-weight:600;display:block;margin-bottom:8px">Key Highlights (training page)</label><div class="rep-list" id="hls">${(x?.highlights || [{}, {}, {}]).map(hlRow).join('')}</div><button type="button" class="btn sm ghost" id="ahl" style="margin-top:8px">${ic('plus')} Add highlight</button>
        <div class="field" style="margin-top:18px"><label>Selling points for customers (one per line)</label><textarea class="textarea" id="spt">${esc((x?.sellingPoints || []).join('\n'))}</textarea></div></section>
      <section data-pane="4" class="hidden"><div class="field"><label>How to set – steps (one per line)</label><textarea class="textarea" id="hts" style="min-height:150px">${esc((x?.howToSet || []).join('\n'))}</textarea></div>
        <label style="font-weight:600;display:block;margin-bottom:8px">Customer FAQs</label><div class="rep-list" id="fqs">${(x?.faqs || []).map(faqRow).join('')}</div><button type="button" class="btn sm ghost" id="afq" style="margin-top:8px">${ic('plus')} Add FAQ</button></section>
      <div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${x ? 'Save changes' : 'Add watch'}</button>`,
      onMount: mm => {
        img = uploader(mm.q('#iu'), { accept: 'image/*', label: 'Add watch photo', fileId: x?.imageFileId, files: S.files, hint: x?.siteImageUrl && !x?.imageFileId ? 'Using the justintime.in photo. Upload a JPG/PNG to replace it.' : 'Click or drop a JPG/PNG – a front view on a white or light background looks best', big: true });
        if (x?.siteImageUrl && !x?.imageFileId) mm.q('#iu .uploader .ic').outerHTML = `<img class="up-thumb" src="${esc(x.siteImageUrl)}" alt="" referrerpolicy="no-referrer">`;
        mm.q('#asp').onclick = () => { mm.q('#sps').insertAdjacentHTML('beforeend', spRow('', '')); };
        vid = uploader(mm.q('#vu'), { accept: 'video/*', label: 'Upload training video', fileId: x?.videoFileId, files: S.files, hint: 'Click or drop an MP4 file' });
        look = wireLook(mm, () => brandOf(S, mm.q('#br').value)?.name || '');
        mm.q('#br').addEventListener('change', look.redraw);
        mm.qa('#ftabs .tab').forEach(t => t.onclick = () => { mm.qa('#ftabs .tab').forEach(z => z.classList.toggle('on', z === t)); mm.qa('[data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== t.dataset.p)); });
        const wireRm = () => mm.qa('[data-rm]').forEach(b => b.onclick = () => b.closest('.rep-item').remove());
        mm.q('#ahl').onclick = () => { mm.q('#hls').insertAdjacentHTML('beforeend', hlRow()); wireRm(); };
        mm.q('#afq').onclick = () => { mm.q('#fqs').insertAdjacentHTML('beforeend', faqRow()); wireRm(); };
        wireRm(); look.redraw();
        const ytPrev = () => {
          const v = mm.q('#vl').value.trim(), id = youTubeId(v), box = mm.q('#ytp');
          if (!v) { box.innerHTML = ''; return; }
          box.innerHTML = id ? `<div class="yt-prev"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt=""><div><b>${ic('checkc')} YouTube video found</b><small>Stores will watch it inside the app, and their progress is tracked.</small><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Preview on YouTube ${ic('external')}</a></div></div>`
            : /^https?:\/\//.test(v) ? `<p class="help">${ic('check')} Video link will be played in the app.</p>` : `<p class="err">This doesn't look like a valid link.</p>`;
        };
        mm.q('#vl').addEventListener('input', ytPrev); ytPrev();
        if (startTab) mm.qa('#ftabs .tab')[startTab].click();
        if (opts.focus) setTimeout(() => { const el = mm.q(opts.focus); el && (el.focus(), el.scrollIntoView({ block: 'center' })); }, 50);
      }
    });
    m.q('#sv').onclick = async () => {
      if (img.busy() || vid.busy()) return toast('Please wait for uploads to finish', 'error');
      const specs = {}; m.qa('[data-spr]').forEach(r => { const k = r.querySelector('[data-k=k]').value.trim(), v = r.querySelector('[data-k=v]').value.trim(); if (k && v) specs[k] = v; });
      const highlights = m.qa('[data-hl]').map(r => ({ icon: r.querySelector('[data-k=icon]').value, title: r.querySelector('[data-k=title]').value.trim(), desc: r.querySelector('[data-k=desc]').value.trim() })).filter(h => h.title);
      const faqs = m.qa('[data-faq]').map(r => ({ q: r.querySelector('[data-k=q]').value.trim(), a: r.querySelector('[data-k=a]').value.trim() })).filter(f => f.q);
      const body = { brandId: m.q('#br').value, category: val(m, '#ct'), collection: val(m, '#cl'), name: val(m, '#nm'), ref: val(m, '#rf'), price: val(m, '#pr'), gender: m.q('#gd').value, overview: val(m, '#ov'), active: m.q('#ac').checked, imageFileId: img.get(), videoFileId: vid.get(), videoUrl: val(m, '#vl'), look: look.get(), specs, keyHighlights: lines(m.q('#kh').value), highlights, sellingPoints: lines(m.q('#spt').value), howToSet: lines(m.q('#hts').value), faqs };
      const ann = val(m, '#ann'); if (ann) body.announcement = ann;
      if (body.videoUrl && !/^https?:\/\//.test(body.videoUrl)) { mm_tab(m, 0); return (m.q('.modal-err').textContent = 'The video link should start with https://'); }
      if (!body.name) { m.q('#ftabs .tab').click(); return (m.q('.modal-err').textContent = 'Model name is required.'); }
      try { await save(D, 'models', x, body, x ? 'Watch updated' : 'Watch added'); m.close(); } catch (ex) { errBox(m, ex); }
    };
  }


  function spRow(k, v) { return `<div class="field" data-spr><div class="two" style="grid-template-columns:minmax(120px,.8fr) 1.2fr"><input class="input" data-k="k" value="${esc(k)}" placeholder="Name"><input class="input" data-k="v" value="${esc(v)}" placeholder="Value"></div></div>`; }
  function mm_tab(m, i) { m.qa('#ftabs .tab')[i].click(); }

  // ---------- Mystery shopping report: import a filled document, review / edit, attach ----------
  const MS_CRITERIA = ['Greeting & Welcome', 'Store Ambience & Grooming', 'Need Identification', 'Product Knowledge', 'Demonstration & Try-on', 'In-house Brand Recommendation', 'Objection Handling', 'Closing & Billing', 'After-sales & Warranty Info'];
  const msRow = (k = '', v = '') => `<div class="ms-row" data-sec><input class="input" data-k="k" placeholder="Section, e.g. Product Knowledge" value="${esc(k)}" aria-label="Section"><div class="ms-pct"><input class="input" data-k="v" type="number" min="0" max="100" inputmode="numeric" placeholder="–" value="${esc(v)}" aria-label="Score for ${esc(k || 'section')}"><span>%</span></div><button type="button" class="icon-btn" data-rm aria-label="Remove section">${ic('trash')}</button></div>`;
  function mysteryForm(D, r, presetStore) {
    const S = D.S, { monthLabel, curMonth } = UI;
    let file, lastText = '';
    // sections come from the Super Admin's scoring configuration (falls back to the standard criteria)
    const cfg = ((S.settings || {}).msScoring || {}).sections || MS_CRITERIA.map(name => ({ name, max: 10 }));
    const weight = Object.fromEntries(cfg.map(x => [x.name.toLowerCase(), x.max]));
    const secs = r ? Object.entries(r.sections || {}) : cfg.map(c => [c.name, '']);
    let photos = [...(r?.photos || [])];
    const m = modal({
      title: r ? 'Edit mystery shopping report' : 'Add mystery shopping report', size: 'wide',
      body: `<div class="ms-import">
          <div class="ms-import-h"><div><b>${ic('upload')} ${r ? 'Report document' : 'Step 1 · Upload the filled report'}</b><small>PDF, Word, Excel or CSV. The details are read from the file and filled in below for you to check. The file is attached to the report.</small></div>
          <a class="btn sm ghost" href="/api/templates/mystery-shopping.docx" download>${ic('download')} Blank Word template</a></div>
          <div id="fu"></div>
          <div class="ms-status hidden" id="mst" role="status" aria-live="polite"></div>
          <details class="ms-text hidden" id="mtx"><summary>Show text read from the file</summary><pre></pre></details>
        </div>
        <h4 class="ms-step">${r ? 'Report details' : 'Step 2 · Check and complete the details'}</h4>
        <div class="form-grid">
          <div class="field"><label for="st">Store *</label><select class="select" id="st"><option value="">Choose store…</option>${S.stores.map(s => `<option value="${s.id}" ${(r?.storeId || presetStore) === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
          <div class="field"><label for="mo">Report month *</label><input class="input" type="month" id="mo" value="${esc(r?.month || curMonth())}"></div>
          <div class="field"><label for="vd">Visit date</label><input class="input" type="date" id="vd" value="${esc(r?.visitDate || '')}"></div>
          <div class="field"><label for="du">Visit duration (minutes)</label><input class="input" type="number" min="0" id="du" value="${esc(r?.duration ?? '')}"></div>
          <div class="field"><label for="sh">Mystery shopper</label><input class="input" id="sh" value="${esc(r?.shopperName || '')}" placeholder="Name or agency"></div>
          <div class="field"><label for="sf">Staff who attended</label><input class="input" id="sf" value="${esc(r?.staffName || '')}"></div>
        </div>
        <div class="ms-sec-h"><label>Section scores</label><small>0–100 for each section. Leave blank if not assessed.</small></div>
        <div class="ms-rows" id="secs">${secs.map(([k, v]) => msRow(k, v)).join('')}</div>
        <button type="button" class="btn sm ghost" id="asec" style="margin-top:8px">${ic('plus')} Add section</button>
        <div class="ms-overall">
          <div class="field"><label for="sc">Overall score (%)</label><input class="input" type="number" min="0" max="100" id="sc" value="${esc(r?.score ?? '')}"></div>
          <div class="ms-avg" id="avg"></div>
        </div>
        <div class="ms-sec-h"><label>Photos (optional)</label><small>Store front, display or other visit photos – up to 12.</small></div>
        <div class="ms-photos" id="pho"></div>
        <div class="form-grid">
          <div class="field full"><label for="nt">Observations</label><textarea class="textarea" id="nt">${esc(r?.notes || '')}</textarea></div>
          <div class="field"><label for="sg">Strengths</label><textarea class="textarea" id="sg">${esc(r?.strengths || '')}</textarea></div>
          <div class="field"><label for="im">Areas of improvement</label><textarea class="textarea" id="im">${esc(r?.improvements || '')}</textarea></div>
          <div class="field full"><label for="ti">Report title</label><input class="input" id="ti" value="${esc(r?.title || '')}" placeholder="Filled in automatically if left blank"></div>
        </div>
        <div class="err modal-err"></div>`,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn" id="sv">${r ? 'Save changes' : 'Save report'}</button>`,
      onMount: mm => {
        const wire = () => {
          mm.qa('[data-rm]').forEach(b => b.onclick = () => { b.closest('.ms-row').remove(); avg(); });
          mm.qa('[data-sec] input').forEach(i => i.oninput = () => { i.closest('.ms-row').classList.remove('auto'); avg(); });
        };
        const avg = () => {
          // weighted by each section's maximum points in the scoring configuration
          const v = mm.qa('[data-sec]').map(rw => [rw.querySelector('[data-k=k]').value.trim().toLowerCase(), rw.querySelector('[data-k=v]').value]).filter(([, x]) => x !== '').map(([k, x]) => [weight[k] || 10, Number(x)]);
          const tw = v.reduce((t, [w]) => t + w, 0);
          const a = v.length ? Math.round(v.reduce((t, [w, x]) => t + w * x, 0) / tw) : null;
          mm.q('#avg').innerHTML = a == null ? '<small>Add section scores to see the weighted score.</small>' : `<small>Weighted score of ${v.length} section${v.length > 1 ? 's' : ''}</small><b>${a}%</b><button type="button" class="btn sm ghost" id="useavg">Use as overall</button>`;
          const u = mm.q('#useavg'); if (u) u.onclick = () => { mm.q('#sc').value = a; mm.q('#sc').classList.remove('auto'); };
        };
        mm.q('#asec').onclick = () => { mm.q('#secs').insertAdjacentHTML('beforeend', msRow()); wire(); mm.qa('[data-sec]').pop().querySelector('input').focus(); };
        mm.qa('input,select,textarea').forEach(el => el.addEventListener('input', () => el.classList.remove('auto')));
        wire(); avg();
        const status = (cls, html) => { const el = mm.q('#mst'); el.className = 'ms-status ' + cls; el.innerHTML = html; };
        const fill = (sel, v) => { const el = mm.q(sel); if (v == null || v === '') return false; el.value = v; el.classList.add('auto'); return true; };
        const readDoc = async f => {
          status('busy', `<span class="spin"></span> Reading ${esc(f.name)}…`);
          try {
            const x = await api('reports/extract', { body: { fileId: f.id } });
            lastText = x.text || '';
            const pre = mm.q('#mtx pre'); pre.textContent = lastText; mm.q('#mtx').classList.toggle('hidden', !lastText);
            if (!x.chars) {
              return status('warn', `${ic('alert')} <span><b>No text could be read from this file.</b> It may be a scanned photo. The file is attached; fill in the details below by hand.</span>`);
            }
            const F = x.fields; let n = 0;
            if (F.storeId && mm.q(`#st option[value="${F.storeId}"]`)) n += fill('#st', F.storeId);
            n += fill('#mo', F.month) + fill('#vd', F.visitDate) + fill('#du', F.duration) + fill('#sh', F.shopperName) + fill('#sf', F.staffName);
            n += fill('#nt', F.notes) + fill('#sg', F.strengths) + fill('#im', F.improvements);
            const secsIn = Object.entries(F.sections || {});
            if (secsIn.length) {
              // keep empty default rows only for sections not in the file
              const rows = mm.qa('[data-sec]');
              for (const [k, v] of secsIn) {
                let row = rows.find(rw => rw.querySelector('[data-k=k]').value.trim().toLowerCase() === k.toLowerCase());
                if (!row) { mm.q('#secs').insertAdjacentHTML('beforeend', msRow(k, '')); row = mm.qa('[data-sec]').pop(); }
                row.querySelector('[data-k=v]').value = v; row.classList.add('auto');
              }
              mm.qa('[data-sec]').forEach(rw => { if (!rw.classList.contains('auto') && rw.querySelector('[data-k=v]').value === '' && !r) rw.remove(); });
              wire(); n += secsIn.length;
            }
            if (F.score != null) n += fill('#sc', F.score);
            avg();
            if (F.score == null && secsIn.length) { const u = mm.q('#useavg'); u && u.click(); mm.q('#sc').classList.add('auto'); }
            const miss = [!F.storeId && 'store', !F.month && 'month', F.score == null && !secsIn.length && 'scores'].filter(Boolean);
            if (!n) status('warn', `${ic('alert')} <span><b>The file was attached, but no report details were recognised.</b> Fill them in below, or use the blank template so the details can be read next time.</span>`);
            else status('ok', `${ic('check')} <span><b>Filled in ${n} detail${n > 1 ? 's' : ''} from the file</b>, highlighted in green. Check them before saving.${miss.length ? ` Not found: ${miss.join(', ')}.` : ''}${F.storeText ? ` The file names the store “${esc(F.storeText)}”, which doesn't match a store in the list.` : ''}</span>`);
          } catch (ex) { status('warn', `${ic('alert')} <span>${esc(ex.message)}. The file is still attached; fill in the details by hand.</span>`); }
        };
        const drawPhotos = () => {
          const host = mm.q('#pho');
          host.innerHTML = photos.map(id => `<div class="ph"><img src="/api/files/${esc(id)}" alt="Visit photo"><button type="button" class="icon-btn" data-rp="${esc(id)}" aria-label="Remove photo">${ic('x')}</button></div>`).join('') + (photos.length < 12 ? `<label class="ph add">${ic('plus')}<span>Add photos</span><input type="file" accept="image/*" multiple hidden id="phi"></label>` : '');
          host.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { photos = photos.filter(x => x !== b.dataset.rp); drawPhotos(); });
          const inp = host.querySelector('#phi');
          if (inp) inp.onchange = async () => {
            const files = [...inp.files].slice(0, 12 - photos.length);
            host.querySelector('.ph.add span').textContent = 'Uploading…';
            for (const f of files) { try { const up = await UI.uploadFile(f); photos.push(up.id); } catch (ex) { toast(ex.message, 'error'); } }
            drawPhotos();
          };
        };
        drawPhotos();
        file = uploader(mm.q('#fu'), { big: !r, accept: '.pdf,.docx,.xlsx,.csv,.txt,image/*,.doc,.xls', label: r ? 'Upload report document' : 'Upload the filled mystery shopping report', fileId: r?.fileId, files: S.files, hint: 'Click or drop a file here · PDF, Word, Excel or CSV', icon: 'upload', onUpload: readDoc });
      }
    });
    m.q('#sv').onclick = async () => {
      if (file.busy()) return toast('Please wait for the upload to finish', 'error');
      const month = m.q('#mo').value, storeId = m.q('#st').value;
      if (!storeId) return (m.q('.modal-err').textContent = 'Choose the store this report is for.');
      if (!month) return (m.q('.modal-err').textContent = 'Choose the report month.');
      const sections = {}; m.qa('[data-sec]').forEach(x => { const k = x.querySelector('[data-k=k]').value.trim(), v = x.querySelector('[data-k=v]').value; if (k && v !== '') sections[k] = Math.max(0, Math.min(100, Number(v))); });
      const sc = val(m, '#sc'), du = val(m, '#du');
      const body = {
        storeId, type: 'mystery', month, title: val(m, '#ti') || `Mystery Shopping Report – ${monthLabel(month)}`,
        score: sc === '' ? null : Number(sc), sections, visitDate: m.q('#vd').value, duration: du === '' ? '' : Number(du),
        shopperName: val(m, '#sh'), staffName: val(m, '#sf'), notes: val(m, '#nt'), strengths: val(m, '#sg'), improvements: val(m, '#im'), fileId: file.get(), photos
      };
      const sv = m.q('#sv'); sv.disabled = true;
      try { await save(D, 'reports', r, body, r ? 'Report updated' : 'Mystery shopping report saved'); m.close(); } catch (ex) { errBox(m, ex); sv.disabled = false; }
    };
  }

  window.Forms = { save, del, errBox, uploader, storeForm, brandForm, modelForm, lookEditor, wireLook, mysteryForm, HL_ICONS };
})();
