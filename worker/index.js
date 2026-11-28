// JasNotes on Cloudflare: the Worker serves the app (static files) and the API.
// Auth (one Durable Object) holds accounts, sign-in sessions and which account each share link belongs to.
// Account (one Durable Object per account) holds that account's notes, items, pictures, thumbnails and links,
// and runs the live rooms (hibernating WebSockets, so an open note costs nothing while nobody is typing).
import { DurableObject } from 'cloudflare:workers';

const MB = 1024 * 1024, DEFAULT_LIMIT_MB = 50, SESSION_DAYS = 30, TRASH_DAYS = 30;
const MAX_BOARD_MB = 50, MAX_IMAGE_MB = 20, SHARE_UPLOAD_MB = 200, GUEST_UPLOADS = 60, CHUNK = 1.9 * MB;
const USER_RE = /^[a-zA-Z0-9_.-]{3,32}$/, ID_RE = /^[a-z0-9]{6,40}$/, IMG_RE = /^[a-f0-9]{32}\.(png|jpg|webp|gif)$/;
const TOKEN_RE = /^[a-f0-9]{32}$/, CLIENT_RE = /^[a-z0-9]{6,40}$/, TID_RE = /^([a-z0-9]{6,40})-(\d{10,15})$/;
const PAPERS = ['auto', 'white', 'ivory', 'gray', 'black', 'oled'];
const PAGE_SIZES = ['letter', 'a4', 'a5', 'legal', 'a3', 'tabloid'];
const BGS = ['dots', 'grid', 'graph', 'iso', 'lines', 'blank', 'margin', 'cornell', 'todo', 'planner', 'daily', 'music'];
const SHARE_DAYS = [0, 1, 7, 30];
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const WINDOW = 15 * 60e3;

const json = (d, status = 200, headers = {}) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json', ...headers } });
const err = (status, error, extra) => json({ error, ...extra }, status);
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const enc = s => new TextEncoder().encode(s);
const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async s => toHex(await crypto.subtle.digest('SHA-256', enc(s)));
const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const ipOf = req => req.headers.get('cf-connecting-ip') || 'local';
const cleanFolder = f => String(f == null ? '' : f).replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
function getCookie(req, name) {
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return null; }
  }
  return null;
}
// read a body, refusing anything past `max` bytes before reading it all
async function body(req, max, kind = 'json') {
  if (+(req.headers.get('content-length') || 0) > max) throw Object.assign(new Error('Too big'), { status: 413 });
  const buf = await req.arrayBuffer();
  if (buf.byteLength > max) throw Object.assign(new Error('Too big'), { status: 413 });
  if (kind === 'raw') return new Uint8Array(buf);
  try { return JSON.parse(new TextDecoder().decode(buf) || '{}') || {}; } catch { throw Object.assign(new Error('Bad JSON'), { status: 400 }); }
}

