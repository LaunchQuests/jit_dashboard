// Text extraction from uploaded report documents – no external dependencies.
// Supports: PDF (incl. compressed streams, object streams, ToUnicode fonts), DOCX, XLSX, TXT/CSV.
// Scanned documents (images) contain no text and return ''.
const zlib = require('zlib');

// ---------- ZIP (for docx / xlsx) ----------
function unzip(buf) {
  const files = {};
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Not a valid Office file');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nlen).toString('utf8');
    const lstart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.slice(lstart, lstart + csize);
    try { files[name] = method === 8 ? zlib.inflateRawSync(data) : data; } catch { /* skip broken entry */ }
    p += 46 + nlen + xlen + clen;
  }
  return files;
}
const decodeXml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, '&');

function docxText(buf) {
  const z = unzip(buf);
  const parts = Object.keys(z).filter(n => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n)).sort((a, b) => (a === 'word/document.xml' ? -1 : 1));
  return parts.map(n => {
    let x = z[n].toString('utf8');
    x = x.replace(/<w:tc[ >][\s\S]*?<\/w:tc>/g, cell => cell.replace(/<\/w:p>(?![\s\S]*<\/w:p>)/, '').replace(/<\/w:p>/g, ' '));
    x = x.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:tc>/g, '\t').replace(/<\/w:tr>/g, '\n').replace(/<\/w:p>/g, '\n');
    x = x.replace(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g, (_, t) => '\u0001' + t + '\u0002');
    x = x.replace(/<[^>]+>/g, '').replace(/\u0001|\u0002/g, '');
    return decodeXml(x).replace(/[ \t]+\n/g, '\n').replace(/\n\t+/g, '\n');
  }).join('\n');
}

