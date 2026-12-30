/* node tools/summary/build.js   env: WB = folder with img/, WF = fonts, OUT. Full summary of the textbook, built from book.js */
const E = require('../workbook/engine'), X = require('./extra'), fs = require('fs'), { chromium } = require('playwright');
global.window = {}; const R = __dirname + '/../../', OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
eval(fs.readFileSync(R + 'book.js', 'utf8')); const B = window.BOOK;
const nt = fs.readFileSync(R + 'night.js', 'utf8'), wi = nt.indexOf('WHY={'); let d = 0, wj = wi + 4; do { if (nt[wj] === '{') d++; if (nt[wj] === '}') d--; wj++ } while (d); const WHY = eval('(' + nt.slice(wi + 4, wj) + ')');
const T = {}; eval(fs.readFileSync(R + 'slides.js', 'utf8')); for (const k in B) T[k] = window.SLIDES[k].t;
const UN = { 1: 'مبادئ علم البيئة', 2: 'المجتمعات والمناطق الحيوية والأنظمة البيئية', 3: 'علم بيئة الجماعات الحيوية', 4: 'التنوع الحيوي والمحافظة عليه', 5: 'سلوك الحيوان' };
const v = u => `--c:${E.UC[u][0]};--t:${E.UC[u][1]};--d:${E.UC[u][2]}`, ids = Object.keys(B);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/[\u200e]/g, '').replace(/−\d[\d.,]*|[A-Za-z][A-Za-z ]+[A-Za-z]|[\d.,]+–[\d.,]+/g, m => /–/.test(m) ? `<span class="nw">${m}</span>` : `<bdi dir="ltr">${m}</bdi>`);
/* highlight each lesson term once, at its first appearance */
let left = []; const bare = s => s.replace(/\s*\(.*?\)\s*/g, '').trim();
const txt = s => { let h = esc(s); for (const w of [...left]) { const m = h.match(new RegExp(`(^|[\\s(«،:])(${w})(?=[\\s:،.؛)»]|$)`)); if (m) { const i = m.index + m[1].length; h = h.slice(0, i) + `<mark>${w}</mark>` + h.slice(i + w.length); left.splice(left.indexOf(w), 1) } } return h };
const lead = s => { const m = s.match(/^([^:.]{2,46}):\s(.*)$/); return m && m[1].split(' ').length < 6 ? `<b>${txt(m[1])}:</b> ${txt(m[2])}` : txt(s) };
const A = (h, w = 0) => ({ h, w });
const tab = (r, w) => { const n = r[0].length, pl = n === 2 && r.slice(1).join('').length > 0 && r.slice(1).reduce((s, x) => s + x[0].length, 0) / (r.length - 1) > 21, len = r.flat().join('').length, wide = w ?? (n > 3 || (n === 3 && len > 520) || (n === 2 && len > 640)); return A(`<table class="n${n}${pl ? ' pl' : ''}"><tr class="h">${r[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr>${r.slice(1).map(x => `<tr>${x.map((c, i) => i || pl ? `<td>${txt(c)}</td>` : `<th>${txt(c)}</th>`).join('')}</tr>`).join('')}</table>`, wide ? 1 : 0) };
let SC = 1; const rat = {}, ratio = k => { if (rat[k]) return rat[k]; const f = fs.readFileSync(`${process.env.WB}/img/${k}.jpg`); let i = 2; while (!(f[i + 1] >= 0xc0 && f[i + 1] <= 0xc3)) i += 2 + f.readUInt16BE(i + 2); return rat[k] = f.readUInt16BE(i + 5) / f.readUInt16BE(i + 7) };
/* a drawing shown whole never gets a taller box than its own shape needs */
const pih = a => { const n = a.length - 1, w = ((n > 2 && !/^(d1|pa|dA)$/.test(a[1][0]) ? 190 : 91.5) - 2 * (n - 1)) / n; return Math.min(Math.round(a[0] * SC), Math.ceil(Math.max(...a.slice(1).map(x => x[2] ? w * ratio(x[0]) : 999)))) };
const pic = a => A(`<div class="pc" style="grid-template-columns:repeat(${a.length - 1},1fr)">${a.slice(1).map(x => `<figure><div style="height:${pih(a)}mm;background-image:url(${E.IM(x[0])});background-size:${x[2] ? 'contain' : 'cover'}"></div><figcaption>${x[1]}</figcaption></figure>`).join('')}</div>`, a.length > 3 && a[1][0] !== 'd1' && a[1][0] !== 'pa' && a[1][0] !== 'dA' ? 1 : 0);
const sec = (t, ic, it, c = '') => { const h = `<h2 class="${c}"><i>${ic}</i>${esc(t)}</h2>`; return it.map((x, i) => i ? x : { ...x, h: h + x.h, s: 1 }) };
const item = x => typeof x === 'string' ? A(`<p class="li">${lead(x)}</p>`) : x.n ? A(`<p class="nt"><b>تنبيه:</b> ${esc(x.n)}</p>`) : tab(x.r);
const lesson = id => {
  const b = B[id], im = X.im[id] || {}; left = b.v.map(x => bare(x[0])).sort((a, c) => c.length - a.length); const a = [];
  b.s.forEach((s, i) => { const it = s[1].map(item); if (im[i]) it.splice(it[0].w ? 0 : 1, 0, pic(im[i])); a.push(...sec(s[0], i + 1, it)) });
  if (b.fact && b.fact.length) a.push(...sec('حقائق من الكتاب', '★', b.fact.map(x => A(`<p class="li">${esc(x)}</p>`))));
  a.push(...sec('مصطلحات الدرس', 'م', b.v.map(x => A(`<p class="tm"><b>${esc(x[0])}</b> <em dir="ltr">${esc(x[1]).replace(/<\/?bdi[^>]*>/g, '')}</em>${esc(x[2])}</p>`)), 'k'));
  a.push(...sec('علّل، وأسئلة الكتاب', '؟', [...(WHY[id] || []).map(q => ['علّل: ' + q[0], q[1]]), ...b.qa].map(q => A(`<p class="qa"><b>${esc(q[0])}</b><span>${esc(q[1])}</span></p>`)), 'k'));
  a.push(...sec('تجارب الدرس وأنشطته', 'ت', b.lab.map(x => A(`<p class="qa"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></p>`)), 'k'));
  return a
};
const css = E.css + `
.pg{font-size:9.7pt;line-height:1.52}.hd{height:33mm;margin-bottom:0}.hd .no{top:5.5mm}
.nw{white-space:nowrap}.id{margin:3mm 10mm 0;background:var(--t);border-radius:2.4mm 7mm;padding:1.8mm 4mm;font:700 10.6pt/1.5 H;color:var(--d);display:flex;gap:4mm;align-items:center;justify-content:space-between}.id small{font:700 8.8pt/1.4 P;color:var(--c);white-space:nowrap}
.fl0{flex:1;min-height:0;padding:3mm 10mm 0;position:relative}.cs{display:grid;grid-template-columns:1fr 1fr;gap:7mm;position:relative}.cs:before{content:"";position:absolute;top:1mm;bottom:1mm;left:50%;border-left:.25mm solid #d5ddd9}
h2{font:700 11.6pt/1.35 H;color:#fff;background:var(--c);border-radius:1.8mm 5mm;padding:.7mm 3mm .7mm 4mm;margin:2.4mm 0 1.3mm;display:flex;gap:2mm;align-items:center}h2 i{font:400 11pt/1 Z;color:#ffe08a;min-width:3mm}h2.k{background:var(--d)}.a0 h2{margin-top:0}
.li{padding-right:3.6mm;position:relative;padding-bottom:.9mm}.li:before{content:"";position:absolute;right:0;top:2mm;width:1.7mm;height:1.7mm;border-radius:60% 10%;background:var(--c)}.li>b,.nt b{color:var(--d)}
mark{background:#ffe98a;color:inherit;font-weight:700;border-radius:.8mm;padding:0 .7mm}
.nt{background:#fff4d6;border-right:1.2mm solid #e0a100;border-radius:1.4mm;padding:1mm 2.4mm;margin-bottom:1.2mm;font-size:9.1pt}
table{table-layout:auto;border-spacing:0;border-collapse:collapse;margin:.4mm 0 1.8mm}th,td{border:.25mm solid #c9d6cf;border-radius:0;padding:.7mm 1.6mm;font-size:9pt;line-height:1.42;text-align:right!important;vertical-align:middle}.pl td{width:50%}tr{height:auto}tr.h{height:auto}.h th{background:var(--d);border-color:var(--d);text-align:center!important}tr:not(.h) th{min-width:19mm;background:var(--t);border-right:.25mm solid #c9d6cf;font-weight:700}td{background:#fff}.n7 td,.n7 .h th{text-align:center!important}
.pc{display:grid;gap:2mm;margin:.4mm 0 1.6mm}.pc div{background:#fff center/cover no-repeat;border-radius:1.8mm 5mm}.pc figcaption{text-align:center;font:700 8.6pt/1.5 P;color:var(--d)}
.tm{padding-bottom:1.2mm}.tm b{color:var(--c)}.tm em{font:400 8.4pt/1 P;color:#5b6b63;margin:0 1mm}.tm em:after{content:" :"}.qa>span{display:block}.tm{border-bottom:.2mm solid #e0e7e3;margin-bottom:.7mm;padding-bottom:.6mm;display:block;min-height:0;line-height:1.5}.qa{padding-bottom:1.4mm}.qa b{color:var(--d)}.qa>span{padding-right:2.4mm;border-right:.6mm solid var(--c)}
.ft{margin-top:1mm;height:9mm}`;
const doc = p => `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>ملخص علم البيئة</title><style>${css}</style><body>${p.join('')}</body></html>`;
const foot = n => `<div class="ft"><span>بيئتي · ملخص علم البيئة</span><b>${n}</b></div>`, wrap = (u, x) => `<div class="pg" style="${v(u)}">${x}</div>`;
const head = id => `<div class="hd"><div class="bgp" style="background-image:url(${E.IM(X.bg[id])});background-position:center ${X.top[id] || '50%'}"></div><div class="no">${id}</div><div class="tt"><small>الوحدة ${id[0]} · ${UN[id[0]]}</small><h1>${T[id]}</h1></div></div><div class="id"><span>${esc(B[id].idea)}</span><small>الكتاب ص ${B[id].pg}</small></div>`;
const run2 = (id, t) => `<div class="h2" style="margin:7mm 10mm 0"><b>${id}</b>${t}</div>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 794, height: 1123 } }), MM = 3.7795; let bad = 0;
  const open = async (pg, n, h) => { const f = `${OUT}/${n}.html`; fs.writeFileSync(f, doc(h)); await pg.goto('file://' + f); await pg.evaluate(() => document.fonts.ready); fs.unlinkSync(f) };
  const us = ids.map(id => ({ id, u: +id[0], t: T[id], h1: head(id), a: lesson(id) }));
  us.push({ id: 'last', u: 1, t: 'مراجعة ليلة الاختبار', h1: `<div class="h2" style="margin:9mm 10mm 1mm;font-size:19pt">مراجعة ليلة الاختبار</div>`, a: X.last.flatMap(([t, l, pb], i) => sec(t, i + 1, l.map(x => typeof x === 'string' ? A(`<p class="li">${esc(x)}</p>`) : tab(x.r, i ? 0 : 1))).map((a, k) => pb && !k ? { ...a, pb } : a)) });
  const lay = async x => {
    x.h2 = run2(x.id === 'last' ? 'مراجعة' : x.id, x.t);
    await open(p, 'm', [wrap(x.u, x.h1 + '<div class="fl0"></div>' + foot(1)), wrap(x.u, x.h2 + '<div class="fl0"></div>' + foot(1)), `<div class="pg" style="${v(x.u)};height:auto;overflow:visible"><div class="fl0"><div class="cs" style="display:block"><div id="n" style="width:91.5mm">${x.a.map(a => a.w ? '' : `<div class="at">${a.h}</div>`).join('')}</div></div><div id="w">${x.a.map(a => a.w ? `<div class="at">${a.h}</div>` : '').join('')}</div></div></div>`]);
    const m = await p.evaluate(() => { const H = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e.firstElementChild), l = getComputedStyle(e.lastElementChild); return r.height + parseFloat(c.marginTop) * 0 }; document.querySelectorAll('.at').forEach(e => e.style.display = 'flow-root'); const cap = [...document.querySelectorAll('.fl0')].slice(0, 2).map(e => e.clientHeight - 12); const f = q => [...document.querySelectorAll(q + ' .at')].map(e => ({ h: H(e), r: [...e.querySelectorAll('tr')].map(t => t.getBoundingClientRect().height) })); return { cap, n: f('#n'), w: f('#w') } });
    let i = 0, j = 0; const q = x.a.map(a => ({ ...a, ...(a.w ? m.w[j++] : m.n[i++]) })), pages = [[]]; let cap = m.cap[0], use = 0; const G = 4;
    const next = () => { pages.push([]); cap = m.cap[1]; use = 0 }, cut = (a, room) => { /* split a long table by rows */ const base = a.h - a.r.reduce((s, v) => s + v, 0); let s = base + a.r[0], k = 1; while (k < a.r.length && s + a.r[k] <= room) s += a.r[k++]; if (k < 4 || a.r.length - k < 2) return 0; const rows = a.html.match(/<tr[\s\S]*?<\/tr>/g), pre = a.html.slice(0, a.html.indexOf('<tr')); const op = pre.match(/<table[^>]*>/)[0]; return [{ ...a, html: pre + rows.slice(0, k).join('') + '</table>', h: s, r: a.r.slice(0, k) }, { ...a, html: op + rows[0] + rows.slice(k).join('') + '</table>', h: a.r[0] + a.r.slice(k).reduce((y, z) => y + z, 0) + 9, r: [a.r[0], ...a.r.slice(k)] }] };
    q.forEach((a, k) => { a.html = x.a[k].h });
    while (q.length) {
      if (q[0].pb) { q[0].pb = 0; if (use) next() }
      if (q[0].w) { const a = q[0]; if (use + a.h <= cap) { pages.at(-1).push([a.html]); use += a.h + G; q.shift() } else { const c = a.r.length > 5 && cut(a, cap - use); if (c) { pages.at(-1).push([c[0].html]); q[0] = c[1] } else if (!use) { bad++; console.log('TOO TALL', x.id); break } next() } continue }
      let n = q.findIndex(a => a.w || a.pb); if (n < 0) n = q.length; const room = cap - use, seg = q.slice(0, n), sum = (a, c) => { let s = 0; for (let k = a; k < c; k++) s += seg[k].h; return s };
      let best = null; for (let k = 1; k <= n; k++) { const l = sum(0, k), r = sum(k, n), z = Math.max(l, r); if (!best || z < best.z) best = { z, k } }
      if (best.z <= room) { pages.at(-1).push([seg.slice(0, best.k).map(a => a.html).join(''), seg.slice(best.k).map(a => a.html).join('')]); use += best.z + G; q.splice(0, n); continue }
      const col = [[], []]; let k = 0; for (const c of col) { let s = 0; while (k < n && s + seg[k].h <= room) { s += seg[k].h; c.push(seg[k++].html) } if (k < n && seg[k].r.length > 5) { const y = cut(seg[k], room - s); if (y) { c.push(y[0].html); seg[k] = y[1] } } }
      if (k) pages.at(-1).push(col.map(c => c.join(''))); if (!k && !use && !col[0].length) { bad++; console.log('STUCK', x.id, seg[0].h, room); break } q.splice(0, n, ...seg.slice(k)); next()
    }
    x.free = Math.round((cap - use) / MM); x.p = pages.filter(z => z.length).map((z, g) => (g ? x.h2 : x.h1) + `<div class="fl0">${z.map((s, y) => s.length > 1 ? `<div class="cs${y ? '' : ' a0'}">${s.map(c => `<div>${c}</div>`).join('')}</div>` : `<div class="${y ? '' : 'a0'}">${s[0]}</div>`).join('')}</div>`)
  };
  /* photo size: the fewest pages, then the largest photos that still fit */
  for (const x of us) { let best; for (const s of x.id === 'last' ? [1] : [1.3, 1.2, 1.1, 1, .92, .85, .78]) { SC = s; if (x.id !== 'last') x.a = lesson(x.id); await lay(x); if (!best || x.p.length < best.p.length) best = { p: x.p, free: x.free, s } } Object.assign(x, best) }
  let no = 3; const flat = []; for (const x of us) { x.at = no; for (const h of x.p) flat.push(wrap(x.u, h + foot(no++))); console.log(x.id, 'pages', x.p.length, 'last page free mm', x.free, 'photos x' + (x.s || 1)) }
  /* nothing from book.js may be missing */
  const strip = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/[\s\u200e]+/g, ''); let seen = 0, miss = 0;
  for (const x of us) if (B[x.id]) { const H = strip(x.p.join('')), b = B[x.id], all = [b.idea, b.s, b.v, b.lab, b.fact || [], b.qa, WHY[x.id] || []], w = o => { if (typeof o === 'string') { seen++; if (!H.includes(strip(esc(o)))) { miss++; console.log('MISSING', x.id, o.slice(0, 60)) } } else if (o && typeof o === 'object') Object.values(o).forEach(w) }; w(all) }
  console.log('texts checked', seen, 'missing', miss);
  const total = no - 1, cover = `<div class="pg" style="${v(1)};background:#040a18 url(${E.IM('cover2')}) center/cover;color:#fff"><div style="position:absolute;left:0;right:0;top:15mm;text-align:center"><div style="font:700 17pt/1.3 H;color:#ffd76a">الملخص الشامل</div><div style="font:400 94pt/1.12 Z">علم البيئة</div><div style="font:700 14pt/1.5 H">أول ثانوي · نظام المسارات</div></div><div style="position:absolute;right:17mm;left:17mm;bottom:15mm;display:flex;justify-content:space-between;align-items:center;font:700 14pt/1.4 H"><span style="font:400 27pt/1 Z;color:#ffd76a">بيئتي</span><span>13 درسًا في ${total} صفحة</span></div></div>`;
  const toc = wrap(1, `<div class="h2" style="font-size:20pt;margin:12mm 14mm 5mm">المحتويات</div><div class="bd" style="gap:4mm;padding:0 14mm">${[1, 2, 3, 4, 5].map(u => `<div style="${v(u)};background:var(--t);border-radius:3mm 8mm;padding:3mm 6mm;flex:1;display:flex;flex-direction:column;justify-content:space-around;font-size:11.5pt"><h3 style="margin:0;font-size:13.5pt"><b>${u}</b><span>${UN[u]}</span></h3>${us.filter(x => x.id[0] === '' + u).map(x => `<div style="display:flex;gap:3mm"><b style="color:var(--c)">${x.id}</b><span style="flex:1">${x.t}</span><b>${x.at}</b></div>`).join('')}</div>`).join('')}<div style="background:#0d4a30;color:#fff;border-radius:3mm 8mm;padding:3mm 6mm;display:flex;font:700 13pt/1.5 H"><span style="flex:1">مراجعة ليلة الاختبار</span><b>${us.at(-1).at}</b></div><p style="text-align:center;font-size:10.5pt"><mark>المصطلح المظلّل</mark> من مفردات الدرس المطلوبة في الكتاب.</p></div>` + foot(2));
  const jobs = [['all', [cover, toc, ...flat]], ...us.map(x => [x.id, x.p.map((h, i) => wrap(x.u, h + foot(x.at + i)))])];
  const go = async () => { const g = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.6 }); let k; while (k = jobs.shift()) {
    await open(g, k[0], k[1]); if (k[0] !== 'all') (await g.evaluate(() => [...document.querySelectorAll('.pg')].map(e => { const o = [], f = e.querySelector('.fl0'), z = f.getBoundingClientRect(); for (const c of f.children) if (c.getBoundingClientRect().bottom > z.bottom + 1) o.push('over ' + Math.round((c.getBoundingClientRect().bottom - z.bottom) / 3.78) + 'mm'); f.querySelectorAll('th,td,h2,p').forEach(c => { if (c.scrollWidth > c.clientWidth + 2) o.push('wide: ' + c.textContent.slice(0, 30)) }); return o }))).forEach((o, i) => { if (o.length) { bad++; console.log('PROBLEM', k[0], i + 1, o.join(' | ')) } });
    await g.pdf({ path: `${OUT}/${k[0]}.pdf`, preferCSSPageSize: true, printBackground: true }); const e = await g.$$('.pg'); for (let i = 0; i < (k[0] === 'all' ? 2 : e.length); i++) await e[i].screenshot({ path: `${OUT}/${k[0]}-${i + 1}.png` }) } };
  await Promise.all([go(), go(), go()]); await b.close(); fs.writeFileSync(OUT + '/pages.json', JSON.stringify({ total, ...Object.fromEntries(us.map(x => [x.id, x.p.length])) })); console.log('total', total, 'problems', bad)
})();
