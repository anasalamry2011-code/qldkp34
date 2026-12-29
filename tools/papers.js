/* Rebuilds every exam paper in papers/ from exams.js, so papers and on-site quizzes always match.
   Usage: node tools/papers.js <fonts dir> [out dir]
   The fonts dir holds the unpacked npm packages @fontsource/noto-naskh-arabic, noto-serif and baloo-bhaijaan-2.
   Output per paper: three PNG pages for viewing, <id>-<level>.pdf (questions) and <id>-<level>-key.pdf (answers). */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), F = process.argv[2], out = process.argv[3] || path.join(root, 'papers');
global.window = {};
for (const f of ['exams.js', 'data.js']) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const EX = window.EXAMS, LS = window.ECO.LS, AB = ['أ', 'ب', 'ج', 'د'], LV = { e: 'سهل', h: 'صعب' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const b64 = (p, f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(F, p, 'package/files', p + '-' + f + '-normal.woff2')).toString('base64');
const face = (n, p, s, w, r) => `@font-face{font-family:${n};font-weight:${w};src:url(${b64(p, s + '-' + w)})${r ? ';unicode-range:' + r : ''}}`;
const LAT = 'U+0020-007E,U+00A0-00BA,U+2013,U+2212';
const css = [400, 700].flatMap(w => [face('N', 'noto-naskh-arabic', 'arabic', w), face('N', 'noto-serif', 'latin', w, LAT)]).join('') + face('B', 'baloo-bhaijaan-2', 'arabic', 800) + `
@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;background:#fff;color:#000;-webkit-print-color-adjust:exact}
body{font:400 14px/1.6 N,"DejaVu Sans"}b,th,h3{font-weight:700}bdi{unicode-bidi:isolate}
.p{width:794px;height:1122px;padding:34px;page-break-after:always;overflow:hidden}.p:last-child{page-break-after:auto}
.f{height:100%;border:1px solid;padding:12px;display:flex;flex-direction:column}
.hd{display:grid;grid-template-columns:234px 1fr 234px;gap:14px}.bx{border:1px solid;padding:3px 10px}.bx div{font-weight:700;padding:3px 0;border-top:1px solid;display:flex;gap:6px;white-space:nowrap;overflow:hidden}.bx div:first-child{border:0}.bx div:nth-child(even){background:#efefef}.bx i{flex:1;border-bottom:1.5px dotted #333;margin-bottom:7px}
.lg{text-align:center}.lg svg{width:44px;height:30px;display:block;margin:2px auto 0}.lg strong{display:block;font:800 30px/1.45 B;color:#0b6b4a}.lg span{display:inline-block;border:1px solid;padding:2px 12px;font-weight:700;margin-top:6px}
.ti{text-align:center;font-weight:700;margin:6px 0}.nm{border:2px solid;padding:7px 12px;display:flex;gap:24px;font-weight:700}.nm span{display:flex;gap:6px;flex:2}.nm span+span{flex:1}.nm i{flex:1;border-bottom:1.5px dotted #333;margin-bottom:7px}
table{width:100%;border-collapse:collapse}td,th{border:1px solid #000!important;padding:3px 9px}.g{margin-top:8px;text-align:center}h3{font-size:15px;margin:12px 0 7px}
.q{border:1px solid;border-bottom-width:2px;margin-top:-1px;break-inside:avoid}.q>div:first-child{display:flex;font-weight:700;border-bottom:1px solid}.q>div:first-child b,.n{width:35px;flex:none;background:#dcdcdc;text-align:center;border-left:1px solid;font-weight:700}.q>div>*{padding:4px 8px}
.o{display:grid;grid-template-columns:repeat(4,1fr)}.o>div{display:flex;align-items:stretch;padding:0;border-right:1px solid}.o>div:first-child{border:0}.o b{background:#d0d0d0;width:25px;flex:none;display:grid;place-items:center}.o span{padding:4px 6px;font-size:13.2px;line-height:1.5;align-self:center}
.t td{padding:7px 9px}.t .n{border:1px solid}.t .m{width:84px;text-align:center;white-space:pre}
.k td,.k th{text-align:center;padding:5px}.k .h{background:#dcdcdc;font-weight:700}.c{color:#0b6b2f;font-weight:700}.w{color:#8a1c1c;font-weight:700}
.a2{margin-top:12px}.a2 td{padding:3px 9px}.a2 .n,.ak .n{border:1px solid}.ak td{padding:6px 9px;height:46px;line-height:1.5}.ak .s{width:62px;text-align:center}
.ft{margin-top:auto;display:grid;grid-template-columns:1fr auto 1fr;font-weight:700;font-size:12.5px;padding-top:6px}.ft>:last-child{text-align:left}.end{text-align:center;font-weight:700;margin-top:26px}`;
const leaf = '<svg viewBox="7 6 21 20" fill="none"><path d="M9 24C8 13 15 8 26 8c0 11-5 17-15 16" fill="#0b6b4a"/><path d="M8 27 19 15" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg>';
const N = '<i></i>', no = id => `<bdi dir="ltr">${id}</bdi>`;
const head = (id, lv, t, key) => `<div class="hd"><div class="bx"><div>${key ? 'نموذج إجابة الدرس' : 'اختبار الدرس'} ${no(id)}</div><div>المادة: علم البيئة</div><div>الصف: الأول الثانوي</div><div>الزمن: 30 دقيقة</div><div>العام الدراسي:${N}</div></div><div class="lg">${leaf}<strong>بيئتي</strong><span>نموذج تدريبي · المستوى ${LV[lv]}</span></div><div class="bx"><div>إدارة التعليم:${N}</div><div>المدرسة:${N}</div><div>المعلم/ة:${N}</div><div>اليوم والتاريخ:${N}</div><div>الشعبة:${N}</div></div></div><div class="ti">بسم الله الرحمن الرحيم<br>${esc(t)}</div>`;
const foot = (id, lv, n, r) => `<div class="ft"><span>${r}</span><span>علم البيئة · الدرس ${no(id)} · المستوى ${LV[lv]}</span><span>صفحة ${n}</span></div>`;
const qs = (m, from) => m.map((q, i) => `<div class="q"><div><b>${from + i}</b><span>${esc(q[0])}</span></div><div class="o">${q[1].map((o, j) => `<div><b>${AB[j]}</b><span>${esc(o)}</span></div>`).join('')}</div></div>`).join('');
const pg = h => `<section class="p"><div class="f">${h}</div></section>`;
function pages(id, lv) {
  const X = EX[id][lv], t = LS.find(l => l.id === id).t, nm = X.m.length, nt = X.t.length;
  const a = X.m.map(q => AB[q[2]]), row = (s, f) => `<tr><td class="h">الفقرة</td>${s.map((_, i) => `<td class="h">${f + i}</td>`).join('')}</tr><tr><td class="h">الإجابة</td>${s.map(x => `<td class="c">${x}</td>`).join('')}</tr>`;
  const cell = i => `<td class="n">${i + 1}</td><td><span class="c">${a[i]})</span> ${esc(X.m[i][1][X.m[i][2]])}</td>`;
  return [
    pg(head(id, lv, t) + `<div class="nm"><span>اسم الطالب/ة:${N}</span><span>رقم الجلوس:${N}</span></div><table class="g"><tr><th>السؤال</th><th>الدرجة رقمًا</th><th>الدرجة كتابة</th><th>اسم المصحح/ة</th><th>التوقيع</th></tr>${[['الأول', nm], ['الثاني', nt], ['المجموع', nm + nt]].map(r => `<tr><td><b>${r[0]}</b></td><td>من ${r[1]}</td><td></td><td></td><td></td></tr>`).join('')}</table><h3>السؤال الأول: اختر الإجابة الصحيحة فيما يلي (من فقرة 1 إلى ${nm}):</h3>` + qs(X.m.slice(0, 8), 1) + foot(id, lv, 1, 'يتبع ←')),
    pg('<h3 style="margin-top:0">تابع السؤال الأول:</h3>' + qs(X.m.slice(8), 9) + `<h3 style="margin-top:22px">السؤال الثاني: ضع علامة ( ✓ ) أمام العبارة الصحيحة وعلامة ( ✗ ) أمام العبارة الخاطئة:</h3><table class="t">${X.t.map((q, i) => `<tr><td class="n">${nm + 1 + i}</td><td>${esc(q[0])}</td><td class="m">(       )</td></tr>`).join('')}</table><div class="end">انتهت الأسئلة، مع تمنياتنا لكم بالتوفيق</div>` + foot(id, lv, 2, '')),
    pg(head(id, lv, t, 1) + `<h3>السؤال الأول (درجة لكل فقرة):</h3><table class="k">${row(a.slice(0, 7), 1)}${row(a.slice(7), 8)}</table><table class="a2">${[0, 1, 2, 3, 4, 5, 6].map(i => `<tr>${cell(i)}${cell(i + 7)}</tr>`).join('')}</table><h3>السؤال الثاني (درجة لكل فقرة):</h3><table class="ak">${X.t.map((q, i) => `<tr><td class="n">${nm + 1 + i}</td><td class="s ${q[1] ? 'c' : 'w'}">${q[1] ? 'صح ✓' : 'خطأ ✗'}</td><td>${esc(q[0])}${q[2] ? `<br><span class="c">${q[1] ? 'التوضيح' : 'التصحيح'}: ${esc(q[2])}</span>` : ''}</td></tr>`).join('')}</table>` + foot(id, lv, 3, 'نموذج الإجابة'))
  ];
}
(async () => {
  const b = await chromium.launch(), jobs = LS.flatMap(l => ['e', 'h'].map(v => [l.id, v])), bad = [];
  const work = async () => {
    const p = await (await b.newContext({ viewport: { width: 794, height: 1122 }, deviceScaleFactor: 2 })).newPage();
    for (let j; (j = jobs.shift());) {
      const [id, lv] = j, P = pages(id, lv), nm = path.join(out, id + '-' + lv);
      const show = async h => { await p.setContent(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><title>علم البيئة ${id}</title><style>${css}</style></head><body>${h}</body></html>`); await p.evaluate(() => document.fonts.ready); };
      await show(P.join(''));
      const over = await p.$$eval('.f', a => a.map(f => f.scrollHeight - f.clientHeight).concat([...document.querySelectorAll('.o>div')].map(d => d.scrollWidth - d.clientWidth)).filter(x => x > 1).length);
      if (over) bad.push(id + lv);
      const S = await p.$$('.p');
      for (let k = 0; k < 3; k++) { const f = `${nm}-${k + 1}.png`; await S[k].screenshot({ path: f }); execFileSync('convert', [f, '+dither', '-colors', '32', '-strip', 'PNG8:' + f]); }
      await show(P[0] + P[1]); await p.pdf({ path: nm + '.pdf', preferCSSPageSize: true, printBackground: true });
      await show(P[2]); await p.pdf({ path: nm + '-key.pdf', preferCSSPageSize: true, printBackground: true });
    }
  };
  await Promise.all([1, 2, 3, 4].map(work)); await b.close();
  console.log('overflowing papers:', bad.join(' ') || 'none');
})();
