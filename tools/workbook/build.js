/* node tools/workbook/build.js [ids...]   env: WB = folder with img/, WF = fonts, OUT = where to write */
const E = require('./engine'), fs = require('fs'), { chromium } = require('playwright');
const only = process.argv.slice(2), OUT = process.env.OUT, L = {}, U = {}, MM = 3.7795;
for (const n of [1, 2, 3, 4, 5]) if (fs.existsSync(__dirname + `/u${n}.js`)) require(`./u${n}.js`)(E, L, U);
const X = {}, T = {}; require('./more')(E, X, T);
const UN = { 1: 'مبادئ علم البيئة', 2: 'المجتمعات والمناطق الحيوية والأنظمة البيئية', 3: 'علم بيئة الجماعات الحيوية', 4: 'التنوع الحيوي والمحافظة عليه', 5: 'سلوك الحيوان' };
const order = Object.keys(L).sort(), v = u => `--c:${E.UC[u][0]};--t:${E.UC[u][1]};--d:${E.UC[u][2]}`;
const wrap = (u, x) => `<div class="pg" style="${v(u)}">${x}</div>`, foot = n => `<div class="ft"><span>بيئتي · كراسة علم البيئة</span><b>${n}</b></div>`;
const st = '<div class="st"><span>الاسم</span><span>الشعبة</span><span>التاريخ</span></div>';
const units = []; order.forEach((id, i) => { const l = L[id], u = +id[0]; units.push({ id, u, name: `${id} ${l.t}`, r: () => [...l.r(), ...(X[id] ? X[id]() : [])], h1: `<div class="hd"><div class="bgp" style="background-image:url(${E.IM(l.bg)})"></div><div class="no">${id}</div><div class="tt"><small>الوحدة ${u} · ${UN[u]}</small><h1>${l.t}</h1></div></div>${st}`, h2: `<div class="h2"><b>${id}</b>${l.t}</div>` }); if ((!order[i + 1] || order[i + 1][0] !== id[0]) && U[u]) units.push({ id: 'u' + u, u, name: `مراجعة الوحدة ${u}`, r: () => [...T[u](), ...U[u]()], h1: `<div class="h2"><b>مراجعة</b>الوحدة ${u}: ${UN[u]}</div>${st}`, h2: `<div class="h2"><b>مراجعة</b>الوحدة ${u}</div>` }) });
const doc = ps => `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>كراسة علم البيئة</title><style>${E.css}</style><body>${ps.join('')}</body></html>`;
(async () => {
  const b = await chromium.launch(), PG = {}, at = {}; fs.mkdirSync(OUT, { recursive: true }); let bad = 0, pno = 3;
  const open = async (p, n, ps) => { const f = `${OUT}/${n}.html`; fs.writeFileSync(f, doc(ps)); await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready); fs.unlinkSync(f) };
  const use = units.filter(x => !only.length || only.includes(x.id)), mp = await b.newPage({ viewport: { width: 794, height: 1123 } });
  for (const x of use) { E.seed(x.id); E.start(); x.R = x.r(); x.K = E.key().map(k => [...k]); for (const k of x.K) if (!k[1]) { bad++; console.log('NO ANSWER', x.id, k[0]) } }
  await open(mp, 'm', use.flatMap(x => [wrap(x.u, x.h1 + `<div class="bd">${x.R.join('')}</div>` + foot(1)), wrap(x.u, x.h2 + '<div class="bd"></div>' + foot(1))]));
  const M = await mp.evaluate(() => { const g = [...document.querySelectorAll('.pg')], o = []; for (let i = 0; i < g.length; i += 2) { const b = g[i].querySelector('.bd'); const c = [b.clientHeight, g[i + 1].querySelector('.bd').clientHeight].map(v => v / 3.7795); b.style.flex = 'none'; [...b.children].forEach(r => r.style.flex = 'none'); o.push({ c, h: [...b.children].map(r => r.getBoundingClientRect().height / 3.7795) }) } return o });
  /* choose which rows go on which page so the pages are filled evenly (the first row stays first), then renumber */
  use.forEach((x, k) => {
    const { c, h } = M[k], n = h.length, G = 2.8, sum = h.reduce((a, v) => a + v + G, 0); let B = null, P = 0;
    for (let q = 1; q < 5 && !B; q++) { const cap = Array.from({ length: q }, (_, i) => c[i ? 1 : 0] + G); if (cap.reduce((a, v) => a + v) < sum) continue; const rest = h.map((_, i) => h.slice(i).reduce((a, v) => a + v + G, 0)), f = [...cap], at = []; let no = 0; const go = (i, inv) => { if (no++ > 6e6 || (B && inv * 4 >= B.s)) return; if (i === n) { const m = f.reduce((a, v) => a + v) / q, s = inv * 4 + f.reduce((a, v) => a + Math.abs(v - m), 0); if (!B || s < B.s) B = { s, at: [...at] }; return } for (let g = i ? 0 : 0; g < (i ? q : 1); g++) if (f[g] >= h[i] + G) { f[g] -= h[i] + G; at[i] = g; go(i + 1, inv + at.slice(0, i).filter(v => v > g).length); f[g] += h[i] + G } }; go(0, 0); P = q }
    if (!B) { bad++; console.log('NO FIT', x.id); return } B.o = []; x.cut = []; for (let g = 0; g < P; g++) { const s = B.o.length; h.forEach((_, i) => B.at[i] === g && B.o.push(i)); x.cut.push([s, B.o.length]) }
    const per = []; let q = 0; x.R.forEach(r => { const w = (r.match(/<section class="act"/g) || []).length; per.push(x.K.slice(q, q + w)); q += w });
    x.K = B.o.flatMap(i => per[i]).map((y, i) => [i + 1, y[1]]); let N = 0; x.R = B.o.map(i => x.R[i].replace(/<h3><b>\d+<\/b>/g, () => `<h3><b>${++N}</b>`)); M[k].h = B.o.map(i => h[i])
  });
  use.forEach((x, k) => {
    const { c, h } = M[k], cut = x.cut.map(([i, j], g) => [i, j, Math.round(c[g ? 1 : 0] + 2.8 - h.slice(i, j).reduce((a, v) => a + v + 2.8, 0))]);
    at[x.id] = pno; PG[x.id] = cut.map(([i, j], p) => wrap(x.u, (p ? x.h2 : x.h1) + `<div class="bd">${x.R.slice(i, j).join('')}</div>` + foot(pno++)));
    console.log(x.id, 'pages', cut.length, 'free mm', cut.map(z => z[2]).join(' '), '| rows', h.map(Math.round).join(' '))
  });
  /* compact answer guide: numbered short answers in two columns, like a normal workbook */
  const sec = x => `<section style="${v(x.u)}"><h4>${x.name}</h4>${x.K.map(k => `<p><em>${k[0]}</em>${k[1]}</p>`).join('')}</section>`, FR = require('./front')(E, L, UN, order, at), flat = Object.values(PG).flat(), KP = [];
  if (!only.length) {
    await open(mp, 'k', [wrap(1, `<div class="h2">د</div><div class="ky" style="height:100000mm;flex:none">${use.map(sec).join('')}</div>`)]);
    const H = await mp.evaluate(() => [...document.querySelectorAll('.ky section')].map(s => [...s.children].map(c => c.getBoundingClientRect().height / 3.7795 + (c.tagName === 'H4' ? .6 : 0)))), cap = 297 - 23 - 12; let cols = [''], s = 0;
    use.forEach((x, i) => { const top = `<section style="${v(x.u)}"><h4>`, ps = x.K.map(k => `<p><em>${k[0]}</em>${k[1]}</p>`), h = H[i]; if (s + h[0] + h[1] + h[2] > cap) { cols.push(''); s = 0 } cols[cols.length - 1] += top + x.name + '</h4>'; s += h[0]; ps.forEach((t, j) => { if (s + h[j + 1] > cap) { cols[cols.length - 1] += '</section>'; cols.push(top + x.name + ' (تابع)</h4>'); s = h[0] } cols[cols.length - 1] += t; s += h[j + 1] }); cols[cols.length - 1] += '</section>'; s += 2.4 });
    for (let i = 0; i < cols.length; i += 2) KP.push(wrap(1, `<div class="h2"><b>دليل الإجابات</b></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:7mm;padding:0 10mm;flex:1;min-height:0"><div class="ky" style="columns:1;padding:0">${cols[i]}</div><div class="ky" style="columns:1;padding:0">${cols[i + 1] || ''}</div></div>` + foot(pno + i / 2)));
    console.log('key pages', KP.length);
  }
  const one = x => [wrap(x.u, `<div class="h2"><b>الحل</b></div><div class="ky one">${sec(x)}</div>` + foot('')).replace('<b></b></div></div>', '</div></div>')];
  const jobs = use.flatMap(x => [[x.id, PG[x.id]], [x.id + '-k', one(x)]]); if (!only.length) jobs.unshift(['all', [FR.cover, FR.map(2), ...flat]], ['all-k', [FR.cover, FR.map(2, pno), ...flat, ...KP]]);
  const run = async () => {
    const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.6 }); let j; while (j = jobs.shift()) {
      const [n, ps] = j; await open(p, n, ps);
      if (n !== 'all') (await p.evaluate(() => [...document.querySelectorAll('.pg')].map(g => { const o = []; g.querySelectorAll('.bd,.ky').forEach(b => { const over = b.scrollHeight - b.clientHeight; if (over > 2) o.push('over ' + Math.round(over / 3.78) + 'mm') }); g.querySelectorAll('.act,td,th,.fl div,.tm,.mt span,.od div,h1').forEach(a => { if (a.scrollWidth > a.clientWidth + 2) o.push('wide: ' + a.textContent.trim().slice(0, 40)) }); return o }))).forEach((o, i) => { if (o.length) { bad++; console.log('PROBLEM', n, i + 1, o.join(' | ')) } });
      await p.pdf({ path: `${OUT}/${n}.pdf`, preferCSSPageSize: true, printBackground: true });
      if (n !== 'all') { const g = await p.$$('.pg'); for (let i = 0; i < g.length; i++) if (n !== 'all-k' || i < 2 || i >= g.length - KP.length) await g[i].screenshot({ path: `${OUT}/${n}-${i + 1}.png` }) }
    }
  }; await Promise.all([run(), run(), run()]); await b.close(); fs.writeFileSync(OUT + '/pages.json', JSON.stringify(Object.fromEntries(use.map(x => [x.id, PG[x.id].length])))); console.log('problems', bad)
})();
