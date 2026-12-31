// Just In Time Training Hub – zero-dependency Node server
// Serves: Store App (/), Management Dashboard (/management), Admin Dashboard (/admin) and a JSON API (/api/*).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { hash, verify, uid, token } = require('./lib/util');
const { seed } = require('./lib/seed');
const { extractText } = require('./lib/extract');
const { parseMystery, templateDocx, CRITERIA } = require('./lib/mystery');
const content = require('./lib/content');
const { createCatalog, img } = require('./lib/catalog');
const { createHub } = require('./lib/hub');
const { createPhase2 } = require('./lib/phase2');
const mechSeed = require('./lib/mechanisms');

const PORT = Number(process.env.PORT) || 3000;
const PUB = path.join(__dirname, 'public');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const UPLOADS = path.join(DATA, 'uploads');
const DB_FILE = path.join(DATA, 'db.json');
const MODELS_FILE = path.join(DATA, 'models.json'); // product catalogue kept separately: large, changes rarely
const MAX_UPLOAD = 1024 * 1024 * 1024; // 1 GB (training videos)
const SESSION_DAYS = 30;
const UNLOCK_MINUTES = 30;
const PORTALS = ['store', 'management', 'admin'];
// 'training' = Product Knowledge (view only). Management can never change products, videos, features or mechanisms.
const MODULES = ['stores', 'training', 'reports_training', 'reports_mystery', 'notify', 'updates', 'help', 'manage_stores', 'upload_reports', 'assessments'];
// Collections management users may write to, and the module that grants it
const MGMT_WRITE = { stores: 'manage_stores', brands: 'manage_products', models: 'manage_products', reports: 'upload_reports', mechanisms: 'manage_products', comparisons: 'manage_products' };
// Phase 2: permissions the Super Admin grants to individual admin users
const ADMIN_PERMS = ['ms_view', 'ms_link', 'training_reports', 'reports_upload', 'products', 'brand_story', 'videos', 'mechanisms', 'stores', 'notify', 'assessments', 'content'];
// what each permission means for management users (management access is set per module)
const MGMT_PERM = { ms_view: 'reports_mystery', training_reports: 'reports_training', reports_upload: 'upload_reports', products: 'manage_products', brand_story: 'manage_products', videos: 'manage_products', mechanisms: 'manage_products', stores: 'manage_stores', notify: 'notify', assessments: 'assessments' };
// module checks for admin users → admin permission
const ADMIN_MOD = { stores: true, training: true, help: true, updates: true, reports_training: 'training_reports', reports_mystery: 'ms_view', notify: 'notify', manage_stores: 'stores', manage_products: 'products', upload_reports: 'reports_upload', assessments: 'assessments' };

// ---------- persistence ----------
let db;
function load() {
  fs.mkdirSync(UPLOADS, { recursive: true });
  if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  else { db = seed(DATA); modelsDirty = true; saveNow(); console.log('Seeded sample data.'); }
  if (fs.existsSync(MODELS_FILE)) db.models = JSON.parse(fs.readFileSync(MODELS_FILE, 'utf8'));
  else { db.models = db.models || []; modelsDirty = true; }
  migrate();
}
function migrate() {
  db.meta = db.meta || {};
  db.settings = db.settings || { logoFileId: '', icons: {}, brandVersion: 1 };
  if ((db.meta.version || 1) < 2) {
    // v2: management can add stores / products – grant to the main management account
    db.users.forEach(u => { if (u.role === 'management' && u.username === 'management' && u.access) { for (const m of ['manage_stores']) if (!u.access.modules.includes(m)) u.access.modules.push(m); } });
    db.meta.version = 2; saveNow();
  }
  if (db.meta.version < 3) {
    // v3: management can add reports (mystery shopping import) – grant to the main management account
    db.users.forEach(u => { if (u.role === 'management' && u.username === 'management' && u.access && !u.access.modules.includes('upload_reports')) u.access.modules.push('upload_reports'); });
    db.meta.version = 3; saveNow();
  }
  if (db.meta.version < 4) migrateV4();
  if (db.meta.version < 5) migrateV5();
  if (db.meta.version < 6) migrateV6();
}
// v5 (Phase 2 document): Super Admin, admin permissions, reusable MS link + scoring, soft delete audit,
// Mechanisms library, To-Do list, password reset links.
// v6 (Required Changes document): Management Product Knowledge is view-only; Store App has no Store Reports.
function migrateV6() {
  db.users.forEach(u => { if (u.role === 'management' && u.access) u.access.modules = (u.access.modules || []).filter(m => m !== 'manage_products'); });
  const r = db.resources.find(x => x.title === 'Why are reports locked?');
  if (r) Object.assign(r, { title: 'Where are the store reports?', body: 'Training and mystery shopping reports are shared with Management through the Management Dashboard. They are not shown in the Store App.', audience: 'management' });
  db.meta.version = 6; saveNow();
}
function migrateV5() {
  const now = new Date().toISOString();
  db.users.forEach(u => { if (u.role === 'admin') { if (u.super === undefined) u.super = true; u.access = u.access || { stores: 'all', modules: [] }; u.access.perms = u.access.perms || []; } });
  for (const k of ['todos', 'reportAudit', 'resetRequests', 'resetTokens']) db[k] = db[k] || [];
  if (!db.mechanisms) { const m = mechSeed.mechanisms(uid, now); db.mechanisms = m.mechanisms; db.comparisons = m.comparisons; }
  db.comparisons = db.comparisons || [];
  if (!db.settings.msToken) { db.settings.msToken = require('crypto').randomBytes(18).toString('base64url'); db.settings.msTokenAt = now; }
  if (!db.settings.msScoring) db.settings.msScoring = { sections: CRITERIA.map(name => ({ name, max: 10 })), passMark: 75, updatedAt: now, updatedBy: 'System' };
  db.meta.msSeq = db.meta.msSeq || 0;
  [...db.reports].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach(r => { if (r.type === 'mystery' && !r.refId) { db.meta.msSeq++; r.refId = `MS-${(r.createdAt || now).slice(0, 4)}-${String(db.meta.msSeq).padStart(6, '0')}`; } });
  db.brands.forEach(b => { if (b.story === undefined) b.story = ''; });
  db.meta.version = 5; saveNow();
}
// v4 (client requirement document): cities, employees, transfers, assessments, Features & Benefits,
// Latest Additions, real catalogue from justintime.in (sample brands/models removed).
function migrateV4() {
  const now = new Date().toISOString();
  for (const k of ['cities', 'employees', 'transfers', 'assessments', 'customQuestions', 'additions']) db[k] = db[k] || [];
  if (!db.tests) db.tests = content.tests(uid);
  if (!db.features || !db.features.length) db.features = content.features(uid, now);
  // cities from the free-text city on each store
  for (const s of db.stores) {
    const name = (s.city || '').trim() || 'Bengaluru';
    let c = db.cities.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!c) { c = { id: uid('ct'), name, state: s.state || '', active: true, createdAt: now }; db.cities.push(c); }
    s.cityId = s.cityId || c.id;
  }
  // remove the original demo watches (made-up models) unless someone edited them
  const { SAMPLE_REFS } = require('./lib/seed');
  const sampleIds = new Set(db.models.filter(m => !m.source && SAMPLE_REFS.includes(m.ref) && !m.updatedAt).map(m => m.id));
  db.models = db.models.filter(m => !sampleIds.has(m.id));
  db.brands = db.brands.filter(b => b.name !== 'Mont Eno' || db.models.some(m => m.brandId === b.id));
  for (const p of Object.values(db.progress)) { for (const id of Object.keys(p.models || {})) if (sampleIds.has(id)) delete p.models[id]; p.favorites = (p.favorites || []).filter(id => !sampleIds.has(id)); if (sampleIds.has(p.lastModelId)) delete p.lastModelId; }
  db.updates.forEach(u => { if (sampleIds.has(u.modelId)) u.modelId = ''; });
  db.brands.forEach(b => { b.segment = b.segment || content.segmentOf(b.name); if (b.active === undefined) b.active = true; });
  db.notifications.forEach(n => { n.target = n.target || (n.storeIds === 'all' ? 'all' : 'stores'); n.cityIds = n.cityIds || []; });
  db.users.forEach(u => { if (u.role === 'management' && u.username === 'management' && u.access && !u.access.modules.includes('assessments')) u.access.modules.push('assessments'); });
  db.meta.version = 4; modelsDirty = true; saveNow();
}
let saveTimer = null, modelsDirty = false;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 80); }
function saveModels() { modelsDirty = true; save(); }
function saveNow() {
  const { models, ...rest } = db;
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(rest));
  fs.renameSync(tmp, DB_FILE);
  if (modelsDirty) { modelsDirty = false; fs.writeFileSync(MODELS_FILE + '.tmp', JSON.stringify(models || [])); fs.renameSync(MODELS_FILE + '.tmp', MODELS_FILE); }
}

