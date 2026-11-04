# jasNotes — Release Notes

**Website:** https://notes.jskrnh.xyz *(planned address — goes live once added to your Cloudflare Tunnel)*

## v1.2.0 — 3 November 2026

### New
- **Paper colours** — White, Ivory, Gray and Black, plus Auto (follows light/dark mode). Choose when creating a board or change any time under ⋯ → Paper. Ink stays readable: black ink shows light on black paper.
- **Page sizes** — Letter, A4, A5, Legal, A3 and Tabloid, portrait or landscape, alongside the infinite canvas. Pages sit on a desk background with a **+ Add page** button under the last page; ⋯ → Remove last page takes one away.
- **Export PDF** — page boards export as a real PDF at the chosen paper size, one page per page.
- **New board dialog** — name, paper colour and size in one step; remembers your last choice.
- **Start without signing in** — the site now opens straight into a board, like wtrline.com. Boards and pictures are saved in that browser. A welcome card explains this on the first visit.
- **Sign in to keep it** — after signing in, boards made in that browser can be moved into your account in one tap (pictures included). Empty starter boards are cleaned up quietly. Signing out returns to browser-only mode.

### Fixed
- New page boards now open showing the first page.
- Moving boards into an account no longer leaves picture copies behind in the browser.

### Housekeeping
- Code checked with a linter (no unused or undefined code); the test hook only loads with `?debug`.
- README updated for the new start flow; duplicate Cloudflare Access note removed.

---

## v1.1.0 — 3 November 2026

### New
- **Dark mode** — moon button in the top bar (or Shift+D), plus Auto / Light / Dark under ⋯ → Theme. Auto follows your phone or computer. Ink, shapes, tables and sticky notes adapt; PDF pages stay white; exported PNGs are always light.
- **Import PDF** — ⋯ → Import PDF, the picture button, or drag a PDF onto the board. Pages are placed next to your existing work as locked pages you can write and highlight on. Password-protected PDFs ask for the password. Progress bar with Stop; up to 300 pages.
- **Lock / unlock** — lock any picture or item so it can't be moved by accident; unlock everything from the ⋯ menu.
- **Sign out everywhere** — in the boards drawer; signs out every phone, tablet and computer.

### Changed
- **Pen mode now switches off by itself.** While you're using the Apple Pencil or S-Pen, fingers pan and zoom (palm rejection). After you put the pen down, fingers draw again — after 5 s, 15 s (default) or 1 min, set under ⋯ → Fingers. A "Pen mode" pill shows when it's on; tap it to give fingers back straight away. Fingers can also be set to Always draw or Always pan.

### Security
- Confirmed: your login is stored only in the data folder on your NAS. The GitHub repo is private and contains no passwords, keys or tokens; the Docker image contains only app code.
- Login attempts are now also limited per username (10 failed tries locks that username for 15 minutes), on top of the per-device limit. Failed logins are logged in the container log.
- Account, session, board and picture files are written owner-only (no other user on the NAS can read them).
- Account and board data are marked never-cache, so browsers and Cloudflare never keep a copy.
- Tighter browser security policy, HTTPS-only enforcement when served over HTTPS.
- New guide for putting the whole site behind Cloudflare Access (email code) so the login page itself isn't public.

### Deployment
- New test build: the `dev` branch builds `ghcr.io/jskrnh/jasnotes:dev`; `compose.test.yaml` runs it on port 3081 with its own data, so new versions can be tried before updating the live app.

---

## v1.0.0 — 3 November 2026 · First release

### Canvas & handwriting
- Infinite canvas with pan and zoom (5%–1200%); dots, grid, lined or blank background per board.
- Pressure-sensitive pen for Apple Pencil and S-Pen, with smoothing and fast live inking on large boards.
- Automatic palm rejection: once a pen is detected, fingers pan and zoom instead of drawing.
- S-Pen side button / pen eraser end erases; two-finger tap undoes.
- Highlighter and stroke eraser.

### Brainstorming & flowcharts
- Nine flowchart shapes plus sticky notes, all with editable labels that auto-grow.
- Connectors that stay attached to shapes, with elbow or straight routing, arrowheads, dashed style and labels.
- One-tap "+" to add the next connected step in any direction.
- Free text anywhere — double-tap empty space to start typing.

### Tables, pictures & paste
- Insert tables of any size; add/remove rows and columns; header row toggle.
- Paste tables from Excel, Google Sheets or web pages; paste plain text as a text block.
- Insert, paste or drag in pictures; large phone photos are resized before upload.
- Copy and paste items between boards; duplicate; bring to front / send to back.

### Accounts, storage & sync
- Login with bcrypt-hashed passwords, HTTP-only session cookies, login rate limiting, cross-site request blocking and a strict Content Security Policy.
- First visit creates the owner account; public sign-up off by default.
- All boards and pictures stored as files in one folder on your server; deleted boards go to a trash folder.
- Autosave, offline retry with on-device backup, and a choice when the same board was edited on two devices.

### App & deployment
- Installable as an app on iPad, iPhone, Android and desktop (over HTTPS).
- Docker image built automatically by GitHub Actions (amd64 + arm64); ready-made Dockge stack for TrueNAS SCALE; Cloudflare Tunnel instructions.
- Export a board or a selection as PNG.

### Known limitations
- Eraser removes whole strokes (no partial erase yet).
- Two devices editing the same board at the same moment aren't merged live — you choose which version to keep.
- No PDF import or page-based notebooks yet.
