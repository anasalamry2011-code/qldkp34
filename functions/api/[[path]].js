/* Accounts API for بيئتي (Cloudflare Pages Functions + a D1 database bound as DB).
   No email or phone is collected. A forgotten password is reset with a recovery code shown once at sign-up.
   - The browser stretches the password (PBKDF2, 310,000 rounds) and sends only the result; it is salted and hashed again here.
   - Recovery codes hold 75 random bits plus a check character; only a salted hash is stored, and each code works once.
   - Sessions are random tokens in an HttpOnly cookie; only their hash is stored. */
const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const fail = (e, s = 400, x) => { throw Object.assign(new Error(e), { out: J({ e, ...x }, s) }); };
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
async function stretch(k, salt) {
  const m = await crypto.subtle.importKey('raw', enc.encode(k), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 10000 }, m, 256));
}

const DAYS = 90, COOKIE = '__Host-beeati', now = () => Math.floor(Date.now() / 1000);
const setCookie = (v, age) => ({ 'set-cookie': `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax` });

/* recovery code: 15 random characters + 1 check character, without look-alikes (I L O U) */
const AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const check = s => AB[[...s].reduce((a, c, i) => a + AB.indexOf(c) * (2 * i + 1), 7) % 32];
const newCode = () => { const s = [...rnd(15)].map(b => AB[b % 32]).join(''); return s + check(s); };
const readCode = v => {
  const s = String(v || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  if (s.length !== 16 || [...s].some(c => !AB.includes(c)) || check(s.slice(0, 15)) !== s[15]) fail('code');
  return s;
};
const readUser = v => { const u = String(v || '').normalize('NFKC').trim().toLowerCase(); if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(u)) fail('user'); return u; };
const readKey = v => { if (typeof v !== 'string' || !/^[0-9a-f]{64}$/.test(v)) fail('pass'); return v; };
const readState = v => { if (!v || typeof v !== 'object' || Array.isArray(v)) fail('state'); const s = JSON.stringify(v); if (s.length > 150000) fail('state', 413); return s; };

let ready;
const init = db => ready ||= db.batch([
  'CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, pw TEXT NOT NULL, rc TEXT NOT NULL, state TEXT NOT NULL, rev INTEGER NOT NULL, made INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, uid INTEGER NOT NULL, ends INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS sess_uid ON sessions(uid)',
  'CREATE TABLE IF NOT EXISTS tries(k TEXT PRIMARY KEY, n INTEGER NOT NULL, ends INTEGER NOT NULL)'
].map(q => db.prepare(q))).catch(e => { ready = null; throw e; });

/* counts an attempt before it is checked, so parallel guesses cannot slip through */
async function hit(db, key, max, mins) {
  const k = await sha(key), t = now();
  const r = await db.prepare('INSERT INTO tries(k,n,ends) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN ends<?3 THEN 1 ELSE n+1 END, ends=CASE WHEN ends<?3 THEN ?2 ELSE ends END RETURNING n,ends').bind(k, t + mins * 60, t).first();
  if (r.n > max) fail('slow', 429, { min: Math.max(1, Math.ceil((r.ends - t) / 60)) });
  return () => db.prepare('DELETE FROM tries WHERE k=?').bind(k).run();
}
const startSession = async (db, uid) => {
  const tok = hex(rnd(32));
  return { tok, q: db.prepare('INSERT INTO sessions(id,uid,ends) VALUES(?,?,?)').bind(await sha(tok), uid, now() + DAYS * 86400) };
};
const pack = u => ({ user: u.name, rev: u.rev, state: JSON.parse(u.state) });