// ---------- helpers ----------
function E(status, message) { const e = new Error(message); e.status = status; return e; }
function send(res, status, body, headers = {}) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(data);
}
function readJson(req, limit = 4 * 1024 * 1024) {
  if (req.readJsonCache) return Promise.resolve(req.readJsonCache);
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(E(413, 'Payload too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { if (!chunks.length) return resolve({}); try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(E(400, 'Invalid JSON')); } });
    req.on('error', reject);
  });
}
function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
const secure = req => (req.headers['x-forwarded-proto'] === 'https' || process.env.COOKIE_SECURE === '1') ? '; Secure' : '';
const omit = (o, keys) => { const c = { ...o }; keys.forEach(k => delete c[k]); return c; };
const clean = s => (typeof s === 'string' ? s.trim().slice(0, 20000) : s);

function ctxFor(req, portal) {
  const t = cookies(req)['jit_' + portal];
  const s = t && db.sessions[t];
  if (!s || s.portal !== portal || Date.now() > s.expires) return null;
  if (portal === 'store') {
    const store = db.stores.find(x => x.id === s.storeId && x.active);
    return store ? { role: 'store', portal, store, session: s, key: store.id } : null;
  }
  const user = db.users.find(u => u.id === s.userId && u.active && u.role === portal);
  return user ? { role: user.role, portal, user, session: s, key: user.id } : null;
}
function requireCtx(req, roles) {
  const portal = req.headers['x-portal'];
  if (!PORTALS.includes(portal)) throw E(400, 'Missing portal');
  const ctx = ctxFor(req, portal);
  if (!ctx) throw E(401, 'Please sign in');
  if (roles && !roles.includes(ctx.role)) throw E(403, 'Not allowed');
  return ctx;
}
const canStore = (ctx, storeId) => ctx.role === 'admin' || (ctx.role === 'management' && (ctx.user.access.stores === 'all' || ctx.user.access.stores.includes(storeId))) || (ctx.role === 'store' && ctx.store.id === storeId);
const isSuper = ctx => !!(ctx && ctx.role === 'admin' && ctx.user.super);
const adminPerm = (ctx, p) => isSuper(ctx) || ((ctx.user.access && ctx.user.access.perms) || []).includes(p);
const hasMod = (ctx, m) => {
  if (ctx.role === 'admin') { const p = ADMIN_MOD[m]; return p === true || (p ? adminPerm(ctx, p) : isSuper(ctx)); }
  return ctx.role === 'management' && m !== 'manage_products' && ctx.user.access.modules.includes(m);
};
// can(ctx, permission): one check used across admin and management
const can = (ctx, p) => ctx.role === 'admin' ? adminPerm(ctx, p) : ctx.role === 'management' ? !!MGMT_PERM[p] && ctx.user.access.modules.includes(MGMT_PERM[p]) : false;
const unlocked = ctx => ctx.role === 'store' && ctx.session.unlockedUntil && Date.now() < ctx.session.unlockedUntil;

function canReadReport(ctx, r) {
  if (r.deletedAt) return false; // soft-deleted: only in the Super Admin's "Deleted reports" view
  if (ctx.role === 'admin') return can(ctx, r.type === 'mystery' ? 'ms_view' : 'training_reports') || can(ctx, 'reports_upload');
  if (ctx.role === 'management') return canStore(ctx, r.storeId) && hasMod(ctx, r.type === 'mystery' ? 'reports_mystery' : 'reports_training');
  return false; // Store App users never see reports (Admin and Management only)
}
function notifVisible(ctx, n) {
  if (ctx.role === 'admin') return true;
  if (ctx.role === 'management') return n.audience === 'management' || n.createdBy === ctx.user.id;
  if (n.audience !== 'stores' || (n.publishAt && n.publishAt > new Date().toISOString())) return false;
  if (n.target === 'cities') return (n.cityIds || []).includes(ctx.store.cityId);
  return n.storeIds === 'all' || n.storeIds.includes(ctx.store.id);
}

// ---------- output shaping ----------
const outStore = s => ({ ...omit(s, ['password', 'pin']), hasPin: !!s.pin });
const outUser = u => ({ ...omit(u, ['password']), super: u.role === 'admin' ? !!u.super : undefined });
const outReport = (ctx, r) => ({ ...omit(r, ['viewedBy']), viewed: ctx.role === 'management' ? r.viewedBy.includes(ctx.user.id) : r.viewedBy.length > 0, viewCount: r.viewedBy.length });
const outNotif = (ctx, n) => ({ ...omit(n, ['readBy']), read: n.readBy.includes(ctx.key), readCount: n.readBy.length });
const outFile = id => (id && db.files[id] ? db.files[id] : null);

