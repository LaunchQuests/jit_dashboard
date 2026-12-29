/* Download / install page: Android one-tap install, iPhone guided steps, desktop install */
(function () {
  const { ic, esc } = UI;
  const APPS = {
    store: { name: 'Store App', sub: 'Product training for showroom teams', path: '/' },
    management: { name: 'Management Dashboard', sub: 'Store-wise reports and progress', path: '/management' },
    admin: { name: 'Admin Dashboard', sub: 'Manage stores, content and access', path: '/admin' }
  };
  const app = window.INSTALL_APP;
  const A = APPS[app];
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const isSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIP = /^\d{1,3}(\.\d{1,3}){3}$/.test(location.hostname);
  const secureUrl = location.protocol === 'https:' ? location.href : (isIP ? `https://${location.hostname.replace(/\./g, '-')}.sslip.io${location.pathname}${location.search}` : location.href.replace(/^http:/, 'https:'));
  const device = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';
  let deferred = null;

  const appUrl = location.origin + A.path;
  const step = (n, title, body) => `<li><span class="n">${n}</span><div><b>${title}</b>${body ? `<p>${body}</p>` : ''}</div></li>`;

  function render() {
    const needHttps = !window.isSecureContext;
    document.getElementById('root').innerHTML = `
    <main class="inst">
      <header class="inst-hero">
        <a href="${A.path}" class="inst-back">${ic('left')} Back to login</a>
        ${UI.logo('lg')}
        <h1>Training Hub</h1>
        <p class="tag">KNOW MORE. SELL BETTER.</p>
        <div class="inst-apps" role="tablist">${Object.entries(APPS).map(([k, v]) => `<a href="?app=${k}" class="${k === app ? 'on' : ''}" role="tab">${esc(v.name)}</a>`).join('')}</div>
      </header>
      <section class="inst-body">
        ${standalone ? `<div class="inst-note ok">${ic('checkc')} You're already using the installed app.</div>` : ''}
        ${needHttps ? `<div class="inst-note warn">${ic('alert')}<div><b>Open the secure link to install</b><p>Phones only install apps from a secure (https) address. Open:</p><a href="${esc(secureUrl)}" class="inst-link">${esc(secureUrl)}</a><button class="btn sm ghost" id="copy">${ic('link')} Copy link</button></div></div>` : ''}
        <h2>Download the ${esc(A.name)}</h2>
        <p class="muted">${esc(A.sub)}. Free, no app store needed, and it updates automatically.</p>
        <div class="inst-grid">
          <article class="inst-card ${device === 'android' ? 'mine' : ''}" id="android">
            <div class="inst-os"><svg viewBox="0 0 24 24" class="i os"><path fill="currentColor" stroke="none" d="M17.6 9.48l1.84-3.18a.38.38 0 0 0-.66-.38l-1.87 3.23a11.4 11.4 0 0 0-9.82 0L5.22 5.92a.38.38 0 0 0-.66.38L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg><div><b>Android</b><small>Phones &amp; tablets · Chrome</small></div>${device === 'android' ? '<span class="badge viewed">Your device</span>' : ''}</div>
            <button class="btn lg" id="and-btn">${ic('download')} Install on Android</button>
            <p class="inst-status" id="and-status"></p>
            <ol class="inst-steps">${step(1, 'Tap “Install on Android”', 'Then tap <b>Install</b> in the pop-up.')}${step(2, 'No pop-up?', 'Tap the <b>⋮</b> menu in Chrome → <b>Install app</b> (or <b>Add to Home screen</b>).')}${step(3, 'Open from your home screen', 'The JIT Training icon opens full-screen like any app.')}</ol>
          </article>
          <article class="inst-card ${device === 'ios' ? 'mine' : ''}" id="ios">
            <div class="inst-os"><svg viewBox="0 0 24 24" class="i os"><path fill="currentColor" stroke="none" d="M16.37 12.6c-.02-2.3 1.88-3.4 1.97-3.46a4.24 4.24 0 0 0-3.34-1.8c-1.42-.15-2.77.83-3.5.83-.72 0-1.83-.81-3.01-.79a4.47 4.47 0 0 0-3.78 2.29c-1.61 2.8-.41 6.94 1.16 9.21.77 1.11 1.68 2.36 2.88 2.31 1.16-.05 1.6-.75 3-.75s1.79.75 3.01.73c1.25-.02 2.04-1.13 2.8-2.25a9.9 9.9 0 0 0 1.27-2.6 4.03 4.03 0 0 1-2.46-3.72zM14.06 5.85A4.07 4.07 0 0 0 15 2.9a4.15 4.15 0 0 0-2.7 1.39 3.88 3.88 0 0 0-.96 2.84 3.43 3.43 0 0 0 2.72-1.28z"/></svg><div><b>iPhone &amp; iPad</b><small>Safari</small></div>${device === 'ios' ? '<span class="badge viewed">Your device</span>' : ''}</div>
            ${isIOS && !isSafari ? `<div class="inst-note warn small">${ic('alert')}<div>Open this page in <b>Safari</b> – other iPhone browsers can't install apps.</div></div>` : ''}
            <a class="btn lg" href="${A.path}" id="ios-btn">${ic('play')} Step 1: Open ${esc(A.name.replace(' Dashboard', ''))}</a>
            <ol class="inst-steps">${step(1, `Open the ${esc(A.name)}`, 'Use the button above (in Safari).')}${step(2, `Tap the Share button ${ic('upload')}`, 'At the bottom of Safari on iPhone, or the top on iPad.')}${step(3, 'Tap “Add to Home Screen”', 'Scroll down the share list if you don\'t see it.')}${step(4, 'Tap “Add”', 'The JIT Training icon appears on your home screen.')}</ol>
            <div class="ios-demo" aria-hidden="true"><div class="phone"><div class="bar"><span></span>${ic('upload')}<span></span></div><div class="sheet"><div class="row">${ic('link')} Copy</div><div class="row hl">${ic('plus')} Add to Home Screen</div><div class="row">${ic('book')} Add Bookmark</div></div></div></div>
          </article>
          <article class="inst-card ${device === 'desktop' ? 'mine' : ''}" id="desktop">
            <div class="inst-os">${ic('grid', 'os')}<div><b>Laptop / Desktop</b><small>Chrome or Edge</small></div>${device === 'desktop' ? '<span class="badge viewed">Your device</span>' : ''}</div>
            <button class="btn lg ghost" id="pc-btn">${ic('download')} Install on this computer</button>
            <p class="inst-status" id="pc-status"></p>
            <ol class="inst-steps">${step(1, 'Click “Install on this computer”', 'Or click the install icon at the right end of the address bar.')}${step(2, 'Share with stores', `Send this page link to store teams: <a href="${esc(secureUrl)}">${esc(secureUrl.replace(/^https?:\/\//, ''))}</a>`)}</ol>
          </article>
        </div>
        <p class="inst-foot">Need help? Contact your admin team.</p>
      </section>
    </main>`;
    const copy = document.getElementById('copy');
    if (copy) copy.onclick = async () => { try { await navigator.clipboard.writeText(secureUrl); UI.toast('Link copied'); } catch { prompt('Copy this link', secureUrl); } };
    document.getElementById('and-btn').onclick = () => tryInstall('and-status', 'android');
    document.getElementById('pc-btn').onclick = () => tryInstall('pc-status', 'desktop');
    const mine = document.getElementById(device);
    if (mine && innerWidth < 900) setTimeout(() => mine.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
  }

  async function tryInstall(statusId, target) {
    const st = document.getElementById(statusId);
    if (standalone) { st.textContent = 'The app is already installed and open.'; return; }
    if (deferred) {
      deferred.prompt();
      const r = await deferred.userChoice; deferred = null;
      st.innerHTML = r.outcome === 'accepted' ? `${ic('checkc')} Installed – find “JIT Training” on your ${target === 'android' ? 'home screen' : 'desktop / app list'}.` : 'Install cancelled. Tap the button again any time.';
      return;
    }
    if (!window.isSecureContext) { st.innerHTML = 'Open the secure <b>https://</b> link shown above, then tap this button again.'; return; }
    if (target === 'android' && !isAndroid) { st.textContent = 'Open this page on your Android phone or tablet in Chrome.'; return; }
    if (isIOS) { st.textContent = 'On iPhone/iPad, follow the Safari steps in the iPhone card.'; return; }
    st.innerHTML = target === 'android' ? 'Tap the <b>⋮</b> menu in Chrome → <b>Install app</b>.' : 'Click the install icon in the address bar, or the browser menu → <b>Install Just In Time Training Hub</b>.';
  }

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => UI.toast('App installed'));
  render();
})();