export async function onRequest({ request: q, env, params }) {
  try {
    /* DB is the expected binding name; any other single D1 binding works too */
    const db = env.DB || Object.values(env).find(v => v && v.constructor && v.constructor.name === 'D1Database'), path = (params.path || []).join('/'), M = q.method + ' ' + path;
    if (!db) return J({ e: 'off' }, 503);
    let b = {};
    if (q.method !== 'GET') {
      if (q.headers.get('origin') !== new URL(q.url).origin || !/^application\/json/.test(q.headers.get('content-type') || '')) fail('origin', 403);
      const raw = await q.text(); if (raw.length > 200000) fail('state', 413);
      try { b = JSON.parse(raw); } catch (e) { fail('bad'); }
      if (!b || typeof b !== 'object') fail('bad');
    }
    await init(db);
    const ip = q.headers.get('cf-connecting-ip') || 'local';
    const tok = ((q.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-beeati=([0-9a-f]{64})/) || [])[1], sid = tok && await sha(tok);
    const me = async () => { const u = sid && await db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.id=? AND s.ends>?').bind(sid, now()).first(); return u || fail('login', 401); };
    /* the signed-in person proves the password again before a sensitive change */
    const prove = async k => { const u = await me(), ok = await hit(db, 'p|' + u.id, 8, 15); if (!same(await stretch(readKey(k), u.salt), u.pw)) fail('wrong', 401); await ok(); return u; };

    if (M === 'POST register') {
      const name = readUser(b.u), k = readKey(b.k), st = readState(b.state);
      await hit(db, 'r|' + ip, 60, 60);
      const salt = hex(rnd(16)), code = newCode();
      const u = await db.prepare('INSERT INTO users(name,salt,pw,rc,state,rev,made) VALUES(?,?,?,?,?,1,?) ON CONFLICT(name) DO NOTHING RETURNING id').bind(name, salt, await stretch(k, salt), await sha(salt + code), st, now()).first();
      if (!u) fail('taken', 409);
      const s = await startSession(db, u.id);
      await db.batch([s.q, db.prepare('DELETE FROM sessions WHERE ends<?').bind(now()), db.prepare('DELETE FROM tries WHERE ends<?').bind(now())]);
      return J({ user: name, rev: 1, code }, 200, setCookie(s.tok, DAYS * 86400));
    }
    if (M === 'POST login') {
      const name = readUser(b.u), k = readKey(b.k);
      await hit(db, 'i|' + ip, 200, 15); await hit(db, 'n|' + name, 100, 60);
      const ok = await hit(db, 'l|' + ip + '|' + name, 8, 15);
      const u = await db.prepare('SELECT * FROM users WHERE name=?').bind(name).first();
      const h = await stretch(k, u ? u.salt : 'nobody');   /* same work either way, so timing does not reveal names */
      if (!u || !same(h, u.pw)) fail('wrong', 401);
      await ok(); const s = await startSession(db, u.id); await s.q.run();
      return J(pack(u), 200, setCookie(s.tok, DAYS * 86400));
    }
    if (M === 'POST recover') {
      const name = readUser(b.u), code = readCode(b.code), k = readKey(b.k);
      await hit(db, 'i|' + ip, 200, 15);
      const ok = await hit(db, 'c|' + ip + '|' + name, 10, 30);
      const u = await db.prepare('SELECT * FROM users WHERE name=?').bind(name).first();
      const h = await sha((u ? u.salt : 'nobody') + code);
      if (!u || !same(h, u.rc)) fail('norec', 401);
      const salt = hex(rnd(16)), next = newCode();
      /* rc=? makes the code single-use even if two requests arrive together */
      const r = await db.prepare('UPDATE users SET salt=?,pw=?,rc=? WHERE id=? AND rc=?').bind(salt, await stretch(k, salt), await sha(salt + next), u.id, u.rc).run();
      if (!r.meta.changes) fail('norec', 401);
      await ok(); const s = await startSession(db, u.id);
      await db.batch([db.prepare('DELETE FROM sessions WHERE uid=?').bind(u.id), s.q]);
      return J({ ...pack(u), code: next }, 200, setCookie(s.tok, DAYS * 86400));
    }
    if (M === 'GET me') return J(pack(await me()));
    if (M === 'PUT state') {
      const u = await me(), st = readState(b.state);
      const r = await db.prepare('UPDATE users SET state=?,rev=rev+1 WHERE id=? AND rev=? RETURNING rev').bind(st, u.id, b.rev | 0).first();
      if (r) return J({ user: u.name, rev: r.rev });
      return J({ e: 'newer', ...pack(await me()) }, 409);
    }
    if (M === 'POST logout') { if (sid) await db.prepare('DELETE FROM sessions WHERE id=?').bind(sid).run(); return J({}, 200, setCookie('', 0)); }
    if (M === 'POST password') {
      const k = readKey(b.next), u = await prove(b.k), salt = hex(rnd(16)), next = newCode();
      await db.batch([db.prepare('UPDATE users SET salt=?,pw=?,rc=? WHERE id=?').bind(salt, await stretch(k, salt), await sha(salt + next), u.id), db.prepare('DELETE FROM sessions WHERE uid=? AND id<>?').bind(u.id, sid)]);
      return J({ code: next });
    }
    if (M === 'POST code') {
      const u = await prove(b.k), next = newCode();
      await db.prepare('UPDATE users SET rc=? WHERE id=?').bind(await sha(u.salt + next), u.id).run();
      return J({ code: next });
    }
    if (M === 'POST delete') {
      const u = await prove(b.k);
      await db.batch([db.prepare('DELETE FROM sessions WHERE uid=?').bind(u.id), db.prepare('DELETE FROM users WHERE id=?').bind(u.id)]);
      return J({}, 200, setCookie('', 0));
    }
    return J({ e: 'none' }, 404);
  } catch (e) {
    if (e.out) return e.out;
    console.error(e);
    return J({ e: 'server' }, 500);
  }
}