function brandList(ctx) {
  const counts = catalog.brandCounts(db);
  return db.brands.filter(b => ctx.role !== 'store' || (b.active !== false && counts[b.id]))
    .map(b => ({ ...b, count: counts[b.id] || 0, imageUrl: b.imageUrl ? img(b.imageUrl, 400) : '' }))
    .sort((a, b) => (b.inHouse - a.inHouse) || (b.count - a.count) || a.name.localeCompare(b.name));
}
function bootstrap(ctx) {
  const me = ctx.role === 'store' ? { role: 'store', ...outStore(ctx.store), cityName: (db.cities.find(c => c.id === ctx.store.cityId) || {}).name || ctx.store.city || '', unlocked: unlocked(ctx) } : { ...outUser(ctx.user) };
  const out = {
    me, modules: MODULES,
    brands: brandList(ctx),
    // the full catalogue (20,000+ products) is paged through /api/catalog; only models with training content come here
    models: db.models.filter(m => (m.source !== 'jit' || m.videoUrl || m.videoFileId || (m.highlights || []).length) && (ctx.role === 'admin' || hasMod(ctx, 'manage_products') || (m.active !== false && m.listed !== false))),
    cities: db.cities.filter(c => ctx.role === 'admin' || c.active !== false),
    catalog: db.meta.catalog || null,
    updates: [...db.updates].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    resources: db.resources.filter(r => ctx.role !== 'store' || r.audience !== 'management'),
    notifications: db.notifications.filter(n => notifVisible(ctx, n)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(n => outNotif(ctx, n)),
    files: {}
  };
  if (ctx.role === 'store') {
    out.progress = db.progress[ctx.store.id] || { models: {}, favorites: [] };
    out.reports = [];
  } else {
    out.stores = db.stores.filter(s => canStore(ctx, s.id)).map(outStore);
    out.reports = db.reports.filter(r => canReadReport(ctx, r)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(r => outReport(ctx, r));
    out.progress = Object.fromEntries(Object.entries(db.progress).filter(([sid]) => canStore(ctx, sid)));
  }
  if (isSuper(ctx)) out.users = db.users.map(outUser);
  if (ctx.role !== 'store') out.perms = ctx.role === 'admin' ? (isSuper(ctx) ? ADMIN_PERMS : ADMIN_PERMS.filter(p => can(ctx, p))) : ADMIN_PERMS.filter(p => can(ctx, p));
  // file metadata referenced by anything visible
  const ids = new Set();
  [...out.brands, ...out.models].forEach(x => { x.imageFileId && ids.add(x.imageFileId); x.videoFileId && ids.add(x.videoFileId); });
  out.reports.forEach(r => { r.fileId && ids.add(r.fileId); (r.photos || []).forEach(x => ids.add(x)); });
  out.updates.forEach(u => u.fileId && ids.add(u.fileId));
  out.settings = omit(db.settings, ['msToken']);
  ids.forEach(id => { if (db.files[id]) out.files[id] = db.files[id]; });
  return out;
}

// ---------- files ----------
function deleteFile(id) {
  if (!id || !db.files[id]) return;
  delete db.files[id];
  fs.rm(path.join(UPLOADS, id), () => {});
}
function fileAccess(req, id) {
  const report = db.reports.find(r => r.fileId === id || (r.photos || []).includes(id));
  for (const p of PORTALS) {
    const ctx = ctxFor(req, p);
    if (!ctx) continue;
    if (!report || canReadReport(ctx, report) || isSuper(ctx)) return true;
  }
  return false;
}
// A file that can't be read (permissions, deleted mid-stream) must fail only that request, never the server
function pipeFile(stream, res) {
  stream.on('error', err => { console.error('File read error:', err.message); if (!res.headersSent) { res.writeHead(500); res.end('File unavailable'); } else res.destroy(); });
  stream.pipe(res);
}
function streamFile(req, res, filePath, mime, extraHeaders = {}) {
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const range = req.headers.range;
    const base = { 'Content-Type': mime, 'Accept-Ranges': 'bytes', ...extraHeaders };
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      let start = m && m[1] ? parseInt(m[1], 10) : 0;
      let end = m && m[2] ? parseInt(m[2], 10) : st.size - 1;
      if (m && !m[1] && m[2]) { start = Math.max(0, st.size - parseInt(m[2], 10)); end = st.size - 1; }
      if (start >= st.size || end >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...base, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      pipeFile(fs.createReadStream(filePath, { start, end }), res);
    } else {
      res.writeHead(200, { ...base, 'Content-Length': st.size });
      if (req.method === 'HEAD') return res.end();
      pipeFile(fs.createReadStream(filePath), res);
    }
  });
}
function upload(req, res) {
  const ctx = requireCtx(req, ['admin', 'management']);
  if (ctx.role === 'management' && !hasMod(ctx, 'manage_products') && !hasMod(ctx, 'upload_reports')) throw E(403, 'You do not have permission to upload files');
  const name = decodeURIComponent(req.headers['x-file-name'] || 'file').replace(/[\\/]/g, '_').slice(0, 200);
  const mime = (req.headers['content-type'] || 'application/octet-stream').split(';')[0];
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > MAX_UPLOAD) throw E(413, 'File too large (max 1 GB)');
  const id = uid('fl');
  const dest = path.join(UPLOADS, id);
  const out = fs.createWriteStream(dest);
  let size = 0, aborted = false;
  req.on('data', c => { size += c.length; if (size > MAX_UPLOAD && !aborted) { aborted = true; req.unpipe(out); out.destroy(); fs.rm(dest, () => {}); send(res, 413, { error: 'File too large (max 1 GB)' }); } });
  req.pipe(out);
  out.on('finish', () => {
    if (aborted) return;
    db.files[id] = { id, name, mime, size, createdAt: new Date().toISOString(), uploadedBy: ctx.user.name };
    save();
    send(res, 201, db.files[id]);
  });
  out.on('error', () => { if (!aborted) send(res, 500, { error: 'Upload failed' }); });
}

