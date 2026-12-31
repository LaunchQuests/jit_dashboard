/* Shared learning screens – Product Training, Features & Benefits and Mechanisms.
   The Store App uses them directly; the Management Dashboard's Product Knowledge shows the same screens read-only.
   ctx: { S() -> bootstrap data, prog(id), isFav(id), store(key, value), setCleanup(fn), readOnly, home } */
(function () {
  const { ic, esc, watchArt, api, toast, youTubeId, vimeoId } = UI;
  // fields kept in the catalogue but never shown in training (no prices or stock information in training)
  const NO_SHOW = /\bmrp\b|price|stock|availab/i;
  window.Learn = function (ctx) {
  const RO = !!ctx.readOnly;
  const HOME = ctx.home || '#/home';
  const { prog, isFav, store } = ctx;
  const setCleanup = f => ctx.setCleanup(f);
  const modelCache = new Map();
  const brandById = id => ctx.S().brands.find(b => b.id === id);
  const brandArt = b => b.imageFileId ? watchArt(b, b.name) : b.imageUrl ? watchArt({ imageUrl: b.imageUrl, name: b.name }, b.name) : watchArt({ look: b.look }, b.name);
  const SEG = { fashion: 'Fashion Brand', manufacturer: 'Watch Manufacturer', luxury: 'Luxury Brand' };
  async function getModel(id) {
    if (modelCache.has(id)) return modelCache.get(id);
    const m = await api('catalog/' + id);
    modelCache.set(id, m);
    return m;
  }
  const loading = (page, label = 'Loading…') => { page.innerHTML = `<div class="wrap"><div class="loading-box"><span class="spin"></span>${esc(label)}</div></div>`; };
  const crumbs = (items) => `<div class="crumbs"><a class="back" href="${items[items.length - 2] ? items[items.length - 2][1] : HOME}" aria-label="Back">${ic('left')}</a>${items.map(([l, h], i) => i < items.length - 1 ? `<a href="${h}">${esc(l)}</a> / ` : `<span>${esc(l)}</span>`).join('')}</div>`;
  const errBox = (page, ex, retry) => { page.innerHTML = `<div class="wrap"><div class="card pad empty-state">${ic(ex.offline ? 'wifioff' : 'alert')}<h3>${ex.offline ? 'You are offline' : 'Something went wrong'}</h3><p class="muted">${esc(ex.message)}</p><button class="btn" id="retry">${ic('refresh')} Try again</button></div></div>`; page.querySelector('#retry').onclick = retry; };

  const brandCard = b => `<a class="brand-card" href="#/brand/${b.id}">${brandArt(b)}<b>${esc(b.name)}</b><small>${(b.count || 0).toLocaleString('en-IN')} models</small></a>`;

  // ---------------- PRODUCT TRAINING ----------------
  let browse = { q: '', seg: '' };
  function pageBrands(page) {
    page.innerHTML = `<div class="wrap">${crumbs([['Home', HOME], ['Product Training', '#/brands']])}
      <div class="page-h"><div><h1 class="section-title">Product Training</h1><p class="section-sub">Select a brand to explore its watches, or search the full catalogue.</p></div></div>
      <div class="toolbar"><label class="search grow"><span class="sr">Search all watches</span>${ic('search')}<input class="input" id="gq" placeholder="Search any watch – brand, collection or model number…" value="${esc(browse.q)}" autocomplete="off"></label></div>
      <div class="chips" style="margin-bottom:14px"><button class="chip ${!browse.seg ? 'on' : ''}" data-s="">All brands</button>${Object.entries(SEG).map(([k, l]) => `<button class="chip ${browse.seg === k ? 'on' : ''}" data-s="${k}">${l}</button>`).join('')}</div>
      <div id="res"></div></div>`;
    const res = page.querySelector('#res');
    const drawBrands = () => { const list = ctx.S().brands.filter(b => !browse.seg || b.segment === browse.seg); res.innerHTML = `<div class="brand-grid">${list.map(brandCard).join('')}</div>`; };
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
    return `<a class="model-card" href="#/model/${m.id}">${isFav(m.id) ? `<span class="fav">${ic('heart')}</span>` : ''}${p >= 90 ? `<span class="done" title="Training completed">${ic('checkc')}</span>` : ''}${m.hasVideo ? `<span class="vid" title="Training video">${ic('play')}</span>` : ''}${watchArt(m, (brandById(m.brandId) || {}).name)}<small class="bn">${esc((brandById(m.brandId) || {}).name || '')}</small><b>${esc(m.collection || m.name)}</b><small>${esc(m.ref)}</small>${p > 0 && p < 90 ? `<span class="pbar"><i style="width:${p}%"></i></span>` : ''}</a>`;
  }
  let bf = {};
  function pageBrand(page, b) {
    if (bf.brand !== b.id) bf = { brand: b.id, cat: '', gender: '', q: '', items: [], page: 0, total: 0, facets: null };
    page.innerHTML = `<div class="wrap">${crumbs([['Product Training', '#/brands'], [b.name, '#/brand/' + b.id]])}
      <div class="brand-head"><div class="bn">${esc(b.name)}</div><div class="tg">${esc(b.tagline || SEG[b.segment] || '')}</div>${b.description ? `<p class="ds">${esc(b.description)}</p>` : `<p class="ds">${(b.count || 0).toLocaleString('en-IN')} watches available for training.</p>`}${brandArt(b)}</div>
      ${b.story ? `<details class="card pad brand-story"><summary>${ic('book')} <b>Brand story</b><span class="muted"> – tap to read</span></summary><p>${esc(b.story).replace(/\n/g, '<br>')}</p></details>` : ''}
      <div class="toolbar wrapf"><div class="chips" id="cats"></div>
        <select class="select sm" id="gd" aria-label="Gender"><option value="">All</option></select>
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
        if (bf.cat) qs.set('cat', bf.cat); if (bf.gender) qs.set('gender', bf.gender); if (bf.q) qs.set('q', bf.q);
        const r = await api('catalog?' + qs);
        bf.page = r.page; bf.total = r.total; bf.items.push(...r.items);
        if (!bf.facetsFor || bf.facetsFor !== b.id + bf.gender + bf.q) { if (!bf.cat) { bf.facets = r.facets; bf.facetsFor = b.id + bf.gender + bf.q; } }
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
    if (RO) return;
    ctx.S().progress.models[m.id] = Math.max(prog(m.id), v); ctx.S().progress.lastModelId = m.id;
    api('progress', { body: { modelId: m.id, percent: v } }).catch(() => {});
  }
  function pageTrain(page, m) {
    const b = brandById(m.brandId) || { id: m.brandId, name: m.brandName };
    const file = m.videoFileId && ctx.S().files[m.videoFileId];
    const yt = youTubeId(m.videoUrl), vm = vimeoId(m.videoUrl);
    const direct = !yt && !vm && m.videoUrl && /^https?:\/\//.test(m.videoUrl);
    const mode = file || (m.videoFileId && !file) ? 'video' : yt || vm ? 'embed' : direct ? 'video' : 'present';
    const src = m.videoFileId ? `/api/files/${m.videoFileId}` : m.videoUrl;
    const hls = highlightsOf(m), sps = sellingOf(m);
    page.innerHTML = `<div class="wrap">
      ${crumbs([[b.name, '#/brand/' + b.id], [m.collection || m.name, '#/model/' + m.id], ['Training', '#']])}
      <div class="video-page">
        <div>
          <div class="vp-title"><h1>How to Present This Watch</h1><p>${esc(b.name)} ${esc(m.collection || '')} · ${esc(m.ref)}</p></div>
          <div style="margin-top:14px" id="pw"></div>
          <div class="tp${RO ? ' hidden' : ''}"><div class="row"><span>Training progress</span><b id="pp">${prog(m.id)}%</b></div><div class="progress"><i id="pbar" style="width:${prog(m.id)}%"></i></div></div>
          ${mode === 'embed' && !RO ? `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px"><button class="btn ghost sm" id="mark">${ic('checkc')} Mark training as completed</button>${yt ? '<span class="help">Progress is saved automatically as you watch.</span>' : ''}</div>` : ''}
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
    if (!RO && ctx.S().progress.lastModelId !== m.id) saveProgress(m, 0);

    const pw = page.querySelector('#pw');
    if (mode === 'embed') {
      const url = yt ? `https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}` : `https://player.vimeo.com/video/${vm}`;
      pw.innerHTML = `<div class="player"><iframe id="ytf" src="${url}" title="${esc(m.name)} training video" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
      if (!RO) page.querySelector('#mark').onclick = () => setProg(100);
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
      setCleanup(() => { clearInterval(poll); flush(); });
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
    setCleanup(() => { v.pause(); flush(); });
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
    setCleanup(() => { playing = false; cancelAnimationFrame(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); flush(); });
  }



  // ---------------- PRODUCT DETAILS ----------------
  const SPEC_ICON = [[/water/i, 'droplet'], [/glass|crystal/i, 'gem'], [/movement|calibre|caliber/i, 'cog'], [/diameter|case size|thickness|case shape/i, 'ring'], [/dial colou?r/i, 'palette'], [/dial/i, 'clock'], [/strap|bracelet|buckle|clasp|band/i, 'link'], [/warranty/i, 'shield'], [/gender/i, 'user'], [/display|function/i, 'grid'], [/material/i, 'layers']];
  const specIcon = k => (SPEC_ICON.find(([re]) => re.test(k)) || [0, 'tag'])[1];
  const LEGACY = { warranty: 'Warranty', movement: 'Movement', caseMaterial: 'Case Material', caseSize: 'Case Size', waterResistance: 'Water Resistance', strap: 'Strap / Bracelet', dialColour: 'Dial Colour', functions: 'Functions' };
  function pageModel(page, m, tab = 'Overview') {
    const b = brandById(m.brandId) || { id: m.brandId, name: m.brandName };
    const sp = Object.entries(m.specs || {}).filter(([k, v]) => v && !NO_SHOW.test(k)).map(([k, v]) => [LEGACY[k] || k, v]);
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
      <div class="pd-info"><div class="nm"><div><small class="bn">${esc(b.name)}</small><h1>${esc(m.collection ? m.collection : m.name)}</h1><div class="sub">${esc(m.collection ? m.name : '')}</div><div class="ref">${esc(m.ref)}</div></div>${RO ? '' : `<button class="icon-btn" id="fav" aria-label="Save model" style="color:${isFav(m.id) ? 'var(--red)' : 'var(--text)'}">${ic('heart')}</button>`}</div>
      <div class="tabs" role="tablist">${Object.keys(tabs).map(t => `<button class="tab ${t === tab ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
      <div id="tc">${tabs[tab]()}</div>
      <div class="pd-acts"><a class="btn" href="#/train/${m.id}">${ic('play')} ${prog(m.id) >= 90 ? 'Watch training again' : (m.videoUrl || m.videoFileId ? 'Watch training video' : 'Start training presentation')}</a>${m.url ? `<a class="btn ghost" href="${esc(m.url)}" target="_blank" rel="noopener">${ic('external')} View on justintime.in</a>` : ''}</div></div></div></div>`;
    page.querySelectorAll('.tab').forEach(t => t.onclick = () => { page.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t)); page.querySelector('#tc').innerHTML = tabs[t.dataset.t](); });
    page.querySelectorAll('.thumbs button').forEach(bt => bt.onclick = () => { page.querySelector('#main img').src = imgs[+bt.dataset.i]; page.querySelectorAll('.thumbs button').forEach(x => x.classList.toggle('on', x === bt)); });
    const favB = page.querySelector('#fav');
    if (favB) favB.onclick = async () => {
      try {
        const p = await api('favorites', { body: { modelId: m.id } });
        ctx.S().progress.favorites = p.favorites;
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
    page.innerHTML = `<div class="wrap">${crumbs([['Home', HOME], ['Features & Benefits', '#/features']])}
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
    page.innerHTML = `<div class="wrap">${crumbs([['Home', HOME], ['Mechanisms', '#/mechanisms']])}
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
  return { brandById, brandArt, SEG, getModel, loading, crumbs, errBox, brandCard, modelCard, pageBrands, pageBrand, pageTrain, pageModel, pageFeatures, pageMechanisms, pageMechanism };
  };
})();
