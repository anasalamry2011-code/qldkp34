/* How every button and link feels: it sinks under the finger, springs back, and light spreads from the touch point; main (yellow) buttons also throw leaves.
   Works by listening on the page, so new buttons get it with no extra code. The light is drawn above the button, never inside it. Colours, hover and answer motions are in index.html under "buttons". */
(() => {
  const D = document, calm = matchMedia('(prefers-reduced-motion:reduce)'), off = () => calm.matches || D.querySelector('html.still,body.still'), LEAF = ['#35cf90', '#7ccf4a', '#ffc531', '#1fa35b', '#ff9b3d'];
  let held = null;
  const box = (r, css) => { const b = D.createElement('div'); b.className = 'fx'; b.setAttribute('aria-hidden', 'true'); b.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;${css}`; D.body.append(b); return b; };
  function light(el, r, x, y) {
    const c = getComputedStyle(el), solid = c.backgroundImage !== 'none' || c.boxShadow !== 'none' || !/, 0\)$|transparent/.test(c.backgroundColor); if (!solid) return;
    const b = box(r, `overflow:hidden;border-radius:${c.borderRadius};color:${c.color}`), s = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) * 2, i = b.appendChild(D.createElement('i')); i.style.cssText = `width:${s}px;height:${s}px;left:${x - s / 2}px;top:${y - s / 2}px`;
    i.animate([{ transform: 'scale(.08)', opacity: .3 }, { transform: 'scale(1)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = () => b.remove();
  }
  function leaves(x, y) {
    const b = box({ left: x, top: y, width: 0, height: 0 }, ''); let last;
    for (let k = 0; k < 12; k++) { const p = b.appendChild(D.createElement('b')), a = k / 12 * 6.283 + Math.random() * .4, d = 46 + Math.random() * 52, w = Math.random() * 360; p.style.background = LEAF[k % 5];
      last = p.animate([{ transform: `translate(0,0) rotate(${w}deg) scale(.3)`, opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 14}px) rotate(${w + 160}deg) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d + 26}px) rotate(${w + 280}deg) scale(.6)`, opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.15,.8,.4,1)', fill: 'forwards' }); }
    last.onfinish = () => b.remove();
  }
  const find = e => { const el = e.target.closest && e.target.closest('button,a[href],summary'); return el && !el.disabled && !off() && el.animate ? el : null; };
  /* large cards sink less than small buttons, so both feel the same */
  const depth = r => 1 - Math.min(.1, 9 / Math.max(r.width, r.height, 1));
  const let_go = spring => { if (!held) return; const { el, a, d } = held; held = null; a.cancel(); if (el.isConnected) el.animate(spring ? [{ scale: d }, { scale: 1 + (1 - d) * .8 }, { scale: 1 - (1 - d) * .25 }, { scale: 1 }] : [{ scale: d }, { scale: 1 }], { duration: spring ? 380 : 140, easing: 'ease-out' }); };
  addEventListener('pointerdown', e => { let_go(false); const el = e.button ? null : find(e); if (!el) return; const r = el.getBoundingClientRect(), d = depth(r); held = { el, d, a: el.animate([{ scale: 1 }, { scale: d }], { duration: 90, easing: 'ease-out', fill: 'forwards' }) }; }, { passive: true, capture: true });
  addEventListener('pointerup', () => let_go(true), { passive: true, capture: true });
  addEventListener('pointercancel', () => let_go(false), { passive: true, capture: true });
  addEventListener('click', e => { const el = find(e); if (!el) return; const r = el.getBoundingClientRect(), key = !e.detail, x = key ? r.width / 2 : e.clientX - r.left, y = key ? r.height / 2 : e.clientY - r.top; light(el, r, x, y); if (el.matches('.btn.sun,#igo')) leaves(r.left + x, r.top + y); }, { passive: true, capture: true });
})();
