# JasNotes

A self-hosted, GoodNotes-style infinite canvas for handwriting, brainstorming, flowcharts and "just dump it on a page" notes. Runs in Docker on your own server; works in any modern browser on phone, tablet or laptop and can be installed like an app.

## What it does

- **Welcome page** — first-time visitors see a short tour of what JasNotes does (`/welcome.html`), then go straight to the app.
- **Start without an account** — the app opens straight into a fresh note (or your last one — your choice), saved in that browser. Sign in and those notes move to your server.
- **Notes page** — the grid button (or B) opens all your notes: folders, thumbnails, search, sort, and a ⋯ menu on each note to rename, move or delete it. Folders can be created, renamed and deleted (their notes are kept).
- **Neat shapes** — draw a line, circle, rectangle, triangle or four-sided shape and hold the pen still; it becomes a real shape (the same as the Shapes tool) with handles to resize it, and drawn triangles and quads get a handle on each corner. The eraser removes shapes and connectors it touches.
- **Zoom writing box** — write big in a panel at the bottom of the screen; it lands small on the page and moves along as you write (great on phones).
- **Monthly backup** of all notes to a private GitHub repo.
- **Infinite canvas or real pages** — pan and zoom forever, or pick Letter, A4, A5, Legal, A3 or Tabloid pages (portrait or landscape) with **+ Add page**. Paper in White, Ivory, Gray or Black (or Auto, which follows the theme); dots, grid, lined or blank, plus page templates: ruled with margin, Cornell notes, to-do list, weekly planner and music staff.
- **Top bar with tabs** (default) — open notes as tabs, a flush tool row with a realistic pen tray, inline colours and every tool; scrolls sideways on phones. Or switch to the floating toolbar in Settings.
- **Layout** — one slim top bar (‹ Files, name, save cloud, undo/redo, add page, export, ⋯), tools grouped with an **Insert** menu, options docked beside the active tool, and a Files library with a sidebar, Continue card, grid/list view and **+ New** (note, folder, PDF as a new note).
- **Pens** — ballpoint or fountain pen (thick/thin with stroke direction), thickness slider, any colour from the built-in spectrum picker (same on every device), and editable favourite colours for ink, highlighter, fills and sticky notes.
- **Pen support** — Apple Pencil and Samsung S-Pen with pressure. While you write, fingers pan/zoom so your palm doesn't draw; a few seconds after you put the pen down (5 s / 15 s / 1 min), fingers draw again — like GoodNotes and Samsung Notes. S-Pen side button (or a pen's eraser end) erases.
- **PDF import** — pages land on the board as locked pages you can write and highlight on; password-protected PDFs supported. On page boards each imported page keeps the PDF's own size and orientation; very long pages are split into page-sized pages (also **Split into pages** on any long picture). PDFs up to 500 MB.
- **Mixed page sizes** — one notebook can hold pages of different sizes (Pages → ⋯ → Page size…); export to PDF keeps each page's size.
- **Dark mode** — moon button, or Auto to follow your device. Notes on Auto paper follow it.
- **Highlighter, eraser (whole stroke or partial) and lasso select.** Selections rotate and scale as one block with a Samsung Notes-style handle.
- **Movable toolbar** — drag its grip to any edge: horizontal along the top or bottom, vertical on the left or right, centred on that side. On small screens extra tools sit behind an expand button.
- **Shapes** — rectangle, rounded rectangle, circle, triangles, diamond, pentagon, hexagon, octagon, star, heart, cloud, arrow, plus and speech bubble.
- **Flowcharts** — Process, Decision, Start/End, Input/Output, Document, Database, Subprocess, Preparation, Ellipse. Connectors stay attached when shapes move (elbow or straight, arrows, dashed, labels). Select a shape and tap a blue **+** to add the next connected step in one tap.
- **Text and sticky notes** — double-tap empty space to start typing anywhere. Text boxes understand basic markdown: headings, lists, checkboxes, quotes, bold, italic, code and strike. Four fonts: Sans, Serif, Mono and Handwriting (Caveat, served locally under the SIL Open Font License).
- **Trash** — deleted notes can be restored for 30 days, then they're erased from the server along with pictures no other note uses; the trash counts toward storage.
- **Export all** — every note into one PDF from the Files page.
- **Compact tool options** — each tool shows its name, your 4 most recently used colours and its size; ˅ opens everything else.
- **Pens** — ballpoint, fountain, pencil, rainbow, and a fading pen for presenting; a **laser pointer** (⋯ menu or K); solid, dashed or dotted lines; neon glow; scribble over ink to erase it.
- **Tape** — ⋯ → Tape: cover answers, tap to peel them back, tap again to cover. Cover all / Peel all in its options.
- **Mirror and fill** — flip a selection left-right or upside down; with the Shapes tool, tap a shape to fill it.
- **Paper** — dots, grid, graph, isometric, lined or blank; on pages also ruled-with-margin, Cornell notes, to-do, weekly and daily planners and music staff. Page thumbnails can sit beside the page.
- **Notes page** — pin notes to the top; search finds note names and the typed text inside notes.
- **Tables** — insert any size, or paste cells straight from Excel, Google Sheets or a web page. Tab / Enter move between cells.
- **Pictures** — insert, paste or drag in; rotate (free rotation handle on any selection) and crop. Large phone photos are shrunk before upload; on page boards pictures are scaled to fit the page.
- **Login** — passwords hashed with bcrypt, HTTP-only session cookies, login limits per IP and per username, "Sign out everywhere". Anyone can create an account from the sign-in page (at most 5 new accounts per address every 15 minutes); each account has its own private notes and a storage limit (50 MB for new accounts; the owner sees every account's use and changes limits in Files → Accounts). Your login is stored only in the data folder on your server — never in the GitHub repo or the Docker image.
- **Your storage** — every board and picture lives in one folder on your server.
- Undo/redo, copy/paste between boards, export to PNG (and PDF for page boards), autosave with offline retry, conflict handling when two devices edit the same board.

## Deploy on TrueNAS SCALE (Dockge + Cloudflare Tunnel)

### 1. Put the code on GitHub
1. Create a new **private** repo called `jasnotes` under your GitHub account.
2. Upload everything in this folder (keep the `.github` folder — it builds the Docker image).
3. Open the repo's **Actions** tab and wait for **Build image** to go green (about 3–5 minutes).
4. Go to your GitHub profile → **Packages** → `jasnotes` → **Package settings** → set visibility to **Public** *(the image only contains code, never your notes)*. If you'd rather keep it private, see "Private image" below.

### 2. Make a folder for the data
In TrueNAS: **Datasets** → pick your pool → **Add Dataset** → name it `jasnotes` (e.g. under `apps`). Note the full path, e.g. `/mnt/tank/apps/jasnotes`.

### 3. Create the stack in Dockge
1. Dockge → **+ Compose** → stack name `jasnotes`.
2. Paste the contents of `compose.yaml`.
3. Change `/mnt/POOL/apps/jasnotes` to the path from step 2.
4. **Deploy**.

### 4. Test on your home network first
Open `http://<your-truenas-ip>:3080` on your laptop. The app opens straight into a board. Tap **☰ → Sign in**: the first time, this creates your **owner account** — do this before step 5, so nobody else can claim it. Draw something, add a shape and a table, reload, and check it's all still there.

> On plain `http://` the **Paste** button and "Install app" are disabled by the browser. Ctrl/⌘+V still works. Both start working once you're on the HTTPS address in step 5.

### 5. Expose it through your Cloudflare Tunnel
1. Cloudflare Zero Trust → **Networks → Tunnels** → your existing tunnel → **Public Hostname** → **Add a public hostname**.
2. Subdomain `notes`, domain `jskrnh.xyz` (or whatever you prefer).
3. Service: **HTTP** → `<your-truenas-ip>:3080`.
4. Save, then open `https://notes.jskrnh.xyz` and sign in.

### 6. Install it on your devices
- **iPad / iPhone (Safari):** Share → **Add to Home Screen**.
- **Android (Chrome):** ⋮ → **Install app**.
- **Laptop (Chrome / Edge):** install icon in the address bar.

## Updating (test first, then live)
1. New versions are pushed to the **`dev`** branch first. GitHub builds `ghcr.io/jskrnh/jasnotes:dev`.
2. **Test stack (one-time setup):** in TrueNAS make a second dataset (e.g. `jasnotes-test`), then in Dockge **+ Compose** → name `jasnotes-test` → paste `compose.test.yaml` → change the path → **Deploy**. Open `http://<truenas-ip>:3081`. It has its own account and data, so testing never touches real notes.
3. After each new `dev` build: Dockge → `jasnotes-test` → **Update**. Try the changes.
4. Happy with it? `dev` is merged into `main`, which builds `:latest`. Then Dockge → `jasnotes` → **Update**. Your notes live in the data folder and are untouched.

## Monthly backups to GitHub
Once a month (on `BACKUP_DAY`, default the 1st) the server packs the whole data folder — boards, pictures, thumbnails and accounts, but not sign-in sessions — into a `.tar.gz` and commits it to a private GitHub repo. The ☰ menu → **Backups** shows the last backup and has **Back up now** (owner account only).

Setup (once):
1. GitHub → **New repository** → name `jasnotes-backups`, **Private**, create it (empty is fine).
2. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. Repository access: **Only select repositories** → `jasnotes-backups`. Permissions → **Contents: Read and write**. Generate and copy it.
3. Dockge → `jasnotes` stack → Edit → under `environment:` add
   ```
   - BACKUP_GITHUB_REPO=jskrnh/jasnotes-backups
   - BACKUP_GITHUB_TOKEN=github_pat_...
   ```
   → **Save** → **Update**.
4. In JasNotes: ☰ → **Backups** → **Back up now** to check it works.

Files land at `jasnotes-backups/<YYYY-MM>/jasnotes-<date>.tar.gz`. Backups over 25 MB are split into `.part01`, `.part02`… files.

**Restoring:** download the file(s) for the month you want; if there are parts, join them first (`cat jasnotes-*.part* > backup.tar.gz`). Stop the stack, extract into the data folder (`tar -xzf backup.tar.gz -C /mnt/POOL/apps/jasnotes`), start the stack again.

GitHub keeps every old backup in the repo's history, so the repo slowly grows; GitHub recommends staying under a few GB — plenty for years of notes.

## Test site on Cloudflare Workers (jasnotes.jskrnh.workers.dev)
A copy of the front end runs on Cloudflare as a test site. It has **no JasNotes server**, so there is no sign-in there and boards are saved in that browser only — it's for trying new versions, not for keeping notes.

Every push to the `dev` branch rebuilds it (`npm run build:static` → `dist/`) and deploys it with the **Test site** GitHub Action. One-time setup:
1. Cloudflare dashboard → **My Profile → API Tokens → Create Token** → template **Edit Cloudflare Workers** → **Continue to summary → Create Token**. Copy the token.
2. Cloudflare dashboard → **Workers & Pages** → copy the **Account ID** shown on the right.
3. GitHub → the `JasNotes` repo → **Settings → Secrets and variables → Actions → New repository secret**: add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. GitHub → **Actions → Test site → Run workflow** (or push to `dev`).

The deploy uses the Worker name `jasnotes` from `wrangler.jsonc`, so it replaces the copy already at jasnotes.jskrnh.workers.dev.

## Keep the login page private (recommended)
The app has its own login, but you can also hide the whole site behind Cloudflare so strangers never even see the login page:
1. Cloudflare **Zero Trust** → **Access** → **Applications** → **Add an application** → **Self-hosted**.
2. Application domain: `notes.jskrnh.xyz`. Session duration: 1 month.
3. Policy: **Allow** → Include → **Emails** → your email address.
4. Save. Now opening the site first asks for a one-time code sent to your email (once a month per device), then shows the JasNotes login.

Without Access, visitors can still open the app and use it with boards stored in *their own* browser — nothing is saved on your server unless they sign in, and sign-up is off.

## Settings (environment variables)
| Variable | Default | Meaning |
|---|---|---|
| `SESSION_DAYS` | `30` | How long a device stays signed in |
| `COOKIE_SECURE` | `auto` | Marks the login cookie HTTPS-only when served over HTTPS |
| `MAX_IMAGE_MB` | `20` | Largest picture upload |
| `MAX_BOARD_MB` | `50` | Largest board save |
| `BACKUP_GITHUB_REPO` | — | `owner/repo` of a private repo for monthly backups |
| `BACKUP_GITHUB_TOKEN` | — | Fine-grained token with Contents: read & write on that repo |
| `BACKUP_DAY` | `1` | Day of the month to back up (1–28) |
| `BACKUP_PATH` | `jasnotes-backups` | Folder inside the repo |

## S-Pen side button
⋯ menu → **S-Pen / stylus side button**:
- **Hold to erase** (default) — hold the button while writing to erase.
- **Click to switch** — click the button while the pen hovers to switch between pen and eraser.
- **Off**

Browsers on Android often don't pass the S-Pen button to web pages at all (Firefox doesn't). The **Android app** below reads the button from the system, so both options work there. In a browser, open ⋯ → **Test your pen button…** to see what your phone reports. **Copy log** gives a report to share.