function xlsxText(buf) {
  const z = unzip(buf);
  const shared = [];
  if (z['xl/sharedStrings.xml']) {
    const x = z['xl/sharedStrings.xml'].toString('utf8');
    for (const si of x.match(/<si>[\s\S]*?<\/si>/g) || []) shared.push(decodeXml((si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join('')));
  }
  const sheets = Object.keys(z).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort();
  const out = [];
  for (const sh of sheets) {
    const x = z[sh].toString('utf8');
    for (const row of x.match(/<row[\s\S]*?<\/row>/g) || []) {
      const cells = [];
      for (const c of row.match(/<c\b[\s\S]*?(?:\/>|<\/c>)/g) || []) {
        const t = (c.match(/\bt="(\w+)"/) || [])[1];
        const v = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        const is = (c.match(/<is>([\s\S]*?)<\/is>/) || [])[1];
        let val = '';
        if (t === 's' && v != null) val = shared[+v] || '';
        else if (is) val = decodeXml(is.replace(/<[^>]+>/g, ''));
        else if (v != null) val = decodeXml(v);
        cells.push(val);
      }
      const line = cells.join('\t').replace(/\t+$/, '');
      if (line.trim()) out.push(line);
    }
  }
  return out.join('\n');
}

// ---------- PDF ----------
function inflate(data) {
  for (const fn of [zlib.inflateSync, zlib.inflateRawSync]) { try { return fn(data); } catch { /* try next */ } }
  try { return zlib.inflateSync(data, { finishFlush: zlib.constants.Z_SYNC_FLUSH }); } catch { return null; }
}
function pdfObjects(buf) {
  const s = buf.toString('latin1');
  const objs = {};
  const re = /(\d+)\s+\d+\s+obj\b/g;
  let m;
  const starts = [];
  while ((m = re.exec(s))) starts.push({ num: +m[1], at: m.index + m[0].length });
  for (let i = 0; i < starts.length; i++) {
    const { num, at } = starts[i];
    const end = s.indexOf('endobj', at);
    const body = s.slice(at, end < 0 ? (starts[i + 1] ? starts[i + 1].at : s.length) : end);
    const si = body.search(/\bstream\r?\n/);
    let dict = body, stream = null;
    if (si >= 0) {
      dict = body.slice(0, si);
      const dataStart = at + si + body.slice(si).match(/^stream\r?\n/)[0].length;
      const lenM = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
      let raw;
      if (lenM) raw = buf.slice(dataStart, dataStart + +lenM[1]);
      else { const e = s.indexOf('endstream', dataStart); raw = buf.slice(dataStart, e < 0 ? dataStart : e); }
      stream = /\/FlateDecode/.test(dict) ? inflate(raw) : (/\/Filter/.test(dict) ? null : raw);
    }
    objs[num] = { dict, stream };
  }
  // compressed object streams (PDF 1.5+)
  for (const o of Object.values({ ...objs })) {
    if (!o.stream || !/\/Type\s*\/ObjStm/.test(o.dict)) continue;
    const n = +(/\/N\s+(\d+)/.exec(o.dict) || [])[1], first = +(/\/First\s+(\d+)/.exec(o.dict) || [])[1];
    const txt = o.stream.toString('latin1');
    const hdr = txt.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n; i++) {
      const num = hdr[i * 2], off = hdr[i * 2 + 1], next = i + 1 < n ? hdr[i * 2 + 3] : txt.length - first;
      if (!objs[num]) objs[num] = { dict: txt.slice(first + off, first + next), stream: null };
    }
  }
  return objs;
}
function hexToStr(h) { const out = []; h = h.replace(/\s/g, ''); for (let i = 0; i + 3 < h.length + 1; i += 4) { const c = parseInt(h.slice(i, i + 4).padEnd(4, '0'), 16); if (!isNaN(c)) out.push(c); } return String.fromCharCode(...out); }
function parseCMap(txt) {
  const map = {}; let width = 2;
  const csr = /begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(txt); if (csr) width = csr[1].length / 2;
  for (const block of txt.match(/beginbfchar[\s\S]*?endbfchar/g) || []) {
    const re = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g; let m;
    while ((m = re.exec(block))) map[m[1].toUpperCase().padStart(width * 2, '0')] = hexToStr(m[2]);
  }
  for (const block of txt.match(/beginbfrange[\s\S]*?endbfrange/g) || []) {
    const re = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(?:<([0-9a-fA-F]+)>|\[([^\]]*)\])/g; let m;
    while ((m = re.exec(block))) {
      const a = parseInt(m[1], 16), b = parseInt(m[2], 16);
      if (b - a > 5000) continue;
      if (m[3] != null) { const base = parseInt(m[3].slice(-4), 16), pre = m[3].length > 4 ? hexToStr(m[3].slice(0, -4)) : ''; for (let c = a; c <= b; c++) map[c.toString(16).toUpperCase().padStart(width * 2, '0')] = pre + String.fromCharCode(base + c - a); }
      else { const arr = (m[4].match(/<([0-9a-fA-F]+)>/g) || []).map(x => hexToStr(x.slice(1, -1))); for (let c = a; c <= b; c++) map[c.toString(16).toUpperCase().padStart(width * 2, '0')] = arr[c - a] || ''; }
    }
  }
  return { map, width };
}
function pdfText(buf) {
  const objs = pdfObjects(buf);
  const ref = (dict, key) => { const m = new RegExp('/' + key + '\\s+(\\d+)\\s+\\d+\\s+R').exec(dict); return m ? objs[+m[1]] : null; };
  // font resource name -> ToUnicode cmap
  const fonts = {};
  const fontCMap = fontObj => {
    if (!fontObj) return null;
    let tu = ref(fontObj.dict, 'ToUnicode');
    if (!tu) { const df = /\/DescendantFonts\s*\[\s*(\d+)\s+\d+\s+R/.exec(fontObj.dict); if (df && objs[+df[1]]) tu = ref(objs[+df[1]].dict, 'ToUnicode'); }
    const cm = tu && tu.stream ? parseCMap(tu.stream.toString('latin1')) : { map: null, width: /Identity-H/.test(fontObj.dict) ? 2 : 1 };
    // glyph widths (1/1000 em): simple fonts /FirstChar + /Widths, CID fonts /W
    const arrOf = (dict, key) => {
      const m = new RegExp('/' + key + '\\s*(\\[|(\\d+)\\s+\\d+\\s+R)').exec(dict); if (!m) return null;
      let src = m[2] ? (objs[+m[2]] && (objs[+m[2]].dict || '')) : dict.slice(m.index + m[0].length - 1);
      if (m[2]) src = src.trim(); else src = src;
      // take balanced brackets
      let d = 0, k = 0; for (; k < src.length; k++) { if (src[k] === '[') d++; else if (src[k] === ']') { d--; if (!d) break; } }
      return src.slice(0, k + 1);
    };
    cm.widths = {};
    const fc = /\/FirstChar\s+(\d+)/.exec(fontObj.dict), ws = arrOf(fontObj.dict, 'Widths');
    if (fc && ws) (ws.match(/[\d.]+/g) || []).forEach((w, k) => { cm.widths[+fc[1] + k] = +w; });
    const df = /\/DescendantFonts\s*\[\s*(\d+)\s+\d+\s+R/.exec(fontObj.dict), cid = df && objs[+df[1]];
    if (cid) {
      const dw = /\/DW\s+([\d.]+)/.exec(cid.dict); cm.dw = dw ? +dw[1] : 1000;
      const W = arrOf(cid.dict, 'W');
      if (W) {
        const toks = W.slice(1, -1).match(/\[[^\]]*\]|[\d.]+/g) || [];
        for (let k = 0; k < toks.length;) {
          const a = +toks[k];
          if (toks[k + 1] && toks[k + 1][0] === '[') { (toks[k + 1].match(/[\d.]+/g) || []).forEach((w, j) => { cm.widths[a + j] = +w; }); k += 2; }
          else { for (let g = a; g <= +toks[k + 1] && g - a < 65536; g++) cm.widths[g] = +toks[k + 2]; k += 3; }
        }
      }
    }
    return cm;
  };
  for (const o of Object.values(objs)) {
    let fd = /\/Font\s*<<([\s\S]*?)>>/.exec(o.dict);
    let inner = fd ? fd[1] : null;
    if (!inner) { const r = /\/Font\s+(\d+)\s+\d+\s+R/.exec(o.dict); if (r && objs[+r[1]]) inner = objs[+r[1]].dict; }
    if (!inner) continue;
    const re = /\/([^\s/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g; let m;
    while ((m = re.exec(inner))) if (!fonts[m[1]] && objs[+m[2]] && /\/Font\b/.test(objs[+m[2]].dict)) fonts[m[1]] = fontCMap(objs[+m[2]]);
  }
  // content streams: page /Contents and form XObjects
  const contentNums = new Set();
  for (const o of Object.values(objs)) {
    if (/\/Type\s*\/Page\b/.test(o.dict)) {
      const arr = /\/Contents\s*\[([^\]]*)\]/.exec(o.dict);
      if (arr) (arr[1].match(/(\d+)\s+\d+\s+R/g) || []).forEach(x => contentNums.add(+x.split(/\s+/)[0]));
      else { const one = /\/Contents\s+(\d+)\s+\d+\s+R/.exec(o.dict); if (one) contentNums.add(+one[1]); }
    }
  }
  for (const [num, o] of Object.entries(objs)) if (/\/Subtype\s*\/Form/.test(o.dict)) contentNums.add(+num);
  if (!contentNums.size) for (const [num, o] of Object.entries(objs)) if (o.stream && /\bBT\b/.test(o.stream.toString('latin1'))) contentNums.add(+num);
  let out = '';
  for (const num of [...contentNums].sort((a, b) => a - b)) { const o = objs[num]; if (o && o.stream) out += runContent(o.stream.toString('latin1'), fonts) + '\n'; }
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
function runContent(c, fonts) {
  let font = null, i = 0;
  const stack = [];
  const decode = (bytes) => {
    const cm = font && fonts[font];
    if (cm && cm.map) {
      let s = '';
      for (let k = 0; k < bytes.length; k += cm.width) { const key = bytes.slice(k, k + cm.width).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase(); s += cm.map[key] ?? ''; }
      return s;
    }
    if (cm && cm.width === 2) return '';
    return String.fromCharCode(...bytes);
  };
  const isWS = ch => ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t' || ch === '\f' || ch === '\0';
  const readLiteral = () => {
    const bytes = []; let depth = 1; i++;
    while (i < c.length && depth) {
      let ch = c[i];
      if (ch === '\\') {
        const n = c[i + 1];
        const esc = { n: 10, r: 13, t: 9, b: 8, f: 12, '(': 40, ')': 41, '\\': 92 }[n];
        if (esc !== undefined) { bytes.push(esc); i += 2; continue; }
        if (/[0-7]/.test(n)) { const o = /^[0-7]{1,3}/.exec(c.slice(i + 1))[0]; bytes.push(parseInt(o, 8) & 255); i += 1 + o.length; continue; }
        if (n === '\r' || n === '\n') { i += 2; if (n === '\r' && c[i] === '\n') i++; continue; }
        i++; continue;
      }
      if (ch === '(') depth++;
      else if (ch === ')') { depth--; if (!depth) { i++; break; } }
      bytes.push(ch.charCodeAt(0) & 255); i++;
    }
    return { t: 'str', bytes };
  };
  // graphics/text state for positioning; runs are later grouped into lines
  const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
  let ctm = [1, 0, 0, 1, 0, 0], tm = [1, 0, 0, 1, 0, 0], tlm = [1, 0, 0, 1, 0, 0], fs = 10, TL = 0, Tc = 0, Tw = 0, Th = 1;
  const gstack = [], runs = [];
  const codesOf = bytes => { const cm = font && fonts[font]; const w = cm && cm.width === 2 ? 2 : 1; const out = []; for (let k = 0; k < bytes.length; k += w) out.push(w === 2 ? (bytes[k] << 8) | (bytes[k + 1] || 0) : bytes[k]); return out; };
  const show = (str, bytes) => {
    if (!str) return;
    const m = mul(tm, ctm), size = Math.hypot(m[2], m[3]) * fs || fs;
    runs.push({ x: m[4], y: m[5], size, s: str, n: runs.length });
    const cm = font && fonts[font];
    let adv;
    if (bytes && cm && cm.widths && (Object.keys(cm.widths).length || cm.dw)) {
      const codes = codesOf(bytes);
      adv = codes.reduce((t, cd) => t + ((cm.widths[cd] ?? cm.dw ?? 500) / 1000 * fs + Tc + (cd === 32 && cm.width !== 2 ? Tw : 0)), 0) * Th;
    } else adv = (str.length * (0.5 * fs + Tc) + (str.split(' ').length - 1) * Tw) * Th;
    tm = mul([1, 0, 0, 1, adv, 0], tm);
    runs[runs.length - 1].x2 = mul(tm, ctm)[4];
  };
  const nextLine = (tx, ty) => { tlm = mul([1, 0, 0, 1, tx, ty], tlm); tm = tlm.slice(); };
  while (i < c.length) {
    const ch = c[i];
    if (isWS(ch)) { i++; continue; }
    if (ch === '%') { while (i < c.length && c[i] !== '\n' && c[i] !== '\r') i++; continue; }
    if (ch === '(') { stack.push(readLiteral()); continue; }
    if (ch === '<' && c[i + 1] !== '<') { const e = c.indexOf('>', i); const h = c.slice(i + 1, e).replace(/\s/g, ''); const bytes = []; for (let k = 0; k < h.length; k += 2) bytes.push(parseInt(h.slice(k, k + 2).padEnd(2, '0'), 16)); stack.push({ t: 'str', bytes }); i = e + 1; continue; }
    if (ch === '<' || ch === '>') { i += 2; continue; }
    if (ch === '[') { stack.push({ t: 'mark' }); i++; continue; }
    if (ch === ']') { const arr = []; while (stack.length && stack[stack.length - 1].t !== 'mark') arr.unshift(stack.pop()); stack.pop(); stack.push({ t: 'arr', arr }); i++; continue; }
    if (ch === '/') { const m = /^\/[^\s/<>\[\]()%{}]*/.exec(c.slice(i, i + 128))[0]; stack.push({ t: 'name', v: m.slice(1) }); i += m.length; continue; }
    const m = /^[^\s/<>\[\]()%{}]+/.exec(c.slice(i, i + 64));
    if (!m) { i++; continue; }
    const tok = m[0]; i += tok.length;
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(tok)) { stack.push({ t: 'num', v: parseFloat(tok) }); continue; }
    const args = stack.splice(0), nums = args.filter(a => a.t === 'num').map(a => a.v);
    switch (tok) {
      case 'q': gstack.push(ctm.slice()); break;
      case 'Q': ctm = gstack.pop() || [1, 0, 0, 1, 0, 0]; break;
      case 'cm': if (nums.length === 6) ctm = mul(nums, ctm); break;
      case 'BT': tm = [1, 0, 0, 1, 0, 0]; tlm = tm.slice(); break;
      case 'Tf': font = (args.find(a => a.t === 'name') || {}).v; if (nums.length) fs = nums[nums.length - 1]; break;
      case 'TL': TL = nums[0] || 0; break;
      case 'Tc': Tc = nums[0] || 0; break;
      case 'Tw': Tw = nums[0] || 0; break;
      case 'Tz': Th = (nums[0] ?? 100) / 100; break;
      case 'Td': nextLine(nums[0] || 0, nums[1] || 0); break;
      case 'TD': TL = -(nums[1] || 0); nextLine(nums[0] || 0, nums[1] || 0); break;
      case 'Tm': if (nums.length === 6) { tlm = nums.slice(); tm = nums.slice(); } break;
      case 'T*': nextLine(0, -TL); break;
      case 'Tj': case "'": case '"': {
        if (tok !== 'Tj') nextLine(0, -TL);
        if (tok === '"') { Tw = nums[0] || 0; Tc = nums[1] || 0; }
        const st = args.filter(a => a.t === 'str').pop(); if (st) show(decode(st.bytes), st.bytes); break;
      }
      case 'TJ': {
        const a = args.find(x => x.t === 'arr');
        if (a) for (const el of a.arr) {
          if (el.t === 'str') show(decode(el.bytes), el.bytes);
          else if (el.t === 'num') tm = mul([1, 0, 0, 1, -el.v / 1000 * fs * Th, 0], tm);
        }
        break;
      }
      default: break;
    }
  }
  // group runs into lines by baseline (y), keep page order top→bottom
  const lines = [];
  for (const r of runs) {
    const tol = Math.max(1.5, r.size * 0.35);
    let line = lines.find(l => Math.abs(l.y - r.y) <= tol);
    if (!line) { line = { y: r.y, runs: [] }; lines.push(line); }
    line.runs.push(r);
  }
  const flip = runs.length > 1 && (() => { const ys = runs.map(r => r.y); return ys[0] < ys[ys.length - 1] && ys.filter((y, k) => k && y > ys[k - 1] + 2).length > ys.filter((y, k) => k && y < ys[k - 1] - 2).length; })();
  lines.sort((a, b) => flip ? a.y - b.y : b.y - a.y);
  return lines.map(l => {
    l.runs.sort((a, b) => a.x - b.x || a.n - b.n);
    let s = '', prev = null;
    for (const r of l.runs) {
      if (prev) {
        const gap = r.x - prev.x2, sz = Math.max(r.size, prev.size);
        if (gap > sz * 2.2) s += '\t';
        else if (gap > sz * 0.18 && !/\s$/.test(s) && !/^\s/.test(r.s)) s += ' ';
      }
      s += r.s; prev = r;
    }
    return s.replace(/[ ]{2,}/g, ' ').trim();
  }).join('\n').normalize('NFKC');
}

function extractText(buf, mime = '', name = '') {
  const ext = (name.split('.').pop() || '').toLowerCase();
  try {
    if (ext === 'pdf' || mime.includes('pdf') || buf.slice(0, 5).toString() === '%PDF-') return pdfText(buf);
    if (ext === 'docx' || mime.includes('wordprocessingml')) return docxText(buf);
    if (ext === 'xlsx' || mime.includes('spreadsheetml')) return xlsxText(buf);
    if (['txt', 'csv', 'tsv', 'md'].includes(ext) || mime.startsWith('text/')) return buf.toString('utf8').replace(/,/g, '\t');
  } catch (e) { return ''; }
  return '';
}

module.exports = { extractText, unzip };
