/* Installable app: registers the service worker and shows the install button on the "more" page. */
(function () {
  let ask = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function draw() {
    const box = document.getElementById('pwa');
    if (!box) return;
    if (standalone() || !(ask || ios)) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="set" style="margin-top:16px"><div><span>ثبّت بيئتي على جهازك<small>' +
      (ask ? 'يفتح كتطبيق مستقل من شاشتك الرئيسية' : 'اضغط زر المشاركة في المتصفح، ثم «إضافة إلى الشاشة الرئيسية»') +
      '</small></span>' + (ask ? '<button class="btn sm sun" id="pwago">تثبيت</button>' : '') + '</div></div>';
    const b = document.getElementById('pwago');
    if (b) b.onclick = async () => {
      const p = ask; ask = null;
      try { await p.prompt(); await p.userChoice; } catch (e) {}
      draw();
    };
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; draw(); });
  addEventListener('appinstalled', () => { ask = null; draw(); });
  window.PWA = { draw };

  /* the phone's status bar follows the light or dark screen */
  const root = document.documentElement, tc = document.querySelector('meta[name=theme-color]');
  const tint = () => { if (tc) tc.content = root.dataset.mode === 'dark' ? '#0B1410' : '#EFF6EA'; };
  tint();
  new MutationObserver(tint).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

  if ('serviceWorker' in navigator && window.top === window) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
  }
})();
