/* Just In Time Training Hub – shared front-end core */
(function () {
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    cap: '<path d="M22 9 12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c3 2.7 9 2.7 12 0v-4.5"/><path d="M22 9v6"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    chart: '<line x1="6" y1="20" x2="6" y2="13"/><line x1="12" y1="20" x2="12" y2="6"/><line x1="18" y1="20" x2="18" y2="10"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    search: '<circle cx="11" cy="11" r="7.5"/><line x1="21" y1="21" x2="16.5" y2="16.5"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    right: '<polyline points="9 18 15 12 9 6"/>',
    down: '<polyline points="6 9 12 15 18 9"/>',
    left: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2"/><line x1="1" y1="1" x2="23" y2="23"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19 5a10 10 0 0 1 0 14M15.5 8.5a5 5 0 0 1 0 7"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    full: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M16 21h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
    gem: '<polygon points="6 3 18 3 22 9 12 22 2 9 6 3"/><path d="M2 9h20M12 22 8 9l4-6 4 6-4 13"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    droplet: '<path d="M12 2.7 17.7 8.4a8 8 0 1 1-11.3 0z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkc: '<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><polyline points="22 4 12 14 9 11"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    store: '<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8"/><path d="M10 21v-5h4v5"/>',
    clip: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><polyline points="9 14 11 16 15 12"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    watch: '<circle cx="12" cy="12" r="6"/><polyline points="12 9.5 12 12 13.5 13.5"/><path d="m16.1 7.7-.8-4.1a2 2 0 0 0-2-1.6h-2.6a2 2 0 0 0-2 1.6l-.8 4.1M7.9 16.3l.8 4.1a2 2 0 0 0 2 1.6h2.6a2 2 0 0 0 2-1.6l.8-4.1"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    star: '<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    ring: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    palette: '<circle cx="12" cy="12" r="10"/><circle cx="8" cy="9.5" r="1.3"/><circle cx="12" cy="7" r="1.3"/><circle cx="16" cy="9.5" r="1.3"/><path d="M12 22a3 3 0 0 1 0-6h2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    box: '<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><polyline points="3.3 7 12 12 20.7 7"/><line x1="12" y1="22" x2="12" y2="12"/>',
    trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    settings: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    video: '<rect x="2" y="5" width="15" height="14" rx="2"/><polygon points="22 7 17 12 22 17 22 7"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2.1-9.4L23 10"/>',
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    shieldk: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    swap: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
    userx: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="17" y1="8" x2="22" y2="13"/><line x1="22" y1="8" x2="17" y2="13"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/>',
    wifioff: '<line x1="1" y1="1" x2="23" y2="23"/><path d="M16.7 11.1A11 11 0 0 1 19 12.6"/><path d="M5 12.6a11 11 0 0 1 5.2-2.5"/><path d="M10.7 5.1A16 16 0 0 1 22.6 9"/><path d="M1.4 9a16 16 0 0 1 4.4-2.7"/><path d="M8.5 16.1a5 5 0 0 1 7 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
    map: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>'
  };
  const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.help}</svg>`;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- color utils ----------
  function hexToRgb(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(h, to, t) { const a = hexToRgb(h), b = hexToRgb(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
  function isLight(h) { const [r, g, b] = hexToRgb(h); return (r * 299 + g * 587 + b * 114) / 1000 > 150; }

  // ---------- procedural watch art ----------
  const CASES = { steel: ['#f6f8fa', '#bcc4cd', '#7a8591'], gold: ['#fbe9bb', '#d4a94f', '#8a6420'], rose: ['#f9dccb', '#d49c7e', '#8f563c'], black: ['#666d77', '#2b2f35', '#0f1114'] };
  const STRAPS = { 'leather-black': '#1c1c1e', 'leather-brown': '#7a4a2a', rubber: '#16171a', 'leather-blue': '#1f3358' };
  let wid = 0;
  function watchSVG(look = {}, brand = '') {
    const id = 'w' + (++wid);
    const cs = CASES[look.case] || CASES.steel;
    const dial = look.dial || '#1a1a1a';
    const light = isLight(dial);
    const mk = light ? '#2a2e35' : '#eef1f5';
    const bezel = look.bezel || '';
    const strap = look.strap || 'leather-black';
    const R = bezel ? 46 : 52;
    const cx = 100, cy = 150;
    const pt = (a, r) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
    let s = `<svg viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(brand)} watch"><defs>
