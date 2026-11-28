'use strict';
// JasNotes server — login, sessions, board + image storage on local disk.
// All data lives in DATA_DIR (map it to a dataset on your home server).

const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = +process.env.PORT || 3000;
const DATA = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const SESSION_DAYS = +process.env.SESSION_DAYS || 30;
const COOKIE_SECURE = process.env.COOKIE_SECURE || 'auto'; // auto | true | false
const MAX_BOARD_MB = +process.env.MAX_BOARD_MB || 50;
const MAX_IMAGE_MB = +process.env.MAX_IMAGE_MB || 20;

fs.mkdirSync(path.join(DATA, 'boards'), { recursive: true });
fs.mkdirSync(path.join(DATA, 'images'), { recursive: true });

// ---------- tiny JSON file store (atomic writes) ----------
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJSON(file, obj) {
  const tmp = file + '.' + crypto.randomBytes(4).toString('hex') + '.tmp';
  // 0600: only the app's own user can read account/board files on the NAS
  fs.writeFileSync(tmp, JSON.stringify(obj), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

const USERS_FILE = path.join(DATA, 'users.json');
const SESS_FILE = path.join(DATA, 'sessions.json');
let users = readJSON(USERS_FILE, {});      // username -> { hash, created }
let sessions = readJSON(SESS_FILE, {});    // sha256(token) -> { user, exp }

function saveUsers() { writeJSON(USERS_FILE, users); }
function saveSessions() { writeJSON(SESS_FILE, sessions); }
function pruneSessions() {
  const now = Date.now(); let changed = false;
  for (const k in sessions) if (sessions[k].exp < now) { delete sessions[k]; changed = true; }
  if (changed) saveSessions();
}
pruneSessions();
setInterval(pruneSessions, 60 * 60 * 1000).unref();
// tighten permissions on files written by older versions
for (const f of [USERS_FILE, SESS_FILE]) { try { fs.chmodSync(f, 0o600); } catch {} }

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const USER_RE = /^[a-zA-Z0-9_.-]{3,32}$/;
const ID_RE = /^[a-z0-9]{6,40}$/;
const IMG_RE = /^[a-f0-9]{32}\.(png|jpg|webp|gif)$/;

// ---------- storage limits ----------
// New accounts get DEFAULT_LIMIT_MB; the owner (first account) and accounts made before limits have none.
// The owner can change any account's limit (Files → Accounts). Notes in the trash count too.
const DEFAULT_LIMIT_MB = 50, MB = 1024 * 1024;
function dirSize(d) {
  let n = 0;
  let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return 0; }
  for (const e of ents) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) n += dirSize(f); else try { n += fs.statSync(f).size; } catch {}
  }
  return n;
}
// ponytail: walks the account's folders on each write; fine for thousands of files, cache it if accounts get huge
const usedBytes = user => dirSize(path.join(DATA, 'boards', user)) + dirSize(path.join(DATA, 'images', user));
const limitBytes = user => { const l = users[user] && users[user].limitMB; return l ? l * MB : 0; };
// adding `extra` bytes would go over the limit? (saves that make things smaller always go through)
function overLimit(user, extra) { const lim = limitBytes(user); return !!lim && extra > 0 && usedBytes(user) + extra > lim; }
const fmtMB = b => (b / MB).toFixed(b < 10 * MB ? 1 : 0) + ' MB';
const fullMsg = user => ({ error: `Storage full: ${fmtMB(usedBytes(user))} of ${fmtMB(limitBytes(user))} used. Delete some notes or pictures and empty the trash, or ask the owner for more space.`, full: true });

function userDir(kind, user) {
  const d = path.join(DATA, kind, user.toLowerCase());
  fs.mkdirSync(d, { recursive: true });
  return d;
}

// ---------- app ----------
const app = express();
app.set('trust proxy', true);
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':
      "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self'; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  });
  if (isSecure(req)) res.set('Strict-Transport-Security', 'max-age=31536000');
  // account and board data must never be cached by the browser or Cloudflare
  if (req.path.startsWith('/api/') && !req.path.startsWith('/api/images/')) res.set('Cache-Control', 'no-store');
  next();
});

function getCookie(req, name) {
  const h = req.headers.cookie || '';
  for (const part of h.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function isSecure(req) {
  if (COOKIE_SECURE === 'true') return true;
  if (COOKIE_SECURE === 'false') return false;
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}
function setSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions[sha(token)] = { user, exp: Date.now() + SESSION_DAYS * 864e5 };
  saveSessions();
  res.setHeader('Set-Cookie',
    `jn_sid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}` + (isSecure(req) ? '; Secure' : ''));
}
function currentUser(req) {
  const t = getCookie(req, 'jn_sid');
  if (!t) return null;
  const s = sessions[sha(t)];
  if (!s || s.exp < Date.now() || !users[s.user]) return null;
  return s.user;
}

// After the move to Cloudflare (MIGRATE_TO), this copy is read-only so nothing is written that the new server lacks.
const MOVED_FILE = path.join(DATA, '.moved-to');
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || !fs.existsSync(MOVED_FILE)) return next();
  res.status(503).json({ error: 'JasNotes has moved to ' + fs.readFileSync(MOVED_FILE, 'utf8').trim() + '. Changes can’t be saved here any more.' });
});

// Block cross-site writes: state-changing requests must come from our own origin.
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: 'Bad origin' });
    } catch { return res.status(403).json({ error: 'Bad origin' }); }
  }
  next();
});

// Login rate limits: 8 failures per 15 min per IP, and 10 failures per 15 min
// per username (stops slow guessing spread across many IPs).
const fails = new Map();
function ipOf(req) { return req.headers['cf-connecting-ip'] || req.ip; }
const WINDOW = 15 * 60e3;
function over(key, max) { const f = fails.get(key); return f && f.n >= max && Date.now() - f.t < WINDOW; }
function bump(key) {
  const f = fails.get(key);
  if (!f || Date.now() - f.t > WINDOW) fails.set(key, { n: 1, t: Date.now() }); else f.n++;
}
function limited(req, user) { return over('ip:' + ipOf(req), 8) || (user && over('u:' + user, 10)); }
function failed(req, user) { bump('ip:' + ipOf(req)); if (user) bump('u:' + user); }
setInterval(() => { const now = Date.now(); for (const [k, f] of fails) if (now - f.t > WINDOW) fails.delete(k); }, WINDOW).unref();