## Android app (S-Pen button)
`android/` is JasNotes for Android: your JasNotes site in an app, plus the S-Pen side button. It reads the button the way [xnotes-android](https://github.com/shardulvs/xnotes-android) does (MIT): from the touch stream, the hover stream and stylus key events. It also rewrites the special codes older Samsung builds use for a stroke made with the button held. The page gets the button through `window.jnPenButton(held)`. Files you save (PNG, PDF, backups) go to **Downloads/JasNotes**. The status bar follows the app's light or dark theme.

- **Get it:** on every push to `main` that changes `android/`, GitHub Actions builds `jasnotes.apk` and puts it on the **JasNotes for Android** release (`/releases/tag/android`). Pushes to `dev` build it as a test download under the workflow run. On the phone, open the release while signed in to GitHub, download `jasnotes.apk`, and open it to install. If Android asks, allow installs from your browser.
- **Updates** install over the old version. The signing key is in `android/signing/`, which is fine in this private repo. Don't make the repo public with it there.
- **Another address:** the app opens `https://note.jskrnh.xyz/`. Build with `-PsiteUrl=https://…/` to point it somewhere else.

## Sharing a note
Tap the **person +** button next to Export to make links for the open note:
- **View only:** anyone with the link sees the note, live, without signing in.
- **Can edit:** anyone with the link can draw and type in it with you, live, without signing in. They're asked for a name, so you can see who's there.

Each link can expire after 1, 7 or 30 days. Turning a link off stops it straight away. Pictures that people with an edit link add count toward your storage limit.

Live updates use server-sent events (`/api/boards/<id>/live` and `/api/s/<token>/live`). Cloudflare Tunnel passes them through as they are. If you put **Cloudflare Access** in front of the whole site, people you share with can't open links, because Access asks them to sign in first.

## Where the data lives
```
/data/users.json                 accounts (bcrypt password hashes)
/data/sessions.json              signed-in devices (hashed tokens)
/data/boards/<user>/<id>.json    one file per board
/data/boards/<user>/<id>.thumb.jpg  board thumbnail for the boards list
/data/backup.json                when the last GitHub backup ran
/data/boards/<user>/.trash/      deleted notes (restore by moving back)
/data/boards/<user>/folders.json  folder names (folders can be empty)
/data/images/<user>/             pictures
/data/shares.json                shared links (who owns them, which note, view/edit, expiry)
```
Back up the dataset with a TrueNAS **periodic snapshot task** and you're covered.

## Private image (optional)
Keep the package private and, on the TrueNAS shell, run once:
```
docker login ghcr.io -u jskrnh
```
Use a GitHub personal access token with `read:packages` as the password.

## Run locally without Docker
```
npm install
npm start          # http://localhost:3000
```
