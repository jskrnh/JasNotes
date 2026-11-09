'use strict';
// Builds dist/: the front end as plain files, for hosting without the JasNotes server
// (e.g. the Cloudflare Workers test site). Boards there are saved in the browser only.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const pdfjs = path.dirname(require.resolve('pdfjs-dist/package.json'));

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });

// pdf.js for PDF import (the server normally serves these from node_modules)
const v = path.join(dist, 'vendor', 'pdfjs');
fs.mkdirSync(v, { recursive: true });
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) fs.copyFileSync(path.join(pdfjs, 'build', f), path.join(v, f));
fs.cpSync(path.join(pdfjs, 'standard_fonts'), path.join(v, 'standard_fonts'), { recursive: true });
fs.cpSync(path.join(pdfjs, 'cmaps'), path.join(v, 'cmaps'), { recursive: true });

// the same security headers the server sends
fs.writeFileSync(path.join(dist, '_headers'), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self'; font-src 'self' data:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000
/index.html
  Cache-Control: no-cache
/login.html
  Cache-Control: no-cache
/welcome.html
  Cache-Control: no-cache
/sw.js
  Cache-Control: no-cache
`);

let n = 0;
(function count(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? count(path.join(d, e.name)) : n++; })(dist);
console.log(`dist/ ready: ${n} files`);