<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cs[0]}"/><stop offset=".5" stop-color="${cs[1]}"/><stop offset="1" stop-color="${cs[2]}"/></linearGradient>
<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${cs[2]}"/><stop offset=".3" stop-color="${cs[0]}"/><stop offset=".55" stop-color="${cs[1]}"/><stop offset=".8" stop-color="${cs[0]}"/><stop offset="1" stop-color="${cs[2]}"/></linearGradient>
<radialGradient id="${id}d" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="${mix(dial, '#ffffff', light ? .35 : .22)}"/><stop offset=".55" stop-color="${dial}"/><stop offset="1" stop-color="${mix(dial, '#000000', .45)}"/></radialGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(STRAPS[strap] || '#222', '#000', .35)}"/><stop offset=".5" stop-color="${mix(STRAPS[strap] || '#222', '#fff', .08)}"/><stop offset="1" stop-color="${mix(STRAPS[strap] || '#222', '#000', .35)}"/></linearGradient>
</defs>`;
    // straps
    const top = 'M70 0 L130 0 L134 100 L66 100 Z', bot = 'M66 200 L134 200 L130 300 L70 300 Z';
    if (strap === 'bracelet') {
      s += `<path d="${top}" fill="url(#${id}b)"/><path d="${bot}" fill="url(#${id}b)"/>`;
      for (let y = 8; y < 100; y += 15) s += `<line x1="${68 + y * .04}" y1="${y}" x2="${132 - y * .04}" y2="${y}" stroke="${cs[2]}" stroke-opacity=".55" stroke-width="1.2"/>`;
      for (let y = 210; y < 300; y += 15) s += `<line x1="${66 + (y - 200) * .04}" y1="${y}" x2="${134 - (y - 200) * .04}" y2="${y}" stroke="${cs[2]}" stroke-opacity=".55" stroke-width="1.2"/>`;
      s += `<line x1="88" y1="0" x2="87" y2="100" stroke="${cs[2]}" stroke-opacity=".4"/><line x1="112" y1="0" x2="113" y2="100" stroke="${cs[2]}" stroke-opacity=".4"/><line x1="87" y1="200" x2="88" y2="300" stroke="${cs[2]}" stroke-opacity=".4"/><line x1="113" y1="200" x2="112" y2="300" stroke="${cs[2]}" stroke-opacity=".4"/>`;
    } else {
      s += `<path d="${top}" fill="url(#${id}s)"/><path d="${bot}" fill="url(#${id}s)"/>`;
      if (strap !== 'rubber') s += `<path d="M75 0 L72 96 M125 0 L128 96 M72 204 L75 300 M128 204 L125 300" stroke="${mix(STRAPS[strap], '#fff', .35)}" stroke-width=".9" stroke-dasharray="3 3" fill="none"/>`;
      else s += `<path d="M84 10 L116 10 M84 40 L116 40 M84 70 L116 70 M84 230 L116 230 M84 260 L116 260" stroke="#000" stroke-opacity=".5" stroke-width="3"/>`;
      if (strap !== 'rubber') s += `<rect x="82" y="262" width="36" height="5" rx="2" fill="${cs[1]}" opacity=".0"/>`;
    }
    // lugs
    s += `<path d="M62 104 L74 82 L82 84 L76 110 Z M138 104 L126 82 L118 84 L124 110 Z M62 196 L74 218 L82 216 L76 190 Z M138 196 L126 218 L118 216 L124 190 Z" fill="url(#${id}c)"/>`;
    // crown & pushers
    s += `<rect x="160" y="141" width="12" height="18" rx="3" fill="url(#${id}c)" stroke="${cs[2]}" stroke-width=".8"/>`;
    if (look.chrono) s += `<rect x="150" y="104" width="10" height="13" rx="2.5" fill="url(#${id}c)" transform="rotate(40 155 110)"/><rect x="150" y="183" width="10" height="13" rx="2.5" fill="url(#${id}c)" transform="rotate(-40 155 190)"/>`;
    // case
    s += `<circle cx="${cx}" cy="${cy}" r="64" fill="url(#${id}c)"/><circle cx="${cx}" cy="${cy}" r="59" fill="none" stroke="${cs[2]}" stroke-opacity=".6" stroke-width="1"/>`;
    // bezel
    if (bezel) {
      const outer = 58, inner = 46;
      const half = (top) => `M${cx - outer} ${cy} A${outer} ${outer} 0 0 ${top ? 1 : 0} ${cx + outer} ${cy} L${cx + inner} ${cy} A${inner} ${inner} 0 0 ${top ? 0 : 1} ${cx - inner} ${cy} Z`;
      const [c1, c2] = bezel === 'pepsi' ? ['#213f8f', '#b3262f'] : bezel === 'blue' ? ['#1d3a7a', '#1d3a7a'] : bezel === 'gold' ? ['#b48a3a', '#b48a3a'] : ['#151617', '#151617'];
      s += `<path d="${half(true)}" fill="${c1}"/><path d="${half(false)}" fill="${c2}"/>`;
      for (let a = 0; a < 360; a += 30) { const [x1, y1] = pt(a, 55), [x2, y2] = pt(a, a % 90 === 0 ? 49 : 51); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="${a === 0 ? 3 : 1.6}" stroke-opacity=".9"/>`; }
      s += `<circle cx="${cx}" cy="${cy}" r="${inner}" fill="none" stroke="${cs[2]}" stroke-width="1.2"/>`;
    } else {
      s += `<circle cx="${cx}" cy="${cy}" r="56" fill="${mix(cs[1], '#000', .1)}"/>`;
    }
    // dial
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#${id}d)"/>`;
    for (let a = 0; a < 360; a += 6) {
      const major = a % 30 === 0;
      if (!major) { if (R > 47) { const [x1, y1] = pt(a, R - 2), [x2, y2] = pt(a, R - 4.5); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${mk}" stroke-opacity=".55" stroke-width=".7"/>`; } continue; }
      if (a === 90 && !look.chrono) continue;
      const big = a % 90 === 0;
      const [x1, y1] = pt(a, R - 3), [x2, y2] = pt(a, R - (big ? 13 : 10));
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${mk}" stroke-width="${big ? 3.6 : 2.4}" stroke-linecap="round"/>`;
    }
    if (!look.chrono) { const [x] = pt(90, R - 13); s += `<rect x="${x - 4}" y="${cy - 5}" width="11" height="10" rx="1" fill="#f5f5f2" stroke="${mix(dial, '#000', .3)}" stroke-width=".6"/><text x="${x + 1.5}" y="${cy + 2.8}" font-size="7" font-family="Arial" font-weight="700" fill="#111" text-anchor="middle">${new Date().getDate()}</text>`; }
    if (look.chrono) {
      [[cx - R * .45, cy], [cx + R * .45, cy], [cx, cy + R * .45]].forEach(([x, y], i) => {
        s += `<circle cx="${x}" cy="${y}" r="${R * .2}" fill="${mix(dial, light ? '#000' : '#fff', .12)}" stroke="${mk}" stroke-opacity=".5" stroke-width=".8"/><line x1="${x}" y1="${y}" x2="${x + (i - 1) * 3}" y2="${y - R * .16}" stroke="${mk}" stroke-width="1.2"/>`;
      });
    }
    if (brand) s += `<text x="${cx}" y="${cy - R * .42}" font-size="${Math.min(8, 52 / Math.max(4, brand.length))}" font-family="Georgia, serif" font-weight="700" letter-spacing="1.2" fill="${mk}" text-anchor="middle">${esc(brand.toUpperCase())}</text>`;
    // hands 10:10:35
    const hand = (a, len, w, col, tail = 8) => { const [x, y] = pt(a, len), [tx, ty] = pt(a + 180, tail); return `<line x1="${tx}" y1="${ty}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; };
    s += hand(305, R * .52, 4.2, mk) + hand(60, R * .8, 3, mk) + hand(210, R * .86, 1.2, look.second || '#e2492f', 12);
    s += `<circle cx="${cx}" cy="${cy}" r="3.2" fill="${mk}"/><circle cx="${cx}" cy="${cy}" r="1.4" fill="${look.second || '#e2492f'}"/>`;
    // glass reflection
    s += `<path d="M${cx - R * .8} ${cy - R * .2} A${R} ${R} 0 0 1 ${cx + R * .25} ${cy - R * .85} A${R * 1.1} ${R * 1.1} 0 0 0 ${cx - R * .8} ${cy - R * .2} Z" fill="#fff" opacity=".1"/>`;
    s += '</svg>';
    return s;
  }
  function watchArt(item, brandName) {
    if (item && item.imageFileId) return `<div class="watch-art"><img src="/api/files/${esc(item.imageFileId)}" alt="${esc(item.name || brandName || '')}" loading="lazy"></div>`;
    if (item && item.imageUrl) return `<div class="watch-art photo"><img src="${esc(item.imageUrl)}" alt="${esc((brandName ? brandName + ' ' : '') + (item.name || ''))}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('noimg');this.remove()"></div>`;
    return `<div class="watch-art">${watchSVG((item && item.look) || item || {}, brandName || '')}</div>`;
  }

  // ---------- API ----------
  let onUnauthorized = () => {};
  async function api(path, opts = {}) {
    let res;
    try {
      res = await fetch('/api/' + path, {
        method: opts.method || (opts.body ? 'POST' : 'GET'),
        headers: { 'X-Portal': window.PORTAL, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        credentials: 'same-origin'
      });
    } catch (e) {
      // no connection: callers can queue the action and retry when back online
      throw Object.assign(new Error('No internet connection. Please check the network and try again.'), { offline: true });
    }
    let data = null;
    try { data = await res.json(); } catch { /* empty */ }
    if (res.status === 401 && !opts.noAuthRedirect) onUnauthorized();
    if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ')');
    return data;
  }
  function uploadFile(file, onProgress) {
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open('PUT', '/api/files');
      x.setRequestHeader('X-Portal', window.PORTAL);
      x.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
      x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch { /* */ } x.status < 300 ? resolve(d) : reject(new Error(d.error || 'Upload failed')); };
      x.onerror = () => reject(new Error('Upload failed – check your connection'));
      x.send(file);
    });
  }

  // ---------- UI ----------
  function toast(msg, type = 'ok') {
    let host = document.querySelector('.toasts');
    if (!host) { host = document.createElement('div'); host.className = 'toasts'; host.setAttribute('role', 'status'); document.body.appendChild(host); }
    const t = document.createElement('div');
    t.className = 'toast ' + (type === 'error' ? 'error' : '');
    t.innerHTML = ic(type === 'error' ? 'alert' : 'checkc') + '<span>' + esc(msg) + '</span>';
    host.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 3200);
  }
  function modal({ title, body, foot, size = '', onMount, onClose }) {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-h"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="Close">${ic('x')}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
    const prev = document.activeElement;
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); onClose && onClose(); prev && prev.focus && prev.focus(); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    ov.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
    document.addEventListener('keydown', onKey);
    document.body.appendChild(ov);
    const m = { el: ov.querySelector('.modal'), close, q: s => ov.querySelector(s), qa: s => [...ov.querySelectorAll(s)] };
    onMount && onMount(m);
    const f = ov.querySelector('input:not([type=hidden]),select,textarea');
    (f || ov.querySelector('[data-close]')).focus();
    return m;
  }
  function confirmBox(message, { title = 'Please confirm', ok = 'Confirm', danger = false } = {}) {
    return new Promise(resolve => {
      let done = false;
      const m = modal({
        title, body: `<p style="color:var(--text-2)">${esc(message)}</p>`,
        foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${esc(ok)}</button>`,
        onClose: () => { if (!done) resolve(false); }
      });
      m.q('[data-ok]').addEventListener('click', () => { done = true; m.close(); resolve(true); });
    });
  }

  // ---------- formatting ----------
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const pad = n => String(n).padStart(2, '0');
  function time12(d) { let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return pad(h) + ':' + pad(d.getMinutes()) + ' ' + ap; }
  function fmtDate(iso, withTime = true) {
    if (!iso) return '';
    const d = new Date(iso), now = new Date();
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((today - day) / 864e5);
    const t = withTime ? ', ' + time12(d) : '';
    if (diff === 0) return 'Today' + t;
    if (diff === 1) return 'Yesterday' + t;
    return pad(d.getDate()) + ' ' + MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear() + t;
  }
  function monthLabel(m) { if (!m) return ''; const [y, mo] = m.split('-'); return MONTHS[Number(mo) - 1] + ' ' + y; }
  function monthShort(m) { const [y, mo] = m.split('-'); return MONTHS[Number(mo) - 1].slice(0, 3) + ' ' + y.slice(2); }
  function curMonth(offset = 0) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  const inr = n => (n || n === 0) ? '₹' + Number(n).toLocaleString('en-IN') : '';
  const fileSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const scoreCls = s => s >= 85 ? 'good' : s >= 70 ? 'mid' : 'low';
  const initials = n => String(n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'; }

  // ---------- router ----------
  function router(render) {
    const go = () => { const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent); render(parts); };
    window.addEventListener('hashchange', go);
    return go;
  }

  // ---------- video helpers ----------
  function youTubeId(url) { const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/.exec(url || ''); return m ? m[1] : null; }
  function vimeoId(url) { const m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url || ''); return m ? m[1] : null; }

  // ---------- shared report viewer (management + admin) ----------
  function reportViewer(r, store, file, { onOpen, onDelete, onRestore } = {}) {
    const isM = r.type === 'mystery';
    const secs = r.sections && Object.keys(r.sections).length ? `<h4 style="margin:18px 0 10px">Section scores</h4><div class="sec-scores">${Object.entries(r.sections).map(([k, v]) => `<div class="s"><span>${esc(k)}</span><b class="score ${scoreCls(v)}" style="text-align:right">${v}%</b><div class="progress"><i style="width:${v}%;background:${v >= 85 ? 'var(--green)' : v >= 70 ? 'var(--orange)' : 'var(--red)'}"></i></div></div>`).join('')}</div>` : '';
    const fileHtml = file ? `<div style="margin-top:20px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap"><b>${ic('file')} ${esc(file.name)}</b><span style="display:flex;gap:8px"><a class="btn sm ghost" href="/api/files/${file.id}" target="_blank" rel="noopener">${ic('external')} Open</a><a class="btn sm" href="/api/files/${file.id}?download=1">${ic('download')} Download</a></span></div>
      ${/pdf|image/.test(file.mime) ? (file.mime.includes('pdf') ? `<iframe class="pdf-frame" src="/api/files/${file.id}" title="Report file"></iframe>` : `<img src="/api/files/${file.id}" alt="Report" style="border-radius:10px;border:1px solid var(--line)">`) : '<p class="muted">Preview not available for this file type – use Open or Download.</p>'}
    </div>` : '<p class="muted" style="margin-top:16px">No file attached to this report.</p>';
    const photos = (r.photos || []).length ? `<h4 style="margin:18px 0 8px">Photos (${r.photos.length})</h4><div class="rep-photos">${r.photos.map(id => `<a href="/api/files/${esc(id)}" target="_blank" rel="noopener"><img src="/api/files/${esc(id)}" alt="Mystery shopping photo" loading="lazy"></a>`).join('')}</div>` : '';
    const del = r.deletedAt ? `<div class="fb-note warn" style="margin-bottom:14px">${ic('trash')}<span><b>Deleted</b> ${fmtDate(r.deletedAt)} by ${esc(r.deletedByName || '')} – “${esc(r.deleteReason || '')}”. This report is hidden from all reports, exports and analytics.</span></div>` : '';
    const foot = onDelete || onRestore ? `${onDelete && !r.deletedAt ? `<button class="btn danger" id="rdel">${ic('trash')} Delete Report</button>` : ''}${onRestore && r.deletedAt ? `<button class="btn" id="rres">${ic('refresh')} Restore report</button>` : ''}<button class="btn ghost" data-close>Close</button>` : '';
    const mm = modal({
      title: r.title + (r.refId ? ' · ' + r.refId : ''), size: 'wide', foot,
      body: `${del}<div class="kv">${r.refId ? `<div><small>Reference ID</small><b>${esc(r.refId)}</b></div>` : ''}<div><small>Store</small><b>${esc(store ? store.name : '—')}</b></div><div><small>Month</small><b>${monthLabel(r.month)}</b></div><div><small>Type</small><b>${isM ? 'Mystery Shopping' : 'In-Store Training'}</b></div><div><small>${isM ? 'Overall score' : 'Assessment'}</small><b class="score ${r.score != null && r.score !== '' ? scoreCls(r.score) : ''}">${r.score != null && r.score !== '' ? r.score + '%' : '—'}</b></div>
      ${isM && r.visitDate ? `<div><small>Visit date</small><b>${fmtDate(r.visitDate, false)}${r.visitTime ? ' · ' + esc(r.visitTime) : ''}</b></div>` : ''}${isM && r.shopperName ? `<div><small>Mystery shopper</small><b>${esc(r.shopperName)}</b></div>` : ''}${isM && r.staffName ? `<div><small>Staff attended</small><b>${esc(r.staffName)}</b></div>` : ''}${isM && r.duration ? `<div><small>Visit duration</small><b>${esc(r.duration)} min</b></div>` : ''}
      ${!isM && r.trainer ? `<div><small>Trainer</small><b>${esc(r.trainer)}</b></div><div><small>Attendees</small><b>${esc(r.attendees || '—')}</b></div>` : ''}<div><small>Uploaded</small><b>${fmtDate(r.createdAt)}</b></div><div><small>By</small><b>${esc(r.uploadedBy || '—')}</b></div></div>
      ${r.notes ? `<h4 style="margin:18px 0 6px">Observations</h4><p class="rep-extra">${esc(r.notes)}</p>` : ''}${r.strengths ? `<h4 style="margin:18px 0 6px">Strengths</h4><p class="rep-extra">${esc(r.strengths)}</p>` : ''}${r.improvements ? `<h4 style="margin:18px 0 6px">Areas of improvement</h4><p class="rep-extra">${esc(r.improvements)}</p>` : ''}${secs}${photos}${r.source === 'link' && !file ? '' : fileHtml}`
    });
    const dbtn = mm.q('#rdel'); if (dbtn) dbtn.onclick = () => onDelete(r, mm);
    const rbtn = mm.q('#rres'); if (rbtn) rbtn.onclick = () => onRestore(r, mm);
    onOpen && onOpen();
    return mm;
  }

  function barChart(rows) {
    // rows: [{label, a, b}] values 0..100
    if (!rows.length) return '<div class="empty">No scores yet</div>';
    return `<div class="bars">${rows.map(r => `<div class="b" title="${esc(r.label)}"><em>${r.a ?? '–'}</em><div style="display:flex;gap:3px;width:100%;justify-content:center;align-items:flex-end;height:100%"><i style="height:${r.a || 0}%"></i><i class="m" style="height:${r.b || 0}%"></i></div><span>${esc(r.label)}</span></div>`).join('')}</div>`;
  }

  // Brand logo (uploaded in Admin → Settings; placeholder until then)
  const logo = (cls = '') => `<span class="brand-chip ${cls}"><img class="wm" src="/brand/logo" alt="Just In Time">${cls === 'inside' ? '<img class="mk" src="/brand/mark.png" alt="" aria-hidden="true">' : ''}</span>`;
  window.UI = { logo, ic, esc, watchSVG, watchArt, api, uploadFile, toast, modal, confirmBox, fmtDate, monthLabel, monthShort, curMonth, inr, fileSize, scoreCls, initials, greeting, router, youTubeId, vimeoId, reportViewer, barChart, MONTHS, setUnauthorized: f => { onUnauthorized = f; }, mix, isLight };
})();

