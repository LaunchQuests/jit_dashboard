// Product catalogue imported from justintime.in (a Shopify store).
//  • sync(): reads /products.json page by page and creates/updates brands and models.
//  • enrichment: a slow background worker reads each product page's specification table.
// Imported models keep their Shopify id so a re-sync updates them instead of duplicating them.
const fs = require('fs');
const path = require('path');
const { segmentOf, IN_HOUSE } = require('./content');

const SITE = (process.env.CATALOG_SITE || 'https://justintime.in').replace(/\/$/, '');
const UA = 'Mozilla/5.0 (compatible; JIT-TrainingHub/1.0; +catalogue sync)';
const SKIP_TYPES = /^(gift card|service)$/i;
const GENDERS = ['Men', 'Women', 'Unisex', 'Kids', 'Boys', 'Girls', 'Couple'];
const MOVEMENTS = ['Automatic', 'Quartz', 'Solar', 'Mechanical', 'Kinetic', 'Smart', 'Hybrid', 'Digital'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const cap = s => String(s || '').replace(/\b\w/g, c => c.toUpperCase());

// Shopify CDN images accept a width parameter – used for thumbnails.
function img(url, w) { if (!url) return ''; return url + (url.includes('?') ? '&' : '?') + 'width=' + w; }

function deriveSpecs(p, brand) {
  const title = p.title || '', tags = (p.tags || []).filter(t => !/^loc-/.test(t)), body = strip(p.body_html).toLowerCase();
  const s = {};
  const g = GENDERS.find(x => tags.includes(x) || new RegExp(`\\b${x}\\b`).test(title)); if (g) s['Gender'] = g;
  const mv = MOVEMENTS.find(x => tags.includes(x) || new RegExp(`\\b${x}\\b`, 'i').test(title)); if (mv) s['Movement'] = mv;
  if (p.product_type) s['Display'] = p.product_type;
  const dial = /([A-Za-z]+(?: [A-Za-z]+)?) Dial\b/.exec(title.replace(new RegExp(`\\b(${[...GENDERS, ...MOVEMENTS].join('|')})\\b`, 'g'), '|'));
  if (dial) s['Dial Colour'] = cap(dial[1].split('|').pop().trim());
  const strap = /\b(Analog|Chronograph|Multi-function|Multi-Function|Digital|Analog-Digital|Smart|Hybrid|Automatic|Lcd|Amoled)\s+([A-Za-z ]+?)\s+Watch\b/i.exec(title);
  if (strap && !/dial/i.test(strap[2])) s['Strap Material'] = cap(strap[2]);
  const wr = /(\d+)\s*atm/.exec(body) || /(\d+)\s*m(?:etres|eters)?\s*water/.exec(body); if (wr) s['Water Resistance'] = wr[1] + ' ATM';
  const gl = /\b(sapphire|mineral|acrylic|hardlex|hesalite)\b/.exec(body); if (gl) s['Glass Material'] = cap(gl[1]);
  return s;
}

function splitTitle(title, brand, sku) {
  let t = String(title || '').trim();
  if (brand && t.toLowerCase().startsWith(brand.toLowerCase())) t = t.slice(brand.length).trim();
  if (sku && t.toUpperCase().endsWith(String(sku).toUpperCase())) t = t.slice(0, -String(sku).length).trim();
  const gi = t.search(new RegExp(`\\b(${GENDERS.join('|')})\\b`));
  const collection = gi > 0 ? t.slice(0, gi).trim() : '';
  return { name: t || title, collection };
}

function mapProduct(p) {
  const v = p.variants[0] || {};
  const ref = (v.sku || '').trim();
  const { name, collection } = splitTitle(p.title, p.vendor, ref);
  const tags = (p.tags || []).filter(t => !/^loc-/.test(t));
  return {
    shopifyId: String(p.id), handle: p.handle, url: `${SITE}/products/${p.handle}`,
    vendor: (p.vendor || '').trim(), title: p.title, name, collection, ref,
    category: p.product_type || 'Watch', gender: GENDERS.find(x => tags.includes(x)) || '',
    price: Number(v.price) || 0, compareAt: Number(v.compare_at_price) || 0,
    available: p.variants.some(x => x.available),
    images: (p.images || []).slice(0, 8).map(i => i.src),
    imageUrl: (p.images && p.images[0] && p.images[0].src) || '',
    tags, badges: tags.filter(t => /^cardbadge__/i.test(t)).map(t => t.split('__')[1]),
    overview: strip(p.body_html).replace(/Enjoy fast and secure delivery from Just In Time\.?/i, '').trim(),
    addedAt: p.created_at || p.published_at || new Date().toISOString(),
    derived: deriveSpecs(p, p.vendor)
  };
}

function createCatalog({ getDb, save, saveModels, uid, log = console.log }) {
  const state = { running: false, phase: 'idle', page: 0, seen: 0, created: 0, updated: 0, error: '', startedAt: '', finishedAt: '', enrich: { running: false, done: 0, failed: 0, current: '', sectionId: '', lastError: '' } };
  let listCache = null;
  const invalidate = () => { listCache = null; };

  // ---------- brands ----------
  function brandFor(db, vendor, now) {
    const key = vendor.toLowerCase();
    let b = db.brands.find(x => x.name.toLowerCase() === key);
    if (!b) {
      b = { id: uid('br'), name: vendor, tagline: '', description: '', inHouse: IN_HOUSE.some(n => n.toLowerCase() === key), segment: segmentOf(vendor), look: { case: 'steel', dial: '#1a1a1a', strap: 'leather-black' }, imageFileId: '', imageUrl: '', order: db.brands.length, active: true, source: 'jit', createdAt: now };
      db.brands.push(b);
      b._new = true;
    }
    if (!b.segment) b.segment = segmentOf(vendor);
    return b;
  }

  // ---------- full sync from products.json ----------
  async function fetchPage(n) {
    const dir = process.env.CATALOG_CACHE_DIR; // offline/dev: read previously downloaded pages p1.json…
    if (dir) { const f = path.join(dir, `p${n}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).products : []; }
    for (let attempt = 1; ; attempt++) {
      try {
        const r = await fetch(`${SITE}/products.json?limit=250&page=${n}`, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
        if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return (await r.json()).products || [];
      } catch (e) { if (attempt >= 4) throw e; await sleep(5000 * attempt); }
    }
  }

  async function sync({ initial = false } = {}) {
    if (state.running) return state;
    Object.assign(state, { running: true, phase: 'Reading justintime.in', page: 0, seen: 0, created: 0, updated: 0, error: '', startedAt: new Date().toISOString(), finishedAt: '' });
    const db = getDb();
    const now = new Date().toISOString();
    const byShop = new Map(db.models.filter(m => m.shopifyId).map(m => [m.shopifyId, m]));
    const seen = new Set();
    const firstImport = !db.models.some(m => m.source === 'jit');
    try {
      for (let n = 1; n < 400; n++) {
        state.page = n;
        const products = await fetchPage(n);
        if (!products.length) break;
        for (const p of products) {
          if (SKIP_TYPES.test(p.product_type || '') || !p.vendor) continue;
          const d = mapProduct(p);
          seen.add(d.shopifyId); state.seen++;
          const b = brandFor(db, d.vendor, now);
          let m = byShop.get(d.shopifyId);
          if (!m) {
            m = { id: 'md_' + d.shopifyId, source: 'jit', brandId: b.id, active: true, listed: true, specs: d.derived, specsSource: 'derived', highlights: [], sellingPoints: [], keyHighlights: [], howToSet: [], faqs: [], videoUrl: '', videoFileId: '', imageFileId: '', look: b.look, createdAt: now };
            db.models.push(m); byShop.set(d.shopifyId, m); state.created++;
            if (!firstImport && !initial) db.additions.push({ id: uid('ad'), kind: 'model', modelId: m.id, brandId: b.id, message: '', createdAt: now, auto: true });
          } else state.updated++;
          const { derived, vendor, ...rest } = d;
          Object.assign(m, rest, { brandId: m.brandId || b.id, listed: true, syncedAt: now });
          if (m.specsSource !== 'site') m.specs = { ...derived, ...(m.specsManual || {}) };
        }
        if (!process.env.CATALOG_CACHE_DIR) await sleep(1200); // be gentle with the live site
      }
      // products no longer on the website: hide (never delete – training history may reference them).
      // Safety: an empty or partial reply from the site must never hide the catalogue.
      const listedBefore = db.models.filter(m => m.source === 'jit' && m.listed !== false).length;
      if (!seen.size || (listedBefore > 200 && seen.size < listedBefore * 0.7)) {
        log(`Catalogue sync: only ${seen.size} of ${listedBefore} products seen – not hiding anything`);
        state.error = `Only ${seen.size} products were read from the website (expected about ${listedBefore}). Nothing was hidden.`;
      } else for (const m of db.models) if (m.source === 'jit' && !seen.has(m.shopifyId) && m.listed !== false) { m.listed = false; m.unlistedAt = now; }
      // new brands become "Latest Additions" entries (not on the very first import)
      for (const b of db.brands) if (b._new) { delete b._new; if (!firstImport && !initial) db.additions.push({ id: uid('ad'), kind: 'brand', brandId: b.id, message: '', createdAt: now, auto: true }); }
      refreshBrandArt(db);
      db.meta.catalog = { lastSync: now, products: seen.size, site: SITE };
      state.phase = 'done'; state.finishedAt = new Date().toISOString();
      log(`Catalogue sync: ${seen.size} products (${state.created} new, ${state.updated} updated)`);
    } catch (e) {
      state.error = e.message; state.phase = 'failed'; log('Catalogue sync failed: ' + e.message);
    } finally {
      state.running = false; invalidate(); saveModels(); save();
    }
    return state;
  }

  // A representative product photo for each brand card (prefer in-stock best sellers / new arrivals).
  function refreshBrandArt(db) {
    const best = {};
    for (const m of db.models) {
      if (!m.imageUrl || m.listed === false || m.active === false) continue;
      const sc = (m.available ? 4 : 0) + (m.badges || []).some(x => /best/i.test(x)) * 2 + (m.badges || []).some(x => /new/i.test(x));
      if (!best[m.brandId] || sc > best[m.brandId].sc) best[m.brandId] = { sc, url: m.imageUrl };
    }
    for (const b of db.brands) if (best[b.id] && !b.imageFileId) b.imageUrl = best[b.id].url;
  }

  // ---------- spec enrichment from product pages ----------
  function parseSpecs(html) {
    const parts = html.split(/<div class="[^"]*__spec-item-[a-z0-9]+[^"]*"/).slice(1);
    const out = {};
    for (const p of parts) {
      const t = /__spec-title[^"]*"[^>]*>([\s\S]*?)<\//.exec(p), v = /__spec-value[^"]*"[^>]*>([\s\S]*?)<\//.exec(p);
      const k = t && strip(t[1]), val = v && strip(v[1]);
      if (k && val && k.length < 40 && val.length < 120) out[k] = val;
    }
    const w = /(\d+)\s*Months?\s*(?:Manufacturer|International|Brand)?\s*Warranty/i.exec(strip(html));
    if (w) out['Warranty'] = w[1] + ' months manufacturer warranty';
    return out;
  }
  async function discoverSection(handle) {
    const r = await fetch(`${SITE}/products/${handle}`, { headers: { 'User-Agent': UA } });
    const h = await r.text();
    const i = h.indexOf('__spec-item-');
    if (i < 0) return '';
    const re = /id="shopify-section-([^"]+)"/g; let m, last = '';
    const before = h.slice(0, i); while ((m = re.exec(before))) last = m[1];
    return last;
  }
  function nextToEnrich(db) {
    let pick = null;
    for (const m of db.models) {
      if (m.source !== 'jit' || m.specsSource === 'site' || m.listed === false || (m.enrichFails || 0) >= 3) continue;
      if (!pick || (m.available && !pick.available) || (m.available === pick.available && m.addedAt > pick.addedAt)) pick = m;
    }
    return pick;
  }
  async function enrichOne(m) {
    const st = state.enrich;
    if (!st.sectionId) st.sectionId = await discoverSection(m.handle);
    const url = st.sectionId ? `${SITE}/products/${m.handle}?section_id=${encodeURIComponent(st.sectionId)}` : `${SITE}/products/${m.handle}`;
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.status === 404) { m.enrichFails = 9; return; }
    if (r.status === 429) throw Object.assign(new Error('rate limited'), { backoff: true });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const specs = parseSpecs(await r.text());
    if (Object.keys(specs).length < 3) { st.sectionId = ''; throw new Error('no specification table found'); }
    m.specs = { ...specs, ...(m.specsManual || {}) };
    m.specsSource = 'site'; m.enrichedAt = new Date().toISOString();
    if (specs['Gender'] && !m.gender) m.gender = specs['Gender'];
  }
  async function enrichLoop() {
    const st = state.enrich;
    if (st.running) return;
    st.running = true;
    const delay = Number(process.env.CATALOG_ENRICH_DELAY_MS || 2500);
    let dirty = 0;
    try {
      while (st.running) {
        if (state.running) { await sleep(10000); continue; }
        const db = getDb();
        const m = nextToEnrich(db);
        if (!m) { st.current = ''; await sleep(30 * 60000); continue; }
        st.current = m.title;
        try { await enrichOne(m); st.done++; dirty++; }
        catch (e) { st.failed++; st.lastError = e.message; m.enrichFails = (m.enrichFails || 0) + 1; if (e.backoff) await sleep(60000); }
        if (dirty >= 50) { dirty = 0; saveModels(); invalidate(); }
        await sleep(delay);
      }
    } finally { st.running = false; if (dirty) { saveModels(); invalidate(); } }
  }
  function stopEnrich() { state.enrich.running = false; }

  // ---------- queries for the API ----------
  function visible(m, all) { return all || (m.active !== false && m.listed !== false); }
  function lite(m, db) {
    return { id: m.id, brandId: m.brandId, name: m.name, collection: m.collection || '', ref: m.ref || '', category: m.category || '', gender: m.gender || '', price: m.price || 0, imageUrl: m.imageFileId ? '/api/files/' + m.imageFileId : m.imageUrl ? img(m.imageUrl, 480) : '', imageFileId: m.imageFileId || '', available: m.available !== false, active: m.active !== false, listed: m.listed !== false, hasVideo: !!(m.videoUrl || m.videoFileId), source: m.source || 'manual', badges: m.badges || [], addedAt: m.addedAt || m.createdAt, look: m.look };
  }
  function query(db, { brandId, q, cat, gender, stock, page = 1, limit = 48, all = false, video, sort }) {
    const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    let list = db.models.filter(m => visible(m, all) && (!brandId || m.brandId === brandId) && (!cat || m.category === cat) && (!gender || m.gender === gender) && (!stock || m.available !== false) && (!video || !!(m.videoUrl || m.videoFileId)));
    if (words.length) {
      const brandName = Object.fromEntries(db.brands.map(b => [b.id, b.name.toLowerCase()]));
      list = list.filter(m => { const hay = `${m.title || m.name} ${m.ref} ${brandName[m.brandId] || ''} ${m.collection || ''}`.toLowerCase(); return words.every(w => hay.includes(w)); });
    }
    const facets = { cat: {}, gender: {} };
    list.forEach(m => { facets.cat[m.category] = (facets.cat[m.category] || 0) + 1; if (m.gender) facets.gender[m.gender] = (facets.gender[m.gender] || 0) + 1; });
    if (sort === 'new') list.sort((a, b) => String(b.addedAt || b.createdAt).localeCompare(String(a.addedAt || a.createdAt)));
    else list.sort((a, b) => (b.available !== false) - (a.available !== false) || !!(b.videoUrl || b.videoFileId) - !!(a.videoUrl || a.videoFileId) || String(b.addedAt || b.createdAt).localeCompare(String(a.addedAt || a.createdAt)));
    limit = Math.min(200, Math.max(1, Number(limit) || 48)); page = Math.max(1, Number(page) || 1);
    return { total: list.length, page, pages: Math.max(1, Math.ceil(list.length / limit)), limit, facets, items: list.slice((page - 1) * limit, page * limit).map(m => lite(m, db)) };
  }
  function brandCounts(db) {
    const c = {};
    for (const m of db.models) if (visible(m)) c[m.brandId] = (c[m.brandId] || 0) + 1;
    return c;
  }
  // Latest Additions timeline: newest products + new brands + admin announcements, newest first
  function latest(db, { page = 1, limit = 24 } = {}) {
    if (!listCache) {
      const items = [];
      const announced = new Set(db.additions.filter(a => a.modelId).map(a => a.modelId));
      const iso = v => { const t = Date.parse(v); return isNaN(t) ? '' : new Date(t).toISOString(); };
      for (const a of db.additions) items.push({ ...a, at: iso(a.createdAt) });
      // the website's newest products (by date added on justintime.in), most recent 400
      const recent = db.models.filter(m => visible(m) && !announced.has(m.id)).sort((a, b) => (Date.parse(b.addedAt || b.createdAt) || 0) - (Date.parse(a.addedAt || a.createdAt) || 0)).slice(0, 400);
      for (const m of recent) items.push({ id: 'auto_' + m.id, kind: 'model', modelId: m.id, brandId: m.brandId, message: '', at: iso(m.addedAt || m.createdAt), auto: true });
      items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      listCache = items;
    }
    limit = Math.min(60, Math.max(1, Number(limit) || 24)); page = Math.max(1, Number(page) || 1);
    const byId = new Map(db.models.map(m => [m.id, m]));
    const out = listCache.slice((page - 1) * limit, page * limit).map(a => {
      const m = a.modelId && byId.get(a.modelId), b = db.brands.find(x => x.id === (a.brandId || (m && m.brandId)));
      return { id: a.id, kind: a.kind, at: a.at, message: a.message || (a.kind === 'brand' ? `New brand ${b ? b.name : ''} introduced – collection available for training.` : `New ${b ? b.name : ''} model added – now available for training.`), title: a.title || '', brandId: b ? b.id : '', brandName: b ? b.name : '', model: m ? lite(m, db) : null, imageUrl: m && m.imageUrl ? img(m.imageUrl, 480) : (b && b.imageUrl ? img(b.imageUrl, 480) : '') };
    }).filter(x => x.model || x.kind !== 'model');
    return { total: listCache.length, page, pages: Math.max(1, Math.ceil(listCache.length / limit)), items: out };
  }

  return { state, sync, enrichLoop, stopEnrich, query, lite, brandCounts, latest, invalidate, img, refreshBrandArt, parseSpecs };
}

module.exports = { createCatalog, img };
