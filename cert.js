/* The certificate for finishing the whole course, drawn on a canvas (A4 landscape, 1754 x 1240 units).
   window.CERT = { load(), draw(canvas, { name, avg, points, date, units: [{ img, t }], sample }) } */
window.CERT = (() => {
  const W = 1754, H = 1240, Z = 1.6, G1 = '#0b4d37', G2 = '#0e6a4a', INK = '#1d3a2e', R = '"Aref Ruqaa","Baloo Bhaijaan 2",Tahoma,serif', B = '"IBM Plex Sans Arabic",Tahoma,sans-serif', P2 = Math.PI * 2;
  let ready = null;
  const load = () => ready || (ready = (async () => { const f = new FontFace('Aref Ruqaa', 'url(fonts/aref-ruqaa-700.woff2)', { weight: '700' }); try { await f.load(); document.fonts.add(f); } catch (e) { ready = null; } })());
  const pics = {}, pic = u => pics[u] || (pics[u] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete pics[u]; r(null); }; i.src = u; }));
  async function draw(c, o) {
    const im = await Promise.all(o.units.map(u => pic(u.img))); c.width = W * Z; c.height = H * Z; const g = c.getContext('2d'); g.scale(Z, Z); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const gold = (x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1);[[0, '#a8741a'], [.22, '#e9c25a'], [.42, '#fff0b5'], [.6, '#d9a636'], [.8, '#f3d57c'], [1, '#9c6a14']].forEach(s => q.addColorStop(...s)); return q; };
    const text = (s, x, y, font, col, max) => { let [w, z, f] = font; do { g.font = `${w} ${z}px ${f}`; z -= 2; } while (max && g.measureText(s).width > max && z > 22); g.fillStyle = col; g.fillText(s, x, y); return g.measureText(s).width; };
    /* eight-pointed star made of two squares */
    const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * P2, q = i % 2 ? r * .765 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
    /* green frame filled with a star pattern */
    let q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, G1); q.addColorStop(.5, G2); q.addColorStop(1, G1); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(244,214,128,.3)'; g.lineWidth = 1.6; for (let y = 0; y <= H + 40; y += 62) for (let x = 0; x <= W + 40; x += 62.64) { star(x, y, 31); g.stroke(); star(x, y, 13); g.stroke(); }
    /* ivory sheet with notched corners */
    const sheet = (m, n) => { g.beginPath(); g.moveTo(m + n, m); g.lineTo(W - m - n, m); g.arc(W - m, m, n, Math.PI, Math.PI / 2, true); g.lineTo(W - m, H - m - n); g.arc(W - m, H - m, n, -Math.PI / 2, Math.PI, true); g.lineTo(m + n, H - m); g.arc(m, H - m, n, 0, -Math.PI / 2, true); g.lineTo(m, m + n); g.arc(m, m, n, Math.PI / 2, 0, true); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(0,20,12,.55)'; g.shadowBlur = 26 * Z; sheet(66, 62); q = g.createRadialGradient(W / 2, H * .42, 100, W / 2, H / 2, 1050); q.addColorStop(0, '#fffdf6'); q.addColorStop(.65, '#fbf5e3'); q.addColorStop(1, '#f1e4bf'); g.fillStyle = q; g.fill(); g.restore();
    sheet(66, 62); g.strokeStyle = gold(0, 0, W, H); g.lineWidth = 8; g.stroke(); sheet(84, 62); g.lineWidth = 2; g.stroke();
    g.save(); sheet(84, 62); g.clip(); g.globalAlpha = .07; g.strokeStyle = G2; g.lineWidth = 2; for (let k = 1; k < 9; k++) { star(W / 2, 620, k * 74); g.stroke(); } g.restore();
    [[66, 66], [W - 66, 66], [66, H - 66], [W - 66, H - 66]].forEach(([x, y]) => { star(x, y, 44); g.fillStyle = gold(x - 44, y - 44, x + 44, y + 44); g.fill(); star(x, y, 31); g.fillStyle = G1; g.fill(); star(x, y, 16); g.fillStyle = gold(x - 16, y - 16, x + 16, y + 16); g.fill(); });
    /* emblem: the site's leaf between two branches */
    const ex = W / 2, ey = 190; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + s * (.32 + i * .27), x = ex + Math.cos(a) * 88, y = ey + Math.sin(a) * 88; g.save(); g.translate(x, y); g.rotate(a + s * .95 + (i % 2 ? .5 : -.35) * s); g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(0, -11, 19, 0); g.quadraticCurveTo(0, 11, -17, 0); g.fillStyle = gold(-17, -8, 19, 8); g.fill(); g.restore(); }
    g.beginPath(); g.arc(ex, ey, 62, 0, P2); g.fillStyle = gold(ex - 62, ey - 62, ex + 62, ey + 62); g.fill(); g.beginPath(); g.arc(ex, ey, 55, 0, P2); q = g.createRadialGradient(ex - 15, ey - 20, 5, ex, ey, 60); q.addColorStop(0, '#15845d'); q.addColorStop(1, G1); g.fillStyle = q; g.fill();
    g.save(); g.translate(ex - 49, ey - 51); g.scale(2.95, 2.95); g.fillStyle = '#ffd457'; g.fill(new Path2D('M9 24C8 13 15 8 26 8c0 11-5 17-15 16')); g.strokeStyle = G1; g.lineWidth = 2.2; g.lineCap = 'round'; g.stroke(new Path2D('M8 27 19 15')); g.restore();
    /* words */
    text('شهادة إتمام', ex, 338, [700, 112, R], G1);
    text('مقرر علم البيئة · الصف الأول الثانوي', ex, 453, [600, 34, B], '#8a6212');
    const rule = (y, w) => { g.strokeStyle = gold(ex - w, y, ex + w, y); g.lineWidth = 2.5; g.beginPath(); g.moveTo(ex - w, y); g.lineTo(ex - 26, y); g.moveTo(ex + 26, y); g.lineTo(ex + w, y); g.stroke(); star(ex, y, 13); g.fillStyle = gold(ex - 13, y - 13, ex + 13, y + 13); g.fill(); };
    rule(500, 330); text('تُمنح هذه الشهادة إلى', ex, 538, [500, 34, B], INK);
    const deep = g.createLinearGradient(0, 590, 0, 700); deep.addColorStop(0, '#c48a1c'); deep.addColorStop(.5, '#9a6710'); deep.addColorStop(1, '#6f4806');
    text(o.name || '........................', ex, 655, [700, 100, R], deep, 1240); rule(735, 480);
    text('تقديرًا لإتمام دروس المقرر الثلاثة عشر في وحداته الخمس، واجتياز اختباراتها بنجاح', ex, 784, [500, 33, B], INK, 1420);
    /* the five units as medallions */
    o.units.forEach((u, i) => { const x = ex + (2 - i) * 262, y = 878; g.save(); g.shadowColor = 'rgba(60,40,0,.35)'; g.shadowBlur = 10 * Z; g.shadowOffsetY = 4 * Z; g.beginPath(); g.arc(x, y, 55, 0, P2); g.fillStyle = gold(x - 55, y - 55, x + 55, y + 55); g.fill(); g.restore(); g.save(); g.beginPath(); g.arc(x, y, 48, 0, P2); g.clip(); g.fillStyle = G2; g.fillRect(x - 48, y - 48, 96, 96); if (im[i]) { const k = 100 / Math.min(im[i].width || 160, im[i].height || 90), w = (im[i].width || 160) * k, h = (im[i].height || 90) * k; g.drawImage(im[i], x - w / 2, y - h / 2, w, h); } g.restore();
      const w = u.t.split(' '), L = ['']; g.font = `600 22px ${B}`; const all = g.measureText(u.t).width, lim = all > 238 ? Math.max(all * .62, 150) : 238; w.forEach(z => { const n = (L[L.length - 1] + ' ' + z).trim(); if (g.measureText(n).width > lim && L[L.length - 1]) L.push(z); else L[L.length - 1] = n; }); L.slice(0, 2).forEach((s, j) => text(s, x, 957 + j * 29, [600, 22, B], INK, 246)); });
    /* figures on both sides of the seal */
    const fig = (x, a, b) => { text(a, x, 1072, [700, 40, B], G1, 330); g.strokeStyle = gold(x - 130, 0, x + 130, 0); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 130, 1103); g.lineTo(x + 130, 1103); g.stroke(); text(b, x, 1128, [500, 25, B], '#7a5a16'); };
    fig(ex + 430, o.avg + '%', 'متوسط درجات الاختبارات'); fig(ex - 430, o.date, 'تاريخ الإتمام');
    const sx = ex, sy = 1076; for (const s of [-1, 1]) { g.save(); g.translate(sx, sy); g.rotate(s * .42); g.beginPath(); g.moveTo(-20, 30); g.lineTo(20, 30); g.lineTo(20, 106); g.lineTo(0, 90); g.lineTo(-20, 106); g.closePath(); g.fillStyle = s < 0 ? G2 : G1; g.fill(); g.restore(); }
    g.save(); g.shadowColor = 'rgba(60,40,0,.4)'; g.shadowBlur = 12 * Z; g.beginPath(); for (let i = 0; i < 72; i++) { const a = i / 72 * P2, r = i % 2 ? 62 : 70; g[i ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.closePath(); g.fillStyle = gold(sx - 70, sy - 70, sx + 70, sy + 70); g.fill(); g.restore();
    g.beginPath(); g.arc(sx, sy, 52, 0, P2); g.strokeStyle = '#8f6210'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(sx, sy, 47, 0, P2); g.fillStyle = G1; g.fill(); text('13/13', sx, sy - 8, [700, 26, B], '#ffe08a'); text('درسًا', sx, sy + 20, [600, 19, B], '#fff');
    text('شهادة تحفيزية من منصة بيئتي التعليمية، وليست وثيقة رسمية', ex, 1207, [500, 19, B], '#f4dfa0');
    if (o.sample) { g.save(); g.translate(ex, 640); g.rotate(-.2); g.globalAlpha = .16; text('نموذج', 0, 0, [700, 330, R], '#5c1f1f'); g.restore(); }
  }
  return { load, draw };
})();