/* ---------- PWA: service worker + "Install app" banner ---------- */
(function () {
  const { ic } = UI;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
  if (standalone()) { document.documentElement.classList.add('is-app'); return; }
  if (window.PORTAL === 'install') return; // the install page has its own buttons
  const KEY = 'jit_install_dismissed_' + window.PORTAL;
  const dismissed = () => Number(localStorage.getItem(KEY) || 0) > Date.now();
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = isIOS || /Android/.test(ua);
  let deferred = null;

  function banner(text, action) {
    if (dismissed() || document.querySelector('.install-bar')) return;
    const el = document.createElement('div');
    el.className = 'install-bar';
    el.setAttribute('role', 'dialog');
    el.innerHTML = `<img src="/icons/icon-192.png" alt=""><div class="grow"><b>Install Just In Time Training Hub</b><small>${text}</small></div>${action ? '<button class="btn sm" data-i>Install</button>' : ''}<button class="icon-btn" data-x aria-label="Dismiss">${ic('x')}</button>`;
    document.body.appendChild(el);
    el.querySelector('[data-x]').onclick = () => { localStorage.setItem(KEY, Date.now() + 7 * 864e5); el.remove(); };
    if (action) el.querySelector('[data-i]').onclick = action;
    window.addEventListener('appinstalled', () => el.remove());
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    banner('Add it to your home screen for quick, full-screen access.', async () => {
      deferred.prompt();
      const r = await deferred.userChoice; deferred = null;
      document.querySelector('.install-bar')?.remove();
      if (r.outcome === 'accepted') UI.toast('App installed – open it from your home screen');
    });
  });
  window.addEventListener('load', () => setTimeout(() => {
    if (deferred || !isMobile) return;
    if (isIOS) banner(`Tap ${ic('upload')} <b>Share</b>, then <b>Add to Home Screen</b>.`);
    else if (!window.isSecureContext) banner('To install as an app, open the secure <b>https://</b> link shared by your admin.');
  }, 2500));
})();