// ---------- collection CRUD (admin + limited management) ----------
const PICK = {
  stores: ['name', 'code', 'city', 'cityId', 'state', 'pincode', 'address', 'mapUrl', 'manager', 'phone', 'active'],
  brands: ['name', 'tagline', 'description', 'story', 'inHouse', 'look', 'imageFileId', 'order', 'segment', 'active'],
  models: ['brandId', 'name', 'ref', 'category', 'price', 'gender', 'look', 'overview', 'specs', 'highlights', 'sellingPoints', 'keyHighlights', 'howToSet', 'faqs', 'videoUrl', 'videoFileId', 'imageFileId', 'active', 'collection'],
  reports: ['storeId', 'type', 'title', 'month', 'score', 'sections', 'notes', 'trainer', 'attendees', 'fileId', 'visitDate', 'shopperName', 'staffName', 'duration', 'strengths', 'improvements', 'photos', 'visitTime'],
  updates: ['kind', 'title', 'body', 'brandId', 'modelId', 'fileId'],
  notifications: ['audience', 'storeIds', 'title', 'message', 'target', 'cityIds', 'imageFileId', 'info', 'publishAt'],
  users: ['name', 'title', 'username', 'email', 'role', 'active', 'access', 'super'],
  mechanisms: ['name', 'kind', 'parentId', 'tagline', 'summary', 'diagram', 'imageFileId', 'videoUrl', 'videoFileId', 'steps', 'typesTitle', 'types', 'typeNote', 'differences', 'advantages', 'limitations', 'benefits', 'suits', 'salesExplanation', 'examples', 'important', 'related', 'published', 'order', 'featured'],
  comparisons: ['title', 'leftId', 'rightId', 'rows', 'summary', 'published', 'order'],
  resources: ['category', 'title', 'body', 'audience'],
  cities: ['name', 'state', 'active'],
  features: ['group', 'name', 'explanation', 'benefit', 'selling', 'technical', 'keywords', 'order', 'active'],
  additions: ['kind', 'brandId', 'modelId', 'title', 'message']
};
const PREFIX = { stores: 'st', brands: 'br', models: 'md', reports: 'rp', updates: 'up', notifications: 'nt', users: 'us', resources: 'rs', cities: 'ct', features: 'ft', additions: 'ad', mechanisms: 'mc', comparisons: 'cp' };
const FILE_FIELDS = ['imageFileId', 'videoFileId', 'fileId'];

function pick(coll, body) {
  const o = {};
  for (const k of PICK[coll]) if (body[k] !== undefined) o[k] = clean(body[k]);
  return o;
}
function validate(coll, o, existing, ctx) {
  const need = (k, label) => { if (!String(o[k] ?? existing?.[k] ?? '').trim()) throw E(400, `${label} is required`); };
  if (coll === 'stores') {
    need('name', 'Store name');
    const dup = db.stores.find(s => s.name.toLowerCase() === String(o.name ?? existing.name).toLowerCase() && s.id !== existing?.id);
    if (dup) throw E(409, 'A store with this name already exists');
    const cid = o.cityId ?? existing?.cityId;
    const city = db.cities.find(c => c.id === cid);
    if (!city) throw E(400, 'Choose the city this store belongs to');
    o.city = city.name;
  }
  if (coll === 'cities') {
    need('name', 'City name');
    const n = String(o.name ?? existing.name).trim().toLowerCase();
    if (db.cities.find(c => c.name.toLowerCase() === n && c.id !== existing?.id)) throw E(409, 'This city already exists');
  }
  if (coll === 'features') {
    need('name', 'Feature name'); need('group', 'Category');
    if (o.keywords !== undefined) o.keywords = (Array.isArray(o.keywords) ? o.keywords : String(o.keywords).split(',')).map(k => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 20);
  }
  if (coll === 'brands' && o.segment !== undefined && !content.TEST_KEYS.includes(o.segment)) throw E(400, 'Invalid brand category');
  if (coll === 'brands') need('name', 'Brand name');
  if (coll === 'models') { need('name', 'Model name'); need('brandId', 'Brand'); if (o.price !== undefined) o.price = Number(o.price) || 0; }
  if (coll === 'reports') {
    need('storeId', 'Store'); need('month', 'Month'); need('type', 'Report type');
    if (!db.stores.find(s => s.id === (o.storeId ?? existing.storeId))) throw E(400, 'Unknown store');
    if (o.type && !['training', 'mystery'].includes(o.type)) throw E(400, 'Invalid report type');
    if (o.score !== undefined && o.score !== '' && o.score !== null) o.score = Math.max(0, Math.min(100, Number(o.score) || 0));
    if (o.duration !== undefined) o.duration = o.duration === '' ? '' : Math.max(0, Number(o.duration) || 0);
    if (o.sections && typeof o.sections === 'object') { const sx = {}; for (const [k, v] of Object.entries(o.sections).slice(0, 40)) { const n = String(k).trim().slice(0, 80); if (n && v !== '' && v != null) sx[n] = Math.max(0, Math.min(100, Number(v) || 0)); } o.sections = sx; }
    if (ctx.role === 'management') {
      if (!canStore(ctx, o.storeId ?? existing.storeId)) throw E(403, 'You do not have access to this store');
      const t = o.type ?? existing.type;
      if (!hasMod(ctx, t === 'mystery' ? 'reports_mystery' : 'reports_training')) throw E(403, 'You do not have access to these reports');
    }
    if (o.fileId && !db.files[o.fileId]) throw E(400, 'Unknown file');
  }
  if (coll === 'users') {
    need('name', 'Name'); need('username', 'Username');
    const un = String(o.username ?? existing.username).toLowerCase();
    if (db.users.find(u => u.username.toLowerCase() === un && u.id !== existing?.id)) throw E(409, 'Username already taken');
    if (o.role && !['admin', 'management'].includes(o.role)) throw E(400, 'Invalid role');
    if (o.access) o.access = { stores: o.access.stores === 'all' ? 'all' : (o.access.stores || []).filter(id => db.stores.find(s => s.id === id)), modules: (o.access.modules || []).filter(m => MODULES.includes(m)), perms: (o.access.perms || []).filter(p => ADMIN_PERMS.includes(p)) };
    if (existing && existing.id === ctx.user.id && (o.active === false || (o.role && o.role !== 'admin'))) throw E(400, 'You cannot deactivate or demote your own account');
  }
  if (coll === 'notifications') {
    need('title', 'Title'); need('message', 'Message');
    o.audience = o.audience === 'management' ? 'management' : 'stores';
    let ids = o.storeIds === 'all' ? 'all' : (Array.isArray(o.storeIds) ? o.storeIds : []);
    if (ctx.role === 'management') {
      o.audience = 'stores';
      if (ids === 'all' && ctx.user.access.stores !== 'all') ids = ctx.user.access.stores;
      else if (ids !== 'all') ids = ids.filter(id => canStore(ctx, id));
    }
    o.target = ['all', 'cities', 'stores'].includes(o.target) ? o.target : (ids === 'all' ? 'all' : 'stores');
    if (o.target === 'all') ids = ctx.role === 'management' && ctx.user.access.stores !== 'all' ? ctx.user.access.stores : 'all';
    if (o.target === 'cities') {
      if (ctx.role === 'management' && ctx.user.access.stores !== 'all') throw E(403, 'City-wide notifications are for users with access to all stores');
      o.cityIds = (Array.isArray(o.cityIds) ? o.cityIds : []).filter(id => db.cities.find(c => c.id === id));
      if (!o.cityIds.length && o.audience === 'stores') throw E(400, 'Choose at least one city');
      ids = [];
    } else o.cityIds = [];
    if (o.target === 'stores' && !ids.length && o.audience === 'stores') throw E(400, 'Choose at least one store');
    o.storeIds = ids;
    if (o.publishAt) { const t = Date.parse(o.publishAt); if (isNaN(t)) throw E(400, 'Invalid publication date'); o.publishAt = new Date(t).toISOString(); }
    if (o.imageFileId && !db.files[o.imageFileId]) throw E(400, 'Unknown image');
  }
  if (coll === 'updates' || coll === 'resources') need('title', 'Title');
  if (coll === 'reports' && o.photos !== undefined) o.photos = (Array.isArray(o.photos) ? o.photos : []).filter(id => db.files[id]).slice(0, 12);
  if (coll === 'users') {
    if (o.super !== undefined) o.super = !!o.super;
    if (existing && existing.id === ctx.user.id && o.super === false) throw E(400, 'You cannot remove Super Admin from your own account');
  }
  if (coll === 'mechanisms') {
    need('name', 'Mechanism name');
    const sa = (v, n = 30) => (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => String(x ?? '').trim().slice(0, 1000)).filter(Boolean).slice(0, n);
    for (const k of ['steps', 'advantages', 'limitations', 'benefits', 'suits', 'examples']) if (o[k] !== undefined) o[k] = sa(o[k]);
    if (o.types !== undefined) o.types = (Array.isArray(o.types) ? o.types : []).map(t => ({ name: String(t?.name || '').trim().slice(0, 120), how: String(t?.how || '').trim().slice(0, 1000), benefit: String(t?.benefit || '').trim().slice(0, 1000) })).filter(t => t.name).slice(0, 40);
    if (o.related !== undefined) o.related = (Array.isArray(o.related) ? o.related : []).filter(id => db.mechanisms.find(m => m.id === id) && id !== existing?.id).slice(0, 10);
    if (o.kind !== undefined && !Object.keys(mechSeed.KINDS).includes(o.kind)) throw E(400, 'Choose a category');
    if (o.parentId) { if (o.parentId === existing?.id || !db.mechanisms.find(m => m.id === o.parentId)) throw E(400, 'Unknown parent mechanism'); }
    if (o.order !== undefined) o.order = Number(o.order) || 0;
    if (o.published !== undefined) o.published = !!o.published;
  }
  if (coll === 'comparisons') {
    need('title', 'Comparison title');
    for (const k of ['leftId', 'rightId']) { const v = o[k] ?? existing?.[k]; if (!db.mechanisms.find(m => m.id === v)) throw E(400, 'Choose both mechanisms to compare'); }
    if ((o.leftId ?? existing?.leftId) === (o.rightId ?? existing?.rightId)) throw E(400, 'Choose two different mechanisms');
    if (o.rows !== undefined) o.rows = (Array.isArray(o.rows) ? o.rows : []).map(r => ({ aspect: String(r?.aspect || '').trim().slice(0, 120), left: String(r?.left || '').trim().slice(0, 500), right: String(r?.right || '').trim().slice(0, 500) })).filter(r => r.aspect).slice(0, 30);
    if (o.order !== undefined) o.order = Number(o.order) || 0;
    if (o.published !== undefined) o.published = !!o.published;
  }
}
// Phase 2: which admin permission each collection needs for changes (Super Admin has all)
const COLL_PERM = { stores: 'stores', cities: 'stores', brands: 'brand_story', models: 'products', updates: 'products', features: 'products', additions: 'products', resources: 'content', notifications: 'notify', mechanisms: 'mechanisms', comparisons: 'mechanisms', reports: 'reports_upload' };
function adminGate(ctx, coll, method, body) {
  if (ctx.role !== 'admin' || isSuper(ctx)) return;
  if (coll === 'users') throw E(403, 'Only the Super Admin can manage user accounts');
  if (method === 'GET') return;
  const p = COLL_PERM[coll];
  if (coll === 'models' && method === 'PUT' && !can(ctx, 'products') && can(ctx, 'videos')) {
    const extra = Object.keys(body || {}).filter(k => !['videoUrl', 'videoFileId'].includes(k));
    if (!extra.length) return;
    throw E(403, 'You can only add or change training videos');
  }
  if (coll === 'brands' && method === 'PUT' && !can(ctx, 'brand_story') && can(ctx, 'products')) return;
  if (!p || !can(ctx, p)) throw E(403, 'You do not have permission for this. Ask the Super Admin to grant it.');
}

