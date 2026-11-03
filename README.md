# jasNotes

A self-hosted, GoodNotes-style infinite canvas for handwriting, brainstorming, flowcharts and "just dump it on a page" notes. Runs in Docker on your own server; works in any modern browser on phone, tablet or laptop and can be installed like an app.

## What it does

- **Infinite canvas** — pan and zoom forever. Dots, grid, lined or blank background per board.
- **Pen support** — Apple Pencil and Samsung S-Pen with pressure. The first time a pen touches the screen, fingers switch to pan/zoom so your palm doesn't draw. S-Pen side button (or a pen's eraser end) erases.
- **Highlighter and stroke eraser.**
- **Flowcharts** — Process, Decision, Start/End, Input/Output, Document, Database, Subprocess, Preparation, Ellipse. Connectors stay attached when shapes move (elbow or straight, arrows, dashed, labels). Select a shape and tap a blue **+** to add the next connected step in one tap.
- **Text and sticky notes** — double-tap empty space to start typing anywhere.
- **Tables** — insert any size, or paste cells straight from Excel, Google Sheets or a web page. Tab / Enter move between cells.
- **Pictures** — insert, paste or drag in. Large phone photos are shrunk before upload.
- **Login** — passwords hashed with bcrypt, HTTP-only session cookies, login rate limiting, no public sign-up by default.
- **Your storage** — every board and picture lives in one folder on your server.
- Undo/redo, copy/paste between boards, export to PNG, autosave with offline retry, conflict handling when two devices edit the same board.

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
Open `http://<your-truenas-ip>:3080` on your laptop. The first screen asks you to **create your account** — that becomes the owner account. Draw something, add a shape and a table, reload, and check it's all still there.

> On plain `http://` the **Paste** button and "Install app" are disabled by the browser. Ctrl/⌘+V still works. Both start working once you're on the HTTPS address in step 5.

### 5. Expose it through your Cloudflare Tunnel
1. Cloudflare Zero Trust → **Networks → Tunnels** → your existing tunnel → **Public Hostname** → **Add a public hostname**.
2. Subdomain `notes`, domain `jskrnh.xyz` (or whatever you prefer).
3. Service: **HTTP** → `<your-truenas-ip>:3080`.
4. Save, then open `https://notes.jskrnh.xyz` and sign in.

Optional extra lock: add a **Cloudflare Access** application for that hostname (email one-time code) so nobody can even reach the login page.

### 6. Install it on your devices
- **iPad / iPhone (Safari):** Share → **Add to Home Screen**.
- **Android (Chrome):** ⋮ → **Install app**.
- **Laptop (Chrome / Edge):** install icon in the address bar.

## Updating
Push changes to GitHub → wait for the Action → in Dockge open the stack → **Update** (pulls the new image) → **Restart**. Your notes are in the data folder and are untouched.

## Settings (environment variables)
| Variable | Default | Meaning |
|---|---|---|
| `ALLOW_SIGNUP` | `false` | `true` shows a "Create an account" link so family members can have their own private boards |
| `SESSION_DAYS` | `30` | How long a device stays signed in |
| `COOKIE_SECURE` | `auto` | Marks the login cookie HTTPS-only when served over HTTPS |
| `MAX_IMAGE_MB` | `20` | Largest picture upload |
| `MAX_BOARD_MB` | `50` | Largest board save |

## Where the data lives
```
/data/users.json                 accounts (bcrypt password hashes)
/data/sessions.json              signed-in devices (hashed tokens)
/data/boards/<user>/<id>.json    one file per board
/data/boards/<user>/.trash/      deleted boards (restore by moving back)
/data/images/<user>/             pictures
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
