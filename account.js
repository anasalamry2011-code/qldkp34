/* Sign-in, sign-up, forgotten password and the account page. Works with functions/api; without it the site stays a guest-only site. */
window.ACCOUNT = A => {
const { S, V, top1, esc, IC, toast, modal } = A, $ = s => document.querySelector(s), store = localStorage;
const get = k => { try { return store.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { v == null ? store.removeItem(k) : store.setItem(k, v); } catch (e) {} };
/* eco_user = whose progress this device holds; eco_in = signed in; eco_dirty = changes not sent yet */
const user = () => get('eco_in') ? get('eco_user') : null;
const LOCAL = ['intro', 'voice', 'th', 'fz', 'anim', 'rate', 'cap', 'mus', 'gsnd', 'cc'];
let busy = false, timer = 0, loading = false;

const MSG = { off: 'الحسابات لم تُفعّل في الموقع بعد. تقدر تكمل كزائر وتقدمك محفوظ في جهازك.', net: 'ما قدرنا نوصل للخادم. تأكد من الإنترنت وحاول مرة ثانية.', user: 'اسم المستخدم من 3 إلى 20 حرفًا أو رقمًا، بدون مسافات.', taken: 'هذا الاسم مستخدم، جرّب اسمًا ثانيًا.', wrong: 'اسم المستخدم أو كلمة السر غير صحيحة.', bad1: 'كلمة السر الحالية غير صحيحة.', code: 'الرمز غير مكتمل أو فيه حرف غلط. راجعه حرفًا حرفًا.', norec: 'اسم المستخدم أو رمز الاسترجاع غير صحيح. الرمز القديم ما يشتغل بعد ما يطلع لك رمز جديد.', login: 'انتهى دخولك، سجّل الدخول من جديد.' };
const say = (e, x) => e === 'slow' ? `محاولات كثيرة. انتظر ${x.min === 1 ? 'دقيقة' : x.min + ' دقيقة'} ثم حاول.` : MSG[e] || 'صار خطأ عندنا. حاول بعد شوي.';
async function api(m, p, b, keep) {
  let r, j;
  try { r = await fetch('api/' + p, { method: m, headers: b ? { 'content-type': 'application/json' } : {}, body: b && JSON.stringify(b), keepalive: !!keep }); } catch (e) { throw { e: 'net' }; }
  try { j = await r.json(); } catch (e) { throw { e: r.status >= 500 ? 'server' : 'off' }; }
  if (!r.ok) throw Object.assign({ status: r.status }, j);
  return j;
}
/* the password itself never leaves the device: only this slow one-way result does */
const norm = u => u.normalize('NFKC').trim().toLowerCase();
async function key(u, p) {
  const e = new TextEncoder(), m = await crypto.subtle.importKey('raw', e.encode(p.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('beeati.v1:' + norm(u)), iterations: 310000 }, m, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', clean = v => v.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
const codeOk = s => s.length === 16 && [...s].every(c => AB.includes(c)) && AB[[...s.slice(0, 15)].reduce((a, c, i) => a + AB.indexOf(c) * (2 * i + 1), 7) % 32] === s[15];

/* ---- progress: the account keeps one copy; two copies are joined without losing points ---- */
const mine = () => { const o = JSON.parse(JSON.stringify(S)); LOCAL.forEach(k => delete o[k]); return o; };
const obj = x => x && typeof x === 'object' && !Array.isArray(x);
const join = (a, b) => { if (a === undefined || a === null) return b; if (b === undefined || b === null) return a; if (obj(a) && obj(b)) { const o = { ...a }; for (const k in b) if (k !== '__proto__') o[k] = join(a[k], b[k]); return o; } if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b); if (typeof a === 'boolean' && typeof b === 'boolean') return a || b; if (Array.isArray(a) && Array.isArray(b)) return b.length > a.length ? b : a; return a || b; };
function put(o) { loading = true; const keep = {}; LOCAL.forEach(k => { if (S[k] !== undefined) keep[k] = S[k]; }); Object.keys(S).forEach(k => delete S[k]); const z = { xp: 0, pro: false, ...(obj(o) ? o : {}), ...keep }; ['done', 'best', 'st', 'days', 'err', 'bdg'].forEach(k => { if (!obj(z[k])) z[k] = {}; }); z.xp = +z.xp || 0; Object.assign(S, z); A.save(); A.hdr(); loading = false; }
const mark = (u, rev) => { set('eco_user', u); set('eco_in', '1'); set('eco_rev', rev); };
/* first sign-in keeps a guest's progress; someone else's leftover progress is never mixed in */
function enter(r) { const was = get('eco_user'), n = norm(r.user), mix = !was || was === n; put(mix ? { ...join(mine(), r.state), ...(obj(r.state) && r.state.name ? { name: r.state.name } : {}) } : r.state); mark(n, r.rev); set('eco_dirty', mix ? '1' : null); if (mix) push(); tile(); }
async function push(keep) {
  clearTimeout(timer); if (busy || !user() || !get('eco_dirty')) return; busy = true;
  try { for (let i = 0; i < 3; i++) { set('eco_dirty', null); try { const r = await api('PUT', 'state', { rev: +get('eco_rev') || 0, state: mine() }, keep); set('eco_rev', r.rev); break; } catch (e) { set('eco_dirty', '1'); if (e.e !== 'newer') throw e; put(join(mine(), e.state)); set('eco_rev', e.rev); } } }
  catch (e) { if (e.status === 401) { set('eco_in', null); tile(); } }
  busy = false;
}
async function pull() { if (!user()) return; try { const r = await api('GET', 'me'); if (String(r.rev) !== get('eco_rev')) { put(get('eco_dirty') ? join(mine(), r.state) : r.state); set('eco_rev', r.rev); if (/^(#home)?$/.test(location.hash)) A.route(); } push(); } catch (e) { if (e.status === 401) { set('eco_in', null); tile(); } } }
const changed = () => { if (loading || !user()) return; set('eco_dirty', '1'); clearTimeout(timer); timer = setTimeout(push, 4000); };
addEventListener('visibilitychange', () => { if (document.hidden) push(true); });
addEventListener('online', () => push());

/* ---- pages ---- */
const field = (id, t, o = {}) => `<div class="fl"><label for="${id}">${t}</label><div class="fi2"><input class="in" id="${id}" type="${o.pw ? 'password' : 'text'}" autocomplete="${o.ac || 'off'}" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="${o.max || 100}"${o.ltr ? ' dir="ltr"' : ' dir="auto"'} required>${o.pw ? `<button type="button" class="eye" data-eye="${id}" aria-pressed="false">إظهار</button>` : ''}</div>${o.h ? `<small>${o.h}</small>` : ''}</div>`;
const LEAF = '<svg class="alogo" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="11" fill="#0B7A4B"/><path d="M9 24C8 13 15 8 26 8c0 11-5 17-15 16" fill="#FFC531"/><path d="M8 27 19 15" stroke="#0B7A4B" stroke-width="2.4" stroke-linecap="round"/></svg>';
const shell = (t, d, body, foot) => { V.innerHTML = top1(t, 'more') + `<div class="auth card">${LEAF}<p class="mute">${d}</p><form id="af2" novalidate>${body}<p class="aerr" id="ae" role="alert"></p></form>${foot}</div>`; V.onclick = e => { const b = e.target.closest('[data-eye]'); if (!b) return; const i = $('#' + b.dataset.eye), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'إخفاء' : 'إظهار'; b.setAttribute('aria-pressed', on); }; };
const err = m => { const e = $('#ae'); if (e) e.textContent = m; };
/* runs the form once at a time and shows a plain message when something is wrong */
const onSubmit = (go, fix = {}) => { const f = $('#af2'); f.onsubmit = async ev => { ev.preventDefault(); const b = f.querySelector('[type=submit]'); if (b.disabled) return; const t = b.textContent; err(''); b.disabled = true; b.textContent = 'لحظة…'; try { await go(); } catch (e) { if (!e || !e.e) console.error(e); const c = e && (fix[e.e] || e.e); if (f.isConnected) err(e && e.m || say(c, e || {})); } b.disabled = false; b.textContent = t; }; };
const stop = m => { throw { e: 'm', m }; };
const WEAK = /^(.)\1+$|^(0?123456789?0?|12345678|87654321|password\d*|qwerty\w*|11223344|abcd1234)$/i;
const goodPass = (u, p, p2) => { if (p.length < 8) stop('كلمة السر 8 أحرف أو أكثر.'); if (WEAK.test(p) || norm(p) === norm(u)) stop('كلمة السر سهلة التخمين، اختر غيرها.'); if (p !== p2) stop('كلمتا السر غير متطابقتين.'); };
/* three names are required; عبد الله and أبو بكر count as one name, and بن / بنت / آل are not counted */
const names = n => n.split(' ').filter((w, i, a) => !/^(بن|ابن|بنت|آل|ال)$/.test(w) && !(i && /^(عبد|أبو|ابو|أم|ام)$/.test(a[i - 1]))).length;
const readName = () => { const n = $('#ln').value.normalize('NFKC').trim().replace(/\s+/g, ' '), bad = m => { $('#ln').focus(); stop(m); }; if (!n) bad('اكتب اسمك الثلاثي.'); if (!/^\p{L}[\p{L}\p{M}' -]{1,59}$/u.test(n)) bad('اكتب اسمك بالحروف فقط.'); if (names(n) < 3) bad('اكتب اسمك الثلاثي: اسمك واسم أبوك واسم العائلة.'); return n; };
const NAME = () => field('ln', 'اسمك الثلاثي', { ac: 'name', max: 60, h: 'اسمك واسم أبوك واسم العائلة. يظهر كامل في شهادتك، ونرحب فيك باسمك الأول.' });
const goodUser = u => { if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(norm(u))) stop(MSG.user); };

function vLogin() {
  if (user()) return vAccount();
  shell('تسجيل الدخول', 'ادخل حسابك عشان تكمل من أي جهاز.', field('lu', 'اسم المستخدم', { ac: 'username', max: 20 }) + field('lp', 'كلمة السر', { pw: 1, ac: 'current-password' }) + '<button class="btn w" type="submit">دخول</button>', '<div class="alinks"><a href="#forgot">نسيت كلمة السر؟</a><a href="#register">حساب جديد</a></div><a class="btn alt w" href="#home">أكمل كزائر</a>');
  onSubmit(async () => { const u = $('#lu').value, p = $('#lp').value; goodUser(u); if (!p) stop('اكتب كلمة السر.'); enter(await api('POST', 'login', { u: norm(u), k: await key(u, p) })); toast('هلا ' + (S.name ? A.first(S.name) : get('eco_user'))); location.hash = 'home'; });
}
function vRegister() {
  if (user()) return vAccount();
  shell('حساب جديد', 'ما نطلب بريدًا ولا رقم جوال. نقاطك الحالية تنتقل معك.', NAME() + field('lu', 'اسم المستخدم', { ac: 'username', max: 20, h: 'تدخل به لحسابك، مثل: anas11. بدون مسافات.' }) + field('lp', 'كلمة السر', { pw: 1, ac: 'new-password', h: '8 أحرف أو أكثر.' }) + field('lq', 'أعد كلمة السر', { pw: 1, ac: 'new-password' }) + '<button class="btn w" type="submit">أنشئ الحساب</button>', '<div class="alinks"><a href="#login">عندي حساب</a></div>');
  onSubmit(async () => { const n = readName(), u = $('#lu').value, p = $('#lp').value; goodUser(u); goodPass(u, p, $('#lq').value);
    const was = get('eco_user'), clean0 = { ...(was ? { xp: 0 } : mine()), name: n };
    const r = await api('POST', 'register', { u: norm(u), k: await key(u, p), state: clean0 }); if (was) put(clean0); else { S.name = n; A.save(); } mark(r.user, r.rev); set('eco_dirty', null); tile(); showCode(r.code, 'تم إنشاء حسابك'); });
}
function vForgot() {
  shell('استرجاع الحساب', 'اكتب رمز الاسترجاع اللي ظهر لك وقت إنشاء الحساب، واختر كلمة سر جديدة.', field('lu', 'اسم المستخدم', { ac: 'username', max: 20 }) + field('lc', 'رمز الاسترجاع', { ltr: 1, max: 24, h: '16 حرفًا ورقمًا، مثل: ABCD-1234-EFGH-5678' }) + field('lp', 'كلمة السر الجديدة', { pw: 1, ac: 'new-password', h: '8 أحرف أو أكثر.' }) + field('lq', 'أعد كلمة السر', { pw: 1, ac: 'new-password' }) + '<button class="btn w" type="submit">غيّر كلمة السر</button>', '<div class="alinks"><a href="#login">رجوع لتسجيل الدخول</a></div><details class="ahelp"><summary>ضاع الرمز أيضًا؟</summary><p>إذا كان حسابك مفتوحًا في جهاز ثانٍ، افتح «حسابي» هناك وأنشئ رمزًا جديدًا بكلمة السر. غير كذا ما نقدر نرجّع الحساب، لأننا ما نحفظ كلمة السر ولا الرمز.</p></details>');
  $('#lc').oninput = e => { const i = e.target, atEnd = i.selectionStart === i.value.length; if (atEnd) i.value = (clean(i.value).slice(0, 16).match(/.{1,4}/g) || []).join('-'); };
  onSubmit(async () => { const u = $('#lu').value, c = clean($('#lc').value), p = $('#lp').value; goodUser(u); if (!codeOk(c)) stop(MSG.code); goodPass(u, p, $('#lq').value);
    const r = await api('POST', 'recover', { u: norm(u), code: c, k: await key(u, p) }); enter(r); showCode(r.code, 'تغيّرت كلمة السر'); });
}
function showCode(code, t) {
  const c = code.match(/.{4}/g).join('-');
  V.onclick = null; V.innerHTML = top1(t) + `<div class="auth card">${LEAF}<h2>رمز الاسترجاع</h2><p>هذا الرمز هو طريقتك الوحيدة لاسترجاع الحساب إذا نسيت كلمة السر. <b>يظهر مرة واحدة فقط</b>، فاكتبه في ورقة أو صوّره.</p><div class="rcode" dir="ltr">${c}</div><div class="row c"><button class="btn alt" id="cc">نسخ الرمز</button></div><label class="ack"><input type="checkbox" id="ck"> حفظت الرمز في مكان آمن</label><button class="btn w" id="cg" disabled>متابعة</button></div>`;
  $('#cc').onclick = async () => { try { await navigator.clipboard.writeText(c); toast('تم النسخ'); } catch (e) { toast('حدّد الرمز وانسخه يدويًا'); } };
  $('#ck').onchange = e => { $('#cg').disabled = !e.target.checked; }; $('#cg').onclick = () => { location.hash = 'home'; }; scrollTo(0, 0);
}
function vAccount() {
  if (!user()) return vLogin();
  V.onclick = null;
  V.innerHTML = top1('حسابي', 'more') + `<div class="set"><div><span>اسمك</span><span class="row nw"><b>${esc(S.name || 'غير مكتوب')}</b><button class="btn sm alt" data-a="name">تعديل</button></span></div><div><span>اسم المستخدم</span><b dir="auto">${esc(user())}</b></div><div><span>نقاطك<small>تنحفظ في حسابك تلقائيًا</small></span><b>${S.xp}</b></div><div><span>كلمة السر</span><button class="btn sm alt" data-a="password">تغيير</button></div><div><span>رمز الاسترجاع<small>الرمز الجديد يلغي القديم</small></span><button class="btn sm alt" data-a="code">رمز جديد</button></div><div><span>الخروج من هذا الجهاز</span><button class="btn sm" data-a="out">تسجيل الخروج</button></div><div><span>حذف الحساب<small>يحذف حسابك وتقدمك نهائيًا</small></span><button class="btn sm red" data-a="delete">حذف</button></div></div>`;
  V.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'out') return out(b); if (a === 'name') return askName(vAccount); sure(a); };
}
/* accounts made before the full name was required are asked for it on the home page */
function askName(then) {
  modal(`<h2>وش اسمك الثلاثي؟</h2><form id="af2" class="auth" novalidate>${NAME()}<p class="aerr" id="ae" role="alert"></p><button class="btn w" type="submit">حفظ</button></form>`);
  $('#ln').value = S.name || ''; onSubmit(async () => { S.name = readName(); A.save(); push(); $('#modal').hidden = true; then(); });
}
const needName = () => { if (user() && (!S.name || names(S.name.trim().replace(/\s+/g, ' ')) < 3) && $('#modal').hidden && /^(#home)?$/.test(location.hash)) askName(A.route); };
/* the leftover progress is cleared so the next person on a shared device starts clean */
const wipe = () => { ['eco_in', 'eco_user', 'eco_rev', 'eco_dirty'].forEach(k => set(k, null)); put({}); tile(); };
async function out(b) {
  b.disabled = true; set('eco_dirty', '1'); while (busy) await new Promise(r => setTimeout(r, 100)); await push();
  if (user() && get('eco_dirty')) { b.disabled = false; return toast('ما قدرنا نحفظ تقدمك، تأكد من الإنترنت ثم اخرج'); }
  try { await api('POST', 'logout', {}); } catch (e) { b.disabled = false; return toast(say(e.e, e)); }
  wipe(); toast('تم تسجيل الخروج'); location.hash = 'login';
}
function sure(a) {
  const T = { password: ['تغيير كلمة السر', 'غيّرها'], code: ['رمز استرجاع جديد', 'أنشئ الرمز'], delete: ['حذف الحساب نهائيًا؟', 'احذف حسابي'] }[a];
  modal(`<h2>${T[0]}</h2><form id="af2" class="auth" novalidate><input type="text" autocomplete="username" value="${esc(user())}" hidden>${field('p0', 'كلمة السر الحالية', { pw: 1, ac: 'current-password' })}${a === 'password' ? field('p1', 'كلمة السر الجديدة', { pw: 1, ac: 'new-password', h: '8 أحرف أو أكثر.' }) + field('p2', 'أعد كلمة السر', { pw: 1, ac: 'new-password' }) : ''}<p class="aerr" id="ae" role="alert"></p><button class="btn w${a === 'delete' ? ' red' : ''}" type="submit">${T[1]}</button><button class="btn alt w" type="button" data-close>إلغاء</button></form>`);
  $('#af2').querySelectorAll('[data-eye]').forEach(b => { b.onclick = () => { const i = $('#' + b.dataset.eye), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'إخفاء' : 'إظهار'; }; });
  onSubmit(async () => { const u = user(), p = $('#p0').value, x = {}; if (!p) stop('اكتب كلمة السر الحالية.'); if (a === 'password') { goodPass(u, $('#p1').value, $('#p2').value); x.next = await key(u, $('#p1').value); }
    const r = await api('POST', a, { k: await key(u, p), ...x }); $('#modal').hidden = true;
    if (a === 'delete') { wipe(); toast('تم حذف الحساب'); location.hash = 'home'; } else showCode(r.code, a === 'password' ? 'تغيّرت كلمة السر' : 'رمزك الجديد'); }, { wrong: 'bad1' });
}
const tile = () => { const a = $('#hacc'); if (a) { a.classList.toggle('in1', !!user()); a.setAttribute('aria-label', user() ? 'حسابي' : 'تسجيل الدخول'); } };
tile(); pull();
return { needName, vLogin, vRegister, vForgot, vAccount, changed, user };
};
