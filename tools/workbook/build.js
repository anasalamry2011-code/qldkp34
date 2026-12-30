/* node tools/workbook/build.js [ids...]   env: WB = folder with art/, WF = fonts, OUT = where to write */
const E = require('./engine'), fs = require('fs'), { chromium } = require('playwright');
const only = process.argv.slice(2), OUT = process.env.OUT, L = {}, U = {};
for (const n of [1, 2, 3, 4, 5]) if (fs.existsSync(__dirname + `/u${n}.js`)) require(`./u${n}.js`)(E, L, U);
const UN = { 1: 'مبادئ علم البيئة', 2: 'المجتمعات والمناطق الحيوية والأنظمة البيئية', 3: 'علم بيئة الجماعات الحيوية', 4: 'التنوع الحيوي والمحافظة عليه', 5: 'سلوك الحيوان' };
const order = Object.keys(L).sort(), FIRST = 3;
const wrap = (u, x) => `<div class="pg" style="--c:${E.UC[u][0]};--t:${E.UC[u][1]};--d:${E.UC[u][2]}">${x}</div>`;
const foot = (i, n) => `<div class="ft"><span>بيئتي · كراسة علم البيئة</span>%K%<div class="tr">${order.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><b>${n}</b></div>`;
const wave = '<svg class="wv" viewBox="0 0 210 9" preserveAspectRatio="none"><path d="M0 9V5C30 0 55 1 90 5s70 5 120-2v6z" fill="#fff"/></svg>';
const units = []; order.forEach((id, i) => { const l = L[id], u = +id[0]; units.push({ id, u, i, rows: () => (E.seed(id), E.reset(), l.r()), h1: `<div class="hd" style="background-image:url(${E.BG(l.bg)})"><div class="no">${id}</div><div class="tt"><small>الوحدة ${u} · ${UN[u]}</small><h1>${l.t}</h1></div><div class="st"><span>الاسم</span><span>الشعبة</span><span>التاريخ</span></div>${wave}</div>`, h2: `<div class="h2"><b>${id}</b>${l.t}</div>` }); if ((!order[i + 1] || order[i + 1][0] !== id[0]) && U[u]) units.push({ id: 'u' + u, u, i, rows: () => (E.seed('u' + u), E.reset(), U[u]()), h1: `<div class="h2"><b>مراجعة</b>الوحدة ${u}: ${UN[u]}</div>`, h2: `<div class="h2"><b>مراجعة</b>الوحدة ${u}</div>` }) });
const doc = (ps, k) => `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>كراسة علم البيئة${k ? ' - نسخة المعلم' : ''}</title><style>${E.css}</style><body class="${k ? 'k' : 's'}">${ps.join('').replaceAll('%K%', k ? '<span style="color:#c21546;font-weight:700">نسخة المعلم</span>' : '')}</body></html>`;
(async () => {
  const b = await chromium.launch(), PG = {}, at = {}; fs.mkdirSync(OUT, { recursive: true }); let bad = 0, pno = FIRST;
  const open = async (p, n, ps, k) => { const f = `${OUT}/${n}.html`; fs.writeFileSync(f, doc(ps, k)); await p.goto('file://' + f); await p.evaluate(() => document.fonts.ready); fs.unlinkSync(f) };
  const use = units.filter(x => !only.length || only.includes(x.id)), mp = await b.newPage({ viewport: { width: 794, height: 1123 } });
  for (const x of use) x.R = x.rows();
  /* measure the natural height of each activity row, then spread rows over pages as evenly as possible */
  await open(mp, 'm', use.map(x => wrap(x.u, x.h1 + `<div class="bd">${x.R.join('')}</div>` + foot(0, 1)) + wrap(x.u, x.h2 + '<div class="bd"></div>' + foot(0, 1))), 1);
  const M = await mp.evaluate(() => { const g = [...document.querySelectorAll('.pg')], o = []; for (let i = 0; i < g.length; i += 2) { const b = g[i].querySelector('.bd'); b.style.minHeight = '0'; const c = [b.clientHeight, g[i + 1].querySelector('.bd').clientHeight].map(v => v / 3.7795 - 3.4); b.style.flex = 'none'; [...b.children].forEach(r => r.style.flex = 'none'); o.push({ c, h: [...b.children].map(r => r.getBoundingClientRect().height / 3.7795) }) } return o });
  use.forEach((x, k) => {
    const { c, h } = M[k], n = h.length, cap = p => c[p ? 1 : 0], best = {}, go = (i, p) => { if (i === n) return [0, []]; const K = i + ',' + p; if (best[K]) return best[K]; let r = [1e9, []], s = -3.4; for (let j = i; j < n; j++) { s += h[j] + 3.4; if (s > cap(p) && j > i) break; const t = go(j + 1, p + 1), z = (cap(p) - s) ** 2 + 900 + t[0]; if (z < r[0]) r = [z, [[i, j + 1, Math.round(cap(p) - s)], ...t[1]]] } return best[K] = r };
    const cut = go(0, 0)[1]; at[x.id] = pno; PG[x.id] = cut.map(([i, j], p) => wrap(x.u, (p ? x.h2 : x.h1) + `<div class="bd">${x.R.slice(i, j).join('')}</div>` + foot(x.i, pno++)));
    console.log(x.id, 'pages', cut.length, 'free mm', cut.map(z => z[2]).join(' '), process.env.V ? h.map(Math.round).join(' ') : '')
  });
  const FR = fs.existsSync(__dirname + '/front.js') ? require('./front.js')(E, L, UN, order, at) : [], flat = Object.values(PG).flat();
  /* answer guide at the back: the same pages solved, two on each landscape sheet */
  const sheet = i => `<div class="ks"><div class="key">${flat.slice(i, i + 2).map(x => `<div class="mini">${x}</div>`).join('')}</div></div>`, KEY = [];
  if (!only.length) { KEY.push(wrap(1, FR.keyCover)); for (let i = 0; i < flat.length; i += 2) KEY.push(sheet(i)) }
  const jobs = use.flatMap(x => [[x.id, PG[x.id], 0], [x.id + '-k', PG[x.id], 1]]); if (!only.length) jobs.unshift(['all', [...FR.pages, ...flat], 0], ['all-k', [...FR.pages, ...flat, ...KEY], 0]);
  const run = async () => {
    const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.6 }); let j; while (j = jobs.shift()) {
      const [n, ps, k] = j; await open(p, n, ps, k); const all = n.startsWith('all');
      if (!all) (await p.evaluate(() => [...document.querySelectorAll('.pg')].map(g => { const b = g.querySelector('.bd'), o = []; const over = b.scrollHeight - b.clientHeight; if (over > 2) o.push('over ' + Math.round(over / 3.78) + 'mm'); g.querySelectorAll('.ln .a').forEach(a => { if (a.offsetHeight > a.parentElement.clientHeight + 3) o.push('long: ' + a.textContent.slice(0, 40)) }); g.querySelectorAll('.act,.think,td,.fl div,.tm').forEach(a => { if (a.scrollWidth > a.clientWidth + 2) o.push('wide: ' + a.textContent.trim().slice(0, 40)) }); g.querySelectorAll('svg rect+text.a').forEach(t => { const r = t.previousElementSibling.getBoundingClientRect().width; if (r > 0 && t.textContent.length > 1 && t.getBoundingClientRect().width > r) o.push('box: ' + t.textContent) }); return o }))).forEach((o, i) => { if (o.length) { bad++; console.log('PROBLEM', n, i + 1, o.join(' | ')) } });
      await p.pdf({ path: `${OUT}/${n}.pdf`, preferCSSPageSize: true, printBackground: true });
      if (!all) { const g = await p.$$('.pg'); for (let i = 0; i < g.length; i++) await g[i].screenshot({ path: `${OUT}/${n}-${i + 1}.png` }) }
    }
  }; await Promise.all([run(), run(), run()]); await b.close(); fs.writeFileSync(OUT + '/pages.json', JSON.stringify(Object.fromEntries(use.map(x => [x.id, PG[x.id].length])))); console.log('problems', bad)
})();
