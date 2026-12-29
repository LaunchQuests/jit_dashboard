const crypto = require('crypto');

function hash(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex');
}
function verify(pw, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, h] = stored.split(':');
  const a = Buffer.from(h, 'hex');
  const b = crypto.scryptSync(String(pw), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function uid(prefix) {
  return prefix + '_' + crypto.randomBytes(6).toString('hex');
}
function token() {
  return crypto.randomBytes(32).toString('hex');
}

// Minimal single-page PDF generator (Helvetica text) used for seed reports.
function makePdf(title, lines) {
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7e]/g, '-');
  let content = 'q 0.06 0.16 0.29 rg 0 742 612 50 re f Q\n';
  content += 'BT /F2 18 Tf 1 1 1 rg 40 760 Td (' + esc(title) + ') Tj ET\n';
  content += 'BT /F1 11 Tf 0.1 0.12 0.2 rg 40 710 Td 18 TL\n';
  for (const l of lines) {
    if (l.startsWith('# ')) content += '/F2 12 Tf (' + esc(l.slice(2)) + ") ' /F1 11 Tf\n";
    else content += '(' + esc(l) + ") '\n";
  }
  content += 'ET\n';
  content += 'BT /F1 8 Tf 0.45 0.5 0.6 rg 40 30 Td (Just In Time Training Hub - Confidential store report) Tj ET\n';
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    '<< /Length ' + Buffer.byteLength(content) + ' >>\nstream\n' + content + 'endstream'
  ];
  let out = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(Buffer.byteLength(out)); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xref = Buffer.byteLength(out);
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
  offsets.forEach(off => { out += String(off).padStart(10, '0') + ' 00000 n \n'; });
  out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return Buffer.from(out, 'binary');
}

module.exports = { hash, verify, uid, token, makePdf };
