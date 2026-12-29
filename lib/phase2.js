// Phase 2 (client document "Final Confirmations and Additional Requirements"):
// reusable Mystery Shopping link + public form, scoring configuration, soft delete with audit,
// admin-approved store password reset links, and the store To-Do list.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const rawToken = () => crypto.randomBytes(18).toString('base64url');

function createPhase2(d) {
  const { getDb, send, readJson, E, requireCtx, canStore, can, isSuper, uid, save, token, hash, UPLOADS, outReport } = d;
  const now = () => new Date().toISOString();
  const str = (v, n = 4000) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const origin = req => {
    const proto = req.headers['x-forwarded-proto'] || 'http';
    return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
  };

  // ---------- simple in-memory rate limiting for public endpoints ----------
  const hits = new Map();
  function limit(req, key, max, windowMs) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const k = key + '|' + ip, t = Date.now();
    const arr = (hits.get(k) || []).filter(x => t - x < windowMs);
    if (arr.length >= max) throw E(429, 'Too many attempts. Please wait a while and try again.');
    arr.push(t); hits.set(k, arr);
  }
  setInterval(() => { const t = Date.now(); for (const [k, a] of hits) if (!a.some(x => t - x < 3600e3)) hits.delete(k); }, 600e3).unref();

  // ---------- Mystery Shopping ----------
  const scoring = () => getDb().settings.msScoring;
  function msUrl(req) { const s = getDb().settings; return s.msToken ? `${origin(req)}/mystery-shopping/${s.msToken}` : ''; }
  function nextRef() {
    const db = getDb();
    db.meta.msSeq = (db.meta.msSeq || 0) + 1;
    return `MS-${new Date().getFullYear()}-${String(db.meta.msSeq).padStart(6, '0')}`;
  }
  const activeToken = t => { const s = getDb().settings; return !!(t && s.msToken && t.length === s.msToken.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(s.msToken))); };
  function cleanScoring(list) {
    const out = (Array.isArray(list) ? list : []).map(x => ({ name: str(x && x.name, 80), max: Math.max(1, Math.min(100, Math.round(Number(x && x.max) || 10))) })).filter(x => x.name);
    if (!out.length) throw E(400, 'Add at least one scoring section');
    if (new Set(out.map(x => x.name.toLowerCase())).size !== out.length) throw E(400, 'Each section needs a different name');
    return out.slice(0, 30);
  }
  // points per section (0..max) → stored as percentage per section + weighted overall
  function scoreFrom(points) {
    const sections = {}; let got = 0, total = 0;
    for (const s of scoring().sections) {
      const v = points && points[s.name];
      if (v === '' || v == null || isNaN(Number(v))) continue;
      const p = Math.max(0, Math.min(s.max, Number(v)));
      sections[s.name] = Math.round(p / s.max * 100); got += p; total += s.max;
    }
    return { sections, score: total ? Math.round(got / total * 100) : null };
  }
  function imageUpload(req, res, by, tag) {
    const mime = (req.headers['content-type'] || '').split(';')[0].toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(mime)) throw E(400, 'Only photos (JPG, PNG, WEBP or HEIC) can be uploaded');
    const MAX = 12 * 1024 * 1024;
    if (Number(req.headers['content-length'] || 0) > MAX) throw E(413, 'Photo too large (max 12 MB)');
    const db = getDb();
    const id = uid('fl'), dest = path.join(UPLOADS, id);
    const out = fs.createWriteStream(dest);
    let size = 0, aborted = false;
    req.on('data', c => { size += c.length; if (size > MAX && !aborted) { aborted = true; req.unpipe(out); out.destroy(); fs.rm(dest, () => {}); send(res, 413, { error: 'Photo too large (max 12 MB)' }); } });
    req.pipe(out);
    out.on('finish', () => {
      if (aborted) return;
      const name = decodeURIComponent(req.headers['x-file-name'] || 'photo').replace(/[\\/]/g, '_').slice(0, 120);
      db.files[id] = { id, name, mime, size, createdAt: now(), uploadedBy: by, ...(tag ? { msPending: tag } : {}) };
      save(); send(res, 201, { id, name, mime, size });
    });
    out.on('error', () => { if (!aborted) send(res, 500, { error: 'Upload failed' }); });
  }
  function softDelete(ctx, r, reason) {
    const db = getDb();
    const store = db.stores.find(s => s.id === r.storeId);
    r.deletedAt = now(); r.deletedBy = ctx.user.id; r.deletedByName = ctx.user.name; r.deleteReason = reason;
    db.reportAudit.push({ id: uid('au'), action: 'deleted', reportId: r.id, refId: r.refId || '', type: r.type, title: r.title, storeId: r.storeId, storeName: store ? store.name : '', month: r.month, at: r.deletedAt, by: ctx.user.name, byId: ctx.user.id, reason });
  }

  // ---------- store password reset ----------
  function issueResetLink(req, ctx, storeId, requestId) {
    const db = getDb();
    const store = db.stores.find(s => s.id === storeId);
    if (!store) throw E(404, 'Store not found');
    const raw = rawToken();
    // only one live link per store
    db.resetTokens.forEach(t => { if (t.storeId === storeId && !t.usedAt && !t.revokedAt) t.revokedAt = now(); });
    db.resetTokens.push({ id: uid('rt'), hash: sha(raw), storeId, requestId: requestId || '', createdAt: now(), expires: Date.now() + 24 * 3600e3, createdBy: ctx.user.name });
    save();
    return { url: `${origin(req)}/reset-password/${raw}`, storeName: store.name, expiresInHours: 24 };
  }
  function findResetToken(raw) {
    const t = getDb().resetTokens.find(x => x.hash === sha(raw || ''));
    if (!t || t.usedAt || t.revokedAt || Date.now() > t.expires) return null;
    return t;
  }

  // ---------- To-Do ----------
  function todoVisibleToStore(t, store) {
    if (t.scope === 'all') return true;
    if (t.scope === 'cities') return (t.cityIds || []).includes(store.cityId);
    return (t.storeIds || []).includes(store.id);
  }
  function todoTargets(t) {
    const db = getDb();
    return db.stores.filter(s => s.active !== false && todoVisibleToStore(t, s));
  }
  const todoOut = (t, store) => ({ ...t, done: store ? !!(t.doneBy || {})[store.id] : undefined, doneInfo: store ? (t.doneBy || {})[store.id] || null : undefined, mine: store ? t.createdRole === 'store' && t.storeIds[0] === store.id : undefined });
  function todoAdminOut(ctx, t) {
    const targets = todoTargets(t).filter(s => ctx.role === 'admin' || canStore(ctx, s.id));
    const doneIds = Object.keys(t.doneBy || {});
    return { ...t, targetCount: targets.length, doneCount: targets.filter(s => doneIds.includes(s.id)).length, stores: targets.map(s => ({ id: s.id, name: s.name, done: (t.doneBy || {})[s.id] || null })) };
  }
  const canManageTodos = ctx => can(ctx, 'notify');

  async function handle(req, res, parts, M) {
    const db = getDb();
    const [a, b, c] = parts;

    // ---- reusable Mystery Shopping link (Super Admin, or admins granted "create/share") ----
    if (a === 'ms-link' && !b && M === 'GET') {
      const ctx = requireCtx(req, ['admin']);
      if (!can(ctx, 'ms_link')) throw E(403, 'You do not have permission to share the mystery shopping link');
      const s = db.settings;
      return send(res, 200, { url: msUrl(req), createdAt: s.msTokenAt || '', submissions: db.reports.filter(r => r.source === 'link' && r.msLinkAt === s.msTokenAt && !r.deletedAt).length, canReset: isSuper(ctx) });
    }
    if (a === 'ms-link' && b === 'reset' && M === 'POST') {
      const ctx = requireCtx(req, ['admin']);
      if (!isSuper(ctx)) throw E(403, 'Only the Super Admin can reset the mystery shopping link');
      db.settings.msToken = rawToken(); db.settings.msTokenAt = now();
      db.reportAudit.push({ id: uid('au'), action: 'link-reset', at: now(), by: ctx.user.name, byId: ctx.user.id, reason: '' });
      save();
      return send(res, 200, { url: msUrl(req), createdAt: db.settings.msTokenAt, submissions: 0, canReset: true });
    }
    // ---- public mystery shopping form ----
    if (a === 'public' && b === 'ms' && c) {
      if (!activeToken(c)) throw E(410, 'This mystery shopping link is no longer active. Please ask Just In Time for the current link.');
      const sub = parts[3];
      if (!sub && M === 'GET') {
        const cities = db.cities.filter(x => x.active !== false).map(x => ({ id: x.id, name: x.name }));
        const stores = db.stores.filter(s => s.active).map(s => ({ id: s.id, name: s.name, cityId: s.cityId, address: s.address || '' }));
        return send(res, 200, { cities, stores, scoring: scoring() });
      }
      if (sub === 'photo' && (M === 'POST' || M === 'PUT')) { limit(req, 'msphoto', 80, 3600e3); return imageUpload(req, res, 'Mystery shopper', c.slice(0, 8)); }
      if (sub === 'submit' && M === 'POST') {
        limit(req, 'mssubmit', 20, 3600e3);
        const body = await readJson(req, 256 * 1024);
        const store = db.stores.find(s => s.id === body.storeId && s.active);
        if (!store) throw E(400, 'Choose the store you visited');
        if (!str(body.shopperName, 80)) throw E(400, 'Enter your name');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body.visitDate || '')) throw E(400, 'Enter the visit date');
        if (body.visitDate > new Date(Date.now() + 864e5).toISOString().slice(0, 10)) throw E(400, 'The visit date cannot be in the future');
        const { sections, score } = scoreFrom(body.points || {});
        if (!Object.keys(sections).length) throw E(400, 'Score at least one section');
        const photos = (Array.isArray(body.photos) ? body.photos : []).filter(id => db.files[id] && db.files[id].msPending).slice(0, 10);
        photos.forEach(id => delete db.files[id].msPending);
        const r = {
          id: uid('rp'), refId: nextRef(), storeId: store.id, cityId: store.cityId || '', type: 'mystery', source: 'link', msLinkAt: db.settings.msTokenAt || '',
          title: 'Mystery Shopping Report', month: body.visitDate.slice(0, 7), visitDate: body.visitDate, visitTime: str(body.visitTime, 10),
          shopperName: str(body.shopperName, 80), shopperPhone: str(body.shopperPhone, 20), staffName: str(body.staffName, 120),
          duration: body.duration === '' || body.duration == null ? '' : Math.max(0, Math.min(600, Number(body.duration) || 0)),
          sections, points: body.points && typeof body.points === 'object' ? Object.fromEntries(Object.entries(body.points).slice(0, 30).map(([k, v]) => [str(k, 80), Number(v)])) : {},
          score, notes: str(body.notes, 6000), strengths: str(body.strengths, 4000), improvements: str(body.improvements, 4000),
          photos, fileId: '', viewedBy: [], uploadedBy: 'Mystery shopper (link)', createdAt: now()
        };
        db.reports.push(r); save();
        return send(res, 201, { ok: true, refId: r.refId });
      }
      throw E(404, 'Not found');
    }
    // ---- scoring configuration (Super Admin only) ----
    if (a === 'ms-scoring') {
      const ctx = requireCtx(req, ['admin', 'management']);
      if (M === 'GET') return send(res, 200, scoring());
      if (M === 'PUT') {
        if (!isSuper(ctx)) throw E(403, 'Only the Super Admin can change mystery shopping scoring');
        const body = await readJson(req);
        db.settings.msScoring = { sections: cleanScoring(body.sections), passMark: Math.max(0, Math.min(100, Math.round(Number(body.passMark) || 0))), updatedAt: now(), updatedBy: ctx.user.name };
        save();
        return send(res, 200, db.settings.msScoring);
      }
    }
    // ---- report soft delete / restore / audit (Super Admin only) ----
    if (a === 'reports' && b && (c === 'delete' || c === 'restore') && M === 'POST') {
      const ctx = requireCtx(req, ['admin', 'management']);
      const r = db.reports.find(x => x.id === b);
      if (!r) throw E(404, 'Report not found');
      const superOnly = r.type === 'mystery';
      if (superOnly ? !isSuper(ctx) : !(isSuper(ctx) || (ctx.role === 'admin' && can(ctx, 'reports_upload')))) throw E(403, superOnly ? 'Only the Super Admin can delete mystery shopping reports' : 'You do not have permission to delete reports');
      const body = await readJson(req);
      if (c === 'delete') {
        if (r.deletedAt) throw E(400, 'This report is already deleted');
        const reason = str(body.reason, 500);
        if (!reason) throw E(400, 'Enter the reason for deleting this report');
        softDelete(ctx, r, reason);
      } else {
        if (!r.deletedAt) throw E(400, 'This report is not deleted');
        const store = db.stores.find(s => s.id === r.storeId);
        db.reportAudit.push({ id: uid('au'), action: 'restored', reportId: r.id, refId: r.refId || '', type: r.type, title: r.title, storeId: r.storeId, storeName: store ? store.name : '', month: r.month, at: now(), by: ctx.user.name, byId: ctx.user.id, reason: str(body.reason, 500) });
        delete r.deletedAt; delete r.deletedBy; delete r.deletedByName; delete r.deleteReason;
      }
      save();
      return send(res, 200, { ok: true });
    }
    if (a === 'admin' && b === 'reports-deleted' && M === 'GET') {
      const ctx = requireCtx(req, ['admin']);
      if (!isSuper(ctx)) throw E(403, 'Super Admin only');
      return send(res, 200, db.reports.filter(r => r.deletedAt).sort((x, y) => y.deletedAt.localeCompare(x.deletedAt)).map(r => outReport(ctx, r)));
    }
    if (a === 'admin' && b === 'report-audit' && M === 'GET') {
      const ctx = requireCtx(req, ['admin']);
      if (!isSuper(ctx)) throw E(403, 'Super Admin only');
      return send(res, 200, [...db.reportAudit].reverse());
    }
    if (a === 'reports' && b === 'photo' && (M === 'POST' || M === 'PUT')) {
      const ctx = requireCtx(req, ['admin', 'management']);
      if (!can(ctx, 'reports_upload')) throw E(403, 'You do not have permission to add reports');
      return imageUpload(req, res, ctx.user.name);
    }

    // ---- store password reset: request (public) → admin approves → one-time link ----
    if (a === 'public' && b === 'reset-request' && M === 'POST') {
      limit(req, 'resetreq', 5, 3600e3);
      const body = await readJson(req, 16 * 1024);
      const store = db.stores.find(s => s.id === body.storeId && s.active);
      if (!store) throw E(400, 'Choose your store');
      if (!str(body.name, 80)) throw E(400, 'Enter your name');
      const open = db.resetRequests.find(r => r.storeId === store.id && r.status === 'pending');
      if (open) { open.name = str(body.name, 80); open.phone = str(body.phone, 20); open.note = str(body.note, 300); open.updatedAt = now(); }
      else db.resetRequests.push({ id: uid('rr'), storeId: store.id, name: str(body.name, 80), phone: str(body.phone, 20), note: str(body.note, 300), status: 'pending', createdAt: now() });
      save();
      return send(res, 201, { ok: true });
    }
    if (a === 'public' && b === 'reset' && c) {
      limit(req, 'resetuse', 30, 3600e3);
      const t = findResetToken(c);
      const store = t && db.stores.find(s => s.id === t.storeId);
      if (!t || !store) throw E(410, 'This password reset link has expired or was already used. Ask your admin for a new link.');
      if (M === 'GET') return send(res, 200, { storeName: store.name, city: store.city || '' });
      if (M === 'POST') {
        const body = await readJson(req, 16 * 1024);
        const pw = String(body.password || '');
        if (pw.length < 8) throw E(400, 'The new password must be at least 8 characters');
        if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw E(400, 'Use both letters and numbers in the new password');
        store.password = hash(pw); store.updatedAt = now();
        t.usedAt = now();
        const rq = db.resetRequests.find(r => r.id === t.requestId); if (rq) { rq.status = 'completed'; rq.completedAt = now(); }
        for (const [k, s] of Object.entries(db.sessions)) if (s.storeId === store.id) delete db.sessions[k];
        save();
        return send(res, 200, { ok: true, storeName: store.name });
      }
    }
    if (a === 'admin' && b === 'reset-requests') {
      const ctx = requireCtx(req, ['admin']);
      if (!can(ctx, 'stores')) throw E(403, 'You do not have permission to manage stores');
      if (!c && M === 'GET') {
        const list = db.resetRequests.filter(r => r.status === 'pending' || Date.now() - Date.parse(r.updatedAt || r.createdAt) < 14 * 864e5)
          .map(r => ({ ...r, storeName: (db.stores.find(s => s.id === r.storeId) || {}).name || 'Deleted store' })).reverse();
        return send(res, 200, list);
      }
      const rq = db.resetRequests.find(r => r.id === c);
      if (!rq) throw E(404, 'Request not found');
      const act = parts[3];
      if (act === 'approve' && M === 'POST') {
        const link = issueResetLink(req, ctx, rq.storeId, rq.id);
        rq.status = 'approved'; rq.approvedAt = now(); rq.approvedBy = ctx.user.name; rq.updatedAt = now(); save();
        return send(res, 200, { ...link, phone: rq.phone, name: rq.name });
      }
      if (act === 'reject' && M === 'POST') { rq.status = 'rejected'; rq.updatedAt = now(); rq.rejectedBy = ctx.user.name; save(); return send(res, 200, { ok: true }); }
    }
    if (a === 'admin' && b === 'reset-link' && c && M === 'POST') {
      const ctx = requireCtx(req, ['admin']);
      if (!can(ctx, 'stores')) throw E(403, 'You do not have permission to manage stores');
      return send(res, 200, issueResetLink(req, ctx, c, ''));
    }

    // ---- To-Do list ----
    if (a === 'todos') {
      const ctx = requireCtx(req);
      if (ctx.role === 'store') {
        const store = ctx.store;
        if (!b && M === 'GET') return send(res, 200, db.todos.filter(t => todoVisibleToStore(t, store)).sort((x, y) => (x.dueDate || '9').localeCompare(y.dueDate || '9') || y.createdAt.localeCompare(x.createdAt)).map(t => todoOut(t, store)));
        if (!b && M === 'POST') {
          const body = await readJson(req);
          const title = str(body.title, 160);
          if (!title) throw E(400, 'Enter the task');
          const t = { id: uid('td'), title, details: str(body.details, 1000), dueDate: /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate || '') ? body.dueDate : '', priority: ['high', 'normal'].includes(body.priority) ? body.priority : 'normal', scope: 'stores', cityIds: [], storeIds: [store.id], createdRole: 'store', createdBy: store.id, createdByName: str(body.by, 80) || store.name, doneBy: {}, createdAt: now() };
          db.todos.push(t); save();
          return send(res, 201, todoOut(t, store));
        }
        const t = db.todos.find(x => x.id === b && todoVisibleToStore(x, store));
        if (!t) throw E(404, 'Task not found');
        if (c === 'done' && M === 'POST') {
          const body = await readJson(req);
          t.doneBy = t.doneBy || {};
          if (body.done === false) delete t.doneBy[store.id]; else t.doneBy[store.id] = { at: now(), by: str(body.by, 80) };
          save(); return send(res, 200, todoOut(t, store));
        }
        if (!c && M === 'DELETE') {
          if (!(t.createdRole === 'store' && t.storeIds[0] === store.id)) throw E(403, 'Only tasks your store added can be deleted here');
          db.todos = db.todos.filter(x => x !== t); save(); return send(res, 200, { ok: true });
        }
        throw E(405, 'Method not allowed');
      }
      // admin / management
      if (!b && M === 'GET') return send(res, 200, db.todos.filter(t => t.createdRole !== 'store' && (ctx.role === 'admin' || t.createdBy === ctx.user.id || todoTargets(t).some(s => canStore(ctx, s.id)))).sort((x, y) => y.createdAt.localeCompare(x.createdAt)).map(t => todoAdminOut(ctx, t)));
      if (!canManageTodos(ctx)) throw E(403, 'You do not have permission to assign tasks');
      if (!b && M === 'POST') {
        const body = await readJson(req);
        const t = { id: uid('td'), title: str(body.title, 160), details: str(body.details, 1000), dueDate: /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate || '') ? body.dueDate : '', priority: ['high', 'normal'].includes(body.priority) ? body.priority : 'normal', scope: ['all', 'cities', 'stores'].includes(body.scope) ? body.scope : 'all', cityIds: [], storeIds: [], createdRole: ctx.role, createdBy: ctx.user.id, createdByName: ctx.user.name, doneBy: {}, createdAt: now() };
        if (!t.title) throw E(400, 'Enter the task');
        const allStores = ctx.role === 'admin' || ctx.user.access.stores === 'all';
        if (t.scope === 'all' && !allStores) { t.scope = 'stores'; t.storeIds = [...ctx.user.access.stores]; }
        if (t.scope === 'cities') { if (!allStores) throw E(403, 'City-wide tasks are for users with access to all stores'); t.cityIds = (Array.isArray(body.cityIds) ? body.cityIds : []).filter(id => db.cities.find(x => x.id === id)); if (!t.cityIds.length) throw E(400, 'Choose at least one city'); }
        if (t.scope === 'stores' && !t.storeIds.length) { t.storeIds = (Array.isArray(body.storeIds) ? body.storeIds : []).filter(id => db.stores.find(s => s.id === id) && canStore(ctx, id)); if (!t.storeIds.length) throw E(400, 'Choose at least one store'); }
        db.todos.push(t); save();
        return send(res, 201, todoAdminOut(ctx, t));
      }
      const t = db.todos.find(x => x.id === b);
      if (!t) throw E(404, 'Task not found');
      if (ctx.role !== 'admin' && t.createdBy !== ctx.user.id) throw E(403, 'You can only change tasks you assigned');
      if (M === 'DELETE') { db.todos = db.todos.filter(x => x !== t); save(); return send(res, 200, { ok: true }); }
      if (M === 'PUT') {
        const body = await readJson(req);
        if (body.title !== undefined) { const v = str(body.title, 160); if (!v) throw E(400, 'Enter the task'); t.title = v; }
        if (body.details !== undefined) t.details = str(body.details, 1000);
        if (body.dueDate !== undefined) t.dueDate = /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate || '') ? body.dueDate : '';
        if (body.priority !== undefined) t.priority = body.priority === 'high' ? 'high' : 'normal';
        t.updatedAt = now(); save();
        return send(res, 200, todoAdminOut(ctx, t));
      }
    }
    return false;
  }

  return { handle, sha };
}

module.exports = { createPhase2 };
