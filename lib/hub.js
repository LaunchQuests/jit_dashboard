// New Training Hub modules (client requirement document): catalogue browsing, Features & Benefits,
// Latest Additions, three-category assessments, employee management with transfers, cities,
// assessment reporting with Excel export, and catalogue sync controls.
const { xlsx } = require('./xlsx');
const { TEST_KEYS } = require('./content');

function createHub(d) {
  const { getDb, send, readJson, E, requireCtx, canStore, hasMod, unlocked, uid, save, catalog, img } = d;
  const now = () => new Date().toISOString();
  const day = () => new Date().toISOString().slice(0, 10);
  const clean = v => typeof v === 'string' ? v.trim().slice(0, 4000) : v;
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

  // ---------- helpers ----------
  const storeById = id => getDb().stores.find(s => s.id === id);
  const cityById = id => getDb().cities.find(c => c.id === id);
  const cityName = s => (s && cityById(s.cityId) ? cityById(s.cityId).name : (s && s.city) || '');
  const empOut = (e, full) => {
    const s = storeById(e.storeId);
    const o = { id: e.id, code: e.code, name: e.name, storeId: e.storeId, storeName: s ? s.name : '', cityId: s ? s.cityId : '', cityName: cityName(s), joinDate: e.joinDate || '', designation: e.designation || '', status: e.status, resignDate: e.resignDate || '', createdAt: e.createdAt };
    if (full) o.history = e.history || [];
    return o;
  };
  const storeCtxUnlocked = ctx => { if (ctx.role === 'store' && !unlocked(ctx)) throw E(423, 'Enter the manager PIN to continue'); };
  const canEmp = (ctx, e) => ctx.role === 'admin' || (ctx.role === 'store' && e.storeId === ctx.store.id) || (ctx.role === 'management' && canStore(ctx, e.storeId));
  function nextCode() { const db = getDb(); db.meta.empSeq = (db.meta.empSeq || 0) + 1; return 'JIT' + String(db.meta.empSeq).padStart(5, '0'); }
  function notifyStore(storeIds, title, message, kind = 'info', extra = {}) {
    const db = getDb();
    db.notifications.push({ id: uid('nt'), audience: 'stores', target: 'stores', storeIds, cityIds: [], title, message, kind, info: '', imageFileId: '', createdBy: 'system', createdByName: 'Training Hub', readBy: [], publishAt: '', createdAt: now(), ...extra });
  }
  function findOrCreateEmployee({ id, name, storeId, joinDate, by }) {
    const db = getDb();
    if (id) { const e = db.employees.find(x => x.id === id); if (e) { if (joinDate && !e.joinDate) e.joinDate = joinDate; return e; } }
    const key = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!key) throw E(400, 'Enter the employee\'s full name');
    let e = db.employees.find(x => x.storeId === storeId && x.status !== 'resigned' && x.name.toLowerCase().replace(/\s+/g, ' ') === key);
    if (e) { if (joinDate && !e.joinDate) e.joinDate = joinDate; return e; }
    e = { id: uid('em'), code: nextCode(), name: String(name).trim().replace(/\s+/g, ' ').slice(0, 80), storeId, joinDate: joinDate || '', designation: 'Sales Associate', status: 'active', resignDate: '', history: [{ at: now(), type: 'joined', storeId, date: joinDate || day(), by: by || 'Assessment form' }], createdAt: now() };
    db.employees.push(e);
    return e;
  }

  // ---------- assessments ----------
  const testMeta = (db, storeId) => TEST_KEYS.map(k => ({ key: k, title: db.tests[k].title, desc: db.tests[k].desc, icon: db.tests[k].icon, count: db.tests[k].questions.length + db.customQuestions.filter(q => q.category === k && q.storeId === storeId).length }));
  const forPlayer = q => ({ id: q.id, q: q.q, options: q.options, multi: !!q.multi, custom: !!q.storeId });
  function questionSet(db, cat, storeId) { return [...db.tests[cat].questions, ...db.customQuestions.filter(q => q.category === cat && q.storeId === storeId)]; }
  function validQuestion(b) {
    const q = clean(b.q), options = (Array.isArray(b.options) ? b.options : []).map(clean).filter(Boolean).slice(0, 8);
    const correct = [...new Set((Array.isArray(b.correct) ? b.correct : [b.correct]).map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < options.length))];
    if (!q) throw E(400, 'Enter the question');
    if (options.length < 2) throw E(400, 'Add at least two answer options');
    if (!correct.length) throw E(400, 'Select the correct answer');
    const multi = !!b.multi && correct.length > 1;
    return { q, options, correct: multi ? correct : [correct[0]], multi };
  }
  function scoreSubmission(ctx, b) {
    const db = getDb();
    const cat = b.category;
    if (!TEST_KEYS.includes(cat)) throw E(400, 'Choose a test category');
    const store = storeById(b.storeId);
    if (!store || store.active === false) throw E(400, 'Choose the store');
    if (ctx.role === 'store' && b.storeId !== ctx.store.id) {
      // assessments can be recorded for another store from the dropdown, but only stores that exist centrally
    }
    if (!isDate(b.joinDate)) throw E(400, 'Enter the employee joining date');
    const set = questionSet(db, cat, ctx.role === 'store' ? ctx.store.id : b.storeId);
    const byId = new Map(set.map(q => [q.id, q]));
    const asked = (Array.isArray(b.questionIds) && b.questionIds.length ? b.questionIds : set.map(q => q.id)).filter(id => byId.has(id));
    if (!asked.length) throw E(400, 'This test has no questions');
    const answers = b.answers || {};
    const rows = asked.map(id => {
      const q = byId.get(id), chosen = (Array.isArray(answers[id]) ? answers[id] : [answers[id]]).map(Number).filter(n => Number.isInteger(n));
      const ok = chosen.length === q.correct.length && q.correct.every(c => chosen.includes(c));
      return { qid: id, q: q.q, options: q.options, chosen, correct: q.correct, ok };
    });
    const missing = rows.filter(r => !r.chosen.length).length;
    if (missing) throw E(400, `Answer all questions before submitting (${missing} left)`);
    return { cat, store, rows };
  }
  async function submitAssessment(req, res, ctx) {
    const db = getDb();
    const b = await readJson(req);
    if (b.clientId) { const dup = db.assessments.find(a => a.clientId === b.clientId); if (dup) return send(res, 200, assessOut(dup)); }
    const { cat, store, rows } = scoreSubmission(ctx, b);
    const emp = findOrCreateEmployee({ id: b.employeeId, name: b.name, storeId: store.id, joinDate: b.joinDate, by: ctx.role === 'store' ? ctx.store.name : ctx.user.name });
    if (b.joinDate && emp.joinDate !== b.joinDate && !b.employeeId) emp.joinDate = emp.joinDate || b.joinDate;
    const correct = rows.filter(r => r.ok).length;
    const a = {
      id: uid('as'), clientId: b.clientId || '', employeeId: emp.id, employeeCode: emp.code, employeeName: emp.name,
      storeId: store.id, storeName: store.name, cityId: store.cityId || '', cityName: cityName(store), joinDate: b.joinDate,
      category: cat, categoryTitle: db.tests[cat].title, total: rows.length, correct, incorrect: rows.length - correct, score: Math.round(correct / rows.length * 100),
      status: 'completed', answers: rows, conductedBy: ctx.role === 'store' ? ctx.store.name : ctx.user.name,
      startedAt: b.startedAt || '', submittedAt: b.completedAt && !isNaN(Date.parse(b.completedAt)) && Date.parse(b.completedAt) <= Date.now() + 6e4 ? new Date(b.completedAt).toISOString() : now(), receivedAt: now()
    };
    db.assessments.push(a);
    (emp.history ||= []).push({ at: a.submittedAt, type: 'assessment', assessmentId: a.id, storeId: store.id, note: `${a.categoryTitle}: ${a.correct}/${a.total}` });
    save();
    return send(res, 201, assessOut(a, true));
  }
  const assessOut = (a, withAnswers) => { const { answers, ...rest } = a; return withAnswers ? { ...rest, answers: answers.map(r => ({ q: r.q, ok: r.ok })) } : rest; };
  function filterAssessments(ctx, qs) {
    const db = getDb();
    const f = k => qs.get(k) || '';
    let list = db.assessments;
    if (ctx.role === 'store') list = list.filter(a => a.storeId === ctx.store.id);
    else if (ctx.role === 'management') list = list.filter(a => canStore(ctx, a.storeId));
    if (f('city')) list = list.filter(a => (storeById(a.storeId) || {}).cityId === f('city') || a.cityId === f('city'));
    if (f('store')) list = list.filter(a => a.storeId === f('store'));
    if (f('employee')) list = list.filter(a => a.employeeId === f('employee'));
    if (f('category')) list = list.filter(a => a.category === f('category'));
    if (f('status')) list = list.filter(a => a.status === f('status'));
    if (f('from')) list = list.filter(a => a.submittedAt.slice(0, 10) >= f('from'));
    if (f('to')) list = list.filter(a => a.submittedAt.slice(0, 10) <= f('to'));
    if (f('q')) { const q = f('q').toLowerCase(); list = list.filter(a => (a.employeeName + ' ' + a.employeeCode + ' ' + a.storeName).toLowerCase().includes(q)); }
    return [...list].sort((x, y) => y.submittedAt.localeCompare(x.submittedAt));
  }

  // ---------- transfers ----------
  function transferOut(t) {
    const db = getDb(), e = db.employees.find(x => x.id === t.employeeId), fs_ = storeById(t.fromStoreId), ts = storeById(t.toStoreId);
    return { ...t, employeeName: e ? e.name : '', employeeCode: e ? e.code : '', fromStoreName: fs_ ? fs_.name : '', fromCity: cityName(fs_), toStoreName: ts ? ts.name : '', toCity: cityName(ts) };
  }

  // ---------- router ----------
  async function handle(req, res, parts, M, u) {
    const db = getDb();
    const [a, b, c, dd] = parts;

    // Directory for dropdowns: centrally maintained cities and stores
    if (a === 'directory' && M === 'GET') {
      requireCtx(req);
      return send(res, 200, { cities: db.cities.filter(x => x.active !== false).sort((x, y) => x.name.localeCompare(y.name)).map(x => ({ id: x.id, name: x.name, state: x.state || '' })), stores: db.stores.filter(s => s.active !== false).sort((x, y) => x.name.localeCompare(y.name)).map(s => ({ id: s.id, name: s.name, cityId: s.cityId || '' })) });
    }

    // Catalogue
    if (a === 'catalog' && !b && M === 'GET') {
      const ctx = requireCtx(req);
      const qs = u.searchParams;
      const all = qs.get('all') === '1' && (ctx.role === 'admin' || hasMod(ctx, 'manage_products'));
      return send(res, 200, catalog.query(db, { brandId: qs.get('brand'), q: qs.get('q'), cat: qs.get('cat'), gender: qs.get('gender'), stock: qs.get('stock') === '1' && ctx.role === 'admin', page: qs.get('page'), limit: qs.get('limit'), all, video: qs.get('video') === '1', sort: qs.get('sort') }));
    }
    if (a === 'catalog' && b && !c && M === 'GET') {
      const ctx = requireCtx(req);
      const m = db.models.find(x => x.id === b);
      if (!m || ((m.active === false || m.listed === false) && ctx.role !== 'admin')) throw E(404, 'This watch is no longer in the catalogue');
      const brand = db.brands.find(x => x.id === m.brandId) || { name: '' };
      const hay = `${m.title || m.name} ${Object.values(m.specs || {}).join(' ')} ${(m.tags || []).join(' ')} ${m.category}`.toLowerCase();
      const feats = db.features.filter(f => f.active !== false && (f.keywords || []).some(k => k && new RegExp(`(^|[^a-z])${k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(hay)));
      // keep the most specific water-resistance match only
      const wr = feats.filter(f => /^Water Resistance/.test(f.name));
      const features = feats.filter(f => !/^Water Resistance/.test(f.name) || f === wr[wr.length - 1]).slice(0, 10);
      const related = db.models.filter(x => x.id !== m.id && x.brandId === m.brandId && x.active !== false && x.listed !== false && (m.collection ? x.collection === m.collection : true)).slice(0, 8).map(x => catalog.lite(x, db));
      const out = { ...m, images: [...(m.imageFileId ? ['/api/files/' + m.imageFileId] : []), ...(m.images || []).map(x => img(x, 1000))], imageUrl: m.imageFileId ? '/api/files/' + m.imageFileId : m.imageUrl ? img(m.imageUrl, 1000) : '', siteImageUrl: m.imageUrl ? img(m.imageUrl, 1000) : '', brandName: brand.name, brandSegment: brand.segment || '', features: features.map(f => ({ id: f.id, name: f.name, group: f.group, benefit: f.benefit, selling: f.selling })), related };
      delete out.tags;
      return send(res, 200, out);
    }

    // Latest additions
    if (a === 'latest' && M === 'GET') { requireCtx(req); return send(res, 200, catalog.latest(db, { page: u.searchParams.get('page'), limit: u.searchParams.get('limit') })); }

    // Features & Benefits library
    if (a === 'features' && !b && M === 'GET') {
      const ctx = requireCtx(req);
      return send(res, 200, db.features.filter(f => ctx.role === 'admin' || f.active !== false).sort((x, y) => (x.order ?? 0) - (y.order ?? 0)));
    }

    // Tests
    if (a === 'tests' && !b && M === 'GET') { const ctx = requireCtx(req); return send(res, 200, testMeta(db, ctx.role === 'store' ? ctx.store.id : '')); }
    if (a === 'tests' && TEST_KEYS.includes(b) && !c && M === 'GET') {
      const ctx = requireCtx(req, ['store', 'admin']);
      const sid = ctx.role === 'store' ? ctx.store.id : '';
      return send(res, 200, { key: b, title: db.tests[b].title, desc: db.tests[b].desc, questions: questionSet(db, b, sid).map(forPlayer) });
    }
    if (a === 'tests' && TEST_KEYS.includes(b) && c === 'custom') {
      const ctx = requireCtx(req, ['store']);
      storeCtxUnlocked(ctx);
      const mine = db.customQuestions.filter(q => q.category === b && q.storeId === ctx.store.id);
      if (M === 'GET' && !dd) return send(res, 200, mine);
      if (M === 'POST' && !dd) {
        if (mine.length >= 40) throw E(400, 'A test can have at most 40 extra questions');
        const q = { id: uid('cq'), storeId: ctx.store.id, category: b, ...validQuestion(await readJson(req)), createdAt: now() };
        db.customQuestions.push(q); save(); return send(res, 201, q);
      }
      const q = mine.find(x => x.id === dd);
      if (!q) throw E(404, 'Question not found');
      if (M === 'PUT') { Object.assign(q, validQuestion(await readJson(req)), { updatedAt: now() }); save(); return send(res, 200, q); }
      if (M === 'DELETE') { db.customQuestions = db.customQuestions.filter(x => x !== q); save(); return send(res, 200, { ok: true }); }
    }
    if (a === 'admin' && b === 'tests') {
      requireCtx(req, ['admin']);
      if (M === 'GET') return send(res, 200, { tests: db.tests, custom: db.customQuestions.map(q => ({ ...q, storeName: (storeById(q.storeId) || {}).name || '' })) });
      if (M === 'PUT' && TEST_KEYS.includes(c)) {
        const body = await readJson(req);
        const t = db.tests[c];
        if (body.title !== undefined) t.title = clean(body.title) || t.title;
        if (body.desc !== undefined) t.desc = clean(body.desc);
        if (Array.isArray(body.questions)) {
          if (!body.questions.length) throw E(400, 'A test needs at least one question');
          t.questions = body.questions.slice(0, 60).map(q => ({ id: q.id && /^q_/.test(q.id) ? q.id : uid('q'), ...validQuestion(q) }));
        }
        save(); return send(res, 200, t);
      }
      if (M === 'DELETE' && c === 'custom' && dd) { db.customQuestions = db.customQuestions.filter(q => q.id !== dd); save(); return send(res, 200, { ok: true }); }
    }

    // Assessments
    if (a === 'assessments' && !b && M === 'POST') return submitAssessment(req, res, requireCtx(req, ['store', 'admin']));
    if (a === 'assessments' && !b && M === 'GET') {
      const ctx = requireCtx(req);
      const list = filterAssessments(ctx, u.searchParams);
      const limit = Math.min(500, Number(u.searchParams.get('limit')) || 200);
      return send(res, 200, { total: list.length, avg: list.length ? Math.round(list.reduce((t, x) => t + x.score, 0) / list.length) : null, items: list.slice(0, limit).map(x => assessOut(x)) });
    }
    if (a === 'assessments' && b === 'export.xlsx' && M === 'GET') {
      const ctx = requireCtx(req, ['admin', 'management']);
      const list = filterAssessments(ctx, u.searchParams);
      const fmt = iso => { const t = new Date(iso); return isNaN(t) ? '' : t.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
      const buf = xlsx('Assessments', ['Employee name', 'Employee ID', 'Store', 'City', 'Joining date', 'Category', 'Total questions', 'Correct', 'Incorrect', 'Score (%)', 'Date & time', 'Status', 'Conducted by'],
        list.map(x => [x.employeeName, x.employeeCode, x.storeName, x.cityName, x.joinDate, x.categoryTitle, x.total, x.correct, x.incorrect, x.score, fmt(x.submittedAt), x.status === 'completed' ? 'Completed' : x.status, x.conductedBy]));
      res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="JIT-assessments-${day()}.xlsx"`, 'Content-Length': buf.length, 'Cache-Control': 'no-store' });
      return res.end(buf);
    }
    if (a === 'assessments' && b && !c && M === 'GET') {
      const ctx = requireCtx(req);
      const x = db.assessments.find(y => y.id === b);
      if (!x || !(ctx.role === 'admin' || (ctx.role === 'store' && x.storeId === ctx.store.id) || (ctx.role === 'management' && canStore(ctx, x.storeId)))) throw E(404, 'Not found');
      if (ctx.role === 'store' && !unlocked(ctx)) return send(res, 200, assessOut(x));
      return send(res, 200, x);
    }

    // Employees
    if (a === 'employees' && !b && M === 'GET') {
      const ctx = requireCtx(req);
      const qs = u.searchParams;
      let list = db.employees;
      if (ctx.role === 'store') {
        // names only (for the assessment form) without the PIN; full list needs the manager PIN
        if (qs.get('names') === '1') return send(res, 200, list.filter(e => e.storeId === ctx.store.id && e.status === 'active').map(e => ({ id: e.id, name: e.name, joinDate: e.joinDate })).sort((x, y) => x.name.localeCompare(y.name)));
        storeCtxUnlocked(ctx);
        list = list.filter(e => e.storeId === ctx.store.id);
      } else if (ctx.role === 'management') list = list.filter(e => canStore(ctx, e.storeId));
      if (qs.get('store')) list = list.filter(e => e.storeId === qs.get('store'));
      if (qs.get('city')) list = list.filter(e => (storeById(e.storeId) || {}).cityId === qs.get('city'));
      if (qs.get('status')) list = list.filter(e => e.status === qs.get('status'));
      const scores = {};
      db.assessments.forEach(x => { (scores[x.employeeId] ||= []).push(x); });
      return send(res, 200, list.map(e => { const s = scores[e.id] || []; const last = s.reduce((p, x) => (!p || x.submittedAt > p.submittedAt ? x : p), null); return { ...empOut(e), tests: s.length, lastScore: last ? last.score : null, lastTestAt: last ? last.submittedAt : '' }; }).sort((x, y) => x.name.localeCompare(y.name)));
    }
    if (a === 'employees' && !b && M === 'POST') {
      const ctx = requireCtx(req, ['store', 'admin']);
      storeCtxUnlocked(ctx);
      const body = await readJson(req);
      const storeId = ctx.role === 'store' ? ctx.store.id : body.storeId;
      if (!storeById(storeId)) throw E(400, 'Choose the store');
      const name = clean(body.name);
      if (!name) throw E(400, 'Enter the employee\'s full name');
      if (body.joinDate && !isDate(body.joinDate)) throw E(400, 'Enter a valid joining date');
      if (db.employees.some(e => e.storeId === storeId && e.status !== 'resigned' && e.name.toLowerCase() === name.toLowerCase())) throw E(409, 'An active employee with this name already exists in this store');
      const e = { id: uid('em'), code: nextCode(), name, storeId, joinDate: body.joinDate || '', designation: clean(body.designation) || 'Sales Associate', status: 'active', resignDate: '', history: [{ at: now(), type: 'joined', storeId, date: body.joinDate || day(), by: ctx.role === 'store' ? ctx.store.name : ctx.user.name }], createdAt: now() };
      db.employees.push(e); save();
      return send(res, 201, empOut(e));
    }
    if (a === 'employees' && b) {
      const ctx = requireCtx(req);
      const e = db.employees.find(x => x.id === b);
      if (!e || !canEmp(ctx, e)) throw E(404, 'Employee not found');
      if (!c && M === 'GET' || c === 'history') {
        if (ctx.role === 'store') storeCtxUnlocked(ctx);
        const p = (db.progress[e.storeId] || {}).employees || {};
        const prog = Object.entries(db.progress).flatMap(([sid, pp]) => Object.entries(((pp.employees || {})[e.id] || {}).models || {}).map(([mid, pct]) => ({ modelId: mid, percent: pct })));
        const names = Object.fromEntries(db.models.filter(m => prog.some(x => x.modelId === m.id)).map(m => [m.id, `${(db.brands.find(x => x.id === m.brandId) || {}).name || ''} ${m.name}`]));
        return send(res, 200, { ...empOut(e, true), assessments: db.assessments.filter(x => x.employeeId === e.id).sort((x, y) => y.submittedAt.localeCompare(x.submittedAt)).map(x => assessOut(x)), transfers: db.transfers.filter(t => t.employeeId === e.id).map(transferOut), training: prog.map(x => ({ ...x, name: names[x.modelId] || x.modelId })) });
      }
      if (ctx.role === 'management') throw E(403, 'Not allowed');
      storeCtxUnlocked(ctx);
      if (!c && M === 'PUT') {
        const body = await readJson(req);
        if (body.name !== undefined) { const n = clean(body.name); if (!n) throw E(400, 'Enter the employee\'s full name'); e.name = n; }
        if (body.joinDate !== undefined) { if (body.joinDate && !isDate(body.joinDate)) throw E(400, 'Enter a valid joining date'); e.joinDate = body.joinDate; }
        if (body.designation !== undefined) e.designation = clean(body.designation);
        if (ctx.role === 'admin' && body.storeId && body.storeId !== e.storeId && storeById(body.storeId)) { (e.history ||= []).push({ at: now(), type: 'moved', fromStoreId: e.storeId, toStoreId: body.storeId, date: day(), by: ctx.user.name }); e.storeId = body.storeId; }
        e.updatedAt = now(); save(); return send(res, 200, empOut(e));
      }
      if (c === 'resign' && M === 'POST') {
        const body = await readJson(req);
        if (!isDate(body.date)) throw E(400, 'Enter the last working date');
        if (e.status === 'resigned') throw E(400, 'This employee is already marked as resigned');
        e.status = 'resigned'; e.resignDate = body.date;
        db.transfers.filter(t => t.employeeId === e.id && t.status === 'pending').forEach(t => { t.status = 'cancelled'; t.decidedAt = now(); t.note = 'Employee resigned'; });
        (e.history ||= []).push({ at: now(), type: 'resigned', storeId: e.storeId, date: body.date, note: clean(body.reason) || '', by: ctx.role === 'store' ? ctx.store.name : ctx.user.name });
        save(); return send(res, 200, empOut(e));
      }
      if (c === 'reactivate' && M === 'POST' && ctx.role === 'admin') { e.status = 'active'; e.resignDate = ''; (e.history ||= []).push({ at: now(), type: 'reactivated', storeId: e.storeId, date: day(), by: ctx.user.name }); save(); return send(res, 200, empOut(e)); }
    }

    // Transfers
    if (a === 'transfers' && !b && M === 'GET') {
      const ctx = requireCtx(req);
      let list = db.transfers;
      if (ctx.role === 'store') list = list.filter(t => t.fromStoreId === ctx.store.id || t.toStoreId === ctx.store.id);
      else if (ctx.role === 'management') list = list.filter(t => canStore(ctx, t.fromStoreId) || canStore(ctx, t.toStoreId));
      return send(res, 200, [...list].sort((x, y) => y.requestedAt.localeCompare(x.requestedAt)).map(transferOut));
    }
    if (a === 'transfers' && !b && M === 'POST') {
      const ctx = requireCtx(req, ['store', 'admin']);
      storeCtxUnlocked(ctx);
      const body = await readJson(req);
      const e = db.employees.find(x => x.id === body.employeeId);
      if (!e || !canEmp(ctx, e)) throw E(404, 'Employee not found');
      if (e.status !== 'active') throw E(400, e.status === 'resigned' ? 'A resigned employee cannot be transferred' : 'This employee already has a transfer in progress');
      const to = storeById(body.toStoreId);
      if (!to || to.active === false) throw E(400, 'Choose the destination store');
      if (to.id === e.storeId) throw E(400, 'The employee already works at this store');
      if (!isDate(body.effectiveDate)) throw E(400, 'Enter the effective transfer date');
      const t = { id: uid('tr'), employeeId: e.id, fromStoreId: e.storeId, toStoreId: to.id, effectiveDate: body.effectiveDate, status: 'pending', note: clean(body.note) || '', requestedBy: ctx.role === 'store' ? ctx.store.name : ctx.user.name, requestedAt: now(), decidedAt: '', decisionNote: '' };
      db.transfers.push(t);
      e.status = 'transfer_pending';
      (e.history ||= []).push({ at: now(), type: 'transfer_requested', fromStoreId: e.storeId, toStoreId: to.id, date: body.effectiveDate, by: t.requestedBy });
      const from = storeById(e.storeId);
      notifyStore([to.id], 'Transfer request: ' + e.name, `${from ? from.name : 'Another store'} wants to transfer ${e.name} (${e.code}) to your store from ${body.effectiveDate}. Open Employee Management to accept or reject.`, 'transfer', { transferId: t.id });
      save(); return send(res, 201, transferOut(t));
    }
    if (a === 'transfers' && b && ['accept', 'reject', 'cancel'].includes(c) && M === 'POST') {
      const ctx = requireCtx(req, ['store', 'admin']);
      storeCtxUnlocked(ctx);
      const t = db.transfers.find(x => x.id === b);
      if (!t) throw E(404, 'Transfer not found');
      if (t.status !== 'pending') throw E(400, 'This transfer has already been ' + t.status);
      const body = await readJson(req);
      const e = db.employees.find(x => x.id === t.employeeId);
      const by = ctx.role === 'store' ? ctx.store.name : ctx.user.name;
      if (c === 'cancel') { if (ctx.role === 'store' && ctx.store.id !== t.fromStoreId) throw E(403, 'Only the requesting store can cancel'); }
      else if (ctx.role === 'store' && ctx.store.id !== t.toStoreId) throw E(403, 'Only the destination store can ' + c + ' this transfer');
      t.status = c === 'accept' ? 'accepted' : c === 'reject' ? 'rejected' : 'cancelled';
      t.decidedAt = now(); t.decidedBy = by; t.decisionNote = clean(body.note) || '';
      if (e) {
        if (c === 'accept') { (e.history ||= []).push({ at: now(), type: 'transferred', fromStoreId: t.fromStoreId, toStoreId: t.toStoreId, date: t.effectiveDate, by }); e.storeId = t.toStoreId; }
        else (e.history ||= []).push({ at: now(), type: 'transfer_' + t.status, fromStoreId: t.fromStoreId, toStoreId: t.toStoreId, date: day(), by, note: t.decisionNote });
        if (e.status === 'transfer_pending') e.status = 'active';
      }
      const to = storeById(t.toStoreId);
      if (c !== 'cancel') notifyStore([t.fromStoreId], `Transfer ${t.status}: ${e ? e.name : ''}`, `${to ? to.name : 'The destination store'} ${t.status} the transfer of ${e ? e.name : 'the employee'}${t.decisionNote ? ' – ' + t.decisionNote : ''}.`, 'transfer', { transferId: t.id });
      save(); return send(res, 200, transferOut(t));
    }

    // Catalogue sync (admin)
    if (a === 'admin' && b === 'catalog') {
      requireCtx(req, ['admin']);
      const counts = () => { const ms = db.models.filter(m => m.source === 'jit'); return { products: ms.length, listed: ms.filter(m => m.listed !== false).length, inStock: ms.filter(m => m.listed !== false && m.available).length, enriched: ms.filter(m => m.specsSource === 'site').length, brands: db.brands.length, withVideo: db.models.filter(m => m.videoUrl || m.videoFileId).length }; };
      if (c === 'status' && M === 'GET') return send(res, 200, { ...catalog.state, enrich: { ...catalog.state.enrich }, last: db.meta.catalog || null, counts: counts(), enrichEnabled: db.settings.catalogEnrich !== false });
      if (c === 'sync' && M === 'POST') { catalog.sync(); return send(res, 202, { started: true }); }
      if (c === 'enrich' && M === 'POST') { const body = await readJson(req); db.settings.catalogEnrich = !!body.on; save(); if (body.on) catalog.enrichLoop(); else catalog.stopEnrich(); return send(res, 200, { on: !!body.on }); }
    }
    return false;
  }

  return { handle };
}

module.exports = { createHub };