function afterWrite(coll) {
  if (coll === 'models' || coll === 'brands' || coll === 'additions') catalog.invalidate();
  if (coll === 'models') saveModels(); else save();
}
async function crud(req, res, coll, id) {
  const method = req.method;
  let ctx;
  if ((coll === 'mechanisms' || coll === 'comparisons') && method === 'GET') {
    ctx = requireCtx(req);
    const all = ctx.role === 'admin' || hasMod(ctx, 'manage_products');
    const list = db[coll].filter(x => all || x.published !== false).sort((x, y) => (x.order ?? 0) - (y.order ?? 0));
    if (id) { const x = list.find(m => m.id === id); if (!x) throw E(404, 'Not found'); return send(res, 200, x); }
    return send(res, 200, list);
  }
  if (coll === 'notifications') {
    ctx = requireCtx(req, ['admin', 'management']);
    if (ctx.role === 'management' && !hasMod(ctx, 'notify')) throw E(403, 'You do not have notification access');
  } else if (MGMT_WRITE[coll]) {
    ctx = requireCtx(req, ['admin', 'management']);
    if (ctx.role === 'management') {
      if (!hasMod(ctx, MGMT_WRITE[coll])) throw E(403, 'You do not have permission to change ' + coll);
      if (method === 'DELETE' && coll !== 'models') throw E(403, 'Only an admin can delete ' + coll + '.' + (coll === 'stores' ? ' You can deactivate the store instead.' : ''));
      if (coll === 'stores' && id && !canStore(ctx, id)) throw E(403, 'You do not have access to this store');
      if (coll === 'reports' && id) { const r = db.reports.find(x => x.id === id); if (r && !canStore(ctx, r.storeId)) throw E(403, 'You do not have access to this store'); }
    }
  } else ctx = requireCtx(req, ['admin']);
  let gateBody;
  if (ctx.role === 'admin' && !isSuper(ctx)) {
    if (method === 'PUT' || method === 'POST') { gateBody = await readJson(req); req.readJsonCache = gateBody; }
    adminGate(ctx, coll, method, gateBody);
  }
  if (coll === 'reports' && method === 'DELETE') {
    const r = db.reports.find(x => x.id === id);
    if (r && r.type === 'mystery') throw E(403, 'Mystery shopping reports are deleted from inside the report (Super Admin only), so they can be recovered.');
  }
  const list = db[coll];

  if (method === 'GET') {
    if (ctx.role === 'management' && coll === 'stores') return send(res, 200, list.filter(s => canStore(ctx, s.id)).map(s => omit(s, ['password', 'pin'])));
    if (coll === 'reports') return send(res, 200, list.filter(r => canReadReport(ctx, r)));
    if (coll === 'users') return send(res, 200, list.map(outUser));
    return send(res, 200, list);
  }
  if (method === 'POST' && !id) {
    const body = await readJson(req);
    const o = pick(coll, body);
    validate(coll, o, null, ctx);
    const item = { id: uid(PREFIX[coll]), ...o, createdAt: new Date().toISOString() };
    if (coll === 'stores') {
      if (!body.password) throw E(400, 'Store password is required');
      item.password = hash(body.password); item.pin = hash(body.pin || '1234'); item.active = o.active !== false; item.city = item.city || '';
      db.progress[item.id] = { models: {}, favorites: [] };
      if (ctx.role === 'management' && Array.isArray(ctx.user.access.stores)) ctx.user.access.stores.push(item.id);
    }
    if (coll === 'users') {
      if (!body.password) throw E(400, 'Password is required');
      item.password = hash(body.password); item.role = o.role || 'management'; item.active = o.active !== false;
      item.access = o.access || { stores: 'all', modules: [] };
    }
    if (coll === 'reports') { item.viewedBy = []; item.uploadedBy = ctx.user.name; item.title = item.title || (item.type === 'mystery' ? 'Mystery Shopping Report' : 'In-Store Training Report'); }
    if (coll === 'notifications') { item.readBy = []; item.createdBy = ctx.user.id; item.createdByName = ctx.user.name; }
    if (coll === 'brands') { item.order = item.order ?? list.length; item.look = item.look || { case: 'steel', dial: '#1a1a1a', strap: 'leather-black' }; }
    if (coll === 'models') {
      item.active = o.active !== false;
      item.specs = item.specs || {}; item.highlights = item.highlights || []; item.sellingPoints = item.sellingPoints || [];
      item.keyHighlights = item.keyHighlights || []; item.howToSet = item.howToSet || []; item.faqs = item.faqs || [];
      item.look = item.look || { case: 'steel', dial: '#1a1a1a', strap: 'leather-black' };
    }
    if (coll === 'models') { item.source = 'manual'; item.listed = true; item.addedAt = item.createdAt; item.available = true; }
    list.push(item);
    if ((coll === 'models' || coll === 'brands') && body.announce !== false) db.additions.push({ id: uid('ad'), kind: coll === 'models' ? 'model' : 'brand', modelId: coll === 'models' ? item.id : '', brandId: coll === 'models' ? item.brandId : item.id, message: String(body.announcement || '').trim().slice(0, 300), createdAt: item.createdAt });
    afterWrite(coll);
    return send(res, 201, item.password ? omit(item, ['password', 'pin']) : item);
  }
  const item = list.find(x => x.id === id);
  if (!item) throw E(404, 'Not found');
  if (method === 'PUT') {
    if (coll === 'notifications' && ctx.role !== 'admin' && item.createdBy !== ctx.user.id) throw E(403, 'Not allowed');
    const body = await readJson(req);
    const o = pick(coll, body);
    validate(coll, o, item, ctx);
    for (const f of FILE_FIELDS) if (o[f] !== undefined && item[f] && o[f] !== item[f]) deleteFile(item[f]);
    if (coll === 'models' && item.source === 'jit' && o.specs) item.specsManual = o.specs; // keep admin edits through future syncs
    if (coll === 'models' && body.announcement) db.additions.push({ id: uid('ad'), kind: 'model', modelId: item.id, brandId: item.brandId, message: String(body.announcement).trim().slice(0, 300), createdAt: new Date().toISOString() });
    Object.assign(item, o, { updatedAt: new Date().toISOString() });
    if ((coll === 'stores' || coll === 'users') && body.password) item.password = hash(body.password);
    if (coll === 'stores' && body.pin) item.pin = hash(body.pin);
    if ((coll === 'stores' || coll === 'users') && (body.password || o.active === false)) {
      for (const [t, s] of Object.entries(db.sessions)) if (s.storeId === item.id || s.userId === item.id) delete db.sessions[t];
    }
    afterWrite(coll);
    return send(res, 200, item.password ? omit(item, ['password', 'pin']) : item);
  }
  if (method === 'DELETE') {
    if (coll === 'notifications' && ctx.role !== 'admin' && item.createdBy !== ctx.user.id) throw E(403, 'Not allowed');
    if (coll === 'users' && item.id === ctx.user.id) throw E(400, 'You cannot delete your own account');
    if (coll === 'cities' && db.stores.some(st => st.cityId === item.id)) throw E(400, 'Move or delete the stores in this city first, or deactivate the city instead.');
    if (coll === 'models' && item.source === 'jit') throw E(400, 'This watch comes from justintime.in and would return at the next sync. Hide it instead (switch off “Visible in the app”).');
    if (coll === 'stores' && (db.employees.some(e => e.storeId === item.id) || db.assessments.some(a => a.storeId === item.id))) throw E(400, 'This store has employee and assessment records, which must be kept. Deactivate the store instead.');
    db[coll] = list.filter(x => x !== item);
    FILE_FIELDS.forEach(f => deleteFile(item[f]));
    if (coll === 'stores') {
      db.reports.filter(r => r.storeId === item.id).forEach(r => deleteFile(r.fileId));
      db.reports = db.reports.filter(r => r.storeId !== item.id);
      delete db.progress[item.id];
      db.users.forEach(u => { if (Array.isArray(u.access?.stores)) u.access.stores = u.access.stores.filter(s => s !== item.id); });
      for (const [t, s] of Object.entries(db.sessions)) if (s.storeId === item.id) delete db.sessions[t];
    }
    if (coll === 'brands') {
      db.models.filter(m => m.brandId === item.id).forEach(m => { deleteFile(m.imageFileId); deleteFile(m.videoFileId); });
      db.models = db.models.filter(m => m.brandId !== item.id);
    }
    if (coll === 'users') for (const [t, s] of Object.entries(db.sessions)) if (s.userId === item.id) delete db.sessions[t];
    save();
    return send(res, 200, { ok: true });
  }
  throw E(405, 'Method not allowed');
}

