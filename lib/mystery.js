// Mystery shopping: read a filled report document into structured fields, and build the blank Word template.
const zlib = require('zlib');

const CRITERIA = [
  'Greeting & Welcome', 'Store Ambience & Grooming', 'Need Identification', 'Product Knowledge',
  'Demonstration & Try-on', 'In-house Brand Recommendation', 'Objection Handling', 'Closing & Billing', 'After-sales & Warranty Info'
];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const HEAD = /^(observations?|comments?|remarks?|summary|overall\s+(comments?|feedback|observations?)|feedback|key\s+findings|strengths?|positives?|what\s+went\s+well|areas?\s+(of|for)\s+improvement|improvements?|recommendations?|action\s+points?|suggestions?)\b/i;
const pad = n => String(n).padStart(2, '0');

function toPct(num, outOf) {
  const v = parseFloat(num);
  if (isNaN(v)) return null;
  const d = outOf ? parseFloat(outOf) : null;
  if (d) return Math.round(v / d * 100);
  if (v <= 5 && /\./.test(String(num)) === false && false) return null;
  return Math.round(v);
}
const clamp = v => (v == null ? null : Math.max(0, Math.min(100, v)));
const norm = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();

function findMonth(text) {
  const m = new RegExp(`\\b(${MONTHS.map(x => x.slice(0, 3)).join('|')})[a-z]*\\.?[\\s,'’-]*(20\\d{2})\\b`, 'i').exec(text);
  if (m) return m[2] + '-' + pad(MONTHS.findIndex(x => x.startsWith(m[1].toLowerCase().slice(0, 3))) + 1);
  const d = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/.exec(text);
  if (d) return d[3] + '-' + pad(+d[2]);
  const ym = /\b(20\d{2})-(\d{2})\b/.exec(text);
  return ym ? ym[1] + '-' + ym[2] : '';
}
function findDate(text) {
  const d = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/.exec(text);
  if (d) return `${d[3]}-${pad(+d[2])}-${pad(+d[1])}`;
  const m = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTHS.map(x => x.slice(0, 3)).join('|')})[a-z]*\\.?,?\\s+(20\\d{2})\\b`, 'i').exec(text);
  if (m) return `${m[3]}-${pad(MONTHS.findIndex(x => x.startsWith(m[2].toLowerCase())) + 1)}-${pad(+m[1])}`;
  const md = new RegExp(`\\b(${MONTHS.map(x => x.slice(0, 3)).join('|')})[a-z]*\\.?\\s+(\\d{1,2}),?\\s+(20\\d{2})\\b`, 'i').exec(text);
  if (md) return `${md[3]}-${pad(MONTHS.findIndex(x => x.startsWith(md[1].toLowerCase())) + 1)}-${pad(+md[2])}`;
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(text);
  return iso ? iso[0] : '';
}
function labelValue(lines, re) {
  for (let i = 0; i < lines.length; i++) {
    const m = re.exec(lines[i]);
    if (m) {
      const v = (m[m.length - 1] || '').trim();
      if (v) return v;
      if (lines[i + 1] && !/[:]\s*$/.test(lines[i + 1])) return lines[i + 1].trim();
    }
  }
  return '';
}

function parseMystery(text, stores = []) {
  const fields = {};
  if (!text || text.trim().length < 5) return { fields, found: [] };
  const lines = text.split(/\r?\n/).map(l => l.replace(/\u00a0/g, ' ').replace(/[ ]{2,}/g, ' ').trim()).filter(Boolean);
  const flat = lines.join('\n');

  // Store: explicit "Store:" label first, then any known store name in the text
  const storeLabel = labelValue(lines, /^(store|outlet|showroom|branch|location)(\s*name)?\s*[:\-–|\t]\s*(.*)$/i);
  const byLen = [...stores].sort((a, b) => b.name.length - a.name.length);
  const hit = s => byLen.find(st => norm(s).includes(norm(st.name)));
  const st = (storeLabel && hit(storeLabel)) || hit(flat);
  if (st) fields.storeId = st.id;
  else if (storeLabel) fields.storeText = storeLabel;

  const monthLabel = labelValue(lines, /^(month|period|report\s*month|audit\s*month)\s*[:\-–|\t]\s*(.*)$/i);
  const visitLabel = labelValue(lines, /^(visit|audit|date\s+of\s+visit|visit\s+date|date)(\s*date)?\s*[:\-–|\t]\s*(.*)$/i);
  fields.visitDate = findDate(visitLabel) || findDate(flat);
  fields.month = findMonth(monthLabel) || findMonth(visitLabel) || (fields.visitDate ? fields.visitDate.slice(0, 7) : '') || findMonth(flat);

  fields.shopperName = labelValue(lines, /^(mystery\s+)?(shopper|auditor|evaluator|assessor)(\s*name)?\s*[:\-–|\t]\s*(.*)$/i);
  fields.staffName = labelValue(lines, /^(staff|sales\s*(person|executive|staff)|executive|attended\s+by|served\s+by|associate)(\s*(name|attended))?\s*[:\-–|\t]\s*(.*)$/i);
  const dur = labelValue(lines, /^(shopper\s+)?(visit\s+)?(duration|time\s+spent|time\s+in\s+store)\s*(\(.*?\))?\s*[:\-–|\t]\s*(.*)$/i);
  const dm = /(\d+)/.exec(dur || ''); if (dm) fields.duration = +dm[1];

  // Overall score
  for (const l of lines) {
    const m = /\b(overall|total|final|net)\b[^\d\n]{0,30}?(\d{1,3}(?:\.\d+)?)\s*(%|\/\s*(\d{1,3})|out\s+of\s+(\d{1,3}))?/i.exec(l);
    if (m && !/criteria|sections?:?$/i.test(l)) { const v = clamp(toPct(m[2], m[4] || m[5])); if (v != null) { fields.score = v; break; } }
  }

  // Section scores: "Label <sep> number[%|/10]" (table rows arrive tab-separated)
  const sections = {};
  const SKIP = /^(overall|total|final|net|store|outlet|month|date|visit|shopper|auditor|staff|duration|time|score|section|criteria|parameter|s\.?\s?no|sl)\b/i;
  for (const l of lines) {
    const m = /^(?:\d{1,2}[.)]\s*)?([A-Za-z][A-Za-z &/,'’()+-]{2,60}?)\s*(?:[:\-–|\t]+|\s{1,})\s*(\d{1,3}(?:\.\d+)?)\s*(%|\/\s*(\d{1,3})|out\s+of\s+(\d{1,3}))?\s*(?:[\t|].*)?$/.exec(l);
    if (!m || SKIP.test(m[1].trim())) continue;
    const label = m[1].trim().replace(/\s*[:\-–]$/, '');
    let v = toPct(m[2], m[4] || m[5]);
    if (v == null) continue;
    if (!m[3] && v <= 10 && /\b(out of 10|\/10|score \(10\))/i.test(flat)) v *= 10;
    v = clamp(v);
    const known = CRITERIA.find(c => norm(c).split(' ').filter(w => w.length > 3).some(w => norm(label).includes(w)) && norm(label).length < 50);
    sections[known && !sections[known] ? known : label] = v;
  }
  if (Object.keys(sections).length) fields.sections = sections;
  if (fields.score == null && Object.keys(sections).length) fields.scoreAuto = true;

  // Free-text blocks
  const blocks = { notes: [], strengths: [], improvements: [] };
  let cur = null;
  for (const l of lines) {
    const h = HEAD.exec(l);
    if (h) {
      const k = h[0].toLowerCase();
      cur = /strength|positive|went well/.test(k) ? 'strengths' : /improve|recommend|action|suggest/.test(k) ? 'improvements' : 'notes';
      const rest = l.slice(h[0].length).replace(/^\s*[:\-–|\t]\s*/, '').trim();
      if (rest) blocks[cur].push(rest);
      continue;
    }
    if (cur) {
      if (/^[A-Za-z][A-Za-z &/]{2,40}\s*[:\-–|\t]\s*\d{1,3}/.test(l) || /^(store|month|shopper|staff|overall|total)\b.*[:\t]/i.test(l)) { cur = null; continue; }
      blocks[cur].push(l.replace(/^[•\-*–]\s*/, ''));
    }
  }
  if (blocks.notes.length) fields.notes = blocks.notes.join('\n').slice(0, 3000);
  if (blocks.strengths.length) fields.strengths = blocks.strengths.join('\n').slice(0, 2000);
  if (blocks.improvements.length) fields.improvements = blocks.improvements.join('\n').slice(0, 2000);

  for (const k of Object.keys(fields)) if (fields[k] === '' || fields[k] == null) delete fields[k];
  return { fields, found: Object.keys(fields).filter(k => k !== 'scoreAuto') };
}

// ---------- Blank Word template (.docx) ----------
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (const x of b) c = CRC_TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const locals = [], centrals = []; let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content, 'utf8'), comp = zlib.deflateRawSync(data), nb = Buffer.from(name), crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(0, 10); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(0, 12); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, nb, comp); centrals.push(ch, nb); offset += 30 + nb.length + comp.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function templateDocx(values = {}) {
  const p = (t, o = {}) => `<w:p><w:pPr>${o.h ? '<w:spacing w:before="240" w:after="80"/>' : ''}</w:pPr><w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.sz ? `<w:sz w:val="${o.sz}"/>` : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p>`;
  const field = (label, v = '') => `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${x(label)}: </w:t></w:r><w:r><w:t xml:space="preserve">${x(v)}</w:t></w:r></w:p>`;
  const cell = (t, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${o.w || 4500}" w:type="dxa"/>${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ''}</w:tcPr><w:p><w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p></w:tc>`;
  const border = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:color="C9D3E0"/>`).join('') + '</w:tblBorders>';
  const sec = values.sections || {};
  const table = `<w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/>${border}</w:tblPr><w:tr>${cell('Section', { b: true, fill: '0B1F3A', color: 'FFFFFF', w: 6500 })}${cell('Score (%)', { b: true, fill: '0B1F3A', color: 'FFFFFF', w: 2500 })}</w:tr>${CRITERIA.map(c => `<w:tr>${cell(c, { w: 6500 })}${cell(sec[c] ?? '', { w: 2500 })}</w:tr>`).join('')}</w:tbl>`;
  const body = [
    p('JUST IN TIME', { b: true, sz: 36, color: '0B1F3A' }),
    p('Mystery Shopping Report', { b: true, sz: 28 }),
    p('Fill in each field after “:”. Give every section a score from 0 to 100. Keep the labels unchanged so the Training Hub can read this file automatically.', { sz: 18, color: '66758C' }),
    field('Store', values.store), field('Month', values.month), field('Visit date', values.visitDate), field('Shopper name', values.shopperName), field('Staff attended', values.staffName), field('Visit duration (minutes)', values.duration),
    p('Section scores', { b: true, h: true, sz: 24 }), table,
    field('Overall score', values.score),
    p('Observations:', { b: true, h: true }), p(values.notes || ''),
    p('Strengths:', { b: true, h: true }), p(values.strengths || ''),
    p('Areas of improvement:', { b: true, h: true }), p(values.improvements || '')
  ].join('');
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1200" w:bottom="1200" w:left="1200" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  return zip({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': doc
  });
}

module.exports = { parseMystery, templateDocx, CRITERIA, zip };
