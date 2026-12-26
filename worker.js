// TAJ PDT sync server - Cloudflare Worker + D1 database.
// Needs: a D1 binding named DB, and the variables SECRET, ADMIN_USER, ADMIN_PASSWORD.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization,content-type',
  'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'access-control-max-age': '86400'
};
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'content-type': 'application/json' } });
const TX = (t, s = 200) => new Response(t, { status: s, headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8' } });
const ER = (m, s = 400) => J({ error: m }, s);
const te = new TextEncoder(), td = new TextDecoder();
const hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const b64u = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const rnd = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)));

async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, te.encode(msg)));
}
async function pbk(pw, salt) {
  const k = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(salt), iterations: 100000 }, k, 256)));
}
async function mint(env, name) {
  const body = b64u(te.encode(JSON.stringify({ u: name, e: Date.now() + 14 * 864e5 })));
  return body + '.' + b64u(await hmac(env.SECRET, body));
}
// Returns the current user row (role and branches always come from the database)
async function auth(env, req) {
  const a = req.headers.get('authorization') || '';
  const t = a.startsWith('Bearer ') ? a.slice(7) : '';
  const [body, sig] = t.split('.');
  if (!body || !sig) return null;
  if (b64u(await hmac(env.SECRET, body)) !== sig) return null;
  let p; try { p = JSON.parse(td.decode(unb64u(body))); } catch (e) { return null; }
  if (!p || p.e < Date.now()) return null;
  const u = await env.DB.prepare('SELECT username, role, branches, perm FROM users WHERE username = ?').bind(p.u).first();
  return u || null;
}
const pub = u => ({ u: u.username, role: u.role, br: JSON.parse(u.branches || '[]'), perm: JSON.parse(u.perm || '{}') });

let ready = false;
async function init(env) {
  if (ready) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, role TEXT NOT NULL DEFAULT \'user\', branches TEXT NOT NULL DEFAULT \'[]\', perm TEXT NOT NULL DEFAULT \'{}\', salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS blobs (name TEXT NOT NULL, part INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (name, part))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS counts (branch TEXT NOT NULL, sheet TEXT NOT NULL, username TEXT NOT NULL, data TEXT NOT NULL, items INTEGER, qty REAL, ts INTEGER, PRIMARY KEY (branch, sheet, username))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS fails (k TEXT PRIMARY KEY, n INTEGER, t INTEGER)')
  ]);
  ready = true;
}

