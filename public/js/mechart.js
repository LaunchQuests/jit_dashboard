/* Built-in diagrams for the Mechanisms library (no third-party photos needed).
   UI.mechArt(key, opts) → SVG string. Admins can still upload their own image or diagram per mechanism. */
(function () {
  const NAVY = '#0f2747', GOLD = '#c9a24a', LINE = '#9fb3cc', SOFT = '#e8eef6';
  const gear = (cx, cy, r, teeth = 12, fill = GOLD) => {
    let d = '';
    for (let i = 0; i < teeth * 2; i++) {
      const a = (Math.PI * i) / teeth, rr = i % 2 ? r : r * 1.16;
      const a2 = (Math.PI * (i + 1)) / teeth;
      d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)} L${(cx + rr * Math.cos(a2)).toFixed(1)},${(cy + rr * Math.sin(a2)).toFixed(1)} `;
    }
    return `<path d="${d}Z" fill="${fill}" stroke="${NAVY}" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="${r * 0.32}" fill="${SOFT}" stroke="${NAVY}" stroke-width="1.2"/>`;
  };
  const caseRing = `<circle cx="100" cy="100" r="86" fill="#fff" stroke="${NAVY}" stroke-width="5"/><circle cx="100" cy="100" r="76" fill="${SOFT}" stroke="${LINE}" stroke-width="1.5"/><rect x="186" y="92" width="10" height="16" rx="2" fill="${NAVY}"/>`;
  const spring = (cx, cy) => { let d = `M${cx},${cy}`; for (let i = 1; i < 40; i++) { const a = i * 0.55, r = 3 + i * 0.55; d += ` L${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="1.6"/>`; };
  const balance = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${NAVY}" stroke-width="3"/><line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${NAVY}" stroke-width="2"/><line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}" stroke="${NAVY}" stroke-width="2"/>${spring(cx, cy).replace(/stroke-width="1.6"/, 'stroke-width="0.9"')}`;
  const bolt = (x, y, s = 1) => `<path d="M${x} ${y} l${-10 * s} ${22 * s} h${9 * s} l${-5 * s} ${20 * s} l${17 * s} ${-27 * s} h${-10 * s} l${6 * s} ${-15 * s}z" fill="#f2b705" stroke="${NAVY}" stroke-width="1.2"/>`;
  const hands = `<line x1="100" y1="100" x2="100" y2="48" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/><line x1="100" y1="100" x2="134" y2="112" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="100" r="5" fill="${NAVY}"/>`;
  const ART = {
    mechanical: () => caseRing + gear(78, 84, 22, 14) + gear(122, 92, 14, 10, '#d8b86a') + gear(104, 132, 11, 9, '#e3c98a') + balance(70, 132, 16) + spring(130, 136),
    automatic: () => caseRing + gear(100, 112, 16, 12) + balance(72, 82, 13) + `<path d="M100 100 L42 100 A58 58 0 0 1 158 100 Z" fill="${NAVY}" opacity=".88"/><circle cx="100" cy="100" r="7" fill="${GOLD}" stroke="#fff" stroke-width="2"/><path d="M60 64 A52 52 0 0 1 140 64" fill="none" stroke="${GOLD}" stroke-width="3" marker-end="url(#ar)"/>`,
    manual: () => caseRing + gear(84, 100, 26, 16) + gear(130, 100, 13, 10, '#d8b86a') + balance(92, 148, 12) + `<rect x="184" y="88" width="14" height="24" rx="3" fill="${GOLD}" stroke="${NAVY}" stroke-width="1.5"/><path d="M178 66 A30 30 0 0 1 178 134" fill="none" stroke="${GOLD}" stroke-width="3" marker-end="url(#ar)"/>`,
    quartz: () => caseRing + `<rect x="58" y="70" width="56" height="34" rx="4" fill="${NAVY}"/><rect x="66" y="78" width="40" height="18" rx="2" fill="#5b7aa6"/><circle cx="140" cy="128" r="22" fill="#cfd8e3" stroke="${NAVY}" stroke-width="2"/><text x="140" y="133" font-size="13" text-anchor="middle" fill="${NAVY}" font-family="sans-serif" font-weight="700">3V</text><rect x="128" y="62" width="10" height="34" rx="5" fill="#fff" stroke="${NAVY}" stroke-width="1.5"/><path d="M118 79 h8 M140 79 h8" stroke="${GOLD}" stroke-width="2"/><circle cx="82" cy="134" r="14" fill="none" stroke="${GOLD}" stroke-width="5"/>` + gear(110, 150, 8, 8, '#d8b86a'),
    solar: () => caseRing + `<circle cx="100" cy="100" r="44" fill="#1f3c66"/>${[0, 1, 2, 3].map(i => `<line x1="100" y1="100" x2="${100 + 44 * Math.cos(i * Math.PI / 2)}" y2="${100 + 44 * Math.sin(i * Math.PI / 2)}" stroke="#4d73a8" stroke-width="2"/>`).join('')}<circle cx="100" cy="100" r="44" fill="none" stroke="#4d73a8" stroke-width="2"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return `<line x1="${44 + 16 * Math.cos(a)}" y1="${40 + 16 * Math.sin(a)}" x2="${44 + 24 * Math.cos(a)}" y2="${40 + 24 * Math.sin(a)}" stroke="#f2b705" stroke-width="3" stroke-linecap="round"/>`; }).join('')}<circle cx="44" cy="40" r="11" fill="#f2b705"/>` + hands,
    kinetic: () => caseRing + `<path d="M100 100 L44 112 A58 58 0 0 1 156 112 Z" fill="${NAVY}" opacity=".85" transform="rotate(180 100 100)"/>` + gear(76, 88, 12, 10) + `<rect x="112" y="70" width="34" height="22" rx="4" fill="#5b7aa6" stroke="${NAVY}" stroke-width="1.5"/>` + bolt(132, 96, 0.9) + `<circle cx="100" cy="100" r="6" fill="${GOLD}"/>`,
    springdrive: () => caseRing + spring(72, 92) + gear(118, 82, 14, 10) + `<circle cx="118" cy="132" r="18" fill="none" stroke="${GOLD}" stroke-width="4"/><circle cx="118" cy="132" r="5" fill="${NAVY}"/><rect x="58" y="128" width="30" height="16" rx="3" fill="${NAVY}"/><path d="M88 136 h12" stroke="${GOLD}" stroke-width="2"/><path d="M62 58 C 90 40, 130 40, 150 60" fill="none" stroke="${NAVY}" stroke-width="3" stroke-dasharray="1 0" marker-end="url(#ar)"/>`,
    radio: () => caseRing + hands + `<path d="M150 40 a18 18 0 0 1 0 26 M160 32 a30 30 0 0 1 0 42 M170 24 a42 42 0 0 1 0 58" fill="none" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`,
    gps: () => caseRing + hands + `<g transform="translate(140 30) rotate(30)"><rect x="-6" y="-6" width="12" height="12" fill="${NAVY}"/><rect x="-26" y="-4" width="16" height="8" fill="#5b7aa6"/><rect x="10" y="-4" width="16" height="8" fill="#5b7aa6"/></g><path d="M130 48 L112 74" stroke="${GOLD}" stroke-width="2" stroke-dasharray="4 4"/>`,
    smart: () => `<rect x="52" y="30" width="96" height="140" rx="26" fill="${NAVY}"/><rect x="62" y="44" width="76" height="112" rx="16" fill="#1d4a86"/><text x="100" y="98" font-size="26" fill="#fff" text-anchor="middle" font-family="sans-serif" font-weight="700">10:09</text><path d="M76 122 h12 l6 -10 l8 20 l6 -10 h16" fill="none" stroke="${GOLD}" stroke-width="3" stroke-linejoin="round"/><rect x="148" y="80" width="8" height="22" rx="3" fill="${NAVY}"/>`,
    complication: () => caseRing + `<circle cx="100" cy="66" r="18" fill="#fff" stroke="${LINE}" stroke-width="1.5"/><circle cx="68" cy="112" r="18" fill="#fff" stroke="${LINE}" stroke-width="1.5"/><circle cx="132" cy="112" r="18" fill="#fff" stroke="${LINE}" stroke-width="1.5"/><line x1="100" y1="66" x2="100" y2="54" stroke="${NAVY}" stroke-width="2"/><line x1="68" y1="112" x2="78" y2="106" stroke="${NAVY}" stroke-width="2"/><line x1="132" y1="112" x2="126" y2="102" stroke="${NAVY}" stroke-width="2"/>` + hands + `<rect x="186" y="62" width="9" height="12" rx="2" fill="${NAVY}"/><rect x="186" y="126" width="9" height="12" rx="2" fill="${NAVY}"/>`
  };
  window.UI = window.UI || {};
  window.UI.mechArt = function (key, opts = {}) {
    const f = ART[key] || ART.mechanical;
    return `<svg class="mech-art" viewBox="0 0 210 200" role="img" aria-label="${opts.label || 'Mechanism diagram'}"><defs><marker id="ar" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${GOLD}"/></marker></defs>${f()}</svg>`;
  };
  window.UI.MECH_DIAGRAMS = Object.keys(ART);
})();