const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(8).toString('hex'), 12);
const json = express.json({ limit: MAX_BOARD_MB + 'mb' });
// sign-in, sign-up and password forms are tiny: don't read big bodies before anyone is signed in
const smallJson = express.json({ limit: '16kb' });

// ---------- auth routes ----------
app.get('/api/state', (req, res) => {
  res.json({ setupNeeded: Object.keys(users).length === 0, allowSignup: true, user: currentUser(req) });
});

function createUser(req, res, { username, password }) {
  if (typeof username !== 'string' || !USER_RE.test(username))
    return res.status(400).json({ error: 'Username: 3–32 letters, numbers, . _ -' });
  if (typeof password !== 'string' || password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  const key = username.toLowerCase();
  if (users[key]) return res.status(409).json({ error: 'That username is taken' });
  const first = !Object.keys(users).length; // the owner has no limit
  users[key] = { name: username, hash: bcrypt.hashSync(password, 12), created: Date.now(), ...(first ? {} : { limitMB: DEFAULT_LIMIT_MB }) };
  saveUsers();
  setSession(req, res, key);
  res.json({ ok: true, user: key });
}

app.post('/api/setup', smallJson, (req, res) => {
  if (Object.keys(users).length) return res.status(403).json({ error: 'Already set up' });
  createUser(req, res, req.body || {});
});

app.post('/api/signup', smallJson, (req, res) => {
  // anyone can sign up; at most 5 new accounts per address per 15 minutes
  const key = 'su:' + ipOf(req);
  if (over(key, 5)) return res.status(429).json({ error: 'Too many new accounts from here. Try again in 15 minutes.' });
  bump(key); createUser(req, res, req.body || {});
});

app.post('/api/login', smallJson, (req, res) => {
  const { username, password } = req.body || {};
  const key = typeof username === 'string' ? username.toLowerCase().slice(0, 64) : '';
  if (limited(req, key)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  const u = users[key];
  // compare against a dummy hash when user missing, so timing doesn't reveal usernames
  const ok = bcrypt.compareSync(typeof password === 'string' ? password.slice(0, 200) : '',
    u ? u.hash : DUMMY_HASH);
  if (!u || !ok) {
    failed(req, key);
    console.warn(`[auth] failed login for "${key}" from ${ipOf(req)}`);
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  fails.delete('ip:' + ipOf(req)); fails.delete('u:' + key);
  setSession(req, res, key);
  res.json({ ok: true, user: key });
});

app.post('/api/logout', (req, res) => {
  const t = getCookie(req, 'jn_sid');
  if (t) { delete sessions[sha(t)]; saveSessions(); }
  res.setHeader('Set-Cookie', 'jn_sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

function auth(req, res, next) {
  const u = currentUser(req);
  if (!u) return res.status(401).json({ error: 'Not logged in' });
  req.user = u;
  next();
}

app.get('/api/sessions', auth, (req, res) => {
  const n = Object.values(sessions).filter(s => s.user === req.user && s.exp > Date.now()).length;
  res.json({ count: n });
});

app.post('/api/logout-all', auth, (req, res) => {
  for (const k in sessions) if (sessions[k].user === req.user) delete sessions[k];
  saveSessions();
  res.setHeader('Set-Cookie', 'jn_sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

app.post('/api/password', auth, smallJson, (req, res) => {
  const { current, next: nw } = req.body || {};
  const u = users[req.user];
  if (!bcrypt.compareSync(String(current || ''), u.hash)) return res.status(401).json({ error: 'Current password is wrong' });
  if (typeof nw !== 'string' || nw.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
  u.hash = bcrypt.hashSync(nw, 12);
  saveUsers();
  // sign out every other device
  for (const k in sessions) if (sessions[k].user === req.user) delete sessions[k];
  setSession(req, res, req.user);
  res.json({ ok: true });
});

// ---------- boards ----------
const PAPERS = ['auto', 'white', 'ivory', 'gray', 'black', 'oled'];
const PAGE_SIZES = ['letter', 'a4', 'a5', 'legal', 'a3', 'tabloid'];
const BGS = ['dots', 'grid', 'graph', 'iso', 'lines', 'blank', 'margin', 'cornell', 'todo', 'planner', 'daily', 'music'];
function cleanPage(p, fallback) {
  if (!p || typeof p !== 'object') return fallback || { size: 'infinite' };
  if (!PAGE_SIZES.includes(p.size)) return { size: 'infinite' };
  const count = Math.max(1, Math.min(500, parseInt(p.count, 10) || 1)), out = { size: p.size, landscape: !!p.landscape, count };
  if (Array.isArray(p.sizes)) { // per-page sizes: null or [w, h] in points
    const sizes = p.sizes.slice(0, count).map(z => Array.isArray(z) && z.length === 2 && z.every(n => Number.isFinite(n) && n >= 100 && n <= 5000) ? [Math.round(z[0]), Math.round(z[1])] : null);
    while (sizes.length && !sizes[sizes.length - 1]) sizes.pop();
    if (sizes.length) out.sizes = sizes;
  }
  return out;
}
function indexFile(user) { return path.join(userDir('boards', user), 'index.json'); }
function loadIndex(user) { return readJSON(indexFile(user), {}); }
function saveIndex(user, idx) { writeJSON(indexFile(user), idx); }
function boardFile(user, id) { return path.join(userDir('boards', user), id + '.json'); }
function thumbFile(user, id) { return path.join(userDir('boards', user), id + '.thumb.jpg'); }
const cleanFolder = f => String(f == null ? '' : f).replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);

app.get('/api/boards', auth, (req, res) => {
  const idx = loadIndex(req.user);
  const list = Object.entries(idx).map(([id, m]) => ({ id, ...m }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  res.json(list);
});

app.post('/api/boards', auth, json, (req, res) => {
  if (overLimit(req.user, 1024)) return res.status(413).json(fullMsg(req.user));
  const name = String((req.body && req.body.name) || 'Untitled').slice(0, 120);
  const id = crypto.randomBytes(8).toString('hex');
  const now = Date.now();
  const body = req.body || {};
  const board = {
    id, name, bg: BGS.includes(body.bg) ? body.bg : 'dots',
    paper: PAPERS.includes(body.paper) ? body.paper : 'auto', page: cleanPage(body.page),
    items: [], version: 1, updatedAt: now,
  };
  writeJSON(boardFile(req.user, id), board);
  const idx = loadIndex(req.user);
  idx[id] = { name, created: now, updatedAt: now };
  const folder = cleanFolder(body.folder); if (folder) idx[id].folder = folder;
  saveIndex(req.user, idx);
  res.json(board);
});

app.get('/api/boards/:id', auth, (req, res) => {
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
  const b = readJSON(boardFile(req.user, req.params.id), null);
  if (!b) return res.status(404).json({ error: 'Not found' });
  res.json({ ...b, shared: boardShares(req.user, req.params.id).length });
});

// layers: [{id, name, op 0.05..1, hidden}] — keep sane values only
function cleanLayers(v, prev) {
  if (!Array.isArray(v)) return prev;
  const out = v.slice(0, 20).map((L, i) => ({
    id: String((L && L.id) || 'L' + i).slice(0, 40), name: String((L && L.name) || 'Layer ' + (i + 1)).slice(0, 40),
    op: Math.min(1, Math.max(0.05, Number(L && L.op) || 1)), hidden: !!(L && L.hidden),
  }));
  return out.length ? out : prev;
}
app.put('/api/boards/:id', auth, json, (req, res) => {
  const id = req.params.id;
  if (!ID_RE.test(id)) return res.status(400).json({ error: 'Bad id' });
  const file = boardFile(req.user, id);
  const cur = readJSON(file, null);
  if (!cur) return res.status(404).json({ error: 'Not found' });
  const body = req.body || {};
  if (!body.force && body.baseVersion !== cur.version)
    return res.status(409).json({ error: 'Changed on another device', version: cur.version });
  if (!Array.isArray(body.items)) return res.status(400).json({ error: 'items must be an array' });
  const now = Date.now();
  const next = {
    id,
    name: String(body.name || cur.name).slice(0, 120),
    bg: BGS.includes(body.bg) ? body.bg : cur.bg,
    paper: PAPERS.includes(body.paper) ? body.paper : (cur.paper || 'auto'),
    page: cleanPage(body.page, cur.page),
    items: body.items,
    layers: cleanLayers(body.layers, cur.layers),
    version: cur.version + 1,
    updatedAt: now,
  };
  if (overLimit(req.user, Buffer.byteLength(JSON.stringify(next)) - fs.statSync(file).size)) return res.status(413).json(fullMsg(req.user));
  writeJSON(file, next);
  const idx = loadIndex(req.user);
  idx[id] = { ...(idx[id] || { created: now }), name: next.name, updatedAt: now };
  saveIndex(req.user, idx);
  emit(roomKey(req.user, id), 'reload', { version: next.version });
  res.json({ ok: true, version: next.version, updatedAt: now });
});

app.patch('/api/boards/:id', auth, json, (req, res) => {
  // rename and/or move to a folder (used from the board list)
  const id = req.params.id, body = req.body || {};
  if (!ID_RE.test(id)) return res.status(400).json({ error: 'Bad id' });
  const file = boardFile(req.user, id);
  const cur = readJSON(file, null);
  if (!cur) return res.status(404).json({ error: 'Not found' });
  const idx = loadIndex(req.user);
  const meta = { ...(idx[id] || { created: cur.updatedAt }) };
  if (typeof body.name === 'string' && body.name.trim()) {
    cur.name = body.name.slice(0, 120); cur.version++; cur.updatedAt = Date.now();
    writeJSON(file, cur);
    meta.name = cur.name; meta.updatedAt = cur.updatedAt;
    emit(roomKey(req.user, id), 'reload', { version: cur.version });
  }
  if ('folder' in body) { const f = cleanFolder(body.folder); if (f) meta.folder = f; else delete meta.folder; }
  if ('pinned' in body) { if (body.pinned) meta.pinned = 1; else delete meta.pinned; }
  idx[id] = meta;
  saveIndex(req.user, idx);
  res.json({ ok: true, version: cur.version });
});

// folder names (folders can be empty, so they are kept apart from the notes)
function foldersFile(user) { return path.join(userDir('boards', user), 'folders.json'); }
// search inside notes: typed text (text boxes, sticky notes, shapes, connector labels, table cells)
function noteTexts(list) {
  const out = [];
  for (const it of Array.isArray(list) ? list : []) {
    if (it && typeof it.text === 'string' && it.text) out.push(it.text);
    if (it && it.type === 'table' && Array.isArray(it.cells)) for (const row of it.cells) for (const c of row || []) if (c) out.push(String(c));
  }
  return out;
}
app.get('/api/search', auth, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase().slice(0, 100);
  if (q.length < 2) return res.json([]);
  const out = [];
  for (const id of Object.keys(loadIndex(req.user))) {
    const b = readJSON(boardFile(req.user, id), null); if (!b) continue;
    for (const t of noteTexts(b.items)) {
      const i = t.toLowerCase().indexOf(q); if (i < 0) continue;
      const a = Math.max(0, i - 24), snip = t.slice(a, i + q.length + 40).replace(/\s+/g, ' ').trim();
      out.push({ id, snippet: (a ? '…' : '') + snip + (i + q.length + 40 < t.length ? '…' : '') });
      break;
    }
    if (out.length >= 100) break;
  }
  res.json(out);
});
app.get('/api/folders', auth, (req, res) => res.json(readJSON(foldersFile(req.user), [])));
app.put('/api/folders', auth, json, (req, res) => {
  const list = req.body && req.body.folders;
  if (!Array.isArray(list) || list.length > 500) return res.status(400).json({ error: 'Send a list of folder names' });
  writeJSON(foldersFile(req.user), [...new Set(list.map(cleanFolder).filter(Boolean))]);
  res.json({ ok: true });
});

// board thumbnails for the boards list (small JPEGs made by the app)
app.put('/api/boards/:id/thumb', auth, express.raw({ type: 'image/jpeg', limit: '512kb' }), (req, res) => {
  const id = req.params.id;
  if (!ID_RE.test(id)) return res.status(400).json({ error: 'Bad id' });
  if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'Send a JPEG' });
  const idx = loadIndex(req.user);
  if (!idx[id]) return res.status(404).json({ error: 'Not found' });
  fs.writeFileSync(thumbFile(req.user, id), req.body, { mode: 0o600 });
  idx[id].thumbAt = Date.now();
  saveIndex(req.user, idx);
  res.json({ ok: true, thumbAt: idx[id].thumbAt });
});
app.get('/api/boards/:id/thumb', auth, (req, res) => {
  if (!ID_RE.test(req.params.id)) return res.status(400).end();
  const file = thumbFile(req.user, req.params.id);
  if (!fs.existsSync(file)) return res.status(404).end();
  res.set('Cache-Control', 'private, max-age=31536000, immutable'); // URL carries ?v=thumbAt
  res.sendFile(file);
});

app.delete('/api/boards/:id', auth, (req, res) => {
  const id = req.params.id;
  if (!ID_RE.test(id)) return res.status(400).json({ error: 'Bad id' });
  const file = boardFile(req.user, id);
  // into the trash (restorable for TRASH_DAYS), remembering its folder and dates
  const idx = loadIndex(req.user), cur = readJSON(file, null);
  // ?purge=1 erases an empty scratch note outright (the app clears those away on start) instead of trashing it
  if (cur && req.query.purge === '1' && !(cur.items || []).length) fs.unlinkSync(file);
  else if (cur) { writeJSON(path.join(trashDir(req.user), id + '-' + Date.now() + '.json'), { ...cur, trashMeta: idx[id] || {} }); fs.unlinkSync(file); }
  try { fs.unlinkSync(thumbFile(req.user, id)); } catch {}
  endShares(req.user, id);
  delete idx[id];
  saveIndex(req.user, idx);
  res.json({ ok: true });
});

// ---------- trash ----------
// Deleted notes wait in boards/<user>/.trash for TRASH_DAYS, then are erased for good. Deleting from the
// trash erases the file at once, and pictures no note uses any more are erased too.
const TRASH_DAYS = 30, TRASH_RE = /^([a-z0-9]{6,40})-(\d{10,15})\.json$/;
const trashDir = user => userDir('boards', user + '/.trash');
const trashFiles = user => fs.readdirSync(trashDir(user)).filter(f => TRASH_RE.test(f));
function purgeImages(user) { // erase this account's pictures that no note (or trashed note) points at
  const dir = path.join(DATA, 'images', user); let imgs; try { imgs = fs.readdirSync(dir); } catch { return; }
  const used = new Set(), grab = f => { try { for (const m of fs.readFileSync(f, 'utf8').matchAll(/[a-f0-9]{32}\.(?:png|jpg|webp|gif)/g)) used.add(m[0]); } catch {} };
  const bd = path.join(DATA, 'boards', user);
  for (const f of fs.readdirSync(bd)) if (f.endsWith('.json')) grab(path.join(bd, f));
  for (const f of trashFiles(user)) grab(path.join(trashDir(user), f));
  const dayAgo = Date.now() - 864e5; // a picture just uploaded may belong to a note that hasn't saved yet
  for (const f of imgs) if (IMG_RE.test(f) && !used.has(f)) { const p = path.join(dir, f); try { if (fs.statSync(p).mtimeMs < dayAgo) fs.unlinkSync(p); } catch {} }
}
function purgeOldTrash() { // every account: erase trash older than TRASH_DAYS
  let accts; try { accts = fs.readdirSync(path.join(DATA, 'boards')); } catch { return; }
  const cutoff = Date.now() - TRASH_DAYS * 864e5;
  for (const u of accts) {
    if (!users[u]) continue;
    for (const f of trashFiles(u)) if (+f.match(TRASH_RE)[2] < cutoff) try { fs.unlinkSync(path.join(trashDir(u), f)); } catch {}
    purgeImages(u);
  }
}
app.get('/api/trash', auth, (req, res) => {
  res.json(trashFiles(req.user).map(f => {
    const p = path.join(trashDir(req.user), f), b = readJSON(p, {}), [, , t] = f.match(TRASH_RE);
    return { tid: f.slice(0, -5), name: b.name || 'Untitled', deletedAt: +t, size: fs.statSync(p).size, purgeAt: +t + TRASH_DAYS * 864e5 };
  }).sort((a, b) => b.deletedAt - a.deletedAt));
});
const trashPath = (req, res) => {
  const f = req.params.tid + '.json';
  if (!TRASH_RE.test(f)) { res.status(400).json({ error: 'Bad id' }); return null; }
  const p = path.join(trashDir(req.user), f);
  if (!fs.existsSync(p)) { res.status(404).json({ error: 'Not in the trash' }); return null; }
  return p;
};
app.post('/api/trash/:tid/restore', auth, (req, res) => {
  const p = trashPath(req, res); if (!p) return;
  const { trashMeta = {}, ...b } = readJSON(p, {}), idx = loadIndex(req.user);
  if (!ID_RE.test(b.id || '') || idx[b.id] || fs.existsSync(boardFile(req.user, b.id))) b.id = crypto.randomBytes(8).toString('hex');
  b.updatedAt = Date.now(); writeJSON(boardFile(req.user, b.id), b); fs.unlinkSync(p);
  idx[b.id] = { name: b.name, created: trashMeta.created || b.updatedAt, updatedAt: b.updatedAt, ...(trashMeta.folder ? { folder: trashMeta.folder } : {}) };
  saveIndex(req.user, idx);
  res.json({ ok: true, id: b.id });
});
app.delete('/api/trash/:tid', auth, (req, res) => { // erase one for good
  const p = trashPath(req, res); if (!p) return;
  fs.unlinkSync(p); purgeImages(req.user); res.json({ ok: true });
});
app.delete('/api/trash', auth, (req, res) => { // empty the trash
  for (const f of trashFiles(req.user)) fs.unlinkSync(path.join(trashDir(req.user), f));
  purgeImages(req.user); res.json({ ok: true });
});

// ---------- images ----------
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const rawImage = express.raw({ type: Object.keys(EXT), limit: MAX_IMAGE_MB + 'mb' });
function saveImage(user, req, res, share) {
  const ext = EXT[(req.headers['content-type'] || '').split(';')[0]];
  if (!ext || !Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'Send a PNG, JPEG, WebP or GIF' });
  const name = crypto.createHash('md5').update(req.body).digest('hex') + '.' + ext;
  const file = path.join(userDir('images', user), name);
  if (!fs.existsSync(file)) {
    if (overLimit(user, req.body.length)) return res.status(413).json(fullMsg(user));
    if (share) { // a guest on a can-edit link
      const key = 'gi:' + ipOf(req);
      if (over(key, GUEST_UPLOADS)) return res.status(429).json({ error: 'Too many pictures added. Try again in 15 minutes.' });
      if ((share.uploaded || 0) + req.body.length > SHARE_UPLOAD_MB * MB)
        return res.status(413).json({ error: 'This link has added as many pictures as it can. Ask the owner to add more.', full: true });
      bump(key); share.uploaded = (share.uploaded || 0) + req.body.length; saveShares();
    }
    fs.writeFileSync(file, req.body, { mode: 0o600 });
  }
  res.json({ url: '/api/images/' + name });
}
function sendImage(user, req, res) {
  if (!IMG_RE.test(req.params.name)) return res.status(400).end();
  const file = path.join(userDir('images', user), req.params.name);
  if (!fs.existsSync(file)) return res.status(404).end();
  res.set('Cache-Control', 'private, max-age=31536000, immutable');
  res.sendFile(file);
}
app.post('/api/images', auth, rawImage, (req, res) => saveImage(req.user, req, res));
app.get('/api/images/:name', auth, (req, res) => sendImage(req.user, req, res));

// ---------- sharing & editing together ----------
// A note can have two links: view-only and can-edit. Anyone with a link opens the note without
// signing in. Everyone who has the note open (owner and guests) is in a "room": changes go to the
// server item by item and are pushed to the others over server-sent events within a second.
const SHARES_FILE = path.join(DATA, 'shares.json');
let shares = readJSON(SHARES_FILE, {}); // token -> { owner, board, mode: 'view' | 'edit', created, expires }
const saveShares = () => writeJSON(SHARES_FILE, shares);
const TOKEN_RE = /^[a-f0-9]{32}$/, CLIENT_RE = /^[a-z0-9]{6,40}$/;
const SHARE_DAYS = [0, 1, 7, 30];
// Guests on a can-edit link write into the owner's storage. The owner may have no limit, so guests get their own:
// at most SHARE_UPLOAD_MB of new pictures per link, at most GUEST_UPLOADS pictures per address per 15 minutes,
// and a note never grows past MAX_BOARD_MB through guest edits.
const SHARE_UPLOAD_MB = +process.env.SHARE_UPLOAD_MB || 200, GUEST_UPLOADS = +process.env.GUEST_UPLOADS || 60;
function shareOf(token) {
  if (!TOKEN_RE.test(token || '')) return null;
  const s = shares[token];
  if (!s || (s.expires && Date.now() > s.expires) || !users[s.owner]) return null;
  if (!fs.existsSync(boardFile(s.owner, s.board))) return null;
  return s;
}
function boardShares(owner, id) {
  return Object.entries(shares).filter(([, s]) => s.owner === owner && s.board === id && !(s.expires && Date.now() > s.expires))
    .map(([token, s]) => ({ token, mode: s.mode, created: s.created, expires: s.expires || 0 }));
}
function endShares(owner, id, mode) { // turn links off and send their guests away
  for (const [token, s] of Object.entries(shares)) if (s.owner === owner && s.board === id && (!mode || s.mode === mode)) { delete shares[token]; kick(token); }
  saveShares();
}
setInterval(() => { // tidy expired links
  let n = 0; for (const [t, s] of Object.entries(shares)) if (s.expires && Date.now() > s.expires) { delete shares[t]; kick(t); n++; }
  if (n) saveShares();
}, 3600e3).unref();
function guestShare(req, res, next) {
  const s = shareOf(req.params.token);
  if (!s) return res.status(404).json({ error: 'This link has expired or been turned off' });
  req.share = s; next();
}
const canEdit = (req, res, next) => req.share.mode === 'edit' ? next() : res.status(403).json({ error: 'This link is view-only' });

app.get('/api/boards/:id/shares', auth, (req, res) => {
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
  res.json(boardShares(req.user, req.params.id));
});
app.post('/api/boards/:id/shares', auth, json, (req, res) => { // make a link, or change its expiry (the link stays the same)
  const id = req.params.id, body = req.body || {};
  if (!ID_RE.test(id) || !fs.existsSync(boardFile(req.user, id))) return res.status(404).json({ error: 'Not found' });
  const mode = body.mode === 'edit' ? 'edit' : 'view', days = SHARE_DAYS.includes(+body.days) ? +body.days : 0;
  const expires = days ? Date.now() + days * 864e5 : 0;
  const have = Object.entries(shares).find(([, s]) => s.owner === req.user && s.board === id && s.mode === mode && !(s.expires && Date.now() > s.expires));
  if (have) have[1].expires = expires;
  else shares[crypto.randomBytes(16).toString('hex')] = { owner: req.user, board: id, mode, created: Date.now(), expires };
  saveShares();
  res.json(boardShares(req.user, id));
});
app.delete('/api/boards/:id/shares/:mode', auth, (req, res) => {
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
  endShares(req.user, req.params.id, req.params.mode === 'edit' ? 'edit' : 'view');
  res.json(boardShares(req.user, req.params.id));
});

// guests
app.get('/s/:token', (req, res) => res.redirect(302, '/?s=' + encodeURIComponent(req.params.token)));
app.get('/api/s/:token', guestShare, (req, res) => {
  const s = req.share, b = readJSON(boardFile(s.owner, s.board), null);
  if (!b) return res.status(404).json({ error: 'This link has expired or been turned off' });
  res.json({ mode: s.mode, owner: s.owner, expires: s.expires || 0, board: b });
});
app.get('/api/s/:token/images/:name', guestShare, (req, res) => sendImage(req.share.owner, req, res));
app.post('/api/s/:token/images', guestShare, canEdit, rawImage, (req, res) => saveImage(req.share.owner, req, res, req.share));

// live rooms
const rooms = new Map(); // "owner/board" -> Map(clientId -> { res, name, mode, owner, token })
const roomKey = (owner, id) => owner.toLowerCase() + '/' + id;
function emit(key, event, data, except) {
  const room = rooms.get(key); if (!room) return;
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const [cid, c] of room) if (cid !== except) c.res.write(msg);
}
function presence(key) {
  const room = rooms.get(key); if (!room) return;
  emit(key, 'presence', [...room].map(([id, c]) => ({ id, name: c.name, mode: c.mode, owner: c.owner })));
}
function kick(token) {
  for (const [key, room] of rooms) for (const [cid, c] of room) if (c.token === token) {
    c.res.write('event: ended\ndata: {}\n\n'); c.res.end(); room.delete(cid); presence(key);
  }
}
function joinRoom(req, res, key, who) {
  const cid = String(req.query.c || ''); if (!CLIENT_RE.test(cid)) return res.status(400).end();
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  res.write('retry: 3000\n\n');
  const name = String(req.query.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30) || (who.owner ? who.owner : 'Guest');
  if (!rooms.has(key)) rooms.set(key, new Map());
  const room = rooms.get(key);
  const old = room.get(cid); if (old) old.res.end();
  room.set(cid, { res, name, mode: who.mode, owner: !!who.owner, token: who.token });
  presence(key);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => {
    clearInterval(ping);
    if (room.get(cid) && room.get(cid).res === res) { room.delete(cid); if (!room.size) rooms.delete(key); else presence(key); }
  });
}
app.get('/api/boards/:id/live', auth, (req, res) => {
  if (!ID_RE.test(req.params.id) || !fs.existsSync(boardFile(req.user, req.params.id))) return res.status(404).end();
  joinRoom(req, res, roomKey(req.user, req.params.id), { owner: req.user, mode: 'edit' });
});
app.get('/api/s/:token/live', guestShare, (req, res) => joinRoom(req, res, roomKey(req.share.owner, req.share.board), { mode: req.share.mode, token: req.params.token }));

// item-by-item changes: { c: clientId, ops: [{ t: 'put', item } | { t: 'del', id }], order?: [ids], meta?: {...} }
function applyOps(owner, id, body, res, guest) {
  const file = boardFile(owner, id), cur = readJSON(file, null);
  if (!cur) return res.status(404).json({ error: 'Not found' });
  const ops = (Array.isArray(body.ops) ? body.ops : []).filter(o => o && (o.t === 'del' ? typeof o.id === 'string'
    : o.t === 'put' && o.item && typeof o.item === 'object' && !Array.isArray(o.item) && typeof o.item.id === 'string' && o.item.id.length <= 40 && typeof o.item.type === 'string'));
  const items = Array.isArray(cur.items) ? cur.items.slice() : [], pos = new Map(items.map((it, i) => [it && it.id, i]));
  for (const o of ops) {
    if (o.t === 'put') { const i = pos.get(o.item.id); if (i != null) items[i] = o.item; else { pos.set(o.item.id, items.length); items.push(o.item); } }
    else { const i = pos.get(o.id); if (i != null) { items[i] = null; pos.delete(o.id); } }
  }
  let next = items.filter(Boolean);
  const order = Array.isArray(body.order) ? body.order.filter(x => typeof x === 'string').slice(0, 200000) : null;
  if (order) { // the sender's stacking order; items it doesn't know about yet stay on top
    const rank = new Map(order.map((x, i) => [x, i]));
    next = next.map((it, i) => [it, rank.has(it.id) ? rank.get(it.id) : 1e9 + i]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  }
  const m = body.meta && typeof body.meta === 'object' ? body.meta : null, meta = {};
  const out = { ...cur, items: next, version: cur.version + 1, updatedAt: Date.now() };
  if (m) {
    if (typeof m.name === 'string' && m.name.trim()) out.name = meta.name = m.name.slice(0, 120);
    if (BGS.includes(m.bg)) out.bg = meta.bg = m.bg;
    if (PAPERS.includes(m.paper)) out.paper = meta.paper = m.paper;
    if (m.page) out.page = meta.page = cleanPage(m.page, cur.page);
    if (Array.isArray(m.layers)) out.layers = meta.layers = cleanLayers(m.layers, cur.layers);
  }
  const size = Buffer.byteLength(JSON.stringify(out)), grow = size - fs.statSync(file).size;
  if (overLimit(owner, grow)) return res.status(413).json(fullMsg(owner));
  if (guest && grow > 0 && size > MAX_BOARD_MB * MB) return res.status(413).json({ error: 'This note is as big as a shared note can get. Ask the owner to make room.', full: true });
  writeJSON(file, out);
  const idx = loadIndex(owner);
  idx[id] = { ...(idx[id] || { created: out.updatedAt }), name: out.name, updatedAt: out.updatedAt };
  saveIndex(owner, idx);
  const from = CLIENT_RE.test(String(body.c || '')) ? String(body.c) : '';
  emit(roomKey(owner, id), 'ops', { from, ops, order, meta: m ? meta : null, version: out.version }, from);
  res.json({ ok: true, version: out.version, updatedAt: out.updatedAt });
}
app.post('/api/boards/:id/ops', auth, json, (req, res) => {
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
  applyOps(req.user, req.params.id, req.body || {}, res);
});
app.post('/api/s/:token/ops', guestShare, canEdit, json, (req, res) => applyOps(req.share.owner, req.share.board, req.body || {}, res, true));

// ---------- monthly backup to a private GitHub repo ----------
// Set BACKUP_GITHUB_REPO=owner/repo and BACKUP_GITHUB_TOKEN (fine-grained token with Contents:
// read & write on that one repo). On the BACKUP_DAY of each month (default 1st) the whole data
// folder (except sign-in sessions) is packed into a .tar.gz and committed to that repo.
const zlib = require('zlib');
const BK = {
  repo: (process.env.BACKUP_GITHUB_REPO || '').trim(),
  token: (process.env.BACKUP_GITHUB_TOKEN || '').trim(),
  branch: (process.env.BACKUP_BRANCH || '').trim(),
  dir: (process.env.BACKUP_PATH || 'jasnotes-backups').replace(/^\/+|\/+$/g, ''),
  day: Math.min(28, Math.max(1, parseInt(process.env.BACKUP_DAY, 10) || 1)),
  api: (process.env.BACKUP_API || 'https://api.github.com').replace(/\/+$/, ''),
};
const backupConfigured = () => /^[\w.-]+\/[\w.-]+$/.test(BK.repo) && !!BK.token;
const BACKUP_FILE = path.join(DATA, 'backup.json');
let backupState = readJSON(BACKUP_FILE, {});
let backupRunning = false;

function backupFiles(dir = DATA, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? rel + '/' + e.name : e.name, full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...backupFiles(full, r));
    else if (e.isFile() && !['sessions.json', 'backup.json'].includes(r) && !e.name.endsWith('.tmp')) out.push({ rel: r, full });
  }
  return out;
}
function tarHeader(name, size, mtime) {
  const h = Buffer.alloc(512);
  let prefix = '';
  if (Buffer.byteLength(name) > 100) { const i = name.lastIndexOf('/', name.length - 2); prefix = name.slice(0, i); name = name.slice(i + 1); }
  h.write(name, 0, 100); h.write('0000600\0', 100); h.write('0000000\0', 108); h.write('0000000\0', 116);
  h.write(size.toString(8).padStart(11, '0') + '\0', 124);
  h.write(Math.floor(mtime / 1000).toString(8).padStart(11, '0') + '\0', 136);
  h.write('        ', 148); h.write('0', 156); h.write('ustar\0', 257); h.write('00', 263);
  if (prefix) h.write(prefix, 345, 155);
  let sum = 0; for (const b of h) sum += b;
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
  return h;
}
function tarBuffer(files) {
  const parts = [];
  for (const f of files) {
    const data = fs.readFileSync(f.full), st = fs.statSync(f.full);
    parts.push(tarHeader(f.rel, data.length, st.mtimeMs), data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  parts.push(Buffer.alloc(1024));
  return Buffer.concat(parts);
}
async function ghPut(repoPath, buf, message) {
  const url = `${BK.api}/repos/${BK.repo}/contents/${repoPath.split('/').map(encodeURIComponent).join('/')}`;
  const body = { message, content: buf.toString('base64') };
  if (BK.branch) body.branch = BK.branch;
  const r = await fetch(url, {
    method: 'PUT', body: JSON.stringify(body),
    headers: { Authorization: `Bearer ${BK.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'jasnotes-backup', 'Content-Type': 'application/json' },
  });
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    throw new Error(r.status === 401 || r.status === 403 ? `GitHub refused the token (${r.status}) — check it has Contents: read & write on ${BK.repo}`
      : r.status === 404 ? `GitHub can't find ${BK.repo} with this token (404)` : `GitHub error ${r.status}: ${t.slice(0, 160)}`);
  }
}
async function runBackup(reason) {
  if (backupRunning) throw new Error('A backup is already running');
  if (!backupConfigured()) throw new Error('Backups are not set up on the server');
  backupRunning = true; backupState.lastTry = Date.now();
  try {
    const files = backupFiles(), tar = tarBuffer(files);
    const gz = zlib.gzipSync(tar, { level: 9 });
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    const month = `${d.getFullYear()}-${p2(d.getMonth() + 1)}`, name = `jasnotes-${month}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.tar.gz`;
    const PART = 25 * 1024 * 1024, parts = [];
    for (let i = 0; i < gz.length; i += PART) parts.push(gz.subarray(i, i + PART));
    for (let i = 0; i < parts.length; i++) {
      const file = parts.length === 1 ? `${BK.dir}/${month}/${name}` : `${BK.dir}/${month}/${name}.part${p2(i + 1)}`;
      await ghPut(file, parts[i], `JasNotes ${reason} backup ${month}-${p2(d.getDate())}${parts.length > 1 ? ` (part ${i + 1} of ${parts.length})` : ''}`);
    }
    backupState = { ...backupState, lastOk: Date.now(), lastFile: `${BK.dir}/${month}/${name}`, lastSize: gz.length, lastParts: parts.length, lastFiles: files.length, lastError: '' };
    console.log(`[backup] ${reason}: ${files.length} files, ${(gz.length / 1048576).toFixed(1)} MB -> ${BK.repo}`);
    return backupState;
  } catch (err) {
    backupState.lastError = String(err.message || err);
    console.error('[backup] failed:', backupState.lastError);
    throw err;
  } finally { backupRunning = false; writeJSON(BACKUP_FILE, backupState); }
}
function backupDue() {
  if (!backupConfigured() || backupRunning) return false;
  const now = new Date(); if (now.getDate() < BK.day) return false;
  const last = backupState.lastOk ? new Date(backupState.lastOk) : null;
  const doneThisMonth = last && last.getFullYear() === now.getFullYear() && last.getMonth() === now.getMonth();
  return !doneThisMonth && Date.now() - (backupState.lastTry || 0) > 6 * 3600e3; // failed tries retry every 6 h
}
const backupCheck = () => { if (backupDue()) runBackup('monthly').catch(() => {}); };
setTimeout(backupCheck, 2 * 60e3).unref();
setInterval(backupCheck, 30 * 60e3).unref();
// ---------- one-time move to the Cloudflare server ----------
// Set MIGRATE_TO=https://jasnotes-app.<you>.workers.dev and restart: accounts, sign-ins, notes (with the trash),
// thumbnails, pictures, folders and share links are sent there, then this copy turns read-only.
async function migrateTo(base) {
  base = base.replace(/\/+$/, '');
  const keyFile = path.join(DATA, '.move-key'); // kept so a failed move can be tried again
  if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(24).toString('hex'), { mode: 0o600 });
  const key = fs.readFileSync(keyFile, 'utf8').trim();
  const post = async (step, data, qs = '') => {
    const raw = Buffer.isBuffer(data);
    const r = await fetch(`${base}/api/migrate/${step}${qs}`, { method: 'POST', body: raw ? data : JSON.stringify(data),
      headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json', 'x-migrate-key': key, Origin: base } });
    if (!r.ok) throw new Error(`${step}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  };
  if (!Object.keys(users).length) throw new Error(`no accounts found in ${DATA}: check the volume points at your JasNotes data`);
  pruneSessions();
  await post('start', { users, sessions });
  let notes = 0, pics = 0;
  for (const user of Object.keys(users)) {
    const send = async (b, m) => { // a note goes in batches of items so no single request is big
      const meta = { id: b.id, name: b.name, bg: b.bg, paper: b.paper, page: b.page, layers: b.layers, version: b.version, updatedAt: b.updatedAt,
        created: m.created, folder: m.folder, pinned: m.pinned, thumbAt: m.thumbAt, trashedAt: m.trashedAt };
      let batch = [], size = 0, first = true;
      const flush = async () => { await post('board', { user, meta, items: batch, first }); first = false; batch = []; size = 0; };
      for (const it of Array.isArray(b.items) ? b.items : []) {
        if (!it || typeof it !== 'object') continue;
        if (typeof it.id !== 'string' || !it.id) it.id = 'm' + crypto.randomBytes(6).toString('hex');
        const j = JSON.stringify(it); batch.push([it.id, j]); size += j.length;
        if (size > 512 * 1024) await flush();
      }
      await flush(); notes++;
    };
    const idx = loadIndex(user), seen = new Set();
    for (const id of Object.keys(idx)) {
      const b = readJSON(boardFile(user, id), null); if (!b) continue;
      b.id = id; seen.add(id); await send(b, idx[id]);
      if (fs.existsSync(thumbFile(user, id))) await post('blob', fs.readFileSync(thumbFile(user, id)), `?user=${encodeURIComponent(user)}&k=thumb/${id}`);
    }
    for (const f of trashFiles(user)) {
      const { trashMeta = {}, ...b } = readJSON(path.join(trashDir(user), f), {});
      if (!ID_RE.test(b.id || '') || seen.has(b.id)) b.id = crypto.randomBytes(8).toString('hex');
      seen.add(b.id); await send(b, { ...trashMeta, trashedAt: +f.match(TRASH_RE)[2] });
    }
    await post('folders', { user, folders: readJSON(foldersFile(user), []) });
    let imgs = []; try { imgs = fs.readdirSync(path.join(DATA, 'images', user)).filter(n => IMG_RE.test(n)); } catch {}
    for (const n of imgs) { await post('blob', fs.readFileSync(path.join(DATA, 'images', user, n)), `?user=${encodeURIComponent(user)}&k=img/${n}`); pics++; }
  }
  await post('shares', { shares });
  await post('done', {});
  fs.writeFileSync(MOVED_FILE, base);
  console.log(`[move] done: ${Object.keys(users).length} accounts, ${notes} notes, ${pics} pictures -> ${base}`);
}
if (process.env.MIGRATE_TO && !fs.existsSync(MOVED_FILE)) {
  console.log('[move] sending everything to', process.env.MIGRATE_TO);
  setTimeout(() => migrateTo(process.env.MIGRATE_TO).catch(e => console.error('[move] failed (nothing changed here, fix and restart to try again):', e.message)), 3000);
}

// the owner is the first account created
const ownerName = () => (Object.entries(users).sort((a, b) => a[1].created - b[1].created)[0] || [])[0];

// storage: your own use, and (owner only) every account's use and limit
app.get('/api/storage', auth, (req, res) => res.json({ used: usedBytes(req.user), limit: limitBytes(req.user), admin: req.user === ownerName() }));
const ownerOnly = (req, res, next) => req.user === ownerName() ? next() : res.status(403).json({ error: 'Only the owner account can do that' });
app.get('/api/admin/users', auth, ownerOnly, (req, res) => {
  const owner = ownerName();
  res.json(Object.entries(users).sort((a, b) => a[1].created - b[1].created)
    .map(([k, u]) => ({ user: k, name: u.name, created: u.created, used: usedBytes(k), limitMB: u.limitMB || 0, owner: k === owner })));
});
app.patch('/api/admin/users/:user', auth, ownerOnly, json, (req, res) => {
  const k = String(req.params.user).toLowerCase(), u = users[k];
  if (!u) return res.status(404).json({ error: 'No such account' });
  const v = req.body && req.body.limitMB;
  if (v === null || v === 0 || v === '') delete u.limitMB; // no limit
  else if (Number.isFinite(+v) && +v >= 1 && +v <= 1e6) u.limitMB = Math.round(+v);
  else return res.status(400).json({ error: 'Limit: 1 to 1,000,000 MB, or empty for no limit' });
  saveUsers();
  res.json({ ok: true, limitMB: u.limitMB || 0 });
});
app.get('/api/backup', auth, (req, res) => {
  const { lastOk, lastFile, lastSize, lastParts, lastFiles, lastError, lastTry } = backupState;
  res.json({ configured: backupConfigured(), repo: backupConfigured() ? BK.repo : '', day: BK.day, owner: req.user === ownerName(), running: backupRunning, lastOk, lastFile, lastSize, lastParts, lastFiles, lastError, lastTry });
});
app.post('/api/backup', auth, async (req, res) => {
  if (req.user !== ownerName()) return res.status(403).json({ error: 'Only the owner account can start a backup' });
  try { res.json({ ok: true, ...(await runBackup('manual')) }); } catch (err) { res.status(500).json({ error: err.message }); }
});

// ---------- static front end ----------
// pdf.js (PDF import) is served from our own origin so the strict CSP still holds
const PDFJS = path.join(path.dirname(require.resolve('pdfjs-dist/package.json')));
app.use('/vendor/pdfjs', express.static(path.join(PDFJS, 'build'), { maxAge: '7d' }));
app.use('/vendor/pdfjs/standard_fonts', express.static(path.join(PDFJS, 'standard_fonts'), { maxAge: '7d' }));
app.use('/vendor/pdfjs/cmaps', express.static(path.join(PDFJS, 'cmaps'), { maxAge: '7d' }));

app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, p) {
    if (p.endsWith('.html') || p.endsWith('sw.js')) res.set('Cache-Control', 'no-cache');
  },
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// the owner asked for their old trash to be emptied once (v1.19); after that, trash is kept TRASH_DAYS
{
  const mark = path.join(DATA, '.owner-trash-emptied');
  const owner = ownerName();
  if (owner && !fs.existsSync(mark)) {
    try { for (const f of fs.readdirSync(trashDir(owner))) fs.rmSync(path.join(trashDir(owner), f), { recursive: true, force: true }); } catch {}
    fs.writeFileSync(mark, new Date().toISOString());
  }
}
purgeOldTrash(); setInterval(purgeOldTrash, 6 * 3600e3).unref();

app.listen(PORT, () => {
  console.log(`JasNotes listening on :${PORT} — data in ${DATA}`);
  if (!Object.keys(users).length) console.log('No users yet: open the app to create the first account.');
});
