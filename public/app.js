'use strict';
// JasNotes — infinite canvas notes, sketching and flowcharts.
(() => {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const cv = $('#cv'), ctx = cv.getContext('2d');
const editor = $('#editor');
const mctx = document.createElement('canvas').getContext('2d');
let W = innerWidth, H = innerHeight, dpr = 1;

// ---------- constants ----------
const FONT = 'ui-sans-serif, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const font = (fs, bold, ff) => `${bold ? '600 ' : ''}${fs}px ${(ff && FAMS[ff]) || FONT}`; // ff: a text box's font (FAMS key)
const LH = 1.3;
const PAPER_LIGHT = '#fbfaf7', PAPER_DARK = '#18191c', PAPER_OLED = '#000000';
const ACCENT = '#3157d5';
const INK = ['#1f2328', '#5c6370', '#d1342f', '#e8590c', '#2f9e44', '#1c7ed6', '#7048e8', '#c2255c'];
const HL = ['#ffd43b', '#8ce99a', '#74c0fc', '#faa2c1', '#ffa94d'];
const FILLS = ['none', '#ffffff', '#f1f3f5', '#fff3bf', '#d3f9d8', '#d0ebff', '#e5dbff', '#ffe3e3'];
const STICKY = ['#fff3a3', '#ffd8a8', '#c3fae8', '#d0ebff', '#f3d9fa', '#e9ecef'];
const TAPE = ['#f2b544', '#ef8fb1', '#7fb8e6', '#8fcf7e', '#b9a3e3', '#6b7280'];
const PEN_SIZES = [1.5, 2.5, 4, 7];
const HL_SIZES = [12, 18, 28];
const ER_SIZES = [14, 28, 56];
const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 80, 96];
const ZMIN = 0.05, ZMAX = 12;
const APP_VERSION = '1.37.0'; // shown in Settings → About
const NUMERIC = new Set(['penSize', 'hlSize', 'eraserSize', 'textSize', 'fadeTime', 'arrowSize']);
const textFF = () => (prefs.textFont && prefs.textFont !== 'sans' ? { ff: prefs.textFont } : {});
const SHAPES = [
  ['process', 'Process', '<rect x="3" y="4" width="32" height="18" rx="2"/>'],
  ['decision', 'Decision', '<path d="M19 2 36 13 19 24 2 13z"/>'],
  ['terminator', 'Start / End', '<rect x="3" y="5" width="32" height="16" rx="8"/>'],
  ['data', 'Input / Output', '<path d="M9 4h27l-7 18H2z"/>'],
  ['document', 'Document', '<path d="M3 4h32v15c-6-4-10 4-16 2S9 16 3 20z"/>'],
  ['database', 'Database', '<path d="M8 6v14c0 2.2 5 4 11 4s11-1.8 11-4V6"/><ellipse cx="19" cy="6" rx="11" ry="3.5"/>'],
  ['subprocess', 'Subprocess', '<rect x="3" y="4" width="32" height="18" rx="1"/><path d="M8 4v18M30 4v18"/>'],
  ['hexagon', 'Preparation', '<path d="M9 3h20l7 10-7 10H9L2 13z"/>'],
  ['ellipse', 'Ellipse', '<ellipse cx="19" cy="13" rx="16" ry="10"/>'],
];
// General shapes. Polygons are in unit coordinates (0..1 of the shape's box).
const BASIC_SHAPES = [
  ['rect', 'Rectangle', '<rect x="5" y="4" width="28" height="18"/>'],
  ['rounded', 'Rounded rectangle', '<rect x="5" y="4" width="28" height="18" rx="6"/>'],
  ['ellipse', 'Circle / ellipse', '<ellipse cx="19" cy="13" rx="12" ry="10"/>'],
  ['triangle', 'Triangle', '<path d="M19 3 31 23H7z"/>'],
  ['rtriangle', 'Right triangle', '<path d="M9 3v20h20z"/>'],
  ['decision', 'Diamond', '<path d="M19 2 31 13 19 24 7 13z"/>'],
  ['pentagon', 'Pentagon', '<path d="M19 3 30 11 26 23H12L8 11z"/>'],
  ['hexagon', 'Hexagon', '<path d="M12 3h14l6 10-6 10H12L6 13z"/>'],
  ['octagon', 'Octagon', '<path d="M14 3h10l6 6v8l-6 6H14l-6-6V9z"/>'],
  ['star', 'Star', '<path d="M19 2l3.3 6.8 7.5 1.1-5.4 5.3 1.3 7.4-6.7-3.5-6.7 3.5 1.3-7.4-5.4-5.3 7.5-1.1z"/>'],
  ['heart', 'Heart', '<path d="M19 23C9 16 6 12 6 8.5 6 5.5 8.3 3.5 11 3.5c3 0 5 2 8 5.2 3-3.2 5-5.2 8-5.2 2.7 0 5 2 5 5 0 3.5-3 7.5-13 14.5z"/>'],
  ['cloud', 'Cloud', '<path d="M12 22c-4 0-6-2.5-5.5-5.5C4 15 4.5 11 8 10.5 8.5 6 13 4 16.5 6.5 19 3 25 4 26 8.5c4 0 6 4 4 7 1 3.5-1.5 6.5-5 6.5z"/>'],
  ['arrow', 'Arrow', '<path d="M4 9h18V4l12 9-12 9v-5H4z"/>'],
  ['plus', 'Plus', '<path d="M15 3h8v6h8v8h-8v6h-8v-6H7V9h8z"/>'],
  ['bubble', 'Speech bubble', '<path d="M6 4h26a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H16l-6 5v-5H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>'],
];
const UNIT_POLY = {
  rect: [[0, 0], [1, 0], [1, 1], [0, 1]],
  triangle: [[0.5, 0], [1, 1], [0, 1]],
  rtriangle: [[0, 0], [0, 1], [1, 1]],
  pentagon: [[0.5, 0], [1, 0.38], [0.81, 1], [0.19, 1], [0, 0.38]],
  octagon: [[0.29, 0], [0.71, 0], [1, 0.29], [1, 0.71], [0.71, 1], [0.29, 1], [0, 0.71], [0, 0.29]],
  arrow: [[0, 0.3], [0.6, 0.3], [0.6, 0], [1, 0.5], [0.6, 1], [0.6, 0.7], [0, 0.7]],
  plus: [[0.33, 0], [0.67, 0], [0.67, 0.33], [1, 0.33], [1, 0.67], [0.67, 0.67], [0.67, 1], [0.33, 1], [0.33, 0.67], [0, 0.67], [0, 0.33], [0.33, 0.33]],
  star: (() => { // 5-point star stretched to fill its box
    const P = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.38 : 1; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1]));
    return P.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);
  })(),
};
// [horizontal inset, vertical shift] for shape labels, as fractions of the box
const LABEL_FIT = { triangle: [0.25, 0.18], rtriangle: [0.12, 0.2], pentagon: [0.15, 0.06], octagon: [0.12, 0], star: [0.3, 0.08], heart: [0.22, -0.05], cloud: [0.2, 0.03], arrow: [0.08, 0], plus: [0.34, 0], bubble: [0.06, -0.11] };
const SHAPE_SIZE = { decision: [160, 110], ellipse: [130, 90], terminator: [160, 64], database: [120, 110], triangle: [130, 115], rtriangle: [120, 120], pentagon: [125, 120], octagon: [120, 120], star: [130, 125], heart: [130, 120], cloud: [180, 115], arrow: [170, 90], plus: [110, 110], bubble: [180, 110], rect: [160, 100], rounded: [160, 100] };

// ---------- prefs ----------
let prefs = { basicFill: 'none', tapeColor: TAPE[0], penGlow: '', scribble: '1', fadeTime: 3, penDash: '', pagePanel: false, penColor: INK[0], penSize: 2.5, hlColor: HL[0], hlSize: 18, eraserSize: 28, shapeKind: 'process', shapeFill: '#ffffff', textColor: INK[0], textSize: 20, stickyColor: STICKY[0], route: 'elbow', arrow: 'end', arrowColor: INK[0], arrowSize: 2, arrowEnds: 'end', arrowHead: '0.6', snap: false, lastTool: 'pen', theme: 'auto', fingerMode: 'auto', penTimeout: 15, holdMs: 500, penSeen: false, penType: 'ball', penButton: 'erase', startup: 'files', customColors: [], eraserMode: 'stroke', dock: 'auto', shapeSnap: true, curveSmooth: true, arrowSnap: '', zoomH: 64, folderView: '' };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('jn-prefs') || '{}')); } catch {}
if (!prefs.startupV2) { prefs.startup = 'files'; prefs.startupV2 = 1; } // v1.17: open on the notes list (once; you can change it in Settings)
if ('penOnly' in prefs) { if (prefs.penOnly) prefs.penSeen = true; delete prefs.penOnly; } // v1.0 setting -> new auto mode
function savePrefs() { try { localStorage.setItem('jn-prefs', JSON.stringify(prefs)); } catch {} }

// ---------- theme ----------
// Stored colors never change; dark mode only changes how they are displayed. Exports always use light colors.
// `uiDark` = app chrome theme. `dark` = the current paper is dark, so stored ink colours are shown lightened.
let dark = false, uiDark = false, paperOverride = null;
let fading = [], fadeWriting = false, fadeT = 0; // disappearing ink
const PAPERS = { white: '#ffffff', ivory: '#faf5e6', gray: '#e6e7ea', black: '#17181b', oled: '#000000' };
const PAPER_NAMES = [['auto', 'Auto'], ['white', 'White'], ['ivory', 'Ivory'], ['gray', 'Gray'], ['black', 'Black'], ['oled', 'OLED']];
const PAGE_SIZES = { letter: [612, 792, 'Letter'], a4: [595, 842, 'A4'], a5: [420, 595, 'A5'], legal: [612, 1008, 'Legal'], a3: [842, 1191, 'A3'], tabloid: [792, 1224, 'Tabloid'] };
const paperIsDark = (p, ui) => p === 'black' || p === 'oled' || ((!p || p === 'auto') && ui);
const DARK_MAP = {
  '#1f2328': '#e7e6e3', '#5c6370': '#a7abb3', '#ffffff': '#26282c', '#fff': '#26282c', '#f1f3f5': '#31343a',
  '#fff3bf': '#4b4322', '#d3f9d8': '#21402a', '#d0ebff': '#1e3a52', '#e5dbff': '#362b56', '#ffe3e3': '#512b2b',
  '#c9cdd2': '#3c3f46', '#868e96': '#5f646d', '#eceae4': '#2a2b2f', '#d6d3ca': '#3a3c41',
};
const tc = c => (dark && typeof c === 'string' && DARK_MAP[c.toLowerCase()]) || c;
function paper() {
  if (paperOverride) return paperOverride;
  const p = board && board.paper;
  return p && PAPERS[p] ? PAPERS[p] : (uiDark ? (prefs.theme === 'oled' ? PAPER_OLED : PAPER_DARK) : PAPER_LIGHT);
}
function updateInk() { dark = paperIsDark(board && board.paper, uiDark); updateDots(); requestRender(); }
// Run `fn` drawing as it should look when exported (auto paper exports as white).
function asExported(fn) {
  const p = board && board.paper, was = dark;
  dark = p === 'black' || p === 'oled'; paperOverride = p && PAPERS[p] ? PAPERS[p] : '#ffffff';
  try { return fn(paperOverride); } finally { dark = was; paperOverride = null; }
}
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const oled = prefs.theme === 'oled';
  uiDark = oled || prefs.theme === 'dark' || (prefs.theme === 'auto' && !!(darkMQ && darkMQ.matches));
  document.documentElement.dataset.theme = uiDark ? 'dark' : 'light';
  if (oled) document.documentElement.dataset.oled = ''; else delete document.documentElement.dataset.oled;
  const bar = oled ? '#000000' : uiDark ? '#18191c' : '#f6f5f1';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = bar;
  if (window.JasAndroid) { // the Android app matches its status bar (setBars is in app 1.0.9+)
    try { if (JasAndroid.setBars) JasAndroid.setBars(uiDark, bar); else JasAndroid.setDark(uiDark); } catch {}
  }
  if (board) syncMenu();
  updateInk();
}
if (darkMQ) darkMQ.addEventListener('change', () => { if (prefs.theme === 'auto') applyTheme(); });

// ---------- api ----------
async function api(url, opts = {}) {
  const r = await fetch(url, { credentials: 'same-origin', ...opts });
  if (r.status === 401) { location.href = '/login.html'; throw Object.assign(new Error('Signed out'), { status: 401 }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || r.statusText), { status: r.status, data: d });
  return d;
}
const send = (method, url, body) => api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

// ---------- storage ----------
// Signed in: boards and pictures live on your server. Not signed in: they live in this
// browser (IndexedDB) until you sign in, when they can be moved into your account.
const idb = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('jasnotes', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('boards', { keyPath: 'id' }); r.result.createObjectStore('images'); };
    r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
  }));
  const run = async (name, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(name, mode), req = fn(t.objectStore(name));
      t.oncomplete = () => res(req && req.result); t.onerror = t.onabort = () => rej(t.error);
    });
  };
  return {
    get: (n, k) => run(n, 'readonly', st => st.get(k)),
    all: n => run(n, 'readonly', st => st.getAll()),
    keys: n => run(n, 'readonly', st => st.getAllKeys()),
    put: (n, v, k) => run(n, 'readwrite', st => (k === undefined ? st.put(v) : st.put(v, k))),
    del: (n, k) => run(n, 'readwrite', st => st.delete(k)),
  };
})();
const notFound = () => Object.assign(new Error('Note not found'), { status: 404 });
const browserStore = {
  local: true,
  async list() {
    const thumbs = new Set((await idb.keys('images')).filter(k => String(k).startsWith('thumb:')).map(k => k.slice(6)));
    return (await idb.all('boards')).map(b => ({ id: b.id, name: b.name, updatedAt: b.updatedAt, created: b.created || b.updatedAt, folder: b.folder || '', pinned: b.pinned ? 1 : 0, thumbAt: thumbs.has(b.id) ? 1 : 0 }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async create(meta) {
    const b = { id: (uid() + uid()).replace(/[^a-z0-9]/g, '').slice(0, 16), name: meta.name || 'Untitled', bg: meta.bg || 'dots', paper: meta.paper || 'auto', page: meta.page || { size: 'infinite' }, folder: meta.folder || '', items: [], version: 1, created: Date.now(), updatedAt: Date.now() };
    await idb.put('boards', b); return b;
  },
  async get(id) { const b = await idb.get('boards', id); if (!b) throw notFound(); return b; },
  async put(id, p) {
    const cur = await idb.get('boards', id); if (!cur) throw notFound();
    const b = { ...cur, name: p.name, bg: p.bg, paper: p.paper, page: p.page, items: p.items, layers: p.layers, version: cur.version + 1, updatedAt: Date.now() };
    await idb.put('boards', b); return { version: b.version, updatedAt: b.updatedAt };
  },
  async rename(id, name) { const b = await this.get(id); b.name = name; b.updatedAt = Date.now(); await idb.put('boards', b); },
  async setFolder(id, folder) { const b = await this.get(id); b.folder = folder; await idb.put('boards', b); },
  async setPinned(id, on) { const b = await this.get(id); if (on) b.pinned = 1; else delete b.pinned; await idb.put('boards', b); },
  async search(q) { const out = []; for (const b of await idb.all('boards')) { const s = findText(b.items, q); if (s) out.push({ id: b.id, snippet: s }); } return out; },
  async folders() { try { return JSON.parse(localStorage.getItem('jn-folders') || '[]'); } catch { return []; } },
  async saveFolders(list) { localStorage.setItem('jn-folders', JSON.stringify(list)); },
  // thumbnails live under their own key, so they can never overwrite a board save
  async saveThumb(id, blob) { await idb.put('images', blob, 'thumb:' + id); return Date.now(); },
  async del(id) { await idb.del('boards', id); await idb.del('images', 'thumb:' + id).catch(() => {}); },
  async image(blob) { const key = uid() + uid(); await idb.put('images', blob, key); return 'local:' + key; },
};
const serverStore = {
  local: false,
  list: () => api('/api/boards'),
  create: meta => send('POST', '/api/boards', meta),
  get: id => api('/api/boards/' + id),
  put: (id, p) => send('PUT', '/api/boards/' + id, p),
  rename: (id, name) => send('PATCH', '/api/boards/' + id, { name }),
  setFolder: (id, folder) => send('PATCH', '/api/boards/' + id, { folder }),
  setPinned: (id, pinned) => send('PATCH', '/api/boards/' + id, { pinned: !!pinned }),
  search: q => api('/api/search?q=' + encodeURIComponent(q)),
  folders: () => api('/api/folders'),
  saveFolders: folders => send('PUT', '/api/folders', { folders }),
  async saveThumb(id, blob) {
    const r = await fetch(`/api/boards/${id}/thumb`, { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'thumbnail failed');
    return d.thumbAt;
  },
  del: (id, purge) => send('DELETE', '/api/boards/' + id + (purge ? '?purge=1' : '')), // purge: only empty notes, erased instead of trashed
  async image(blob) {
    const r = await fetch('/api/images', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type }, body: blob });
    if (r.status === 401) { location.href = '/login.html'; throw new Error('signed out'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'upload failed');
    return d.url;
  },
};
// opened from a shared link (no sign-in): the note comes from the link, pictures go to the owner's account
const shareStore = {
  local: false,
  list: async () => [], create: async () => { throw new Error('Not available on a shared note'); },
  async get() {
    if (share.first) { const b = share.first; share.first = null; return b; }
    const d = await api('/api/s/' + share.token); return d.board;
  },
  rename: async () => {}, setFolder: async () => {}, setPinned: async () => {}, search: async () => [],
  folders: async () => [], saveFolders: async () => {}, saveThumb: async () => 0, del: async () => {},
  async image(blob) {
    const r = await fetch(`/api/s/${share.token}/images`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type }, body: blob });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'upload failed');
    return d.url;
  },
};
let store = browserStore, account = null;
let share = null, readOnly = false; // share: { token, mode, owner, expires } when opened from a link
const shareSrc = s => share && typeof s === 'string' && s.startsWith('/api/images/') ? `/api/s/${share.token}/images/${s.slice(12)}` : s;

// ---------- state ----------
let board = null;          // { id, name, bg, version }
let items = [];
let byId = new Map();
const cam = { x: 0, y: 0, z: 1 };
let tool = 'pen';
let selection = new Set();
let editing = null;        // { id, cell, snap, isNew, before }
let dirty = false;
let live = null;           // item being drawn
let gesture = null, pinch = null, marquee = null, hoverTarget = null, hoverPin = null, hoverPos = null;
let spaceDown = false, lastTap = null, lastEmptyTap = null, penDown = false, lastPenTime = 0;
const pointers = new Map();
const ignored = new Set();

// ---------- helpers ----------
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const rd = v => Math.round(v * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clone = o => JSON.parse(JSON.stringify(o));
const sum = a => a.reduce((s, v) => s + v, 0);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toWorld = (sx, sy) => ({ x: sx / cam.z + cam.x, y: sy / cam.z + cam.y });
const toScreen = (x, y) => ({ x: (x - cam.x) * cam.z, y: (y - cam.y) * cam.z });
const inter = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const contains = (b, p, pad = 0) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
function index() { byId = new Map(items.map(i => [i.id, i])); }
const selItems = () => items.filter(i => selection.has(i.id));
// ---------- layers, groups, opacity ----------
const DEFAULT_LAYERS = () => [{ id: 'base', name: 'Layer 1', op: 1, hidden: false }];
let layers = DEFAULT_LAYERS();
const activeLayer = () => layers.slice().reverse().find(L => !L.hidden) || layers[layers.length - 1];
const layerOf = it => layers.find(l => l.id === it.layer) || activeLayer();
const visible = it => !layerOf(it).hidden;
const drawOrder = () => layers.flatMap(L => L.hidden ? [] : items.filter(it => layerOf(it) === L));
// selecting one member of a group selects the whole group
function expandGroups(set) {
  const g = new Set(items.filter(i => set.has(i.id) && i.grp).map(i => i.grp));
  if (!g.size) return set;
  const out = new Set(set); for (const i of items) if (g.has(i.grp)) out.add(i.id);
  return out;
}
function unionBBox(list) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of list) { const b = bbox(it); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
  return isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}
const selBBox = () => unionBBox(selItems());
function stepFs(v, d) {
  let i = FONT_SIZES.findIndex(s => s >= v); if (i < 0) i = FONT_SIZES.length - 1;
  if (d < 0 && FONT_SIZES[i] > v) i--; // v between steps
  return FONT_SIZES[clamp(i + d, 0, FONT_SIZES.length - 1)];
}

// ---------- text wrapping ----------
const wrapCache = new Map();
function wrapLines(text, maxW, fs, bold, ff) {
  text = String(text ?? '');
  const key = fs + '|' + (bold ? 1 : 0) + '|' + (ff || '') + '|' + Math.round(maxW) + '|' + text;
  const hit = wrapCache.get(key); if (hit) return hit;
  mctx.font = font(fs, bold, ff);
  const out = [];
  for (const para of text.split('\n')) {
    if (maxW <= 0 || mctx.measureText(para).width <= maxW) { out.push(para); continue; }
    let line = '';
    for (const tok of para.split(/(\s+)/)) {
      if (!tok) continue;
      if (mctx.measureText(line + tok).width <= maxW) { line += tok; continue; }
      if (/^\s+$/.test(tok)) { out.push(line); line = ''; continue; }
      if (line.trim()) { out.push(line.trimEnd()); line = ''; }
      if (mctx.measureText(tok).width <= maxW) { line = tok; continue; }
      for (const ch of tok) {
        if (line && mctx.measureText(line + ch).width > maxW) { out.push(line); line = ch; } else line += ch;
      }
    }
    out.push(line);
  }
  if (wrapCache.size > 4000) wrapCache.clear();
  wrapCache.set(key, out);
  return out;
}
function maxLineW(lines, fs, bold, ff) { mctx.font = font(fs, bold, ff); let m = 0; for (const l of lines) m = Math.max(m, mctx.measureText(l).width); return m; }

// ---------- geometry per item type ----------
// ---------- markdown in text boxes ----------
// Text boxes understand a little markdown: # headings, - lists, 1. lists, - [ ] / - [x] checkboxes,
// > quotes, **bold**, *italic*, `code` and ~~strike~~. While you type, the raw text shows.
const MD_HINT = /(^|\n)\s*(#{1,3}\s|[-*+]\s|\d+[.)]\s|>)|\*\*|__|~~|`|(^|[\s(])\*[^*\s]|(^|[\s(])_[^_\s]/;
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
// fonts for text boxes, shapes, tables and connector labels (served from /fonts, so they work offline)
const FAMS = { sans: FONT, serif: '"Fraunces", Georgia, serif', mono: MONO, hand: '"Caveat", "Segoe Print", "Comic Sans MS", cursive',
  mine: '"MyCustomFont", "Caveat", "Segoe Print", cursive' }; // the user's own handwriting (letters and numbers only; punctuation falls back to Caveat)
const FONT_NAMES = [['sans', 'Sans'], ['serif', 'Serif'], ['mono', 'Mono'], ['hand', 'Handwriting'], ['mine', 'My handwriting']];
const mdFont = (r, fs, bold, ff) => `${r.i ? 'italic ' : ''}${r.b || bold ? '600 ' : ''}${fs}px ${r.code ? MONO : (ff && FAMS[ff]) || FONT}`;
// the canvas measures text, so re-measure once a font file arrives
if (document.fonts) {
  document.fonts.addEventListener('loadingdone', () => { wrapCache.clear(); mdCache.clear(); requestRender(); if (editing) layoutEditor(); });
  for (const f of ['Caveat', 'Fraunces', 'MyCustomFont']) document.fonts.load(`16px "${f}"`).catch(() => {});
}
function mdInline(text) {
  const out = [], re = /\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|`([^`]+)`|\*([^*\s][^*]*?)\*|(?<!\w)_([^_\s][^_]*?)_(?!\w)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: text.slice(last, m.index) });
    if (m[1] || m[2]) out.push({ t: m[1] || m[2], b: 1 });
    else if (m[3]) out.push({ t: m[3], s: 1 });
    else if (m[4]) out.push({ t: m[4], code: 1 });
    else out.push({ t: m[5] || m[6], i: 1 });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}
const mdCache = new Map();
function mdLayout(it) {
  const maxW = it.auto ? 0 : it.w, fs0 = it.fs, key = fs0 + '|' + (it.ff || '') + '|' + Math.round(maxW) + '|' + it.text;
  const hit = mdCache.get(key); if (hit) return hit;
  const rows = []; let y = 0, widest = 0;
  for (const raw of String(it.text || '').split('\n')) {
    let m, fs = fs0, bold = false, indent = 0, marker = '', check = null, quote = false, text = raw;
    if ((m = raw.match(/^(#{1,3})\s+(.*)$/))) { fs = rd(fs0 * [1.6, 1.3, 1.12][m[1].length - 1]); bold = true; text = m[2]; }
    else if ((m = raw.match(/^(\s*)[-*+]\s+\[([ xX])\]\s?(.*)$/))) { indent = (1 + Math.floor(m[1].length / 2)) * fs0 * 1.4; check = m[2] !== ' '; text = m[3]; }
    else if ((m = raw.match(/^(\s*)[-*+]\s+(.*)$/))) { indent = (1 + Math.floor(m[1].length / 2)) * fs0 * 1.1; marker = '•'; text = m[2]; }
    else if ((m = raw.match(/^(\s*)(\d+)[.)]\s+(.*)$/))) { indent = (1 + Math.floor(m[1].length / 2)) * fs0 * 1.6; marker = m[2] + '.'; text = m[3]; }
    else if ((m = raw.match(/^>\s?(.*)$/))) { indent = fs0 * 0.9; quote = true; text = m[1]; }
    const avail = maxW > 0 ? Math.max(fs, maxW - indent) : Infinity, lh = fs * LH;
    let line = [], lw = 0, first = true;
    const push = () => {
      rows.push({ y, h: lh, fs, x: indent, runs: line, marker: first ? marker : '', check: first ? check : null, done: check, quote, bold });
      widest = Math.max(widest, indent + lw); y += lh; line = []; lw = 0; first = false;
    };
    for (const r of mdInline(text)) {
      const run = quote ? { ...r, i: 1 } : r;
      mctx.font = mdFont(run, fs, bold, it.ff);
      for (const word of run.t.split(/(\s+)/)) {
        if (!word) continue;
        const space = /^\s+$/.test(word), ww = mctx.measureText(word).width;
        if (!space && line.length && lw + ww > avail) push();
        if (space && !line.length && !first) continue; // no leading space on a wrapped row
        const prev = line[line.length - 1];
        if (prev && prev.src === run) { prev.t += word; prev.w += ww; } else line.push({ ...run, src: run, t: word, x: lw, w: ww });
        lw += ww;
      }
    }
    push();
  }
  const L = { rows, w: maxW > 0 ? maxW : Math.max(fs0, widest), h: Math.max(fs0 * LH, y) };
  mdCache.set(key, L); if (mdCache.size > 400) mdCache.delete(mdCache.keys().next().value);
  return L;
}
function drawMd(c, it, L, color) {
  c.save(); c.fillStyle = color; c.strokeStyle = color; c.textBaseline = 'middle';
  for (const r of L.rows) {
    const cy = it.y + r.y + r.h / 2, x0 = it.x + r.x;
    if (r.quote) { c.save(); c.globalAlpha *= 0.4; c.fillRect(it.x + 1, it.y + r.y + 2, Math.max(2, it.fs * 0.16), r.h - 4); c.restore(); }
    if (r.marker) { c.font = font(r.fs, r.bold, it.ff); c.textAlign = 'right'; c.fillText(r.marker, x0 - r.fs * 0.35, cy); }
    if (r.check !== null) {
      const s = r.fs * 0.78, bx = x0 - s - r.fs * 0.42, by = cy - s / 2;
      c.lineWidth = Math.max(1, r.fs / 13); c.strokeRect(bx, by, s, s);
      if (r.check) { c.beginPath(); c.moveTo(bx + s * 0.2, by + s * 0.52); c.lineTo(bx + s * 0.42, by + s * 0.76); c.lineTo(bx + s * 0.84, by + s * 0.24); c.stroke(); }
    }
    c.textAlign = 'left';
    c.save(); if (r.done) c.globalAlpha *= 0.55; // a ticked item fades and is struck through
    for (const run of r.runs) {
      c.font = mdFont(run, r.fs, r.bold, it.ff);
      if (run.code) { c.save(); c.globalAlpha *= 0.13; c.fillRect(x0 + run.x - 2, cy - r.fs * 0.62, run.w + 4, r.fs * 1.24); c.restore(); }
      c.fillText(run.t, x0 + run.x, cy);
      if (run.s || r.done) c.fillRect(x0 + run.x, cy - Math.max(0.5, r.fs / 26), run.w, Math.max(1, r.fs / 13));
    }
    c.restore();
  }
  c.restore();
}
function textBox(it) {
  if (it.type === 'text' && MD_HINT.test(it.text || '')) { const L = mdLayout(it); return { lines: wrapLines(it.text || '', it.auto ? 0 : it.w, it.fs, false, it.ff), md: L, w: L.w, h: L.h }; }
  const lines = wrapLines(it.text || '', it.auto ? 0 : it.w, it.fs, false, it.ff);
  const w = it.auto ? Math.max(it.fs, maxLineW(lines, it.fs, false, it.ff)) : it.w;
  return { lines, w, h: Math.max(1, lines.length) * it.fs * LH };
}
function tableLayout(t) {
  const pad = 8, lh = t.fs * LH, rows = [];
  for (let r = 0; r < t.cells.length; r++) {
    let m = 1;
    for (let c = 0; c < t.cols.length; c++) {
      const n = wrapLines(t.cells[r][c] || '', t.cols[c] - 2 * pad, t.fs, t.hdr && r === 0, t.ff).length;
      if (n > m) m = n;
    }
    rows.push(m * lh + 2 * pad);
  }
  return { pad, lh, rows, cols: t.cols, w: sum(t.cols), h: sum(rows) };
}
function tableCellAt(t, p) {
  const L = tableLayout(t); let c = -1, r = -1, x = t.x, y = t.y;
  for (let i = 0; i < L.cols.length; i++) { if (p.x < x + L.cols[i]) { c = i; break; } x += L.cols[i]; }
  for (let i = 0; i < L.rows.length; i++) { if (p.y < y + L.rows[i]) { r = i; break; } y += L.rows[i]; }
  return c < 0 || r < 0 ? null : { r, c };
}
function shapeText(it) {
  const fs = it.fs || 16, lh = fs * LH; let w, x, align = 'center';
  if (it.kind === 'sticky') { w = it.w - 28; x = it.x + 14; align = 'left'; }
  else if (LABEL_FIT[it.kind]) { const f = LABEL_FIT[it.kind]; w = it.w * (1 - 2 * f[0]); x = it.x + it.w * f[0]; }
  else {
    const inset = it.kind === 'decision' ? it.w * 0.2
      : (it.kind === 'data' || it.kind === 'hexagon') ? Math.min(it.w * 0.2, it.h * 0.5) + 6
      : it.kind === 'subprocess' ? Math.max(10, it.w * 0.1) + 6
      : it.kind === 'ellipse' ? it.w * 0.14 : 10;
    w = it.w - 2 * inset; x = it.x + inset;
  }
  w = Math.max(w, 10);
  const lines = wrapLines(it.text || '', w, fs, false, it.ff);
  const h = Math.max(1, lines.length) * lh;
  const dbOff = it.kind === 'database' ? Math.min(it.h * 0.15, it.w * 0.25, 16) / 2 : 0;
  const shift = LABEL_FIT[it.kind] ? LABEL_FIT[it.kind][1] * it.h : 0;
  const y = it.kind === 'sticky' ? it.y + 12 : it.y + it.h / 2 - h / 2 + dbOff + shift;
  return { x, y, w, h, lines, fs, lh, align };
}
function autoGrow(it) {
  if (it.type !== 'shape') return;
  const t = shapeText(it);
  const need = it.kind === 'sticky' ? t.h + 30 : it.kind === 'decision' ? t.h / 0.55 : t.h + 20;
  if (need > it.h) it.h = rd(need);
}

const geo = new WeakMap();
const strokeWidth = (it, p) => it.pr ? it.size * (0.4 + 1.2 * p) : it.size;
const NIB = -0.7; // fountain-pen nib angle (radians): thin on up-right strokes, broad on down-right
// Per-point half-widths for outlined strokes: pressure for the ballpoint, nib angle (+pressure) for the fountain pen.
function strokeHalfWidths(it) {
  const P = it.pts, n = P.length, raw = [];
  for (let i = 0; i < n; i++) {
    const pp = (P[Math.max(i - 1, 0)][2] + 2 * P[i][2] + P[Math.min(i + 1, n - 1)][2]) / 4;
    if (!it.nib) { raw.push(strokeWidth(it, pp) / 2); continue; }
    const a = P[Math.max(i - 2, 0)], b = P[Math.min(i + 2, n - 1)];
    const th = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const pf = it.pr ? 0.55 + 0.9 * pp : 1;
    raw.push(it.size * (0.28 + 1.25 * Math.abs(Math.sin(th - NIB))) * pf / 2);
  }
  if (!it.nib) return raw;
  return raw.map((w, i) => (raw[Math.max(i - 1, 0)] + 2 * w + raw[Math.min(i + 1, n - 1)]) / 4); // smooth nib transitions
}
function strokeGeom(it) {
  const P = it.pts, n = P.length;
  const g0 = geo.get(it);
  if (g0 && g0.pts === P && g0.n === n && g0.size === it.size) return g0;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, mw = 0;
  for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); mw = Math.max(mw, it.nib ? it.size * 1.6 : strokeWidth(it, p[2])); }
  const pad = mw / 2 + 1;
  const path = new Path2D(); let fill = false;
  if (!(it.pr || it.nib) || n < 3) {
    path.moveTo(P[0][0], P[0][1]);
    if (n === 1) path.lineTo(P[0][0] + 0.01, P[0][1]);
    else {
      for (let i = 1; i < n - 1; i++) path.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
      path.lineTo(P[n - 1][0], P[n - 1][1]);
    }
  } else {
    fill = true;
    const ws = strokeHalfWidths(it), L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, n - 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      L.push([P[i][0] + nx * ws[i], P[i][1] + ny * ws[i]]);
      R.push([P[i][0] - nx * ws[i], P[i][1] - ny * ws[i]]);
    }
    path.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n - 1; i++) path.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
    path.lineTo(L[n - 1][0], L[n - 1][1]);
    const e = P[n - 1], aE = Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]);
    path.arc(e[0], e[1], ws[n - 1], aE, aE - Math.PI, true);
    for (let i = n - 2; i > 0; i--) path.quadraticCurveTo(R[i][0], R[i][1], (R[i][0] + R[i - 1][0]) / 2, (R[i][1] + R[i - 1][1]) / 2);
    path.lineTo(R[0][0], R[0][1]);
    const s = P[0], aS = Math.atan2(R[0][1] - s[1], R[0][0] - s[0]);
    path.arc(s[0], s[1], ws[0], aS, aS - Math.PI, true);
    path.closePath();
  }
  const g = { pts: P, n, size: it.size, path, fill, bb: { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad } };
  geo.set(it, g);
  return g;
}

// connectors
// A line end is either free ({x, y}), stuck to a whole box ({id}: it follows the box and meets its
// edge facing the other end, the flowchart way), or pinned to one exact spot on an outline
// ({id, u, v} on a shape or pen stroke, {id, t} along another line; x, y keep the last spot).
function endInfo(end) {
  if (end && end.id) {
    const t = byId.get(end.id);
    if (t && (end.u != null || end.t != null)) { const p = pinPt(t, end); if (p) return { c: p }; }
    else if (t && t.type !== 'line' && t.type !== 'stroke') {
      const b = bbox(t), info = { b, kind: t.type === 'shape' ? t.kind : 'rect', c: { x: b.x + b.w / 2, y: b.y + b.h / 2 } };
      if (t.type === 'shape' && t.kind !== 'tape') { const L = localBox(t); info.it = t; info.c = { x: L.x + L.w / 2, y: L.y + L.h / 2 }; }
      return info;
    }
    return { c: { x: end.x || 0, y: end.y || 0 } };
  }
  return { c: { x: end.x, y: end.y } };
}
function clipTo(info, toward) {
  if (!info.b) return info.c;
  const { b, c } = info, dx = toward.x - c.x, dy = toward.y - c.y;
  if (!dx && !dy) return c;
  if (info.it) { const q = rayHit(outlinePolys(info.it), c, { x: dx, y: dy }); if (q) return q; } // the real outline: circles, triangles, clouds, rotated boxes
  const hw = b.w / 2, hh = b.h / 2; let t;
  if (info.kind === 'ellipse') t = 1 / Math.hypot(dx / hw, dy / hh);
  else if (info.kind === 'decision') t = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
  else t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  return { x: c.x + dx * t, y: c.y + dy * t };
}
function sidePt(info, side) {
  if (!info.b) return info.c;
  const { b, c } = info, far = 1e6;
  if (info.it) return clipTo(info, side === 't' ? { x: c.x, y: c.y - far } : side === 'b' ? { x: c.x, y: c.y + far } : side === 'l' ? { x: c.x - far, y: c.y } : { x: c.x + far, y: c.y });
  return side === 't' ? { x: c.x, y: b.y } : side === 'b' ? { x: c.x, y: b.y + b.h } : side === 'l' ? { x: b.x, y: c.y } : { x: b.x + b.w, y: c.y };
}

// ---------- outlines: where a line end can pin ----------
// Records a shape's path (the same drawing code as on screen) as point lists.
class PathPts {
  constructor() { this.subs = []; this.cur = null; }
  last() { return this.cur[this.cur.length - 1]; }
  moveTo(x, y) { this.cur = [{ x, y }]; this.subs.push(this.cur); }
  lineTo(x, y) { if (!this.cur) this.moveTo(x, y); else this.cur.push({ x, y }); }
  closePath() { if (this.cur && this.cur.length) this.cur.push({ ...this.cur[0] }); }
  bezierCurveTo(a, b, c, d, x, y) {
    const p = this.last();
    for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; this.cur.push({ x: u * u * u * p.x + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x, y: u * u * u * p.y + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y }); }
  }
  quadraticCurveTo(a, b, x, y) {
    const p = this.last();
    for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; this.cur.push({ x: u * u * p.x + 2 * u * t * a + t * t * x, y: u * u * p.y + 2 * u * t * b + t * t * y }); }
  }
  arcTo(x1, y1, x2, y2, r) { // rounded corner: in along one side, curve round the corner, out along the other
    const p = this.last(), a1 = Math.atan2(p.y - y1, p.x - x1), a2 = Math.atan2(y2 - y1, x2 - x1);
    let th = Math.abs(a1 - a2); if (th > Math.PI) th = 2 * Math.PI - th;
    const d = r > 0 && th > 1e-3 ? Math.min(r / Math.tan(th / 2), Math.hypot(p.x - x1, p.y - y1)) : 0;
    if (!d) return this.lineTo(x1, y1);
    this.lineTo(x1 + Math.cos(a1) * d, y1 + Math.sin(a1) * d);
    this.quadraticCurveTo(x1, y1, x1 + Math.cos(a2) * d, y1 + Math.sin(a2) * d);
  }
  ellipse(cx, cy, rx, ry, rot, a0, a1, ccw) {
    let sweep = a1 - a0;
    if (!ccw && sweep < 0) sweep += Math.PI * 2; if (ccw && sweep > 0) sweep -= Math.PI * 2;
    if (Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6) sweep = ccw ? -Math.PI * 2 : Math.PI * 2;
    const n = Math.max(8, Math.ceil(Math.abs(sweep) / (Math.PI * 2) * 64)), cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = a0 + sweep * i / n, ex = rx * Math.cos(a), ey = ry * Math.sin(a), x = cx + ex * cr - ey * sr, y = cy + ex * sr + ey * cr;
      if (!i && !this.cur) this.moveTo(x, y); else this.lineTo(x, y);
    }
  }
  arc(cx, cy, r, a0, a1, ccw) { this.ellipse(cx, cy, r, r, 0, a0, a1, ccw); }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
}
function rotOut(it, p) { // the item's unrotated frame -> world (undoes toLocal)
  if (!it.ang) return p;
  const L = localBox(it), cx = L.x + L.w / 2, cy = L.y + L.h / 2, a = it.ang * Math.PI / 180, dx = p.x - cx, dy = p.y - cy;
  return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
}
const olCache = new WeakMap();
function outlinePolys(it) { // the item's visible edge on the page, as point lists
  if (it.type === 'line') return [linePts(it)];
  if (it.type === 'stroke') {
    const c = olCache.get(it); if (c && c.k === it.pts) return c.v;
    const v = [it.pts.map(p => ({ x: p[0], y: p[1] }))]; olCache.set(it, { k: it.pts, v }); return v;
  }
  if (it.type !== 'shape' || it.kind === 'tape') return null;
  const k = [it.kind, it.x, it.y, it.w, it.h, it.ang, it.fx, it.fy, it.pts && it.pts.join()].join('|'), c = olCache.get(it);
  if (c && c.k === k) return c.v;
  const rec = shapeGeom(it, PathPts).p, cx = it.x + it.w / 2, cy = it.y + it.h / 2;
  const v = rec.subs.filter(s => s.length > 1).map(s => s.map(p => rotOut(it, { x: it.fx ? 2 * cx - p.x : p.x, y: it.fy ? 2 * cy - p.y : p.y })));
  olCache.set(it, { k, v }); return v;
}
function rayHit(polys, c, d) { // the farthest point where the ray c + t·d (t > 0) crosses an outline
  let best = -1;
  for (const P of polys || []) for (let k = 1; k < P.length; k++) {
    const a = P[k - 1], ex = P[k].x - a.x, ey = P[k].y - a.y, den = d.x * ey - d.y * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((a.x - c.x) * ey - (a.y - c.y) * ex) / den, s = ((a.x - c.x) * d.y - (a.y - c.y) * d.x) / den;
    if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9 && t > best) best = t;
  }
  return best > 0 ? { x: c.x + d.x * best, y: c.y + d.y * best } : null;
}
function nearestOn(polys, p) { // closest point on the outline, and how far
  let best = null, bd = Infinity;
  for (const P of polys) {
    if (P.length === 1) { const d = Math.hypot(p.x - P[0].x, p.y - P[0].y); if (d < bd) { bd = d; best = { ...P[0] }; } continue; }
    for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k], ex = b.x - a.x, ey = b.y - a.y, L2 = ex * ex + ey * ey;
      const t = L2 ? clamp(((p.x - a.x) * ex + (p.y - a.y) * ey) / L2, 0, 1) : 0, q = { x: a.x + ex * t, y: a.y + ey * t };
      const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < bd) { bd = d; best = q; }
    }
  }
  return best && { p: best, d: bd };
}
function polyLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); return L; }
function atFrac(P, f) { // the point a fraction f of the way along a polyline
  let rest = clamp(f, 0, 1) * polyLen(P);
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    if (rest <= d && d > 0) { const t = rest / d; return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, y: P[i - 1].y + (P[i].y - P[i - 1].y) * t }; }
    rest -= d;
  }
  return P[P.length - 1];
}
function fracAt(P, p) { // how far along a polyline its closest point to p is (0..1)
  const L = polyLen(P); if (!L) return 0;
  let best = 0, bd = Infinity, run = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], ex = b.x - a.x, ey = b.y - a.y, L2 = ex * ex + ey * ey, d0 = Math.sqrt(L2);
    const t = L2 ? clamp(((p.x - a.x) * ex + (p.y - a.y) * ey) / L2, 0, 1) : 0, d = Math.hypot(p.x - a.x - ex * t, p.y - a.y - ey * t);
    if (d < bd) { bd = d; best = (run + d0 * t) / L; }
    run += d0;
  }
  return best;
}
function pinFrame(t) { // the box a pin's u, v are measured in
  if (t.type !== 'stroke') return localBox(t);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of t.pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const r5 = v => Math.round(v * 1e5) / 1e5;
let pinDepth = 0;
function pinPt(t, e) { // where a pinned end sits now (it moves, resizes, rotates and mirrors with what it's pinned to)
  if (pinDepth > 3) return null; // lines pinned to lines pinned back: stop going round
  pinDepth++;
  try {
    if (t.type === 'line') return e.t != null ? atFrac(linePts(t), e.t) : null;
    if (e.u == null) return null;
    const F = pinFrame(t), u = t.fx ? 1 - e.u : e.u, v = t.fy ? 1 - e.v : e.v;
    return rotOut(t, { x: F.x + u * F.w, y: F.y + v * F.h });
  } finally { pinDepth--; }
}
function makePin(t, p) {
  const end = { id: t.id, x: rd(p.x), y: rd(p.y) };
  if (t.type === 'line') { end.t = r5(fracAt(linePts(t), p)); return end; }
  const F = pinFrame(t), q = t.type === 'shape' ? toLocal(t, p) : p;
  let u = F.w ? (q.x - F.x) / F.w : 0.5, v = F.h ? (q.y - F.y) / F.h : 0.5;
  if (t.fx) u = 1 - u; if (t.fy) v = 1 - v;
  end.u = r5(u); end.v = r5(v); return end;
}
const pinnable = it => (it.type === 'stroke' && !it.hl) || it.type === 'line' || (it.type === 'shape' && it.kind !== 'tape');
function pinTarget(wp, ptype, skip) { // the outline (shape edge, pen stroke or line) right under the pointer, if any
  const tol = (ptype === 'touch' ? 16 : ptype === 'pen' ? 10 : 8) / cam.z;
  let best = null;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (skip.has(it.id) || it.locked || !visible(it) || !pinnable(it)) continue;
    const half = (it.type === 'stroke' ? it.size : it.sw || 2) / 2;
    if (!contains(bbox(it), wp, tol + half)) continue;
    if (it.type === 'line' && [it.a, it.b].some(e => e.id && skip.has(e.id))) continue; // already hangs off the line being moved
    const n = nearestOn(outlinePolys(it) || [], wp); if (!n) continue;
    const d = Math.max(0, n.d - half);
    if (d <= tol && (!best || d < best.d)) best = { it, p: n.p, d };
  }
  return best;
}
// where a dragged line end lands: a flowchart box (connectors only), an exact spot on an outline, or free
function endTarget(w, ptype, line, otherId) {
  if (line.noPin) return { end: { x: rd(w.x), y: rd(w.y) } };
  if (!line.free) { const t = attachTarget(w, otherId); if (t) return { end: { id: t.id }, whole: t }; }
  const pn = pinTarget(w, ptype, new Set([line.id]));
  if (pn) return { end: makePin(pn.it, pn.p), pin: pn.p };
  return { end: { x: rd(w.x), y: rd(w.y) } };
}
function linePts(it) {
  const A = endInfo(it.a), B = endInfo(it.b);
  if (it.route === 'elbow') {
    const dx = B.c.x - A.c.x, dy = B.c.y - A.c.y;
    if (Math.abs(dy) >= Math.abs(dx)) {
      const p1 = sidePt(A, dy > 0 ? 'b' : 't'), p2 = sidePt(B, dy > 0 ? 't' : 'b');
      if (Math.abs(p1.x - p2.x) < 1) return [p1, p2];
      const m = (p1.y + p2.y) / 2;
      return [p1, { x: p1.x, y: m }, { x: p2.x, y: m }, p2];
    }
    const p1 = sidePt(A, dx > 0 ? 'r' : 'l'), p2 = sidePt(B, dx > 0 ? 'l' : 'r');
    if (Math.abs(p1.y - p2.y) < 1) return [p1, p2];
    const m = (p1.x + p2.x) / 2;
    return [p1, { x: m, y: p1.y }, { x: m, y: p2.y }, p2];
  }
  return [clipTo(A, B.c), clipTo(B, A.c)];
}
function polyMid(P) {
  let total = 0; for (let i = 1; i < P.length; i++) total += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
  let half = total / 2;
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    if (half <= d && d > 0) { const t = half / d; return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, y: P[i - 1].y + (P[i].y - P[i - 1].y) * t }; }
    half -= d;
  }
  return P[0];
}
function lineLabel(it) {
  if (!it.text) return null;
  const P = linePts(it), m = polyMid(P), fs = it.fs || 14;
  const lines = wrapLines(it.text, 180, fs, false, it.ff), tw = maxLineW(lines, fs, false, it.ff), th = lines.length * fs * LH;
  return { m, lines, fs, tw, th, b: { x: m.x - tw / 2 - 4, y: m.y - th / 2 - 2, w: tw + 8, h: th + 4 } };
}

// Pictures, shapes, text and tables can sit at any angle (it.ang, degrees, around their centre).
const angOK = it => it.type === 'image' || it.type === 'shape' || it.type === 'text' || it.type === 'table';
function localBox(it) { // the item's box before rotation
  if (it.type === 'text') { const t = textBox(it); return { x: it.x, y: it.y, w: t.w, h: t.h }; }
  if (it.type === 'table') { const t = tableLayout(it); return { x: it.x, y: it.y, w: t.w, h: t.h }; }
  return { x: it.x, y: it.y, w: it.w, h: it.h };
}
function rotBox(L, ang) {
  const a = ang * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const w = L.w * c + L.h * s, h = L.w * s + L.h * c;
  return { x: L.x + L.w / 2 - w / 2, y: L.y + L.h / 2 - h / 2, w, h };
}
function toLocal(it, p) { // world point -> the item's unrotated frame
  if (!it.ang) return p;
  const L = localBox(it), cx = L.x + L.w / 2, cy = L.y + L.h / 2, a = -it.ang * Math.PI / 180;
  const dx = p.x - cx, dy = p.y - cy;
  return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
}
function bbox(it) {
  switch (it.type) {
    case 'stroke': return strokeGeom(it).bb;
    case 'text': case 'table': { const L = localBox(it); return it.ang ? rotBox(L, it.ang) : L; }
    case 'line': {
      const P = linePts(it); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      const pad = 8 + (it.sw || 2) * 2;
      const b = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
      const lab = lineLabel(it);
      if (lab) { const u = unionRect(b, lab.b); return u; }
      return b;
    }
    default: { const L = localBox(it); return it.ang ? rotBox(L, it.ang) : L; }
  }
}
function unionRect(a, b) { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; }

// ---------- drawing ----------
function roundRectPath(p, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
}
function shapeGeom(it, P2D = Path2D) {
  const { x, y, w, h } = it, p = new P2D(); let extra = null;
  switch (it.kind) {
    case 'decision': p.moveTo(x + w / 2, y); p.lineTo(x + w, y + h / 2); p.lineTo(x + w / 2, y + h); p.lineTo(x, y + h / 2); p.closePath(); break;
    case 'terminator': roundRectPath(p, x, y, w, h, h / 2); break;
    case 'poly': (it.pts || []).forEach(([u, v], i) => i ? p.lineTo(x + u * w, y + v * h) : p.moveTo(x + u * w, y + v * h)); p.closePath(); break;
    case 'tape': roundRectPath(p, x, y, w, h, Math.min(4, h / 3)); break;
    case 'data': { const s = Math.min(w * 0.2, h * 0.5); p.moveTo(x + s, y); p.lineTo(x + w, y); p.lineTo(x + w - s, y + h); p.lineTo(x, y + h); p.closePath(); break; }
    case 'document': { const wv = Math.min(h * 0.12, 16); p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h - wv); p.bezierCurveTo(x + w * 0.7, y + h - wv * 3, x + w * 0.3, y + h + wv, x, y + h - wv); p.closePath(); break; }
    case 'database': {
      const ry = Math.min(h * 0.15, w * 0.25, 16), cx = x + w / 2;
      p.moveTo(x, y + ry); p.lineTo(x, y + h - ry); p.ellipse(cx, y + h - ry, w / 2, ry, 0, Math.PI, 0, true);
      p.lineTo(x + w, y + ry); p.ellipse(cx, y + ry, w / 2, ry, 0, 0, -Math.PI, true); p.closePath();
      extra = new P2D(); extra.ellipse(cx, y + ry, w / 2, ry, 0, 0, Math.PI, false);
      break;
    }
    case 'subprocess': { p.rect(x, y, w, h); const s = Math.max(10, w * 0.1); extra = new P2D(); extra.moveTo(x + s, y); extra.lineTo(x + s, y + h); extra.moveTo(x + w - s, y); extra.lineTo(x + w - s, y + h); break; }
    case 'hexagon': { const s = Math.min(w * 0.2, h * 0.5); p.moveTo(x + s, y); p.lineTo(x + w - s, y); p.lineTo(x + w, y + h / 2); p.lineTo(x + w - s, y + h); p.lineTo(x + s, y + h); p.lineTo(x, y + h / 2); p.closePath(); break; }
    case 'ellipse': p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); break;
    case 'sticky': p.rect(x, y, w, h); break;
    case 'rounded': roundRectPath(p, x, y, w, h, Math.min(w, h) * 0.2); break;
    case 'heart': {
      const X = u => x + u * w, Y = v => y + v * h;
      p.moveTo(X(0.5), Y(0.27));
      p.bezierCurveTo(X(0.5), Y(0.1), X(0.32), Y(0), X(0.21), Y(0));
      p.bezierCurveTo(X(0.06), Y(0), X(0), Y(0.14), X(0), Y(0.3));
      p.bezierCurveTo(X(0), Y(0.56), X(0.27), Y(0.76), X(0.5), Y(1));
      p.bezierCurveTo(X(0.73), Y(0.76), X(1), Y(0.56), X(1), Y(0.3));
      p.bezierCurveTo(X(1), Y(0.14), X(0.94), Y(0), X(0.79), Y(0));
      p.bezierCurveTo(X(0.68), Y(0), X(0.5), Y(0.1), X(0.5), Y(0.27)); p.closePath(); break;
    }
    case 'cloud': {
      const X = u => x + u * w, Y = v => y + v * h;
      p.moveTo(X(0.24), Y(1));
      p.bezierCurveTo(X(0.08), Y(1), X(0), Y(0.86), X(0.05), Y(0.7));
      p.bezierCurveTo(X(-0.02), Y(0.55), X(0.08), Y(0.38), X(0.24), Y(0.42));
      p.bezierCurveTo(X(0.25), Y(0.16), X(0.47), Y(0.02), X(0.62), Y(0.16));
      p.bezierCurveTo(X(0.72), Y(0), X(0.94), Y(0.06), X(0.93), Y(0.32));
      p.bezierCurveTo(X(1.03), Y(0.42), X(1.03), Y(0.66), X(0.92), Y(0.74));
      p.bezierCurveTo(X(0.95), Y(0.92), X(0.82), Y(1.02), X(0.7), Y(1));
      p.closePath(); break;
    }
    case 'bubble': {
      const r = Math.min(w, h) * 0.12, bh = h * 0.78;
      p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
      p.lineTo(x + w, y + bh - r); p.quadraticCurveTo(x + w, y + bh, x + w - r, y + bh);
      p.lineTo(x + w * 0.4, y + bh); p.lineTo(x + w * 0.2, y + h); p.lineTo(x + w * 0.24, y + bh);
      p.lineTo(x + r, y + bh); p.quadraticCurveTo(x, y + bh, x, y + bh - r);
      p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); p.closePath(); break;
    }
    default:
      if (UNIT_POLY[it.kind]) { UNIT_POLY[it.kind].forEach(([u, v], i) => i ? p.lineTo(x + u * w, y + v * h) : p.moveTo(x + u * w, y + v * h)); p.closePath(); }
      else roundRectPath(p, x, y, w, h, 6);
  }
  return { p, extra };
}
function fillLines(c, lines, x, y, w, fs, align, color, bold, ff) {
  c.font = font(fs, bold, ff); c.fillStyle = color; c.textBaseline = 'middle'; c.textAlign = align;
  const lh = fs * LH, tx = align === 'center' ? x + w / 2 : x;
  for (let i = 0; i < lines.length; i++) c.fillText(lines[i], tx, y + i * lh + lh / 2);
}
const isEditing = (it, cell) => editing && editing.id === it.id && (!cell || (editing.cell && editing.cell.r === cell.r && editing.cell.c === cell.c));

function drawStroke(c, it) {
  const g = strokeGeom(it);
  c.save();
  if (it.hl) { c.globalAlpha *= dark ? 0.38 : 0.42; c.globalCompositeOperation = dark ? 'source-over' : 'multiply'; }
  const col = it.hl ? it.color : tc(it.color);
  if (it.glow) { c.shadowColor = col; c.shadowBlur = Math.max(6, it.size * 2.6) * Math.abs(c.getTransform().a); } // neon
  if (it.rainbow) { drawRainbow(c, it); c.restore(); return; }
  if (it.dash) { // dashed / dotted: the centre line with a dash pattern
    const P = it.pts;
    c.strokeStyle = col; c.lineWidth = it.size; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(dashFor(it.dash, it.size));
    c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
    if (P.length === 1) c.lineTo(P[0][0] + 0.01, P[0][1]);
    c.stroke();
  } else {
    const paint = it.pencil ? pencilPaint(c, col) : col;
    if (it.pencil) c.globalAlpha *= 0.9;
    if (g.fill) { c.fillStyle = paint; c.fill(g.path); }
    else { c.strokeStyle = paint; c.lineWidth = it.size; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(g.path); }
  }
  c.restore();
}
// Rainbow pen: the colour runs through the spectrum along the stroke, with a soft halo.
function drawRainbow(c, it) {
  // short solid runs whose colour drifts smoothly along the line; round caps hide the joins
  const P = it.pts, w = it.size, step = Math.max(1.5, w * 0.35);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w;
  const hue = at => `hsl(${Math.round(at * 0.55) % 360},92%,58%)`;
  if (P.length === 1) { c.fillStyle = hue(0); c.beginPath(); c.arc(P[0][0], P[0][1], w / 2, 0, Math.PI * 2); c.fill(); return; }
  const glow = it.glow;
  let len = 0, cur = [P[0]], cl = 0;
  const flush = () => {
    const col = hue(len - cl / 2);
    c.strokeStyle = col; if (glow) c.shadowColor = col;
    c.beginPath(); c.moveTo(cur[0][0], cur[0][1]); for (let k = 1; k < cur.length; k++) c.lineTo(cur[k][0], cur[k][1]); c.stroke();
  };
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    cur.push(P[i]); cl += d; len += d;
    if (cl >= step || i === P.length - 1) { flush(); cur = [P[i]]; cl = 0; }
  }
}
function drawShape(c, it) {
  if (it.kind === 'tape') return drawTape(c, it);
  const g = shapeGeom(it);
  c.save();
  if (it.fx || it.fy) { const cx = it.x + it.w / 2, cy = it.y + it.h / 2; c.translate(cx, cy); c.scale(it.fx ? -1 : 1, it.fy ? -1 : 1); c.translate(-cx, -cy); } // mirrored outline, text stays readable
  if (it.kind === 'sticky') {
    c.shadowColor = 'rgba(30,30,20,.18)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
    c.fillStyle = it.fill || STICKY[0]; c.fill(g.p);
  } else {
    if (it.fill && it.fill !== 'none') { c.fillStyle = tc(it.fill); c.fill(g.p); }
    c.strokeStyle = tc(it.color || INK[0]); c.lineWidth = it.sw || 2; c.lineJoin = 'round';
    if (it.dash) { c.setLineDash(dashFor(it.dash === 1 ? 'dash' : it.dash, it.sw || 2)); c.lineCap = 'round'; }
    c.stroke(g.p); if (g.extra) c.stroke(g.extra);
  }
  c.restore();
  if (it.text && !isEditing(it)) {
    const t = shapeText(it);
    fillLines(c, t.lines, t.x, t.y, t.w, t.fs, t.align, it.kind === 'sticky' ? '#1f2328' : tc(it.color || INK[0]), false, it.ff);
  }
}
// Tape: covers what's under it; tap it to peel it back (and again to cover).
function drawTape(c, it) {
  const g = shapeGeom(it), col = it.fill || TAPE[0], a0 = c.globalAlpha;
  c.save();
  if (it.open) { // peeled: a faint dashed outline so you can find it and cover it again
    c.fillStyle = col; c.globalAlpha = a0 * 0.12; c.fill(g.p);
    c.globalAlpha = a0 * 0.7; c.setLineDash([8, 6]); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke(g.p);
  } else {
    c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = 5; c.shadowOffsetY = 1.5;
    c.fillStyle = col; c.fill(g.p);
    c.shadowColor = 'transparent'; c.clip(g.p);
    const { x, y, w, h } = it;
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 7; c.beginPath();
    for (let d = -h; d < w; d += 18) { c.moveTo(x + d, y + h); c.lineTo(x + d + h, y); }
    c.stroke();
  }
  c.restore();
}
function drawTextItem(c, it) {
  if (isEditing(it)) return;
  const t = textBox(it);
  if (t.md) return drawMd(c, it, t.md, tc(it.color || INK[0]));
  fillLines(c, t.lines, it.x, it.y, t.w, it.fs, 'left', tc(it.color || INK[0]), false, it.ff);
}
const imgCache = new Map();
function getImg(src) {
  let r = imgCache.get(src);
  if (!r) {
    r = { img: new Image(), ok: false, err: false };
    r.img.onload = () => { r.ok = true; requestRender(); };
    r.img.onerror = () => { r.err = true; requestRender(); };
    imgCache.set(src, r);
    if (src.startsWith('local:')) {
      const fail = () => { r.err = true; requestRender(); };
      idb.get('images', src.slice(6)).then(b => { if (b) r.img.src = URL.createObjectURL(b); else fail(); }, fail);
    } else r.img.src = shareSrc(src);
  }
  return r;
}
const FULL = { x: 0, y: 0, w: 1, h: 1 };
function drawImageItem(c, it) {
  const r = getImg(it.src);
  if (r.ok) {
    const iw = r.img.naturalWidth, ih = r.img.naturalHeight, cr = it.crop || FULL, rot = it.rot || 0;
    const dw = rot % 180 ? it.h : it.w, dh = rot % 180 ? it.w : it.h;
    c.save(); c.translate(it.x + it.w / 2, it.y + it.h / 2); if (rot) c.rotate(rot * Math.PI / 180);
    c.drawImage(r.img, cr.x * iw, cr.y * ih, cr.w * iw, cr.h * ih, -dw / 2, -dh / 2, dw, dh);
    c.restore(); return;
  }
  c.save(); c.fillStyle = tc('#eceae4'); c.fillRect(it.x, it.y, it.w, it.h);
  c.strokeStyle = tc('#d6d3ca'); c.lineWidth = 1; c.strokeRect(it.x, it.y, it.w, it.h);
  fillLines(c, [r.err ? 'Picture missing' : 'Loading…'], it.x, it.y + it.h / 2 - 10, it.w, 14, 'center', '#8a8d93');
  c.restore();
}
function drawTable(c, t) {
  const L = tableLayout(t);
  c.save();
  c.fillStyle = tc('#ffffff'); c.fillRect(t.x, t.y, L.w, L.h);
  if (t.hdr) { c.fillStyle = tc('#f1f3f5'); c.fillRect(t.x, t.y, L.w, L.rows[0]); }
  let yy = t.y;
  for (let r = 0; r < L.rows.length; r++) {
    let xx = t.x;
    for (let col = 0; col < L.cols.length; col++) {
      const txt = t.cells[r][col];
      if (txt && !isEditing(t, { r, c: col })) {
        const bold = t.hdr && r === 0;
        fillLines(c, wrapLines(txt, L.cols[col] - 2 * L.pad, t.fs, bold, t.ff), xx + L.pad, yy + L.pad, L.cols[col] - 2 * L.pad, t.fs, 'left', tc(t.color || INK[0]), bold, t.ff);
      }
      xx += L.cols[col];
    }
    yy += L.rows[r];
  }
  c.strokeStyle = tc('#c9cdd2'); c.lineWidth = 1; c.beginPath();
  let x = t.x; for (let i = 0; i < L.cols.length - 1; i++) { x += L.cols[i]; c.moveTo(x, t.y); c.lineTo(x, t.y + L.h); }
  let y = t.y; for (let i = 0; i < L.rows.length - 1; i++) { y += L.rows[i]; c.moveTo(t.x, y); c.lineTo(t.x + L.w, y); }
  c.stroke();
  c.strokeStyle = tc('#868e96'); c.lineWidth = 1.5; c.strokeRect(t.x, t.y, L.w, L.h);
  c.restore();
}
function arrowHead(c, from, to, size) {
  const a = Math.atan2(to.y - from.y, to.x - from.x);
  c.beginPath(); c.moveTo(to.x, to.y);
  c.lineTo(to.x - size * Math.cos(a - 0.42), to.y - size * Math.sin(a - 0.42));
  c.lineTo(to.x - size * Math.cos(a + 0.42), to.y - size * Math.sin(a + 0.42));
  c.closePath(); c.fill();
}
function drawLine(c, it) {
  const P = linePts(it); if (P.length < 2) return;
  c.save();
  c.strokeStyle = c.fillStyle = tc(it.color || INK[0]);
  c.lineWidth = it.sw || 2; c.lineJoin = 'round'; c.lineCap = 'round';
  if (it.dash) c.setLineDash(it.dash === 'dot' ? dashFor('dot', it.sw || 2) : [8, 6]);
  const sw = it.sw || 2, as = Math.max((9 + sw * 2) * (it.hs || 1), sw * 3.2); // the head always clearly wider than the line
  // stop the line inside each arrow head, so its rounded end can't poke out past the sharp tip
  const L = P.map(p => ({ ...p })), back = as * Math.cos(0.42) * 0.75;
  const trim = (i, j) => { const d = Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y); if (!d) return; const t = Math.min(back, d * 0.9) / d; L[i] = { x: L[i].x + (L[j].x - L[i].x) * t, y: L[i].y + (L[j].y - L[i].y) * t }; };
  if (it.arrow === 'end' || it.arrow === 'both') trim(L.length - 1, L.length - 2);
  if (it.arrow === 'both') trim(0, 1);
  c.beginPath(); c.moveTo(L[0].x, L[0].y); for (let i = 1; i < L.length; i++) c.lineTo(L[i].x, L[i].y); c.stroke();
  c.setLineDash([]);
  c.lineJoin = 'miter';
  if (it.arrow === 'end' || it.arrow === 'both') arrowHead(c, P[P.length - 2], P[P.length - 1], as);
  if (it.arrow === 'both') arrowHead(c, P[1], P[0], as);
  const lab = lineLabel(it);
  if (lab && !isEditing(it)) {
    c.fillStyle = paper(); c.fillRect(lab.b.x, lab.b.y, lab.b.w, lab.b.h);
    fillLines(c, lab.lines, lab.m.x - 90, lab.m.y - lab.th / 2, 180, lab.fs, 'center', tc(it.color || INK[0]), false, it.ff);
  }
  c.restore();
}
// layer opacity x item opacity
function drawItemOp(c, it) {
  const a = (layerOf(it).op ?? 1) * (it.op ?? 1);
  if (a >= 0.999) return drawItem(c, it);
  c.save(); c.globalAlpha = a; drawItem(c, it); c.restore();
}
function drawItem(c, it) {
  if (it.ang && angOK(it)) {
    const L = localBox(it), cx = L.x + L.w / 2, cy = L.y + L.h / 2;
    c.save(); c.translate(cx, cy); c.rotate(it.ang * Math.PI / 180); c.translate(-cx, -cy);
    try { return drawUpright(c, it); } finally { c.restore(); }
  }
  return drawUpright(c, it);
}
function drawUpright(c, it) {
  switch (it.type) {
    case 'stroke': return drawStroke(c, it);
    case 'shape': return drawShape(c, it);
    case 'text': return drawTextItem(c, it);
    case 'image': return withFlip(c, it, () => drawImageItem(c, it));
    case 'table': return drawTable(c, it);
    case 'line': return drawLine(c, it);
  }
}

function pageGeom() {
  const pg = board && board.page;
  if (!pg || !PAGE_SIZES[pg.size]) return null;
  let [w, h] = PAGE_SIZES[pg.size];
  if (pg.landscape) [w, h] = [h, w];
  // each page may have its own size (pg.sizes[i] = [w, h], e.g. an imported PDF page); pages are centred on the notebook width
  const count = Math.max(1, pg.count || 1), sizes = Array.isArray(pg.sizes) ? pg.sizes : [], rects = [];
  let y = 0;
  for (let i = 0; i < count; i++) {
    const sz = sizes[i], pw = sz ? sz[0] : w, ph = sz ? sz[1] : h;
    rects.push({ x: Math.round((w - pw) / 2), y, w: pw, h: ph }); y += ph + 40;
  }
  return { w, h, gap: 40, count, rects, end: y };
}
const pageRect = (i, G) => i < G.count ? G.rects[Math.max(0, i)] : { x: 0, y: G.end + (i - G.count) * (G.h + G.gap), w: G.w, h: G.h };
// page index at world y, not clamped (past the last page counts on in notebook-size pages); the gap after a page belongs to it
function pageIdx(G, y) {
  if (y < 0) return Math.floor(y / (G.h + G.gap));
  if (y >= G.end) return G.count + Math.floor((y - G.end) / (G.h + G.gap));
  let lo = 0, hi = G.count - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (G.rects[m].y <= y) lo = m; else hi = m - 1; }
  return lo;
}
const sizesOf = () => (board.page.sizes = Array.isArray(board.page.sizes) ? board.page.sizes : []);
const tidySizes = () => { const a = sizesOf(); a.length = Math.min(a.length, board.page.count || 1); while (a.length && !a[a.length - 1]) a.pop(); if (!a.length) delete board.page.sizes; };
// move everything with its page after the page layout changed (same page count)
function relayout(oldG, newG) {
  for (const it of items) {
    const p = itemPage(it, oldG); if (p < 0 || p >= oldG.count || p >= newG.count) continue;
    const a = oldG.rects[p], b = newG.rects[p], dx = b.x - a.x, dy = b.y - a.y;
    if (dx || dy) translateFrom(it, clone(it), dx, dy);
  }
}
function setPageSize(i, sz) { // sz = [w, h] or null for the notebook size
  const oldG = pageGeom(); if (!oldG) return;
  commitEdit(); pushUndo();
  sizesOf()[i] = sz; tidySizes();
  relayout(oldG, pageGeom()); pagesChanged();
}
function addPageBtn() { // screen rect of the "+ Add page" button under the last page
  const G = pageGeom(); if (!G) return null;
  const r = pageRect(G.count - 1, G), a = toScreen(r.x + r.w / 2, r.y + r.h);
  const b = { x: a.x - 66, y: a.y + 14, w: 132, h: 34 };
  return b.y < H && b.y + b.h > 0 ? b : null;
}
// Page templates (page boards only), drawn in page units so they scale with the page.
const TEMPLATES = { margin: 'Ruled with margin', cornell: 'Cornell notes', todo: 'To-do list', planner: 'Weekly planner', daily: 'Daily planner', music: 'Music staff' };
const PATTERN_NAMES = { lines: 'Lined', margin: 'Ruled with margin', cornell: 'Cornell notes', todo: 'To-do list', planner: 'Weekly planner', daily: 'Daily planner', music: 'Music staff', dots: 'Dots', grid: 'Grid', graph: 'Graph paper', iso: 'Isometric', blank: 'Blank' };
const FREE_PATTERNS = ['dots', 'grid', 'graph', 'iso', 'lines', 'blank']; // infinite canvas
function drawTemplate(c, R, bg) {
  const z = cam.z, PW = R.w / z, PH = R.h / z, X = u => R.x + u * z, Y = v => R.y + v * z;
  const ln = dark ? '#2b3644' : '#d6e0ec', hv = dark ? '#3d4757' : '#aebdd0', red = dark ? '#6b3434' : '#efb3ae', lab = dark ? '#6b6f76' : '#9aa0a6';
  const hl = (v, u0 = 0, u1 = PW, col = ln, lw = 1) => { const y = Math.round(Y(v)) + 0.5; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(X(u0), y); c.lineTo(X(u1), y); c.stroke(); };
  const vl = (u, v0, v1, col = ln, lw = 1) => { const x = Math.round(X(u)) + 0.5; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, Y(v0)); c.lineTo(x, Y(v1)); c.stroke(); };
  const label = (t, u, v, size = 9) => { if (size * z < 5) return; c.font = font(size * z); c.fillStyle = lab; c.textBaseline = 'top'; c.textAlign = 'left'; c.fillText(t, X(u), Y(v)); };
  switch (bg) {
    case 'margin':
      hl(72, 0, PW, hv, 1.5);
      for (let v = 96; v < PH - 30; v += 24) hl(v);
      vl(72, 0, PH, red, 1.5); break;
    case 'cornell': {
      const sum = PH - 150;
      label('Title / date', 36, 34, 10); hl(84, 0, PW, hv, 1.5);
      for (let v = 108; v < sum; v += 24) hl(v);
      vl(PW * 0.3, 84, sum, hv, 1.5); hl(sum, 0, PW, hv, 1.5);
      label('Cues', 14, 92); label('Notes', PW * 0.3 + 10, 92); label('Summary', 14, sum + 8); break;
    }
    case 'todo':
      label('To do', 48, 32, 14); hl(68, 40, PW - 40, hv, 1.5);
      for (let v = 108; v < PH - 36; v += 36) {
        c.strokeStyle = hv; c.lineWidth = 1.2; c.strokeRect(Math.round(X(48)) + 0.5, Math.round(Y(v - 21)) + 0.5, 14 * z, 14 * z);
        hl(v, 72, PW - 40);
      }
      break;
    case 'planner': {
      label('Week of', 40, 30, 12); hl(46, 100, PW * 0.6, hv);
      const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Notes'];
      const top = 70, bot = PH - 36, left = 36, right = PW - 36, cw = (right - left) / 2, rh = (bot - top) / 4;
      c.strokeStyle = hv; c.lineWidth = 1.2;
      days.forEach((d, i) => {
        const u = left + (i % 2) * cw, v = top + Math.floor(i / 2) * rh;
        c.strokeRect(Math.round(X(u)) + 0.5, Math.round(Y(v)) + 0.5, cw * z, rh * z);
        label(d, u + 8, v + 7, 10);
      });
      break;
    }
    case 'music':
      for (let top = 72; top + 32 < PH - 40; top += 72) for (let k = 0; k < 5; k++) hl(top + k * 8, 48, PW - 48, hv);
      break;
    case 'daily': {
      label('Date', 36, 30, 11); hl(46, 72, PW * 0.45, hv);
      const top = 84, bot = PH - 40, split = PW * 0.62, hours = 15, rh = (bot - top) / hours;
      for (let k = 0; k <= hours; k++) {
        hl(top + k * rh, 36, split - 18, k ? ln : hv, k ? 1 : 1.5);
        if (k < hours) { const hr = 7 + k; label(`${hr % 12 || 12}${hr < 12 ? 'am' : 'pm'}`, 38, top + k * rh + 4, 8); }
      }
      vl(80, top, bot, ln);
      label('Top 3', split, top - 20, 10);
      for (let k = 0; k < 3; k++) {
        c.strokeStyle = hv; c.lineWidth = 1.2; c.strokeRect(Math.round(X(split)) + 0.5, Math.round(Y(top + k * 34)) + 0.5, 14 * z, 14 * z);
        hl(top + k * 34 + 14, split + 22, PW - 36);
      }
      label('Notes', split, top + 124, 10);
      for (let v = top + 154; v < bot; v += 24) hl(v, split, PW - 36);
      break;
    }
  }
}
// Dots / grid / lines inside a screen-space rectangle.
function drawPattern(c, R) {
  let bg = board ? board.bg : 'dots';
  if (TEMPLATES[bg]) { if (pageGeom()) return drawTemplate(c, R, bg); bg = 'lines'; }
  if (bg === 'blank') return;
  if (bg === 'graph' || bg === 'iso') return drawPaperGrid(c, R, bg);
  const z = cam.z, x1 = R.x + R.w, y1 = R.y + R.h;
  let s = bg === 'lines' ? 32 : 24;
  while (s * z < 14) s *= 2;
  const w0 = toWorld(R.x, R.y);
  const x0 = Math.floor(w0.x / s) * s, y0 = Math.floor(w0.y / s) * s;
  if (bg === 'dots') {
    c.fillStyle = dark ? '#3b3d42' : '#cfccc2'; const r = clamp(1.6 * Math.sqrt(z), 1, 2.2);
    for (let wx = x0; (wx - cam.x) * z < x1 + s; wx += s)
      for (let wy = y0; (wy - cam.y) * z < y1 + s; wy += s) c.fillRect((wx - cam.x) * z - r / 2, (wy - cam.y) * z - r / 2, r, r);
  } else {
    c.strokeStyle = bg === 'grid' ? (dark ? '#2a2c31' : '#e2dfd6') : (dark ? '#26303d' : '#d6e0ec'); c.lineWidth = 1; c.beginPath();
    if (bg === 'grid') for (let wx = x0; (wx - cam.x) * z < x1 + s; wx += s) { const sx = Math.round((wx - cam.x) * z) + 0.5; c.moveTo(sx, R.y); c.lineTo(sx, y1); }
    for (let wy = y0; (wy - cam.y) * z < y1 + s; wy += s) { const sy = Math.round((wy - cam.y) * z) + 0.5; c.moveTo(R.x, sy); c.lineTo(x1, sy); }
    c.stroke();
  }
}
// Graph paper (fine squares, a bold line every 5) and isometric paper (triangles), in world units.
function drawPaperGrid(c, R, bg) {
  const z = cam.z, a = toWorld(R.x, R.y), b = toWorld(R.x + R.w, R.y + R.h), sx = x => (x - cam.x) * z, sy = y => (y - cam.y) * z;
  const minor = dark ? '#24262b' : '#e9e6dd', major = dark ? '#30333a' : '#d8d4c8';
  c.save(); c.beginPath(); c.rect(R.x, R.y, R.w, R.h); c.clip(); c.lineWidth = 1;
  if (bg === 'graph') {
    let s = 8; while (s * z < 7) s *= 5;
    const M = s * 5;
    for (const [step, col, skip] of [[s, minor, true], [M, major, false]]) {
      c.strokeStyle = col; c.beginPath();
      for (let x = Math.floor(a.x / step) * step; x <= b.x; x += step) { if (skip && Math.abs(x / M - Math.round(x / M)) < 1e-6) continue; const X = Math.round(sx(x)) + 0.5; c.moveTo(X, R.y); c.lineTo(X, R.y + R.h); }
      for (let y = Math.floor(a.y / step) * step; y <= b.y; y += step) { if (skip && Math.abs(y / M - Math.round(y / M)) < 1e-6) continue; const Y = Math.round(sy(y)) + 0.5; c.moveTo(R.x, Y); c.lineTo(R.x + R.w, Y); }
      c.stroke();
    }
  } else { // isometric: vertical lines and lines at ±30°
    let s = 28; while (s * z < 16) s *= 2;
    const t = Math.tan(Math.PI / 6), dv = s * Math.cos(Math.PI / 6) * 2 / Math.sqrt(3) * Math.sqrt(3) / 2;
    c.strokeStyle = minor; c.beginPath();
    for (let x = Math.floor(a.x / dv) * dv; x <= b.x; x += dv) { const X = Math.round(sx(x)) + 0.5; c.moveTo(X, R.y); c.lineTo(X, R.y + R.h); }
    for (const sg of [1, -1]) {
      const ks = [a.y - sg * a.x * t, a.y - sg * b.x * t, b.y - sg * a.x * t, b.y - sg * b.x * t];
      for (let k = Math.floor(Math.min(...ks) / s) * s; k <= Math.max(...ks); k += s) { c.moveTo(sx(a.x), sy(sg * a.x * t + k)); c.lineTo(sx(b.x), sy(sg * b.x * t + k)); }
    }
    c.stroke();
  }
  c.restore();
}
function drawBg(c) {
  const G = pageGeom();
  if (!G) { c.fillStyle = paper(); c.fillRect(0, 0, W, H); drawPattern(c, { x: 0, y: 0, w: W, h: H }); return; }
  c.fillStyle = uiDark ? '#0e0f11' : '#dedcd5'; c.fillRect(0, 0, W, H);
  const z = cam.z;
  for (let i = 0; i < G.count; i++) {
    const r = pageRect(i, G), a = toScreen(r.x, r.y), R = { x: a.x, y: a.y, w: r.w * z, h: r.h * z };
    if (R.y > H || R.y + R.h < 0 || R.x > W || R.x + R.w < 0) continue;
    c.save(); c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 10; c.shadowOffsetY = 2;
    c.fillStyle = paper(); c.fillRect(R.x, R.y, R.w, R.h); c.restore();
    c.save(); c.beginPath(); c.rect(R.x, R.y, R.w, R.h); c.clip(); drawPattern(c, R); c.restore();
    if (G.count > 1 && !paperOverride && !auxPaint) fillLines(c, [`${i + 1}`], R.x, R.y + R.h + 6, R.w, 12, 'center', uiDark ? '#6b6f76' : '#8a8d93');
  }
  const b = !auxPaint && addPageBtn();
  if (b && !paperOverride) {
    c.save(); c.fillStyle = uiDark ? '#222327' : '#ffffff'; c.strokeStyle = uiDark ? '#2f3136' : '#cfcdc6';
    const p = new Path2D(); roundRectPath(p, b.x, b.y, b.w, b.h, 17); c.fill(p); c.stroke(p);
    fillLines(c, ['+  Add page'], b.x, b.y + (b.h - 14 * LH) / 2, b.w, 14, 'center', uiDark ? '#e7e6e3' : '#1f2328', true);
    c.restore();
  }
}
function addPage() {
  if (!board || !board.page) return;
  pushUndo();
  board.page.count = Math.min(500, (board.page.count || 1) + 1);
  markDirty(); requestRender(); syncMenu();
}
const pageOf = (G, y) => clamp(pageIdx(G, y), 0, G.count - 1);
// ---------- pages & page sorter (like Samsung Notes) ----------
// A thing belongs to the page its centre sits on (the gap is split between neighbours).
const itemPage = (it, G) => { const b = bbox(it); return pageIdx(G, b.y + b.h / 2 + G.gap / 2); };
const pageIds = (i, G) => new Set(items.filter(it => itemPage(it, G) === i).map(it => it.id));
function shiftPages(from, dy, G) { // move everything on pages >= from down by dy
  for (const it of items) if (itemPage(it, G) >= from) translateFrom(it, clone(it), 0, dy);
}
// an arrow end stuck to something that's gone (deleted, or not copied) keeps its spot
function freeEnds(dst, it, gone) {
  const P = linePts(it);
  if (it.a.id && gone(it.a.id)) dst.a = { x: rd(P[0].x), y: rd(P[0].y) };
  if (it.b.id && gone(it.b.id)) dst.b = { x: rd(P[P.length - 1].x), y: rd(P[P.length - 1].y) };
}
function dropItems(del) {
  for (const it of items) if (!del.has(it.id) && it.type === 'line') freeEnds(it, it, id => del.has(id));
  items = items.filter(it => !del.has(it.id)); index(); selection.clear();
}
function pagesChanged() { changed(); syncMenu(); renderPages(); }
function insertPage(at) {
  const G = pageGeom(); if (!G || G.count >= 500) return;
  commitEdit(); pushUndo(); shiftPages(at, G.h + G.gap, G); if (board.page.sizes) board.page.sizes.splice(at, 0, null); board.page.count++; tidySizes(); pagesChanged();
}
function deletePage(i) {
  const G = pageGeom(); if (!G || G.count < 2) return;
  commitEdit(); pushUndo(); dropItems(pageIds(i, G)); shiftPages(i + 1, -(G.rects[i].h + G.gap), G); if (board.page.sizes) board.page.sizes.splice(i, 1); board.page.count--; tidySizes(); pagesChanged();
}
function erasePage(i) {
  const G = pageGeom(), del = pageIds(i, G); if (!del.size) return false;
  commitEdit(); pushUndo(); dropItems(del); pagesChanged(); return true;
}
let pageClip = null; // a copied page: its things, relative to the page top
function copyPage(i) {
  const G = pageGeom(), src = items.filter(it => itemPage(it, G) === i), ids = new Set(src.map(it => it.id));
  pageClip = { x0: G.rects[i].x, y0: G.rects[i].y, size: (board.page.sizes || [])[i] || null, items: src.map(it => {
    const c = clone(it);
    if (c.type === 'line') freeEnds(c, it, id => !ids.has(id)); // arrows to things on other pages
    return c;
  }) };
}
function pastePage(at) {
  const G = pageGeom(); if (!G || !pageClip || G.count >= 500) return;
  commitEdit(); pushUndo();
  shiftPages(at, (pageClip.size ? pageClip.size[1] : G.h) + G.gap, G);
  if (pageClip.size || board.page.sizes) sizesOf().splice(at, 0, pageClip.size);
  board.page.count++; tidySizes();
  const r = pageRect(at, pageGeom()), dx = r.x - (pageClip.x0 || 0), dy = r.y - pageClip.y0, map = new Map(), gmap = new Map();
  const out = pageClip.items.map(o => {
    const c = clone(o), nid = uid(); map.set(c.id, nid); c.id = nid;
    if (c.grp) { if (!gmap.has(c.grp)) gmap.set(c.grp, uid()); c.grp = gmap.get(c.grp); }
    return c;
  });
  for (const c of out) if (c.type === 'line') for (const k of ['a', 'b']) if (c[k].id) c[k] = { id: map.get(c[k].id) };
  for (const c of out) translateFrom(c, clone(c), dx, dy);
  items.push(...out); index(); pagesChanged();
}
// draw page i into a canvas cw CSS pixels wide (the page's own paper colour, like an export)
function pageCanvas(i, G, cw, d) {
  const r = pageRect(i, G), z = cw / r.w, ch = Math.round(r.h * z), c = document.createElement('canvas');
  c.width = Math.round(cw * d); c.height = Math.round(ch * d);
  withView({ W: cw, H: ch, dpr: d, x: r.x, y: r.y, z }, () => asExported(() => paintScene(c.getContext('2d'))));
  return c;
}
async function pagePNG(i) {
  const G = pageGeom(); await waitForImages(items);
  pageCanvas(i, G, G.rects[i].w, 2).toBlob(b => download(b, ` - page ${i + 1}.png`), 'image/png');
}
function goPage(i) { // fit the page width, top of the page just under the top bar
  const G = pageGeom(), r = pageRect(i, G);
  cam.z = clamp((W - 24) / r.w, 0.1, 4);
  cam.x = r.x + r.w / 2 - W / 2 / cam.z; cam.y = r.y - 70 / cam.z;
  requestRender();
}
let pushedPages = false;
function openPages() {
  if (!pageGeom()) return;
  closePopups(); commitEdit();
  $('#pages').hidden = false; renderPages(); requestRender();
  if (location.hash !== '#pages') { history.pushState(null, '', '#pages'); pushedPages = true; }
}
function closePages() {
  if ($('#pages').hidden) return;
  $('#pages').hidden = true; closePopMenu(); requestRender();
  if (pushedPages) { pushedPages = false; history.back(); }
  else if (location.hash === '#pages') history.replaceState(null, '', location.pathname + location.search);
}
addEventListener('popstate', () => {
  if (location.hash !== '#pages' && !$('#pages').hidden) { pushedPages = false; $('#pages').hidden = true; closePopMenu(); requestRender(); }
});
function renderPages() {
  if ($('#pages').hidden) return;
  const G = pageGeom(); if (!G) return closePages();
  const cur = pageOf(G, viewCenter().y), grid = $('#pageGrid'), d = Math.min(2, devicePixelRatio || 1);
  $('#pagesPos').textContent = `${cur + 1}/${G.count}`;
  grid.innerHTML = '';
  for (let i = 0; i < G.count; i++) {
    const card = document.createElement('div'); card.className = 'pg-card' + (i === cur ? ' on' : '');
    card.innerHTML = `<div class="pg-wrap"><button class="pg-thumb" data-go="${i}" aria-label="Go to page ${i + 1}"></button><button class="pg-more" data-more data-page="${i}" aria-label="Page ${i + 1} options"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg></button></div><div class="pg-num">${i + 1}</div>`;
    card.querySelector('.pg-thumb').appendChild(pageCanvas(i, G, 160, d));
    grid.appendChild(card);
  }
  const add = document.createElement('div'); add.className = 'pg-card';
  add.innerHTML = `<button class="pg-add" data-add style="aspect-ratio:${G.w}/${G.h}" aria-label="Add a page at the end"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>`;
  grid.appendChild(add);
}
$('#pageGrid').addEventListener('click', e => {
  const more = e.target.closest('[data-page]'), go = e.target.closest('[data-go]');
  if (more) {
    const i = +more.dataset.page, n = pageGeom().count;
    popMenu(more, [
      ['Add page', () => insertPage(i + 1)],
      ['Copy', () => { copyPage(i); toast('Page copied — choose Paste on any page', 1600); }],
      ['Cut', () => { copyPage(i); if (n > 1) deletePage(i); else erasePage(i); toast('Page cut — choose Paste on any page', 1600); }],
      ...(pageClip ? [['Paste after this page', () => pastePage(i + 1)]] : []),
      ['-'],
      ...(n > 1 ? [['Delete', () => { deletePage(i); toast('Page deleted — Undo brings it back', 1600); }]] : []),
      ['Erase page', () => toast(erasePage(i) ? 'Page erased — Undo brings it back' : 'This page is already empty', 1600)],
      ['Page size…', () => pageSizeDialog(i)],
      ['Save as image', () => pagePNG(i)],
    ]);
    return;
  }
  if (e.target.closest('[data-add]')) return insertPage(pageGeom().count);
  if (go) { goPage(+go.dataset.go); closePages(); }
});
// one page's own size (the rest of the notebook keeps its size)
function pageSizeDialog(i) {
  const G = pageGeom(); if (!G) return;
  const cur = (board.page.sizes || [])[i], r = G.rects[i];
  let key = '', land = r.w > r.h;
  if (cur) for (const k in PAGE_SIZES) { const [w, h] = PAGE_SIZES[k]; if ((w === r.w && h === r.h) || (h === r.w && w === r.h)) key = k; }
  const custom = cur && !key;
  const opts = `<option value="">Same as notebook (${PAGE_SIZES[board.page.size][2]})</option>` + (custom ? `<option value="keep" selected>Keep (${r.w} × ${r.h} pt, from PDF)</option>` : '') +
    Object.entries(PAGE_SIZES).map(([k, v]) => `<option value="${k}"${k === key ? ' selected' : ''}>${v[2]}</option>`).join('');
  openDialog(`<h2>Page ${i + 1} size</h2><p class="muted" style="margin:0 0 10px">Only this page changes. Things on it stay put.</p><select id="psSel" class="select" style="width:100%">${opts}</select><div class="seg" id="psOr" style="margin-top:10px"><button data-o="0">Portrait</button><button data-o="1">Landscape</button></div><div class="btns"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Apply</button></div>`, (card, close) => {
    const sel = card.querySelector('#psSel'), seg = card.querySelector('#psOr');
    const sync = () => { seg.hidden = !sel.value || sel.value === 'keep'; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.o === +land)); };
    sel.onchange = sync; seg.onclick = e => { const b = e.target.closest('button'); if (b) { land = b.dataset.o === '1'; sync(); } }; sync();
    card.querySelector('[data-x]').onclick = () => close(null);
    card.querySelector('[data-ok]').onclick = () => {
      const v = sel.value; close(null); if (v === 'keep') return;
      let sz = null;
      if (v) { let [w, h] = PAGE_SIZES[v]; if (land) [w, h] = [h, w]; sz = [w, h]; }
      setPageSize(i, sz);
    };
  });
}
$('#pagesBack').addEventListener('click', closePages);
$('#pagesBtn').addEventListener('click', openPages);
// Shrink (never enlarge) everything to fit the page width, starting at the top of page 1.
function fitContentToPages() {
  const G = pageGeom(); if (!G) return;
  if (!items.length) return toast('Nothing to fit yet');
  const B = unionBBox(items), m = 36, k = Math.min(1, (G.w - 2 * m) / B.w);
  const N = { x: m, y: m, w: B.w * k, h: B.h * k };
  commitEdit(); pushUndo();
  const orig = items.map(it => [it, clone(it), bbox(it)]);
  for (const [it, o, ob] of orig) scaleFrom(it, o, ob, B, N, false);
  board.page.count = Math.max(board.page.count, Math.min(500, pageIdx(G, N.y + N.h + m) + 1));
  changed(); syncMenu(); fitAll();
  toast(k < 1 ? `Scaled to ${Math.round(k * 100)}% to fit the page width` : 'Moved onto the page', 2200);
}

// ---------- selection frame ----------
// One box around the whole selection. It turns with the selection when rotated, and its corners
// scale everything together as one block (Samsung Notes / GoodNotes style).
let frame = null; // { key, cx, cy, w, h, a }
const selKey = () => [...selection].sort().join(',');
function getFrame() {
  if (!selection.size) return null;
  const key = selKey();
  if (frame && frame.key === key) return frame;
  const sel = selItems(); if (!sel.length) return null;
  const one = sel[0];
  if (sel.length === 1 && one.ang && angOK(one)) { const L = localBox(one); frame = { key, cx: L.x + L.w / 2, cy: L.y + L.h / 2, w: L.w, h: L.h, a: one.ang }; }
  else { const B = selBBox(); frame = { key, cx: B.x + B.w / 2, cy: B.y + B.h / 2, w: B.w, h: B.h, a: 0 }; }
  return frame;
}
function frameCorners(f) { // world corners: top-left, top-right, bottom-right, bottom-left (in the frame's own axes)
  const a = f.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const x = u * f.w / 2, y = v * f.h / 2;
    return { x: f.cx + x * c - y * s, y: f.cy + x * s + y * c };
  });
}
function inFrame(f, p, pad = 0) {
  const a = -f.a * Math.PI / 180, dx = p.x - f.cx, dy = p.y - f.cy;
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(lx) <= f.w / 2 + pad && Math.abs(ly) <= f.h / 2 + pad;
}
function handleBox() {
  const sel = selItems();
  if (!sel.length || editing || (sel.length === 1 && sel[0].type === 'line')) return null;
  return getFrame();
}
// screen-space handle positions, nudged 5px outward so they don't sit on the ink
function handlesOf(f) {
  const c = toScreen(f.cx, f.cy);
  return frameCorners(f).map(p => { const q = toScreen(p.x, p.y), d = Math.hypot(q.x - c.x, q.y - c.y) || 1; return { x: q.x + (q.x - c.x) / d * 5, y: q.y + (q.y - c.y) / d * 5 }; });
}
function quickTargets() {
  const sel = selItems();
  if (sel.length !== 1 || sel[0].type !== 'shape' || sel[0].plain || sel[0].kind === 'tape' || sel[0].ang || editing || tool !== 'select') return []; // + connector buttons: flowchart boxes only
  const it = sel[0], a = toScreen(it.x, it.y), b = toScreen(it.x + it.w, it.y + it.h);
  if (b.x - a.x < 30 || b.y - a.y < 20) return [];
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, o = 24;
  return [{ dir: 'r', x: b.x + o, y: my, it }, { dir: 'b', x: mx, y: b.y + o, it }, { dir: 'l', x: a.x - o, y: my, it }, { dir: 't', x: mx, y: a.y - o, it }];
}
function lineEnds() {
  const sel = selItems();
  if (sel.length !== 1 || sel[0].type !== 'line' || editing) return [];
  const it = sel[0], P = linePts(it), a = toScreen(P[0].x, P[0].y), b = toScreen(P[P.length - 1].x, P[P.length - 1].y);
  return [{ end: 'a', it, ...a }, { end: 'b', it, ...b }];
}
function rotHandle() {
  const f = handleBox(); if (!f || (tool !== 'select' && tool !== 'lasso')) return null;
  const a = f.a * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a); // the frame's "up"
  const t = toScreen(f.cx + ux * f.h / 2, f.cy + uy * f.h / 2);
  return { x: t.x + ux * 56, y: t.y + uy * 56, bx: t.x + ux * 5, by: t.y + uy * 5 };
}
const near = (sp, h, r) => Math.hypot(sp.x - h.x, sp.y - h.y) <= r;
function hitRotate(sp, pt) { const h = rotHandle(); return h && near(sp, h, pt === 'touch' ? 20 : 14) ? h : null; }
const hitR = t => (t === 'touch' ? 22 : 12);
function hitHandle(sp, pt) { const B = handleBox(); if (!B) return null; const hs = handlesOf(B); for (let i = 0; i < 4; i++) if (near(sp, hs[i], hitR(pt))) return i; return null; }
function hitQuick(sp, pt) { return quickTargets().find(q => near(sp, q, hitR(pt))) || null; }
function hitEnd(sp, pt) { return lineEnds().find(q => near(sp, q, hitR(pt))) || null; }
// ---------- shapes from hold-to-shape ----------
// Rectangles, circles and ellipses become the same shapes the Shapes tool makes; triangles and other
// four-sided shapes keep the corners you drew, as a polygon with a handle on each corner.
function polyBox(P) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  const w = Math.max(x1 - x0, 1), h = Math.max(y1 - y0, 1), r4 = v => Math.round(v * 10000) / 10000;
  return { x: rd(x0), y: rd(y0), w: rd(w), h: rd(h), pts: P.map(p => [r4((p.x - x0) / w), r4((p.y - y0) / h)]) };
}
function shapeFromSnap(r, s) {
  const base = { id: s.id, type: 'shape', plain: 1, color: s.color, sw: s.size, fill: 'none', text: '', fs: 16 };
  if (s.dash) base.dash = s.dash;
  if (r.box) return { ...base, kind: r.kind === 'rectangle' ? 'rect' : 'ellipse', x: rd(r.box.x), y: rd(r.box.y), w: rd(r.box.w), h: rd(r.box.h) };
  return { ...base, kind: 'poly', ...polyBox(r.corners) };
}
function polyWorld(it) { // the polygon's corners on the page, after mirroring and rotation
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2, a = (it.ang || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  return (it.pts || []).map(([u, v]) => {
    const x = it.x + (it.fx ? 1 - u : u) * it.w, y = it.y + (it.fy ? 1 - v : v) * it.h, dx = x - cx, dy = y - cy;
    return { x: cx + dx * cs - dy * sn, y: cy + dx * sn + dy * cs };
  });
}
function polyCorners() {
  const sel = selItems();
  if (sel.length !== 1 || sel[0].kind !== 'poly' || editing || (tool !== 'select' && tool !== 'lasso')) return [];
  return polyWorld(sel[0]).map((p, i) => ({ i, it: sel[0], ...toScreen(p.x, p.y) }));
}
function hitCorner(sp, pt) { return polyCorners().find(q => near(sp, q, hitR(pt))) || null; }
function cornerGesture(e, h) {
  const it = h.it, orig = clone(it), P0 = polyWorld(it); let moved = false;
  return {
    pid: e.pointerId, kind: 'corner', touch: e.pointerType === 'touch',
    move(ev) {
      if (!moved) { pushUndo(); moved = true; }
      const w = evWorld(ev), P = P0.map(p => ({ ...p }));
      P[h.i] = { x: snapV(w.x), y: snapV(w.y) };
      Object.assign(it, polyBox(P)); delete it.ang; delete it.fx; delete it.fy; // rotation and mirroring are folded into the corners
      requestRender();
    },
    up() { if (moved) changed(); },
    cancel() { for (const k of Object.keys(it)) delete it[k]; Object.assign(it, orig); if (moved) undoStack.pop(); requestRender(); },
  };
}

// fills up while a finger is held still; the menu opens when it's full (world coords already set)
function drawPressRing(c) {
  if (!longPress) return;
  const t = (performance.now() - longPress.t0 - LP_SHOW) / (holdMs() - LP_SHOW); if (t <= 0) return;
  const z = cam.z, w = toWorld(longPress.x, longPress.y);
  c.save(); c.strokeStyle = uiDark ? '#7d97f5' : '#3157d5'; c.lineWidth = 3 / z; c.globalAlpha = 0.25; c.beginPath(); c.arc(w.x, w.y, 30 / z, 0, Math.PI * 2); c.stroke();
  c.globalAlpha = 0.9; c.beginPath(); c.arc(w.x, w.y, 30 / z, -Math.PI / 2, -Math.PI / 2 + Math.min(1, t) * Math.PI * 2); c.stroke(); c.restore();
}
function drawOverlay() {
  const z = cam.z, c = ctx;
  c.save();
  const acc = uiDark ? '#7d97f5' : ACCENT;
  c.lineWidth = 1.5 / z; c.strokeStyle = acc;
  const sel = selItems();
  for (const it of sel) {
    if (it.type !== 'line') continue;
    const P = linePts(it); c.save(); c.globalAlpha = 0.25; c.lineWidth = (it.sw || 2) + 8 / z; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(P[0].x, P[0].y); for (const p of P.slice(1)) c.lineTo(p.x, p.y); c.stroke(); c.restore();
  }
  if (lasso && lasso.length > 1) {
    c.save(); c.setLineDash([5 / z, 4 / z]); c.fillStyle = uiDark ? 'rgba(125,151,245,.10)' : 'rgba(49,87,213,.07)';
    c.beginPath(); c.moveTo(lasso[0][0], lasso[0][1]); for (const q of lasso) c.lineTo(q[0], q[1]); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  if (holdUnlock) { // progress ring for press-and-hold unlock
    const t = Math.min(1, (performance.now() - holdUnlock.t0) / HOLD_MS), w = toWorld(holdUnlock.x, holdUnlock.y);
    c.save(); c.lineWidth = 4 / z; c.globalAlpha = 0.25; c.beginPath(); c.arc(w.x, w.y, 26 / z, 0, Math.PI * 2); c.stroke();
    c.globalAlpha = 1; c.beginPath(); c.arc(w.x, w.y, 26 / z, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2); c.stroke(); c.restore();
  }
  drawPressRing(c);
  if (marquee) {
    const x = Math.min(marquee.x0, marquee.x1), y = Math.min(marquee.y0, marquee.y1);
    c.fillStyle = uiDark ? 'rgba(125,151,245,.12)' : 'rgba(49,87,213,.08)'; c.fillRect(x, y, Math.abs(marquee.x1 - marquee.x0), Math.abs(marquee.y1 - marquee.y0));
    c.strokeRect(x, y, Math.abs(marquee.x1 - marquee.x0), Math.abs(marquee.y1 - marquee.y0));
  }
  if (hoverTarget) { const b = bbox(hoverTarget); c.save(); c.globalAlpha = 0.45; c.lineWidth = 4 / z; c.strokeRect(b.x - 4 / z, b.y - 4 / z, b.w + 8 / z, b.h + 8 / z); c.restore(); }
  if (hoverPin) { c.save(); c.globalAlpha = 0.8; c.lineWidth = 2 / z; c.beginPath(); c.arc(hoverPin.x, hoverPin.y, 7 / z, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(hoverPin.x, hoverPin.y, 2.5 / z, 0, Math.PI * 2); c.fill(); c.restore(); } // the exact spot a line end will pin to
  // screen-space handles
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.lineWidth = 1.5;
  const B = handleBox();
  if (B) { // the selection frame
    const hs = handlesOf(B);
    c.beginPath(); c.moveTo(hs[0].x, hs[0].y); for (const h of hs.slice(1)) c.lineTo(h.x, h.y); c.closePath(); c.stroke();
  }
  if (B && !(gesture && (gesture.kind === 'move' || gesture.kind === 'rotate'))) {
    const rh = rotHandle();
    if (rh) {
      const d = Math.hypot(rh.x - rh.bx, rh.y - rh.by) || 1;
      c.beginPath(); c.moveTo(rh.bx, rh.by); c.lineTo(rh.x - (rh.x - rh.bx) / d * 12, rh.y - (rh.y - rh.by) / d * 12); c.stroke();
      c.fillStyle = paper(); c.beginPath(); c.arc(rh.x, rh.y, 12, 0, Math.PI * 2); c.fill(); c.stroke();
      // two curved arrows inside the circle
      for (const a0 of [-2.6, 0.55]) {
        c.beginPath(); c.arc(rh.x, rh.y, 6.5, a0, a0 + 2.1); c.stroke();
        const ax = rh.x + 6.5 * Math.cos(a0 + 2.1), ay = rh.y + 6.5 * Math.sin(a0 + 2.1), t = a0 + 2.1 + Math.PI / 2;
        c.beginPath(); c.moveTo(ax + 3 * Math.cos(t - 2.4), ay + 3 * Math.sin(t - 2.4)); c.lineTo(ax, ay); c.lineTo(ax + 3 * Math.cos(t + 2.6), ay + 3 * Math.sin(t + 2.6)); c.stroke();
      }
    }
    for (const h of handlesOf(B)) { c.fillStyle = paper(); c.fillRect(h.x - 5, h.y - 5, 10, 10); c.strokeRect(h.x - 5, h.y - 5, 10, 10); }
  }
  if (gesture && gesture.kind === 'rotate' && gesture.label) { // live angle readout
    const g = gesture.label; c.font = font(13, true); const tw = c.measureText(g.text).width;
    c.fillStyle = acc; const p = new Path2D(); roundRectPath(p, g.x - tw / 2 - 8, g.y - 34, tw + 16, 24, 12); c.fill(p);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g.text, g.x, g.y - 22);
  }
  if (zoomOn && zb) {
    const a = toScreen(zb.x, zb.y), w = zb.w * z, h = zb.h * z;
    c.save(); c.setLineDash([5, 4]); c.strokeRect(a.x, a.y, w, h); c.setLineDash([]);
    c.fillStyle = acc; c.globalAlpha = 0.08; c.fillRect(a.x + w * 0.78, a.y, w * 0.22, h); c.globalAlpha = 1; // auto-advance zone
    const t = zoomTab(); c.fillStyle = acc; const p = new Path2D(); roundRectPath(p, t.x, t.y, t.w, t.h, 6); c.fill(p);
    c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) c.fillRect(t.x + 13 + i * 6, t.y + 6 + j * 6, 2.5, 2.5);
    c.restore();
  }
  for (const h of lineEnds().concat(polyCorners())) { c.fillStyle = paper(); c.beginPath(); c.arc(h.x, h.y, 6, 0, Math.PI * 2); c.fill(); c.stroke(); }
  if (!gesture) for (const q of quickTargets()) {
    c.fillStyle = paper(); c.beginPath(); c.arc(q.x, q.y, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(q.x - 5, q.y); c.lineTo(q.x + 5, q.y); c.moveTo(q.x, q.y - 5); c.lineTo(q.x, q.y + 5); c.stroke();
  }
  if ((tool === 'eraser' || (gesture && gesture.kind === 'erase')) && hoverPos && hoverPos.type !== 'touch') {
    c.strokeStyle = dark ? '#a7abb3' : '#5c6370'; c.lineWidth = 1; c.beginPath(); c.arc(hoverPos.x, hoverPos.y, prefs.eraserSize / 2, 0, Math.PI * 2); c.stroke();
  }
  c.restore();
}

// ---------- render loop ----------
let raf = 0, fastSnap = null;
const snapCv = document.createElement('canvas');
function requestRender() { if (!raf) raf = requestAnimationFrame(render); }
function setWorld(c) { c.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, -cam.x * cam.z * dpr, -cam.y * cam.z * dpr); }
// Draw the board as seen through the current camera into canvas context c.
function paintScene(c, extra) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBg(c);
  setWorld(c);
  const view = { x: cam.x, y: cam.y, w: W / cam.z, h: H / cam.z };
  for (const it of drawOrder()) {
    try { if (inter(bbox(it), view)) drawItemOp(c, it); } catch (err) { console.warn('draw failed', it, err); }
  }
  if (extra) drawItem(c, extra);
}
function renderBase() { paintScene(ctx); }
// Temporarily look through another camera (zoom box, thumbnails, PDF export).
let auxPaint = false;
function withView(v, fn) {
  const s = { W, H, dpr, x: cam.x, y: cam.y, z: cam.z, a: auxPaint };
  W = v.W; H = v.H; dpr = v.dpr; cam.x = v.x; cam.y = v.y; cam.z = v.z; auxPaint = true;
  try { return fn(); } finally { W = s.W; H = s.H; dpr = s.dpr; cam.x = s.x; cam.y = s.y; cam.z = s.z; auxPaint = s.a; }
}
// page indicator for paged notes: "2/5", opens the page sorter
function updatePagesBtn() {
  const btn = $('#pagesBtn'), G = pageGeom();
  if (!btn) return;
  const show = !!G && $('#pages').hidden;
  btn.hidden = !show; if (!show) return;
  const label = `${pageOf(G, viewCenter().y) + 1}/${G.count}`, span = btn.querySelector('span');
  if (span.textContent !== label) span.textContent = label;
  markPagePanel();
}
let hintShown = null;
function updateEmptyHint() { // a quiet "start here" on a note with nothing on it, gone with the first stroke
  const show = !!board && !items.length && !live && !editing;
  if (show !== hintShown) { hintShown = show; $('#emptyHint').hidden = !show; }
}
function render() {
  raf = 0;
  updatePagesBtn();
  updateEmptyHint();
  if (fastSnap && (live || laserDown)) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fastSnap, 0, 0);
    setWorld(ctx); if (live) drawItem(ctx, live); drawFading(ctx); drawLaser(ctx); drawPressRing(ctx);
    if (zoomOn) renderZoom();
    return;
  }
  if (camMoving && !live && !blitPanBuf()) camMoving = false; // panning/zooming: move a ready-drawn picture instead of redrawing every stroke
  if (!camMoving || live) renderBase();
  if (live) drawItem(ctx, live);
  drawFading(ctx);
  drawOverlay();
  drawLaser(ctx);
  if (editing) layoutEditor();
  if (zoomOn) renderZoom();
}
function beginFastLive() {
  renderBase();
  if (snapCv.width !== cv.width || snapCv.height !== cv.height) { snapCv.width = cv.width; snapCv.height = cv.height; }
  snapCv.getContext('2d').drawImage(cv, 0, 0);
  fastSnap = snapCv;
}
function endFastLive() { fastSnap = null; }

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  if (typeof zoomOn !== 'undefined' && zoomOn) zoomSize();
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  endFastLive();
  requestRender();
}
addEventListener('resize', resize);

// ---------- smooth panning ----------
// While the view moves, the board is drawn once into a picture a bit bigger than the screen and that picture is slid
// (and scaled, while zooming) each frame; the full redraw happens when you stop or move past its edge.
let camMoving = false, moveTimer = 0, panBuf = null;
const bufCv = document.createElement('canvas');
function paintPanBuf() {
  const m = 0.35, sW = W, sH = H, sx = cam.x, sy = cam.y, bw = Math.round(W * (1 + 2 * m)), bh = Math.round(H * (1 + 2 * m));
  if (bw * bh * dpr * dpr > 20e6) return false; // too big for this screen: just redraw
  cam.x -= W * m / cam.z; cam.y -= H * m / cam.z; W = bw; H = bh;
  try {
    if (bufCv.width !== Math.round(bw * dpr) || bufCv.height !== Math.round(bh * dpr)) { bufCv.width = Math.round(bw * dpr); bufCv.height = Math.round(bh * dpr); }
    paintScene(bufCv.getContext('2d'));
    panBuf = { x: cam.x, y: cam.y, z: cam.z, w: bw / cam.z, h: bh / cam.z };
  } finally { W = sW; H = sH; cam.x = sx; cam.y = sy; }
  return true;
}
function blitPanBuf() {
  const vw = W / cam.z, vh = H / cam.z, ok = b => b && cam.z / b.z > 0.8 && cam.z / b.z < 1.25 && cam.x >= b.x && cam.y >= b.y && cam.x + vw <= b.x + b.w && cam.y + vh <= b.y + b.h;
  if (!ok(panBuf) && !paintPanBuf()) return false;
  const k = panBuf.z * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bufCv, (cam.x - panBuf.x) * k, (cam.y - panBuf.y) * k, vw * k, vh * k, 0, 0, cv.width, cv.height);
  return true;
}
function stopMoving() { clearTimeout(moveTimer); if (camMoving) { camMoving = false; requestRender(); } panBuf = null; }
// Fling: a finger or pen pan keeps gliding after you let go, slowing down.
let glide = 0;
function startGlide(vx, vy) { // screen px per ms
  cancelAnimationFrame(glide);
  if (Math.hypot(vx, vy) < 0.25 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let t0 = performance.now();
  const step = t => {
    const dt = Math.min(40, t - t0); t0 = t;
    cam.x -= vx * dt / cam.z; cam.y -= vy * dt / cam.z; camChanged();
    const f = Math.pow(0.994, dt); vx *= f; vy *= f;
    glide = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(step) : 0;
  };
  glide = requestAnimationFrame(step);
}
const stopGlide = () => { cancelAnimationFrame(glide); glide = 0; cancelAnimationFrame(wheelRaf); wheelRaf = 0; wheelLeft.x = wheelLeft.y = 0; };
// Mouse-wheel notches scroll in a short smooth slide instead of a jump; trackpads already send small steps.
let wheelRaf = 0; const wheelLeft = { x: 0, y: 0 };
function smoothScroll(dx, dy) {
  wheelLeft.x += dx; wheelLeft.y += dy;
  if (wheelRaf) return;
  const step = () => {
    const mx = wheelLeft.x * 0.3, my = wheelLeft.y * 0.3;
    if (Math.abs(wheelLeft.x) < 0.5 && Math.abs(wheelLeft.y) < 0.5) { cam.x += wheelLeft.x / cam.z; cam.y += wheelLeft.y / cam.z; wheelLeft.x = wheelLeft.y = 0; wheelRaf = 0; camChanged(); return; }
    wheelLeft.x -= mx; wheelLeft.y -= my; cam.x += mx / cam.z; cam.y += my / cam.z; camChanged();
    wheelRaf = requestAnimationFrame(step);
  };
  wheelRaf = requestAnimationFrame(step);
}

// ---------- camera ----------
let camTimer = 0;
function camChanged() {
  if (fastSnap) endFastLive();
  camMoving = true; clearTimeout(moveTimer); moveTimer = setTimeout(stopMoving, 160);
  $('#zoomLabel').textContent = Math.round(cam.z * 100) + '%';
  requestRender();
  clearTimeout(camTimer);
  camTimer = setTimeout(() => { if (board) try { localStorage.setItem('jn-cam-' + board.id, JSON.stringify(cam)); } catch {} }, 400);
}
function zoomAt(sx, sy, f) {
  const w = toWorld(sx, sy);
  cam.z = clamp(cam.z * f, ZMIN, ZMAX);
  cam.x = w.x - sx / cam.z; cam.y = w.y - sy / cam.z;
  camChanged();
}
const zoomBy = f => zoomAt(W / 2, H / 2, f);
const zoomTo = z => zoomAt(W / 2, H / 2, z / cam.z);
function fitAll() {
  const list = selection.size ? selItems() : items;
  const G = pageGeom();
  if (!list.length && G) { // fit the first page's width
    const r = G.rects[0]; cam.z = clamp(Math.min((W - 80) / r.w, 1.6), ZMIN, ZMAX); cam.x = r.x + r.w / 2 - W / 2 / cam.z; cam.y = -70 / cam.z; return camChanged();
  }
  if (!list.length) { cam.z = 1; cam.x = -W / 2; cam.y = -H / 2; return camChanged(); }
  const B = unionBBox(list), pad = 80;
  cam.z = clamp(Math.min((W - pad * 2) / Math.max(B.w, 1), (H - pad * 2) / Math.max(B.h, 1)), ZMIN, 2);
  cam.x = B.x + B.w / 2 - W / 2 / cam.z; cam.y = B.y + B.h / 2 - H / 2 / cam.z;
  camChanged();
}
const viewCenter = () => toWorld(W / 2, H / 2);
let hoverTime = 0;
function pastePoint() { return hoverPos && Date.now() - hoverTime < 60000 && hoverPos.type === 'mouse' ? toWorld(hoverPos.x, hoverPos.y) : viewCenter(); }

// ---------- undo ----------
const undoStack = [], redoStack = [];
const snapshot = () => JSON.stringify({ items, page: board ? board.page : null, rs: rseq });
function applySnapshot(str) {
  const o = JSON.parse(str);
  if (!Array.isArray(o) && o.rs != null && o.rs < rseq) replayRemote(o); // keep what others changed since
  items = Array.isArray(o) ? o : o.items; // (older entries were a bare item list)
  if (!Array.isArray(o) && o.page && board) { board.page = o.page; syncMenu(); }
}
function pushUndoRaw(s) { undoStack.push(s); if (undoStack.length > 120) undoStack.shift(); redoStack.length = 0; updateUndo(); }
function pushUndo() { pushUndoRaw(snapshot()); }
function undo() { commitEdit(); if (!undoStack.length) return; redoStack.push(snapshot()); applySnapshot(undoStack.pop()); restoreState(); }
function redo() { commitEdit(); if (!redoStack.length) return; undoStack.push(snapshot()); applySnapshot(redoStack.pop()); restoreState(); }
function restoreState() {
  frame = null;
  index();
  for (const id of [...selection]) if (!byId.has(id)) selection.delete(id);
  markDirty(); updateUndo(); updateSubbar(); requestRender();
}
function updateUndo() { $('#btnUndo').disabled = !undoStack.length; $('#btnRedo').disabled = !redoStack.length; }
function changed() { frame = null; markDirty(); updateSubbar(); requestRender(); }
// run `fn` (which calls changed()) but keep the current selection frame, e.g. after moving a rotated group
function keepFrame(f, fn) { fn(); if (f && f.key === selKey()) frame = f; }

// ---------- transforms ----------
function translateFrom(it, o, dx, dy) {
  if (it.type === 'stroke') it.pts = o.pts.map(p => [rd(p[0] + dx), rd(p[1] + dy), p[2]]);
  else if (it.type === 'line') {
    it.a = o.a.id ? o.a : { x: rd(o.a.x + dx), y: rd(o.a.y + dy) };
    it.b = o.b.id ? o.b : { x: rd(o.b.x + dx), y: rd(o.b.y + dy) };
  } else { it.x = rd(o.x + dx); it.y = rd(o.y + dy); }
}
function scaleFrom(it, o, ob, B, N, single) {
  const sx = N.w / B.w, sy = N.h / B.h, s = Math.sqrt(sx * sy);
  const fx = x => rd(N.x + (x - B.x) * sx), fy = y => rd(N.y + (y - B.y) * sy);
  switch (it.type) {
    case 'stroke': it.pts = o.pts.map(p => [fx(p[0]), fy(p[1]), p[2]]); it.size = rd(Math.max(0.5, o.size * s)); break;
    case 'line':
      it.a = o.a.id ? o.a : { x: fx(o.a.x), y: fy(o.a.y) };
      it.b = o.b.id ? o.b : { x: fx(o.b.x), y: fy(o.b.y) }; break;
    case 'text':
      it.x = fx(o.x); it.y = fy(o.y);
      if (single) { it.auto = 0; it.w = rd(Math.max(30, ob.w * sx)); }
      else { it.fs = rd(Math.max(6, o.fs * s)); if (!o.auto) it.w = rd(o.w * sx); }
      break;
    case 'table':
      it.x = fx(o.x); it.y = fy(o.y); it.cols = o.cols.map(c => rd(Math.max(30, c * sx)));
      if (!single) it.fs = rd(Math.max(6, o.fs * s)); break;
    default:
      it.x = fx(o.x); it.y = fy(o.y); it.w = rd(Math.max(10, o.w * sx)); it.h = rd(Math.max(10, o.h * sy));
  }
}
const snapV = v => prefs.snap ? Math.round(v / 12) * 12 : v;

// ---------- hit testing ----------
function hitItem(wp, ptype) {
  const tol = (ptype === 'touch' ? 14 : ptype === 'pen' ? 8 : 6) / cam.z;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.locked || !visible(it)) continue;
    if (it.type === 'stroke') {
      const g = strokeGeom(it); if (!contains(g.bb, wp, tol)) continue;
      const P = it.pts, w = it.size * (it.pr ? 0.8 : 0.5);
      if (P.length === 1) { if (Math.hypot(wp.x - P[0][0], wp.y - P[0][1]) < tol + w) return it; continue; }
      for (let k = 1; k < P.length; k++) if (distSeg(wp, { x: P[k - 1][0], y: P[k - 1][1] }, { x: P[k][0], y: P[k][1] }) < tol + w) return it;
    } else if (it.type === 'line') {
      const P = linePts(it);
      for (let k = 1; k < P.length; k++) if (distSeg(wp, P[k - 1], P[k]) < tol + (it.sw || 2)) return it;
      const lab = lineLabel(it); if (lab && contains(lab.b, wp)) return it;
    } else if (contains(localBox(it), toLocal(it, wp), 2 / cam.z)) return it;
  }
  return null;
}
function attachTarget(wp, exclude) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.type === 'line' || it.type === 'stroke' || it.type === 'image' || it.kind === 'tape' || it.id === exclude || it.locked || !visible(it)) continue;
    if (it.type === 'shape' && it.plain) { // a drawn circle, triangle…: inside it, not just inside its box
      const L = localBox(it), c = { x: L.x + L.w / 2, y: L.y + L.h / 2 }, d = { x: wp.x - c.x, y: wp.y - c.y };
      if (!d.x && !d.y) return it;
      const r = rayHit(outlinePolys(it), c, d);
      if (r && Math.hypot(d.x, d.y) <= Math.hypot(r.x - c.x, r.y - c.y) + 4 / cam.z) return it;
      continue;
    }
    if (contains(bbox(it), wp, 4 / cam.z)) return it;
  }
  return null;
}
const editable = it => it && ['text', 'shape', 'table', 'line'].includes(it.type);

// ---------- gestures ----------
const evWorld = e => toWorld(e.clientX, e.clientY);

// While you write with a pen, fingers pan. A quick finger tap selects instead: on something it
// selects that, on empty space it just switches to Select. Touching the pen down goes back.
function fingerPanOrSelect(e, wp) {
  const pan = panGesture(e), x0 = e.clientX, y0 = e.clientY, t0 = Date.now(); let moved = false;
  return {
    ...pan,
    move(ev) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) moved = true; pan.move(ev); },
    up(ev) {
      pan.up(ev);
      if (moved || Date.now() - t0 > 600) return;
      if (TAP_TOOLS.has(tool)) return fingerTapSelect(wp);
      const it = hitItem(wp, 'touch'); if (!it) return;
      if (tool !== 'select' && tool !== 'lasso') autoSelect();
      selection = expandGroups(new Set([it.id])); updateSubbar(); requestRender();
    },
  };
}
function panGesture(e) {
  const s = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }, trail = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
  cv.classList.add('c-grabbing');
  const end = () => cv.classList.remove('c-grabbing');
  return {
    pid: e.pointerId, kind: 'pan', touch: e.pointerType === 'touch',
    move(ev) {
      cam.x = s.cx - (ev.clientX - s.x) / cam.z; cam.y = s.cy - (ev.clientY - s.y) / cam.z; camChanged();
      const t = performance.now(); trail.push({ x: ev.clientX, y: ev.clientY, t }); while (trail.length > 2 && t - trail[0].t > 90) trail.shift();
    },
    up(ev) {
      end();
      if (e.pointerType === 'mouse') return;
      const a = trail[0], b = trail[trail.length - 1], dt = performance.now() - a.t;
      if (dt > 0 && dt < 160 && performance.now() - b.t < 60) startGlide((b.x - a.x) / dt, (b.y - a.y) / dt);
    },
    cancel: end,
  };
}

// ---------- shape recognition ----------
// Draw a line, circle, rectangle, triangle or diamond and keep the pen still for a moment:
// it snaps into a clean shape in the same ink.
function rdp(P, eps) { // Ramer-Douglas-Peucker simplification
  if (P.length < 3) return P.slice();
  const a = P[0], b = P[P.length - 1]; let idx = 0, md = 0;
  for (let i = 1; i < P.length - 1; i++) { const d = distSeg(P[i], a, b); if (d > md) { md = d; idx = i; } }
  if (md <= eps) return [a, b];
  return rdp(P.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(P.slice(idx), eps));
}
function along(poly, step, closed) { // dense points along a polyline so corners stay sharp
  const out = [], V = closed ? poly.concat([poly[0]]) : poly;
  for (let i = 1; i < V.length; i++) {
    const a = V[i - 1], b = V[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 0; k < n; k++) out.push([rd(a.x + (b.x - a.x) * k / n), rd(a.y + (b.y - a.y) * k / n), 0.5]);
  }
  const e = V[V.length - 1]; out.push([rd(e.x), rd(e.y), 0.5]);
  return out;
}
function recognizeShape(raw, closedOK, z) {
  const P = raw.map(p => ({ x: p[0], y: p[1] }));
  if (P.length < 5) return null;
  let L = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  P.forEach((p, i) => { if (i) L += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
  const w = x1 - x0, h = y1 - y0, a = P[0], b = P[P.length - 1], gap = Math.hypot(b.x - a.x, b.y - a.y);
  if (Math.max(w, h) * z < 24) return null; // too small to mean a shape
  const step = 2 / z;
  // straight line (snaps to horizontal / vertical / 45° when close)
  let dev = 0; for (const p of P) dev = Math.max(dev, distSeg(p, a, b));
  if (gap > 0.85 * L && dev < Math.max(0.06 * gap, 3 / z)) {
    let ang = Math.atan2(b.y - a.y, b.x - a.x); const snap = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
    if (Math.abs(ang - snap) < 0.1) ang = snap;
    return { kind: 'line', pts: along([a, { x: a.x + Math.cos(ang) * gap, y: a.y + Math.sin(ang) * gap }], step, false) };
  }
  if (!closedOK || gap > Math.max(0.2 * L, 0.25 * Math.min(w, h) + 4 / z)) return null;
  // polygon? simplify and count corners
  let poly = rdp(P, 0.045 * L);
  if (poly.length > 2 && Math.hypot(poly[0].x - poly[poly.length - 1].x, poly[0].y - poly[poly.length - 1].y) < 0.15 * L) poly = poly.slice(0, -1);
  const fitErr = pg => { let s = 0; for (const p of P) { let m = Infinity; for (let i = 0; i < pg.length; i++) m = Math.min(m, distSeg(p, pg[i], pg[(i + 1) % pg.length])); s += m; } return s / P.length / L; };
  if ((poly.length === 3 || poly.length === 4) && fitErr(poly) < 0.02) {
    if (poly.length === 3) return { kind: 'triangle', pts: along(poly, step, true), corners: poly };
    const axis = poly.every((p, i) => { const q = poly[(i + 1) % 4], t = Math.abs(Math.atan2(q.y - p.y, q.x - p.x)) % (Math.PI / 2); return t < 0.22 || t > Math.PI / 2 - 0.22; });
    if (axis) return { kind: 'rectangle', pts: along([{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }], step, true), box: { x: x0, y: y0, w, h } };
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const diamond = poly.every(p => Math.min(Math.hypot(p.x - cx, p.y - y0), Math.hypot(p.x - x1, p.y - cy), Math.hypot(p.x - cx, p.y - y1), Math.hypot(p.x - x0, p.y - cy)) < 0.15 * Math.max(w, h));
    if (diamond) return { kind: 'diamond', pts: along([{ x: cx, y: y0 }, { x: x1, y: cy }, { x: cx, y: y1 }, { x: x0, y: cy }], step, true), corners: [{ x: cx, y: y0 }, { x: x1, y: cy }, { x: cx, y: y1 }, { x: x0, y: cy }] };
    return { kind: 'quad', pts: along(poly, step, true), corners: poly };
  }
  // ellipse / circle
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let rx = w / 2, ry = h / 2;
  let err = 0; for (const p of P) err += Math.abs(Math.hypot((p.x - cx) / rx, (p.y - cy) / ry) - 1);
  if (err / P.length > 0.13) return null;
  if (Math.abs(w - h) < 0.14 * Math.max(w, h)) rx = ry = (w + h) / 4;
  const n = Math.max(48, Math.ceil(Math.PI * (rx + ry) / step)), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; out.push([rd(cx + rx * Math.cos(t)), rd(cy + ry * Math.sin(t)), 0.5]); }
  return { kind: rx === ry ? 'circle' : 'ellipse', pts: out, box: { x: cx - rx, y: cy - ry, w: 2 * rx, h: 2 * ry } };
}

// Hold still at the end of a wobbly freehand curve (one that isn't a line or shape) and it becomes a smooth curve.
function smoothCurve(raw, z) {
  const P = raw.map(p => ({ x: p[0], y: p[1] }));
  if (P.length < 12) return null;
  let L = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  P.forEach((p, i) => { if (i) L += Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
  const diag = Math.hypot(x1 - x0, y1 - y0);
  if (diag * z < 80 || L > 3.2 * diag) return null; // small or tangled: that's writing, leave it alone
  const step = 2.5 / z, R = [P[0]]; let carry = 0; // even spacing first, so the smoothing is even too
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = Math.hypot(b.x - a.x, b.y - a.y); let t = step - carry;
    while (t <= d) { R.push({ x: a.x + (b.x - a.x) * t / d, y: a.y + (b.y - a.y) * t / d }); t += step; }
    carry = d - (t - step);
  }
  R.push(P[P.length - 1]);
  const n = R.length, win = clamp(Math.round(n / 28), 2, 30); let A = R;
  for (let pass = 0; pass < 3; pass++) { // moving average; the window shrinks near the ends so they stay put
    A = A.map((p, i) => {
      const k = Math.min(win, i, n - 1 - i); if (!k) return p;
      let sx = 0, sy = 0; for (let j = i - k; j <= i + k; j++) { sx += A[j].x; sy += A[j].y; }
      return { x: sx / (2 * k + 1), y: sy / (2 * k + 1) };
    });
  }
  return A.map(p => [rd(p.x), rd(p.y), 0.5]);
}
// map: pointer event -> world point; zs: screen pixels per world unit (main canvas or zoom box)
function strokeGesture(e, hl, map = evWorld, zs = cam.z) {
  const pr = e.pointerType === 'pen' && !hl ? 1 : 0;
  const it = { id: uid(), type: 'stroke', color: hl ? prefs.hlColor : prefs.penColor, size: hl ? prefs.hlSize : prefs.penSize, pts: [] };
  if (hl) it.hl = 1; if (pr) it.pr = 1;
  if (!hl && prefs.penType === 'fountain') it.nib = 1;
  if (!hl && prefs.penType === 'pencil') it.pencil = 1;
  if (!hl && prefs.penType === 'rainbow') it.rainbow = 1;
  const fade = !hl && prefs.penType === 'fade';
  const plain = !hl && !fade && !it.rainbow; // dashes and glow belong to ballpoint, fountain and pencil
  if (fade || (plain && prefs.penGlow)) it.glow = 1;
  if (plain && prefs.penDash) it.dash = prefs.penDash;
  if (fade) fadeWriting = true;
  const minD = 0.75 / zs;
  let last = null, lastP = 0.35, snapped = null, holdT = 0, anchor = { x: e.clientX, y: e.clientY };
  const tryShape = () => {
    if (snapped || fade || !prefs.shapeSnap || it.pts.length < 5) return;
    let r = recognizeShape(it.pts, !hl, zs);
    if (!r && prefs.curveSmooth !== false) { const sm = smoothCurve(it.pts, zs); if (sm) r = { kind: 'curve', pts: sm }; }
    if (!r) return;
    snapped = r;
    if (r.kind === 'line' && !hl) { // a held straight pen line becomes a real line with handles at both ends
      const A = { x: r.pts[0][0], y: r.pts[0][1] }, B = { x: r.pts.at(-1)[0], y: r.pts.at(-1)[1] };
      it.sw = it.size; delete it.pts; delete it.size; delete it.pr; delete it.nib;
      Object.assign(it, { type: 'line', free: 1, a: { x: rd(A.x), y: rd(A.y) }, b: { x: rd(B.x), y: rd(B.y) }, route: 'straight', arrow: 'none', text: '' });
      for (const k of ['a', 'b']) { const pn = pinTarget(it[k], e.pointerType, new Set([it.id])); if (pn) it[k] = makePin(pn.it, pn.p); } // an end drawn onto a curve or edge stays on it
    } else if (!hl && (r.corners || r.box)) { // a held closed shape becomes a shape object: handles, resize, fill, eraser
      const sh = shapeFromSnap(r, it);
      for (const k of Object.keys(it)) delete it[k];
      Object.assign(it, sh);
    } else { it.pts = r.pts; delete it.pr; if (r.kind !== 'curve') delete it.nib; }
    if (navigator.vibrate) navigator.vibrate(12);
    requestRender(); if (zoomOn) renderZoom();
  };
  const arm = () => { clearTimeout(holdT); holdT = setTimeout(tryShape, 550); };
  arm();
  const add = ev => {
    if (snapped) return;
    const w = map(ev);
    const p = ev.pointerType === 'pen' ? (ev.pressure > 0 ? ev.pressure : lastP) : 0.5;
    lastP = p;
    if (last) {
      if (Math.hypot(w.x - last.x, w.y - last.y) < minD) return;
      if (pr) { w.x = last.x + (w.x - last.x) * 0.65; w.y = last.y + (w.y - last.y) * 0.65; }
    }
    last = w; it.pts.push([rd(w.x), rd(w.y), Math.round(p * 100) / 100]);
  };
  beginFastLive();
  add(e); live = it; requestRender();
  return {
    pid: e.pointerId, kind: 'stroke', touch: e.pointerType === 'touch',
    move(ev) {
      if (snapped) return;
      if (Math.hypot(ev.clientX - anchor.x, ev.clientY - anchor.y) > 6) { anchor = { x: ev.clientX, y: ev.clientY }; arm(); }
      const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null;
      for (const ce of (list && list.length ? list : [ev])) add(ce);
      requestRender();
    },
    keep() { return this.up(null); }, // the system cancelled the pointer (iPad palm): keep what was drawn
    up(ev) {
      clearTimeout(holdT);
      if (!snapped && ev) { const w = map(ev); if (last && Math.hypot(w.x - last.x, w.y - last.y) > minD) it.pts.push([rd(w.x), rd(w.y), it.pts[it.pts.length - 1][2]]); }
      live = null; endFastLive();
      if (fade) { addFading(it); return it; } // disappearing ink is never saved
      if (!hl && !snapped && prefs.scribble !== '0' && scribbleOut(it, zs)) return null;
      pushUndo(); items.push(it); byId.set(it.id, it); changed();
      if (snapped) toast(it.type === 'line' ? 'Line — tap it later to move its ends' : it.kind === 'poly' ? 'Shape — select it to drag its corners or resize it' : it.type === 'shape' ? 'Shape — select it to resize it' : snapped.kind === 'curve' ? 'Smoothed curve' : `Snapped to a ${snapped.kind === 'quad' ? 'shape' : snapped.kind}`, 1600);
      return it;
    },
    cancel() { clearTimeout(holdT); live = null; endFastLive(); if (fade) { fadeWriting = false; fadeT = performance.now(); } requestRender(); },
  };
}

// Insert points so no gap between neighbours is longer than `step` (pressure is interpolated).
function densify(P, step) {
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 1; k < n; k++) { const t = k / n; out.push([rd(a[0] + (b[0] - a[0]) * t), rd(a[1] + (b[1] - a[1]) * t), Math.round((a[2] + (b[2] - a[2]) * t) * 100) / 100]); }
    out.push(b);
  }
  return out;
}
const strokeTouched = (it, a, b, tol) => {
  const P = it.pts;
  for (let i = 0; i < P.length; i++) {
    const p = { x: P[i][0], y: P[i][1] };
    if (distSeg(p, a, b) < tol || (i && distSeg(b, { x: P[i - 1][0], y: P[i - 1][1] }, p) < tol)) return true;
  }
  return false;
};
// ---------- pen looks: pencil grain, dashes ----------
const DASH_ICON = d => `<svg viewBox="0 0 24 12" width="22" height="11" aria-hidden="true"><path d="M2 6h20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"${d === 'dot' ? ' stroke-dasharray="0.1 4.6"' : d ? ' stroke-dasharray="5 3.6"' : ''}/></svg>`;
const dashChips = (attr, cur) => [['', 'Solid line'], ['dash', 'Dashed line'], ['dot', 'Dotted line']].map(([v, t]) => chip(DASH_ICON(v), `${attr} data-v="${v}" title="${t}" aria-label="${t}"`, cur === v)).join('');
const dashFor = (d, w) => d === 'dot' ? [0.01, w * 2.2 + 2] : [w * 3 + 5, w * 2 + 4];
const grainCache = new Map();
function pencilPaint(c, col) { // a grainy pattern in the ink colour, about one device pixel per grain
  let g = grainCache.get(col);
  if (!g) {
    g = document.createElement('canvas'); g.width = g.height = 48;
    const x = g.getContext('2d'); x.fillStyle = col;
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 48 * 48; i++) if (rnd() < 0.74) { x.globalAlpha = 0.45 + rnd() * 0.55; x.fillRect(i % 48, (i / 48) | 0, 1, 1); }
    grainCache.set(col, g);
  }
  const p = c.createPattern(g, 'repeat'), m = c.getTransform(), k = 1.4 / (Math.abs(m.a) || 1);
  if (p.setTransform) p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
  return p;
}

// ---------- disappearing ink ----------
// The "Fading" pen, for presenting: ink that's never saved and fades away a moment after you stop writing.
const FADE_OUT = 500, fadeSecs = () => (+prefs.fadeTime === 1 ? 1 : 3); // Pen · Fading → Fades after: 1 s or 3 s
function addFading(it) { fading.push(it); fadeWriting = false; fadeT = performance.now(); requestRender(); }
function drawFading(c) {
  if (!fading.length) return;
  const age = fadeWriting ? 0 : performance.now() - fadeT - fadeSecs() * 1000;
  if (age >= FADE_OUT) { fading = []; return; }
  c.save(); c.globalAlpha = age <= 0 ? 1 : 1 - age / FADE_OUT;
  for (const it of fading) drawStroke(c, it);
  c.restore();
  requestRender(); // keep fading
}

// ---------- laser pointer ----------
// A glowing dot with a short trail for presenting. Nothing is drawn on the board or saved.
const LASER_TRAIL = 450, LASER_COLORS = { red: '#ff2d2d', green: '#22d36b', blue: '#3b82ff' };
let laser = [], laserDown = false;
const laserCol = () => LASER_COLORS[prefs.laserColor] || LASER_COLORS.red;
function laserGesture(e) {
  const add = ev => { laser.push({ x: ev.clientX, y: ev.clientY, t: performance.now() }); };
  laserDown = true; beginFastLive(); add(e); requestRender();
  return {
    pid: e.pointerId, kind: 'laser', touch: e.pointerType === 'touch',
    move(ev) { const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null; for (const ce of (list && list.length ? list : [ev])) add(ce); requestRender(); },
    up() { laserDown = false; endFastLive(); requestRender(); return null; },
    cancel() { laserDown = false; endFastLive(); requestRender(); },
  };
}
function drawLaser(c) {
  const now = performance.now(), col = laserCol();
  laser = laser.filter(p => now - p.t < LASER_TRAIL);
  const hover = tool === 'laser' && !laserDown && hoverPos && hoverPos.type !== 'touch' ? hoverPos : null;
  if (!laser.length && !hover) return;
  c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = 'butt'; c.lineJoin = 'round';
  c.shadowColor = col; c.shadowBlur = 14; c.strokeStyle = col;
  for (let i = 1; i < laser.length; i++) { // the trail thins and fades toward its tail
    const f = 1 - (now - laser[i].t) / LASER_TRAIL;
    c.globalAlpha = Math.max(0, f); c.lineWidth = 2 + 5 * f;
    c.beginPath(); c.moveTo(laser[i - 1].x, laser[i - 1].y); c.lineTo(laser[i].x, laser[i].y); c.stroke();
  }
  const head = laserDown && laser.length ? laser[laser.length - 1] : hover;
  if (head) {
    c.globalAlpha = 1; c.fillStyle = col; c.beginPath(); c.arc(head.x, head.y, 7, 0, Math.PI * 2); c.fill();
    c.shadowBlur = 0; c.fillStyle = '#fff'; c.globalAlpha = 0.85; c.beginPath(); c.arc(head.x, head.y, 2.6, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  if (laser.length) requestRender(); // keep fading
}

// ---------- scribble to erase ----------
// Scratch back and forth over ink to delete it, as in Samsung Notes and xnotes.
function isScribble(P, zs) {
  if (P.length < 12) return false;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, len = 0;
  for (let i = 0; i < P.length; i++) {
    const [x, y] = P[i]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    if (i) len += Math.hypot(x - P[i - 1][0], y - P[i - 1][1]);
  }
  const ext = Math.max(x1 - x0, y1 - y0), k = x1 - x0 >= y1 - y0 ? 0 : 1;
  if (ext * zs < 24) return false;
  const jitter = Math.max(ext * 0.18, 4 / zs);
  let dir = 0, ref = P[0][k], turns = 0;
  for (const p of P) { // count direction reversals along the long side, ignoring small wobbles
    const v = p[k];
    if (!dir) { if (Math.abs(v - ref) >= jitter) { dir = Math.sign(v - ref); ref = v; } }
    else if (dir > 0) { if (v > ref) ref = v; else if (ref - v >= jitter) { turns++; dir = -1; ref = v; } }
    else { if (v < ref) ref = v; else if (v - ref >= jitter) { turns++; dir = 1; ref = v; } }
  }
  return turns >= 4 && len >= ext * 4;
}
function scribbleOut(s, zs) {
  if (!isScribble(s.pts, zs)) return false;
  const sb = strokeGeom(s).bb, pad = 6 / zs, box = { x: sb.x - pad, y: sb.y - pad, w: sb.w + 2 * pad, h: sb.h + 2 * pad };
  const covered = b => { // share of b inside the scribble's box
    const w = Math.min(b.x + b.w, box.x + box.w) - Math.max(b.x, box.x), h = Math.min(b.y + b.h, box.y + box.h) - Math.max(b.y, box.y);
    return w <= 0 || h <= 0 ? 0 : (Math.max(w, 1) * Math.max(h, 1)) / (Math.max(b.w, 1) * Math.max(b.h, 1));
  };
  const touched = it => {
    const tol = (it.size + s.size) / 2 + 2 / zs;
    for (let i = 1; i < s.pts.length; i++) {
      if (strokeTouched(it, { x: s.pts[i - 1][0], y: s.pts[i - 1][1] }, { x: s.pts[i][0], y: s.pts[i][1] }, tol)) return true;
    }
    return false;
  };
  const del = new Set(items.filter(it => (it.type === 'stroke' || it.type === 'line') && !it.locked && visible(it)
    && covered(bbox(it)) >= 0.5 && (it.type !== 'stroke' || touched(it))).map(it => it.id));
  if (!del.size) return false;
  pushUndo(); dropItems(del); changed(); requestRender();
  toast('Scribbled out — Undo brings it back', 1400);
  return true;
}

// ---------- tape ----------
// A strip you tap to peel back and tap again to cover: for testing yourself. Picked from the ⋯ menu.
const TAPE_TAP = new Set(['pen', 'highlighter', 'tape', 'hand', 'text', 'sticky', 'shape', 'connector', 'arrow']);
function tapeAt(wp) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.type !== 'shape' || it.kind !== 'tape' || !visible(it)) continue;
    let p = wp;
    if (it.ang) { // into the tape's own (unrotated) frame
      const cx = it.x + it.w / 2, cy = it.y + it.h / 2, a = -it.ang * Math.PI / 180, dx = wp.x - cx, dy = wp.y - cy;
      p = { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
    }
    if (p.x >= it.x && p.x <= it.x + it.w && p.y >= it.y && p.y <= it.y + it.h) return it;
  }
  return null;
}
function tapeTapGesture(e, tp) {
  const x0 = e.clientX, y0 = e.clientY; let sub = null;
  return {
    pid: e.pointerId, kind: 'tape', touch: e.pointerType === 'touch',
    move(ev) {
      if (!sub && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) sub = ev.pointerType === 'touch' ? panGesture(e) : {}; // a finger drag still pans
      if (sub && sub.move) sub.move(ev);
    },
    up(ev) {
      if (sub) return sub.up ? sub.up(ev) : undefined;
      if (tp.open) delete tp.open; else tp.open = 1;
      if (navigator.vibrate) navigator.vibrate(8);
      markDirty(); requestRender();
    },
    cancel() { if (sub && sub.cancel) sub.cancel(); },
  };
}

// ---------- mirror ----------
// Flip the selection left-right or upside down, as one block around its centre.
function mirrorSel(horiz) {
  const sel = selItems(); if (!sel.length) return;
  pushUndo();
  const B = unionBBox(sel), cx = B.x + B.w / 2, cy = B.y + B.h / 2, mx = x => rd(2 * cx - x), my = y => rd(2 * cy - y);
  for (const it of sel) {
    if (it.type === 'stroke') it.pts = it.pts.map(p => horiz ? [mx(p[0]), p[1], p[2]] : [p[0], my(p[1]), p[2]]);
    else if (it.type === 'line') { for (const k of ['a', 'b']) if (it[k].x != null && !it[k].id) it[k] = horiz ? { x: mx(it[k].x), y: it[k].y } : { x: it[k].x, y: my(it[k].y) }; }
    else if (it.w != null) {
      if (horiz) it.x = rd(2 * cx - it.x - it.w); else it.y = rd(2 * cy - it.y - it.h);
      if (it.ang) it.ang = (360 - it.ang) % 360;
      if (it.type === 'shape' || it.type === 'image') { const k = horiz ? 'fx' : 'fy'; if (it[k]) delete it[k]; else it[k] = 1; } // text stays readable
    }
  }
  index(); changed();
}
function withFlip(c, it, draw) { // draw a shape outline or picture mirrored about its own centre
  if (!it.fx && !it.fy) return draw();
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
  c.save(); c.translate(cx, cy); c.scale(it.fx ? -1 : 1, it.fy ? -1 : 1); c.translate(-cx, -cy);
  try { return draw(); } finally { c.restore(); }
}

// ---------- page panel: thumbnails beside the page while you write ----------
let ppTimer = 0;
const pagePanelOn = () => !!prefs.pagePanel && !!pageGeom();
function renderPagePanel() {
  const el = $('#pagePanel'), on = pagePanelOn(); el.hidden = !on; if (!on) return;
  const G = pageGeom(), d = Math.min(2, devicePixelRatio || 1), list = $('#ppList');
  list.innerHTML = '';
  for (let i = 0; i < G.count; i++) {
    const b = document.createElement('button'); b.dataset.pp = i; b.setAttribute('aria-label', `Go to page ${i + 1}`);
    b.appendChild(pageCanvas(i, G, 84, d));
    const n = document.createElement('div'); n.className = 'pp-n'; n.textContent = i + 1;
    list.append(b, n);
  }
  markPagePanel();
}
function markPagePanel() {
  if ($('#pagePanel').hidden) return;
  const G = pageGeom(); if (!G) return;
  const cur = pageOf(G, viewCenter().y);
  $$('#ppList button').forEach(b => b.classList.toggle('on', +b.dataset.pp === cur));
}
function queuePagePanel() { if (!prefs.pagePanel) return; clearTimeout(ppTimer); ppTimer = setTimeout(renderPagePanel, 700); }
$('#ppList').addEventListener('click', e => { const b = e.target.closest('[data-pp]'); if (b) goPage(+b.dataset.pp); });
$('#ppClose').addEventListener('click', () => { prefs.pagePanel = false; savePrefs(); renderPagePanel(); syncMenu(); });

// ---------- search inside notes ----------
// Typed text only: text boxes, sticky notes and shapes, connector labels and table cells.
function noteTexts(list) {
  const out = [];
  for (const it of list || []) {
    if (typeof it.text === 'string' && it.text) out.push(it.text);
    if (it.type === 'table' && Array.isArray(it.cells)) for (const row of it.cells) for (const c of row || []) if (c) out.push(String(c));
  }
  return out;
}
function findText(list, q) { // a short snippet around the first match, or ''
  for (const t of noteTexts(list)) {
    const i = t.toLowerCase().indexOf(q); if (i < 0) continue;
    const a = Math.max(0, i - 24), s = t.slice(a, i + q.length + 40).replace(/\s+/g, ' ').trim();
    return (a ? '…' : '') + s + (i + q.length + 40 < t.length ? '…' : '');
  }
  return '';
}

// Does an eraser stroke from a to b (radius rad) touch this shape's outline (or its fill) or this connector?
function eraserTouches(it, a, b, rad) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(rad / 2, 0.5)));
  const at = k => ({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n });
  if (it.type === 'line') {
    const P = linePts(it), tol = rad + (it.sw || 2) / 2;
    for (let k = 0; k <= n; k++) { const q = at(k); for (let i = 1; i < P.length; i++) if (distSeg(q, P[i - 1], P[i]) < tol) return true; }
    return false;
  }
  const g = shapeGeom(it);
  mctx.save(); mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.lineWidth = 2 * rad + (it.sw || 2);
  try {
    for (let k = 0; k <= n; k++) {
      let q = toLocal(it, at(k));
      if (it.fx) q = { x: 2 * (it.x + it.w / 2) - q.x, y: q.y };
      if (it.fy) q = { x: q.x, y: 2 * (it.y + it.h / 2) - q.y };
      if (mctx.isPointInStroke(g.p, q.x, q.y) || mctx.isPointInPath(g.p, q.x, q.y)) return true; // the outline or anywhere inside
    }
  } finally { mctx.restore(); }
  return false;
}
// Records a shape's outline as polylines (it has the Path2D calls shapeGeom uses), so a shape can become ink.
class OutlineRec {
  constructor() { this.runs = []; this.cur = null; this.x = 0; this.y = 0; this.sx = 0; this.sy = 0; }
  moveTo(x, y) { this.cur = [[x, y]]; this.runs.push(this.cur); this.x = this.sx = x; this.y = this.sy = y; }
  lineTo(x, y) { if (!this.cur) return this.moveTo(x, y); this.cur.push([x, y]); this.x = x; this.y = y; }
  closePath() { if (this.cur) this.lineTo(this.sx, this.sy); this.cur = null; }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  curve(f, n = 16) { const x0 = this.x, y0 = this.y; for (let i = 1; i <= n; i++) { const [x, y] = f(i / n, x0, y0); this.lineTo(x, y); } }
  quadraticCurveTo(cx, cy, x, y) { this.curve((t, x0, y0) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y]); }
  bezierCurveTo(a, b, c, d, x, y) { this.curve((t, x0, y0) => { const u = 1 - t; return [u ** 3 * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * x, u ** 3 * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * y]; }); }
  ellipse(cx, cy, rx, ry, rot, a0, a1, ccw) {
    let d = a1 - a0; if (ccw && d > 0) d -= 2 * Math.PI; if (!ccw && d < 0) d += 2 * Math.PI;
    const n = Math.max(8, Math.ceil(Math.abs(d) / (Math.PI / 24))), pt = a => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    const [x0, y0] = pt(a0); if (this.cur) this.lineTo(x0, y0); else this.moveTo(x0, y0);
    for (let i = 1; i <= n; i++) this.lineTo(...pt(a0 + d * i / n));
  }
  arcTo(x1, y1, x2, y2, r) { // the rounded corner between the two tangent lines
    const x0 = this.x, y0 = this.y, a = Math.atan2(y0 - y1, x0 - x1), b = Math.atan2(y2 - y1, x2 - x1);
    let half = (b - a) / 2; while (half > Math.PI / 2) half -= Math.PI; while (half < -Math.PI / 2) half += Math.PI;
    const t = Math.abs(Math.tan(half)); if (!r || t < 1e-6) return this.lineTo(x1, y1);
    const dt = r / t, bis = a + half, dc = r / Math.abs(Math.sin(half));
    const cx = x1 + dc * Math.cos(bis), cy = y1 + dc * Math.sin(bis);
    const sa = Math.atan2(y1 + dt * Math.sin(a) - cy, x1 + dt * Math.cos(a) - cx), ea = Math.atan2(y1 + dt * Math.sin(b) - cy, x1 + dt * Math.cos(b) - cx);
    let d = ea - sa; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    this.lineTo(x1 + dt * Math.cos(a), y1 + dt * Math.sin(a));
    for (let i = 1; i <= 8; i++) this.lineTo(cx + r * Math.cos(sa + d * i / 8), cy + r * Math.sin(sa + d * i / 8));
  }
}
// a shape as pen strokes (its outline in its colour and thickness), plus its words as a text box
function shapeToInk(it) {
  const g = shapeGeom(it, OutlineRec), cx = it.x + it.w / 2, cy = it.y + it.h / 2;
  const a = (it.ang || 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), fx = it.fx ? -1 : 1, fy = it.fy ? -1 : 1;
  const map = ([x, y]) => { const dx = (x - cx) * fx, dy = (y - cy) * fy; return [rd(cx + dx * co - dy * si), rd(cy + dx * si + dy * co), 0.5]; };
  const runs = g.p.runs.concat(g.extra ? g.extra.runs : []).filter(r => r.length > 1);
  const out = runs.map(r => ({ id: uid(), type: 'stroke', pts: densify(r.map(map), 2), color: it.color || INK[0], size: it.sw || 2, ...(it.layer ? { layer: it.layer } : {}), ...(it.dash ? { dash: it.dash === 1 ? 'dash' : it.dash } : {}) }));
  if (it.text) { const t = shapeText(it); out.push({ id: uid(), type: 'text', x: rd(t.x), y: rd(t.y), w: rd(t.w), auto: 0, text: it.text, fs: t.fs, color: it.color || INK[0], ...(it.ff ? { ff: it.ff } : {}), ...(it.layer ? { layer: it.layer } : {}) }); }
  return out;
}
const sweepBox = (a, b, rad) => ({ x: Math.min(a.x, b.x) - rad, y: Math.min(a.y, b.y) - rad, w: Math.abs(a.x - b.x) + 2 * rad, h: Math.abs(a.y - b.y) + 2 * rad });
function eraseGesture(e, map = evWorld, zs = cam.z) {
  let pushed = false, last = map(e);
  // Partial mode: cut away only the ink under the eraser; what's left becomes separate strokes.
  const erasePartial = (a, b) => {
    const rad = prefs.eraserSize / 2 / zs;
    const box = sweepBox(a, b, rad);
    let any = false; const out = [];
    for (const it of items) {
      if (it.type !== 'stroke' || it.locked || !inter(strokeGeom(it).bb, box)) { out.push(it); continue; }
      const tol = rad + it.size * (it.nib ? 0.8 : it.pr ? 0.6 : 0.5);
      if (!strokeTouched(it, a, b, tol)) { out.push(it); continue; }
      const P = densify(it.pts, Math.max(rad / 3, 0.4));
      let run = [];
      const flush = () => { if (run.length >= 2) out.push({ ...it, id: uid(), pts: run }); run = []; };
      for (const p of P) { if (distSeg({ x: p[0], y: p[1] }, a, b) >= tol) run.push(p); else flush(); }
      flush(); any = true;
    }
    if (any) { if (!pushed) { pushUndo(); pushed = true; } items = out; index(); markDirty(); }
  };
  const eraseObjects = (a, b) => { // connectors (and shapes, unless partial) go as a whole when the eraser touches them
    const rad = prefs.eraserSize / 2 / zs, del = new Set(), cut = new Map(), partial = prefs.eraserMode === 'partial';
    const box = sweepBox(a, b, rad);
    for (const it of items) {
      if ((it.type !== 'shape' && it.type !== 'line') || it.locked || !visible(it) || !inter(bbox(it), box)) continue;
      if (!eraserTouches(it, a, b, rad)) continue;
      if (partial && it.type === 'shape' && it.kind !== 'sticky' && it.kind !== 'tape') cut.set(it.id, shapeToInk(it)); // becomes ink, then gets cut below
      else del.add(it.id);
    }
    if (!del.size && !cut.size) return;
    if (!pushed) { pushUndo(); pushed = true; }
    if (cut.size) { for (const it of items) if (it.type === 'line' && !cut.has(it.id)) freeEnds(it, it, id => cut.has(id)); items = items.flatMap(it => cut.get(it.id) || [it]); index(); }
    if (del.size) dropItems(del);
    markDirty();
  };
  const erase = (a, b) => {
    eraseObjects(a, b);
    if (prefs.eraserMode === 'partial') return erasePartial(a, b);
    const rad = prefs.eraserSize / 2 / zs;
    const box = sweepBox(a, b, rad);
    const hit = new Set();
    for (const it of items) {
      if (it.type !== 'stroke') continue;
      if (!inter(strokeGeom(it).bb, box)) continue;
      const tol = rad + it.size / 2, P = it.pts;
      for (let i = 0; i < P.length; i++) {
        const p = { x: P[i][0], y: P[i][1] };
        if (distSeg(p, a, b) < tol || (i && distSeg(b, { x: P[i - 1][0], y: P[i - 1][1] }, p) < tol)) { hit.add(it); break; }
      }
    }
    if (hit.size) {
      if (!pushed) { pushUndo(); pushed = true; }
      items = items.filter(i => !hit.has(i)); index(); markDirty();
    }
  };
  erase(last, last);
  requestRender();
  return {
    pid: e.pointerId, kind: 'erase', touch: e.pointerType === 'touch',
    move(ev) { const w = map(ev); erase(last, w); last = w; requestRender(); },
    up() { if (pushed) changed(); }, cancel() {},
  };
}

function moveGesture(e, onTap) {
  const ids = [...selection], f0 = getFrame() && { ...getFrame() };
  const orig = new Map(ids.map(id => [id, clone(byId.get(id))])), keep = new Map(ids.map(id => [id, clone(byId.get(id))]));
  const s = { x: e.clientX, y: e.clientY }; let moved = false;
  const anchor = orig.get(ids.find(id => orig.get(id).x !== undefined));
  return {
    pid: e.pointerId, kind: 'move', touch: e.pointerType === 'touch',
    move(ev) {
      if (!moved && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 4) return;
      if (!moved) {
        pushUndo(); moved = true;
        for (const id of ids) { // a line moved without what it's pinned to lets go of it
          const it = byId.get(id); if (!it || it.type !== 'line') continue;
          const P = linePts(it), o = orig.get(id);
          if (it.a.id && (it.a.u != null || it.a.t != null) && !selection.has(it.a.id)) o.a = { x: rd(P[0].x), y: rd(P[0].y) };
          if (it.b.id && (it.b.u != null || it.b.t != null) && !selection.has(it.b.id)) o.b = { x: rd(P[P.length - 1].x), y: rd(P[P.length - 1].y) };
        }
      }
      let dx = (ev.clientX - s.x) / cam.z, dy = (ev.clientY - s.y) / cam.z;
      if (prefs.snap && anchor) { dx = snapV(anchor.x + dx) - anchor.x; dy = snapV(anchor.y + dy) - anchor.y; }
      for (const id of ids) { const it = byId.get(id); if (it) translateFrom(it, orig.get(id), dx, dy); }
      if (f0) frame = { ...f0, cx: f0.cx + dx, cy: f0.cy + dy };
      requestRender();
    },
    up() { if (moved) keepFrame(frame, changed); else if (onTap) onTap(); else requestRender(); },
    cancel() { for (const id of ids) { const it = byId.get(id); if (it) Object.assign(it, keep.get(id)); } if (moved) undoStack.pop(); requestRender(); },
  };
}

// Rotate the selection as one block around the frame centre. Snaps to 0/90/180/270°; Shift = 15° steps.
function rotateFrom(it, o, cx, cy, deg) {
  const a = deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  const rot = (x, y) => [rd(cx + (x - cx) * cs - (y - cy) * sn), rd(cy + (x - cx) * sn + (y - cy) * cs)];
  if (it.type === 'stroke') it.pts = o.pts.map(p => [...rot(p[0], p[1]), p[2]]);
  else if (it.type === 'line') {
    it.a = o.a.id ? o.a : (([x, y]) => ({ x, y }))(rot(o.a.x, o.a.y));
    it.b = o.b.id ? o.b : (([x, y]) => ({ x, y }))(rot(o.b.x, o.b.y));
  } else {
    const L = localBox(o), ocx = L.x + L.w / 2, ocy = L.y + L.h / 2, [nx, ny] = rot(ocx, ocy);
    it.x = rd(o.x + nx - ocx); it.y = rd(o.y + ny - ocy);
    let ang = (((o.ang || 0) + deg) % 360 + 540) % 360 - 180;
    ang = Math.round(ang * 10) / 10; if (Math.abs(ang) < 0.05) delete it.ang; else it.ang = ang;
  }
}
const normAng = d => ((d % 360) + 540) % 360 - 180;
function rotateGesture(e) {
  const sel = selItems(), f0 = { ...getFrame() }, cx = f0.cx, cy = f0.cy;
  const orig = new Map(sel.map(it => [it.id, clone(it)]));
  const ang = ev => { const w = evWorld(ev); return Math.atan2(w.y - cy, w.x - cx) * 180 / Math.PI; };
  const a0 = ang(e); let moved = false;
  const g = {
    pid: e.pointerId, kind: 'rotate', touch: e.pointerType === 'touch', label: null,
    move(ev) {
      let abs = f0.a + normAng(ang(ev) - a0); // the frame's new angle
      if (ev.shiftKey) abs = Math.round(abs / 15) * 15;
      else { const sn = Math.round(abs / 90) * 90; if (Math.abs(abs - sn) < 5) abs = sn; }
      const d = normAng(abs - f0.a);
      if (!moved && Math.abs(d) < 0.5) return;
      if (!moved) { pushUndo(); moved = true; }
      for (const it of sel) rotateFrom(it, orig.get(it.id), cx, cy, d);
      frame = { ...f0, a: normAng(abs) };
      g.label = { x: ev.clientX, y: ev.clientY, text: `${Math.round(normAng(abs))}°` };
      requestRender();
    },
    up() { g.label = null; if (moved) keepFrame(frame, changed); else requestRender(); },
    cancel() { for (const it of sel) Object.assign(it, orig.get(it.id)); if (moved) undoStack.pop(); g.label = null; frame = null; requestRender(); },
  };
  return g;
}

// Scale every item by k around point P (uniform, so it works at any angle).
function scaleAbout(it, o, P, k) {
  const sp = (x, y) => [rd(P.x + (x - P.x) * k), rd(P.y + (y - P.y) * k)];
  if (it.type === 'stroke') { it.pts = o.pts.map(p => [...sp(p[0], p[1]), p[2]]); it.size = rd(Math.max(0.3, o.size * k)); return; }
  if (it.type === 'line') {
    it.a = o.a.id ? o.a : (([x, y]) => ({ x, y }))(sp(o.a.x, o.a.y));
    it.b = o.b.id ? o.b : (([x, y]) => ({ x, y }))(sp(o.b.x, o.b.y));
    return;
  }
  const L0 = localBox(o), [ncx, ncy] = sp(L0.x + L0.w / 2, L0.y + L0.h / 2);
  if (it.type === 'image' || it.type === 'shape') { it.w = rd(Math.max(4, o.w * k)); it.h = rd(Math.max(4, o.h * k)); }
  if (it.type === 'shape' && o.fs) it.fs = rd(Math.max(4, o.fs * k));
  if (it.type === 'text') { it.fs = rd(Math.max(4, o.fs * k)); if (!o.auto) it.w = rd(Math.max(20, o.w * k)); }
  if (it.type === 'table') { it.fs = rd(Math.max(4, o.fs * k)); it.cols = o.cols.map(c => rd(Math.max(12, c * k))); }
  const L1 = localBox(it);
  it.x = rd(ncx - L1.w / 2); it.y = rd(ncy - L1.h / 2);
}
// Corner drag on the frame. A single shape stretches along its own axes (Shift keeps proportions);
// everything else - groups, pictures, ink, rotated text - scales as one block from the opposite corner.
function frameResizeGesture(e, hi) {
  const sel = selItems(), f0 = { ...getFrame() }, C = frameCorners(f0);
  const fixed = C[(hi + 2) % 4], a = f0.a * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  const toL = p => ({ x: (p.x - fixed.x) * cs + (p.y - fixed.y) * sn, y: -(p.x - fixed.x) * sn + (p.y - fixed.y) * cs });
  const d0 = toL(C[hi]), sx = Math.sign(d0.x) || 1, sy = Math.sign(d0.y) || 1;
  const stretch = sel.length === 1 && sel[0].type === 'shape';
  const orig = new Map(sel.map(it => [it.id, clone(it)]));
  let moved = false;
  return {
    pid: e.pointerId, kind: 'resize', touch: e.pointerType === 'touch',
    move(ev) {
      if (!moved) { pushUndo(); moved = true; }
      const v = toL(evWorld(ev));
      if (stretch) {
        let nw = Math.max(10, v.x * sx), nh = Math.max(10, v.y * sy);
        if (ev.shiftKey) { const k = Math.max(nw / f0.w, nh / f0.h); nw = f0.w * k; nh = f0.h * k; }
        const lx = sx * nw / 2, ly = sy * nh / 2, cx = fixed.x + lx * cs - ly * sn, cy = fixed.y + lx * sn + ly * cs;
        const it = sel[0]; it.w = rd(nw); it.h = rd(nh); it.x = rd(cx - nw / 2); it.y = rd(cy - nh / 2);
        frame = { ...f0, cx, cy, w: nw, h: nh };
      } else {
        const k = Math.max(0.03, (v.x * d0.x + v.y * d0.y) / (d0.x * d0.x + d0.y * d0.y));
        for (const it of sel) scaleAbout(it, orig.get(it.id), fixed, k);
        frame = { ...f0, cx: fixed.x + (f0.cx - fixed.x) * k, cy: fixed.y + (f0.cy - fixed.y) * k, w: f0.w * k, h: f0.h * k };
      }
      requestRender();
    },
    up() { if (moved) keepFrame(frame, changed); },
    cancel() { for (const it of sel) Object.assign(it, orig.get(it.id)); if (moved) undoStack.pop(); frame = null; requestRender(); },
  };
}
// Which resize to use: a single upright text box / table keeps the old behaviour (drag to change the
// wrapping width / column widths); everything else goes through the frame.
function pickResize(e, hi) {
  const sel = selItems(), f = getFrame();
  if (sel.length === 1 && !f.a && (sel[0].type === 'text' || sel[0].type === 'table')) return resizeGesture(e, hi);
  return frameResizeGesture(e, hi);
}

function resizeGesture(e, hi) {
  const sel = selItems(), B = selBBox();
  const single = sel.length === 1;
  const keepAspect = single && sel[0].type === 'image';
  const textOnly = single && (sel[0].type === 'text' || sel[0].type === 'table');
  const orig = new Map(sel.map(it => [it.id, { o: clone(it), ob: bbox(it) }]));
  const fixed = [{ x: B.x + B.w, y: B.y + B.h }, { x: B.x, y: B.y + B.h }, { x: B.x, y: B.y }, { x: B.x + B.w, y: B.y }][hi];
  let moved = false;
  return {
    pid: e.pointerId, kind: 'resize', touch: e.pointerType === 'touch',
    move(ev) {
      if (!moved) { pushUndo(); moved = true; }
      const w = evWorld(ev);
      const min = 10;
      let nw = Math.max(min, Math.abs(w.x - fixed.x)), nh = Math.max(min, Math.abs(w.y - fixed.y));
      if (keepAspect || (ev.shiftKey && !textOnly)) { const s = Math.max(nw / B.w, nh / B.h); nw = B.w * s; nh = B.h * s; }
      if (textOnly) nh = B.h;
      const left = hi === 1 || hi === 2 ? fixed.x : fixed.x - nw;
      const top = textOnly ? B.y : (hi === 2 || hi === 3 ? fixed.y : fixed.y - nh);
      const N = { x: left, y: top, w: nw, h: nh };
      for (const it of sel) { const r = orig.get(it.id); scaleFrom(it, r.o, r.ob, B, N, single); }
      requestRender();
    },
    up() { if (moved) changed(); },
    cancel() { for (const it of sel) Object.assign(it, orig.get(it.id).o); if (moved) undoStack.pop(); requestRender(); },
  };
}

function marqueeGesture(e, wp, additive) {
  marquee = { x0: wp.x, y0: wp.y, x1: wp.x, y1: wp.y };
  const base = additive ? new Set(selection) : new Set();
  return {
    pid: e.pointerId, kind: 'marquee', touch: e.pointerType === 'touch',
    move(ev) { const w = evWorld(ev); marquee.x1 = w.x; marquee.y1 = w.y; requestRender(); },
    up() {
      const r = { x: Math.min(marquee.x0, marquee.x1), y: Math.min(marquee.y0, marquee.y1), w: Math.abs(marquee.x1 - marquee.x0), h: Math.abs(marquee.y1 - marquee.y0) };
      marquee = null;
      if (r.w * cam.z > 4 || r.h * cam.z > 4) {
        selection = new Set(base);
        for (const it of items) if (!it.locked && visible(it) && inter(bbox(it), r)) selection.add(it.id);
        selection = expandGroups(selection);
      }
      updateSubbar(); requestRender();
    },
    cancel() { marquee = null; requestRender(); },
  };
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
let lasso = null; // world-space polygon being drawn
function lassoGesture(e, wp, additive) {
  lasso = [[wp.x, wp.y]];
  const base = additive ? new Set(selection) : new Set();
  return {
    pid: e.pointerId, kind: 'lasso', touch: e.pointerType === 'touch',
    move(ev) {
      const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null;
      for (const ce of (list && list.length ? list : [ev])) { const w = evWorld(ce), l = lasso[lasso.length - 1]; if (Math.hypot(w.x - l[0], w.y - l[1]) * cam.z > 3) lasso.push([w.x, w.y]); }
      requestRender();
    },
    up() {
      const poly = lasso; lasso = null;
      selection = new Set(base);
      if (poly.length > 2) for (const it of items) {
        if (it.locked || !visible(it)) continue;
        if (it.type === 'stroke') { // most of the stroke inside the loop
          const P = it.pts, step = Math.max(1, Math.floor(P.length / 40)); let a = 0, n = 0;
          for (let i = 0; i < P.length; i += step) { n++; if (pointInPoly(P[i][0], P[i][1], poly)) a++; }
          if (a / n >= 0.5) selection.add(it.id);
        } else if (it.type === 'line') {
          const P = linePts(it), m = polyMid(P);
          if (pointInPoly(m.x, m.y, poly)) selection.add(it.id);
        } else { const b = bbox(it); if (pointInPoly(b.x + b.w / 2, b.y + b.h / 2, poly)) selection.add(it.id); }
      }
      selection = expandGroups(selection);
      updateSubbar(); requestRender();
    },
    cancel() { lasso = null; requestRender(); },
  };
}
function lassoToolDown(e, wp) {
  // with something selected, drag inside the selection (or its handles) to move / resize it
  if (selection.size) {
    const sp = { x: e.clientX, y: e.clientY };
    if (hitRotate(sp, e.pointerType)) return rotateGesture(e);
    const h = hitHandle(sp, e.pointerType); if (h != null) return pickResize(e, h);
    const f = getFrame();
    if (f && inFrame(f, wp, 6 / cam.z)) return moveGesture(e);
  }
  if (!e.shiftKey && selection.size) { selection.clear(); updateSubbar(); }
  return lassoGesture(e, wp, e.shiftKey);
}

function selectGesture(e, wp) {
  const sp = { x: e.clientX, y: e.clientY };
  const q = hitQuick(sp, e.pointerType); if (q) return quickGesture(e, q);
  const end = hitEnd(sp, e.pointerType); if (end) return endpointGesture(e, end);
  const corner = hitCorner(sp, e.pointerType); if (corner) return cornerGesture(e, corner);
  if (hitRotate(sp, e.pointerType)) return rotateGesture(e);
  const h = hitHandle(sp, e.pointerType); if (h != null) return pickResize(e, h);
  // dragging inside a multi-item selection moves the whole group, even between the items
  const f = selection.size > 1 && getFrame();
  if (f && inFrame(f, wp) && !e.shiftKey) {
    lastEmptyTap = null;
    return moveGesture(e, () => { // a plain tap inside the group picks just that item
      const hit = hitItem(wp, e.pointerType);
      if (hit) { selection = new Set([hit.id]); lastTap = { id: hit.id, t: Date.now(), x: sp.x, y: sp.y }; updateSubbar(); }
      requestRender();
    });
  }
  const it = hitItem(wp, e.pointerType);
  const now = Date.now();
  if (it) {
    lastEmptyTap = null;
    if (lastTap && lastTap.id === it.id && now - lastTap.t < 420 && Math.hypot(sp.x - lastTap.x, sp.y - lastTap.y) < 24) {
      lastTap = null;
      if (editable(it)) { selection = new Set([it.id]); startEdit(it, wp); return null; }
    }
    lastTap = { id: it.id, t: now, x: sp.x, y: sp.y };
    const grp = expandGroups(new Set([it.id]));
    if (e.shiftKey) { const on = selection.has(it.id); for (const id of grp) on ? selection.delete(id) : selection.add(id); updateSubbar(); requestRender(); return null; }
    if (!selection.has(it.id)) { selection = grp; updateSubbar(); }
    requestRender();
    return moveGesture(e);
  }
  lastTap = null;
  if (tempFrom && !e.shiftKey && !(e.pointerType === 'touch' && TAP_TOOLS.has(tempFrom))) { setTool(tempFrom); return null; }
  if (lastEmptyTap && now - lastEmptyTap.t < 420 && Math.hypot(sp.x - lastEmptyTap.x, sp.y - lastEmptyTap.y) < 24) {
    lastEmptyTap = null; createText(wp); return null;
  }
  lastEmptyTap = { t: now, x: sp.x, y: sp.y };
  if (!e.shiftKey && selection.size) { selection.clear(); updateSubbar(); }
  requestRender();
  return marqueeGesture(e, wp, e.shiftKey);
}

function shapeGesture(e, wp, sticky, tape) {
  const it = sticky
    ? { id: uid(), type: 'shape', kind: 'sticky', x: wp.x, y: wp.y, w: 0, h: 0, fill: prefs.stickyColor, color: INK[0], text: '', fs: 18 }
    : tape ? { id: uid(), type: 'shape', kind: 'tape', x: wp.x, y: wp.y, w: 0, h: 0, fill: prefs.tapeColor, color: prefs.tapeColor, sw: 0, text: '', fs: 16 }
    : shapeTab() === 'basic' ? { id: uid(), type: 'shape', kind: prefs.shapeKind, plain: 1, x: wp.x, y: wp.y, w: 0, h: 0, fill: prefs.basicFill || 'none', color: prefs.penColor, sw: prefs.penSize, text: '', fs: 16, ...(prefs.penDash ? { dash: prefs.penDash } : {}) }
    : { id: uid(), type: 'shape', kind: prefs.shapeKind, x: wp.x, y: wp.y, w: 0, h: 0, fill: prefs.shapeFill, color: INK[0], sw: 2, text: '', fs: 16 };
  const under = !sticky && !tape && hitItem(wp, e.pointerType), fillTarget = under && under.type === 'shape' && under.kind !== 'tape' && under.kind !== 'sticky' ? under : null;
  live = it; requestRender();
  return {
    pid: e.pointerId, kind: 'shape', touch: e.pointerType === 'touch',
    move(ev) {
      const w = evWorld(ev); let dw = w.x - wp.x, dh = w.y - wp.y;
      if (ev.shiftKey) { const s = Math.max(Math.abs(dw), Math.abs(dh)); dw = Math.sign(dw || 1) * s; dh = Math.sign(dh || 1) * s; }
      it.x = Math.min(wp.x, wp.x + dw); it.y = Math.min(wp.y, wp.y + dh); it.w = Math.abs(dw); it.h = Math.abs(dh);
      requestRender();
    },
    up() {
      live = null;
      if (fillTarget && it.w * cam.z < 12 && it.h * cam.z < 12) { // tapped a shape: fill it with the chosen colour
        pushUndo(); fillTarget.fill = shapeTab() === 'basic' ? (prefs.basicFill || 'none') : prefs.shapeFill; changed(); return toast('Filled', 700);
      }
      if (it.w * cam.z < 12 && it.h * cam.z < 12) {
        const [dw, dh] = sticky ? [200, 200] : tape ? [260, 52] : (SHAPE_SIZE[it.kind] || [170, 90]);
        it.w = dw; it.h = dh; it.x = wp.x - dw / 2; it.y = wp.y - dh / 2;
      }
      it.x = rd(snapV(it.x)); it.y = rd(snapV(it.y)); it.w = rd(Math.max(20, snapV(it.w))); it.h = rd(Math.max(20, snapV(it.h)));
      pushUndo(); items.push(it); byId.set(it.id, it);
      if (tape) return changed(); // keep taping: no text box, the tool stays
      if (it.plain) { autoSelect(); selection = new Set([it.id]); return changed(); } // a plain shape: handles to resize, no text box
      autoSelect();
      selection = new Set([it.id]); markDirty();
      startEdit(it, null, { noUndo: true });
    },
    cancel() { live = null; requestRender(); },
  };
}

function createText(wp) {
  pushUndo();
  const fs = prefs.textSize;
  const it = { id: uid(), type: 'text', x: rd(wp.x), y: rd(wp.y - fs * LH / 2), w: 0, auto: 1, text: '', fs, color: prefs.textColor, ...textFF() };
  items.push(it); byId.set(it.id, it);
  selection = new Set([it.id]);
  startEdit(it, null, { isNew: true, noUndo: true });
}
function textToolDown(e, wp) {
  const hit = hitItem(wp, e.pointerType);
  if (hit && editable(hit) && hit.type !== 'line') { selection = new Set([hit.id]); startEdit(hit, wp); return null; }
  createText(wp);
  return null;
}

function connectorGesture(e, wp, from) {
  const it = { id: uid(), type: 'line', a: null, b: { x: rd(wp.x), y: rd(wp.y) }, color: INK[0], sw: 2, arrow: prefs.arrow, route: prefs.route, text: '' };
  it.a = from ? { id: from.id } : endTarget(wp, e.pointerType, it, null).end;
  live = it;
  return {
    pid: e.pointerId, kind: 'connector', touch: e.pointerType === 'touch',
    move(ev) {
      const r = endTarget(evWorld(ev), ev.pointerType, it, it.a.id);
      hoverTarget = r.whole || null; hoverPin = r.pin || null; it.b = r.end;
      requestRender();
    },
    up() {
      live = null; hoverTarget = hoverPin = null;
      const P = linePts(it);
      const len = Math.hypot(P[P.length - 1].x - P[0].x, P[P.length - 1].y - P[0].y);
      if (len * cam.z < 12 && !(it.a.id && it.b.id)) { requestRender(); return; }
      pushUndo(); items.push(it); byId.set(it.id, it);
      selection = new Set([it.id]); changed();
    },
    cancel() { live = null; hoverTarget = hoverPin = null; requestRender(); },
  };
}
// Arrow tool: a plain arrow from where you press to where you let go. It never sticks to anything.
function arrowGesture(e, wp) {
  const a = { x: rd(wp.x), y: rd(wp.y) }, snap = !!prefs.arrowSnap;
  const it = { id: uid(), type: 'line', free: 1, a, b: { ...a }, color: prefs.arrowColor || INK[0], sw: prefs.arrowSize || 2, arrow: prefs.arrowEnds || 'end', hs: +prefs.arrowHead || 0.6, route: 'straight', text: '' };
  if (!snap) it.noPin = 1; // plain arrows never stick; with "Snap to shapes" the ends pin to outlines like pen lines
  else { const pn = pinTarget(wp, e.pointerType, new Set([it.id])); if (pn) it.a = makePin(pn.it, pn.p); }
  live = it;
  return {
    pid: e.pointerId, kind: 'arrow', touch: e.pointerType === 'touch',
    move(ev) {
      const w = evWorld(ev), s0 = endInfo(it.a).c;
      if (snap) { const r = endTarget(w, ev.pointerType, it, null); if (r.pin) { it.b = r.end; hoverPin = r.pin; requestRender(); return; } }
      hoverPin = null;
      if (ev.shiftKey) { // Shift: straight across, up/down or 45°
        const ang = Math.round(Math.atan2(w.y - s0.y, w.x - s0.x) / (Math.PI / 4)) * (Math.PI / 4), d = Math.hypot(w.x - s0.x, w.y - s0.y);
        w.x = s0.x + Math.cos(ang) * d; w.y = s0.y + Math.sin(ang) * d;
      }
      it.b = { x: rd(w.x), y: rd(w.y) }; requestRender();
    },
    up() {
      live = null; hoverPin = null;
      const P = linePts(it);
      if (Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y) * cam.z < 8) { requestRender(); return; }
      pushUndo(); items.push(it); byId.set(it.id, it); changed();
    },
    cancel() { live = null; hoverPin = null; requestRender(); },
  };
}

function quickGesture(e, q) {
  const s = { x: e.clientX, y: e.clientY }; let inner = null;
  return {
    pid: e.pointerId, kind: 'quick', touch: e.pointerType === 'touch',
    move(ev) {
      if (!inner && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) > 6) inner = connectorGesture(e, evWorld(e), q.it);
      if (inner) inner.move(ev);
    },
    up(ev) {
      if (inner) return inner.up(ev);
      const it = q.it, gap = 70;
      let nx = it.x, ny = it.y;
      if (q.dir === 'r') nx = it.x + it.w + gap; else if (q.dir === 'l') nx = it.x - gap - it.w;
      else if (q.dir === 'b') ny = it.y + it.h + gap; else ny = it.y - gap - it.h;
      pushUndo();
      const n = { ...clone(it), id: uid(), x: rd(nx), y: rd(ny), text: '' };
      const ln = { id: uid(), type: 'line', a: { id: it.id }, b: { id: n.id }, color: it.kind === 'sticky' ? INK[0] : (it.color || INK[0]), sw: 2, arrow: 'end', route: prefs.route, text: '' };
      items.push(n, ln); index();
      selection = new Set([n.id]); markDirty();
      // keep the new shape on screen
      const sc = toScreen(n.x + n.w / 2, n.y + n.h / 2);
      if (sc.x < 60 || sc.x > W - 60 || sc.y < 60 || sc.y > H - 60) { cam.x = n.x + n.w / 2 - W / 2 / cam.z; cam.y = n.y + n.h / 2 - H / 2 / cam.z; camChanged(); }
      startEdit(n, null, { noUndo: true });
    },
    cancel() { if (inner) inner.cancel(); },
  };
}

function endpointGesture(e, h) {
  const it = h.it, orig = clone(it); let moved = false;
  return {
    pid: e.pointerId, kind: 'endpoint', touch: e.pointerType === 'touch',
    move(ev) {
      if (!moved) { pushUndo(); moved = true; }
      const w = evWorld(ev), other = h.end === 'a' ? it.b : it.a;
      const r = endTarget(w, ev.pointerType, it, other.id);
      hoverTarget = r.whole || null; hoverPin = r.pin || null; it[h.end] = r.end;
      requestRender();
    },
    up() { hoverTarget = hoverPin = null; if (moved) changed(); },
    cancel() { hoverTarget = hoverPin = null; Object.assign(it, orig); if (moved) undoStack.pop(); requestRender(); },
  };
}

// ---------- pinch (two-finger pan/zoom) ----------
function startPinch() {
  const ts = [...pointers.entries()].filter(([, p]) => p.type === 'touch').slice(-2);
  const [a, b] = ts.map(([, p]) => p);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  pinch = { ids: ts.map(([id]) => id), d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: cam.z, wm: toWorld(mid.x, mid.y), t0: Date.now(), moved: 0, mid0: mid };
  if (live) { live = null; endFastLive(); requestRender(); }
}
function movePinch() {
  const a = pointers.get(pinch.ids[0]), b = pointers.get(pinch.ids[1]);
  if (!a || !b) return;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
  cam.z = clamp(pinch.z0 * d / pinch.d0, ZMIN, ZMAX);
  cam.x = pinch.wm.x - mid.x / cam.z; cam.y = pinch.wm.y - mid.y / cam.z;
  pinch.moved = Math.max(pinch.moved, Math.abs(d - pinch.d0), Math.hypot(mid.x - pinch.mid0.x, mid.y - pinch.mid0.y));
  camChanged();
}

// ---------- pen side button ----------
// Browsers report a stylus side button (S-Pen, Surface, Wacom) as the right button (2), sometimes
// middle (4), and an eraser end as button 5 / buttons 32. Chrome on Android also keeps touches made
// *while* the S-Pen button is held for its own text selection, so the page may only see the button
// while the pen hovers, or as a context-menu event. JasNotes listens for all of these:
//   'erase'  - hold the button to erase (pressed before touching, or mid-stroke)
//   'toggle' - click the button while hovering to switch pen <-> eraser (works when holding can't)
//   'none'   - ignore the button
const penBtnBits = e => e.pointerType === 'pen' && ((e.buttons & 38) !== 0 || e.button === 2 || e.button === 5);
const penButtonErases = e => prefs.penButton === 'erase' && (penBtnBits(e) || (nativeBtn && e.pointerType === 'pen'));
let penBtnHover = 0, penBtnDownAt = 0, lastToggle = 0, toolBeforeEraser = 'pen', lastPenEv = null;
// Firefox (Android) doesn't report the S-Pen button as a pointer button: a press shows up as a context menu while the tip
// is down, and the pen's later moves arrive as mouse events. barrelHeld keeps erasing until the pen lifts.
let barrelHeld = false, barrelTool = null;
// JasNotes for Android reads the S-Pen side button from the system (browsers often never show it to a page)
// and reports it here, before the touch it belongs to.
let nativeBtn = false, padHook = null;
window.jnPenButton = held => {
  held = !!held; if (held === nativeBtn) return;
  nativeBtn = held; if (padHook) padHook(held);
  if (!held) return;
  if (prefs.penButton === 'toggle') return toggleEraser();
  if (prefs.penButton === 'erase' && gesture && gesture.kind === 'stroke' && penDown && lastPenEv) { // pressed mid-stroke
    const pid = gesture.pid; gesture.cancel(); gesture = eraseGesture(lastPenEv); gesture.pid = pid;
  }
};
const penStream = e => e.pointerType === 'pen' || (penDown && e.pointerType === 'mouse');
const hovering = e => e.pointerType === 'pen' && !pointers.has(e.pointerId) && !(e.pressure > 0);
function toggleEraser() {
  if (Date.now() - lastToggle < 400) return;
  lastToggle = Date.now();
  if (tool === 'eraser') { setTool(toolBeforeEraser || 'pen'); toast(toolBeforeEraser === 'highlighter' ? 'Highlighter' : 'Pen', 700); }
  else { toolBeforeEraser = tool === 'highlighter' ? 'highlighter' : 'pen'; setTool('eraser'); toast('Eraser — click the pen button again to switch back', 1200); }
  if (navigator.vibrate) navigator.vibrate(15);
}
// hover: remember the button state; a short press-and-release while hovering is a "click"
function penHover(e) {
  if (!hovering(e)) return;
  const on = penBtnBits(e);
  if (on) { penBtnHover = Date.now(); if (!penBtnDownAt) penBtnDownAt = Date.now(); return; }
  if (penBtnDownAt && prefs.penButton === 'toggle' && Date.now() - penBtnDownAt < 700) toggleEraser();
  penBtnDownAt = 0; penBtnHover = 0;
}
// Did the button get pressed just before this pen touch? (some browsers drop the button bit on contact)
const penArmed = e => e.pointerType === 'pen' && prefs.penButton === 'erase' && penBtnHover && Date.now() - penBtnHover < 800;
function penContextMenu(e) {
  const fromPen = e.pointerType === 'pen' || Date.now() - lastPenTime < 400;
  if (!fromPen) return;
  // Firefox (Android) reports a side-button press while hovering only as a context menu, so a hover press switches tools
  if (prefs.penButton === 'toggle') return toggleEraser();
  if (prefs.penButton !== 'erase') return;
  if (penDown) { // pen touching: the button is held, so erase until the pen lifts
    barrelHeld = true;
    if (tool !== 'eraser') { barrelTool = tool; setTool('eraser'); }
  }
  if (gesture && gesture.kind === 'stroke' && lastPenEv) { // button pressed mid-stroke
    const pid = gesture.pid; gesture.cancel(); gesture = eraseGesture(lastPenEv); gesture.pid = pid;
  } else penBtnHover = Date.now();
}
function penButtonTest() {
  openDialog(`<h2>Test your pen button</h2><p class="muted" style="margin:0">1. Touch the box with the pen tip. 2. Hover just above the box and click the side button. 3. Hold the side button and touch the box.</p>
    <div id="penPad" style="height:150px;border:1px dashed var(--line);border-radius:10px;touch-action:none;display:grid;place-items:center;font-size:14px;text-align:center;padding:8px" class="muted">Use the pen here</div>
    <p id="penVerdict" style="margin:0;font-weight:600">Waiting for the pen…</p>
    <textarea id="penLog" readonly rows="6" style="font:11px ui-monospace,monospace;width:100%;border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--paper);color:var(--ink);resize:none"></textarea>
    <div class="btns"><button class="btn" data-copy>Copy log</button><button class="btn" data-toggle hidden>Use “click to switch”</button><button class="btn primary" data-ok>Done</button></div>`, (card, close) => {
    const pad = card.querySelector('#penPad'), logEl = card.querySelector('#penLog'), verdict = card.querySelector('#penVerdict');
    const lines = [], seen = { tip: false, contact: false, hover: false, menu: false }; let tipDown = false;
    const log = t => { lines.push(t); if (lines.length > 40) lines.shift(); logEl.value = lines.join('\n'); logEl.scrollTop = 1e9; };
    const judge = () => {
      verdict.textContent = seen.contact ? '✓ Hold-to-erase works on this device.'
        : seen.hover || seen.menu ? '◐ The button is only reported while hovering. Choose “Click to switch”.'
        : seen.tip ? '✗ This browser isn’t passing the side button to web pages yet. Try the steps, or another browser.'
        : 'Waiting for the pen…';
      card.querySelector('[data-toggle]').hidden = seen.contact || !(seen.hover || seen.menu) || prefs.penButton === 'toggle';
    };
    const on = e => {
      if (e.cancelable) e.preventDefault();
      const b = penBtnBits(e), contact = e.type === 'pointerdown' || e.buttons & 1 || e.pressure > 0;
      if (e.pointerType === 'pen') { seen.tip = true; if (e.type === 'pointerdown') tipDown = true; if (e.type === 'pointerup' || e.type === 'pointercancel') tipDown = false; }
      if (b && contact && e.type !== 'pointerup') seen.contact = true;
      if (b && !contact) seen.hover = true;
      if (e.type !== 'pointermove' || b || lines.length < 3 || /down|up/.test(lines[lines.length - 1] || ''))
        log(`${e.type.replace('pointer', '')} ${e.pointerType} btn=${e.button} btns=${e.buttons} p=${(e.pressure || 0).toFixed(2)}${b ? ' ← BUTTON' : ''}`);
      pad.textContent = b ? 'Side button detected ✓' : (e.pointerType === 'pen' ? (contact ? 'Pen tip' : 'Pen hovering') : e.pointerType);
      judge();
    };
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(t => pad.addEventListener(t, on));
    pad.addEventListener('contextmenu', e => { e.preventDefault(); if (tipDown) seen.contact = true; else seen.menu = true; log(`contextmenu ${e.pointerType || ''} btn=${e.button}`); judge(); });
    pad.addEventListener('auxclick', e => log(`auxclick btn=${e.button}`));
    padHook = held => { if (held) seen.contact = true; log(`app button ${held ? 'down' : 'up'}`); judge(); };
    window.jnNativeLog = m => log('app: ' + m); // what the Android app sees, for the log
    const key = e => log(`key ${e.key}`); document.addEventListener('keydown', key);
    card.querySelector('[data-copy]').onclick = async () => {
      const txt = `${navigator.userAgent}\n${verdict.textContent}\n${lines.join('\n')}`;
      try { await navigator.clipboard.writeText(txt); toast('Log copied', 1200); } catch { logEl.value = txt; logEl.select(); toast('Press and hold the log to copy it', 2000); }
    };
    card.querySelector('[data-toggle]').onclick = () => { prefs.penButton = 'toggle'; savePrefs(); syncMenu(); judge(); toast('Pen button: click to switch pen ⇄ eraser', 2000); };
    card.querySelector('[data-ok]').onclick = () => { document.removeEventListener('keydown', key); close(true); };
  });
}

// ---------- pen mode ----------
// Like GoodNotes / Samsung Notes: while the pen is in use, fingers pan & zoom (palm rejection).
// In "auto" mode fingers go back to drawing a few seconds after the pen was last used.
const penMode = () => prefs.fingerMode === 'pan' || (prefs.fingerMode === 'auto' && (penDown || Date.now() - lastPenTime < prefs.penTimeout * 1000));

// ---------- pointer events ----------
// The canvas must never steal focus from the text editor (mousedown's default action does).
cv.addEventListener('mousedown', e => e.preventDefault());
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // iPad: a resting palm must not start the
cv.addEventListener('touchmove', e => e.preventDefault(), { passive: false });  // system's long-press menu, which cancels the pen
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); stopGlide();
  if (e.pointerType === 'touch' && e.width > 60 && e.height > 60) return; // palm-sized contact
  if (e.pointerType === 'pen') {
    penDown = true; lastPenTime = Date.now();
    lastPenEv = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, pointerType: 'pen' }; // a button press reported now switches this stroke
    if (!prefs.penSeen && prefs.fingerMode === 'auto') { prefs.penSeen = true; savePrefs(); toast(`Pen detected — while you write, fingers pan & zoom. They draw again ${fmtSecs(prefs.penTimeout)} after you put the pen down.`, 5000); }
    if (pinch) pinch = null;
    if (gesture && gesture.touch) { gesture.cancel(); gesture = null; }
  }
  if (e.pointerType === 'touch' && penMode() && (penDown || Date.now() - lastPenTime < 350) && tool !== 'select' && tool !== 'hand') return; // palm while writing
  closePopups();
  if (editing) { const wasText = tool === 'text'; commitEdit(); if (wasText) return; }
  const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) ae.blur();

  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
  try { cv.setPointerCapture(e.pointerId); } catch {}
  const touches = [...pointers.values()].filter(p => p.type === 'touch');
  if (e.pointerType === 'touch' && touches.length >= 2) {
    if (gesture) { gesture.cancel(); gesture = null; }
    cancelLongPress(); startPinch(); return;
  }
  if (pinch || gesture) return;
  const ab = addPageBtn();
  if (ab && e.clientX >= ab.x && e.clientX <= ab.x + ab.w && e.clientY >= ab.y && e.clientY <= ab.y + ab.h) { pointers.delete(e.pointerId); addPage(); return; }
  if (zoomOn) { const t = zoomTab(); if (e.clientX >= t.x - 6 && e.clientX <= t.x + t.w + 6 && e.clientY >= t.y - 6 && e.clientY <= t.y + t.h + 6) { gesture = zoomDragGesture(e); return; } }
  const wp = evWorld(e);
  hoverPos = { x: e.clientX, y: e.clientY, type: e.pointerType }; hoverTime = Date.now();
  if (readOnly) { gesture = panGesture(e); return; } // view-only link: look around, nothing else
  if (e.pointerType === 'touch') { lastTouchTime = Date.now(); startLongPress(e, wp); }
  if (penButtonErases(e) || penArmed(e)) { gesture = eraseGesture(e); return; }
  if (e.button === 2) return;
  // a finger tap put you in Select: the pen touching down (away from the selection) goes back to drawing
  if (e.pointerType === 'pen' && penReturn && tool === 'select' && !penOnSelection(e, wp)) setTool(penReturn);
  if (TAPE_TAP.has(tool)) { const tp = tapeAt(wp); if (tp) { gesture = tapeTapGesture(e, tp); return; } }
  const fingerPans = e.pointerType === 'touch' && penMode() && tool !== 'select';
  if (e.button === 1 || spaceDown || tool === 'hand' || fingerPans) { gesture = fingerPans ? fingerPanOrSelect(e, wp) : tapAware(panGesture(e), e, wp); return; }
  if (painter && (tool === 'select' || tool === 'lasso')) { // copy style is on: a tap pastes it
    const hit = hitItem(wp, e.pointerType);
    if (hit) { pasteStyle([...expandGroups(new Set([hit.id]))].map(id => byId.get(id))); return; }
    stopPainter();
  }
  switch (tool) {
    case 'pen': gesture = strokeGesture(e, false); break;
    case 'highlighter': gesture = strokeGesture(e, true); break;
    case 'eraser': gesture = eraseGesture(e); break;
    case 'shape': gesture = shapeGesture(e, wp, false); break;
    case 'tape': gesture = shapeGesture(e, wp, false, true); break;
    case 'sticky': gesture = shapeGesture(e, wp, true); break;
    case 'text': gesture = textToolDown(e, wp); break;
    case 'connector': gesture = connectorGesture(e, wp, null); break;
    case 'arrow': gesture = arrowGesture(e, wp); break;
    case 'lasso': gesture = lassoToolDown(e, wp); break;
    case 'laser': gesture = laserGesture(e); break;
    default: gesture = selectGesture(e, wp);
  }
  gesture = tapAware(gesture, e, wp);
  // pen / mouse: press and hold for 3 s on a locked picture / PDF page to unlock it (fingers get the menu)
  if (e.pointerType !== 'touch' && (!gesture || ['pan', 'marquee', 'lasso'].includes(gesture.kind))) startHoldUnlock(e, wp);
});

// ---------- zoom writing box ----------
// Write big in the panel at the bottom; the ink lands small inside the dashed box on the page.
// When you write into the shaded right end, the box moves along; at the end of a line it wraps.
let zoomOn = false, zb = null, ZW = 0, ZH = 0, zdpr = 1, zg = null;
const zcv = $('#zoomCv'), zctx = zcv.getContext('2d');
function zoomSize() {
  const r = zcv.getBoundingClientRect(); ZW = Math.max(50, r.width); ZH = Math.max(40, r.height);
  zdpr = Math.min(window.devicePixelRatio || 1, 2); zcv.width = Math.round(ZW * zdpr); zcv.height = Math.round(ZH * zdpr);
  if (zb) zb.w = zb.h * ZW / ZH;
}
const zm = () => ZH / zb.h; // magnification: panel pixels per board unit
const zMap = ev => { const r = zcv.getBoundingClientRect(); return { x: zb.x + (ev.clientX - r.left) / zm(), y: zb.y + (ev.clientY - r.top) / zm() }; };
// top of the clear drawing area: below whatever bars sit at the top of the screen
function clearTop() {
  let t = 60;
  for (const sel of ['#appbar', '#toolbar', '#subbar']) {
    const el = $(sel); if (el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (r.width > W * 0.5 && r.top < H * 0.4) t = Math.max(t, r.bottom); // a wide bar across the top
  }
  return t + 10;
}
function zoomTab() { const a = toScreen(zb.x, zb.y); return { x: a.x, y: a.y - 24, w: 40, h: 20 }; }
function openZoom() {
  if (!board) return;
  closePopups(); zoomOn = true; $('#zoomPanel').hidden = false; document.body.classList.add('zooming');
  zoomSize();
  const h = clamp(prefs.zoomH || 64, 24, 240), w = h * ZW / ZH, G = pageGeom();
  const top = toWorld(0, clearTop() + 30).y, bottom = toWorld(0, $('#zoomPanel').getBoundingClientRect().top - 20).y;
  let x = toWorld(90, 0).x, y = top + Math.max(0, (bottom - top) * 0.2);
  if (G) { const r = pageRect(pageOf(G, y), G); x = r.x + 40; y = Math.max(y, r.y + 60); }
  zb = { x: rd(x), y: rd(y), w, h, lineX: rd(x) };
  if (['select', 'lasso', 'hand', 'text', 'shape', 'sticky', 'connector', 'arrow'].includes(tool)) setTool('pen');
  ensureZoomVisible(); requestRender();
  if (!prefs.zoomSeen) { prefs.zoomSeen = true; savePrefs(); toast('Write in the panel below — it lands in the dashed box. Drag the box by its tab to move it.', 4500); }
}
function closeZoom() { zoomOn = false; $('#zoomPanel').hidden = true; document.body.classList.remove('zooming'); requestRender(); }
function setZoomH(h) { zb.h = clamp(h, 24, 240); zb.w = zb.h * ZW / ZH; prefs.zoomH = zb.h; savePrefs(); ensureZoomVisible(); requestRender(); }
function renderZoom() {
  if (!zoomOn || !zb) return;
  withView({ W: ZW, H: ZH, dpr: zdpr, x: zb.x, y: zb.y, z: zm() }, () => paintScene(zctx, live));
  zctx.setTransform(zdpr, 0, 0, zdpr, 0, 0);
  zctx.fillStyle = uiDark ? 'rgba(125,151,245,.07)' : 'rgba(49,87,213,.05)'; zctx.fillRect(ZW * 0.78, 0, ZW * 0.22, ZH);
  zctx.strokeStyle = uiDark ? 'rgba(125,151,245,.35)' : 'rgba(49,87,213,.25)'; zctx.setLineDash([4, 4]); zctx.beginPath();
  zctx.moveTo(Math.round(ZW * 0.78) + 0.5, 0); zctx.lineTo(Math.round(ZW * 0.78) + 0.5, ZH); zctx.stroke(); zctx.setLineDash([]);
}
function ensureZoomVisible() { // keep the box in view above the panel
  const a = toScreen(zb.x, zb.y), w = zb.w * cam.z, h = zb.h * cam.z;
  const top = clearTop(), bottom = $('#zoomPanel').getBoundingClientRect().top - 40;
  let dx = 0, dy = 0;
  if (a.x < 70) dx = a.x - 90; else if (a.x + w > W - 20) dx = a.x + w - (W - 40);
  if (a.y < top + 24) dy = a.y - (top + 40); else if (a.y + h > bottom) dy = a.y + h - bottom + 20;
  if (dx || dy) { cam.x += dx / cam.z; cam.y += dy / cam.z; camChanged(); } else requestRender();
}
function zoomNewLine() {
  const G = pageGeom();
  zb.x = zb.lineX; zb.y = rd(zb.y + zb.h * 0.85);
  if (G) {
    const i = pageOf(G, zb.y - zb.h * 0.85 + 1), r = pageRect(i, G);
    if (zb.y + zb.h > r.y + r.h - 20) { // next page (added if needed)
      if (i + 1 >= G.count) addPage();
      zb.y = pageRect(i + 1, G).y + 60;
    }
  }
  ensureZoomVisible();
}
function zoomAdvance(f) {
  const G = pageGeom();
  const limit = G ? (r => r.x + r.w - 20)(pageRect(pageOf(G, zb.y), G)) : Math.max(zb.lineX + zb.w * 3, toWorld(W - 30, 0).x);
  zb.x = rd(zb.x + zb.w * f);
  if (zb.x + zb.w * 0.78 > limit) zoomNewLine(); else ensureZoomVisible();
}
function zoomDragGesture(e) {
  const s = evWorld(e), o = { x: zb.x, y: zb.y };
  return {
    pid: e.pointerId, kind: 'zoomdrag', touch: e.pointerType === 'touch',
    move(ev) { const w = evWorld(ev); zb.x = rd(o.x + w.x - s.x); zb.y = rd(o.y + w.y - s.y); zb.lineX = zb.x; requestRender(); },
    up() { requestRender(); }, cancel() { zb.x = o.x; zb.y = o.y; requestRender(); },
  };
}
zcv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
zcv.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
zcv.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (e.pointerType === 'pen') { penDown = true; lastPenTime = Date.now(); }
  if (e.pointerType === 'touch' && penMode()) return; // palm while writing
  if (zg || gesture || !zb) return;
  try { zcv.setPointerCapture(e.pointerId); } catch {}
  commitEdit(); closePopups();
  zg = penButtonErases(e) || penArmed(e) || tool === 'eraser' ? eraseGesture(e, zMap, zm()) : strokeGesture(e, tool === 'highlighter', zMap, zm());
  renderZoom();
});
zcv.addEventListener('pointermove', e => {
  if (e.pointerType === 'pen') { lastPenTime = Date.now(); penHover(e); }
  if (!zg || zg.pid !== e.pointerId) return;
  if (zg.kind === 'stroke' && penButtonErases(e)) { zg.cancel(); zg = eraseGesture(e, zMap, zm()); }
  zg.move(e); renderZoom();
});
const zEnd = cancel => e => {
  if (e.pointerType === 'pen') { penDown = false; lastPenTime = Date.now(); }
  if (!zg || zg.pid !== e.pointerId) return;
  const g = zg; zg = null;
  if (cancel && !g.keep) { g.cancel(); return renderZoom(); }
  const it = cancel ? g.keep() : g.up(e);
  if (it && it.type === 'stroke' && Math.max(...it.pts.map(p => p[0])) > zb.x + zb.w * 0.78) zoomAdvance(0.6);
  requestRender();
};
zcv.addEventListener('pointerup', zEnd(false));
zcv.addEventListener('pointercancel', zEnd(true));
zcv.addEventListener('contextmenu', e => { e.preventDefault(); penContextMenu(e); });
$('#zoomPanel').addEventListener('click', e => {
  const b = e.target.closest('[data-z]'); if (!b) return;
  const a = b.dataset.z;
  if (a === 'close') return closeZoom();
  if (a === 'left') { zb.x = rd(zb.x - zb.w * 0.5); ensureZoomVisible(); }
  if (a === 'right') zoomAdvance(0.5);
  if (a === 'newline') zoomNewLine();
  if (a === 'in') setZoomH(zb.h * 0.8);
  if (a === 'out') setZoomH(zb.h * 1.25);
});

// ---------- backups (server) ----------
async function showBackups() {
  let st;
  try { st = await api('/api/backup'); } catch { return toast('Couldn’t reach the server', 2000); }
  const when = t => t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'never';
  const mb = n => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + ' MB';
  const body = st.cloud ? `<p style="margin:0">Cloudflare keeps your notes and pictures, and can roll them back to any moment in the last 30 days.</p>` : st.configured
    ? `<p style="margin:0">Your notes and pictures are backed up to the private GitHub repo <b>${esc(st.repo)}</b> on day ${st.day} of every month.</p>
       <p class="muted" style="margin:0">Last backup: <b>${when(st.lastOk)}</b>${st.lastSize ? ` · ${mb(st.lastSize)}${st.lastParts > 1 ? ` in ${st.lastParts} parts` : ''}` : ''}${st.lastFile ? `<br><span style="font:12px ui-monospace,monospace">${esc(st.lastFile)}</span>` : ''}</p>
       ${st.lastError ? `<p class="err" style="margin:0">Last attempt failed: ${esc(st.lastError)}</p>` : ''}`
    : `<p style="margin:0">Monthly backups to GitHub aren’t switched on yet.</p><p class="muted" style="margin:0">Add <code>BACKUP_GITHUB_REPO</code> and <code>BACKUP_GITHUB_TOKEN</code> to the jasnotes stack in Dockge, then Update the stack — the README has the steps.</p>`;
  openDialog(`<h2>Backups</h2>${body}<p id="bkMsg" class="muted small" style="margin:0"></p>
    <div class="btns">${st.configured && st.owner ? '<button class="btn" data-now>Back up now</button>' : ''}<button class="btn primary" data-ok>Close</button></div>`, (card, close) => {
    card.querySelector('[data-ok]').onclick = () => close(true);
    const now = card.querySelector('[data-now]');
    if (now) now.onclick = async () => {
      now.disabled = true; card.querySelector('#bkMsg').textContent = 'Backing up… this can take a minute.';
      try { const r = await send('POST', '/api/backup'); card.querySelector('#bkMsg').textContent = `Done — ${r.lastFiles} file${r.lastFiles === 1 ? '' : 's'}, ${mb(r.lastSize)}.`; }
      catch (err) { card.querySelector('#bkMsg').textContent = 'Failed: ' + err.message; }
      now.disabled = false;
    };
  });
}

// ---------- press-and-hold to unlock ----------
const HOLD_MS = 3000;
let holdUnlock = null;
function lockedAt(wp) {
  for (let i = items.length - 1; i >= 0; i--) if (items[i].locked && contains(bbox(items[i]), wp)) return items[i];
  return null;
}
function startHoldUnlock(e, wp) {
  const it = lockedAt(wp); if (!it || hitItem(wp, e.pointerType)) return; // an unlocked item on top wins
  holdUnlock = { pid: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), id: it.id };
  const tick = () => {
    if (!holdUnlock) return;
    if (performance.now() - holdUnlock.t0 >= HOLD_MS) return finishHoldUnlock();
    requestRender(); requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function cancelHoldUnlock() { if (holdUnlock) { holdUnlock = null; requestRender(); } }
function finishHoldUnlock() {
  const it = byId.get(holdUnlock.id); holdUnlock = null;
  if (gesture) { gesture.cancel(); gesture = null; }
  unlockItem(it);
}
function unlockItem(it) {
  if (!it) return;
  pushUndo(); delete it.locked;
  enterSelect();
  selection = new Set([it.id]); changed(); syncMenu();
  if (navigator.vibrate) navigator.vibrate(30);
  toast('Unlocked — you can move, resize or delete it now', 2200);
}

// ---------- finger taps & press-and-hold menu ----------
// A quick finger tap with a drawing tool switches to Select (selecting what's under the finger, if
// anything) — like other note apps. The pen touching down again goes back to the tool you had.
// Text, shapes and sticky notes keep tap-to-place. Pressing and holding opens a small menu.
const TAP_TOOLS = new Set(['pen', 'highlighter', 'eraser', 'lasso', 'tape', 'laser', 'connector', 'arrow', 'hand']);
const LP_SHOW = 150; // the ring appears after LP_SHOW so ordinary taps don't flash it
const holdMs = () => [400, 500, 800].includes(prefs.holdMs) ? prefs.holdMs : 500; // Settings → Pen & touch
let longPress = null, lastTouchTime = 0;
function fingerTapSelect(wp) {
  const it = hitItem(wp, 'touch'), from = tool;
  setTool('select'); penReturn = from; prefs.lastTool = from; savePrefs();
  if (it) selection = expandGroups(new Set([it.id]));
  updateSubbar(); requestRender();
}
// wrap a drawing tool's gesture so that a finger tap (no drag, quick) becomes a switch to Select
function tapAware(g, e, wp) {
  if (!g || e.pointerType !== 'touch' || !TAP_TOOLS.has(tool)) return g;
  if (tool === 'eraser' && hitItem(wp, 'touch')) return g; // the eraser still erases what you tap
  const x0 = e.clientX, y0 = e.clientY, t0 = Date.now(); let moved = false;
  return {
    ...g,
    move(ev) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) moved = true; g.move(ev); },
    up(ev) { if (moved || Date.now() - t0 > 350) return g.up(ev); g.cancel(); fingerTapSelect(wp); return null; },
  };
}
// is the pen on the current selection (to move / resize it) rather than on the page?
function penOnSelection(e, wp) {
  if (!selection.size) return false;
  const sp = { x: e.clientX, y: e.clientY };
  if (hitQuick(sp, 'pen') || hitEnd(sp, 'pen') || hitCorner(sp, 'pen') || hitRotate(sp, 'pen') || hitHandle(sp, 'pen') != null) return true;
  const f = getFrame(); return !!(f && inFrame(f, wp, 6 / cam.z));
}
function startLongPress(e, wp) {
  cancelLongPress();
  longPress = { pid: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now(), wp };
  longPress.timer = setTimeout(fireLongPress, holdMs());
  const tick = () => { if (!longPress) return; requestRender(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function cancelLongPress() { if (longPress) { clearTimeout(longPress.timer); longPress = null; requestRender(); } }
function fireLongPress() {
  const lp = longPress; longPress = null; requestRender();
  if (!lp || pinch || !pointers.has(lp.pid) || [...pointers.values()].filter(p => p.type === 'touch').length !== 1) return;
  if (gesture) { gesture.cancel(); gesture = null; } // drop the dot / marquee / pan this touch started
  if (navigator.vibrate) navigator.vibrate(20);
  const onThing = canvasMenu(lp.x, lp.y, lp.wp);
  if (!onThing) { ignored.add(lp.pid); return; } // lifting the finger does nothing else
  // held on something: it's selected and the menu is up. Keep holding and drag to move it instead.
  const p = pointers.get(lp.pid), mg = moveGesture({ pointerId: lp.pid, clientX: lp.x, clientY: lp.y, pointerType: 'touch' });
  let dragging = false;
  gesture = {
    ...mg,
    move(ev) {
      if (!dragging && Math.hypot(ev.clientX - lp.x, ev.clientY - lp.y) > 10) { dragging = true; closePopMenu(); }
      if (dragging) mg.move(ev);
    },
    up(ev) { if (dragging) mg.up(ev); else mg.cancel(); },
  };
  if (p && Math.hypot(p.x - lp.x, p.y - lp.y) > 10) gesture.move({ clientX: p.x, clientY: p.y, pointerId: lp.pid });
}
// Select mode for the menu: from a drawing tool the pen brings it back; from text/shape/sticky, tap empty space
function enterSelect() {
  if (tool === 'select' || tool === 'lasso') return;
  if (TAP_TOOLS.has(tool)) { const from = tool; setTool('select'); penReturn = from; prefs.lastTool = from; savePrefs(); }
  else autoSelect();
}
function canvasMenu(x, y, wp) {
  if (!board || readOnly) return false;
  closePopups();
  const it = hitItem(wp, 'touch'), f = selection.size > 1 && getFrame();
  const onSel = (it && selection.has(it.id)) || !!(f && inFrame(f, wp));
  const paste = ['Paste here', () => pasteHere(wp)];
  if (it || onSel) {
    enterSelect();
    if (!onSel) selection = expandGroups(new Set([it.id]));
    updateSubbar(); requestRender();
    const sel = selItems(), one = sel.length === 1 ? sel[0] : null;
    const edit = one && editable(one) ? [[one.type === 'line' ? 'Edit label' : 'Edit text', () => startEdit(one, null)], ['-']] : [];
    popMenu({ x, y }, [...edit, ['Cut', cutSel], ['Copy', copySel], ['Duplicate', duplicate], paste, ['-'],
      ['Bring to front', () => reorder(true)], ['Send to back', () => reorder(false)], ['Lock', lockSel], ['-'], ['Delete', deleteSelection, 'danger']]);
    return true;
  }
  const locked = lockedAt(wp);
  if (locked) { popMenu({ x, y }, [['Unlock', () => unlockItem(locked)], paste]); return false; }
  popMenu({ x, y }, [paste, ['Select all', selectAll], ['Insert picture here', () => { pictureAt = wp; $('#fileInput').click(); }]]);
  return false;
}
function selectAll() {
  const all = items.filter(i => !i.locked && visible(i)).map(i => i.id);
  if (!all.length) return toast('Nothing to select yet', 1200);
  enterSelect(); selection = new Set(all); updateSubbar(); requestRender();
}

cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'pen') { lastPenTime = Date.now(); lastPenEv = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, pointerType: 'pen' }; penHover(e); }
  const p = pointers.get(e.pointerId);
  if (p) { p.x = e.clientX; p.y = e.clientY; }
  hoverPos = { x: e.clientX, y: e.clientY, type: e.pointerType }; hoverTime = Date.now();
  if (ignored.has(e.pointerId)) return;
  if (holdUnlock && holdUnlock.pid === e.pointerId && Math.hypot(e.clientX - holdUnlock.x, e.clientY - holdUnlock.y) > 10) cancelHoldUnlock();
  if (longPress && longPress.pid === e.pointerId && Math.hypot(e.clientX - longPress.x, e.clientY - longPress.y) > 10) cancelLongPress();
  if (pinch) { if (pinch.ids.includes(e.pointerId)) movePinch(); return; }
  // S-Pen / stylus button pressed in the middle of a stroke: switch to erasing
  if (gesture && gesture.kind === 'stroke' && (gesture.pid === e.pointerId || penDown) && penStream(e) && (penButtonErases(e) || (barrelHeld && penDown))) {
    const pid = gesture.pid; gesture.cancel(); gesture = eraseGesture(e); gesture.pid = pid;
  }
  if (gesture && (gesture.pid === e.pointerId || (penDown && penStream(e)))) gesture.move(e);
  else if (!gesture && e.pointerType !== 'touch') updateHover(e);
  if (tool === 'eraser' || tool === 'laser') requestRender();
});

function endPointer(e, cancel) {
  if (e.pointerType === 'pen') {
    penDown = false; barrelHeld = false; lastPenTime = Date.now();
    if (barrelTool) { const t = barrelTool; barrelTool = null; setTool(t); }
  }
  pointers.delete(e.pointerId);
  if (holdUnlock && holdUnlock.pid === e.pointerId) cancelHoldUnlock();
  if (longPress && longPress.pid === e.pointerId) cancelLongPress();
  if (ignored.delete(e.pointerId)) return;
  if (pinch) {
    if (pinch.ids.includes(e.pointerId)) {
      if (!cancel && Date.now() - pinch.t0 < 280 && pinch.moved < 12) { undo(); toast('Undo', 900); }
      for (const [id, pp] of pointers) if (pp.type === 'touch') ignored.add(id);
      pinch = null;
    }
    return;
  }
  if (gesture && gesture.pid === e.pointerId) {
    const g = gesture; gesture = null;
    if (!cancel) g.up(e); else if (g.keep) g.keep(); else g.cancel();
  }
  requestRender();
}
cv.addEventListener('pointerup', e => endPointer(e, false));
cv.addEventListener('pointercancel', e => endPointer(e, true));
cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !gesture) { hoverPos = null; requestRender(); } });
cv.addEventListener('contextmenu', e => {
  e.preventDefault();
  // right-click with a mouse opens the same menu a finger gets by pressing and holding
  const recentTouch = Date.now() - lastTouchTime < 1500, recentPen = Date.now() - lastPenTime < 400;
  if (e.pointerType === 'mouse' || (!e.pointerType && !recentTouch && !recentPen)) return canvasMenu(e.clientX, e.clientY, evWorld(e));
  penContextMenu(e);
});
// some browsers report a side-button click while hovering as its own down/up pair
cv.addEventListener('pointerdown', e => { if (hovering(e) && penBtnBits(e)) penHover(e); }, true);
cv.addEventListener('pointerup', e => {
  if (e.pointerType !== 'pen' || !penBtnDownAt || e.pressure > 0 || penBtnBits(e)) return;
  if (prefs.penButton === 'toggle' && Date.now() - penBtnDownAt < 700) toggleEraser();
  penBtnDownAt = 0; penBtnHover = 0;
}, true);
addEventListener('blur', () => { cancelLongPress(); spaceDown = false; if (gesture) { gesture.cancel(); gesture = null; } pinch = null; pointers.clear(); ignored.clear(); });

function updateHover(e) {
  const sp = { x: e.clientX, y: e.clientY };
  if (tool === 'select' || tool === 'lasso') {
    let cls = '';
    const h = hitHandle(sp, e.pointerType);
    if (h != null) cls = (h + Math.round(((handleBox() || { a: 0 }).a) / 90)) % 2 === 0 ? 'c-nwse' : 'c-nesw';
    else if (hitQuick(sp, e.pointerType) || hitEnd(sp, e.pointerType) || hitCorner(sp, e.pointerType)) cls = 'c-cross';
    else if (hitRotate(sp, e.pointerType)) cls = 'c-rotate';
    else if (hitItem(toWorld(sp.x, sp.y), e.pointerType)) cls = 'c-move';
    if (spaceDown) cls = 'c-hand';
    if (cv.className !== cls) cv.className = cls;
  } else if (tool === 'connector') {
    const r = endTarget(toWorld(sp.x, sp.y), e.pointerType, { id: '' }, null), t = r.whole || null, pn = r.pin || null;
    if (t !== hoverTarget || pn || hoverPin) { hoverTarget = t; hoverPin = pn; requestRender(); }
  }
}

cv.addEventListener('wheel', e => {
  e.preventDefault();
  const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
  if (e.ctrlKey || e.metaKey) { // a mouse-wheel notch (about 100) zooms ~12%; small trackpad-pinch steps stay smooth
    const d = e.deltaY * k, step = Math.abs(d) > 30 ? Math.sign(d) * Math.min(12, Math.abs(d) * 0.12) : d;
    zoomAt(e.clientX, e.clientY, Math.exp(-step * 0.01));
  }
  else {
    let dx = e.deltaX * k, dy = e.deltaY * k;
    if (e.shiftKey && !dx) { dx = dy; dy = 0; }
    cancelAnimationFrame(glide); glide = 0;
    if (e.deltaMode || Math.abs(dy) >= 50 || Math.abs(dx) >= 50) smoothScroll(dx, dy); // a wheel notch: slide
    else { cam.x += dx / cam.z; cam.y += dy / cam.z; camChanged(); } // trackpad: follow exactly
  }
}, { passive: false });
let gScale = 1;
document.addEventListener('gesturestart', e => { e.preventDefault(); gScale = 1; });
document.addEventListener('gesturechange', e => { e.preventDefault(); if (pointers.size) return; zoomAt(e.clientX || W / 2, e.clientY || H / 2, e.scale / gScale); gScale = e.scale; });
document.addEventListener('gestureend', e => e.preventDefault());

// ---------- text editing ----------
const editText = (it, cell) => it.type === 'table' ? (it.cells[cell.r][cell.c] || '') : (it.text || '');
function setEditText(it, cell, v) { if (it.type === 'table') it.cells[cell.r][cell.c] = v; else it.text = v; }

function startEdit(it, wp, opts = {}) {
  if (it.kind === 'tape') return; // tape has no text
  if (editing) commitEdit();
  let cell = null;
  if (it.type === 'table') cell = opts.cell || (wp && tableCellAt(it, toLocal(it, wp))) || { r: 0, c: 0 };
  editing = { id: it.id, cell, snap: opts.noUndo ? null : snapshot(), isNew: !!opts.isNew, before: editText(it, cell) };
  editor.value = editText(it, cell);
  editor.hidden = false;
  layoutEditor();
  editor.focus({ preventScroll: true });
  const n = editor.value.length; editor.setSelectionRange(n, n);
  optsTucked = false; updateSubbar(); requestRender();
}
function commitEdit() {
  if (!editing) return;
  const ed = editing; editing = null;
  editor.hidden = true;
  if (document.activeElement === editor) editor.blur();
  const it = byId.get(ed.id);
  if (it) {
    const v = editText(it, ed.cell);
    if (it.type === 'text' && !v.trim()) {
      items = items.filter(x => x !== it); index(); selection.delete(it.id);
      if (ed.isNew) { undoStack.pop(); updateUndo(); } else if (ed.snap) pushUndoRaw(ed.snap);
      changed();
    } else if (v !== ed.before || ed.isNew) {
      if (ed.snap) pushUndoRaw(ed.snap);
      changed();
    }
  }
  updateSubbar(); requestRender();
}
function layoutEditor() {
  if (!editing) return;
  const it = byId.get(editing.id);
  if (!it) { editing = null; editor.hidden = true; return; }
  const z = cam.z, st = editor.style;
  let box, fs = it.fs || 16, align = 'left', color = it.color || INK[0], bold = false, wrap = true;
  if (it.type === 'text') {
    const tb = textBox(it);
    box = { x: it.x, y: it.y, w: it.auto ? tb.w + fs * 2 : it.w, h: tb.h }; wrap = !it.auto;
  } else if (it.type === 'shape') {
    const t = shapeText(it); box = { x: t.x, y: t.y, w: t.w, h: t.h }; align = t.align;
    if (it.kind === 'sticky') color = '#1f2328';
  } else if (it.type === 'table') {
    const L = tableLayout(it), { r, c } = editing.cell;
    box = { x: it.x + sum(L.cols.slice(0, c)) + L.pad, y: it.y + sum(L.rows.slice(0, r)) + L.pad, w: L.cols[c] - 2 * L.pad, h: L.rows[r] - 2 * L.pad };
    bold = !!(it.hdr && r === 0);
  } else if (it.type === 'line') {
    fs = it.fs || 14;
    const m = polyMid(linePts(it)), n = Math.max(1, wrapLines(editor.value, 180, fs, false, it.ff).length);
    box = { x: m.x - 90, y: m.y - n * fs * LH / 2, w: 180, h: n * fs * LH }; align = 'center';
  }
  const s = toScreen(box.x, box.y);
  if (it.ang && angOK(it)) { // rotate the text box around the item's centre
    const L = localBox(it);
    st.transformOrigin = `${(L.x + L.w / 2 - box.x) * z}px ${(L.y + L.h / 2 - box.y) * z}px`;
    st.transform = `rotate(${it.ang}deg)`;
  } else { st.transform = ''; st.transformOrigin = ''; }
  st.left = s.x + 'px'; st.top = s.y + 'px';
  st.width = Math.max(box.w * z, 24) + 'px';
  st.height = Math.max(box.h, fs * LH) * z + 'px';
  st.font = font(fs * z, bold, it.ff); st.lineHeight = String(LH);
  st.textAlign = align; st.color = it.type === 'shape' && it.kind === 'sticky' ? color : tc(color);
  st.whiteSpace = wrap ? 'pre-wrap' : 'pre';
}
editor.addEventListener('input', () => {
  if (!editing) return;
  const it = byId.get(editing.id); if (!it) return;
  setEditText(it, editing.cell, editor.value);
  autoGrow(it); layoutEditor(); requestRender();
});
editor.addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); commitEdit(); return; }
  if (editing && editing.cell) {
    if (e.key === 'Tab') { e.preventDefault(); moveCell(e.shiftKey ? -1 : 1, 0); }
    else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); moveCell(0, 1); }
  }
});
editor.addEventListener('blur', () => setTimeout(() => { if (editing && document.activeElement !== editor) commitEdit(); }, 150));
function moveCell(dc, dr) {
  const it = byId.get(editing.id); let { r, c } = editing.cell;
  const nc = it.cols.length;
  if (dc) { c += dc; if (c >= nc) { c = 0; r++; } if (c < 0) { c = nc - 1; r = Math.max(0, r - 1); } }
  if (dr) r += dr;
  commitEdit();
  if (r >= it.cells.length) { pushUndo(); it.cells.push(new Array(nc).fill('')); changed(); }
  startEdit(it, null, { cell: { r, c } });
}
if (window.visualViewport) visualViewport.addEventListener('resize', () => {
  if (!editing) return;
  const r = editor.getBoundingClientRect(), vh = visualViewport.height;
  if (r.bottom > vh - 16) { cam.y += (r.bottom - (vh - 40)) / cam.z; camChanged(); }
});

// ---------- tables ----------
function makeTable(rows, at) {
  const nc = Math.max(1, ...rows.map(r => r.length));
  const cells = rows.map(r => { const a = r.slice(0, nc).map(v => String(v ?? '')); while (a.length < nc) a.push(''); return a; });
  const fs = 15;
  mctx.font = font(fs, true);
  const cols = [];
  for (let c = 0; c < nc; c++) {
    let m = 0;
    for (const row of cells) for (const ln of row[c].split('\n')) m = Math.max(m, mctx.measureText(ln).width);
    cols.push(m ? clamp(Math.ceil(m) + 20, 70, 280) : 120);
  }
  const t = { id: uid(), type: 'table', x: 0, y: 0, cols, cells, fs, hdr: 1, color: INK[0] };
  const L = tableLayout(t);
  t.x = rd(at.x - L.w / 2); t.y = rd(at.y - L.h / 2);
  return t;
}
function insertTable(rows, at) {
  const t = makeTable(rows, at || pastePoint());
  pushUndo(); items.push(t); byId.set(t.id, t);
  autoSelect(); selection = new Set([t.id]); changed();
  return t;
}
function parseHtmlTable(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const t = doc.querySelector('table'); if (!t) return null;
  return [...t.rows].slice(0, 500).map(tr => [...tr.cells].slice(0, 50).map(td => {
    td.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
    return td.textContent.replace(/[ \t\r\f\v ]+/g, ' ').replace(/ *\n */g, '\n').trim();
  })).filter(r => r.length);
}

// ---------- images ----------
function loadImgEl(file) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
}
async function prepImage(file) {
  let src; try { src = await createImageBitmap(file); } catch { src = await loadImgEl(file); }
  const w0 = src.width, h0 = src.height, s = Math.min(1, 2400 / Math.max(w0, h0));
  const ok = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type);
  if (s === 1 && ok && file.size < 5e6) return { blob: file, w: w0, h: h0 };
  const w = Math.round(w0 * s), h = Math.round(h0 * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h);
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise(r => c.toBlob(r, type, 0.88));
  return { blob, w, h };
}
const uploadBlob = blob => store.image(blob);
const isPdf = f => f && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''));
async function insertFiles(files, at) {
  if (readOnly) return;
  const list = [...files];
  for (const f of list.filter(isNotesFile)) await importNotesFile(f); // a dropped JasNotes file adds its notes
  for (const f of list.filter(isPdf)) await importPDF(f);
  const imgs = list.filter(f => !isPdf(f));
  if (imgs.length) await insertImages(imgs, at);
}
async function insertImages(files, at) {
  const list = [...files].filter(f => f && f.type && f.type.startsWith('image/'));
  if (!list.length) return;
  at = at || viewCenter();
  toast(list.length > 1 ? `Adding ${list.length} pictures…` : 'Adding picture…', 60000);
  const added = []; let off = 0;
  for (const f of list) {
    try {
      const { blob, w, h } = await prepImage(f);
      const url = await uploadBlob(blob);
      const G = pageGeom();
      const s = G ? Math.min(1, (G.w - 96) / w, (G.h - 96) / h) : Math.min(1, (Math.min(W, H) * 0.6 / cam.z) / Math.max(w, h));
      added.push({ id: uid(), type: 'image', x: rd(at.x - w * s / 2 + off), y: rd(at.y - h * s / 2 + off), w: rd(w * s), h: rd(h * s), src: url });
      off += 30 / cam.z;
    } catch (err) { toast('Couldn’t add picture: ' + err.message, 4000); return; }
  }
  hideToast();
  pushUndo(); items.push(...added); index();
  autoSelect(); selection = new Set(added.map(a => a.id)); changed();
}
let pictureAt = null; // set by "Insert picture here"; otherwise pictures land in the middle of the screen
$('#fileInput').addEventListener('change', e => { const f = [...e.target.files], at = pictureAt || viewCenter(); pictureAt = null; e.target.value = ''; if (f.length) insertFiles(f, at); });
addEventListener('focus', () => setTimeout(() => { pictureAt = null; }, 1500)); // picker closed without choosing
let pdfNewNote = false;
$('#pdfInput').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; const fresh = pdfNewNote; pdfNewNote = false; if (!f) return;
  if (fresh) { // Files → New → Import PDF: a new note named after the file, with pages
    await newBoard({ name: f.name.replace(/\.pdf$/i, '').slice(0, 120) || 'PDF', paper: 'auto', page: { size: 'letter', landscape: false, count: 1 }, bg: 'blank', folder: prefs.folderView || '' });
    closeDrawer();
  }
  importPDF(f);
});

// ---------- page-sized pieces (PDF import, "Split into pages") ----------
// Where new pieces go: page boards fill new pages after the last page with something on it;
// infinite boards stack them in a column to the right of everything else.
function pieceStart(list) {
  const G = pageGeom(), all = list.length ? unionBBox(list) : null;
  let at = 0;
  if (G) for (const it of list) { const b = bbox(it); at = Math.max(at, pageIdx(G, b.y + b.h / 2) + 1); }
  return { G, at, x: null, y: all ? all.y : toWorld(0, 100).y, right: all ? all.x + all.w + 120 : null, aspect: G ? G.h / G.w : 11 / 8.5 };
}
function placePiece(it, st) {
  if (st.G && st.at < 500) { // the page takes the piece's own size and orientation
    const pw = clamp(Math.round(it.w), 100, 5000), ph = clamp(Math.round(it.h), 100, 5000);
    board.page.count = Math.max(board.page.count, st.at + 1);
    sizesOf()[st.at] = [pw, ph]; tidySizes(); // kept even if the notebook size changes later
    const r = pageRect(st.at, pageGeom()); it.x = r.x; it.y = r.y; it.w = r.w; it.h = r.h;
    st.at++;
  } else {
    if (st.x === null) st.x = st.right != null ? st.right : viewCenter().x - it.w / 2;
    it.x = rd(st.x); it.y = rd(st.y); st.y += it.h + 30;
  }
}
function showPiece(it, st) { // bring the first new piece into view, fitted to the screen width
  cam.z = clamp(Math.min((W - (st.G ? 80 : 120)) / it.w, st.G ? 1.6 : 1.5), ZMIN, ZMAX);
  cam.x = it.x + it.w / 2 - W / 2 / cam.z; cam.y = it.y - (st.G ? 70 : 90) / cam.z; camChanged();
}
// Cut a tall picture (canvas c, wPt x hPt in board units) into pieces about one page (aspect = h/w) tall.
// Each cut goes through the calmest row near the target height, so it doesn't slice through writing.
const isTall = (w, h, aspect) => h / w > aspect * 1.3;
function slicePieces(c, wPt, hPt, aspect) {
  if (!isTall(wPt, hPt, aspect)) return [{ cv: c, h: hPt }];
  const k = c.height / hPt, target = Math.round(wPt * aspect * k), cx = c.getContext('2d', { willReadFrequently: true });
  const out = []; let y0 = 0;
  while (c.height - y0 > target * 1.15) {
    const lo = y0 + Math.round(target * 0.8), hi = Math.min(c.height - 1, y0 + Math.round(target * 1.05));
    const data = cx.getImageData(0, lo, c.width, hi - lo + 1).data, step = Math.max(1, Math.round(c.width / 400)) * 4;
    let best = hi, bestScore = Infinity;
    for (let r = 0; r <= hi - lo; r++) {
      let score = 0, prev = -1;
      for (let i = r * c.width * 4; i < (r + 1) * c.width * 4; i += step) { const l = data[i] * 3 + data[i + 1] * 6 + data[i + 2]; if (prev >= 0) score += Math.abs(l - prev); prev = l; }
      score += Math.abs(lo + r - (y0 + target)) * 0.5; // prefer cuts near a full page
      if (score < bestScore) { bestScore = score; best = lo + r; }
    }
    out.push(best - y0); y0 = best;
  }
  out.push(c.height - y0);
  let y = 0;
  return out.map(hpx => {
    const p = document.createElement('canvas'); p.width = c.width; p.height = hpx;
    p.getContext('2d').drawImage(c, 0, y, c.width, hpx, 0, 0, c.width, hpx); y += hpx;
    return { cv: p, h: hpx / k };
  });
}
// Split a tall picture or PDF page that's already on the board into page-sized pages.
async function splitIntoPages(it) {
  const G = pageGeom(), aspect = G ? G.h / G.w : 11 / 8.5;
  if (!it || it.type !== 'image' || !isTall(it.w, it.h, aspect)) return toast('That picture isn’t taller than a page', 2500);
  toast('Splitting into pages…', 0);
  try {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('couldn’t load the picture')); im.src = it.src; });
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const cx = c.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(img, 0, 0);
    const parts = slicePieces(c, it.w, it.h, aspect), out = [];
    const st = G ? pieceStart(items.filter(x => x !== it)) : { G: null, x: it.x, y: it.y, aspect };
    for (let k = 0; k < parts.length; k++) {
      const blob = await new Promise(r => parts[k].cv.toBlob(r, 'image/jpeg', 0.92));
      const p = { id: uid(), type: 'image', w: rd(it.w), h: rd(parts[k].h), src: await uploadBlob(blob), part: k + 1 };
      for (const key of ['locked', 'pdf', 'page', 'layer']) if (it[key] != null) p[key] = it[key];
      out.push(p);
    }
    pushUndo();
    const at = items.indexOf(it); items.splice(at < 0 ? 0 : at, at < 0 ? 0 : 1, ...out); byId.delete(it.id);
    out.forEach(p => { placePiece(p, st); byId.set(p.id, p); });
    selection.clear(); index(); changed(); showPiece(out[0], st); syncMenu();
    toast(`Split into ${out.length} pages`, 2500);
  } catch (err) { toast('Couldn’t split it: ' + (err && err.message || err), 4000); }
}

// ---------- PDF import ----------
// pdf.js is served from this server (/vendor/pdfjs). Each page becomes a locked picture
// behind your ink, so you can write and highlight on it like GoodNotes.
let pdfjsP = null;
function loadPdfjs() {
  if (!pdfjsP) pdfjsP = import('/vendor/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs'; return m; });
  return pdfjsP;
}
async function importPDF(file) {
  if (!board) return;
  if (file.size > 500e6) return toast('That PDF is over 500 MB — too large to import', 4000);
  commitEdit();
  let pdfjs;
  try { pdfjs = await loadPdfjs(); } catch (err) { pdfjsP = null; return toast('Couldn’t load the PDF reader: ' + err.message, 4000); }
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true, useSystemFonts: false,
    standardFontDataUrl: '/vendor/pdfjs/standard_fonts/', cMapUrl: '/vendor/pdfjs/cmaps/', cMapPacked: true,
  });
  task.onPassword = async (update, reason) => {
    const pw = await promptDialog(reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD ? 'Wrong password — try again' : 'This PDF is password-protected', '', 'Open', 'password');
    if (pw == null) task.destroy(); else update(pw);
  };
  let doc;
  try { doc = await task.promise; } catch (err) {
    if (err && /destroy|PasswordException/i.test(String(err.name) + String(err.message))) return;
    return toast('Couldn’t open that PDF: ' + (err && err.message || err), 4000);
  }
  const MAX = 300, n = Math.min(doc.numPages, MAX);
  let cancelled = false;
  const name = file.name.replace(/\.pdf$/i, '').slice(0, 120) || 'PDF';
  openDialog(`<h2>Importing “${esc(name)}”</h2><p class="muted" style="margin:0" id="pdfMsg">Page 0 of ${n}</p><div class="progress"><i id="pdfBar"></i></div><div class="btns"><button class="btn" data-x>Stop</button></div>`,
    (card, close) => { card.querySelector('[data-x]').onclick = () => { cancelled = true; close(null); }; });
  const st = pieceStart(items);
  let done = 0, made = 0;
  pushUndo();
  try {
    for (let i = 1; i <= n && !cancelled; i++) {
      const page = await doc.getPage(i);
      const vp1 = page.getViewport({ scale: 1 });
      // sharp enough to print (~300 dpi), but kept under ~12 megapixels so long pages still render on phones
      const scale = Math.min(3, 3300 / Math.min(vp1.width, vp1.height), Math.sqrt(12e6 / (vp1.width * vp1.height)), 16000 / Math.max(vp1.width, vp1.height));
      const vp = page.getViewport({ scale });
      const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      const cx = c.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: cx, viewport: vp }).promise;
      page.cleanup();
      // a very tall PDF page (a long scrolling note) is cut into page-sized pieces, each on its own page
      const parts = slicePieces(c, vp1.width, vp1.height, st.aspect);
      for (let k = 0; k < parts.length && !cancelled; k++) {
        const pc = parts[k];
        const blob = await new Promise(r => pc.cv.toBlob(r, 'image/jpeg', 0.92));
        if (pc.cv !== c) pc.cv.width = pc.cv.height = 0;
        const url = await uploadBlob(blob);
        const it = { id: uid(), type: 'image', w: rd(vp1.width), h: rd(pc.h), src: url, locked: 1, pdf: name, page: i };
        if (parts.length > 1) it.part = k + 1;
        placePiece(it, st);
        items.unshift(it); byId.set(it.id, it);
        if (!made++) showPiece(it, st);
        markDirty(); requestRender();
      }
      c.width = c.height = 0;
      done = i;
      const msg = document.getElementById('pdfMsg'), bar = document.getElementById('pdfBar');
      if (msg) msg.textContent = `Page ${i} of ${n}`; if (bar) bar.style.width = (i / n * 100) + '%';
    }
  } catch (err) {
    toast('PDF import stopped: ' + (err && err.message || err), 5000);
  } finally {
    doc.destroy();
    if (!$('#dialog').hidden && document.getElementById('pdfMsg')) closeDialog(null);
  }
  if (!done) { undoStack.pop(); updateUndo(); return; }
  syncMenu(); updateSubbar();
  const more = doc.numPages > MAX ? ` (first ${MAX} of ${doc.numPages})` : '';
  const split = made > done ? ` onto ${made} pages (long pages were split)` : '';
  toast(`Imported ${done} page${done > 1 ? 's' : ''}${split}${more}. Pages are locked so you can write on them — press and hold one and choose Unlock to move it.`, 5000);
}

// ---------- clipboard ----------
function copyData() {
  const sel = selItems(); if (!sel.length) return null;
  const ids = new Set(sel.map(i => i.id));
  const out = sel.map(it => {
    const c = clone(it);
    if (c.type === 'line') freeEnds(c, it, id => !ids.has(id));
    return c;
  });
  const human = sel.map(i => i.type === 'table' ? i.cells.map(r => r.join('\t')).join('\n') : (i.text || '')).filter(Boolean).join('\n\n') || '[JasNotes items]';
  return { human, data: { jasnotes: 1, items: out } };
}
// clipFresh: you copied in JasNotes and haven't been to another app since, so the clipboard still
// holds that copy even when the browser won't let us read it.
let clipFresh = false;
function rememberClip(c) { clipFresh = true; try { localStorage.setItem('jn-clip', JSON.stringify(c)); } catch {} }
addEventListener('blur', () => { clipFresh = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) clipFresh = false; });
function storedClip() { try { return JSON.parse(localStorage.getItem('jn-clip') || 'null'); } catch { return null; } }
function pasteItems(data, at, offset) {
  const src = (data.items || []).filter(i => i && i.type);
  if (!src.length) return;
  const map = new Map();
  const gmap = new Map();
  const out = src.map(i => { const c = clone(i), nid = uid(); map.set(c.id, nid); c.id = nid; if (c.grp) { if (!gmap.has(c.grp)) gmap.set(c.grp, uid()); c.grp = gmap.get(c.grp); } return c; });
  for (const c of out) if (c.type === 'line') for (const k of ['a', 'b']) if (c[k].id) c[k] = map.has(c[k].id) ? { id: map.get(c[k].id) } : { x: 0, y: 0 };
  out.forEach(c => byId.set(c.id, c));
  const B = unionBBox(out);
  const dx = offset != null ? offset : at.x - (B.x + B.w / 2), dy = offset != null ? offset : at.y - (B.y + B.h / 2);
  for (const c of out) translateFrom(c, clone(c), dx, dy);
  pushUndo(); items.push(...normalize(out)); index();
  autoSelect(); selection = new Set(out.map(o => o.id)); changed();
}
function insertText(text, at) {
  at = at || pastePoint();
  const fs = prefs.textSize, long = text.split('\n').some(l => l.length > 70);
  const it = { id: uid(), type: 'text', x: rd(at.x), y: rd(at.y), w: long ? 520 : 0, auto: long ? 0 : 1, text, fs, color: prefs.textColor, ...textFF() };
  pushUndo(); items.push(it); byId.set(it.id, it);
  autoSelect(); selection = new Set([it.id]); changed();
}
function pasteContent(html, text, at) {
  at = at || pastePoint();
  const clip = storedClip();
  if (clip && text && text === clip.human) return pasteItems(clip.data, at);
  if (html && /<table/i.test(html)) { const rows = parseHtmlTable(html); if (rows && rows.length) return insertTable(rows, at); }
  if (text && text.includes('\t')) return insertTable(text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t')), at);
  if (text && text.trim()) return insertText(text.replace(/\r/g, ''), at);
}
const typing = () => { // only fields you type into (a focused checkbox or slider still lets Esc and shortcuts through)
  const a = document.activeElement;
  return a === editor || (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button'].includes(a.type)))) || !$('#dialog').hidden;
};
document.addEventListener('copy', e => { if (typing()) { clipFresh = false; return; } const c = copyData(); if (!c) return; e.preventDefault(); e.clipboardData.setData('text/plain', c.human); rememberClip(c); toast('Copied', 900); });
document.addEventListener('cut', e => { if (typing()) return; const c = copyData(); if (!c) return; e.preventDefault(); e.clipboardData.setData('text/plain', c.human); rememberClip(c); deleteSelection(); });
document.addEventListener('paste', e => {
  if (typing() || readOnly) return;
  const dt = e.clipboardData; if (!dt) return;
  e.preventDefault();
  const files = [...dt.files].filter(f => f.type.startsWith('image/') || isPdf(f));
  if (files.length) return insertFiles(files, pastePoint());
  pasteContent(dt.getData('text/html'), dt.getData('text/plain'));
});
// Paste button. Phones usually refuse to let a web page read the clipboard on its own, and there is
// no Ctrl+V. So: try the clipboard API; if it's blocked or gives nothing, open a paste box where the
// phone's own long-press "Paste" (or the keyboard's clipboard) works without any permission.
async function readClipboard() {
  if (!window.isSecureContext || !navigator.clipboard) return null;
  try {
    if (navigator.clipboard.read) {
      for (const ci of await navigator.clipboard.read()) {
        const img = ci.types.find(t => t.startsWith('image/'));
        if (img) return { files: [new File([await ci.getType(img)], 'pasted', { type: img })] };
        const html = ci.types.includes('text/html') ? await (await ci.getType('text/html')).text() : '';
        const text = ci.types.includes('text/plain') ? await (await ci.getType('text/plain')).text() : '';
        if (html || text) return { html, text };
      }
      return null;
    }
    const text = await navigator.clipboard.readText();
    return text ? { text } : null;
  } catch { return null; }
}
let lastPaste = null;
function nudgePaste(at) {
  const same = lastPaste && Math.abs(lastPaste.x - at.x) < 1 && Math.abs(lastPaste.y - at.y) < 1 && Date.now() - lastPaste.t < 60000;
  const n = same ? lastPaste.n + 1 : 0;
  lastPaste = { x: at.x, y: at.y, t: Date.now(), n };
  return { x: at.x + n * 28 / cam.z, y: at.y + n * 28 / cam.z };
}
function handlePasted(got, at) {
  at = nudgePaste(at);
  if (got.files && got.files.length) return insertFiles(got.files, at);
  pasteContent(got.html || '', got.text || '', at);
}
async function pasteHere(at) {
  const got = await readClipboard(), clip = storedClip();
  if (got) return handlePasted(got, at);
  if (clipFresh && clip && clip.data) return pasteItems(clip.data, nudgePaste(at));
  openPasteBox(at);
}
$('#btnPaste').addEventListener('click', () => pasteHere(viewCenter()));
function openPasteBox(at) {
  const clip = storedClip();
  openDialog(`<h2>Paste</h2><p class="muted" style="margin:0">Press and hold inside the box, then tap <b>Paste</b>. (On a keyboard, Ctrl/⌘+V.)</p>
    <div id="pasteBox" class="paste-box" contenteditable="true" aria-label="Paste here"></div>
    ${clip && clip.data ? '<button class="btn wide" data-clip>Paste what you copied in JasNotes</button>' : ''}
    <div class="btns"><button class="btn" data-x>Cancel</button></div>`, (card, close) => {
    const box = card.querySelector('#pasteBox');
    setTimeout(() => box.focus(), 50);
    let done = false;
    const finish = got => { if (done) return; done = true; close(true); handlePasted(got, at); };
    box.addEventListener('paste', e => {
      e.preventDefault();
      const dt = e.clipboardData; if (!dt) return;
      const files = [...dt.files].filter(f => f.type.startsWith('image/') || isPdf(f));
      if (files.length) return finish({ files });
      const html = dt.getData('text/html'), text = dt.getData('text/plain');
      if (html || text) finish({ html, text });
    });
    // some keyboards (e.g. Gboard's clipboard strip) insert content without a paste event
    box.addEventListener('input', async () => {
      const img = box.querySelector('img');
      if (img && img.src) {
        try { const b = await (await fetch(img.src)).blob(); if (b.type.startsWith('image/')) return finish({ files: [new File([b], 'pasted', { type: b.type })] }); } catch {}
      }
      const text = box.innerText.trim();
      if (text) finish({ text: box.innerText.replace(/\n$/, ''), html: box.querySelector('table') ? box.innerHTML : '' });
    });
    const cb = card.querySelector('[data-clip]');
    if (cb) cb.onclick = () => { done = true; close(true); pasteItems(clip.data, nudgePaste(at)); };
    card.querySelector('[data-x]').onclick = () => close(null);
  });
}
cv.addEventListener('dragover', e => e.preventDefault());
cv.addEventListener('drop', e => {
  e.preventDefault();
  const at = toWorld(e.clientX, e.clientY), files = [...(e.dataTransfer.files || [])];
  if (files.length) insertFiles(files, at);
  else pasteContent(e.dataTransfer.getData('text/html'), e.dataTransfer.getData('text/plain'), at);
});

// ---------- item operations ----------
function deleteIds(ids) {
  const set = new Set(ids); if (!set.size) return;
  commitEdit(); pushUndo();
  for (const it of items) {
    if (it.type !== 'line' || set.has(it.id)) continue;
    const P = linePts(it);
    if (it.a.id && set.has(it.a.id)) it.a = { x: rd(P[0].x), y: rd(P[0].y) };
    if (it.b.id && set.has(it.b.id)) it.b = { x: rd(P[P.length - 1].x), y: rd(P[P.length - 1].y) };
  }
  items = items.filter(i => !set.has(i.id)); index();
  selection.clear(); changed();
}
const deleteSelection = () => deleteIds([...selection]);
function groupSel() {
  if (selItems().length < 2) return;
  pushUndo(); const g = uid();
  for (const it of selItems()) it.grp = g;
  changed(); toast('Grouped: tap any part to select them all', 1400);
}
function ungroupSel() {
  const gs = new Set(selItems().map(i => i.grp).filter(Boolean)); if (!gs.size) return;
  pushUndo(); for (const it of items) if (gs.has(it.grp)) delete it.grp;
  changed();
}
// ---------- layer manager ----------
function normLayers(a) {
  if (!Array.isArray(a) || !a.length) return DEFAULT_LAYERS();
  return a.slice(0, 20).map((L, i) => ({ id: String(L.id || uid()), name: String(L.name || 'Layer ' + (i + 1)).slice(0, 40), op: Math.min(1, Math.max(0.05, +L.op || 1)), hidden: !!L.hidden }));
}
function layerRow(L) {
  const pct = Math.round(L.op * 100), sel = selItems().length > 0;
  return `<div class="lyr${L.hidden ? ' off' : ''}" data-id="${esc(L.id)}">
    <div class="lyr-top">
      <button class="chip${L.hidden ? '' : ' on'}" data-lact="vis" aria-pressed="${!L.hidden}">${L.hidden ? 'Hidden' : 'Visible'}</button>
      <input class="lyr-name" value="${esc(L.name)}" data-lact="name" maxlength="40" aria-label="Layer name">
    </div>
    <div class="slrow lyr-op"><input type="range" min="5" max="100" step="5" value="${pct}" data-lact="op" aria-label="${esc(L.name)} opacity"><span class="slval">${pct}%</span></div>
    <div class="lyr-acts">
      <button class="chip" data-lact="take"${sel ? '' : ' disabled'}>Move selection here</button>
      <button class="chip" data-lact="up" aria-label="Move layer up">↑</button>
      <button class="chip" data-lact="down" aria-label="Move layer down">↓</button>
      <button class="chip" data-lact="del"${layers.length < 2 ? ' disabled' : ''}>Delete</button>
    </div>
  </div>`;
}
function layerDialogHTML() {
  return `<h2>Layers</h2><p class="muted" style="margin:0">Top layer is in front. Hidden layers can't be selected or edited. Opacity applies to everything on a layer.</p>
  <div class="lyr-list">${layers.slice().reverse().map(layerRow).join('')}</div>
  <div class="btns" style="flex-wrap:wrap"><button class="btn" data-lact="add">+ Add layer</button><button class="btn primary" data-lact="done">Done</button></div>`;
}
function openLayers() {
  $('#dialogCard').classList.add('wide');
  openDialog(layerDialogHTML(), (card, close) => {
    const repaint = () => { card.innerHTML = layerDialogHTML(); };
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-lact]'); if (!b || b.disabled || b.type === 'range') return;
      const L = layers.find(x => x.id === b.closest('.lyr')?.dataset.id), a = b.dataset.lact, i = L ? layers.indexOf(L) : -1;
      if (a === 'done') return close();
      if (a === 'add') layers.push({ id: uid(), name: 'Layer ' + (layers.length + 1), op: 1, hidden: false });
      else if (!L) return;
      else if (a === 'vis') {
        L.hidden = !L.hidden;
        if (L.hidden) selection = new Set([...selection].filter(id => { const it = byId.get(id); return !it || visible(it); }));
      }
      else if (a === 'take') { pushUndo(); for (const it of selItems()) it.layer = L.id; }
      else if (a === 'up' && i < layers.length - 1) [layers[i], layers[i + 1]] = [layers[i + 1], layers[i]];
      else if (a === 'down' && i > 0) [layers[i], layers[i - 1]] = [layers[i - 1], layers[i]];
      else if (a === 'del' && layers.length > 1) {
        pushUndo(); const to = layers.find(x => x !== L);
        for (const it of items) if (it.layer === L.id) it.layer = to.id;
        layers = layers.filter(x => x !== L);
      }
      else return;
      markDirty(); updateSubbar(); requestRender(); repaint();
    });
    card.addEventListener('change', e => {
      const t = e.target; if (t.dataset.lact !== 'name') return;
      const L = layers.find(x => x.id === t.closest('.lyr')?.dataset.id); if (!L) return;
      L.name = t.value.trim().slice(0, 40) || L.name; markDirty(); repaint();
    });
    card.addEventListener('input', e => {
      const t = e.target; if (t.dataset.lact !== 'op') return;
      const L = layers.find(x => x.id === t.closest('.lyr')?.dataset.id); if (!L) return;
      L.op = +t.value / 100; t.nextElementSibling.textContent = t.value + '%';
      markDirty(); requestRender();
    });
  }).then(() => $('#dialogCard').classList.remove('wide'));
}
function duplicate() { const c = copyData(); if (c) pasteItems(c.data, null, 24 / cam.z); }
function copySel() {
  const c = copyData(); if (!c) return;
  rememberClip(c);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.human).catch(() => {});
  toast('Copied — press and hold empty space to paste', 1800);
}
function cutSel() { const c = copyData(); if (!c) return; rememberClip(c); deleteSelection(); toast('Cut — press and hold empty space to paste', 1800); }
function lockSel() { pushUndo(); for (const it of selItems()) it.locked = 1; selection.clear(); changed(); syncMenu(); toast('Locked — press and hold it (or right-click) and choose Unlock', 2400); }
function reorder(front) {
  const sel = items.filter(i => selection.has(i.id)); if (!sel.length) return;
  pushUndo();
  const rest = items.filter(i => !selection.has(i.id));
  items = front ? [...rest, ...sel] : [...sel, ...rest]; changed();
}
function applyProp(prop, v) {
  const ed = editing && byId.get(editing.id), sel = selItems().length ? selItems() : ed ? [ed] : []; // no selection: the text being typed in
  if (!sel.length) return;
  pushUndo();
  for (const it of sel) {
    switch (prop) {
      case 'color': if (!(it.type === 'shape' && it.kind === 'sticky') && it.type !== 'image') it.color = v; break;
      case 'fill': if (it.type === 'shape') it.fill = v; break;
      case 'stickyfill': if (it.type === 'shape' && it.kind === 'sticky') it.fill = v; break;
      case 'kind': if (it.type === 'shape' && it.kind !== 'sticky') it.kind = v; break;
      case 'arrow': if (it.type === 'line') { it.arrow = v; prefs.arrow = v; } break;
      case 'route': if (it.type === 'line') { it.route = v; prefs.route = v; } break;
      case 'pin': if (it.type === 'line' && it.free) {
        if (v === '1') delete it.noPin;
        else { const P = linePts(it); it.noPin = 1; it.a = { x: rd(P[0].x), y: rd(P[0].y) }; it.b = { x: rd(P[P.length - 1].x), y: rd(P[P.length - 1].y) }; } // let go of anything pinned
      } break;
      case 'hs': if (it.type === 'line') { if (+v === 1) delete it.hs; else it.hs = +v; } break;
      case 'dash': if (it.type === 'line' || (it.type === 'stroke' && !it.hl) || (it.type === 'shape' && it.kind !== 'sticky' && it.kind !== 'tape')) { if (v) it.dash = v; else delete it.dash; } break;
      case 'fs': if (['text', 'shape', 'table', 'line'].includes(it.type)) { it.fs = stepFs(it.fs || (it.type === 'line' ? 14 : 16), +v); autoGrow(it); } break;
      case 'ff': if (['text', 'shape', 'table', 'line'].includes(it.type)) { if (v && v !== 'sans') it.ff = v; else delete it.ff; autoGrow(it); } break;
      case 'sw': if (it.type === 'line' || (it.type === 'shape' && it.kind !== 'sticky')) it.sw = +v; else if (it.type === 'stroke') it.size = rd(Math.max(0.5, it.size * (+v > 2 ? 1.5 : 0.67))); break;
    }
  }
  savePrefs(); changed();
  if (editing) layoutEditor();
}
// ---------- copy style (format painter) ----------
// Copy style takes one thing's colour, fill, line, dash, opacity, text and arrow style. While it's on,
// each tap pastes that style onto what you tap (its whole group); Esc or a tap on empty space stops.
let styleClip = null, painter = false;
const isSticky = it => it.type === 'shape' && it.kind === 'sticky';
const dashOK = it => it.type === 'line' || (it.type === 'stroke' && !it.hl) || (it.type === 'shape' && it.kind !== 'sticky' && it.kind !== 'tape');
const textOK = it => ['text', 'shape', 'table', 'line'].includes(it.type);
function styleOf(it) {
  const st = { op: it.op ?? 1 };
  if (it.color && it.type !== 'image' && !isSticky(it)) st.color = it.color;
  if (isSticky(it)) st.sticky = it.fill;
  else if (it.type === 'shape' && it.kind !== 'tape') st.fill = it.fill || 'none';
  if (it.type === 'stroke' && !it.hl) st.w = it.size;
  else if (it.type === 'line' || (it.type === 'shape' && !isSticky(it) && it.kind !== 'tape')) st.w = it.sw || 2;
  if (dashOK(it)) st.dash = it.dash || '';
  if (textOK(it)) { if (it.fs) st.fs = it.fs; st.ff = it.ff || ''; }
  if (it.type === 'line') { st.arrow = it.arrow; st.hs = it.hs || 1; }
  return st;
}
function applyStyle(it, st) {
  if (st.color && it.type !== 'image' && !isSticky(it)) it.color = st.color;
  if (isSticky(it)) { if (st.sticky) it.fill = st.sticky; }
  else if (it.type === 'shape' && it.kind !== 'tape' && st.fill) it.fill = st.fill;
  if (st.w) { if (it.type === 'line' || (it.type === 'shape' && !isSticky(it) && it.kind !== 'tape')) it.sw = st.w; else if (it.type === 'stroke' && !it.hl) it.size = st.w; }
  if (st.dash != null && dashOK(it)) { if (st.dash) it.dash = st.dash; else delete it.dash; }
  if (st.op >= 0.999) delete it.op; else if (st.op != null) it.op = st.op;
  if (textOK(it) && (st.fs || st.ff != null)) { if (st.fs) it.fs = st.fs; if (st.ff) it.ff = st.ff; else if (st.ff === '') delete it.ff; autoGrow(it); }
  if (it.type === 'line' && st.arrow) { it.arrow = st.arrow; if (st.hs === 1) delete it.hs; else it.hs = st.hs; }
}
function copyStyle() {
  const sel = selItems(); if (!sel.length) return toast('Select something to copy its style', 1400);
  styleClip = styleOf(sel[0]); painter = true; updateSubbar();
  toast('Style copied: tap things to paste it · Esc to stop', 2600);
}
function pasteStyle(list) {
  if (!styleClip) return toast('Copy a style first', 1200);
  list = list.filter(it => it && !it.locked); if (!list.length) return toast('Select something to paste the style onto', 1400);
  pushUndo(); for (const it of list) applyStyle(it, styleClip); changed();
}
function stopPainter() { if (!painter) return; painter = false; updateSubbar(); toast('Done pasting style', 900); }
function useColour() { // the selected thing's colour becomes your pen, text and arrow colour
  const it = selItems()[0]; if (!it) return;
  const c = isSticky(it) ? it.fill : it.type === 'shape' && it.fill && it.fill !== 'none' && !it.color ? it.fill : it.color;
  if (!c || c === 'none') return toast('That has no colour to copy', 1200);
  prefs.penColor = prefs.textColor = prefs.arrowColor = c; noteColor('penColor', c); savePrefs(); updateDots(); updateSubbar();
  toast('Pen colour set', 1000);
}
// crop rectangles are stored in source-image fractions; the crop dialog works in the rotated view
function srcToView(c, rot) {
  if (rot === 90) return { x: 1 - (c.y + c.h), y: c.x, w: c.h, h: c.w };
  if (rot === 180) return { x: 1 - (c.x + c.w), y: 1 - (c.y + c.h), w: c.w, h: c.h };
  if (rot === 270) return { x: c.y, y: 1 - (c.x + c.w), w: c.h, h: c.w };
  return { ...c };
}
function viewToSrc(v, rot) {
  if (rot === 90) return { x: v.y, y: 1 - (v.x + v.w), w: v.h, h: v.w };
  if (rot === 180) return { x: 1 - (v.x + v.w), y: 1 - (v.y + v.h), w: v.w, h: v.h };
  if (rot === 270) return { x: 1 - (v.y + v.h), y: v.x, w: v.h, h: v.w };
  return { ...v };
}
function rotateImages(dir) {
  const imgs = selItems().filter(i => i.type === 'image'); if (!imgs.length) return;
  pushUndo();
  for (const it of imgs) {
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    it.rot = ((it.rot || 0) + (dir > 0 ? 90 : 270)) % 360; if (!it.rot) delete it.rot;
    [it.w, it.h] = [it.h, it.w]; it.x = rd(cx - it.w / 2); it.y = rd(cy - it.h / 2);
  }
  changed();
}
async function cropImage(it) {
  const r = getImg(it.src); if (!r.ok) return toast('The picture is still loading');
  const iw = r.img.naturalWidth, ih = r.img.naturalHeight, rot = it.rot || 0;
  const VW = rot % 180 ? ih : iw, VH = rot % 180 ? iw : ih;
  const v0 = srcToView(it.crop || FULL, rot);
  const v = await openDialog(`<h2>Crop picture</h2><div class="crop-wrap" id="cropWrap"><canvas id="cropCv"></canvas><div class="crop-box" id="cropBox"><i data-h="0"></i><i data-h="1"></i><i data-h="2"></i><i data-h="3"></i></div></div>
    <div class="btns"><button class="btn" data-reset>Whole picture</button><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Crop</button></div>`, (card, close) => {
    const cvs = card.querySelector('#cropCv'), box = card.querySelector('#cropBox'), wrap = card.querySelector('#cropWrap');
    const k = Math.min(1, 1400 / Math.max(VW, VH));
    cvs.width = Math.round(VW * k); cvs.height = Math.round(VH * k);
    const cx = cvs.getContext('2d'); cx.translate(cvs.width / 2, cvs.height / 2); cx.rotate(rot * Math.PI / 180);
    const dw = (rot % 180 ? cvs.height : cvs.width), dh = (rot % 180 ? cvs.width : cvs.height);
    cx.drawImage(r.img, -dw / 2, -dh / 2, dw, dh);
    let c = { ...v0 }, drag = null;
    const place = () => Object.assign(box.style, { left: c.x * 100 + '%', top: c.y * 100 + '%', width: c.w * 100 + '%', height: c.h * 100 + '%' });
    place();
    wrap.addEventListener('pointerdown', e => {
      e.preventDefault(); const h = e.target.dataset.h;
      drag = { h: h == null ? (e.target === box ? 'move' : null) : +h, sx: e.clientX, sy: e.clientY, s: { ...c } };
      if (drag.h === null) drag = null; else wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = (e.clientX - drag.sx) / wrap.clientWidth, dy = (e.clientY - drag.sy) / wrap.clientHeight, s0 = drag.s, MIN = 0.04;
      if (drag.h === 'move') { c.x = clamp(s0.x + dx, 0, 1 - s0.w); c.y = clamp(s0.y + dy, 0, 1 - s0.h); }
      else {
        let l = s0.x, t = s0.y, rr = s0.x + s0.w, b = s0.y + s0.h;
        if (drag.h === 0 || drag.h === 3) l = clamp(l + dx, 0, rr - MIN); else rr = clamp(rr + dx, l + MIN, 1);
        if (drag.h === 0 || drag.h === 1) t = clamp(t + dy, 0, b - MIN); else b = clamp(b + dy, t + MIN, 1);
        c = { x: l, y: t, w: rr - l, h: b - t };
      }
      place();
    });
    wrap.addEventListener('pointerup', () => { drag = null; });
    card.querySelector('[data-reset]').onclick = () => { c = { ...FULL }; place(); };
    card.querySelector('[data-x]').onclick = () => close(null);
    card.querySelector('[data-ok]').onclick = () => close(c);
  });
  if (!v) return;
  const k = it.w / (v0.w * VW); // world units per source pixel, unchanged by cropping
  pushUndo();
  it.x = rd(it.x + (v.x - v0.x) * VW * k); it.y = rd(it.y + (v.y - v0.y) * VH * k);
  it.w = rd(v.w * VW * k); it.h = rd(v.h * VH * k);
  const sc = viewToSrc(v, rot), q = n => Math.round(n * 10000) / 10000;
  if (sc.w > 0.999 && sc.h > 0.999) delete it.crop; else it.crop = { x: q(sc.x), y: q(sc.y), w: q(sc.w), h: q(sc.h) };
  changed();
}
function tableOp(op) {
  const t = selItems()[0]; if (!t || t.type !== 'table') return;
  commitEdit(); pushUndo();
  const nc = t.cols.length;
  if (op === 'row+') t.cells.push(new Array(nc).fill(''));
  if (op === 'row-' && t.cells.length > 1) t.cells.pop();
  if (op === 'col+') { t.cols.push(120); t.cells.forEach(r => r.push('')); }
  if (op === 'col-' && nc > 1) { t.cols.pop(); t.cells.forEach(r => r.pop()); }
  if (op === 'hdr') t.hdr = t.hdr ? 0 : 1;
  changed();
}
function normalize(list) {
  const seen = new Set(), out = [];
  for (const it of list) {
    if (!it || typeof it !== 'object' || !it.type) continue;
    if (!it.id || seen.has(it.id)) it.id = uid();
    seen.add(it.id);
    if (it.type === 'table') {
      if (!Array.isArray(it.cols) || !it.cols.length) it.cols = [120];
      if (!Array.isArray(it.cells) || !it.cells.length) it.cells = [['']];
      it.cells = it.cells.map(r => { const a = (Array.isArray(r) ? r : []).slice(0, it.cols.length).map(v => v == null ? '' : String(v)); while (a.length < it.cols.length) a.push(''); return a; });
      it.fs = it.fs || 15;
    }
    if (it.type === 'stroke' && (!Array.isArray(it.pts) || !it.pts.length)) continue;
    if (it.type === 'line' && (!it.a || !it.b)) continue;
    out.push(it);
  }
  return out;
}

// ---------- tools & sub bar ----------
// Inserting things switches to Select for a moment; tapping empty space goes back.
let tempFrom = null, penReturn = null;
function autoSelect() {
  const prev = tool; setTool('select');
  if (prev !== 'select' && prev !== 'lasso' && prev !== 'hand') { tempFrom = prev; prefs.lastTool = prev; savePrefs(); }
}
function setTool(t) {
  if (t !== tool) ribOpts = false;
  if (t === 'table') return toggleTablePop();
  if (t === 'image') { closePopups(); $('#fileInput').click(); return; }
  commitEdit();
  if (t !== 'select' && t !== 'lasso') painter = false;
  tempFrom = null; penReturn = null; editingPal = null; tool = t; prefs.lastTool = t; savePrefs();
  if (t !== 'select' && t !== 'lasso') selection.clear();
  hoverTarget = hoverPin = null;
  $$('#toolbar .tool').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  syncInsertBtn(); syncTray();
  cv.className = { hand: 'c-hand', text: 'c-text', select: '', laser: 'c-none' }[t] ?? 'c-cross';
  closePopups(); updateSubbar(); requestRender();
  if (t === 'lasso' && !prefs.lassoSeen) { prefs.lassoSeen = true; savePrefs(); toast('Draw a loop around things to select them, then drag inside the selection to move it', 3500); }
}
// ---------- Insert menu (sticky note, connector, table, picture, PDF, tape, laser) ----------
const INSERT_TOOLS = ['sticky', 'connector', 'arrow', 'table', 'image', 'tape', 'laser'];
const RIB_VISIBLE = ['sticky', 'image']; // in the top bar these keep their own buttons; the rest sit behind Insert
const PLUS_ICON = '<svg viewBox="0 0 24 24" class="ins-plus"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>';
function syncInsertBtn() { // while an inserted tool is in use the button wears its icon
  const btn = $('#toolInsert'), on = INSERT_TOOLS.includes(tool) && !(ribbon() && RIB_VISIBLE.includes(tool)), src = on && $(`#insertPop [data-tool="${tool}"] svg`);
  btn.classList.toggle('on', !!src);
  const html = src ? src.outerHTML + '<i class="ins-badge">+</i>' : PLUS_ICON;
  if (btn._html !== html) { const first = btn._html === undefined; btn._html = html; btn.innerHTML = html; if (!first) btn.querySelector('svg')?.classList.add('t-swap-in'); } // Transitions.dev — Icon swap
  $$('#insertPop [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
}
function placeBeside(pop, anchor) { // next to a toolbar button, on the open side
  const r = anchor.getBoundingClientRect(), tb = $('#toolbar').getBoundingClientRect(), vertical = tb.height > tb.width;
  pop.hidden = false; const pr = pop.getBoundingClientRect();
  const onRight = tb.left > W / 2, onTop = tb.top < H / 2;
  pop.style.left = (vertical ? (onRight ? r.left - pr.width - 10 : r.right + 10) : clamp(r.left + r.width / 2 - pr.width / 2, 8, W - pr.width - 8)) + 'px';
  pop.style.top = (vertical ? clamp(r.top + r.height / 2 - pr.height / 2, 8, H - pr.height - 8) : (onTop ? r.bottom + 10 : r.top - pr.height - 10)) + 'px';
  growFrom(pop, r, vertical ? 0 : onTop ? -1 : 1);
}
/* Transitions.dev — Plus to menu morph (adapted): the menu's scale starts from the button that opened it.
   dir: -1 slides down from above, 1 rises from below, 0 none */
function growFrom(pop, r, dir = -1) {
  const left = parseFloat(pop.style.left) || 0, top = parseFloat(pop.style.top) || 0;
  pop.style.transformOrigin = `${Math.round(r.left + r.width / 2 - left)}px ${Math.round(r.top + r.height / 2 - top)}px`;
  pop.style.setProperty('--pop-dir', dir);
}
$('#toolInsert').addEventListener('click', e => {
  e.stopPropagation(); const pop = $('#insertPop'), show = pop.hidden;
  closePopups(); if (show) { placeBeside(pop, $('#toolInsert')); $('#toolInsert').setAttribute('aria-expanded', 'true'); }
});
$('#insertPop').addEventListener('click', e => {
  const b = e.target.closest('.mi'); if (!b) return;
  closePopups();
  if (b.dataset.ins === 'pdf') return $('#pdfInput').click();
  if (b.dataset.ins === 'shot') { $('#insertPop').hidden = true; return startSnip(); }
  optsTucked = false; setTool(b.dataset.tool);
});
// ---------- top bar: pen tray, tabs, toolbar style ----------
const TRAY_EXTRA = {
  highlighter: '<svg viewBox="0 0 24 48"><path d="M9 3h6l1.6 9H7.4z" fill="INK"/><path d="M9 3h6l-.6 2.2H9.6z" fill="#000" opacity=".18"/><path d="M6.6 12h10.8l.6 6H6z" fill="#3a3f47"/><rect x="6" y="18" width="12" height="33" rx="2.5" fill="url(#pkPearl)" stroke="#9aa1aa" stroke-width=".4"/><rect x="6" y="21" width="12" height="3" fill="INK"/></svg>',
  eraser: '<svg viewBox="0 0 24 48"><path d="M7 8q0-5 5-5t5 5v12H7z" fill="#f2a7b5"/><path d="M8.6 7q.4-2.6 2.6-3" stroke="#fff" stroke-width="1" opacity=".6" fill="none"/><rect x="6.4" y="20" width="11.2" height="5" fill="url(#pkSil)"/><rect x="6.4" y="25" width="11.2" height="26" rx="1.5" fill="#5b6270"/><rect x="7.8" y="26" width="1.2" height="24" rx=".6" fill="#fff" opacity=".22"/></svg>',
};
const PK_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="pkSil" x1="0" x2="1"><stop offset="0" stop-color="#7d838c"/><stop offset=".5" stop-color="#eef0f2"/><stop offset="1" stop-color="#666c75"/></linearGradient><linearGradient id="pkPearl" x1="0" x2="1"><stop offset="0" stop-color="#cfd4db"/><stop offset=".42" stop-color="#ffffff"/><stop offset="1" stop-color="#a3aab4"/></linearGradient></defs></svg>';
const inkOnBar = c => (uiDark && DARK_MAP[c.toLowerCase()]) || c; // pen icons sit on the bar: in dark mode show the ink as it looks there
function renderTray() {
  const ink = esc(inkOnBar(prefs.penColor || '#1f2328')), hl = esc(prefs.hlColor || '#ffd43b');
  const pens = [['ball', 'Ballpoint'], ['fountain', 'Fountain pen'], ['pencil', 'Pencil'], ['rainbow', 'Rainbow pen'], ['fade', 'Fading pen']]
    .map(([k, n]) => `<button class="ptray" data-pen="${k}" title="${n} (P)" aria-label="${n}">${PEN_ICONS[k].replaceAll('INK', ink).replace(/id="pk(\w+)"/g, 'id="tr$1"').replace(/url\(#pk(\w+)\)/g, 'url(#tr$1)')}</button>`).join('');
  $('#penTray').innerHTML = PK_DEFS + pens
    + `<button class="ptray" data-ptool="highlighter" title="Highlighter (M)" aria-label="Highlighter">${TRAY_EXTRA.highlighter.replaceAll('INK', hl)}</button>`
    + `<button class="ptray" data-ptool="eraser" title="Eraser (E)" aria-label="Eraser">${TRAY_EXTRA.eraser}</button>`;
  syncTray();
}
function syncTray() {
  const cur = prefs.penType || 'ball';
  $$('#penTray .ptray').forEach(b => {
    const on = b.dataset.ptool ? tool === b.dataset.ptool : tool === 'pen' && cur === b.dataset.pen; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    if (b.dataset.pen) b.classList.toggle('pt-mine', b.dataset.pen === cur); // only the pen you're using shows; tap it again to pick another kind
  });
}
// Tabs: the notes you have open, across the top
function tabName(id) { if (board && board.id === id) return board.name; const b = boardsList.find(x => x.id === id); return b ? b.name : null; }
function renderTabs() {
  if (!Array.isArray(prefs.tabs)) prefs.tabs = [];
  if (boardsList.length) prefs.tabs = prefs.tabs.filter(id => (board && board.id === id) || boardsList.some(b => b.id === id)); // notes deleted elsewhere
  $('#tabs').innerHTML = prefs.tabs.map(id => { const n = tabName(id) || 'Note', on = board && board.id === id;
    return `<div class="tab${on ? ' on' : ''}" data-tab="${esc(id)}"><button class="tname" title="${esc(n)}"${on ? ' aria-current="page"' : ''}>${esc(n)}</button><button class="tx" data-close="${esc(id)}" title="Close tab" aria-label="Close ${esc(n)}">×</button></div>`; }).join('');
  const cur = $('#tabs .tab.on'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function addTab(id) {
  if (share) return; // a shared note never joins your own tabs
  if (!Array.isArray(prefs.tabs)) prefs.tabs = [];
  if (!prefs.tabs.includes(id)) { prefs.tabs.push(id); while (prefs.tabs.length > 24) prefs.tabs.shift(); savePrefs(); }
  renderTabs();
}
function closeTab(id) {
  const i = prefs.tabs.indexOf(id); if (i < 0) return;
  prefs.tabs.splice(i, 1); savePrefs();
  if (board && board.id === id) { const next = prefs.tabs[i] || prefs.tabs[i - 1]; if (next) openBoard(next); else openDrawer(); }
  renderTabs();
}
$('#tabs').addEventListener('click', e => {
  const x = e.target.closest('[data-close]'); if (x) { e.stopPropagation(); return closeTab(x.dataset.close); }
  const t = e.target.closest('.tab'); if (t && (!board || t.dataset.tab !== board.id)) openBoard(t.dataset.tab);
});
$('#tabs').addEventListener('dblclick', e => { const t = e.target.closest('.tab.on'); if (t) $('#boardName').click(); }); // double-tap the open tab to rename
$('#tsBack').addEventListener('click', () => $('#btnMenu').click());
$('#tsNew').addEventListener('click', () => $('#btnNewBoard').click());
$('#tsPages').addEventListener('click', () => openPages());
$('#tsThumbs').addEventListener('click', () => { prefs.pagePanel = !prefs.pagePanel; savePrefs(); renderPagePanel(); syncMenu(); });
$('#ribColors').addEventListener('mousedown', e => e.preventDefault());
$('#ribColors').addEventListener('click', e => { // same buttons as the options panel, so hand them to its handler
  const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
  if (b.dataset.pick) return openColorPicker(b, { kind: b.dataset.pick, key: b.dataset.key });
  const r = b.getBoundingClientRect(), t = b.cloneNode(true);
  t.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;opacity:0;pointer-events:none`;
  $('#subbar').appendChild(t); t.click(); t.remove();
});
// top bar: fade an edge only while more tools sit past it
function updateRibbonFade() {
  const bar = $('#toolbar'), on = ribbon(), max = bar.scrollWidth - bar.clientWidth;
  bar.classList.toggle('ovf-r', on && bar.scrollLeft < max - 2);
  bar.classList.toggle('ovf-l', on && bar.scrollLeft > 2);
}
$('#toolbar').addEventListener('scroll', updateRibbonFade, { passive: true });
new ResizeObserver(updateRibbonFade).observe($('#toolbar'));
addEventListener('resize', updateRibbonFade);
// each tool shows its key in the corner (mouse and keyboard only; see .kh in app.css)
$$('#toolbar .tool[title]').forEach(b => { const m = b.title.match(/\(([A-Z])\b/); if (m && !b.querySelector('.kh')) b.insertAdjacentHTML('beforeend', `<span class="kh" aria-hidden="true">${m[1]}</span>`); });
function applyUI() { // the top bar or the floating toolbar
  const on = ribbon();
  document.body.classList.toggle('ribbon', on);
  const st = $('#saveState'); if (on && st.parentElement.id !== 'tabStrip') $('#tsNew').before(st); else if (!on && st.parentElement.id !== 'topbar') $('#topbar').appendChild(st);
  if (on) renderTray();
  $$('#uiSeg [data-ui]').forEach(b => b.classList.toggle('on', b.dataset.ui === (on ? 'ribbon' : 'float')));
  applyDock(); updateSubbar(); try { renderTabs(); } catch { /* before the notes list exists */ }
  updateRibbonFade();
}
new ResizeObserver(() => document.body.style.setProperty('--actw', $('#actions').offsetWidth + 'px')).observe($('#actions')); // tabs stop short of the buttons on the right, however many show
$('#uiSeg').addEventListener('click', e => { const b = e.target.closest('[data-ui]'); if (!b) return; prefs.ui = b.dataset.ui; savePrefs(); applyUI(); });
function updateDots() {
  for (const [t, col] of [['pen', tc(prefs.penColor)], ['highlighter', prefs.hlColor]]) { // the icon itself takes the ink colour (as it shows on this paper)
    const b = $(`#toolbar [data-tool="${t}"]`); if (!b) continue;
    const d = b.querySelector('.dot'); if (d) d.remove();
    b.classList.add('tinted'); b.style.setProperty('--tint', col);
    b.classList.toggle('low', contrast(col, uiDark ? '#202227' : '#fbfaf7') < 2.2); // outline pale/dark inks so the icon still shows
  }
  const b = $('#insertPop [data-tool="sticky"] svg'); if (b) b.style.fill = prefs.stickyColor;
  { const key = prefs.penColor + prefs.hlColor + uiDark; if (ribbon() && $('#penTray').dataset.ink !== key) { $('#penTray').dataset.ink = key; renderTray(); } }
}
function contrast(a, b) { // WCAG contrast ratio of two #rrggbb colours
  const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return 21;
  const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const section = (label, inner) => `<div class="lbl">${label}</div><div class="row">${inner}</div>`;
// Favourite colours: one editable palette per kind of colour.
const PALETTES = { ink: INK, hl: HL, fill: FILLS.slice(1), sticky: STICKY, tape: TAPE };
const PAL_OF = { penColor: 'ink', textColor: 'ink', color: 'ink', hlColor: 'hl', shapeFill: 'fill', fill: 'fill', stickyColor: 'sticky', stickyfill: 'sticky', tapeColor: 'tape', basicFill: 'fill', arrowColor: 'ink' };
const pal = g => (prefs.palettes && Array.isArray(prefs.palettes[g]) ? prefs.palettes[g] : PALETTES[g]);
function setPal(g, list) { prefs.palettes = Object.assign({}, prefs.palettes, { [g]: list.slice(0, 16) }); savePrefs(); }
let editingPal = null;
// colour row = favourites (+ the current colour if it isn't one) + any-colour button + edit button
const colorRow = (attr, key, cur, skip = 0) => { // skip: favourites the top bar already shows
  const g = PAL_OF[key], list = pal(g);
  if (editingPal === g) return list.map((v, i) => `<button class="sw edit" data-palidx="${i}" data-pal="${g}" data-cur="${v}" style="background:${v}" title="Change or remove" aria-label="Edit ${v}"></button>`).join('')
    + `<button class="sw add" data-paladd="${g}" title="Add a favourite" aria-label="Add a favourite colour">+</button>`
    + chip('Reset', `data-palreset="${g}"`, false) + chip('Done', 'data-paledit=""', true);
  const off = g === 'fill' ? 1 : 0, shown = (off ? ['none'] : []).concat(list);
  if (cur && !shown.includes(cur)) shown.push(cur);
  return shown.map((v, i) => i - off >= skip || i - off >= list.length ? swatch(attr, key, v, cur, i - off < list.length ? i - off : -1) : '').join('')
    + (skip ? '' : `<button class="sw spectrum picker" data-pick="${attr === 'data-prop' ? 'prop' : 'set'}" data-key="${key}" data-cur="${cur && cur !== 'none' ? cur : '#3157d5'}" title="Any colour…" aria-label="Pick any colour"></button>`) // the bar has its own
    + `<button class="sw editpal" data-paledit="${g}" title="Edit favourite colours" aria-label="Edit favourite colours"><svg viewBox="0 0 24 24"><path d="M16 3l5 5L8 21H3v-5z"/></svg></button>`;
};
const swatch = (attr, key, v, cur, slot = -1) => `<button class="sw${v === cur ? ' on' : ''}${v === 'none' ? ' none' : ''}" ${attr}="${key}" data-v="${v}"${slot >= 0 ? ` data-slot="${slot}" data-pal="${PAL_OF[key]}"` : ''} ${v !== 'none' ? `style="background:${key === 'hlColor' || key === 'stickyColor' || key === 'stickyfill' ? v : tc(v)}"` : ''} title="${v === 'none' ? 'No fill' : v + (slot >= 0 ? ' — hold to change' : '')}" aria-label="${v}"></button>`;
const sizeBtn = (key, v, cur, d) => `<button class="sz${v === cur ? ' on' : ''}" data-set="${key}" data-v="${v}" aria-label="Size ${v}"><i style="width:${d}px;height:${d}px"></i></button>`;
const slider = (attrs, min, max, step, v, unit = '') => `<div class="slrow"><input type="range" ${attrs} min="${min}" max="${max}" step="${step}" value="${v}" aria-label="Thickness"><span class="slval">${+(+v).toFixed(1)}${unit}</span></div>`;
// Pen kinds drawn as real pens standing in a tray, tips in your ink colour (INK is swapped in when drawn)
const PEN_ICONS = {
  ball: '<svg viewBox="0 0 24 48"><defs><linearGradient id="pkSil" x1="0" x2="1"><stop offset="0" stop-color="#7d838c"/><stop offset=".5" stop-color="#eef0f2"/><stop offset="1" stop-color="#666c75"/></linearGradient><linearGradient id="pkPearl" x1="0" x2="1"><stop offset="0" stop-color="#cfd4db"/><stop offset=".42" stop-color="#ffffff"/><stop offset="1" stop-color="#a3aab4"/></linearGradient></defs><path d="M10.4 9 12 2.6 13.6 9z" fill="url(#pkSil)"/><circle cx="12" cy="2.9" r="1.15" fill="INK"/><path d="M7.6 19 10.3 9h3.4l2.7 10z" fill="#2c3038"/><path d="M8.6 15.5h6.8M9.3 12.8h5.4" stroke="#4a505a" stroke-width=".6"/><rect x="7" y="19" width="10" height="32" rx="2.2" fill="url(#pkPearl)" stroke="#9aa1aa" stroke-width=".4"/><rect x="7" y="22.5" width="10" height="2.2" fill="INK"/><rect x="14.9" y="25" width="1.7" height="17" rx=".85" fill="url(#pkSil)"/></svg>',
  fountain: '<svg viewBox="0 0 24 48"><defs><linearGradient id="pkGold" x1="0" x2="1"><stop offset="0" stop-color="#a8761f"/><stop offset=".5" stop-color="#f7e4a3"/><stop offset="1" stop-color="#9a6a18"/></linearGradient><linearGradient id="pkLac" x1="0" x2="1"><stop offset="0" stop-color="#14161b"/><stop offset=".4" stop-color="#454c5c"/><stop offset="1" stop-color="#101216"/></linearGradient></defs><path d="M12 2c1.9 4 3.5 7 3.5 10.5V16h-7v-3.5C8.5 9 10.1 6 12 2z" fill="url(#pkGold)"/><path d="M12 4.2v7" stroke="#6b4a10" stroke-width=".6"/><circle cx="12" cy="11.7" r=".95" fill="#4d340a"/><circle cx="12" cy="2.6" r=".75" fill="INK"/><path d="M8.2 16h7.6l1 6.2H7.2z" fill="#22252c"/><rect x="6.7" y="22" width="10.6" height="2.2" fill="url(#pkGold)"/><rect x="6.7" y="24.2" width="10.6" height="27" rx="2.2" fill="url(#pkLac)"/><rect x="8.3" y="25.5" width="1.2" height="24" rx=".6" fill="#fff" opacity=".2"/></svg>',
  pencil: '<svg viewBox="0 0 24 48"><path d="M12 2 16.7 14.5H7.3z" fill="#ecd0a8"/><path d="M12 2 16.7 14.5H7.3z" fill="url(#pkWood)" opacity=".5"/><defs><linearGradient id="pkWood" x1="0" x2="1"><stop offset="0" stop-color="#c9a275"/><stop offset=".5" stop-color="#f4dfc0"/><stop offset="1" stop-color="#b98f5f"/></linearGradient></defs><path d="M12 2 13.75 6.6h-3.5z" fill="INK"/><path d="M7.3 14.5q1.57-1.8 3.13 0t3.14 0 3.13 0V51H7.3z" fill="#f4c64a"/><path d="M7.3 14.5q1.57-1.8 3.13 0V51H7.3z" fill="#dca530"/><path d="M13.57 14.5q1.56-1.8 3.13 0V51h-3.13z" fill="#cf961f"/><rect x="11.2" y="16" width=".9" height="34" fill="#fff" opacity=".35"/></svg>',
  rainbow: '<svg viewBox="0 0 24 48"><defs><linearGradient id="pkPearl" x1="0" x2="1"><stop offset="0" stop-color="#cfd4db"/><stop offset=".42" stop-color="#ffffff"/><stop offset="1" stop-color="#a3aab4"/></linearGradient><linearGradient id="pkRbV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f03e3e"/><stop offset=".25" stop-color="#fab005"/><stop offset=".5" stop-color="#40c057"/><stop offset=".75" stop-color="#4c6ef5"/><stop offset="1" stop-color="#be4bdb"/></linearGradient><linearGradient id="pkRbH" x1="0" x2="1"><stop offset="0" stop-color="#f03e3e"/><stop offset=".25" stop-color="#fab005"/><stop offset=".5" stop-color="#40c057"/><stop offset=".75" stop-color="#4c6ef5"/><stop offset="1" stop-color="#be4bdb"/></linearGradient></defs><path d="M12 2.4 15.6 13H8.4z" fill="url(#pkRbV)"/><path d="M8.4 13h7.2l1 5H7.4z" fill="#2c3038"/><rect x="7" y="18" width="10" height="33" rx="2.2" fill="url(#pkPearl)" stroke="#9aa1aa" stroke-width=".4"/><path d="M7 22l10-2.5v3L7 25zM7 29l10-2.5v3L7 32zM7 36l10-2.5v3L7 39z" fill="url(#pkRbH)"/></svg>',
  fade: '<svg viewBox="0 0 24 48"><defs><linearGradient id="pkFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="INK" stop-opacity=".95"/><stop offset="1" stop-color="INK" stop-opacity=".04"/></linearGradient></defs><path d="M12 2.4 15.4 12H8.6z" fill="INK"/><rect x="7" y="12" width="10" height="39" rx="2.2" fill="url(#pkFade)"/><rect x="7" y="12" width="10" height="39" rx="2.2" fill="none" stroke="INK" stroke-opacity=".25" stroke-width=".5"/><rect x="8.5" y="14" width="1.2" height="30" rx=".6" fill="#fff" opacity=".3"/><circle cx="18.6" cy="5" r=".8" fill="INK" opacity=".55"/><circle cx="20.2" cy="8.4" r=".55" fill="INK" opacity=".35"/><circle cx="5.2" cy="7" r=".6" fill="INK" opacity=".4"/></svg>',
};
const chip = (label, attrs, on, extra = '') => `<button class="chip${on ? ' on' : ''}${extra}" ${attrs}>${label}</button>`;
const shapeBtn = (attr, k, cur, name, icon) => `<button class="shapebtn${k === cur ? ' on' : ''}" ${attr}="kind" data-v="${k}" title="${name}"><svg viewBox="0 0 38 26">${icon}</svg></button>`;

const FLOW_SHAPES = SHAPES.filter(([k]) => k !== 'ellipse');
const HEADS = [['0.6', 'Small'], ['1', 'Medium'], ['1.5', 'Large']];
const shapeTab = () => prefs.shapeTab || (BASIC_SHAPES.some(([k]) => k === prefs.shapeKind) ? 'basic' : 'flow');
// The options panel: the tool's name, its 4 most recent colours and its size, always; the rest behind ˅.
const textTarget = () => { const it = editing && byId.get(editing.id); return it && ['text', 'shape', 'table', 'line'].includes(it.type) ? it : null; };
function noteColor(key, v) { // remember the colours you use, newest first, per kind of colour
  const g = PAL_OF[key]; if (!g || !v || v === 'none') return;
  const r = (prefs.recent || {})[g] || [];
  prefs.recent = { ...prefs.recent, [g]: [v, ...r.filter(c => c !== v)].slice(0, 8) };
}
const wheel = (attr, key, cur) => `<button class="sw spectrum picker" data-pick="${attr === 'data-prop' ? 'prop' : 'set'}" data-key="${key}" data-cur="${cur && cur !== 'none' ? cur : '#3157d5'}" title="Any colour…" aria-label="Pick any colour"></button>`;
const QUICK_N = 5; // the first favourites, always in the same places; hold one to change it
const quickColors = (attr, key, cur) => {
  const list = pal(PAL_OF[key]).slice(0, QUICK_N);
  return `<span class="grp">${list.map((v, i) => swatch(attr, key, v, cur, i)).join('')}${cur && cur !== 'none' && !list.includes(cur) ? swatch(attr, key, cur, cur) : ''}${wheel(attr, key, cur)}</span>`;
};
const sizes = (key, list, d) => `<span class="grp">${list.map(v => sizeBtn(key, v, prefs[key], d(v))).join('')}</span>`;
const fontSel = (attr, cur) => `<select class="select fontsel" ${attr} aria-label="Font">${FONT_NAMES.map(([k, n]) => `<option value="${k}"${k === (cur || 'sans') ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
const fsChips = (act, v) => `<span class="grp">${chip('A−', `data-act="${act}-" aria-label="Smaller text"`)}<span class="chip num">${Math.round(v)}</span>${chip('A+', `data-act="${act}+" aria-label="Bigger text"`)}</span>`;
const penKindChips = pt => [['ball', 'Ballpoint'], ['fountain', 'Fountain'], ['pencil', 'Pencil'], ['rainbow', 'Rainbow'], ['fade', 'Fading']].map(([k, n]) => chip(PEN_ICONS[k].replaceAll('INK', esc(inkOnBar(prefs.penColor || '#1f2328'))), `data-set="penType" data-v="${k}" aria-label="${n}" title="${k === 'fade' ? 'Fading — disappearing ink for presenting: fades away after a moment and is never saved' : n}"`, pt === k || (k === 'ball' && !['fountain', 'pencil', 'rainbow', 'fade'].includes(pt)), ' ichip')).join('');
function toolPanel() { // [name, always shown, behind ˅]
  switch (tool) {
    case 'pen': {
      const pt = prefs.penType || 'ball', inBar = ribbon(), allCols = section(inBar ? 'More colours' : 'All colours', colorRow('data-set', 'penColor', prefs.penColor, inBar ? QUICK_N : 0));
      if (pt === 'rainbow') return ['Pen · Rainbow', '', section('Pen', penKindChips(pt))]; // no settings of its own, just the pen chooser
      if (pt === 'fade') return ['Pen · Fading', quickColors('data-set', 'penColor', prefs.penColor),
        allCols
        + section('Pen', penKindChips(pt))
        + section('Fades after', '<span class="hint">Fades after</span>' + [1, 3].map(n => chip(n + ' s', `data-set="fadeTime" data-v="${n}" title="Ink fades away ${n} second${n > 1 ? 's' : ''} after you stop writing"`, fadeSecs() === n)).join(''))];
      return ['Pen · ' + ({ fountain: 'Fountain', pencil: 'Pencil' }[pt] || 'Ballpoint'), quickColors('data-set', 'penColor', prefs.penColor) + sizes('penSize', PEN_SIZES, v => Math.max(3, v * 2)),
        allCols
        + section('Thickness', slider('data-slide="penSize"', 0.5, 24, 0.5, prefs.penSize))
        + section('Pen', penKindChips(pt))
        + section('Style', dashChips('data-set="penDash"', prefs.penDash || '')
          + chip('Glow', `data-set="penGlow" data-v="${prefs.penGlow ? '' : '1'}" title="Neon glow"`, !!prefs.penGlow))
        + section('Hold to neaten', chip('Shapes', `data-set="shapeSnap" data-v="${prefs.shapeSnap !== false ? '' : '1'}" title="Hold still after drawing a line, circle, box or triangle to make it neat"`, prefs.shapeSnap !== false)
          + chip('Smooth curves', `data-set="curveSmooth" data-v="${prefs.curveSmooth !== false ? '' : '1'}" title="Hold still at the end of a curve to smooth out the wobbles"`, prefs.curveSmooth !== false))];
    }
    case 'highlighter':
      return ['Highlighter', quickColors('data-set', 'hlColor', prefs.hlColor) + sizes('hlSize', HL_SIZES, v => v * 0.7),
        section(ribbon() ? 'More colours' : 'All colours', colorRow('data-set', 'hlColor', prefs.hlColor, ribbon() ? QUICK_N : 0)) + section('Thickness', slider('data-slide="hlSize"', 4, 60, 1, prefs.hlSize))];
    case 'eraser':
      return ['Eraser', chip('Whole', 'data-set="eraserMode" data-v="stroke" title="Erase whole strokes"', prefs.eraserMode !== 'partial') + chip('Partial', 'data-set="eraserMode" data-v="partial" title="Erase only what you rub, shapes too"', prefs.eraserMode === 'partial')
        + sizes('eraserSize', ER_SIZES, v => v * 0.45),
        section('Eraser size', slider('data-slide="eraserSize"', 6, 120, 2, prefs.eraserSize))];
    case 'text': { // while typing, these change that text box (and set the style for new ones)
      const t = textTarget(), col = t ? t.color || INK[0] : prefs.textColor;
      return ['Text', quickColors('data-set', 'textColor', col) + fsChips('tfs', t ? t.fs || 16 : prefs.textSize) + fontSel('data-font="set"', t ? t.ff : prefs.textFont),
        section('All colours', colorRow('data-set', 'textColor', col))];
    }
    case 'shape': {
      const tab = shapeTab(), list = tab === 'flow' ? FLOW_SHAPES : BASIC_SHAPES, cur = SHAPES.concat(BASIC_SHAPES).find(([k]) => k === prefs.shapeKind);
      const pick = `<div class="row tabs">${chip('Shapes', 'data-set="shapeTab" data-v="basic"', tab === 'basic')}${chip('Flowchart', 'data-set="shapeTab" data-v="flow"', tab === 'flow')}</div>`
        + `<div class="row">${list.map(([k, n, ic]) => shapeBtn('data-set', k, prefs.shapeKind, n, ic).replace('data-set="kind"', 'data-set="shapeKind"')).join('')}</div>`;
      return [`Shape${cur ? ' · ' + cur[1] : ''}`,
        tab === 'basic' ? quickColors('data-set', 'penColor', prefs.penColor) + sizes('penSize', PEN_SIZES, v => Math.max(3, v * 2)) : quickColors('data-set', 'shapeFill', prefs.shapeFill),
        pick + (tab === 'basic'
          ? section('Fill', colorRow('data-set', 'basicFill', prefs.basicFill || 'none') + '<span class="hint">Tap a shape to fill it</span>')
          : section('Fill', colorRow('data-set', 'shapeFill', prefs.shapeFill) + '<span class="hint">Tap a shape to fill it</span>'))];
    }
    case 'laser':
      return ['Laser', '<span class="grp">' + Object.entries(LASER_COLORS).map(([k, v]) => `<button class="sw${(prefs.laserColor || 'red') === k ? ' on' : ''}" data-set="laserColor" data-v="${k}" style="background:${v}" title="${k}" aria-label="${k} laser"></button>`).join('') + '</span><span class="hint">Point and drag · nothing is saved</span>', ''];
    case 'sticky':
      return ['Sticky note', quickColors('data-set', 'stickyColor', prefs.stickyColor), section('All colours', colorRow('data-set', 'stickyColor', prefs.stickyColor))];
    case 'tape':
      return ['Tape', quickColors('data-set', 'tapeColor', prefs.tapeColor), section('All colours', colorRow('data-set', 'tapeColor', prefs.tapeColor))
        + section('Tape', chip('Cover all', 'data-act="tapeall" data-v="0"', false) + chip('Peel all', 'data-act="tapeall" data-v="1"', false) + '<span class="hint">Drag to cover · tap tape to peel</span>')];
    case 'connector':
      return ['Connector', chip('None', 'data-set="arrow" data-v="none"', prefs.arrow === 'none') + chip('→', 'data-set="arrow" data-v="end"', prefs.arrow === 'end') + chip('↔', 'data-set="arrow" data-v="both"', prefs.arrow === 'both'),
        section('Path', chip('Elbow', 'data-set="route" data-v="elbow"', prefs.route === 'elbow') + chip('Straight', 'data-set="route" data-v="straight"', prefs.route === 'straight'))];
    case 'arrow':
      return ['Arrow', quickColors('data-set', 'arrowColor', prefs.arrowColor) + sizes('arrowSize', [1.5, 2, 3], v => Math.max(3, v * 2))
        + chip('→', 'data-set="arrowEnds" data-v="end" aria-label="Arrow at the end"', prefs.arrowEnds !== 'both') + chip('↔', 'data-set="arrowEnds" data-v="both" aria-label="Arrows at both ends"', prefs.arrowEnds === 'both'),
        section('All colours', colorRow('data-set', 'arrowColor', prefs.arrowColor))
        + section('Arrow head', HEADS.map(([v, n]) => chip(n, `data-set="arrowHead" data-v="${v}"`, String(prefs.arrowHead || '0.6') === v)).join('') )
        + section('Ends', chip('Snap to shapes', `data-set="arrowSnap" data-v="${prefs.arrowSnap ? '' : '1'}" title="Arrow ends pin to the exact spot on a shape, curve or line they land on"`, !!prefs.arrowSnap)
          + `<span class="hint">${prefs.arrowSnap ? 'Ends pin to outlines they touch' : 'Arrows stay free · Shift keeps them straight'}</span>`)];
    case 'select': case 'lasso': {
      if (!selection.size) return null;
      const sel = selItems(), colored = sel.filter(i => i.type !== 'image' && !(i.type === 'shape' && i.kind === 'sticky')), texty = sel.find(i => ['text', 'shape', 'table', 'line'].includes(i.type));
      const quick = (colored.length ? quickColors('data-prop', 'color', colored[0].color) : '')
        + (texty ? fsChips('fs', texty.fs || (texty.type === 'line' ? 14 : 16)) + fontSel('data-font="prop"', texty.ff) : '')
        + chip('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h12v5H4z"/><path d="M16 6.5h3V12h-8v3"/><path d="M10 15h2v6h-2z"/></svg>', `data-act="copystyle" aria-label="Copy style" title="${painter ? 'Stop pasting style (Esc)' : 'Copy style, then tap things to paste it (Ctrl/⌘ Alt C)'}"`, painter, ' pchip');
      return [sel.length > 1 ? `${sel.length} selected` : 'Selected', quick, selectionProps(colored.length ? colorRow('data-prop', 'color', colored[0].color) : '')];
    }
  }
  return null;
}
function updateSubbar() {
  if (ribbon()) { renderRibColors(); syncTray(); }
  const sb = $('#subbar'), P = toolPanel();
  // top bar: the pens' colours and sizes live in the bar, so their full panel opens only on a second tap
  const tucked = ribbon() && ['pen', 'highlighter', 'eraser'].includes(tool) ? !ribOpts : optsTucked;
  const show = P && !(tucked && !((tool === 'select' || tool === 'lasso') && selection.size));
  sb.hidden = !show; if (!show) { sb.classList.remove('open'); $('#subPtr').hidden = true; return; }
  const [name, quick, more] = P, inkBar = ribbon() && (tool === 'pen' || tool === 'highlighter'), open = !!more && (inkBar || (kbdUp() ? kbdUnfold : !!prefs.subMore));
  sb.classList.toggle('open', open);
  sb.innerHTML = `<div class="sb-top"><span class="sb-name">${esc(name)}</span><div class="sb-quick">${quick}</div>`
    + (more && !inkBar ? `<button class="sb-more" data-more aria-expanded="${open}" title="${open ? 'Fewer options' : 'More options'}" aria-label="${open ? 'Fewer options' : 'More options'}"><svg viewBox="0 0 24 24"><path d="${open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg></button>` : '')
    + '</div>' + (open ? `<div class="sb-rest">${more}</div>` : '');
  placeSubbar();
}
function renderRibColors() { // the top bar's own colours and sizes for the pen and highlighter
  const el = $('#ribColors'); if (!el) return;
  const pen = tool === 'pen', hl = tool === 'highlighter';
  const pt = prefs.penType || 'ball', show = (pen && pt !== 'rainbow') || hl; // the rainbow pen has no settings
  el.innerHTML = pen && pt === 'fade' ? quickColors('data-set', 'penColor', prefs.penColor)
    : pen ? quickColors('data-set', 'penColor', prefs.penColor) + sizes('penSize', PEN_SIZES, v => Math.max(3, v * 2))
    : hl ? quickColors('data-set', 'hlColor', prefs.hlColor) + sizes('hlSize', HL_SIZES, v => v * 0.7) : '';
  el.hidden = !show; document.body.classList.toggle('rb-ink', show);
}
// The options panel sits beside the tool it belongs to, with a small pointer at that tool.
function placeSubbar() {
  const sb = $('#subbar'), ptr = $('#subPtr'); ptr.hidden = true; if (sb.hidden) return;
  const side = dockSide(), btn = (ribbon() && $('#penTray .ptray.on')) || $('#toolbar .tool.on:not(.cl-only)') || $('#toolbar .tool.on') || $('#toolbar .tool[data-tool="select"]');
  sb.style.top = sb.style.left = sb.style.bottom = sb.style.right = sb.style.margin = ''; sb.dataset.side = side;
  if (!btn || btn.classList.contains('ovf') || $('#toolbar').classList.contains('dragging')) return;
  const r = btn.getBoundingClientRect(), top0 = parseFloat(getComputedStyle(document.body).getPropertyValue('--bar-top')) || 60;
  sb.style.margin = '0';
  if (/left|right/.test(side)) {
    sb.style.bottom = 'auto'; const h = sb.offsetHeight;
    const y = clamp(r.top + r.height / 2 - h / 2, top0, innerHeight - h - 10);
    sb.style.top = y + 'px';
    const py = clamp(r.top + r.height / 2, y + 14, y + h - 14), sr = sb.getBoundingClientRect();
    ptr.hidden = false; ptr.dataset.side = side; ptr.style.top = py - 7 + 'px'; ptr.style.left = (side === 'left' ? sr.left - 6 : sr.right - 8) + 'px';
  } else {
    sb.style.right = 'auto'; const w = sb.offsetWidth;
    const x = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8);
    sb.style.left = x + 'px';
    const px = clamp(r.left + r.width / 2, x + 14, x + w - 14), sr = sb.getBoundingClientRect();
    ptr.hidden = false; ptr.dataset.side = side; ptr.style.left = px - 7 + 'px'; ptr.style.top = (side === 'top' ? sr.top - 6 : sr.bottom - 8) + 'px';
  }
}
// While you type with the on-screen keyboard up, only the compact row shows; ˅ opens the rest anyway.
let kbdUnfold = false;
const kbdUp = () => !!(editing && window.visualViewport && visualViewport.height < innerHeight * 0.78);
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!kbdUp()) kbdUnfold = false; updateSubbar(); });
// Touching the page tucks the tool options (and an expanded toolbar) away; tapping the tool brings them back.
let optsTucked = false, ribOpts = false;
cv.addEventListener('pointerdown', () => {
  const bar = $('#toolbar');
  if (bar.classList.contains('expanded')) { bar.classList.remove('expanded'); fitToolbar(); }
  ribOpts = false;
  if (!optsTucked && !$('#subbar').hidden) { optsTucked = true; $('#colorPop').hidden = true; updateSubbar(); }
}, true);
function selectionProps(allColors = '') {
  const sel = selItems(); if (!sel.length) return '';
  const first = sel[0], shapes = sel.filter(i => i.type === 'shape');
  const sticky = shapes.filter(s => s.kind === 'sticky'), norm = shapes.filter(s => s.kind !== 'sticky');
  const lines = sel.filter(i => i.type === 'line');
  let h = '';
  const grpChips = (sel.length > 1 ? chip('Group', 'data-act="group"', false) : '') + (sel.some(i => i.grp) ? chip('Ungroup', 'data-act="ungroup"', false) : '');
  if (grpChips) h += section('Group', grpChips);
  const avg = Math.round(100 * sel.reduce((a, i) => a + (i.op ?? 1), 0) / sel.length);
  h += section('Opacity', `<div class="slrow"><input type="range" data-opacity min="5" max="100" step="5" value="${avg}" aria-label="Opacity"><span class="slval">${avg}%</span></div>`);
  const colored = sel.filter(i => i.type !== 'image' && !(i.type === 'shape' && i.kind === 'sticky'));
  if (allColors) h += section('All colours', allColors);
  if (norm.length) {
    h += section('Fill', colorRow('data-prop', 'fill', norm[0].fill));
    if (norm.length === sel.length && !norm.some(i => i.kind === 'tape')) { // change shape: just the set it belongs to (Shapes or Flowchart)
      const set = FLOW_SHAPES.some(([k]) => k === norm[0].kind) && !BASIC_SHAPES.some(([k]) => k === norm[0].kind) ? FLOW_SHAPES : BASIC_SHAPES;
      h += section('Shape', set.map(([k, n, ic]) => shapeBtn('data-prop', k, norm[0].kind, n, ic)).join(''));
    }
  }
  if (sticky.length) h += section('Note color', colorRow('data-prop', 'stickyfill', sticky[0].fill));
  const lined = sel.filter(i => i.type === 'stroke' || i.type === 'line' || (i.type === 'shape' && i.kind !== 'sticky'));
  if (lined.length) {
    const f = lined[0], v = f.type === 'stroke' ? f.size : (f.sw || 2), max = lined.some(i => i.hl) ? 60 : 24;
    const dashable = sel.filter(i => (i.type === 'stroke' && !i.hl) || i.type === 'line' || (i.type === 'shape' && i.kind !== 'sticky' && i.kind !== 'tape'));
    const d = dashable.length ? (dashable[0].dash === 1 ? 'dash' : (dashable[0].dash || '')) : null;
    h += section('Line', slider('data-slideprop="thick"', 0.5, max, 0.5, Math.min(v, max))
      + (d === null ? '' : dashChips('data-prop="dash"', d)));
  }
  if (lines.length) {
    const l = lines[0];
    h += section('Connector',
      chip('Elbow', 'data-prop="route" data-v="elbow"', l.route === 'elbow') + chip('Straight', 'data-prop="route" data-v="straight"', l.route !== 'elbow')
      + chip('None', 'data-prop="arrow" data-v="none"', l.arrow === 'none') + chip('→', 'data-prop="arrow" data-v="end"', l.arrow === 'end') + chip('↔', 'data-prop="arrow" data-v="both"', l.arrow === 'both')
      + chip('Label', 'data-act="label"'));
    if (lines.every(i => i.free)) h += section('Ends', chip('Snap to shapes', `data-prop="pin" data-v="${lines.some(i => !i.noPin) ? '' : '1'}" title="Let the ends pin to outlines when you drag them"`, lines.some(i => !i.noPin)));
    if (lines.some(i => i.arrow !== 'none')) h += section('Arrow head', HEADS.map(([v, n]) => chip(n, `data-prop="hs" data-v="${v}"`, String(l.hs || 1) === v)).join(''));
  }
  if (sel.length === 1 && first.type === 'table')
    h += section('Table', chip('+ Row', 'data-act="row+"') + chip('+ Column', 'data-act="col+"') + chip('− Row', 'data-act="row-"') + chip('− Column', 'data-act="col-"') + chip('Header', 'data-act="hdr"', !!first.hdr));
  if (sel.length === 1 && editable(first) && !editing && first.type !== 'line') h += section('Edit', chip('Edit text', 'data-act="edit"'));
  if (sel.every(i => i.type === 'image')) {
    const pg0 = pageGeom(), tallPic = sel.length === 1 && isTall(sel[0].w, sel[0].h, pg0 ? pg0.h / pg0.w : 11 / 8.5);
    h += section('Picture', chip('⟲ Rotate', 'data-act="rotl"') + chip('⟳ Rotate', 'data-act="rotr"') + (sel.length === 1 ? chip('Crop', 'data-act="crop"') : '') + (tallPic ? chip('Split into pages', 'data-act="splitpages" title="Cut this long picture into page-sized pages"') : ''));
  }
  h += section('Style', chip('Copy style', 'data-act="copystyle" title="Copy this style, then tap things to paste it (Ctrl/⌘ Alt C)"', painter)
    + (styleClip ? chip('Paste style', 'data-act="pastestyle" title="Give the selection the copied style (Ctrl/⌘ Alt V)"') : '')
    + (colored.length || sticky.length ? chip('Use colour for pen', 'data-act="usecolour" title="Write in this colour"') : ''));
  h += section('Arrange', chip('⇆', 'data-act="flipx" title="Mirror left-right" aria-label="Mirror left-right"') + chip('⇅', 'data-act="flipy" title="Mirror upside down" aria-label="Mirror upside down"') + chip('Copy', 'data-act="copy"') + chip('Cut', 'data-act="cut"') + chip('Duplicate', 'data-act="dup"') + chip('Front', 'data-act="front"') + chip('Back', 'data-act="back"') + chip('Lock', 'data-act="lock"') + chip('Delete', 'data-act="del"', false, ' danger'));
  return h;
}
$('#subbar').addEventListener('mousedown', e => { if (!e.target.closest('input, select')) e.preventDefault(); }); // keep text editor focused
$('#subbar').addEventListener('change', e => {
  const t = e.target; if (!t.dataset.font) return;
  if (t.dataset.font === 'set') { prefs.textFont = t.value; savePrefs(); if (textTarget()) applyProp('ff', t.value); }
  else applyProp('ff', t.value);
  if (editing) editor.focus({ preventScroll: true });
  updateSubbar();
});
let slidePushed = false;
$('#subbar').addEventListener('input', e => {
  const t = e.target; if (t.type !== 'range') return;
  if (t.dataset.opacity !== undefined) {
    const p = +t.value; t.nextElementSibling.textContent = p + '%';
    if (!slidePushed) { pushUndo(); slidePushed = true; }
    for (const it of selItems()) { if (p >= 100) delete it.op; else it.op = p / 100; }
    markDirty(); requestRender(); return;
  }
  const v = +t.value; t.nextElementSibling.textContent = +v.toFixed(1);
  if (t.dataset.slide) { prefs[t.dataset.slide] = v; savePrefs(); updateDots(); requestRender(); return; }
  if (t.dataset.slideprop === 'thick') { // live, one undo step per drag
    if (!slidePushed) { pushUndo(); slidePushed = true; }
    for (const it of selItems()) {
      if (it.type === 'stroke') it.size = v;
      else if (it.type === 'line' || (it.type === 'shape' && it.kind !== 'sticky')) it.sw = Math.min(v, 24);
    }
    markDirty(); requestRender();
  }
});
$('#subbar').addEventListener('change', e => {
  if (e.target.type !== 'range') return;
  if (slidePushed) { slidePushed = false; keepFrame(frame, changed); } else updateSubbar();
});
// ---------- colour picker ----------
// Built in (not the browser's), so phones, tablets and computers all get the same full spectrum.
const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
function rgb2hsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
}
function hsv2rgb(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5) * 255, f(3) * 255, f(1) * 255];
}
let pickTarget = null, hsv = [220, 0.75, 0.84];
function openColorPicker(btn, target) {
  pickTarget = target;
  const cur = /^#[0-9a-f]{6}$/i.test(btn.dataset.cur) ? btn.dataset.cur : '#3157d5';
  hsv = rgb2hsv(...hex2rgb(cur));
  const pop = $('#colorPop'); pop.hidden = false;
  const pt = target.kind === 'pal';
  $('#cpRemove').hidden = !(pt && target.idx >= 0); $('#cpFav').hidden = pt;
  $('#cpDone').textContent = pt ? (target.idx >= 0 ? 'Save' : 'Add') : 'Use colour';
  $('#cpRecent').innerHTML = (prefs.customColors || []).map(c => `<button class="sw" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
  drawSV(); syncPicker();
  // place it next to the colour row (above it on phones)
  const r = btn.getBoundingClientRect(), pr = pop.getBoundingClientRect();
  const sb = $('#subbar').hidden ? r : $('#subbar').getBoundingClientRect(); // long press in the top bar: beside the colour itself
  let x = sb.right + 10, y = r.top - 40;
  if (x + pr.width > W - 8) x = sb.left - pr.width - 10;
  if (x < 8 || W < 720) { // phones: centred, above the options panel, or below it if there's no room
    x = (W - pr.width) / 2;
    y = sb.top - pr.height - 10 >= 8 ? sb.top - pr.height - 10 : sb.bottom + 10;
  }
  pop.style.left = clamp(x, 8, W - pr.width - 8) + 'px';
  pop.style.top = clamp(y, 8, H - pr.height - 8) + 'px';
}
function drawSV() {
  const c = $('#cpSV'), x = c.getContext('2d'), w = c.width, h = c.height;
  x.fillStyle = `hsl(${hsv[0]},100%,50%)`; x.fillRect(0, 0, w, h);
  let g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, h);
}
const pickedHex = () => rgb2hex(...hsv2rgb(...hsv));
function syncPicker() {
  const hx = pickedHex();
  $('#cpSVDot').style.left = hsv[1] * 100 + '%'; $('#cpSVDot').style.top = (1 - hsv[2]) * 100 + '%';
  $('#cpHueDot').style.left = hsv[0] / 360 * 100 + '%';
  $('#cpPreview').style.background = hx;
  if (document.activeElement !== $('#cpHex')) $('#cpHex').value = hx;
}
function dragPad(el, fn) { // pointer drag on the SV square / hue bar
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const go = ev => { const r = el.getBoundingClientRect(); fn(clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1)); syncPicker(); };
    go(e);
    const mv = ev => go(ev), up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
dragPad($('#cpSVWrap'), (u, v) => { hsv[1] = u; hsv[2] = 1 - v; });
dragPad($('#cpHue'), u => { hsv[0] = u * 360; drawSV(); });
$('#cpHex').addEventListener('input', e => {
  let v = e.target.value.trim(); if (!v.startsWith('#')) v = '#' + v;
  if (/^#[0-9a-f]{6}$/i.test(v)) { hsv = rgb2hsv(...hex2rgb(v)); drawSV(); syncPicker(); }
});
$('#cpRecent').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { hsv = rgb2hsv(...hex2rgb(b.dataset.c)); drawSV(); syncPicker(); } });
$('#cpCancel').addEventListener('click', () => { $('#colorPop').hidden = true; pickTarget = null; });
$('#cpDone').addEventListener('click', () => {
  $('#colorPop').hidden = true;
  const v = pickedHex(), t = pickTarget; if (!t) return;
  pickTarget = null;
  if (t.kind === 'pal') {
    const l = pal(t.g).slice(), was = l[t.idx]; if (t.idx >= 0) l[t.idx] = v; else if (!l.includes(v)) l.push(v); setPal(t.g, l);
    if (t.key && t.attr === 'set' && prefs[t.key] === was) { prefs[t.key] = v; savePrefs(); } // changed the colour you're using: use the new one
    updateDots(); return updateSubbar();
  }
  pickTarget = t;
  prefs.customColors = [v].concat((prefs.customColors || []).filter(c => c !== v)).slice(0, 8);
  noteColor(t.key, v);
  if (pickTarget.kind === 'set') { prefs[pickTarget.key] = v; savePrefs(); updateSubbar(); updateDots(); }
  else { savePrefs(); applyProp(pickTarget.key, v); }
  pickTarget = null;
});

$('#cpRemove').addEventListener('click', () => {
  const t = pickTarget; $('#colorPop').hidden = true; pickTarget = null;
  if (t && t.kind === 'pal') { const l = pal(t.g).slice(); l.splice(t.idx, 1); setPal(t.g, l); updateSubbar(); }
});
$('#cpFav').addEventListener('click', () => {
  const t = pickTarget, g = t && PAL_OF[t.key], v = pickedHex(); if (!g) return;
  if (!pal(g).includes(v)) setPal(g, pal(g).concat(v));
  $('#cpDone').click(); toast('Added to your favourite colours');
});

// Hold a favourite colour (top bar or options panel) to change it; a tap still just picks it.
let lpTimer = 0, lpFired = false;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.sw[data-slot]'); clearTimeout(lpTimer); lpFired = false; if (!b) return;
  const x0 = e.clientX, y0 = e.clientY;
  const stop = () => { clearTimeout(lpTimer); removeEventListener('pointerup', stop, true); removeEventListener('pointercancel', stop, true); removeEventListener('pointermove', mv, true); };
  const mv = ev => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) stop(); };
  addEventListener('pointerup', stop, true); addEventListener('pointercancel', stop, true); addEventListener('pointermove', mv, true);
  lpTimer = setTimeout(() => {
    stop(); lpFired = true; if (navigator.vibrate) navigator.vibrate(15);
    b.dataset.cur = b.dataset.v;
    openColorPicker(b, { kind: 'pal', g: b.dataset.pal, idx: +b.dataset.slot, key: b.dataset.set || b.dataset.prop, attr: b.dataset.set ? 'set' : 'prop' });
  }, 480);
}, true);
document.addEventListener('click', e => { if (lpFired && e.target.closest('.sw')) { lpFired = false; e.stopPropagation(); e.preventDefault(); } }, true); // the tap that ends a long press doesn't pick
document.addEventListener('contextmenu', e => { if (e.target.closest('.sw')) e.preventDefault(); });

$('#subbar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('more' in b.dataset) { // compact <-> all options
    const open = $('#subbar').classList.contains('open');
    if (kbdUp()) kbdUnfold = !open; else { prefs.subMore = !open; savePrefs(); }
    return updateSubbar();
  }
  if ('paledit' in b.dataset) { editingPal = b.dataset.paledit || null; return updateSubbar(); }
  if (b.dataset.palreset) { const g = b.dataset.palreset; prefs.palettes = Object.assign({}, prefs.palettes); delete prefs.palettes[g]; savePrefs(); return updateSubbar(); }
  if (b.dataset.paladd) return openColorPicker(b, { kind: 'pal', g: b.dataset.paladd, idx: -1 });
  if (b.dataset.palidx) return openColorPicker(b, { kind: 'pal', g: b.dataset.pal, idx: +b.dataset.palidx });
  if (b.dataset.pick) { openColorPicker(b, { kind: b.dataset.pick, key: b.dataset.key }); return; }
  if (b.dataset.set) {
    const key = b.dataset.set; let v = b.dataset.v; if (NUMERIC.has(key)) v = +v;
    if (key === 'shapeSnap' || key === 'curveSmooth') v = v === '1';
    prefs[key] = v;
    noteColor(key, v);
    if ((key === 'textColor') && textTarget()) applyProp('color', v);
    if (key === 'shapeKind') prefs.subMore = false; // picked a shape: tuck the shape list away
    if (key === 'shapeTab') { const L = v === 'flow' ? FLOW_SHAPES : BASIC_SHAPES; if (!L.some(([k]) => k === prefs.shapeKind)) prefs.shapeKind = L[0][0]; } // a shape from the tab you're on
    savePrefs(); updateSubbar(); updateDots(); requestRender(); return;
  }
  if (b.dataset.prop) { noteColor(b.dataset.prop, b.dataset.v); return applyProp(b.dataset.prop, b.dataset.v); }
  const a = b.dataset.act; if (!a) return;
  if (a === 'fs+' || a === 'fs-') return applyProp('fs', a === 'fs+' ? 1 : -1);
  if (a === 'tfs+' || a === 'tfs-') { // the text box you're typing in, and the size for new ones
    const t = textTarget();
    if (t) { applyProp('fs', a === 'tfs+' ? 1 : -1); prefs.textSize = t.fs; } else prefs.textSize = stepFs(prefs.textSize, a === 'tfs+' ? 1 : -1);
    savePrefs(); return updateSubbar();
  }
  if (a === 'dup') return duplicate();
  if (a === 'copystyle') return painter ? stopPainter() : copyStyle();
  if (a === 'pastestyle') return pasteStyle(selItems());
  if (a === 'usecolour') return useColour();
  if (a === 'copy') return copySel();
  if (a === 'cut') return cutSel();
  if (a === 'front' || a === 'back') return reorder(a === 'front');
  if (a === 'del') return deleteSelection();
  if (a === 'lock') return lockSel();
  if (a === 'edit') { const it = selItems()[0]; if (it) startEdit(it, null); return; }
  if (a === 'rotl' || a === 'rotr') return rotateImages(a === 'rotr' ? 1 : -1);
  if (a === 'crop') { const it = selItems()[0]; if (it && it.type === 'image') cropImage(it); return; }
  if (a === 'splitpages') { splitIntoPages(selItems()[0]); return; }
  if (a === 'flipx' || a === 'flipy') return mirrorSel(a === 'flipx');
  if (a === 'tapeall') {
    const peel = b.dataset.v === '1'; let n = 0;
    for (const it of items) if (it.kind === 'tape') { n++; if (peel) it.open = 1; else delete it.open; }
    if (!n) return toast('No tape on this note yet', 1200);
    markDirty(); requestRender(); return toast(peel ? 'All tape peeled' : 'All tape covered', 1000);
  }
  if (a === 'group') return groupSel();
  if (a === 'ungroup') return ungroupSel();
  if (a === 'label') { const it = selItems().find(i => i.type === 'line'); if (it) { selection = new Set([it.id]); startEdit(it, null); } return; }
  tableOp(a);
});
const SIDES = ['left', 'right', 'top', 'bottom'];
const ribbon = () => prefs.ui !== 'float'; // the top bar (default) or the floating toolbar
const dockSide = () => ribbon() ? 'top' : SIDES.includes(prefs.dock) ? prefs.dock : (innerWidth <= 720 ? 'bottom' : 'left');
function applyDock() {
  document.body.classList.remove(...SIDES.map(d => 'dock-' + d));
  document.body.classList.add('dock-' + dockSide());
  fitToolbar(); placeSubbar();
}
// Hide the tools that don't fit behind an expand button; expanded wraps them instead.
function fitToolbar() {
  const bar = $('#toolbar'), more = $('#toolMore'), horiz = /top|bottom/.test(dockSide());
  if (ribbon()) { // the top bar scrolls sideways instead of hiding tools
    bar.classList.remove('expanded', 'has-ovf'); [...bar.children].forEach(k => k.classList.remove('ovf')); more.hidden = true;
    document.body.style.setProperty('--tb', '0px'); return;
  }
  const kids = [...bar.children].filter(k => k !== more);
  const over = () => horiz ? bar.scrollWidth > bar.clientWidth + 1 : bar.scrollHeight > bar.clientHeight + 1;
  const exp = bar.classList.contains('expanded');
  bar.classList.remove('expanded'); kids.forEach(k => k.classList.remove('ovf')); more.hidden = true;
  if (over()) {
    more.hidden = false;
    if (exp) { // vertical: add columns until everything shows
      bar.classList.add('expanded');
      for (let c = 2; c <= 5; c++) { bar.style.setProperty('--cols', c); if (horiz || !over()) break; }
    } else {
      for (let i = kids.length - 1; i > 0 && over(); i--) kids[i].classList.add('ovf');
      const last = kids.filter(k => !k.classList.contains('ovf')).pop();
      if (last.classList.contains('tsep')) last.classList.add('ovf');
    }
  }
  bar.classList.toggle('has-ovf', !more.hidden && !bar.classList.contains('expanded'));
  more.setAttribute('aria-expanded', bar.classList.contains('expanded'));
  more.title = bar.classList.contains('expanded') ? 'Show fewer tools' : 'Show all tools';
  document.body.style.setProperty('--tb', (horiz ? bar.offsetHeight : bar.offsetWidth) + 'px');
}
$('#toolMore').addEventListener('click', e => { e.stopPropagation(); $('#toolbar').classList.toggle('expanded'); fitToolbar(); updateSubbar(); });
addEventListener('resize', () => { applyDock(); placeSubbar(); });
applyUI();
(() => {
  const grip = $('#toolGrip'), bar = $('#toolbar');
  grip.addEventListener('pointerdown', e => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId);
    const r = bar.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
    bar.classList.add('dragging'); $('#subbar').hidden = true; closePopups();
    const mv = ev => {
      bar.style.left = clamp(ev.clientX - ox, 0, W - r.width) + 'px'; bar.style.top = clamp(ev.clientY - oy, 0, H - r.height) + 'px';
      bar.style.right = bar.style.bottom = 'auto';
    };
    const up = ev => {
      grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      bar.classList.remove('dragging'); bar.removeAttribute('style');
      const x = ev.clientX, y = ev.clientY, d = { left: x, right: W - x, top: y, bottom: H - y };
      prefs.dock = SIDES.reduce((a, b) => d[b] < d[a] ? b : a); savePrefs(); applyDock(); updateSubbar();
    };
    grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
})();
$('#toolbar').addEventListener('mousedown', e => e.preventDefault());
$('#toolbar').addEventListener('click', e => {
  const pen = e.target.closest('.ptray');
  if (pen) { // the pen tray: a pen kind, the highlighter or the eraser
    const t = pen.dataset.ptool || 'pen', same = tool === t && (t !== 'pen' || (prefs.penType || 'ball') === pen.dataset.pen);
    if (same) { ribOpts = !ribOpts; return updateSubbar(); } // tap the chosen pen again for all its options
    if (pen.dataset.pen) { prefs.penType = pen.dataset.pen; savePrefs(); }
    setTool(t); return;
  }
  const b = e.target.closest('.tool'); if (!b) return;
  if (b.dataset.act === 'undo') return undo();
  if (b.dataset.act === 'redo') return redo();
  if (b.dataset.ins === 'pdf') return $('#pdfInput').click();
  if (b.dataset.ins === 'shot') { $('#insertPop').hidden = true; return startSnip(); }
  if (!b.dataset.tool) return;
  if (b.dataset.tool === tool) { if (ribbon() && ['pen', 'highlighter', 'eraser'].includes(tool)) ribOpts = !ribOpts; else optsTucked = ribbon() ? !optsTucked : false; return updateSubbar(); } // tap the active tool to bring its options back
  optsTucked = false; setTool(b.dataset.tool);
});

// table size picker
(() => {
  const g = $('#tableGrid');
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const d = document.createElement('div'); d.dataset.r = r; d.dataset.c = c; g.appendChild(d); }
  const mark = (R, C) => { g.querySelectorAll('div').forEach(d => d.classList.toggle('on', +d.dataset.r <= R && +d.dataset.c <= C)); $('#tableSize').textContent = `${R + 1} × ${C + 1}`; };
  mark(2, 2);
  const cellOf = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.parentNode === g ? el : null; };
  g.addEventListener('pointermove', e => { const d = cellOf(e); if (d) mark(+d.dataset.r, +d.dataset.c); });
  g.addEventListener('pointerup', e => {
    const d = cellOf(e); if (!d) return;
    const R = +d.dataset.r + 1, C = +d.dataset.c + 1;
    closePopups();
    insertTable(Array.from({ length: R }, () => new Array(C).fill('')), viewCenter());
  });
})();
function toggleTablePop() {
  const pop = $('#tablePop');
  if (!pop.hidden) { pop.hidden = true; return; }
  closePopups();
  const r = $('#toolInsert').getBoundingClientRect(); // the table picker opens from Insert in both layouts
  pop.hidden = false;
  const pr = pop.getBoundingClientRect();
  const tb = $('#toolbar').getBoundingClientRect(), vertical = tb.height > tb.width;
  const onRight = tb.left > W / 2, onTop = tb.top < H / 2;
  pop.style.left = (vertical ? (onRight ? r.left - pr.width - 10 : r.right + 10) : clamp(r.left + r.width / 2 - pr.width / 2, 8, W - pr.width - 8)) + 'px';
  pop.style.top = (vertical ? clamp(r.top - pr.height / 2, 8, H - pr.height - 8) : (onTop ? r.bottom + 10 : r.top - pr.height - 10)) + 'px';
  growFrom(pop, r, vertical ? 0 : onTop ? -1 : 1);
}
function closePopups() { $('#tablePop').hidden = true; $('#moreMenu').hidden = true; $('#colorPop').hidden = true; $('#insertPop').hidden = true; $('#toolInsert').setAttribute('aria-expanded', 'false'); }

// ---------- keyboard ----------
document.addEventListener('keydown', e => {
  if (!$('#dialog').hidden) { if (e.key === 'Escape') closeDialog(null); return; }
  if (readOnly && !((e.ctrlKey || e.metaKey) && ['=', '+', '-', '0'].includes(e.key))) return; // view-only: zoom keys only
  if (!$('#settings').hidden) { if (e.key === 'Escape') closeSettings(); return; }
  if (!$('#pages').hidden) { // the page sorter keeps the keyboard to itself
    if (e.key === 'Escape') $('#popMenu') ? closePopMenu() : closePages();
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); renderPages(); }
    return;
  }
  if (!$('#files').hidden) { // the files page keeps the keyboard to itself
    if (e.key === 'Escape') $('#popMenu') ? closePopMenu() : closeDrawer();
    else if (e.key.toLowerCase() === 'b' && !typing() && !e.ctrlKey && !e.metaKey) closeDrawer();
    return;
  }
  if (typing()) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.key === ' ') { if (!spaceDown) { spaceDown = true; cv.className = 'c-hand'; } e.preventDefault(); return; }
  if (mod && e.altKey && (e.code === 'KeyC' || e.code === 'KeyV')) { e.preventDefault(); if (e.code === 'KeyC') copyStyle(); else pasteStyle(selItems()); return; }
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 'a') { e.preventDefault(); if (tool !== 'lasso') autoSelect(); selection = new Set(items.filter(i => !i.locked && visible(i)).map(i => i.id)); updateSubbar(); requestRender(); return; }
  if (mod && k === 'd') { e.preventDefault(); duplicate(); return; }
  if (mod && k === 'g') { e.preventDefault(); e.shiftKey ? ungroupSel() : groupSel(); return; }
  if (mod && k === '0') { e.preventDefault(); zoomTo(1); return; }
  if (mod && e.shiftKey && k === 's') { e.preventDefault(); startSnip(); return; }
  if (mod && (k === '=' || k === '+')) { e.preventDefault(); zoomBy(1.25); return; }
  if (mod && k === '-') { e.preventDefault(); zoomBy(0.8); return; }
  if (mod) return;
  if (k === 'delete' || k === 'backspace') { if (selection.size) { e.preventDefault(); deleteSelection(); } return; }
  if (k === 'escape') { if (painter) { stopPainter(); return; } selection.clear(); closePopups(); updateSubbar(); requestRender(); return; }
  if (k === 'enter' && selection.size === 1) { const it = selItems()[0]; if (editable(it)) { e.preventDefault(); startEdit(it, null); } return; }
  if (k.startsWith('arrow') && selection.size) {
    e.preventDefault();
    const d = (e.shiftKey ? 10 : 1) / cam.z;
    const dx = k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0, dy = k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0;
    pushUndo(); for (const it of selItems()) translateFrom(it, clone(it), dx, dy); changed(); return;
  }
  if (e.shiftKey && k === '!') { fitAll(); return; }
  if (k === 'd' && e.shiftKey) { toggleTheme(); return; }
  if (k === 'z' && !e.shiftKey) { zoomOn ? closeZoom() : openZoom(); return; }
  const map = { v: 'select', o: 'lasso', h: 'hand', p: 'pen', m: 'highlighter', e: 'eraser', t: 'text', n: 'sticky', r: 'shape', l: 'connector', a: 'arrow', i: 'image', k: 'laser' };
  if (map[k]) { optsTucked = false; setTool(map[k]); }
  if (k === 'b') toggleDrawer();
});
document.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; cv.className = { hand: 'c-hand', text: 'c-text', select: '', laser: 'c-none' }[tool] ?? 'c-cross'; } });

// ---------- dialogs & toast ----------
let dialogResolve = null, toastTimer = 0;
function openDialog(html, mount) {
  $('#dialogCard').innerHTML = html; $('#dialog').hidden = false;
  return new Promise(res => { dialogResolve = res; mount && mount($('#dialogCard'), closeDialog); });
}
function closeDialog(v) { $('#dialog').hidden = true; const r = dialogResolve; dialogResolve = null; r && r(v); }
$('#dialog').addEventListener('pointerdown', e => { if (e.target.id === 'dialog') closeDialog(null); });
function promptDialog(title, value = '', ok = 'Save', type = 'text') {
  return openDialog(`<h2>${esc(title)}</h2><input id="dlgIn" maxlength="200" type="${type === 'password' ? 'password' : 'text'}"><div class="btns"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>${esc(ok)}</button></div>`, (card, close) => {
    const inp = card.querySelector('#dlgIn'); inp.value = value;
    setTimeout(() => { inp.focus(); inp.select(); }, 30);
    inp.onkeydown = e => { if (e.key === 'Enter') close(inp.value.trim() || null); };
    card.querySelector('[data-ok]').onclick = () => close(inp.value.trim() || null);
    card.querySelector('[data-x]').onclick = () => close(null);
  });
}
function confirmDialog(title, text, ok = 'OK', danger = false) {
  return openDialog(`<h2>${esc(title)}</h2><p class="muted" style="margin:0">${esc(text)}</p><div class="btns"><button class="btn" data-x>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(ok)}</button></div>`, (card, close) => {
    card.querySelector('[data-ok]').onclick = () => close(true);
    card.querySelector('[data-x]').onclick = () => close(false);
  });
}
/* Transitions.dev — Toast open/close: rises in on the slower clock, drops away on the faster one.
   Transitions.dev — Shimmer text: a message that ends in "…" (still working) gets a soft sweep. */
const cssMs = (name, fb) => { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)); return Number.isFinite(v) ? v : fb; };
let toastHideT = 0;
function toast(msg, ms = 2600) {
  const t = $('#toast'); clearTimeout(toastHideT);
  if (/…$/.test(msg)) { const s = document.createElement('span'); s.className = 't-shimmer'; s.dataset.text = msg; s.textContent = msg; t.replaceChildren(s); }
  else t.textContent = msg;
  if (t.hidden) { t.hidden = false; void t.offsetWidth; }
  t.classList.add('is-open');
  clearTimeout(toastTimer); if (ms > 0) toastTimer = setTimeout(hideToast, ms);
}
function hideToast() {
  const t = $('#toast'); clearTimeout(toastTimer); t.classList.remove('is-open'); clearTimeout(toastHideT);
  toastHideT = setTimeout(() => { if (!t.classList.contains('is-open')) t.hidden = true; }, cssMs('--toast-close', 250));
}

// ---------- saving ----------
let saveTimer = 0, saving = false, again = false, forceNext = false;
function setSave(text, err) { // a cloud: tick when saved, dots while saving, "!" with the words when something's wrong
  const s = $('#saveState'); s.querySelector('.save-txt').textContent = text; s.title = text;
  s.dataset.state = err ? 'bad' : /Saved/.test(text) ? 'ok' : 'busy'; s.classList.toggle('err', !!err);
}
function scheduleSave(ms) { if (ms == null) ms = collab ? 150 : 900; clearTimeout(saveTimer); saveTimer = setTimeout(save, ms); } // live notes send changes almost at once
function markDirty() { if (!board || readOnly) return; panBuf = null; for (const it of items) if (!layers.some(L => L.id === it.layer)) it.layer = activeLayer().id; dirty = true; thumbDirty = true; setSave('Editing…'); scheduleSave(); queuePagePanel(); }
const localKey = id => 'jn-unsaved-' + id;
function writeLocal(b) { if (share) return; try { localStorage.setItem(localKey(b.id), JSON.stringify({ baseVersion: b.version, name: b.name, bg: b.bg, paper: b.paper, page: b.page, items, layers })); } catch {} }
function clearLocal(id) { try { localStorage.removeItem(localKey(id)); } catch {} }
function readLocal(id) { try { return JSON.parse(localStorage.getItem(localKey(id)) || 'null'); } catch { return null; } }
let exporting = false;
async function save() {
  clearTimeout(saveTimer);
  if (exporting) return scheduleSave(2000);
  if (!board || !dirty) return;
  if (saving) { again = true; return; }
  saving = true; dirty = false; setSave('Saving…');
  const b = board;
  try {
    if (collab) { // shared note: send just what changed, item by item
      await collabSave(b);
      if (!dirty) setSave(collab && collab.down ? 'Reconnecting…' : 'Saved');
      if (thumbDirty && !share) scheduleThumb();
      return;
    }
    const r = await store.put(b.id, { name: b.name, bg: b.bg, paper: b.paper, page: b.page, items, layers, baseVersion: b.version, force: forceNext });
    b.version = r.version; forceNext = false; clearLocal(b.id);
    if (!dirty) setSave(store.local ? 'Saved in this browser' : 'Saved');
    if (thumbDirty) scheduleThumb();
    const e = boardsList.find(x => x.id === b.id); if (e) { e.updatedAt = r.updatedAt; e.name = b.name; }
  } catch (err) {
    if (b === board) dirty = true;
    if (share && (err.status === 403 || err.status === 404)) { dirty = false; linkEnded(); return; }
    if (err.status === 409) { setSave('Conflict', true); resolveConflict(b); }
    else if (err.status === 413) { // over the account's storage limit: keep the work on this device, try again later
      setSave('Storage full', true); if (b === board) writeLocal(b);
      if (!storageWarned) { storageWarned = true; toast(err.message, 8000); }
      scheduleSave(60000);
    }
    else if (err.status !== 401) { setSave(store.local ? 'Couldn’t save — retrying' : 'Offline — will retry', true); if (b === board && !store.local) writeLocal(b); scheduleSave(5000); }
  } finally {
    saving = false;
    if (again) { again = false; if (dirty) save(); }
  }
}
async function resolveConflict(b) {
  const choice = await openDialog(`<h2>Changed on another device</h2><p class="muted" style="margin:0">This note was edited somewhere else since you opened it. What should happen to the changes on this device?</p><div class="btns" style="flex-wrap:wrap"><button class="btn" data-v="copy">Save mine as a copy</button><button class="btn" data-v="theirs">Load the other version</button><button class="btn primary" data-v="mine">Keep mine</button></div>`, (card, close) => {
    card.querySelectorAll('[data-v]').forEach(btn => btn.onclick = () => close(btn.dataset.v));
  });
  if (b !== board) return;
  if (choice === 'mine') { forceNext = true; dirty = true; save(); }
  else if (choice === 'copy') {
    const nb = await store.create({ name: b.name + ' (copy)', bg: b.bg, paper: b.paper, page: b.page });
    await store.put(nb.id, { name: nb.name, bg: b.bg, paper: b.paper, page: b.page, items, layers, baseVersion: nb.version });
    dirty = false; clearLocal(b.id); await loadBoards(); await openBoard(nb.id); toast('Saved as a copy');
  } else { dirty = false; clearLocal(b.id); await openBoard(b.id, true); }
}
addEventListener('pagehide', () => { if (dirty && board && !store.local) writeLocal(board); });
addEventListener('beforeunload', e => { if (dirty && board) { if (!store.local) writeLocal(board); save(); e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { commitEdit(); if (dirty) { if (!store.local) writeLocal(board); save(); } return; }
  if (collab) { collabWake(); return; }
  if (!board || dirty || saving || gesture || store.local) return;
  try {
    const b = await store.get(board.id);
    if (b.version !== board.version && !dirty) {
      Object.assign(board, boardMeta(b)); updateInk();
      items = normalize(b.items || []); layers = normLayers(b.layers); index(); selection.clear();
      $('#boardName').textContent = board.name; updateSubbar(); requestRender();
      toast('Updated from another device');
    }
  } catch {}
});

// ---------- sharing & editing together ----------
// A shared note is "live": every open copy (yours and anyone using a link) sends its changes item by
// item and gets everyone else's pushed from the server (server-sent events) within a second.
// The last change to an item wins. Undo only takes back your own changes.
let collab = null;          // { id, es, synced: Map(id -> json), order, meta, people, down }
let liveWS = false;         // the Cloudflare server pushes over a WebSocket (and every signed-in note is live)
function liveSocket(path) { // a WebSocket that looks like the EventSource calls below, reconnecting by itself
  const h = {}, o = { readyState: 0, onopen: null, onerror: null, addEventListener: (n, f) => (h[n] = h[n] || []).push(f),
    close() { o.readyState = 2; clearInterval(ping); clearTimeout(t); try { ws.close(); } catch {} } };
  let ws, t;
  const open = () => {
    ws = new WebSocket(location.origin.replace(/^http/, 'ws') + path);
    ws.onopen = () => { o.readyState = 1; if (o.onopen) o.onopen(); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } for (const f of h[m.event] || []) f({ data: JSON.stringify(m.data) }); };
    ws.onclose = () => { if (o.readyState === 2) return; o.readyState = 0; if (o.onerror) o.onerror(); clearTimeout(t); t = setTimeout(open, 3000); };
  };
  const ping = setInterval(() => { if (ws && ws.readyState === 1) ws.send('ping'); }, 30000);
  open(); return o;
}
let rseq = 0;               // how many remote changes have arrived (undo snapshots remember it)
const remoteLog = [];       // [{ seq, d }] so an undo can replay what others did since
const clientId = (uid() + uid()).replace(/[^a-z0-9]/g, '').slice(0, 24);
const collabBase = () => share ? '/api/s/' + share.token : '/api/boards/' + board.id;
const collabMeta = () => JSON.stringify({ name: board.name, bg: board.bg, paper: board.paper, page: board.page, layers });
const guestName = () => { try { return localStorage.getItem('jn-guest-name') || ''; } catch { return ''; } };
function startCollab() {
  stopCollab();
  if (!board) return;
  const c = collab = { id: board.id, synced: new Map(items.map(i => [i.id, JSON.stringify(i)])), order: items.map(i => i.id), meta: collabMeta(), people: [], down: false };
  remoteLog.length = 0;
  const name = share ? (guestName() || (readOnly ? 'Viewer' : 'Guest')) : account;
  const live = `${collabBase()}/live?c=${clientId}&name=${encodeURIComponent(name || '')}`;
  c.es = liveWS ? liveSocket(live) : new EventSource(live);
  c.es.addEventListener('ops', e => { if (collab === c) applyRemote(JSON.parse(e.data)); });
  c.es.addEventListener('reload', () => { if (collab === c) catchUp(); });
  c.es.addEventListener('presence', e => { if (collab !== c) return; c.people = JSON.parse(e.data); renderPeople(); });
  c.es.addEventListener('ended', () => { if (collab === c && share) linkEnded(); });
  c.es.onopen = () => { if (collab !== c) return; if (c.down) { c.down = false; catchUp(); } if (!dirty) setSave('Saved'); };
  c.es.onerror = () => {
    if (collab !== c) return;
    c.down = true; setSave('Reconnecting…');
    if (share) fetch('/api/s/' + share.token).then(r => { if (r.status === 404 && collab === c) linkEnded(); }).catch(() => {});
  };
  renderPeople();
}
function stopCollab() {
  if (!collab) return;
  collab.es.close(); collab = null; remoteLog.length = 0; renderPeople();
}
function collabWake() { // back from the background: phones drop the live connection
  if (!collab) return;
  if (collab.es.readyState === 2) { startCollab(); catchUp(); } // 2: closed (EventSource.CLOSED)
  else if (dirty) save();
}
async function collabSave(b) {
  const c = collab, ops = [], sent = [], seen = new Set();
  for (const it of items) {
    seen.add(it.id);
    const s = JSON.stringify(it);
    if (c.synced.get(it.id) !== s) { ops.push({ t: 'put', item: JSON.parse(s) }); sent.push([it.id, s]); }
  }
  for (const id of c.synced.keys()) if (!seen.has(id)) { ops.push({ t: 'del', id }); sent.push([id, null]); }
  const order = items.map(i => i.id), body = { c: clientId, ops };
  // only send the stacking order when it changed beyond new things going on top
  const kept = c.order.filter(id => seen.has(id)), expect = kept.concat(order.filter(id => !c.synced.has(id)));
  if (expect.join('|') !== order.join('|')) body.order = order;
  const meta = collabMeta(); if (meta !== c.meta) body.meta = JSON.parse(meta);
  if (!ops.length && !body.order && !body.meta) return;
  const r = await send('POST', collabBase() + '/ops', body);
  if (!share) clearLocal(b.id);
  if (collab !== c) return;
  for (const [id, s] of sent) s == null ? c.synced.delete(id) : c.synced.set(id, s);
  c.order = order; c.meta = meta;
  if (r.version > b.version) b.version = r.version;
}
function applyOpsTo(list, d, page) { // used for undo snapshots: put / delete / reorder a plain item list
  const pos = new Map(list.map((it, i) => [it.id, i]));
  for (const o of d.ops || []) {
    if (o.t === 'put') { const i = pos.get(o.item.id); if (i != null) list[i] = clone(o.item); else { pos.set(o.item.id, list.length); list.push(clone(o.item)); } }
    else { const i = pos.get(o.id); if (i != null) { list[i] = null; pos.delete(o.id); } }
  }
  let out = list.filter(Boolean);
  if (d.order) { const rank = new Map(d.order.map((x, i) => [x, i])); out = out.map((it, i) => [it, rank.has(it.id) ? rank.get(it.id) : 1e9 + i]).sort((a, b) => a[1] - b[1]).map(a => a[0]); }
  return out;
}
function replayRemote(o) {
  for (const e of remoteLog) if (e.seq > o.rs) { o.items = applyOpsTo(o.items, e.d); if (e.d.meta && e.d.meta.page) o.page = e.d.meta.page; }
  o.rs = rseq;
}
function applyRemote(d) {
  if (!collab || !board) return;
  const c = collab, busy = new Set(gesture ? selection : []); // what you're dragging right now stays yours
  if (editing) busy.add(editing.id);
  const ops = [];
  for (const o of d.ops || []) {
    const id = o.t === 'put' ? o.item.id : o.id;
    if (busy.has(id)) continue; // yours wins: it's sent when you let go
    if (o.t === 'put') { const [it] = normalize([clone(o.item)]); if (!it || it.id !== id) continue; ops.push({ t: 'put', item: it }); c.synced.set(id, JSON.stringify(it)); }
    else { ops.push(o); c.synced.delete(id); selection.delete(id); }
  }
  const dd = { ops, order: d.order, meta: d.meta };
  items = applyOpsTo(items, dd); // (puts were cloned above; applyOpsTo clones again, cheap enough)
  if (d.order) c.order = d.order.filter(id => c.synced.has(id)).concat(items.map(i => i.id).filter(id => !d.order.includes(id)));
  else c.order = c.order.filter(id => c.synced.has(id)).concat(ops.filter(o => o.t === 'put' && !c.order.includes(o.item.id)).map(o => o.item.id));
  if (d.meta) {
    const m = d.meta;
    if (m.name) { board.name = m.name; $('#boardName').textContent = m.name; document.title = m.name + ' — JasNotes'; }
    if (m.bg) board.bg = m.bg;
    if (m.paper) board.paper = m.paper;
    if (m.page) board.page = boardMeta({ ...board, page: m.page }).page;
    if (m.layers) layers = normLayers(m.layers);
    c.meta = collabMeta(); updateInk(); syncMenu();
  }
  if (d.version > board.version) board.version = d.version;
  remoteLog.push({ seq: ++rseq, d: dd }); if (remoteLog.length > 3000) remoteLog.splice(0, remoteLog.length - 3000);
  index(); frame = null; if (!share) thumbDirty = true;
  updateSubbar(); queuePagePanel(); requestRender();
}
async function catchUp() { // after a reconnect (or someone saving the whole note): fetch it and apply the difference
  if (!collab || !board) return;
  const c = collab;
  try {
    if (dirty) await save();
    const b = await store.get(board.id);
    if (collab !== c || !board || b.id !== board.id) return;
    const fresh = normalize(b.items || []), ops = [], seen = new Set();
    for (const it of fresh) { seen.add(it.id); if (c.synced.get(it.id) !== JSON.stringify(it)) ops.push({ t: 'put', item: it }); }
    for (const id of c.synced.keys()) if (!seen.has(id)) ops.push({ t: 'del', id });
    const meta = { name: b.name, bg: b.bg, paper: b.paper, page: b.page, layers: b.layers };
    applyRemote({ ops, order: fresh.map(i => i.id), meta, version: b.version });
    if (!dirty) setSave('Saved');
  } catch (err) { if (share && err.status === 404) linkEnded(); }
}

// who's here: coloured initials in the top bar; tap for the list
const PEOPLE_COLORS = ['#e8590c', '#2f9e44', '#1971c2', '#9c36b5', '#c2255c', '#0c8599', '#f08c00'];
const personColor = id => PEOPLE_COLORS[[...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % PEOPLE_COLORS.length];
function renderPeople() {
  const el = $('#people');
  const list = collab ? collab.people : [];
  el.hidden = !collab || list.length < 2;
  if (el.hidden) return;
  const others = list.filter(p => p.id !== clientId);
  el.innerHTML = others.slice(0, 3).map(p => `<i style="background:${personColor(p.id)}">${esc((p.name || '?').trim().charAt(0).toUpperCase())}</i>`).join('') + (others.length > 3 ? `<b>+${others.length - 3}</b>` : '');
  el.title = el.ariaLabel = `${list.length} ${list.length === 1 ? 'person' : 'people'} in this note`;
}
$('#people').addEventListener('click', () => {
  if (!collab) return;
  const me = collab.people.find(p => p.id === clientId);
  const rows = collab.people.map(p => [`${p.id === clientId ? 'You' : p.name}${p.owner ? ' · owner' : p.mode === 'view' ? ' · viewing' : ' · editing'}`, () => {}]);
  if (share && !readOnly) rows.push(['-'], ['Change my name…', async () => {
    const n = await promptDialog('Your name', guestName() || (me && me.name) || ''); if (n == null) return;
    try { localStorage.setItem('jn-guest-name', n.trim().slice(0, 30)); } catch {}
    startCollab();
  }]);
  popMenu($('#people'), rows);
});

// guests: open the note straight from the link
async function initShare(token) {
  let d;
  try {
    const r = await fetch('/api/s/' + encodeURIComponent(token), { credentials: 'same-origin' });
    d = await r.json().catch(() => ({}));
    if (!r.ok) return shareGone(r.status === 404 ? 'This link has expired or been turned off.' : d.error || 'Couldn’t open this link.');
  } catch { return shareGone('Couldn’t open this link — check your connection and try again.'); }
  share = { token, mode: d.mode, owner: d.owner, expires: d.expires, first: d.board }; liveWS = d.live === 'ws';
  readOnly = d.mode !== 'edit';
  document.body.classList.add('shared', readOnly ? 'viewonly' : 'editshare');
  store = shareStore;
  if (!readOnly && !guestName()) {
    const n = await promptDialog('Your name', '', 'Join');
    try { localStorage.setItem('jn-guest-name', (n || '').trim().slice(0, 30) || 'Guest'); } catch {}
  }
  await openBoard(d.board.id);
  $('#boardName').title = readOnly ? `Shared by ${d.owner} · view only` : `Shared by ${d.owner}`;
  setTool(readOnly ? 'hand' : ['select', 'lasso', 'hand', 'pen', 'highlighter', 'eraser', 'text', 'sticky', 'shape', 'connector', 'arrow'].includes(prefs.lastTool) ? prefs.lastTool : 'pen');
  toast(readOnly ? `View only — shared by ${d.owner}` : `You can edit this note with ${d.owner}`, 2600);
  if (d.expires) setTimeout(() => linkEnded(), Math.min(2 ** 31 - 1, Math.max(0, d.expires - Date.now())));
}
function shareGone(msg) {
  document.body.classList.add('shared', 'share-gone');
  const el = document.createElement('div'); el.id = 'shareGone'; el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="sg-card"><h1>Can’t open this note</h1><p>${esc(msg)}</p><p class="muted">Ask the person who sent it for a new link.</p><a class="btn" href="/welcome.html">What is JasNotes?</a></div>`;
  document.body.appendChild(el);
}
function linkEnded() {
  if (!share || document.body.classList.contains('share-gone')) return;
  stopCollab(); readOnly = true; dirty = false; clearTimeout(saveTimer);
  shareGone('The owner turned this link off, or it expired.');
}

// owner: the Share dialog — a view-only link and a can-edit link, each with an optional expiry
const EXPIRY = [[0, 'Never'], [1, '1 day'], [7, '7 days'], [30, '30 days']];
async function openShare() {
  if (!board) return;
  if (share) return;
  if (store.local) return toast(document.body.classList.contains('noserver') ? 'Sharing needs your JasNotes server' : 'Sign in to share notes — they need to be on your server', 3200);
  if (dirty) await save();
  let list;
  try { list = await api(`/api/boards/${board.id}/shares`); } catch (err) { return toast('Couldn’t load sharing: ' + err.message, 3000); }
  const id = board.id;
  const urlOf = t => location.origin + '/s/' + t;
  const left = ms => { const d = Math.ceil((ms - Date.now()) / 864e5); return d <= 1 ? 'Expires within a day' : `Expires in ${d} days`; };
  const row = (mode, title, sub) => {
    const s = list.find(x => x.mode === mode);
    return `<section class="sh-row" data-mode="${mode}">
      <label class="sh-head"><span class="st-txt"><b>${title}</b><span>${sub}</span></span><input type="checkbox" class="switch" data-on ${s ? 'checked' : ''} aria-label="${title} link"></label>
      ${s ? `<div class="sh-link"><input class="input" readonly value="${esc(urlOf(s.token))}" aria-label="${title} link address"><button class="btn small primary" data-copy>Copy</button>${navigator.share ? '<button class="btn small" data-send>Send…</button>' : ''}</div>
      <div class="sh-exp"><label>Link expires <select class="select" data-exp>${EXPIRY.map(([d, l]) => `<option value="${d}">${l}</option>`).join('')}</select></label><span class="muted small">${s.expires ? left(s.expires) : 'Works until you turn it off'}</span></div>` : ''}
    </section>`;
  };
  const html = () => `<h2>Share “${esc(board.name)}”</h2>
    ${row('view', 'View only', 'Anyone with the link can look, and sees changes live. No sign-in.')}
    ${row('edit', 'Can edit', 'Anyone with the link can change this note with you, live. No sign-in.')}
    <p class="muted small" style="margin:4px 0 0">Turning a link off stops it straight away. Turn it on again for a brand-new link.</p>
    <div class="btns"><button class="btn primary" data-done>Done</button></div>`;
  await openDialog(html(), (card, close) => {
    const wire = () => {
      card.querySelector('[data-done]').onclick = () => close(null);
      card.querySelectorAll('.sh-row').forEach(sec => {
        const mode = sec.dataset.mode, s = list.find(x => x.mode === mode);
        const busy = async fn => { try { list = await fn(); card.innerHTML = html(); wire(); } catch (err) { toast(err.message, 3000); card.innerHTML = html(); wire(); } };
        sec.querySelector('[data-on]').onchange = e => busy(() => e.target.checked ? send('POST', `/api/boards/${id}/shares`, { mode }) : send('DELETE', `/api/boards/${id}/shares/${mode}`))
          .then(() => { if (board && board.id === id) { if (list.length && !collab) startCollab(); if (!list.length && !liveWS) stopCollab(); } });
        if (!s) return;
        const sel = sec.querySelector('[data-exp]');
        const days = s.expires ? (EXPIRY.map(x => x[0]).filter(Boolean).find(d => Math.abs(s.expires - s.created - d * 864e5) < 36e5) ?? 0) : 0;
        sel.value = String(days);
        sel.onchange = () => busy(() => send('POST', `/api/boards/${id}/shares`, { mode, days: +sel.value }));
        sec.querySelector('[data-copy]').onclick = async e => {
          const inp = sec.querySelector('input.input');
          try { await navigator.clipboard.writeText(inp.value); } catch { inp.select(); document.execCommand('copy'); }
          e.target.textContent = 'Copied'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400);
        };
        const sb = sec.querySelector('[data-send]');
        if (sb) sb.onclick = () => navigator.share({ title: board.name, text: mode === 'edit' ? `Edit “${board.name}” with me` : `Have a look at “${board.name}”`, url: sec.querySelector('input.input').value }).catch(() => {});
      });
    };
    wire();
  });
}
$('#btnCollab').addEventListener('click', openShare);

// ---------- thumbnails ----------
let thumbDirty = false, thumbTimer = 0, lastThumbAt = 0;
const thumbURLs = new Map(); // board id -> object URL (browser-only boards)
async function renderThumb() {
  const TW = 240, TH = 170, G = pageGeom();
  let B;
  if (G) B = pageRect(0, G);
  else {
    if (!items.length) return null;
    const u = unionBBox(items), p = Math.max(u.w, u.h) * 0.06;
    B = { x: u.x - p, y: u.y - p, w: u.w + 2 * p, h: u.h + 2 * p };
  }
  await Promise.race([waitForImages(items), new Promise(r => setTimeout(r, 1500))]);
  const z = Math.min(TW / B.w, TH / B.h), c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const x = c.getContext('2d');
  withView({ W: TW, H: TH, dpr: 1, x: B.x + B.w / 2 - TW / 2 / z, y: B.y + B.h / 2 - TH / 2 / z, z }, () => asExported(() => paintScene(x)));
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
}
async function saveThumbNow() {
  clearTimeout(thumbTimer);
  if (!board || !thumbDirty) return;
  const id = board.id; thumbDirty = false; lastThumbAt = Date.now();
  try {
    const blob = await renderThumb(); if (!blob) return;
    const t = await store.saveThumb(id, blob);
    const e = boardsList.find(x => x.id === id); if (e) e.thumbAt = t || Date.now();
    if (thumbURLs.has(id)) { const u = thumbURLs.get(id); if (u) URL.revokeObjectURL(u); thumbURLs.delete(id); }
    if (!$('#files').hidden) renderBoardList();
  } catch (err) { console.warn('thumbnail', err); }
}
function scheduleThumb() { clearTimeout(thumbTimer); thumbTimer = setTimeout(saveThumbNow, Math.max(2500, 15000 - (Date.now() - lastThumbAt))); }
async function thumbSrc(entry) {
  if (!entry.thumbAt) return null;
  if (!store.local) return `/api/boards/${entry.id}/thumb?v=${entry.thumbAt}`;
  if (thumbURLs.has(entry.id)) return thumbURLs.get(entry.id);
  const b = await idb.get('images', 'thumb:' + entry.id).catch(() => null);
  const u = b ? URL.createObjectURL(b) : null; thumbURLs.set(entry.id, u); return u;
}

// ---------- boards ----------
let boardsList = [];
const ICON_FOLDER = '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
let folderList = [];
const folderNames = () => [...new Set(folderList.concat(boardsList.map(b => b.folder)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const ICON_DOTS = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>';
function fmtDate(t) {
  if (!t) return '';
  const d = new Date(t), now = new Date();
  return d.toDateString() === now.toDateString() ? 'Today ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}
async function loadBoards() {
  const [list, folders, trash] = await Promise.all([store.list(), store.folders().catch(() => folderList), store.local ? [] : api('/api/trash').catch(() => trashList)]);
  boardsList = list; folderList = Array.isArray(folders) ? folders : []; trashList = Array.isArray(trash) ? trash : []; renderBoardList(); renderTabs();
}
function boardMeta(b) {
  const page = b.page && PAGE_SIZES[b.page.size] ? { size: b.page.size, landscape: !!b.page.landscape, count: Math.max(1, b.page.count || 1), ...(Array.isArray(b.page.sizes) && b.page.sizes.length ? { sizes: b.page.sizes } : {}) } : { size: 'infinite' };
  return { id: b.id, name: b.name, bg: b.bg || 'dots', paper: PAPERS[b.paper] ? b.paper : 'auto', page, version: b.version };
}
// ---------- files page: folders + notes ----------
const SORTS = { recent: (a, b) => b.updatedAt - a.updatedAt, name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), created: (a, b) => (b.created || b.updatedAt) - (a.created || a.updatedAt) };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function renderBoardList() {
  if ($('#files').hidden) return;
  const q = $('#boardSearch').value.trim().toLowerCase(), folders = folderNames();
  if (prefs.folderView && !folders.includes(prefs.folderView)) prefs.folderView = '';
  const fv = q ? '' : prefs.folderView;
  $('#crumbs').innerHTML = fv ? '<button data-folder="">Your notes</button> /' : '';
  $('#filesTitle').textContent = q ? `Search: ${$('#boardSearch').value.trim()}` : fv || 'Your notes';
  $('#btnFolderMenu').hidden = !fv;
  $('#fileSort').value = SORTS[prefs.fileSort] ? prefs.fileSort : 'recent';
  $('#folderGrid').innerHTML = q || fv ? '' : folders.map(f => `<li class="fl-folder" data-drop="${esc(f)}"><button data-folder="${esc(f)}"><span class="ficon">${ICON_FOLDER}</span><span class="ftext"><span class="fname">${esc(f)}</span><span class="fcount">${plural(boardsList.filter(b => b.folder === f).length, 'note')}</span></span></button><button class="ib fmore" data-fmore="${esc(f)}" title="Folder options" aria-label="Options for folder ${esc(f)}">${ICON_DOTS}</button></li>`).join('')
    + (store.local || !trashList.length ? '' : `<li class="fl-trash fl-trash-sm"><button data-trash><span class="ficon">${ICON_TRASH}</span><span class="ftext"><span class="fname">Trash</span><span class="fcount">${trashList.length ? plural(trashList.length, 'note') : 'Empty'}</span></span></button></li>`); // phones: no sidebar, so Trash shows here, once something is in it
  // sidebar: All notes, each folder (also drop targets), Trash
  $('#sideFolders').innerHTML = folders.map(f => `<button data-nav="folder" data-folder="${esc(f)}" data-drop="${esc(f)}" class="${fv === f ? 'on' : ''}">${ICON_FOLDER}<span>${esc(f)}</span><em>${boardsList.filter(b => b.folder === f).length || ''}</em></button>`).join('') || '<div class="fl-navnone">No folders yet</div>';
  $('.fl-nav [data-nav="all"]').classList.toggle('on', !fv && !q);
  $('#trashCount').textContent = trashList.length || '';
  $('#navTrash').hidden = !!store.local;
  // "Continue" card back to the open note
  const cur = board && boardsList.find(b => b.id === board.id);
  $('#btnCloseDrawer').hidden = !board || !!q || boardsList.length <= 4; // with a few notes the open one is right there in the grid
  $('#contName').textContent = board ? board.name : '';
  if (cur) { $('#contThumb').classList.add('t-loading'); thumbSrc(cur).then(u => { const el = $('#contThumb'); el.dataset.bg = board.bg || 'dots'; revealThumb(el, u); }); }
  $('#boardList').classList.toggle('list', prefs.fileView === 'list');
  $$('.vseg [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === (prefs.fileView || 'grid')));
  const sorter = SORTS[$('#fileSort').value];
  const list = boardsList.filter(b => q ? b.name.toLowerCase().includes(q) || contentHits.has(b.id) : (folderList.includes(b.folder) ? b.folder : '') === fv) // a note whose folder is gone shows at the top level.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || sorter(a, b));
  $('#boardList').innerHTML = list.map(b => `<li class="${board && b.id === board.id ? 'on' : ''}" data-id="${b.id}"><button class="bopen"><span class="bthumb" data-thumb="${b.id}" data-bg="${esc(b.bg || '')}"></span><span class="btext"><span class="bname">${b.pinned ? `<span class="bpin" title="Pinned">${ICON_PIN}</span>` : ''}${esc(b.name)}</span><span class="bdate">${fmtDate(b.updatedAt)}${q && b.folder ? ' · ' + esc(b.folder) : ''}</span>${q && contentHits.has(b.id) ? `<span class="bsnip">${esc(contentHits.get(b.id))}</span>` : ''}</span></button><button class="ib bmore" data-more title="More" aria-label="More options for ${esc(b.name)}">${ICON_DOTS}</button></li>`).join('')
    || `<li class="fl-empty">${q ? '<b>Nothing found</b>No note has that in its name or its typed text.' : fv ? '<b>This folder is empty</b>Make a new note here, or move one in from its ⋯ menu.' : folders.length ? '<b>No loose notes</b>Everything is tidied into folders.' : '<b>No notes yet</b>Tap “New note” to start writing.'}</li>`;
  for (const b of list) {
    document.querySelector(`.bthumb[data-thumb="${b.id}"]`)?.classList.add('t-loading');
    thumbSrc(b).then(u => revealThumb(document.querySelector(`.bthumb[data-thumb="${b.id}"]`), u, true), () => revealThumb(document.querySelector(`.bthumb[data-thumb="${b.id}"]`), null));
  }
}
/* Transitions.dev — Skeleton loader and reveal: the thumbnail breathes until its picture has loaded, then blurs into view */
function revealThumb(el, url, lazy) {
  if (!el) return;
  if (!url) { el.classList.remove('t-loading'); el.innerHTML = ''; return; }
  const img = new Image(); img.alt = ''; if (lazy) img.loading = 'lazy';
  const done = () => { el.classList.remove('t-loading'); requestAnimationFrame(() => img.classList.add('t-in')); };
  img.addEventListener('load', done, { once: true }); img.addEventListener('error', () => { el.classList.remove('t-loading'); el.innerHTML = ''; }, { once: true });
  img.src = url; el.replaceChildren(img);
}
// small pop-up menu used by note cards and the folder button
function popMenu(anchor, entries) {
  closePopMenu();
  const m = document.createElement('div'); m.className = 'panel menu card-menu'; m.id = 'popMenu'; m.setAttribute('role', 'menu');
  m.innerHTML = entries.map(([label, , cls], i) => label === '-' ? '<div class="sep"></div>' : `<button role="menuitem" data-i="${i}"${cls ? ` class="${cls}"` : ''}>${esc(label)}</button>`).join('');
  document.body.appendChild(m);
  const mr = m.getBoundingClientRect();
  if (anchor.getBoundingClientRect) {
    const r = anchor.getBoundingClientRect();
    m.style.left = clamp(r.right - mr.width, 8, innerWidth - mr.width - 8) + 'px';
    const up = r.bottom + mr.height + 8 > innerHeight;
    m.style.top = (up ? Math.max(8, r.top - mr.height - 4) : r.bottom + 4) + 'px';
    growFrom(m, r, up ? 1 : -1);
  } else { // a point on the page (press and hold): above the finger so it isn't covered, else below
    const up = anchor.y - mr.height - 28 >= 8;
    m.style.left = clamp(anchor.x - mr.width / 2, 8, innerWidth - mr.width - 8) + 'px';
    m.style.top = (up ? anchor.y - mr.height - 28 : Math.min(anchor.y + 28, innerHeight - mr.height - 8)) + 'px';
    growFrom(m, { left: anchor.x, top: anchor.y, width: 0, height: 0 }, up ? 1 : -1);
  }
  m.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { closePopMenu(); entries[b.dataset.i][1](); } };
  m.querySelector('button').focus();
}
function closePopMenu() { const m = $('#popMenu'); if (m) m.remove(); }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#popMenu, [data-more], #btnFolderMenu, #btnShare, #btnNew')) closePopMenu(); }, true);
function showFolder(f) { prefs.folderView = f; savePrefs(); $('#boardSearch').value = ''; renderBoardList(); $('#files').scrollTop = 0; }
$('#boardSearch').addEventListener('input', () => { renderBoardList(); clearTimeout(searchT); searchT = setTimeout(searchNotes, 250); });
// search inside notes (typed text), alongside the name match
let contentHits = new Map(), searchT = 0, searchSeq = 0;
async function searchNotes() {
  const q = $('#boardSearch').value.trim().toLowerCase(), seq = ++searchSeq;
  let hits = [];
  if (q.length >= 2) try { hits = await store.search(q); } catch {}
  if (seq !== searchSeq) return;
  contentHits = new Map(hits.map(h => [h.id, h.snippet])); renderBoardList();
}
async function togglePin(entry) {
  const on = !entry.pinned;
  try { await store.setPinned(entry.id, on); } catch { return toast('Could not pin that note', 1500); }
  entry.pinned = on ? 1 : 0; renderBoardList(); toast(on ? 'Pinned to the top' : 'Unpinned', 900);
}
const ICON_PIN = '<svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6 4 4H6l4-4z"/><path d="M12 14v7"/></svg>';
$('.fl-nav').addEventListener('click', e => {
  if (dragJustEnded) return;
  const b = e.target.closest('[data-nav]'); if (!b) return;
  if (b.dataset.nav === 'trash') return showTrash();
  $('#boardSearch').value = ''; showFolder(b.dataset.nav === 'all' ? '' : b.dataset.folder);
});
$('.vseg').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; prefs.fileView = b.dataset.view; savePrefs(); renderBoardList(); });
$('#btnNew').addEventListener('click', e => {
  e.stopPropagation();
  popMenu($('#btnNew'), [['New note', () => $('#btnNewBoard').click()], ['New folder', () => $('#btnNewFolder').click()], ['-'], ['Import PDF as a new note…', () => { pdfNewNote = true; $('#pdfInput').click(); }], ['Import JasNotes file…', () => $('#jnInput').click()]]);
});
$('#btnSettingsSm').addEventListener('click', () => openSettings());
$('#fileSort').addEventListener('change', e => { prefs.fileSort = e.target.value; savePrefs(); renderBoardList(); });
$('#folderGrid').addEventListener('click', e => {
  if (dragJustEnded) return;
  const m = e.target.closest('[data-fmore]'); if (m) return folderMenu(m, m.dataset.fmore);
  if (e.target.closest('[data-trash]')) return showTrash();
  const b = e.target.closest('[data-folder]'); if (b) showFolder(b.dataset.folder);
});
$('#crumbs').addEventListener('click', e => { const b = e.target.closest('[data-folder]'); if (b) showFolder(b.dataset.folder); });
const cleanName = v => String(v || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
async function saveFolders(list) {
  folderList = [...new Set(list.map(cleanName).filter(Boolean))];
  try { await store.saveFolders(folderList); } catch (err) { toast('Couldn’t save folders: ' + err.message, 3000); }
}
$('#btnNewFolder').addEventListener('click', async () => {
  const name = cleanName(await promptDialog('New folder', '', 'Create')); if (!name) return;
  if (!folderNames().includes(name)) await saveFolders(folderList.concat(name));
  showFolder(name);
});
$('#btnFolderMenu').addEventListener('click', e => { if (prefs.folderView) folderMenu(e.currentTarget, prefs.folderView); });
function folderMenu(anchor, f) {
  const inFolder = prefs.folderView === f;
  popMenu(anchor, [
    ['Rename folder', async () => {
      const name = cleanName(await promptDialog('Rename folder', f)); if (!name || name === f) return;
      for (const b of boardsList.filter(x => x.folder === f)) { await store.setFolder(b.id, name); b.folder = name; }
      await saveFolders(folderList.filter(x => x !== f).concat(name)); if (inFolder) showFolder(name); else renderBoardList();
    }],
    ['Delete folder', async () => {
      const inside = boardsList.filter(x => x.folder === f);
      if (!await confirmDialog(`Delete “${f}”?`, inside.length ? `The ${plural(inside.length, 'note')} inside will move to Your notes. No notes are deleted.` : 'The folder is empty.', 'Delete folder', true)) return;
      try { for (const b of inside) { await store.setFolder(b.id, ''); b.folder = ''; } }
      catch (err) { toast('Couldn’t move the notes out: ' + err.message, 3000); return renderBoardList(); }
      await saveFolders(folderList.filter(x => x !== f)); showFolder(inFolder ? '' : prefs.folderView);
    }],
  ]);
}

// ---------- trash ----------
let trashList = [];
const ICON_TRASH = '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
const ago = t => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; };
async function showTrash() {
  try { trashList = await api('/api/trash'); } catch (err) { return toast(err.message); }
  const row = t => `<li data-tid="${esc(t.tid)}"><span class="tr-text"><b>${esc(t.name)}</b><span class="muted small">Deleted ${ago(t.deletedAt)} · ${fmtMB(t.size)} · gone for good in ${Math.max(1, Math.ceil((t.purgeAt - Date.now()) / 864e5))} days</span></span>`
    + `<button class="btn small" data-restore>Restore</button><button class="btn small danger" data-erase>Delete</button></li>`;
  const body = () => trashList.length ? `<ul class="trash-list">${trashList.map(row).join('')}</ul>` : '<p class="muted">The trash is empty.</p>';
  renderBoardList();
  openDialog(`<h2>Trash</h2><p class="muted" style="margin:0 0 10px">Deleted notes wait here for 30 days, then they’re erased from the server for good. They count toward your storage.</p>
    <div id="trashBody">${body()}</div><div class="btns"><button class="btn danger" data-empty${trashList.length ? '' : ' disabled'}>Empty trash</button><button class="btn primary" data-x>Done</button></div>`, (card, close) => {
    const redraw = () => { card.querySelector('#trashBody').innerHTML = body(); card.querySelector('[data-empty]').disabled = !trashList.length; };
    card.querySelector('[data-x]').onclick = () => close(null);
    // there's one dialog box, so a question replaces the Trash; it comes back afterwards
    card.querySelector('[data-empty]').onclick = async () => {
      if (await confirmDialog('Empty the trash?', `${plural(trashList.length, 'note')} will be erased from the server for good. This can’t be undone.`, 'Empty trash', true))
        try { await send('DELETE', '/api/trash'); toast('Trash emptied'); showStorage(); } catch (err) { toast(err.message); }
      showTrash();
    };
    card.querySelector('#trashBody').onclick = async e => {
      const li = e.target.closest('[data-tid]'); if (!li) return;
      const t = trashList.find(x => x.tid === li.dataset.tid); if (!t) return;
      if (e.target.closest('[data-restore]')) {
        try { await send('POST', `/api/trash/${encodeURIComponent(t.tid)}/restore`); } catch (err) { return toast(err.message); }
        trashList = trashList.filter(x => x !== t); redraw(); toast(`Restored “${t.name}”`); loadBoards().catch(() => {});
      } else if (e.target.closest('[data-erase]')) {
        if (await confirmDialog('Delete for good?', `“${t.name}” will be erased from the server. This can’t be undone.`, 'Delete', true))
          try { await send('DELETE', `/api/trash/${encodeURIComponent(t.tid)}`); showStorage(); } catch (err) { toast(err.message); }
        showTrash();
      }
    };
  });
}

// ---------- drag a note onto a folder (mouse: just drag; touch/pen: press and hold, then drag) ----------
let drag = null, dragJustEnded = false;
$('#boardList').addEventListener('pointerdown', e => {
  const li = e.target.closest('li[data-id]'); if (!li || e.target.closest('[data-more]') || e.button > 0) return;
  drag = { li, id: li.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, ghost: null, over: null,
    hold: e.pointerType === 'mouse' ? 0 : setTimeout(() => startDrag(), 380) };
});
function startDrag() {
  if (!drag || drag.on) return;
  const zones = $$('#folderGrid [data-drop], #sideFolders [data-drop], #crumbs [data-folder]').length || (prefs.folderView ? 1 : 0);
  if (!zones) { drag = null; return; } // nowhere to drop
  drag.on = true;
  const r = drag.li.getBoundingClientRect(), g = drag.li.cloneNode(true);
  g.className = 'drag-ghost'; g.style.width = Math.min(170, r.width) + 'px'; g.style.left = (drag.x - Math.min(170, r.width) / 2) + 'px'; g.style.top = (drag.y - 30) + 'px';
  document.body.appendChild(g); drag.ghost = g; drag.li.classList.add('dragging');
  if (navigator.vibrate) navigator.vibrate(15);
}
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8;
  if (!drag.on) { if (far) { if (drag.hold) { clearTimeout(drag.hold); drag = null; } else startDrag(); } if (!drag || !drag.on) return; }
  e.preventDefault();
  drag.ghost.style.left = (e.clientX - drag.ghost.offsetWidth / 2) + 'px'; drag.ghost.style.top = (e.clientY - 30) + 'px';
  const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest('#folderGrid [data-drop], #sideFolders [data-drop], #crumbs [data-folder]');
  if (drag.over !== t) { if (drag.over) drag.over.classList.remove('drop-on'); drag.over = t; if (t) t.classList.add('drop-on'); }
}, { passive: false });
$('#boardList').addEventListener('touchmove', e => { if (drag && drag.on) e.preventDefault(); }, { passive: false }); // hold-to-drag: don't scroll
const endDrag = async e => {
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const d = drag; drag = null; clearTimeout(d.hold);
  if (!d.on) return;
  d.ghost.remove(); d.li.classList.remove('dragging'); if (d.over) d.over.classList.remove('drop-on');
  dragJustEnded = true; setTimeout(() => { dragJustEnded = false; }, 50);
  const f = d.over ? (d.over.dataset.drop ?? d.over.dataset.folder) : null, entry = boardsList.find(b => b.id === d.id);
  if (f == null || !entry || (entry.folder || '') === f) return;
  try { await store.setFolder(entry.id, f); } catch (err) { return toast('Couldn’t move it: ' + err.message, 2500); }
  entry.folder = f; renderBoardList(); toast(f ? `Moved to ${f}` : 'Moved to Your notes', 1200);
};
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

// ---------- export every note into one PDF ----------
async function exportAllPDF() {
  if (!boardsList.length) return toast('No notes to export');
  commitEdit(); if (dirty) await save();
  const keep = { board, items, layers }, opt = (() => { try { return { size: 'letter', fit: 'width', ...JSON.parse(localStorage.getItem('jn-pdfexport') || '{}') }; } catch { return { size: 'letter', fit: 'width' }; } })();
  const order = [...boardsList].sort((a, b) => (a.folder || '').localeCompare(b.folder || '') || SORTS[prefs.fileSort || 'recent'](a, b));
  const pages = []; exporting = true;
  try {
    for (let i = 0; i < order.length; i++) {
      toast(`Making PDF… note ${i + 1} of ${order.length}`, 600000);
      let b; try { b = await store.get(order[i].id); } catch { continue; }
      board = boardMeta(b); items = normalize(b.items || []); layers = normLayers(b.layers); index();
      if (!items.length && !pageGeom()) continue; // nothing on an endless canvas
      await waitForImages(items);
      pages.push(...await renderPdfPages(pdfPageSpecs(opt), 200)); // 200 dpi keeps a whole account's PDF a sensible size
    }
  } finally { ({ board, items, layers } = keep); index(); exporting = false; requestRender(); }
  hideToast();
  if (!pages.length) return toast('Nothing to export yet');
  download(buildPdf(pages), '.pdf', 'JasNotes – all notes');
}
$('#btnExportAll').addEventListener('click', exportAllPDF);

// ---------- screenshot: drag a box, get a high-resolution PNG on the clipboard ----------
// Renders the note again at 2× (or more) its on-screen sharpness rather than grabbing screen pixels,
// so lines and text stay crisp. Tap instead of dragging for the whole screen; "Whole note" for everything.
let snipOn = false;
const SNIP_MAX_SIDE = 8192, SNIP_MAX_PX = 36e6; // safe canvas limits on phones
function startSnip() {
  if (!board) return;
  commitEdit(); closePopups(); closeZoom && zoomOn && closeZoom();
  snipOn = true; const el = $('#snip'); el.hidden = false; el.classList.remove('busy');
  $('#snipBox').hidden = true; $('#snipWhite').classList.toggle('on', !!prefs.snipWhite);
}
function endSnip() { snipOn = false; $('#snip').hidden = true; }
function shotScale(R) { // pixels per world unit: 2× what the screen shows, at least 3, within canvas limits
  const k = Math.max(3, cam.z * Math.max(dpr, window.devicePixelRatio || 1) * 2);
  return Math.max(0.25, Math.min(k, SNIP_MAX_SIDE / Math.max(R.w, R.h), Math.sqrt(SNIP_MAX_PX / (R.w * R.h))));
}
async function renderShot(R) {
  const inR = items.filter(it => visible(it) && inter(bbox(it), R));
  await waitForImages(inR);
  const k = shotScale(R), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(R.w * k)); c.height = Math.max(1, Math.round(R.h * k));
  const x = c.getContext('2d');
  withView({ W: R.w, H: R.h, dpr: k, x: R.x, y: R.y, z: 1 }, () => prefs.snipWhite ? asExported(() => paintScene(x)) : paintScene(x));
  return new Promise((res, rej) => c.toBlob(b => b ? res({ blob: b, w: c.width, h: c.height }) : rej(new Error('picture too large')), 'image/png'));
}
function copyShot(R) {
  // Start the clipboard write right away (inside the tap), handing it the picture as it renders.
  const job = renderShot(R), pngP = job.then(r => r.blob);
  const done = r => toast(`Copied a ${r.w} × ${r.h} picture — paste it anywhere`, 2600);
  const fallback = async why => { const r = await job; download(r.blob, ' screenshot.png'); toast(why + ' — saved it as a PNG instead', 3500); };
  if (window.JasAndroid && JasAndroid.copyImage) { // JasNotes for Android puts the picture on the system clipboard itself
    job.then(async r => { const ok = JasAndroid.copyImage(String(await blobToDataURL(r.blob)).split(',')[1]); ok ? done(r) : fallback('Couldn’t copy'); })
      .catch(err => toast('Screenshot failed: ' + (err && err.message || err), 3500));
    return;
  }
  if (!navigator.clipboard || !window.ClipboardItem) { fallback('This browser can’t copy pictures').catch(() => {}); return; }
  toast('Copying…', 8000);
  navigator.clipboard.write([new ClipboardItem({ 'image/png': pngP })])
    .then(() => job.then(done), () => fallback('Couldn’t copy to the clipboard').catch(err => toast('Screenshot failed: ' + (err && err.message || err), 3500)));
}
function snipWorld(a, b) { // two client points → world rect
  const r = cv.getBoundingClientRect();
  const x1 = Math.min(a.x, b.x) - r.left, x2 = Math.max(a.x, b.x) - r.left, y1 = Math.min(a.y, b.y) - r.top, y2 = Math.max(a.y, b.y) - r.top;
  return { x: cam.x + x1 / cam.z, y: cam.y + y1 / cam.z, w: (x2 - x1) / cam.z, h: (y2 - y1) / cam.z };
}
function screenWorld() { const r = cv.getBoundingClientRect(); return snipWorld({ x: r.left, y: r.top }, { x: r.right, y: r.bottom }); }
function flashSnip() { const f = $('#snipFlash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
{
  const el = $('#snip'), box = $('#snipBox'); let p0 = null, pid = null;
  const place = (a, b) => { box.hidden = false; Object.assign(box.style, { left: Math.min(a.x, b.x) + 'px', top: Math.min(a.y, b.y) + 'px', width: Math.abs(a.x - b.x) + 'px', height: Math.abs(a.y - b.y) + 'px' }); };
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.snip-bar')) return;
    e.preventDefault(); p0 = { x: e.clientX, y: e.clientY }; pid = e.pointerId; el.setPointerCapture(pid); box.hidden = true;
  });
  el.addEventListener('pointermove', e => { if (p0 && e.pointerId === pid) place(p0, { x: e.clientX, y: e.clientY }); });
  el.addEventListener('pointerup', e => {
    if (!p0 || e.pointerId !== pid) return;
    const p1 = { x: e.clientX, y: e.clientY }, tap = Math.abs(p1.x - p0.x) < 8 && Math.abs(p1.y - p0.y) < 8;
    const R = tap ? screenWorld() : snipWorld(p0, p1); p0 = null;
    flashSnip(); endSnip(); copyShot(R);
  });
  el.addEventListener('pointercancel', () => { p0 = null; box.hidden = true; });
  el.querySelector('.snip-bar').addEventListener('click', e => {
    const b = e.target.closest('[data-snip]'); if (!b) return;
    const a = b.dataset.snip;
    if (a === 'x') return endSnip();
    if (a === 'white') { prefs.snipWhite = prefs.snipWhite ? '' : '1'; savePrefs(); b.classList.toggle('on', !!prefs.snipWhite); return; }
    if (a === 'screen') { flashSnip(); endSnip(); return copyShot(screenWorld()); }
    if (a === 'note') {
      const list = items.filter(visible); if (!list.length) return toast('Nothing on this note yet');
      const B = unionBBox(list), pad = 40; flashSnip(); endSnip();
      return copyShot({ x: B.x - pad, y: B.y - pad, w: B.w + pad * 2, h: B.h + pad * 2 });
    }
  });
  document.addEventListener('keydown', e => { if (snipOn && e.key === 'Escape') { e.stopPropagation(); endSnip(); } }, true);
}


// ---------- JasNotes files (.jasnotes.json): export notes and import them back ----------
// One JSON file holds whole notes: every stroke, shape, text, table, layer, page setting and folder,
// with pictures (and PDF pages) embedded, so the file opens anywhere: another browser, another
// account, or this one after a reset. Importing always adds new notes and never overwrites one.
const JN_FILE = 'jasnotes', JN_FILE_V = 1, JN_EXT = '.jasnotes.json';
function dataURLToBlob(u) { // decoded by hand: the server's Content-Security-Policy blocks fetch() on data: URLs
  const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(String(u)); if (!m) throw new Error('bad picture data');
  if (!m[2]) return new Blob([decodeURIComponent(m[3])], { type: m[1] || 'application/octet-stream' });
  const bin = atob(m[3]), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type: m[1] || 'application/octet-stream' });
}
const blobToDataURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
async function imageBlob(src) {
  src = String(src || '');
  if (src.startsWith('local:')) return idb.get('images', src.slice(6));
  if (src.startsWith('data:')) return dataURLToBlob(src);
  if (src.startsWith('/') || src.startsWith(location.origin)) {
    const r = await fetch(shareSrc(src), { credentials: 'same-origin' }); if (!r.ok) throw new Error('picture ' + r.status); return r.blob();
  }
  return null; // a picture from another website stays a link
}
async function exportNotesFile(ids, base) {
  ids = ids.filter(Boolean); if (!ids.length) return toast('No notes to export');
  commitEdit(); if (board && dirty) await save();
  const many = ids.length > 1, notes = [], images = {}, seen = new Map(); let missing = 0;
  try {
    for (let n = 0; n < ids.length; n++) {
      if (many) toast(`Packing notes… ${n + 1} of ${ids.length}`, 60000);
      const b = await store.get(ids[n]), entry = boardsList.find(e => e.id === ids[n]) || {};
      const its = JSON.parse(JSON.stringify(b.items || []));
      for (const it of its) {
        if (it.type !== 'image' || !it.src) continue;
        if (!seen.has(it.src)) {
          let key = null;
          try { const blob = await imageBlob(it.src); if (blob) { key = 'i' + seen.size; images[key] = await blobToDataURL(blob); } } catch { missing++; }
          seen.set(it.src, key);
        }
        if (seen.get(it.src)) it.src = 'jnimg:' + seen.get(it.src);
      }
      notes.push({ name: b.name, bg: b.bg, paper: b.paper, page: b.page, folder: b.folder || entry.folder || '', pinned: entry.pinned ? 1 : 0, created: b.created || entry.created || b.updatedAt, updatedAt: b.updatedAt, items: its, ...(b.layers ? { layers: b.layers } : {}) });
    }
  } catch (err) { hideToast(); return toast('Export stopped: ' + (err && err.message || err), 4000); }
  const folders = [...new Set(notes.map(n => n.folder).filter(Boolean))];
  const file = { format: JN_FILE, version: JN_FILE_V, app: APP_VERSION, exportedAt: new Date().toISOString(), notes, folders, images };
  hideToast();
  download(new Blob([JSON.stringify(file)], { type: 'application/json' }), JN_EXT, base);
  toast(`Exported ${plural(notes.length, 'note')}${missing ? ` — ${plural(missing, 'picture')} couldn’t be read and ${missing > 1 ? 'were' : 'was'} left out` : ''}`, missing ? 4500 : 2500);
}
const exportAllNotesFile = () => exportNotesFile(boardsList.map(e => e.id), 'JasNotes backup ' + new Date().toISOString().slice(0, 10));
const isNotesFile = f => f && (/\.json$/i.test(f.name || '') || f.type === 'application/json');
async function importNotesFile(file) {
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); } catch { return toast('That isn’t a JasNotes file (it couldn’t be read)', 3500); }
  if (data && Array.isArray(data.items) && !data.notes) data = { format: JN_FILE, notes: [data], images: {} }; // a single raw note
  if (!data || data.format !== JN_FILE || !Array.isArray(data.notes)) return toast('That isn’t a JasNotes file', 3000);
  if (!data.notes.length) return toast('That file has no notes in it', 3000);
  if ((data.version || 1) > JN_FILE_V) toast('That file is from a newer JasNotes — importing what this version understands', 3000);
  const imgs = data.images || {}, uploaded = new Map(), made = [];
  let failed = 0, lastErr = '';
  for (let n = 0; n < data.notes.length; n++) {
    const src = data.notes[n] || {};
    toast(`Importing… ${n + 1} of ${data.notes.length}`, 60000);
    try {
      const its = normalize(Array.isArray(src.items) ? JSON.parse(JSON.stringify(src.items)) : []);
      for (const it of its) {
        const m = it.type === 'image' && /^jnimg:(.+)$/.exec(String(it.src || '')); if (!m) continue;
        if (!uploaded.has(m[1])) uploaded.set(m[1], imgs[m[1]] ? Promise.resolve().then(() => store.image(dataURLToBlob(imgs[m[1]]))) : Promise.resolve(null));
        it.src = await uploaded.get(m[1]) || it.src;
      }
      const page = src.page && typeof src.page === 'object' ? src.page : { size: 'infinite' };
      const meta = { name: String(src.name || 'Imported note').slice(0, 120), bg: src.bg || 'dots', paper: src.paper || 'auto', page, folder: String(src.folder || '') };
      const nb = await store.create(meta);
      await store.put(nb.id, { name: meta.name, bg: meta.bg, paper: meta.paper, page, items: its, layers: Array.isArray(src.layers) ? src.layers : undefined, baseVersion: nb.version });
      if (src.pinned) await store.setPinned(nb.id, true).catch(() => {});
      made.push(nb.id);
    } catch (err) { failed++; lastErr = err && err.message || String(err); console.warn('import failed', err); }
  }
  try { // folders the notes were in (and empty ones in the file) come along
    const want = [...new Set((data.folders || []).concat(data.notes.map(x => x && x.folder)).filter(f => typeof f === 'string' && f))];
    const have = await store.folders().catch(() => []);
    if (want.some(f => !have.includes(f))) await store.saveFolders([...new Set(have.concat(want))]);
  } catch {}
  hideToast();
  await loadBoards().catch(() => {});
  if (!made.length) return toast('Nothing was imported' + (lastErr ? ': ' + lastErr : ''), 5000);
  toast(`Imported ${plural(made.length, 'note')}${failed ? ` — ${failed} couldn’t be added${lastErr ? ' (' + lastErr + ')' : ''}` : ''}`, failed ? 5000 : 2500);
  if (made.length === 1) { await openBoard(made[0]); closeDrawer(); }
}
$('#jnInput').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; importNotesFile(f); });
$('#btnExportJn').addEventListener('click', exportAllNotesFile);
$('#btnImportJn').addEventListener('click', () => $('#jnInput').click());

async function moveToFolder(entry) {
  const folders = folderNames();
  const pick = await openDialog(`<h2>Move “${esc(entry.name)}”</h2>
    <div class="row-wrap">${['', ...folders].map(f => `<button class="chip${(entry.folder || '') === f ? ' on' : ''}" data-f="${esc(f)}">${f ? ICON_FOLDER + esc(f) : 'No folder'}</button>`).join('')}</div>
    <input id="newFolder" maxlength="60" placeholder="Or type a new folder name">
    <div class="btns"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Move</button></div>`, (card, close) => {
    card.querySelectorAll('[data-f]').forEach(b => b.onclick = () => close({ folder: b.dataset.f }));
    const inp = card.querySelector('#newFolder');
    const ok = () => { const v = cleanName(inp.value); if (v) close({ folder: v }); };
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
    card.querySelector('[data-ok]').onclick = ok;
    card.querySelector('[data-x]').onclick = () => close(null);
  });
  if (!pick) return;
  await store.setFolder(entry.id, pick.folder);
  if (pick.folder && !folderList.includes(pick.folder)) await saveFolders(folderList.concat(pick.folder));
  entry.folder = pick.folder; renderBoardList();
  toast(pick.folder ? `Moved to ${pick.folder}` : 'Moved out of the folder', 1400);
}
async function renameNote(entry) {
  const name = await promptDialog('Rename note', entry.name); if (!name) return;
  if (board && board.id === entry.id) { board.name = name; $('#boardName').textContent = name; document.title = name + ' — JasNotes'; markDirty(); renderTabs(); }
  else await store.rename(entry.id, name);
  entry.name = name; renderBoardList();
}
async function deleteNote(entry) {
  const id = entry.id;
  if (!await confirmDialog('Delete note?', store.local ? `“${entry.name}” will be removed from this browser.` : `“${entry.name}” will move to the Trash. You can restore it from there for 30 days.`, 'Delete', true)) return;
  await store.del(id);
  boardsList = boardsList.filter(b => b.id !== id); clearLocal(id);
  if (!store.local) api('/api/trash').then(t => { trashList = t; renderBoardList(); }).catch(() => {});
  if (board && board.id === id) {
    board = null; dirty = false;
    if (boardsList.length) await openBoard(boardsList[0].id); else await newBoard({ name: 'Untitled note' });
  }
  renderBoardList();
}
$('#boardList').addEventListener('click', async e => {
  const li = e.target.closest('li[data-id]'); if (!li || dragJustEnded) return;
  const entry = boardsList.find(b => b.id === li.dataset.id); if (!entry) return;
  const more = e.target.closest('[data-more]');
  if (more) return popMenu(more, [['Open', () => openFromFiles(entry.id)], [entry.pinned ? 'Unpin' : 'Pin to top', () => togglePin(entry)], ['Rename', () => renameNote(entry)], ['Move to folder…', () => moveToFolder(entry)], ['Export JasNotes file', () => exportNotesFile([entry.id], entry.name)], ['-'], ['Delete', () => deleteNote(entry)]]);
  if (e.target.closest('.bopen')) openFromFiles(entry.id);
});
async function openFromFiles(id) { await openBoard(id); closeDrawer(); }
// Boards opened automatically at startup are "scratch" boards: if you never put anything on them,
// they are removed quietly instead of piling up in the list.
const autoIds = () => { try { return JSON.parse(localStorage.getItem('jn-auto') || '[]'); } catch { return []; } };
const setAutoIds = a => { try { localStorage.setItem('jn-auto', JSON.stringify(a.slice(-50))); } catch {} };
async function dropIfUntouched(id) {
  if (!autoIds().includes(id)) return false;
  if (!store.local && readLocal(id)) return false; // empty on the server, but this device has unsynced writing for it
  setAutoIds(autoIds().filter(x => x !== id));
  try {
    const b = await store.get(id);
    if ((b.items || []).length) return false;
    await store.del(id, true); boardsList = boardsList.filter(x => x.id !== id); return true;
  } catch { return false; }
}
const lastNewChoice = () => { try { return JSON.parse(localStorage.getItem('jn-newboard') || '{}') || {}; } catch { return {}; } };
function lastNewBoardMeta() {
  const last = lastNewChoice();
  const size = PAGE_SIZES[last.size] ? last.size : 'infinite';
  const tpl = PATTERN_NAMES[last.tpl] ? last.tpl : 'lines';
  return { paper: PAPERS[last.paper] ? last.paper : 'auto', page: size === 'infinite' ? { size } : { size, landscape: !!last.landscape, count: 1 }, bg: size === 'infinite' ? 'dots' : tpl, folder: prefs.folderView || '' };
}
async function newBoard(meta, auto) {
  if (share) return;
  const b = await store.create(meta);
  boardsList.unshift({ id: b.id, name: b.name, updatedAt: b.updatedAt, created: Date.now(), folder: meta.folder || '', thumbAt: 0 });
  if (auto) setAutoIds(autoIds().concat(b.id));
  await openBoard(b.id);
}
// New board: name, paper colour and page size
const paperChips = (cur, attr) => PAPER_NAMES.map(([k, n]) => `<button class="${k === cur ? 'on' : ''}" ${attr}="${k}">${n}</button>`).join('');
const tplOptions = cur => Object.entries(PATTERN_NAMES).map(([k, n]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${n}</option>`).join('');
const sizeOptions = cur => [['infinite', 'Infinite canvas']].concat(Object.entries(PAGE_SIZES).map(([k, v]) => [k, `${v[2]} page`]))
  .map(([k, n]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${n}</option>`).join('');
$('#btnNewBoard').addEventListener('click', async () => {
  const last = lastNewChoice();
  const meta = await openDialog(`<h2>New note</h2>
    <input id="nbName" maxlength="120" value="Untitled note">
    <div class="menu-label" style="padding:0">Paper</div><div class="seg" id="nbPaper" style="padding:0">${paperChips(last.paper || 'auto', 'data-p')}</div>
    <div class="menu-label" style="padding:0">Size</div>
    <div style="display:flex;gap:8px"><select id="nbSize" class="select">${sizeOptions(last.size || 'infinite')}</select>
    <div class="seg" id="nbOrient" style="padding:0;flex:1"><button data-o="0">Portrait</button><button data-o="1">Landscape</button></div></div>
    <div id="nbTplWrap"><div class="menu-label" style="padding:0 0 6px">Template</div><select id="nbTpl" class="select">${tplOptions(last.tpl || 'lines')}</select></div>
    <div class="btns"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Create</button></div>`, (card, close) => {
    let paperSel = last.paper || 'auto', land = !!last.landscape;
    const syncO = () => {
      const inf = card.querySelector('#nbSize').value === 'infinite';
      card.querySelectorAll('#nbOrient button').forEach(b => b.classList.toggle('on', +b.dataset.o === +land));
      card.querySelector('#nbOrient').style.opacity = inf ? .4 : 1; card.querySelector('#nbTplWrap').hidden = inf;
    };
    syncO();
    card.querySelector('#nbPaper').onclick = e => { const b = e.target.closest('button'); if (!b) return; paperSel = b.dataset.p; card.querySelectorAll('#nbPaper button').forEach(x => x.classList.toggle('on', x === b)); };
    card.querySelector('#nbOrient').onclick = e => { const b = e.target.closest('button'); if (!b) return; land = b.dataset.o === '1'; syncO(); };
    card.querySelector('#nbSize').onchange = syncO;
    const inp = card.querySelector('#nbName'); setTimeout(() => { inp.focus(); inp.select(); }, 30);
    const ok = () => {
      const size = card.querySelector('#nbSize').value, tpl = card.querySelector('#nbTpl').value;
      try { localStorage.setItem('jn-newboard', JSON.stringify({ paper: paperSel, size, landscape: land, tpl })); } catch {}
      close({ name: inp.value.trim() || 'Untitled note', paper: paperSel, page: size === 'infinite' ? { size } : { size, landscape: land, count: 1 }, bg: size === 'infinite' ? 'dots' : tpl, folder: prefs.folderView || '' });
    };
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
    card.querySelector('[data-ok]').onclick = ok;
    card.querySelector('[data-x]').onclick = () => close(null);
  });
  if (!meta) return;
  await newBoard(meta); closeDrawer();
});
async function openBoard(id, skipFlush) {
  commitEdit();
  if (!skipFlush && dirty && board) await save();
  stopCollab();
  if (board && thumbDirty && board.id !== id) await saveThumbNow();
  if (zoomOn && board && board.id !== id) closeZoom();
  const prev = board && board.id !== id && !items.length ? board.id : null;
  let b;
  try { b = await store.get(id); } catch (err) { toast('Couldn’t open note: ' + err.message, 4000); return; }
  if (prev) dropIfUntouched(prev).then(gone => { if (gone) renderBoardList(); });
  board = boardMeta(b); updateInk(); addTab(b.id);
  items = normalize(b.items || []); layers = normLayers(b.layers); index();
  selection.clear(); undoStack.length = 0; redoStack.length = 0; updateUndo(); dirty = false;
  const local = store.local ? null : readLocal(b.id);
  const useLocal = () => { // pages, paper and pattern come back too (older copies have only items and layers)
    board = boardMeta({ ...b, bg: local.bg || b.bg, paper: local.paper || b.paper, page: local.page || b.page }); updateInk();
    items = normalize(local.items); if (local.layers) layers = normLayers(local.layers); index(); dirty = true; scheduleSave(300);
  };
  if (local && Array.isArray(local.items)) {
    if (local.baseVersion === b.version) { useLocal(); toast('Restored changes that hadn’t synced yet'); }
    else if (await confirmDialog('Unsynced changes found', 'This device has edits that never reached the server, but the note has changed since. Keep this device’s version (overwrites the server copy)?', 'Keep this device’s', false)) { useLocal(); forceNext = true; }
    else clearLocal(b.id);
  }
  let c = null; try { c = JSON.parse(localStorage.getItem('jn-cam-' + id) || 'null'); } catch {}
  if (c && isFinite(c.z)) Object.assign(cam, c);
  else if (items.length || pageGeom()) fitAll();
  else { cam.z = 1; cam.x = -W / 2; cam.y = -H / 2; }
  if (!share) try { localStorage.setItem('jn-last', id); } catch {}
  if (share || (!store.local && (b.shared || liveWS))) startCollab();
  $('#boardName').textContent = board.name; document.title = board.name + ' — JasNotes';
  setSave(dirty ? 'Editing…' : store.local ? 'Saved in this browser' : 'Saved');
  syncMenu(); renderBoardList(); updateSubbar(); camChanged();
  const entry = boardsList.find(x => x.id === id);
  thumbDirty = !!(entry && !entry.thumbAt && items.length); if (thumbDirty) scheduleThumb(); // older boards get a thumbnail
}
$('#boardName').addEventListener('click', async () => {
  if (!board || readOnly) return;
  const name = await promptDialog('Rename note', board.name); if (!name) return;
  board.name = name; $('#boardName').textContent = name; document.title = name + ' — JasNotes'; renderTabs();
  const e = boardsList.find(x => x.id === board.id); if (e) e.name = name;
  setAutoIds(autoIds().filter(x => x !== board.id)); // a named board is a keeper
  markDirty(); renderBoardList();
});

// files page (#files in the address bar, so the phone's back button closes it)
let pushedFiles = false;
function openDrawer() {
  if (share) return;
  closePopups(); commitEdit();
  $('#files').hidden = false; renderBoardList();
  if (location.hash !== '#files') { history.pushState(null, '', '#files'); pushedFiles = true; }
}
function closeDrawer() {
  if ($('#files').hidden) return;
  $('#files').hidden = true; closePopMenu();
  if (pushedFiles) { pushedFiles = false; history.back(); }
  else if (location.hash === '#files') history.replaceState(null, '', location.pathname + location.search);
}
function toggleDrawer() { $('#files').hidden ? openDrawer() : closeDrawer(); }
addEventListener('popstate', () => {
  if (location.hash !== '#settings' && !$('#settings').hidden) { pushedSet = false; $('#settings').hidden = true; }
  const want = location.hash === '#files' || (location.hash === '#settings' && !$('#files').hidden);
  if (!want && !$('#files').hidden) { pushedFiles = false; $('#files').hidden = true; closePopMenu(); }
  else if (want && $('#files').hidden) openDrawer();
});
$('#btnMenu').addEventListener('click', () => { openDrawer(); loadBoards().catch(() => {}); if (account) showStorage(); });
$('#btnCloseDrawer').addEventListener('click', closeDrawer);
async function goSignIn() { commitEdit(); if (dirty) await save(); location.href = '/login.html'; }
$('#btnSignIn').addEventListener('click', goSignIn);
$('#btnLogout').addEventListener('click', async () => {
  commitEdit(); if (dirty) await save();
  await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
  try { localStorage.removeItem('jn-last'); } catch {}
  location.replace('/');
});
$('#btnLogoutAll').addEventListener('click', async () => {
  if (!await confirmDialog('Sign out everywhere?', 'Every phone, tablet and computer signed in to JasNotes — including this one — will need your password again.', 'Sign out everywhere', true)) return;
  commitEdit(); if (dirty) await save();
  await fetch('/api/logout-all', { method: 'POST', credentials: 'same-origin' });
  try { localStorage.removeItem('jn-last'); } catch {}
  location.replace('/');
});
$('#btnBackup').addEventListener('click', showBackups);

// ---------- settings page (#settings in the address bar, so back closes it) ----------
let pushedSet = false;
function openSettings() {
  closePopups(); commitEdit(); syncMenu();
  const guest = !account;
  $('#setWho').textContent = guest ? 'Not signed in' : account;
  if (guest) { $('#setUsage').textContent = document.body.classList.contains('noserver') ? 'This copy has no JasNotes server — notes are saved in this browser only.' : 'Notes are saved in this browser only.'; $('#setBar').hidden = true; }
  else showStorage();
  $('#setNav [data-sec="general"]').click(); $('#settings').hidden = false; $('#settings').scrollTop = 0;
  if (location.hash !== '#settings') { history.pushState(null, '', '#settings'); pushedSet = true; }
}
function closeSettings() {
  if ($('#settings').hidden) return;
  $('#settings').hidden = true;
  if (pushedSet) { pushedSet = false; history.back(); }
  else if (location.hash === '#settings') history.replaceState(null, '', location.pathname + (($('#files').hidden) ? '' : '#files'));
}
$('#btnSettings').addEventListener('click', openSettings);
$('#setBack').addEventListener('click', closeSettings);
$('#btnSignIn2').addEventListener('click', goSignIn);
$('#btnHelp').addEventListener('click', showHelp);
$('#btnPenTest').addEventListener('click', penButtonTest);
$('#setNav').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#setNav button').forEach(x => x.classList.toggle('on', x === b));
  $$('#settings .st-sec').forEach(x => { x.hidden = x.dataset.sec !== b.dataset.sec; });
  $('#settings').scrollTop = 0;
});

// ---------- storage limits ----------
let storageWarned = false;
const fmtMB = b => (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB';
async function showStorage() { // "Signed in as x · 12 MB of 50 MB used" in the Files footer; Accounts for the owner
  try {
    const s = await api('/api/storage');
    $('#whoami').innerHTML = `<b>${esc(account)}</b><span>${fmtMB(s.used)}${s.limit ? ` of ${fmtMB(s.limit)}` : ''} used</span>`;
    $('#whoami').classList.toggle('warn', !!s.limit && s.used > s.limit * 0.9);
    $('#sideBar').hidden = !s.limit; if (s.limit) { $('#sideBar').firstElementChild.style.width = Math.min(100, s.used / s.limit * 100) + '%'; $('#sideBar').classList.toggle('warn', s.used > s.limit * 0.9); }
    $('#btnAccounts').hidden = !s.admin; $('#rowAccounts').hidden = !s.admin;
    $('#setWho').textContent = account;
    $('#setUsage').textContent = `${fmtMB(s.used)}${s.limit ? ` of ${fmtMB(s.limit)}` : ''} used`;
    $('#setBar').hidden = !s.limit; if (s.limit) { $('#setBar').firstElementChild.style.width = Math.min(100, s.used / s.limit * 100) + '%'; $('#setBar').classList.toggle('warn', s.used > s.limit * 0.9); }
    if (s.limit && s.used < s.limit) storageWarned = false;
  } catch {}
}
async function showAccounts() { // owner: every account, what it uses, and its limit
  let list; try { list = await api('/api/admin/users'); } catch (err) { return toast(err.message); }
  const row = u => `<tr><td>${esc(u.name)}${u.owner ? ' <span class="muted small">(owner)</span>' : ''}</td><td class="num">${fmtMB(u.used)}</td>`
    + `<td><input class="input acc-lim" type="number" min="1" step="1" inputmode="numeric" data-user="${esc(u.user)}" value="${u.limitMB || ''}" placeholder="No limit" aria-label="Storage limit for ${esc(u.name)} in MB"> MB</td>`
    + `<td><button class="btn small" data-pw="${esc(u.user)}" aria-label="Set a password for ${esc(u.name)}">Set password</button></td></tr>`;
  openDialog(`<h2>Accounts</h2><p class="muted" style="margin:0 0 10px">New accounts get 50 MB. Change a limit and it saves right away; leave it empty for no limit.</p>`
    + `<div class="acc-wrap"><table class="acc"><thead><tr><th>Account</th><th class="num">Used</th><th>Limit</th><th></th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>`
    + `<div class="btns"><button class="btn primary" data-x>Done</button></div>`, (card, close) => {
    card.querySelector('[data-x]').onclick = () => close(null);
    card.querySelectorAll('.acc-lim').forEach(inp => inp.onchange = async () => {
      try { const r = await send('PATCH', '/api/admin/users/' + encodeURIComponent(inp.dataset.user), { limitMB: inp.value === '' ? null : +inp.value }); inp.value = r.limitMB || ''; toast('Saved'); showStorage(); }
      catch (err) { toast(err.message); }
    });
    card.querySelectorAll('[data-pw]').forEach(btn => btn.onclick = () => setAccountPassword(btn.dataset.pw));
  });
}
function setAccountPassword(user) {
  openDialog(`<h2>Set a password for ${esc(user)}</h2><input id="ap1" type="password" placeholder="New password (8+ characters)" autocomplete="new-password"><input id="ap2" type="password" placeholder="Repeat it" autocomplete="new-password"><p id="apErr" class="err"></p><p class="muted small" style="margin:0">Tell them the new password. Their other devices are signed out.</p><div class="btns"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Set password</button></div>`, (card, close) => {
    card.querySelector('[data-x]').onclick = () => close(null);
    card.querySelector('[data-ok]').onclick = async () => {
      const a = card.querySelector('#ap1').value, b = card.querySelector('#ap2').value, e = card.querySelector('#apErr');
      if (a !== b) { e.textContent = 'Passwords don’t match'; return; }
      try { await send('PATCH', '/api/admin/users/' + encodeURIComponent(user), { password: a }); close(true); toast('Password set'); }
      catch (x) { e.textContent = x.message; }
    };
  });
}
$('#btnAccounts').addEventListener('click', showAccounts);
function openPassword(mustSet) {
  openDialog((mustSet ? `<h2>Set a new password</h2><p class="muted" style="margin:0">JasNotes moved to a new server, so your password needs setting again. Your notes are all here.</p>` : `<h2>Change password</h2><input id="pw0" type="password" placeholder="Current password" autocomplete="current-password">`) + `<input id="pw1" type="password" placeholder="New password (8+ characters)" autocomplete="new-password"><input id="pw2" type="password" placeholder="Repeat new password" autocomplete="new-password"><p id="pwErr" class="err"></p><p class="muted small" style="margin:0">Other devices will be signed out.</p><div class="btns"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Change</button></div>`, (card, close) => {
    card.querySelector('[data-x]').onclick = () => close(null);
    card.querySelector('[data-ok]').onclick = async () => {
      const [a, b1, b2] = ['#pw0', '#pw1', '#pw2'].map(s => (card.querySelector(s) || {}).value || '');
      const err = card.querySelector('#pwErr');
      if (b1 !== b2) { err.textContent = 'New passwords don’t match'; return; }
      try { await send('POST', '/api/password', { current: a, next: b1 }); close(true); toast('Password changed'); }
      catch (x) { err.textContent = x.message; }
    };
  });
}
$('#btnPassword').addEventListener('click', () => openPassword(false));


// more menu
$('#btnMore').addEventListener('click', e => { e.stopPropagation(); const m = $('#moreMenu'); const show = m.hidden; closePopups(); m.hidden = !show; if (show) $$('#moreMenu details[open]').forEach(d => { d.open = false; }); syncMenu(); }); // opens compact: groups closed
$('#moreMenu').style.maxHeight = 'calc(100dvh - 80px)'; $('#moreMenu').style.overflow = 'auto';
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#moreMenu, #btnMore, #tablePop, #insertPop, #toolInsert, #colorPop, .spectrum')) closePopups();
}, true);
function fmtSecs(s) { return s >= 60 ? (s / 60) + ' min' : s + ' s'; }
function syncMenu() {
  $('#snapGrid').checked = !!prefs.snap;
  $('#shapeSnapChk').checked = prefs.shapeSnap !== false;
  $('#curveSmoothChk').checked = prefs.curveSmooth !== false;
  $('#scribbleChk').checked = prefs.scribble !== '0';
  const paged = !!(board && board.page.size !== 'infinite');
  if (board) $('#patSel').innerHTML = (paged ? Object.keys(PATTERN_NAMES) : FREE_PATTERNS).map(k => `<option value="${k}"${k === board.bg ? ' selected' : ''}>${PATTERN_NAMES[k]}</option>`).join('');
  $('#ppRow').hidden = !paged; $('#ppChk').checked = !!prefs.pagePanel;
  if (!pagePanelOn()) $('#pagePanel').hidden = true; else queuePagePanel();
  $$('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.theme === prefs.theme));
  $$('#fingerSeg button').forEach(b => b.classList.toggle('on', b.dataset.finger === prefs.fingerMode));
  $$('#penTimeSeg button').forEach(b => b.classList.toggle('on', +b.dataset.sec === prefs.penTimeout));
  $$('#holdSeg button').forEach(b => b.classList.toggle('on', +b.dataset.ms === holdMs()));
  $('#penTimeRow').hidden = prefs.fingerMode !== 'auto';
  $('#unlockBtn').hidden = !items.some(i => i.locked);
  if (board) {
    $('#paperSeg').innerHTML = paperChips(board.paper, 'data-paper');
    $('#pageSel').innerHTML = sizeOptions(board.page.size);
    const paged = board.page.size !== 'infinite';
    $('#orientSeg').hidden = !paged;
    $$('#orientSeg button').forEach(b => b.classList.toggle('on', +b.dataset.o === +!!board.page.landscape));
    $('#removePageBtn').hidden = !paged; $('#btnAddPage').hidden = $('#tsThumbs').hidden = $('#tsPages').hidden = !paged;
    $('#tsThumbs').setAttribute('aria-pressed', !!prefs.pagePanel);
    $('#fitPageBtn').hidden = !paged;
  }
  $('#signInMenu').hidden = !!account;
  $$('#startupSeg button').forEach(b => b.classList.toggle('on', b.dataset.s === prefs.startup));
  $$('#penBtnSeg button').forEach(b => b.classList.toggle('on', b.dataset.b === prefs.penButton));
  $('#verLabel').textContent = 'JasNotes ' + APP_VERSION;
}
$('#startupSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.startup = b.dataset.s; savePrefs(); syncMenu(); });
$('#penBtnSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.penButton = b.dataset.b; savePrefs(); syncMenu(); });
$('#themeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.theme = b.dataset.theme; if (b.dataset.theme === 'dark' || b.dataset.theme === 'oled') prefs.darkKind = b.dataset.theme; savePrefs(); applyTheme(); syncMenu(); });
$('#fingerSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.fingerMode = b.dataset.finger; savePrefs(); syncMenu(); });
$('#holdSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.holdMs = +b.dataset.ms; savePrefs(); syncMenu(); });
$('#penTimeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; prefs.penTimeout = +b.dataset.sec; savePrefs(); syncMenu(); });
$('#paperSeg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !board) return;
  board.paper = b.dataset.paper; updateInk(); syncMenu(); markDirty();
});
$('#pageSel').addEventListener('change', e => {
  if (!board) return;
  const size = e.target.value;
  const oldG = pageGeom(), sizes = board.page.sizes;
  if (oldG && size !== 'infinite') pushUndo();
  board.page = size === 'infinite' ? { size } : { size, landscape: !!board.page.landscape, count: board.page.count || 1, ...(sizes ? { sizes } : {}) };
  const G = pageGeom(); if (oldG && G) { relayout(oldG, G); index(); }
  syncMenu(); markDirty(); fitAll();
});
$('#orientSeg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !board || board.page.size === 'infinite') return;
  const land = b.dataset.o === '1'; if (land === !!board.page.landscape) return;
  const oldG = pageGeom(); pushUndo(); board.page.landscape = land; relayout(oldG, pageGeom()); index();
  syncMenu(); markDirty(); requestRender();
});
function toggleTheme() { prefs.theme = uiDark ? 'light' : (prefs.darkKind || 'dark'); savePrefs(); applyTheme(); syncMenu(); } // remembers Dark or OLED
$('#snapGrid').addEventListener('change', e => { prefs.snap = e.target.checked; savePrefs(); });
$('#shapeSnapChk').addEventListener('change', e => { prefs.shapeSnap = e.target.checked; savePrefs(); });
$('#curveSmoothChk').addEventListener('change', e => { prefs.curveSmooth = e.target.checked; savePrefs(); });
$('#scribbleChk').addEventListener('change', e => { prefs.scribble = e.target.checked ? '1' : '0'; savePrefs(); });
$('#patSel').addEventListener('change', e => { if (!board) return; board.bg = e.target.value; syncMenu(); markDirty(); requestRender(); });
$('#ppChk').addEventListener('change', e => { prefs.pagePanel = e.target.checked; savePrefs(); renderPagePanel(); });
$('#btnShare').addEventListener('click', e => { e.stopPropagation(); closePopups(); popMenu($('#btnShare'), [['Screenshot to clipboard', startSnip], ['Export picture (PNG)', exportPNG], ['Export PDF…', exportPDFDialog], ['Export JasNotes file', () => board && exportNotesFile([board.id])]]); });
$('#btnAddPage').addEventListener('click', () => { addPage(); });
$('#moreMenu').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  closePopups();
  if (a.dataset.act === 'fit') fitAll();
  if (a.dataset.act === 'export') exportPNG();
  if (a.dataset.act === 'exportpdf') exportPDFDialog();
  if (a.dataset.act === 'exportjn' && board) exportNotesFile([board.id]);
  if (a.dataset.act === 'shot') startSnip();
  if (a.dataset.act === 'pages') openPages();
  if (a.dataset.act === 'fitpage') fitContentToPages();
  if (a.dataset.act === 'zoom100') zoomTo(1);
  if (a.dataset.act === 'zoombox') zoomOn ? closeZoom() : openZoom();
  if (a.dataset.act === 'layers') openLayers();
  if (a.dataset.act === 'laser') { setTool('laser'); toast('Laser pointer: drag to point · K · pick another tool to stop', 2400); }
  if (a.dataset.act === 'tape') { setTool('tape'); toast('Tape: drag to cover · tap tape to peel · pick another tool to stop', 2400); }
  if (a.dataset.act === 'signin') goSignIn();
  if (a.dataset.act === 'settings') openSettings();
  if (a.dataset.act === 'pdf') $('#pdfInput').click();
  if (a.dataset.act === 'unlock') {
    const locked = items.filter(i => i.locked); if (!locked.length) return;
    pushUndo(); locked.forEach(i => { delete i.locked; });
    autoSelect(); selection = new Set(locked.map(i => i.id)); changed(); syncMenu();
    toast(`Unlocked ${locked.length} item${locked.length > 1 ? 's' : ''} — they're selected now`, 2500);
  }
});
$('#zoomLabel').addEventListener('click', () => zoomTo(1));
$('#zoomLabel').addEventListener('dblclick', fitAll);
$('#btnUndo').addEventListener('click', undo);
$('#btnRedo').addEventListener('click', redo);

async function exportPNG() {
  const list = selection.size ? selItems() : items;
  if (!list.length) return toast('Nothing to export yet');
  commitEdit();
  await waitForImages(list);
  const B = unionBBox(list), pad = 40;
  const scale = Math.min(2, 8000 / Math.max(B.w + pad * 2, B.h + pad * 2));
  const c = document.createElement('canvas');
  c.width = Math.ceil((B.w + pad * 2) * scale); c.height = Math.ceil((B.h + pad * 2) * scale);
  const x = c.getContext('2d');
  asExported(bgColor => {
    x.fillStyle = bgColor; x.fillRect(0, 0, c.width, c.height);
    x.setTransform(scale, 0, 0, scale, (pad - B.x) * scale, (pad - B.y) * scale);
    for (const it of list) drawItem(x, it);
  });
  c.toBlob(blob => download(blob, '.png'), 'image/png');
}
function download(blob, ext, base) {
  const name = (base || (board ? board.name : 'board')).replace(/[\\/:*?"<>|]/g, '_') + ext;
  if (window.JasAndroid) { // the Android app saves files itself: blob links don't download inside an app
    const r = new FileReader();
    r.onload = () => JasAndroid.saveFile(name, blob.type || 'application/octet-stream', String(r.result).split(',')[1]);
    r.readAsDataURL(blob); return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function waitForImages(list) {
  return Promise.all(list.filter(i => i.type === 'image').map(i => new Promise(res => {
    const r = getImg(i.src); if (r.ok || r.err) return res();
    r.img.addEventListener('load', res, { once: true }); r.img.addEventListener('error', res, { once: true });
  })));
}
// PDF export. Page boards export page for page. Infinite boards are scaled onto a standard
// paper size: either fitted to the page width (as many pages as needed) or onto one page.
function pdfPageSpecs(opt) {
  const G = pageGeom();
  if (G) return Array.from({ length: G.count }, (_, i) => { const r = pageRect(i, G); return { wPt: r.w, hPt: r.h, z: 1, camX: r.x, camY: r.y, rect: r }; });
  let [w, h] = PAGE_SIZES[opt.size]; if (opt.landscape) [w, h] = [h, w];
  const B = unionBBox(items), m = 36;
  const spec = (k, camX, camY) => ({ wPt: w, hPt: h, z: k, camX, camY, rect: { x: camX, y: camY, w: w / k, h: h / k } });
  if (opt.fit === 'one') {
    const k = Math.min((w - 2 * m) / B.w, (h - 2 * m) / B.h, 2);
    return [spec(k, B.x + B.w / 2 - w / 2 / k, B.y + B.h / 2 - h / 2 / k)];
  }
  const k = Math.min((w - 2 * m) / B.w, 2), stepH = (h - 2 * m) / k;
  const n = Math.min(300, Math.max(1, Math.ceil(B.h / stepH)));
  return Array.from({ length: n }, (_, i) => spec(k, B.x - m / k, B.y + i * stepH - m / k));
}
async function exportPDFDialog() {
  if (pageGeom()) return exportPDF({});
  if (!items.length) return toast('Nothing to export yet');
  const last = (() => { try { return JSON.parse(localStorage.getItem('jn-pdfexport') || '{}'); } catch { return {}; } })();
  const opt = await openDialog(`<h2>Export PDF</h2><p class="muted" style="margin:0">This note is an endless canvas, so it will be scaled to fit a standard paper size.</p>
    <div style="display:flex;gap:8px"><select id="exSize" class="select">${Object.entries(PAGE_SIZES).map(([k, v]) => `<option value="${k}"${k === (last.size || 'letter') ? ' selected' : ''}>${v[2]}</option>`).join('')}</select>
    <div class="seg" id="exOrient" style="padding:0;flex:1"><button data-o="0">Portrait</button><button data-o="1">Landscape</button></div></div>
    <div class="seg" id="exFit" style="padding:0"><button data-f="width">Fit width (more pages)</button><button data-f="one">Fit on one page</button></div>
    <div class="btns"><button class="btn" data-x>Cancel</button><button class="btn primary" data-ok>Export</button></div>`, (card, close) => {
    let land = !!last.landscape, fit = last.fit || 'width';
    const sync = () => {
      card.querySelectorAll('#exOrient button').forEach(b => b.classList.toggle('on', +b.dataset.o === +land));
      card.querySelectorAll('#exFit button').forEach(b => b.classList.toggle('on', b.dataset.f === fit));
    };
    sync();
    card.querySelector('#exOrient').onclick = e => { const b = e.target.closest('button'); if (b) { land = b.dataset.o === '1'; sync(); } };
    card.querySelector('#exFit').onclick = e => { const b = e.target.closest('button'); if (b) { fit = b.dataset.f; sync(); } };
    card.querySelector('[data-x]').onclick = () => close(null);
    card.querySelector('[data-ok]').onclick = () => close({ size: card.querySelector('#exSize').value, landscape: land, fit });
  });
  if (!opt) return;
  try { localStorage.setItem('jn-pdfexport', JSON.stringify(opt)); } catch {}
  exportPDF(opt);
}
async function exportPDF(opt) {
  commitEdit();
  await waitForImages(items);
  toast('Making PDF…', 60000);
  const pages = await renderPdfPages(pdfPageSpecs(opt), 300);
  download(buildPdf(pages), '.pdf');
  hideToast();
}
async function renderPdfPages(specs, dpi) {
  const pages = [];
  for (const sp of specs) {
    const scale = Math.min(dpi / 72, Math.sqrt(16e6 / (sp.wPt * sp.hPt))); // ~dpi, kept under 16 megapixels a page
    const c = document.createElement('canvas'); c.width = Math.round(sp.wPt * scale); c.height = Math.round(sp.hPt * scale);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    // draw through the normal renderer, with the camera parked on this page
    withView({ W: sp.wPt, H: sp.hPt, dpr: scale, x: sp.camX, y: sp.camY, z: sp.z }, () => asExported(bgColor => {
      x.setTransform(scale, 0, 0, scale, 0, 0); x.fillStyle = bgColor; x.fillRect(0, 0, W, H);
      drawPattern(x, { x: 0, y: 0, w: W, h: H });
      setWorld(x);
      for (const it of drawOrder()) if (inter(bbox(it), sp.rect)) drawItemOp(x, it);
    }));
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.95));
    c.width = c.height = 0;
    pages.push({ jpg: new Uint8Array(await blob.arrayBuffer()), pw: Math.round(sp.wPt * scale), ph: Math.round(sp.hPt * scale), wPt: sp.wPt, hPt: sp.hPt });
  }
  return pages;
}
function buildPdf(pages) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (num, ...body) => { offs[num] = len; push(`${num} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pages.forEach((p, i) => {
    const P = 3 + 3 * i, cs = `q ${p.wPt} 0 0 ${p.hPt} 0 0 cm /Im${i} Do Q`;
    obj(P, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.wPt} ${p.hPt}] /Resources << /XObject << /Im${i} ${P + 1} 0 R >> >> /Contents ${P + 2} 0 R >>`);
    obj(P + 1, `<< /Type /XObject /Subtype /Image /Width ${p.pw} /Height ${p.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>\nstream\n`, p.jpg, '\nendstream');
    obj(P + 2, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  });
  const total = 3 + 3 * pages.length, xref = len;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let k = 1; k < total; k++) push(String(offs[k]).padStart(10, '0') + ' 00000 n \n');
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
function showHelp() {
  const rows = [
    ['Pen / Apple Pencil / S-Pen', 'Pressure-sensitive ink. While you’re using the pen, fingers pan & zoom so your palm won’t draw; a few seconds after you put it down, fingers draw again. Tap the “Pen mode” pill to end it straight away, or change it under ⋯ → Fingers.'],
    ['PDFs', 'Import from ⋯ → Import PDF, the picture button, or drag a PDF onto the note. Pages are locked so you can write on them; unlock from the ⋯ menu.'],
    ['Dark mode', 'The moon button switches the app theme; ⋯ → Theme → Auto follows your device. Notes on Auto paper follow the theme; exports of Auto paper come out white.'],
    ['Lasso (O)', 'Draw a loop around strokes, text or shapes to select them, then drag inside the selection to move it or use the corner handles to resize.'],
    ['Neat shapes', 'Draw a line, circle, rectangle, triangle or diamond and keep the pen still for a moment — it snaps into a clean shape. Turn off in the ⋯ menu.'],
    ['Smooth curves', 'Draw a curve and keep the pen still at the end — the wobbles smooth out. Turn off in the pen options or Settings.'],
    ['Zoom writing box (Z)', 'Write big in the panel at the bottom; it lands small in the dashed box on the page. Writing into the shaded right end moves the box along; ↵ starts a new line. Drag the box by its tab.'],
    ['Notes & folders', 'The grid button (top left, or B) opens all your notes. Make folders there, open a folder to add notes into it, and use a note’s ⋯ menu to rename, move or delete it.'],
    ['Fountain pen', 'Pen → Fountain: lines get thick and thin with the stroke direction (and pressure), like a real nib.'],
    ['Screenshots', 'The screenshot button (or Ctrl/⌘ Shift S) lets you drag a box over any part of a note, and copies it as a sharp, high-resolution PNG. Tap instead of dragging for the whole screen.'],
    ['Back up & move notes', 'Export a JasNotes file (.jasnotes.json) from the note’s ⋯ menu, a note’s ⋯ in Files, or Settings for every note. Import it from Files → New, Settings, or drop it on a note: it adds the notes, pictures included.'],
    ['Any colour', 'The rainbow swatch opens a full colour picker. Your favourite colours stay in the same places — hold one to change it.'],
    ['Locked pictures & PDF pages', 'Press and hold for 3 seconds (with the select or lasso tool, or a finger) to unlock one.'],
    ['Pictures', 'Select a picture to rotate or crop it.'],
    ['Rotate anything', 'Drag the round handle above any selection to turn it; it clicks into place at 0°, 90°, 180° and 270° (hold Shift for 15° steps).'],
    ['Paper & pages', 'Pick paper colour and size when creating a note, or change it under ⋯ → Paper. Page sizes (Letter, A4, …) show real pages with “+ Add page”, and export as a PDF.'],
    ['Erase with the pen', 'Hold the S-Pen side button, or flip a pen that has an eraser end.'],
    ['Two fingers', 'Pinch to zoom, drag to pan, quick two-finger tap to undo.'],
    ['Flowcharts', 'Pick a shape (R), tap to place it and type its label. Select a shape and tap a blue + to add the next connected step, or drag from + to another shape.'],
    ['Connectors (L)', 'Drag from one flowchart box to another — the arrow stays attached when you move them. Drag an end onto any outline (a circle, a pen curve, another line) and it pins to that exact spot.'],
    ['Arrows (A)', 'Small arrows you drag anywhere. They never stick to shapes. Pick the head size and ends in the options.'],
    ['Copy style', 'Select something, tap Copy style (Ctrl/⌘ Alt C), then tap other things to give them the same colour, fill, line and text style. Esc stops. Paste style (Ctrl/⌘ Alt V) does the whole selection.'],
    ['Tables', 'Insert from the toolbar, or paste cells copied from Excel / Google Sheets / a web page. Double-tap a cell to edit; Tab and Enter move between cells.'],
    ['Adding pictures', 'Insert, paste, or drag a picture onto the note. On page notes pictures and PDFs are scaled to fit the page.'],
    ['Text', 'Double-tap empty space (or use T) to start typing anywhere. Paste plain text to drop it on the note.'],
  ];
  const keys = [['V', 'Select'], ['O', 'Lasso'], ['Z', 'Zoom writing box'], ['H / Space', 'Pan'], ['P', 'Pen'], ['M', 'Highlighter'], ['E', 'Eraser'], ['T', 'Text'], ['N', 'Sticky note'], ['R', 'Shapes'], ['L', 'Connector'], ['A', 'Arrow'], ['K', 'Laser pointer'], ['I', 'Picture'], ['B', 'Notes'], ['Shift D', 'Dark / light mode'], ['Ctrl/⌘ Z · Shift Z', 'Undo · Redo'], ['Ctrl/⌘ D', 'Duplicate'], ['Ctrl/⌘ Alt C · V', 'Copy · paste style'], ['Ctrl/⌘ 0', 'Zoom 100%'], ['Ctrl/⌘ Shift S', 'Screenshot to clipboard'], ['Shift 1', 'Zoom to fit'], ['Delete', 'Delete selection'], ['Enter', 'Edit selected text']];
  openDialog(`<h2>Tips</h2><table>${rows.map(r => `<tr><td><b>${r[0]}</b></td><td class="muted">${r[1]}</td></tr>`).join('')}</table><h2>Keyboard</h2><table>${keys.map(k => `<tr><td><kbd>${k[0]}</kbd></td><td>${k[1]}</td></tr>`).join('')}</table><div class="btns"><button class="btn primary" data-ok>Got it</button></div>`,
    (card, close) => { card.querySelector('[data-ok]').onclick = () => close(true); });
}

// After signing in, offer to move boards made in this browser into the account.
async function offerMove() {
  let local = [];
  try {
    for (const meta of await browserStore.list()) {
      const b = await browserStore.get(meta.id);
      if ((b.items || []).length) local.push(meta); else await browserStore.del(b.id); // untouched starter boards
    }
  } catch { return; }
  if (!local.length) return;
  const go = await confirmDialog(`Move ${local.length} note${local.length > 1 ? 's' : ''} into your account?`,
    `You made ${local.length > 1 ? 'these notes' : 'this note'} in this browser before signing in. Moving ${local.length > 1 ? 'them' : 'it'} saves ${local.length > 1 ? 'them' : 'it'} on your server so ${local.length > 1 ? 'they open' : 'it opens'} on all your devices.`, 'Move to my account');
  if (!go) return;
  toast('Moving notes…', 60000);
  let moved = 0;
  for (const meta of local) {
    try {
      const b = await browserStore.get(meta.id);
      const its = normalize(b.items || []), keys = new Set(), urls = new Map();
      for (const it of its) if (it.type === 'image' && String(it.src).startsWith('local:')) keys.add(it.src.slice(6));
      for (const k of keys) { const blob = await idb.get('images', k); if (blob) urls.set(k, await serverStore.image(blob)); }
      for (const it of its) if (it.type === 'image' && String(it.src).startsWith('local:')) it.src = urls.get(it.src.slice(6)) || it.src;
      const nb = await serverStore.create({ name: b.name, bg: b.bg, paper: b.paper, page: b.page, folder: b.folder || '' });
      await serverStore.put(nb.id, { name: b.name, bg: b.bg, paper: b.paper, page: b.page, items: its, layers: b.layers, baseVersion: nb.version });
      for (const k of keys) await idb.del('images', k);
      await browserStore.del(b.id);
      moved++;
    } catch (err) { console.warn('move failed', err); }
  }
  try { // empty folders made before signing in come along too
    const mine = await browserStore.folders();
    if (mine.length) { await serverStore.saveFolders([...new Set((await serverStore.folders()).concat(mine))]); localStorage.removeItem('jn-folders'); }
  } catch {}
  hideToast();
  toast(moved === local.length ? `Moved ${moved} note${moved > 1 ? 's' : ''} into your account` : `Moved ${moved} of ${local.length} note${local.length === 1 ? '' : 's'} — the rest are still in this browser`, 3500);
}
// ---------- start ----------
async function init() {
  applyTheme(); resize(); updateDots(); updateUndo(); // size the canvas first — share links need it too
  const shareToken = new URLSearchParams(location.search).get('s');
  if (shareToken) return initShare(shareToken);
  let st = { user: null };
  try { st = await api('/api/state'); } catch { /* offline or no server: carry on with this browser's boards */ }
  // a static copy of the app (no JasNotes server behind it) can only keep boards in the browser
  const noServer = navigator.onLine && typeof st.setupNeeded !== 'boolean';
  document.body.classList.toggle('noserver', noServer);
  account = st.user || null; liveWS = st.live === 'ws';
  store = account ? serverStore : browserStore;
  document.body.classList.toggle('guest', !account);
  $('#whoami').textContent = account ? 'Signed in as ' + account : 'Not signed in — notes are saved in this browser only.';
  if (account) showStorage();
  if (account) await offerMove();
  try { await loadBoards(); } catch (err) {
    if (store.local) { toast('This browser is blocking storage (private mode?) — notes won’t be kept', 5000); }
    else throw err;
  }
  for (const aid of autoIds()) if (boardsList.find(b => b.id === aid)) await dropIfUntouched(aid);
  let id = localStorage.getItem('jn-last');
  if (!boardsList.find(b => b.id === id)) id = boardsList[0] && boardsList[0].id;
  if (prefs.startup === 'new' || !id) {
    const now = new Date();
    const name = 'Notes ' + now.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    await newBoard({ name, ...lastNewBoardMeta() }, true);
  } else await openBoard(id);
  if (prefs.startup === 'files') openDrawer(); // opens on the notes list, the last note behind it
  renderBoardList();
  if (document.body.classList.contains('noserver')) $('#whoami').textContent = 'This copy has no JasNotes server — notes are saved in this browser only.';
  setTool(['select', 'lasso', 'hand', 'pen', 'highlighter', 'eraser', 'text', 'sticky', 'shape', 'connector', 'arrow'].includes(prefs.lastTool) ? prefs.lastTool : 'pen');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
init();

// test hook — only when the page is opened with ?debug
if (new URLSearchParams(location.search).has('debug')) window.__jn = { applyDock, get items() { return items; }, get board() { return board; }, cam, get selection() { return selection; }, save, setTool, addPageBtn, rotHandle, selBBox, getFrame, handlesOf, get prefs() { return prefs; }, get zb() { return zb; }, openZoom, get boardsList() { return boardsList; }, saveThumbNow, recognizeShape, get layers() { return layers; }, get tool() { return tool; }, get penReturn() { return penReturn; }, get collab() { return collab; }, get share() { return share; }, openShare, polyWorld, get fading() { return fading; }, renderPagePanel, markDirty, openPages, get pageClip() { return pageClip; }, openLayers, groupSel, ungroupSel, selectAll };
})();
