/* Public Mystery Shopping form – opened from the reusable link shared with shoppers (no login).
   Each submission creates a separate report with its own reference ID. */
(function () {
  const root = document.getElementById('root');
  const token = location.pathname.split('/').filter(Boolean).pop();
  const API = '/api/public/ms/' + encodeURIComponent(token);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = new Date().toISOString().slice(0, 10);
  const DRAFT = 'jit_ms_draft_' + token.slice(0, 8);
  let data, photos = [];

  const fail = msg => { root.innerHTML = `<div class="card pad pub-card"><h1>Link not active</h1><p class="muted">${esc(msg)}</p></div>`; };

  fetch(API).then(r => r.json().then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => {
    if (!ok) return fail(j.error || 'This link is no longer active.');
    data = j; draw();
  }).catch(() => fail('Could not load the form. Check the internet connection and open the link again.'));

  function draw() {
    const d = JSON.parse(localStorage.getItem(DRAFT) || '{}');
    const sec = data.scoring.sections;
    root.innerHTML = `<div class="pub-intro"><h1>Store visit report</h1><p class="muted">Thank you for visiting a Just In Time store. Please fill in this form right after your visit. It takes about 5 minutes.</p></div>
      <form id="f" class="ms-pub" novalidate>
        <section class="card pad"><h2><span class="n">1</span>Visit details</h2>
          <div class="form-grid">
            <div class="field"><label for="ci">City *</label><select class="select" id="ci"><option value="">Choose city</option>${data.cities.map(c => `<option value="${c.id}" ${d.cityId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
            <div class="field"><label for="st">Store visited *</label><select class="select" id="st"></select></div>
            <div class="field"><label for="vd">Visit date *</label><input class="input" type="date" id="vd" max="${today}" value="${esc(d.visitDate || today)}"></div>
            <div class="field"><label for="vt">Visit time</label><input class="input" type="time" id="vt" value="${esc(d.visitTime || '')}"></div>
            <div class="field"><label for="sn">Your name *</label><input class="input" id="sn" autocomplete="name" value="${esc(d.shopperName || '')}"></div>
            <div class="field"><label for="sp">Your mobile number</label><input class="input" id="sp" inputmode="tel" autocomplete="tel" value="${esc(d.shopperPhone || '')}"></div>
            <div class="field"><label for="sf">Staff who attended you</label><input class="input" id="sf" placeholder="Name or description" value="${esc(d.staffName || '')}"></div>
            <div class="field"><label for="du">Time spent in store (minutes)</label><input class="input" type="number" min="0" max="600" id="du" value="${esc(d.duration || '')}"></div>
          </div></section>
        <section class="card pad"><h2><span class="n">2</span>Scores</h2><p class="muted" style="margin-bottom:12px">Give points for each area. Leave an area blank if you could not assess it.</p>
          <div class="ms-score-list">${sec.map((s, i) => `<div class="ms-score"><label for="p${i}">${esc(s.name)}</label><div class="pts" role="radiogroup" aria-label="${esc(s.name)}">${pointButtons(s, i, (d.points || {})[s.name])}</div></div>`).join('')}</div>
          <div class="ms-total" id="tot"></div></section>
        <section class="card pad"><h2><span class="n">3</span>Your observations</h2>
          <div class="field"><label for="nt">What happened during the visit?</label><textarea class="textarea" id="nt" rows="4">${esc(d.notes || '')}</textarea></div>
          <div class="field"><label for="sg">What did the staff do well?</label><textarea class="textarea" id="sg" rows="3">${esc(d.strengths || '')}</textarea></div>
          <div class="field"><label for="im">What could be improved?</label><textarea class="textarea" id="im" rows="3">${esc(d.improvements || '')}</textarea></div></section>
        <section class="card pad"><h2><span class="n">4</span>Photos <small class="muted">(optional)</small></h2><p class="muted" style="margin-bottom:10px">For example the store front or a display. Up to 10 photos.</p><div class="ms-photos" id="pho"></div></section>
        <div class="err" id="e" role="alert"></div>
        <button class="btn lg" id="sub" style="width:100%">Submit report</button>
      </form>`;
    const ci = root.querySelector('#ci'), st = root.querySelector('#st');
    const fill = () => { const list = data.stores.filter(s => !ci.value || s.cityId === ci.value); st.innerHTML = `<option value="">${ci.value ? 'Choose store' : 'Choose the city first'}</option>` + list.map(s => `<option value="${s.id}" ${d.storeId === s.id ? 'selected' : ''}>${esc(s.name)}${s.address ? ' – ' + esc(s.address) : ''}</option>`).join(''); };
    ci.onchange = () => { fill(); saveDraft(); }; fill();
    root.querySelectorAll('.pts button').forEach(b => b.onclick = () => {
      const grp = b.parentElement, on = b.classList.contains('on');
      grp.querySelectorAll('button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
      if (!on) { b.classList.add('on'); b.setAttribute('aria-checked', 'true'); }
      total(); saveDraft();
    });
    root.querySelectorAll('input,select,textarea').forEach(el => el.addEventListener('change', saveDraft));
    drawPhotos(); total();
    root.querySelector('#f').onsubmit = submit;
  }
  function pointButtons(s, i, cur) {
    const vals = s.max <= 10 ? Array.from({ length: s.max + 1 }, (_, k) => k) : Array.from({ length: 11 }, (_, k) => Math.round(k * s.max / 10));
    return vals.map(v => `<button type="button" role="radio" aria-checked="${cur === v}" class="${cur === v ? 'on' : ''}" data-s="${esc(s.name)}" data-v="${v}">${v}</button>`).join('') + `<span class="mx">/ ${s.max}</span>`;
  }
  function points() { const o = {}; root.querySelectorAll('.pts button.on').forEach(b => { o[b.dataset.s] = Number(b.dataset.v); }); return o; }
  function total() {
    const p = points(); let got = 0, max = 0;
    data.scoring.sections.forEach(s => { if (p[s.name] != null) { got += p[s.name]; max += s.max; } });
    root.querySelector('#tot').innerHTML = max ? `Score so far: <b>${Math.round(got / max * 100)}%</b> <span class="muted">(${got} of ${max} points)</span>` : '<span class="muted">Tap a number for each area.</span>';
  }
  function values() {
    const v = s => root.querySelector(s).value.trim();
    return { cityId: v('#ci'), storeId: v('#st'), visitDate: v('#vd'), visitTime: v('#vt'), shopperName: v('#sn'), shopperPhone: v('#sp'), staffName: v('#sf'), duration: v('#du'), notes: v('#nt'), strengths: v('#sg'), improvements: v('#im'), points: points() };
  }
  function saveDraft() { try { localStorage.setItem(DRAFT, JSON.stringify(values())); } catch { /* private mode */ } }
  function drawPhotos() {
    const host = root.querySelector('#pho');
    host.innerHTML = photos.map((p, i) => `<div class="ph"><img src="${p.url}" alt="Photo ${i + 1}"><button type="button" class="icon-btn" data-rm="${i}" aria-label="Remove photo">×</button></div>`).join('') + (photos.length < 10 ? `<label class="ph add"><b>+</b><span>Add photos</span><input type="file" accept="image/*" multiple hidden id="phi"></label>` : '');
    host.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { photos.splice(Number(b.dataset.rm), 1); drawPhotos(); });
    const inp = host.querySelector('#phi');
    if (inp) inp.onchange = async () => {
      const files = [...inp.files].slice(0, 10 - photos.length);
      host.querySelector('.ph.add span').textContent = 'Uploading…';
      for (const f of files) {
        try {
          const blob = await shrink(f);
          const r = await fetch(API + '/photo', { method: 'POST', headers: { 'Content-Type': blob.type, 'X-File-Name': encodeURIComponent(f.name) }, body: blob });
          const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Upload failed');
          photos.push({ id: j.id, url: URL.createObjectURL(blob) });
        } catch (ex) { alert(f.name + ': ' + ex.message); }
      }
      drawPhotos();
    };
  }
  // resize large phone photos before upload (keeps uploads fast on mobile data)
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 1.5e6) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(res => c.toBlob(b => res(b || file), 'image/jpeg', 0.85));
    } catch { return file; }
  }
  async function submit(ev) {
    ev.preventDefault();
    const e = root.querySelector('#e'), b = root.querySelector('#sub'), v = values();
    e.textContent = '';
    if (!v.storeId) return (e.textContent = 'Choose the city and the store you visited.');
    if (!v.visitDate) return (e.textContent = 'Enter the visit date.');
    if (!v.shopperName) return (e.textContent = 'Enter your name.');
    if (!Object.keys(v.points).length) return (e.textContent = 'Give a score for at least one area.');
    b.disabled = true; b.textContent = 'Submitting…';
    try {
      const r = await fetch(API + '/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, photos: photos.map(p => p.id) }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Could not submit the report');
      localStorage.removeItem(DRAFT);
      const store = data.stores.find(s => s.id === v.storeId);
      root.innerHTML = `<div class="card pad pub-card done"><div class="res-ic ok">✓</div><h1>Thank you!</h1><p class="muted">Your report for <b>${esc(store ? store.name : '')}</b> has been submitted.</p><p class="ref">Reference ID<br><b>${esc(j.refId)}</b></p><p class="muted" style="font-size:14px">Please keep this reference ID. You can use the same link again for your next visit.</p><button class="btn ghost" id="again">Submit another report</button></div>`;
      root.querySelector('#again').onclick = () => { photos = []; draw(); window.scrollTo(0, 0); };
      window.scrollTo(0, 0);
    } catch (ex) { e.textContent = ex.message === 'Failed to fetch' ? 'No connection. Your answers are saved on this phone – try again when you are online.' : ex.message; b.disabled = false; b.textContent = 'Submit report'; }
  }
})();