async function login(env, req) {
  let b; try { b = await req.json(); } catch (e) { return ER('Bad request'); }
  const name = String(b.u || '').trim().toLowerCase(), pw = String(b.p || '');
  if (!name || !pw) return ER('Enter username and password', 400);
  const f = await env.DB.prepare('SELECT n, t FROM fails WHERE k = ?').bind(name).first();
  const recent = f && Date.now() - f.t < 6e5;
  if (recent && f.n >= 8) return ER('Too many attempts. Try again in a few minutes.', 429);
  let u = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(name).first();
  if (!u) {
    // First start: the admin account is created from the ADMIN_USER / ADMIN_PASSWORD variables.
    const c = await env.DB.prepare('SELECT COUNT(*) AS c FROM users').first();
    if (c.c === 0 && name === String(env.ADMIN_USER || 'admin').toLowerCase() && env.ADMIN_PASSWORD && pw === env.ADMIN_PASSWORD) {
      const salt = rnd();
      await env.DB.prepare('INSERT INTO users (username, role, branches, perm, salt, hash, created) VALUES (?,?,?,?,?,?,?)')
        .bind(name, 'admin', '[]', '{}', salt, await pbk(pw, salt), Date.now()).run();
      u = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(name).first();
    }
  }
  if (!u || (await pbk(pw, u.salt)) !== u.hash) {
    await env.DB.prepare('INSERT OR REPLACE INTO fails (k, n, t) VALUES (?,?,?)').bind(name, (recent ? f.n : 0) + 1, Date.now()).run();
    return ER('Wrong username or password', 401);
  }
  await env.DB.prepare('DELETE FROM fails WHERE k = ?').bind(name).run();
  return J({ token: await mint(env, name), user: pub(u) });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url), path = url.pathname, m = req.method;
    try {
      await init(env);
      if (path === '/api/ping') return J({ ok: true });
      if (path === '/api/login' && m === 'POST') return await login(env, req);
      const me = await auth(env, req);
      if (!me) return ER('Please log in again', 401);
      const admin = me.role === 'admin';

      if (path === '/api/meta' && m === 'GET') {
        const r = await env.DB.prepare('SELECT k, v FROM meta WHERE k IN (\'data_v\',\'data_parts\')').all();
        const o = {}; (r.results || []).forEach(x => o[x.k] = +x.v);
        return J({ v: o.data_v || 0, parts: o.data_parts || 0 });
      }
      let g;
      if ((g = path.match(/^\/api\/data\/(\d+)$/)) && m === 'GET') {
        const r = await env.DB.prepare('SELECT data FROM blobs WHERE name = \'master\' AND part = ?').bind(+g[1]).first();
        return r ? TX(r.data) : ER('No such part', 404);
      }
      if (path === '/api/counts' && m === 'POST') {
        const b = await req.json();
        const branch = String(b.branch || ''), sheet = String(b.sheet || '');
        if (!branch || !sheet || !Array.isArray(b.items)) return ER('Bad request');
        const allowed = JSON.parse(me.branches || '[]');
        if (!admin && allowed.length && !allowed.includes(branch)) return ER('You cannot upload counts for this branch', 403);
        const items = b.items.map(x => [String(x[0]), +x[1] || 0]);
        const data = JSON.stringify(items);
        if (data.length > 1900000) return ER('Too many items in one sheet (limit about 60,000)', 413);
        const qty = items.reduce((a, x) => a + x[1], 0);
        await env.DB.prepare('INSERT OR REPLACE INTO counts (branch, sheet, username, data, items, qty, ts) VALUES (?,?,?,?,?,?,?)')
          .bind(branch, sheet, me.username, data, items.length, qty, Date.now()).run();
        return J({ ok: true, items: items.length });
      }

      // ----- admin only from here -----
      if (!admin) return ER('Admin only', 403);

      if ((g = path.match(/^\/api\/admin\/data\/(\d+)$/)) && m === 'PUT') {
        const t = await req.text();
        if (t.length > 1500000) return ER('Part too large', 413);
        await env.DB.prepare('INSERT OR REPLACE INTO blobs (name, part, data) VALUES (\'next\', ?, ?)').bind(+g[1], t).run();
        return J({ ok: true });
      }
      if (path === '/api/admin/commit' && m === 'POST') {
        const b = await req.json(), v = +b.v, n = +b.parts;
        if (!v || !n) return ER('Bad request');
        const have = await env.DB.prepare('SELECT COUNT(*) AS c FROM blobs WHERE name = \'next\' AND part < ?').bind(n).first();
        if (have.c !== n) return ER('Some parts are missing. Publish again.');
        await env.DB.batch([
          env.DB.prepare('DELETE FROM blobs WHERE name = \'master\''),
          env.DB.prepare('INSERT INTO blobs (name, part, data) SELECT \'master\', part, data FROM blobs WHERE name = \'next\' AND part < ?').bind(n),
          env.DB.prepare('DELETE FROM blobs WHERE name = \'next\''),
          env.DB.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (\'data_v\', ?)').bind(String(v)),
          env.DB.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (\'data_parts\', ?)').bind(String(n))
        ]);
        return J({ ok: true, v, parts: n });
      }
      if (path === '/api/admin/users' && m === 'GET') {
        const r = await env.DB.prepare('SELECT username, role, branches, perm FROM users ORDER BY username').all();
        return J((r.results || []).map(pub));
      }
      if (path === '/api/admin/users' && (m === 'POST' || m === 'PUT')) {
        const b = await req.json(), name = String(b.u || '').trim().toLowerCase();
        if (!/^[a-z0-9._-]{2,30}$/.test(name)) return ER('Username: 2-30 letters, numbers, . _ -');
        const role = b.role === 'admin' ? 'admin' : 'user';
        const br = JSON.stringify(Array.isArray(b.br) ? b.br.map(String) : []);
        const perm = JSON.stringify({ ux: !!(b.perm && b.perm.ux), uv: !!(b.perm && b.perm.uv) });
        const ex = await env.DB.prepare('SELECT username, role FROM users WHERE username = ?').bind(name).first();
        if (m === 'POST') {
          if (ex) return ER('That username already exists', 409);
          if (String(b.p || '').length < 6) return ER('Password: minimum 6 characters');
          const salt = rnd();
          await env.DB.prepare('INSERT INTO users (username, role, branches, perm, salt, hash, created) VALUES (?,?,?,?,?,?,?)')
            .bind(name, role, br, perm, salt, await pbk(String(b.p), salt), Date.now()).run();
        } else {
          if (!ex) return ER('No such user', 404);
          if (ex.role === 'admin' && role !== 'admin') {
            const c = await env.DB.prepare('SELECT COUNT(*) AS c FROM users WHERE role = \'admin\'').first();
            if (c.c <= 1) return ER('You cannot remove the last admin');
          }
          await env.DB.prepare('UPDATE users SET role = ?, branches = ?, perm = ? WHERE username = ?').bind(role, br, perm, name).run();
          if (b.p) {
            if (String(b.p).length < 6) return ER('Password: minimum 6 characters');
            const salt = rnd();
            await env.DB.prepare('UPDATE users SET salt = ?, hash = ? WHERE username = ?').bind(salt, await pbk(String(b.p), salt), name).run();
          }
        }
        return J({ ok: true });
      }
      if (path === '/api/admin/users' && m === 'DELETE') {
        const name = String(url.searchParams.get('u') || '').toLowerCase();
        if (name === me.username) return ER('You cannot delete your own account');
        await env.DB.prepare('DELETE FROM users WHERE username = ?').bind(name).run();
        return J({ ok: true });
      }
      if (path === '/api/admin/counts' && m === 'GET') {
        const r = await env.DB.prepare('SELECT branch, sheet, username, items, qty, ts FROM counts ORDER BY ts DESC LIMIT 500').all();
        return J(r.results || []);
      }
      if (path === '/api/admin/count' && m === 'GET') {
        const r = await env.DB.prepare('SELECT data, ts FROM counts WHERE branch = ? AND sheet = ? AND username = ?')
          .bind(url.searchParams.get('branch') || '', url.searchParams.get('sheet') || '', url.searchParams.get('user') || '').first();
        return r ? J({ items: JSON.parse(r.data), ts: r.ts }) : ER('Not found', 404);
      }
      if (path === '/api/admin/count' && m === 'DELETE') {
        await env.DB.prepare('DELETE FROM counts WHERE branch = ? AND sheet = ? AND username = ?')
          .bind(url.searchParams.get('branch') || '', url.searchParams.get('sheet') || '', url.searchParams.get('user') || '').run();
        return J({ ok: true });
      }
      return ER('Not found', 404);
    } catch (e) {
      return ER('Server error: ' + (e && e.message ? e.message : e), 500);
    }
  }
};
