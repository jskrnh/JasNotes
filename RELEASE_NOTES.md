# jasNotes — Release Notes

**Website:** https://notes.jskrnh.xyz *(planned address — goes live once added to your Cloudflare Tunnel)*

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