// ---------- passwords ----------
// ponytail: 30k PBKDF2 rounds fit the free plan's 10 ms CPU per request; raise ITER on Workers Paid (old hashes keep working).
// Passwords moved from the old server are bcrypt, too slow to check here: those accounts set a new one once.
const ITER = 30000;
async function pbkdf2(pw, salt, iter) {
  const k = await crypto.subtle.importKey('raw', enc(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256));
}
async function hashPw(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await pbkdf2(pw, salt, ITER))}`;
}
async function checkPw(pw, stored) {
  const [kind, it, s, h] = String(stored || '').split('$');
  if (kind !== 'pbkdf2') { await pbkdf2(pw, new Uint8Array(16), ITER); return false; } // same time either way
  const got = await pbkdf2(pw, unb64(s), +it), want = unb64(h);
  return got.length === want.length && crypto.subtle.timingSafeEqual(got, want);
}
const isLegacy = u => !String(u.hash || '').startsWith('pbkdf2$');

function cleanPage(p, fallback) {
  if (!p || typeof p !== 'object') return fallback || { size: 'infinite' };
  if (!PAGE_SIZES.includes(p.size)) return { size: 'infinite' };
  const count = Math.max(1, Math.min(500, parseInt(p.count, 10) || 1)), out = { size: p.size, landscape: !!p.landscape, count };
  if (Array.isArray(p.sizes)) {
    const sizes = p.sizes.slice(0, count).map(z => Array.isArray(z) && z.length === 2 && z.every(n => Number.isFinite(n) && n >= 100 && n <= 5000) ? [Math.round(z[0]), Math.round(z[1])] : null);
    while (sizes.length && !sizes[sizes.length - 1]) sizes.pop();
    if (sizes.length) out.sizes = sizes;
  }
  return out;
}
function cleanLayers(v, prev) {
  if (!Array.isArray(v)) return prev;
  const out = v.slice(0, 20).map((L, i) => ({
    id: String((L && L.id) || 'L' + i).slice(0, 40), name: String((L && L.name) || 'Layer ' + (i + 1)).slice(0, 40),
    op: Math.min(1, Math.max(0.05, Number(L && L.op) || 1)), hidden: !!(L && L.hidden),
  }));
  return out.length ? out : prev;
}
function noteTexts(list) {
  const out = [];
  for (const it of list) {
    if (it && typeof it.text === 'string' && it.text) out.push(it.text);
    if (it && it.type === 'table' && Array.isArray(it.cells)) for (const row of it.cells) for (const c of row || []) if (c) out.push(String(c));
  }
  return out;
}

// ---------- the Worker ----------
const AUTH_ROUTES = /^\/api\/(state|setup|signup|login|logout|logout-all|sessions|password|backup|admin\/|migrate\/)/;
const whoCache = new Map(); // ponytail: 30 s per-isolate cache of session -> account; a sign-out elsewhere can take 30 s to reach this isolate
export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p.startsWith('/s/')) return Response.redirect(url.origin + '/?s=' + encodeURIComponent(p.slice(3)), 302);
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method !== 'GET' && req.method !== 'HEAD') { // state-changing requests must come from our own origin
      const o = req.headers.get('origin');
      if (o) try { if (new URL(o).host !== url.host) return err(403, 'Bad origin'); } catch { return err(403, 'Bad origin'); }
    }
    let res;
    try { res = await api(req, env, p); } catch (e) { console.error(e); res = err(500, 'Something went wrong on the server'); }
    if (res.webSocket) return res;
    const h = new Headers(res.headers);
    h.set('X-Content-Type-Options', 'nosniff'); h.set('X-Frame-Options', 'DENY'); h.set('Referrer-Policy', 'same-origin');
    h.set('Strict-Transport-Security', 'max-age=31536000');
    if (!h.has('Cache-Control')) h.set('Cache-Control', 'no-store'); // account and note data is never cached
    return new Response(res.body, { status: res.status, headers: h });
  },
};
async function api(req, env, p) {
  const auth = env.AUTH.get(env.AUTH.idFromName('auth'));
  if (AUTH_ROUTES.test(p)) return auth.fetch(req);
  const fwd = new Request(req);
  for (const k of [...fwd.headers.keys()]) if (k.startsWith('x-jn-')) fwd.headers.delete(k);
  const m = p.match(/^\/api\/s\/([^/]+)/);
  if (m) {
    const s = await auth.shareOwner(m[1]);
    if (!s) return err(404, 'This link has expired or been turned off');
    fwd.headers.set('x-jn-user', s.owner); fwd.headers.set('x-jn-limit', String(s.limit)); fwd.headers.set('x-jn-token', m[1]);
    return account(env, s.owner).fetch(fwd);
  }
  const tok = getCookie(req, 'jn_sid');
  if (!tok) return err(401, 'Not logged in');
  let who = whoCache.get(tok);
  if (!who || who.at < Date.now() - 30e3) {
    who = await auth.who(tok);
    if (!who) { whoCache.delete(tok); return err(401, 'Not logged in'); }
    who.at = Date.now(); whoCache.set(tok, who);
    if (whoCache.size > 500) whoCache.delete(whoCache.keys().next().value);
  }
  fwd.headers.set('x-jn-user', who.user); fwd.headers.set('x-jn-limit', String(who.limit)); fwd.headers.set('x-jn-admin', who.owner ? '1' : '');
  return account(env, who.user).fetch(fwd);
}
const account = (env, user) => env.ACCOUNT.get(env.ACCOUNT.idFromName('u:' + user));

// small key/value table both Durable Objects use for their JSON blobs
class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)');
  }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  one(q, ...a) { return this.all(q, ...a)[0]; }
  get(k, fallback) { const r = this.one('SELECT v FROM kv WHERE k=?', k); return r ? JSON.parse(r.v) : fallback; }
  put(k, v) { this.sql.exec('INSERT OR REPLACE INTO kv(k, v) VALUES(?, ?)', k, JSON.stringify(v)); }
}

// ---------- accounts, sessions, share-link index ----------
export class Auth extends Store {
  constructor(ctx, env) {
    super(ctx, env);
    this.users = this.get('users', {});       // username -> { name, hash, created, limitMB? }
    this.sessions = this.get('sessions', {}); // sha256(token) -> { user, exp }
    this.tokens = this.get('tokens', {});     // share token -> owner
    this.fails = new Map();
  }
  saveUsers() { this.put('users', this.users); }
  saveSessions() {
    const now = Date.now(); for (const k in this.sessions) if (this.sessions[k].exp < now) delete this.sessions[k];
    this.put('sessions', this.sessions);
  }
  ownerName() { return (Object.entries(this.users).sort((a, b) => a[1].created - b[1].created)[0] || [])[0]; }
  limitOf(user) { const l = this.users[user] && this.users[user].limitMB; return l ? l * MB : 0; }
  async current(req) {
    const t = getCookie(req, 'jn_sid'); if (!t) return null;
    const s = this.sessions[await sha(t)];
    return s && s.exp > Date.now() && this.users[s.user] ? s.user : null;
  }
  // RPC from the Worker
  async who(token) {
    const s = this.sessions[await sha(token)];
    if (!s || s.exp < Date.now() || !this.users[s.user]) return null;
    return { user: s.user, limit: this.limitOf(s.user), owner: s.user === this.ownerName() };
  }
  shareOwner(token) {
    const owner = TOKEN_RE.test(token || '') && this.tokens[token];
    return owner && this.users[owner] ? { owner, limit: this.limitOf(owner) } : null;
  }
  link(token, owner) { this.tokens[token] = owner; this.put('tokens', this.tokens); }
  unlink(token) { if (token in this.tokens) { delete this.tokens[token]; this.put('tokens', this.tokens); } }

  over(key, max) { const f = this.fails.get(key); return f && f.n >= max && Date.now() - f.t < WINDOW; }
  bump(key) { const f = this.fails.get(key); if (!f || Date.now() - f.t > WINDOW) this.fails.set(key, { n: 1, t: Date.now() }); else f.n++; }
  async session(user, req) {
    const token = hex(32);
    this.sessions[await sha(token)] = { user, exp: Date.now() + SESSION_DAYS * 864e5 };
    this.saveSessions();
    return `jn_sid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}; Secure`;
  }
  async createUser(req, { username, password }) {
    if (this.env.WAIT_FOR_MIGRATION && !this.get('migrated') && !Object.keys(this.users).length)
      return err(503, 'JasNotes is being moved here. Try again soon.');
    if (typeof username !== 'string' || !USER_RE.test(username)) return err(400, 'Username: 3–32 letters, numbers, . _ -');
    if (typeof password !== 'string' || password.length < 8) return err(400, 'Password must be at least 8 characters');
    const key = username.toLowerCase();
    if (this.users[key]) return err(409, 'That username is taken');
    const first = !Object.keys(this.users).length;
    this.users[key] = { name: username, hash: await hashPw(password), created: Date.now(), ...(first ? {} : { limitMB: DEFAULT_LIMIT_MB }) };
    this.saveUsers();
    return json({ ok: true, user: key }, 200, { 'Set-Cookie': await this.session(key, req) });
  }

  async fetch(req) {
    try { return await this.route(req); } catch (e) { if (e.status) return err(e.status, e.message); throw e; }
  }
  async route(req) {
    const p = new URL(req.url).pathname, M = req.method;
    if (p.startsWith('/api/migrate/')) return this.migrate(req, p.slice(13));
    if (p === '/api/state') {
      const user = await this.current(req);
      return json({ setupNeeded: !Object.keys(this.users).length, allowSignup: true, user, live: 'ws', needsPassword: !!user && isLegacy(this.users[user]) });
    }
    if (p === '/api/setup' && M === 'POST') {
      if (Object.keys(this.users).length) return err(403, 'Already set up');
      return this.createUser(req, await body(req, 16 * 1024));
    }
    if (p === '/api/signup' && M === 'POST') { // anyone can sign up; at most 5 new accounts per address per 15 minutes
      const key = 'su:' + ipOf(req);
      if (this.over(key, 5)) return err(429, 'Too many new accounts from here. Try again in 15 minutes.');
      this.bump(key); return this.createUser(req, await body(req, 16 * 1024));
    }
    if (p === '/api/login' && M === 'POST') {
      const { username, password } = await body(req, 16 * 1024);
      const key = typeof username === 'string' ? username.toLowerCase().slice(0, 64) : '', ip = 'ip:' + ipOf(req);
      if (this.over(ip, 8) || (key && this.over('u:' + key, 10))) return err(429, 'Too many attempts. Try again in 15 minutes.');
      const u = this.users[key];
      if (u && isLegacy(u)) return err(403, 'JasNotes has moved, so this account needs a new password. If you’re still signed in on another device, set one in Settings. Otherwise ask the owner to set one for you.', { reset: true });
      const ok = await checkPw(typeof password === 'string' ? password.slice(0, 200) : '', u && u.hash);
      if (!u || !ok) { this.bump(ip); if (key) this.bump('u:' + key); return err(401, 'Wrong username or password'); }
      this.fails.delete(ip); this.fails.delete('u:' + key);
      return json({ ok: true, user: key }, 200, { 'Set-Cookie': await this.session(key, req) });
    }
    if (p === '/api/logout' && M === 'POST') {
      const t = getCookie(req, 'jn_sid'); if (t) { delete this.sessions[await sha(t)]; this.saveSessions(); }
      return json({ ok: true }, 200, { 'Set-Cookie': 'jn_sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0; Secure' });
    }
    const me = await this.current(req);
    if (p === '/api/backup') return json({ cloud: true, configured: false, owner: me === this.ownerName(), running: false }); // Cloudflare keeps 30 days of point-in-time recovery
    if (!me) return err(401, 'Not logged in');
    if (p === '/api/sessions') return json({ count: Object.values(this.sessions).filter(s => s.user === me && s.exp > Date.now()).length });
    if (p === '/api/logout-all' && M === 'POST') {
      for (const k in this.sessions) if (this.sessions[k].user === me) delete this.sessions[k];
      this.saveSessions();
      return json({ ok: true }, 200, { 'Set-Cookie': 'jn_sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0; Secure' });
    }
    if (p === '/api/password' && M === 'POST') {
      const { current, next: nw } = await body(req, 16 * 1024), u = this.users[me];
      // an account moved from the old server can't have its bcrypt password checked here: being signed in is the proof
      if (!isLegacy(u) && !(await checkPw(String(current || ''), u.hash))) return err(401, 'Current password is wrong');
      if (typeof nw !== 'string' || nw.length < 8) return err(400, 'New password must be at least 8 characters');
      u.hash = await hashPw(nw); this.saveUsers();
      for (const k in this.sessions) if (this.sessions[k].user === me) delete this.sessions[k]; // sign out every other device
      return json({ ok: true }, 200, { 'Set-Cookie': await this.session(me, req) });
    }
    if (p.startsWith('/api/admin/')) {
      if (me !== this.ownerName()) return err(403, 'Only the owner account can do that');
      if (p === '/api/admin/users' && M === 'GET') {
        const owner = this.ownerName(), list = Object.entries(this.users).sort((a, b) => a[1].created - b[1].created);
        const used = await Promise.all(list.map(([k]) => account(this.env, k).usage()));
        return json(list.map(([k, u], i) => ({ user: k, name: u.name, created: u.created, used: used[i], limitMB: u.limitMB || 0, owner: k === owner, needsPassword: isLegacy(u) })));
      }
      const m = p.match(/^\/api\/admin\/users\/([^/]+)$/);
      if (m && M === 'PATCH') {
        const k = decodeURIComponent(m[1]).toLowerCase(), u = this.users[k], b = await body(req, 16 * 1024);
        if (!u) return err(404, 'No such account');
        if ('password' in b) {
          if (typeof b.password !== 'string' || b.password.length < 8) return err(400, 'Password must be at least 8 characters');
          u.hash = await hashPw(b.password);
          const mine = await sha(getCookie(req, 'jn_sid') || '');
          for (const s in this.sessions) if (this.sessions[s].user === k && s !== mine) delete this.sessions[s];
          this.saveSessions();
        }
        if ('limitMB' in b) {
          const v = b.limitMB;
          if (v === null || v === 0 || v === '') delete u.limitMB;
          else if (Number.isFinite(+v) && +v >= 1 && +v <= 1e6) u.limitMB = Math.round(+v);
          else return err(400, 'Limit: 1 to 1,000,000 MB, or empty for no limit');
        }
        this.saveUsers();
        return json({ ok: true, limitMB: u.limitMB || 0 });
      }
    }
    return err(404, 'Not found');
  }

  // One-time move from the old server: it sends a key with the first request, while this server has no accounts.
  async migrate(req, step) {
    const key = req.headers.get('x-migrate-key') || '';
    if (step === 'start') {
      const again = this.get('migrateKey') && (await sha(key)) === this.get('migrateKey'); // the same old server trying again
      if ((Object.keys(this.users).length && !again) || this.get('migrated') || key.length < 32) return err(403, 'This server already has accounts');
      const b = await body(req, 20 * MB);
      if (!b.users || !Object.keys(b.users).length) return err(400, 'No accounts were sent');
      this.put('migrateKey', await sha(key));
      this.users = b.users || {}; this.sessions = b.sessions || {}; this.saveUsers(); this.saveSessions();
      return json({ ok: true });
    }
    if (this.get('migrated') || !key || (await sha(key)) !== this.get('migrateKey')) return err(403, 'Not allowed');
    const url = new URL(req.url), user = String(url.searchParams.get('user') || '').toLowerCase();
    if (step === 'blob') {
      if (!this.users[user]) return err(400, 'No such account');
      await account(this.env, user).importBlob(String(url.searchParams.get('k') || ''), await body(req, 30 * MB, 'raw'));
      return json({ ok: true });
    }
    const b = await body(req, 20 * MB);
    if (step === 'board' || step === 'folders') {
      if (!this.users[b.user]) return err(400, 'No such account');
      if (step === 'board') await account(this.env, b.user).importBoard(b.meta, b.items || [], !!b.first);
      else await account(this.env, b.user).importFolders(b.folders || []);
      return json({ ok: true });
    }
    if (step === 'shares') { // token -> { owner, board, mode, created, expires }
      const per = {};
      for (const [t, s] of Object.entries(b.shares || {})) if (TOKEN_RE.test(t) && s && this.users[s.owner]) { this.tokens[t] = s.owner; (per[s.owner] = per[s.owner] || []).push({ token: t, ...s }); }
      this.put('tokens', this.tokens);
      for (const [o, list] of Object.entries(per)) await account(this.env, o).importShares(list);
      return json({ ok: true });
    }
    if (step === 'done') { this.put('migrated', Date.now()); this.sql.exec("DELETE FROM kv WHERE k='migrateKey'"); return json({ ok: true }); }
    return err(404, 'Not found');
  }
}

// ---------- one account: notes, items, pictures, links, live rooms ----------
export class Account extends Store {
  constructor(ctx, env) {
    super(ctx, env);
    for (const q of [
      'CREATE TABLE IF NOT EXISTS boards(id TEXT PRIMARY KEY, name TEXT, bg TEXT, paper TEXT, page TEXT, layers TEXT, version INT, created INT, updatedAt INT, folder TEXT, pinned INT, thumbAt INT, trashedAt INT)',
      'CREATE TABLE IF NOT EXISTS items(board TEXT, id TEXT, pos REAL, json TEXT, PRIMARY KEY(board, id))',
      'CREATE TABLE IF NOT EXISTS blobs(k TEXT, i INT, v BLOB, t INT, PRIMARY KEY(k, i))',
      'CREATE TABLE IF NOT EXISTS shares(token TEXT PRIMARY KEY, board TEXT, mode TEXT, created INT, expires INT, uploaded INT DEFAULT 0)',
    ]) this.sql.exec(q);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.guestUploads = new Map(); this.tidied = 0;
  }
  // RPC
  usage() { return this.one('SELECT (SELECT IFNULL(SUM(length(json)), 0) FROM items) + (SELECT IFNULL(SUM(length(v)), 0) FROM blobs) AS n').n; }
  importBlob(k, bytes) { if (/^(img\/[a-f0-9]{32}\.(png|jpg|webp|gif)|thumb\/[a-z0-9]{6,40})$/.test(k)) this.putBlob(k, bytes); }
  importFolders(list) { this.put('folders', [...new Set(list.map(cleanFolder).filter(Boolean))].slice(0, 500)); }
  importBoard(m, rows, first) {
    if (!ID_RE.test(m.id || '')) return;
    this.ctx.storage.transactionSync(() => {
      if (first) {
        this.sql.exec('DELETE FROM items WHERE board=?', m.id);
        this.sql.exec('INSERT OR REPLACE INTO boards VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', m.id, String(m.name || 'Untitled').slice(0, 120),
          BGS.includes(m.bg) ? m.bg : 'dots', PAPERS.includes(m.paper) ? m.paper : 'auto', JSON.stringify(cleanPage(m.page)),
          Array.isArray(m.layers) ? JSON.stringify(cleanLayers(m.layers)) : null, +m.version || 1, +m.created || +m.updatedAt || Date.now(),
          +m.updatedAt || Date.now(), cleanFolder(m.folder) || null, m.pinned ? 1 : null, +m.thumbAt || null, +m.trashedAt || null);
      }
      let pos = this.one('SELECT IFNULL(MAX(pos), 0) AS m FROM items WHERE board=?', m.id).m;
      for (const [id, s] of rows) this.sql.exec('INSERT OR REPLACE INTO items VALUES(?,?,?,?)', m.id, String(id).slice(0, 40), ++pos, s);
    });
  }
  importShares(list) {
    for (const s of list) if (ID_RE.test(s.board || '')) this.sql.exec('INSERT OR REPLACE INTO shares VALUES(?,?,?,?,?,0)', s.token, s.board, s.mode === 'edit' ? 'edit' : 'view', +s.created || Date.now(), +s.expires || 0);
  }

  // pictures and thumbnails, split into rows under the 2 MB row limit
  putBlob(k, bytes) {
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM blobs WHERE k=?', k);
      const t = Date.now();
      for (let i = 0, n = 0; i < bytes.length || n === 0; i += CHUNK, n++) this.sql.exec('INSERT INTO blobs VALUES(?,?,?,?)', k, n, bytes.subarray(i, i + CHUNK), t);
    });
  }
  getBlob(k) {
    const rows = this.all('SELECT v FROM blobs WHERE k=? ORDER BY i', k); if (!rows.length) return null;
    const parts = rows.map(r => new Uint8Array(r.v)), out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
  boardRow(id) { return ID_RE.test(id || '') ? this.one('SELECT * FROM boards WHERE id=? AND trashedAt IS NULL', id) : null; }
  meta(r) {
    const m = { id: r.id, name: r.name, bg: r.bg, paper: r.paper, page: JSON.parse(r.page || '{"size":"infinite"}') };
    if (r.layers) m.layers = JSON.parse(r.layers);
    return m;
  }
  // the note as JSON, built from stored item strings without parsing them (keeps big notes inside the CPU budget)
  boardJSON(r, extra = {}) {
    const items = this.all('SELECT json FROM items WHERE board=? ORDER BY pos', r.id).map(x => x.json).join(',');
    return JSON.stringify({ ...this.meta(r), version: r.version, updatedAt: r.updatedAt, ...extra }).slice(0, -1) + ',"items":[' + items + ']}';
  }
  boardSize(id) { return this.one('SELECT IFNULL(SUM(length(json)), 0) AS n FROM items WHERE board=?', id).n; }
  shareRows(board) { return this.all('SELECT * FROM shares WHERE board=? AND (expires=0 OR expires>?)', board, Date.now()).map(s => ({ token: s.token, mode: s.mode, created: s.created, expires: s.expires || 0 })); }
  async endShares(board, mode) {
    for (const s of this.all('SELECT token FROM shares WHERE board=?' + (mode ? ' AND mode=?' : ''), ...(mode ? [board, mode] : [board]))) {
      this.sql.exec('DELETE FROM shares WHERE token=?', s.token); this.kick(s.token);
      await this.env.AUTH.get(this.env.AUTH.idFromName('auth')).unlink(s.token);
    }
  }
  async shareOf(token) {
    const s = this.one('SELECT * FROM shares WHERE token=?', token);
    if (!s) return null;
    if (s.expires && Date.now() > s.expires) { await this.endShares(s.board, s.mode); return null; }
    return this.boardRow(s.board) ? s : null;
  }
  // erase trash older than TRASH_DAYS, and pictures nothing points at (a day's grace for a note that hasn't saved yet)
  tidy() {
    if (Date.now() - this.tidied < 6 * 3600e3) return; this.tidied = Date.now();
    for (const b of this.all('SELECT id FROM boards WHERE trashedAt < ?', Date.now() - TRASH_DAYS * 864e5)) this.erase(b.id);
    this.purgeImages();
  }
  erase(id) { this.sql.exec('DELETE FROM items WHERE board=?', id); this.sql.exec('DELETE FROM boards WHERE id=?', id); this.sql.exec('DELETE FROM blobs WHERE k=?', 'thumb/' + id); }
  purgeImages() {
    const used = new Set();
    for (const r of this.all("SELECT json FROM items WHERE instr(json, 'images/') > 0")) for (const m of r.json.matchAll(/[a-f0-9]{32}\.(?:png|jpg|webp|gif)/g)) used.add(m[0]);
    for (const r of this.all("SELECT k FROM blobs WHERE i=0 AND k LIKE 'img/%' AND t < ?", Date.now() - 864e5)) if (!used.has(r.k.slice(4))) this.sql.exec('DELETE FROM blobs WHERE k=?', r.k);
  }

  // live rooms: one hibernating WebSocket per open copy of a note
  sockets(tag) { return this.ctx.getWebSockets(tag).filter(ws => ws.readyState === 1); }
  emit(board, event, data, except) {
    const msg = JSON.stringify({ event, data });
    for (const ws of this.sockets('b:' + board)) { if (except && (ws.deserializeAttachment() || {}).id === except) continue; try { ws.send(msg); } catch {} }
  }
  presence(board) { this.emit(board, 'presence', this.sockets('b:' + board).map(ws => ws.deserializeAttachment()).filter(Boolean).map(({ id, name, mode, owner }) => ({ id, name, mode, owner }))); }
  kick(token) {
    const boards = new Set();
    for (const ws of this.sockets('t:' + token)) { boards.add((ws.deserializeAttachment() || {}).board); try { ws.send('{"event":"ended","data":{}}'); ws.close(1000, 'ended'); } catch {} }
    for (const b of boards) this.presence(b);
  }
  join(req, url, board, who) {
    if (req.headers.get('Upgrade') !== 'websocket') return err(426, 'Expected a WebSocket');
    const cid = String(url.searchParams.get('c') || ''); if (!CLIENT_RE.test(cid)) return err(400, 'Bad client id');
    const name = String(url.searchParams.get('name') || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30) || (who.owner ? this.me : 'Guest');
    for (const ws of this.ctx.getWebSockets('c:' + cid)) try { ws.close(1000, 'replaced'); } catch {}
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, ['b:' + board, 'c:' + cid, ...(who.token ? ['t:' + who.token] : [])]);
    server.serializeAttachment({ id: cid, name, mode: who.mode, owner: !!who.owner, board });
    this.presence(board);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage() {} // pings are answered without waking us
  webSocketClose(ws) { const a = ws.deserializeAttachment(); try { ws.close(); } catch {} if (a) this.presence(a.board); }
  webSocketError(ws) { this.webSocketClose(ws); }

  // item-by-item changes: { c: clientId, ops: [{ t: 'put', item } | { t: 'del', id }], order?: [ids], meta?: {...} }
  applyOps(r, b, limit, guest) {
    const id = r.id, from = CLIENT_RE.test(String(b.c || '')) ? String(b.c) : '';
    const ops = (Array.isArray(b.ops) ? b.ops : []).filter(o => o && (o.t === 'del' ? typeof o.id === 'string'
      : o.t === 'put' && o.item && typeof o.item === 'object' && !Array.isArray(o.item) && typeof o.item.id === 'string' && o.item.id.length <= 40 && typeof o.item.type === 'string'));
    const order = Array.isArray(b.order) ? b.order.filter(x => typeof x === 'string').slice(0, 200000) : null;
    const m = b.meta && typeof b.meta === 'object' ? b.meta : null, meta = {};
    const now = Date.now(), before = this.usage();
    this.ctx.storage.transactionSync(() => {
      let pos = this.one('SELECT IFNULL(MAX(pos), 0) AS m FROM items WHERE board=?', id).m;
      for (const o of ops) {
        if (o.t === 'put') {
          const s = JSON.stringify(o.item);
          if (s.length > CHUNK) throw Object.assign(new Error('That item is too big to save'), { status: 413 });
          if (this.one('SELECT 1 AS x FROM items WHERE board=? AND id=?', id, o.item.id)) this.sql.exec('UPDATE items SET json=? WHERE board=? AND id=?', s, id, o.item.id);
          else this.sql.exec('INSERT INTO items VALUES(?,?,?,?)', id, o.item.id, ++pos, s);
        } else this.sql.exec('DELETE FROM items WHERE board=? AND id=?', id, o.id);
      }
      if (order) { // the sender's stacking order; items it doesn't know about yet stay on top
        const rank = new Map(order.map((x, i) => [x, i]));
        this.all('SELECT id FROM items WHERE board=? ORDER BY pos', id).map((x, i) => [x.id, rank.has(x.id) ? rank.get(x.id) : 1e9 + i])
          .sort((a, c) => a[1] - c[1]).forEach(([iid], i) => this.sql.exec('UPDATE items SET pos=? WHERE board=? AND id=?', i + 1, id, iid));
      }
      if (m) {
        if (typeof m.name === 'string' && m.name.trim()) meta.name = m.name.slice(0, 120);
        if (BGS.includes(m.bg)) meta.bg = m.bg;
        if (PAPERS.includes(m.paper)) meta.paper = m.paper;
        if (m.page) meta.page = cleanPage(m.page, JSON.parse(r.page || '{"size":"infinite"}'));
        if (Array.isArray(m.layers)) meta.layers = cleanLayers(m.layers, r.layers ? JSON.parse(r.layers) : undefined);
      }
      this.sql.exec('UPDATE boards SET name=?, bg=?, paper=?, page=?, layers=?, version=version+1, updatedAt=? WHERE id=?', meta.name || r.name, meta.bg || r.bg,
        meta.paper || r.paper, meta.page ? JSON.stringify(meta.page) : r.page, meta.layers ? JSON.stringify(meta.layers) : r.layers, now, id);
      const grow = this.usage() - before;
      if (grow > 0 && limit && before + grow > limit) throw Object.assign(new Error(this.fullMsg(limit).error), { status: 413, full: true });
      if (guest && grow > 0 && this.boardSize(id) > MAX_BOARD_MB * MB) throw Object.assign(new Error('This note is as big as a shared note can get. Ask the owner to make room.'), { status: 413, full: true });
    });
    const version = r.version + 1;
    this.emit(id, 'ops', { from, ops, order, meta: m ? meta : null, version }, from);
    return json({ ok: true, version, updatedAt: now });
  }
  fullMsg(limit) { const f = b => (b / MB).toFixed(b < 10 * MB ? 1 : 0) + ' MB'; return { error: `Storage full: ${f(this.usage())} of ${f(limit)} used. Delete some notes or pictures and empty the trash, or ask the owner for more space.`, full: true }; }
  async saveImage(req, limit, share) {
    const ext = EXT[(req.headers.get('content-type') || '').split(';')[0]];
    const bytes = await body(req, MAX_IMAGE_MB * MB, 'raw');
    if (!ext || !bytes.length) return err(400, 'Send a PNG, JPEG, WebP or GIF');
    const name = toHex(await crypto.subtle.digest('MD5', bytes)) + '.' + ext;
    if (!this.one('SELECT 1 AS x FROM blobs WHERE k=? AND i=0', 'img/' + name)) {
      if (limit && this.usage() + bytes.length > limit) return json(this.fullMsg(limit), 413);
      if (share) { // a guest on a can-edit link writes into the owner's storage: give them limits of their own
        const key = ipOf(req), f = this.guestUploads.get(key);
        if (f && f.n >= GUEST_UPLOADS && Date.now() - f.t < WINDOW) return err(429, 'Too many pictures added. Try again in 15 minutes.');
        if ((share.uploaded || 0) + bytes.length > SHARE_UPLOAD_MB * MB) return err(413, 'This link has added as many pictures as it can. Ask the owner to add more.', { full: true });
        if (!f || Date.now() - f.t > WINDOW) this.guestUploads.set(key, { n: 1, t: Date.now() }); else f.n++;
        this.sql.exec('UPDATE shares SET uploaded=uploaded+? WHERE token=?', bytes.length, share.token);
      }
      this.putBlob('img/' + name, bytes);
    }
    return json({ url: '/api/images/' + name });
  }
  sendBlob(k, type) {
    const b = this.getBlob(k); if (!b) return new Response(null, { status: 404 });
    return new Response(b, { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=31536000, immutable' } });
  }
  sendImage(name) { return IMG_RE.test(name) ? this.sendBlob('img/' + name, Object.keys(EXT).find(t => name.endsWith('.' + EXT[t]))) : new Response(null, { status: 400 }); }

  async fetch(req) {
    try { return await this.route(req); }
    catch (e) { if (e.status) return err(e.status, e.message, e.full ? { full: true } : undefined); throw e; }
  }
  async route(req) {
    const url = new URL(req.url), p = url.pathname, M = req.method, H = k => req.headers.get(k) || '';
    this.me = H('x-jn-user'); const limit = +H('x-jn-limit') || 0;
    this.tidy();

    // guests on a share link
    const g = p.match(/^\/api\/s\/([^/]+)(\/.*)?$/);
    if (g) {
      const share = await this.shareOf(g[1]); if (!share) return err(404, 'This link has expired or been turned off');
      const rest = g[2] || '', r = this.boardRow(share.board), edit = share.mode === 'edit';
      if (!rest && M === 'GET') return new Response(`{"mode":${JSON.stringify(share.mode)},"owner":${JSON.stringify(this.me)},"expires":${share.expires || 0},"live":"ws","board":${this.boardJSON(r)}}`, { headers: { 'Content-Type': 'application/json' } });
      const im = rest.match(/^\/images\/([^/]+)$/);
      if (im && M === 'GET') return this.sendImage(im[1]);
      if (rest === '/live') return this.join(req, url, share.board, { mode: share.mode, token: share.token });
      if (!edit) return err(403, 'This link is view-only');
      if (rest === '/images' && M === 'POST') return this.saveImage(req, limit, share);
      if (rest === '/ops' && M === 'POST') return this.applyOps(r, await body(req, MAX_BOARD_MB * MB), limit, true);
      return err(404, 'Not found');
    }

    if (p === '/api/storage') return json({ used: this.usage(), limit, admin: !!H('x-jn-admin') });
    if (p === '/api/boards' && M === 'GET')
      return json(this.all('SELECT id, name, created, updatedAt, folder, pinned, thumbAt FROM boards WHERE trashedAt IS NULL ORDER BY updatedAt DESC')
        .map(r => Object.fromEntries(Object.entries(r).filter(([, v]) => v != null))));
    if (p === '/api/boards' && M === 'POST') {
      if (limit && this.usage() + 1024 > limit) return json(this.fullMsg(limit), 413);
      const b = await body(req, 64 * 1024), id = hex(8), now = Date.now();
      const r = { id, name: String(b.name || 'Untitled').slice(0, 120), bg: BGS.includes(b.bg) ? b.bg : 'dots', paper: PAPERS.includes(b.paper) ? b.paper : 'auto', page: cleanPage(b.page) };
      this.sql.exec('INSERT INTO boards VALUES(?,?,?,?,?,NULL,1,?,?,?,NULL,NULL,NULL)', id, r.name, r.bg, r.paper, JSON.stringify(r.page), now, now, cleanFolder(b.folder) || null);
      return json({ ...r, items: [], version: 1, updatedAt: now });
    }
    if (p === '/api/search') {
      const q = String(url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 100), out = [], seen = new Set();
      if (q.length < 2) return json([]);
      for (const row of this.all('SELECT i.board, i.json FROM items i JOIN boards b ON b.id = i.board WHERE b.trashedAt IS NULL AND instr(lower(i.json), ?) > 0', q)) {
        if (seen.has(row.board)) continue;
        for (const t of noteTexts([JSON.parse(row.json)])) {
          const i = t.toLowerCase().indexOf(q); if (i < 0) continue;
          const a = Math.max(0, i - 24), snip = t.slice(a, i + q.length + 40).replace(/\s+/g, ' ').trim();
          out.push({ id: row.board, snippet: (a ? '…' : '') + snip + (i + q.length + 40 < t.length ? '…' : '') }); seen.add(row.board); break;
        }
        if (out.length >= 100) break;
      }
      return json(out);
    }
    if (p === '/api/folders' && M === 'GET') return json(this.get('folders', []));
    if (p === '/api/folders' && M === 'PUT') {
      const list = (await body(req, 256 * 1024)).folders;
      if (!Array.isArray(list) || list.length > 500) return err(400, 'Send a list of folder names');
      this.importFolders(list); return json({ ok: true });
    }
    if (p === '/api/images' && M === 'POST') return this.saveImage(req, limit);
    const im = p.match(/^\/api\/images\/([^/]+)$/);
    if (im && M === 'GET') return this.sendImage(im[1]);

    if (p === '/api/trash' && M === 'GET') {
      this.tidied = 0; this.tidy();
      return json(this.all('SELECT b.id, b.name, b.trashedAt, (SELECT IFNULL(SUM(length(json)), 0) FROM items WHERE board=b.id) AS size FROM boards b WHERE trashedAt IS NOT NULL ORDER BY trashedAt DESC')
        .map(r => ({ tid: r.id + '-' + r.trashedAt, name: r.name || 'Untitled', deletedAt: r.trashedAt, size: r.size, purgeAt: r.trashedAt + TRASH_DAYS * 864e5 })));
    }
    if (p === '/api/trash' && M === 'DELETE') {
      for (const r of this.all('SELECT id FROM boards WHERE trashedAt IS NOT NULL')) this.erase(r.id);
      this.purgeImages(); return json({ ok: true });
    }
    const tm = p.match(/^\/api\/trash\/([^/]+?)(\/restore)?$/);
    if (tm) {
      const t = tm[1].match(TID_RE), r = t && this.one('SELECT id FROM boards WHERE id=? AND trashedAt=?', t[1], +t[2]);
      if (!t) return err(400, 'Bad id');
      if (!r) return err(404, 'Not in the trash');
      if (tm[2] && M === 'POST') { this.sql.exec('UPDATE boards SET trashedAt=NULL, updatedAt=? WHERE id=?', Date.now(), r.id); return json({ ok: true, id: r.id }); }
      if (!tm[2] && M === 'DELETE') { this.erase(r.id); this.purgeImages(); return json({ ok: true }); }
    }

    const bm = p.match(/^\/api\/boards\/([^/]+)(\/[a-z]+)?(?:\/([a-z]+))?$/);
    if (!bm) return err(404, 'Not found');
    const id = bm[1], sub = bm[2] || '';
    if (!ID_RE.test(id)) return err(400, 'Bad id');
    const r = this.boardRow(id);
    if (!r) return err(404, 'Not found');
    if (!sub && M === 'GET') return new Response(this.boardJSON(r, { shared: this.shareRows(id).length }), { headers: { 'Content-Type': 'application/json' } });
    if (!sub && M === 'PUT') { // the whole note (new notes, imports, "keep mine" after a conflict)
      const b = await body(req, MAX_BOARD_MB * MB);
      if (!b.force && b.baseVersion !== r.version) return json({ error: 'Changed on another device', version: r.version }, 409);
      if (!Array.isArray(b.items)) return err(400, 'items must be an array');
      const now = Date.now(), before = this.usage();
      this.ctx.storage.transactionSync(() => {
        this.sql.exec('DELETE FROM items WHERE board=?', id);
        b.items.forEach((it, i) => {
          if (!it || typeof it !== 'object') return;
          if (typeof it.id !== 'string' || !it.id) it.id = 'x' + hex(6);
          const s = JSON.stringify(it); if (s.length > CHUNK) throw Object.assign(new Error('An item is too big to save'), { status: 413 });
          this.sql.exec('INSERT OR REPLACE INTO items VALUES(?,?,?,?)', id, it.id.slice(0, 40), i + 1, s);
        });
        const layers = cleanLayers(b.layers, r.layers ? JSON.parse(r.layers) : undefined);
        this.sql.exec('UPDATE boards SET name=?, bg=?, paper=?, page=?, layers=?, version=version+1, updatedAt=? WHERE id=?', String(b.name || r.name).slice(0, 120),
          BGS.includes(b.bg) ? b.bg : r.bg, PAPERS.includes(b.paper) ? b.paper : r.paper, JSON.stringify(cleanPage(b.page, JSON.parse(r.page || '{"size":"infinite"}'))),
          layers ? JSON.stringify(layers) : null, now, id);
        const grow = this.usage() - before;
        if (grow > 0 && limit && before + grow > limit) throw Object.assign(new Error(this.fullMsg(limit).error), { status: 413, full: true });
      });
      this.emit(id, 'reload', { version: r.version + 1 });
      return json({ ok: true, version: r.version + 1, updatedAt: now });
    }
    if (!sub && M === 'PATCH') { // rename and/or move to a folder (from the note list)
      const b = await body(req, 16 * 1024); let version = r.version;
      if (typeof b.name === 'string' && b.name.trim()) {
        version++; this.sql.exec('UPDATE boards SET name=?, version=?, updatedAt=? WHERE id=?', b.name.slice(0, 120), version, Date.now(), id);
        this.emit(id, 'reload', { version });
      }
      if ('folder' in b) this.sql.exec('UPDATE boards SET folder=? WHERE id=?', cleanFolder(b.folder) || null, id);
      if ('pinned' in b) this.sql.exec('UPDATE boards SET pinned=? WHERE id=?', b.pinned ? 1 : null, id);
      return json({ ok: true, version });
    }
    if (!sub && M === 'DELETE') { // into the trash; ?purge=1 erases an empty scratch note outright
      this.sql.exec('DELETE FROM blobs WHERE k=?', 'thumb/' + id);
      if (url.searchParams.get('purge') === '1' && !this.boardSize(id)) this.erase(id);
      else this.sql.exec('UPDATE boards SET trashedAt=?, thumbAt=NULL WHERE id=?', Date.now(), id);
      await this.endShares(id);
      return json({ ok: true });
    }
    if (sub === '/thumb' && M === 'PUT') {
      const bytes = await body(req, 512 * 1024, 'raw');
      if (!bytes.length || !(H('content-type') || '').startsWith('image/jpeg')) return err(400, 'Send a JPEG');
      this.putBlob('thumb/' + id, bytes); const at = Date.now();
      this.sql.exec('UPDATE boards SET thumbAt=? WHERE id=?', at, id);
      return json({ ok: true, thumbAt: at });
    }
    if (sub === '/thumb' && M === 'GET') return this.sendBlob('thumb/' + id, 'image/jpeg');
    if (sub === '/shares' && M === 'GET' && !bm[3]) return json(this.shareRows(id));
    if (sub === '/shares' && M === 'POST' && !bm[3]) { // make a link, or change its expiry (the link stays the same)
      const b = await body(req, 16 * 1024), mode = b.mode === 'edit' ? 'edit' : 'view', days = SHARE_DAYS.includes(+b.days) ? +b.days : 0;
      const expires = days ? Date.now() + days * 864e5 : 0;
      const have = this.one('SELECT token FROM shares WHERE board=? AND mode=? AND (expires=0 OR expires>?)', id, mode, Date.now());
      if (have) this.sql.exec('UPDATE shares SET expires=? WHERE token=?', expires, have.token);
      else {
        const token = hex(16);
        this.sql.exec('INSERT INTO shares VALUES(?,?,?,?,?,0)', token, id, mode, Date.now(), expires);
        await this.env.AUTH.get(this.env.AUTH.idFromName('auth')).link(token, this.me);
      }
      return json(this.shareRows(id));
    }
    if (sub === '/shares' && M === 'DELETE' && bm[3]) { await this.endShares(id, bm[3] === 'edit' ? 'edit' : 'view'); return json(this.shareRows(id)); }
    if (sub === '/live') return this.join(req, url, id, { owner: this.me, mode: 'edit' });
    if (sub === '/ops' && M === 'POST') return this.applyOps(r, await body(req, MAX_BOARD_MB * MB), limit, false);
    return err(404, 'Not found');
  }
}