// ---------- API router ----------
async function api(req, res, u) {
  const parts = u.pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
  const [a, b, c] = parts;
  const M = req.method;

  if (a === 'health') return send(res, 200, { ok: true });
  if (a === 'public' && b === 'stores' && M === 'GET') return send(res, 200, db.stores.filter(s => s.active).map(s => ({ id: s.id, name: s.name, cityId: s.cityId || '', cityName: s.city || '' })).sort((x, y) => x.name.localeCompare(y.name)));

  if (a === 'auth' && b === 'login' && M === 'POST') {
    const body = await readJson(req);
    const portal = body.portal;
    if (!PORTALS.includes(portal)) throw E(400, 'Invalid portal');
    let sess;
    if (portal === 'store') {
      const store = db.stores.find(s => s.id === body.storeId && s.active);
      if (!store || !verify(body.password || '', store.password)) throw E(401, 'Incorrect store or password');
      sess = { portal, storeId: store.id };
    } else {
      const user = db.users.find(x => x.username.toLowerCase() === String(body.username || '').toLowerCase().trim() && x.role === portal && x.active);
      if (!user || !verify(body.password || '', user.password)) throw E(401, 'Incorrect username or password');
      sess = { portal, userId: user.id };
      user.lastLoginAt = new Date().toISOString();
    }
    const t = token();
    db.sessions[t] = { ...sess, created: Date.now(), expires: Date.now() + SESSION_DAYS * 864e5 };
    for (const [k, s] of Object.entries(db.sessions)) if (Date.now() > s.expires) delete db.sessions[k];
    save();
    return send(res, 200, { ok: true }, { 'Set-Cookie': `jit_${portal}=${t}; HttpOnly; Path=/; SameSite=Lax${secure(req)}; Max-Age=${SESSION_DAYS * 86400}` });
  }
  if (a === 'auth' && b === 'logout' && M === 'POST') {
    const portal = req.headers['x-portal'];
    const t = cookies(req)['jit_' + portal];
    if (t) delete db.sessions[t];
    save();
    return send(res, 200, { ok: true }, { 'Set-Cookie': `jit_${portal}=; HttpOnly; Path=/; SameSite=Lax${secure(req)}; Max-Age=0` });
  }
  if (a === 'public' && b === 'settings' && M === 'GET') return send(res, 200, { brandVersion: (db.settings || {}).brandVersion || 1, hasLogo: !!(db.settings || {}).logoFileId });
  if (a === 'settings' && M === 'POST') {
    if (!isSuper(requireCtx(req, ['admin']))) throw E(403, 'Only the Super Admin can change settings');
    const body = await readJson(req);
    const st = db.settings;
    if (body.logoFileId !== undefined) {
      if (body.logoFileId && !db.files[body.logoFileId]) throw E(400, 'Unknown file');
      if (st.logoFileId && st.logoFileId !== body.logoFileId) deleteFile(st.logoFileId);
      st.logoFileId = body.logoFileId || '';
    }
    if (body.icons !== undefined) {
      Object.values(st.icons || {}).forEach(id => { if (!Object.values(body.icons || {}).includes(id)) deleteFile(id); });
      st.icons = {};
      for (const [k, v] of Object.entries(body.icons || {})) if (ICON_NAMES.includes(k) && db.files[v]) st.icons[k] = v;
    }
    st.brandVersion = (st.brandVersion || 1) + 1;
    save();
    return send(res, 200, st);
  }
  if (a === 'reports' && b === 'extract' && M === 'POST') {
    const ctx = requireCtx(req, ['admin', 'management']);
    if (ctx.role === 'management' && !hasMod(ctx, 'upload_reports')) throw E(403, 'You do not have permission to add reports');
    const body = await readJson(req);
    const f = db.files[body.fileId];
    if (!f) throw E(400, 'Unknown file');
    if (f.size > 25 * 1024 * 1024) throw E(400, 'This file is too large to read (max 25 MB). Fill in the details by hand.');
    let text = '', error = '';
    try { text = await extractText(fs.readFileSync(path.join(UPLOADS, f.id)), f.mime, f.name); } catch (e) { error = e.message || 'Could not read this file'; }
    const stores = db.stores.filter(s => canStore(ctx, s.id));
    const { fields, found } = parseMystery(text, stores);
    return send(res, 200, { fields, found, chars: text.length, text: text.slice(0, 20000), error });
  }
  if (a === 'templates' && b === 'mystery-shopping.docx' && M === 'GET') {
    const buf = templateDocx();
    res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Content-Disposition': 'attachment; filename="JIT-Mystery-Shopping-Report.docx"', 'Content-Length': buf.length, 'Cache-Control': 'no-store' });
    return res.end(buf);
  }
  if (a === 'templates' && b === 'criteria' && M === 'GET') { requireCtx(req, ['admin', 'management']); return send(res, 200, CRITERIA); }
  if (a === 'bootstrap' && M === 'GET') return send(res, 200, bootstrap(requireCtx(req)));

  if (a === 'me' && b === 'password' && M === 'POST') {
    const ctx = requireCtx(req, ['admin', 'management']);
    const body = await readJson(req);
    if (!verify(body.current || '', ctx.user.password)) throw E(400, 'Current password is incorrect');
    if (String(body.next || '').length < 6) throw E(400, 'New password must be at least 6 characters');
    ctx.user.password = hash(body.next); save();
    return send(res, 200, { ok: true });
  }

  // store app
  if (a === 'store' && b === 'unlock' && M === 'POST') {
    const ctx = requireCtx(req, ['store']);
    const body = await readJson(req);
    if (!verify(body.pin || '', ctx.store.pin)) throw E(401, 'Incorrect manager PIN');
    ctx.session.unlockedUntil = Date.now() + UNLOCK_MINUTES * 60000; save();
    return send(res, 200, { ok: true });
  }
  if (a === 'store' && b === 'lock' && M === 'POST') {
    const ctx = requireCtx(req, ['store']); ctx.session.unlockedUntil = 0; save();
    return send(res, 200, { ok: true });
  }
  if (a === 'progress' && M === 'POST') {
    const ctx = requireCtx(req, ['store']);
    const body = await readJson(req);
    if (!db.models.find(m => m.id === body.modelId)) throw E(404, 'Unknown model');
    const p = db.progress[ctx.store.id] ||= { models: {}, favorites: [] };
    const pct = Math.max(0, Math.min(100, Math.round(Number(body.percent) || 0)));
    p.models[body.modelId] = Math.max(p.models[body.modelId] || 0, pct);
    // training progress per individual employee ("Learning as" on the tablet)
    const emp = body.employeeId && db.employees.find(e => e.id === body.employeeId && e.storeId === ctx.store.id);
    if (emp) { const ep = ((p.employees ||= {})[emp.id] ||= { models: {} }); ep.models[body.modelId] = Math.max(ep.models[body.modelId] || 0, pct); ep.lastModelId = body.modelId; ep.updatedAt = new Date().toISOString(); }
    p.lastModelId = body.modelId; p.updatedAt = new Date().toISOString();
    save();
    return send(res, 200, p);
  }
  if (a === 'favorites' && M === 'POST') {
    const ctx = requireCtx(req, ['store']);
    const body = await readJson(req);
    const p = db.progress[ctx.store.id] ||= { models: {}, favorites: [] };
    p.favorites = p.favorites.includes(body.modelId) ? p.favorites.filter(x => x !== body.modelId) : [...p.favorites, body.modelId];
    save();
    return send(res, 200, p);
  }
  if (a === 'reports' && c === 'viewed' && M === 'POST') {
    const ctx = requireCtx(req);
    const r = db.reports.find(x => x.id === b);
    if (!r || !canReadReport(ctx, r)) throw E(404, 'Not found');
    if (ctx.role === 'management' && !r.viewedBy.includes(ctx.user.id)) { r.viewedBy.push(ctx.user.id); save(); }
    return send(res, 200, { ok: true });
  }
  if (a === 'notifications' && c === 'read' && M === 'POST') {
    const ctx = requireCtx(req);
    const ids = b === 'all' ? db.notifications.filter(n => notifVisible(ctx, n)).map(n => n.id) : [b];
    ids.forEach(id => { const n = db.notifications.find(x => x.id === id); if (n && notifVisible(ctx, n) && !n.readBy.includes(ctx.key)) n.readBy.push(ctx.key); });
    save();
    return send(res, 200, { ok: true });
  }

  // files
  if (a === 'files' && !b && (M === 'PUT' || M === 'POST')) return upload(req, res);
  if (a === 'files' && b && (M === 'GET' || M === 'HEAD')) {
    const f = db.files[b];
    if (!f) throw E(404, 'File not found');
    if (!fileAccess(req, b)) throw E(401, 'Please sign in');
    const disp = (u.searchParams.get('download') ? 'attachment' : 'inline') + `; filename*=UTF-8''${encodeURIComponent(f.name)}`;
    return streamFile(req, res, path.join(UPLOADS, f.id), f.mime, { 'Content-Disposition': disp, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
  }
  if (a === 'files' && b && M === 'DELETE') {
    requireCtx(req, ['admin']);
    const inUse = [...db.brands, ...db.models, ...db.reports, ...db.updates].some(x => FILE_FIELDS.some(f => x[f] === b)) || db.settings.logoFileId === b || Object.values(db.settings.icons || {}).includes(b);
    if (!inUse) { deleteFile(b); save(); }
    return send(res, 200, { ok: true });
  }

  if (a === 'admin' && b === 'reset' && M === 'POST') {
    if (!isSuper(requireCtx(req, ['admin']))) throw E(403, 'Super Admin only');
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_RESET !== '1') throw E(403, 'Reset is disabled in production');
    fs.rmSync(UPLOADS, { recursive: true, force: true });
    const keepModels = db.models.filter(m => m.source === 'jit'), keepBrands = db.brands.filter(br => br.source === 'jit'), keepCat = db.meta.catalog;
    db = seed(DATA); db.models = keepModels.map(m => ({ ...m, videoUrl: '', videoFileId: '', imageFileId: '', highlights: [], sellingPoints: [] })); db.brands = keepBrands.map(br => ({ ...br, imageFileId: '' })); db.meta.catalog = keepCat;
    migrate(); catalog.invalidate(); modelsDirty = true; saveNow();
    return send(res, 200, { ok: true }, { 'Set-Cookie': `jit_admin=; HttpOnly; Path=/; SameSite=Lax${secure(req)}; Max-Age=0` });
  }

  if ((await phase2.handle(req, res, parts, M)) !== false) return;
  // non-super admins: hub routes that change content need the matching permission
  if (M !== 'GET' && req.headers['x-portal'] === 'admin') {
    const ctx = ctxFor(req, 'admin');
    if (ctx && !isSuper(ctx)) {
      const need = (a === 'admin' && b === 'tests') ? 'content' : (a === 'admin' && b === 'catalog') ? 'products' : ['employees', 'transfers'].includes(a) ? 'assessments' : (a === 'features' || a === 'additions') ? 'products' : '';
      if (need && !can(ctx, need)) throw E(403, 'You do not have permission for this. Ask the Super Admin to grant it.');
    }
  }
  if ((await hub.handle(req, res, parts, M, u)) !== false) return;
  if (PICK[a] && parts.length <= 2) return crud(req, res, a, b);
  throw E(404, 'Not found');
}

// ---------- static ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const ICON_NAMES = ['icon-192', 'icon-512', 'maskable-512', 'apple-touch-icon', 'favicon-32'];
function serveBrand(req, res, pathname) {
  // Uploaded brand logo / app icons (Admin → Settings), falling back to the built-in files
  const st = db.settings || {};
  if (pathname === '/brand/logo') {
    const f = st.logoFileId && db.files[st.logoFileId];
    if (f) return streamFile(req, res, path.join(UPLOADS, f.id), f.mime, { 'Cache-Control': 'no-cache' }), true;
    return streamFile(req, res, path.join(PUB, 'brand', 'logo.png'), 'image/png', { 'Cache-Control': 'no-cache' }), true;
  }
  const m = /^\/icons\/([\w-]+)\.png$/.exec(pathname);
  if (m && st.icons && st.icons[m[1]] && db.files[st.icons[m[1]]]) return streamFile(req, res, path.join(UPLOADS, st.icons[m[1]]), 'image/png', { 'Cache-Control': 'no-cache' }), true;
  return false;
}
const ROUTES = { '/': 'index.html', '/app': 'index.html', '/management': 'management.html', '/admin': 'admin.html', '/install': 'install.html', '/download': 'install.html' };
function serveStatic(req, res, pathname) {
  if (serveBrand(req, res, pathname)) return;
  let rel = ROUTES[pathname.replace(/\/$/, '') || '/'] || (pathname.startsWith('/mystery-shopping/') ? 'mystery.html' : pathname.startsWith('/reset-password/') ? 'reset.html' : pathname);
  const file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  const ext = path.extname(file);
  streamFile(req, res, file, MIME[ext] || 'application/octet-stream', { 'Cache-Control': (ext === '.html' || ext === '.webmanifest' || rel.endsWith('sw.js')) ? 'no-cache' : 'public, max-age=300', ...(rel.endsWith('sw.js') ? { 'Service-Worker-Allowed': '/' } : {}) });
}

const catalog = createCatalog({ getDb: () => db, save, saveModels, uid });
const phase2 = createPhase2({ getDb: () => db, send, readJson, E, requireCtx, canStore, can, isSuper, uid, save, token, hash, UPLOADS, outReport: (ctx, r) => outReport(ctx, r) });
const hub = createHub({ getDb: () => db, send, readJson, E, requireCtx, canStore, hasMod, unlocked, uid, save, catalog, img });
load();
// Catalogue from justintime.in: import on first start, re-sync daily (new products feed Latest Additions),
// and fill in full specifications in the background (production only unless CATALOG_ENRICH=1).
if (process.env.CATALOG_SYNC !== '0') {
  if (!db.models.some(m => m.source === 'jit')) setTimeout(() => catalog.sync({ initial: true }), 1500);
  setInterval(() => catalog.sync(), 24 * 3600 * 1000);
  const enrichOn = process.env.CATALOG_ENRICH === '1' || (process.env.NODE_ENV === 'production' && process.env.CATALOG_ENRICH !== '0');
  if (enrichOn && db.settings.catalogEnrich !== false) setTimeout(() => catalog.enrichLoop(), 60000);
}
http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname.startsWith('/api/')) return await api(req, res, u);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    serveStatic(req, res, u.pathname);
  } catch (e) {
    if (!e.status) console.error(e);
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong' });
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\nJust In Time Training Hub running:\n  Store App            http://localhost:${PORT}/\n  Management Dashboard http://localhost:${PORT}/management\n  Admin Dashboard      http://localhost:${PORT}/admin\n`);
});
