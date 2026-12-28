# JasNotes — Release Notes

**Website:** https://note.jskrnh.xyz  
**Test site:** https://jasnotes.jskrnh.workers.dev

## v1.37.0 — 28 December 2026

### A tidier top bar
- **The tools sit in the middle of the bar** instead of starting at the left edge. On a narrow screen the row still scrolls from its first tool.
- **One pen in the bar.** The bar used to show the ballpoint, fountain pen and pencil side by side, and the same pens again in the pen's options. Now it shows only the pen you're using, then the highlighter and eraser. Tap the pen again to pick another kind (ballpoint, fountain, pencil, rainbow or fading), and the bar switches to it.
- **No repeated colours.** The pen's and highlighter's options now show only the extra colours ("More colours"). The five in the bar, and the any-colour (+) button, aren't repeated there.

## v1.36.0 — 13 December 2026

### Smoother menus, messages and saving
Small motions on the controls around your page, never on the page itself. Nothing you write or draw moves.
If your device is set to reduce motion, they become a short fade.

- **Menus grow out of the button you tapped.** Insert, ⋯, the colour and table pickers, and the press-and-hold
  menu now open with a quick scale and fade from that button, instead of popping in. They still close at once.
- **Dialogs settle in.** Rename, confirm and the other dialogs fade and scale into place while the shade fades in.
- **Messages rise in and drop away.** The little message at the bottom slides up with a soft blur and leaves
  quicker than it came, instead of blinking on and off.
- **Waiting messages shimmer.** "Adding picture…", "Splitting into pages…" and other messages that end in "…"
  get a soft sweep, so you can tell JasNotes is still working.
- **"Splitting into pages…" stays up while it works.** Before, it vanished straight away.
- **The save cloud changes smoothly.** The dots, tick and ! now cross-fade, and the tick draws itself each time a
  save lands.
- **The Insert button changes icon smoothly** when you pick a tool from it.
- **Note thumbnails fade in.** On the notes page, each thumbnail pulses gently while it loads, then blurs into view.
- **Sign-in shakes the field to fix.** A wrong password, or passwords that don't match, shakes that box and
  outlines it in red until you type.
- **The arrow on "Start writing"** on the welcome page steps forward when you point at it.

Transitions adapted from [Transitions.dev](https://transitions.dev).

## v1.35.0 — 11 December 2026

### A calmer JasNotes
Less on screen at once, more room for your page. Nothing was removed: every tool is still one tap away.

**Tool row**
- **Rarely used tools sit behind Insert (⊕).** Table, connector arrow, arrow, Import PDF, screenshot, tape and laser pointer moved into the Insert menu at the end of the row. Their keys still work (L, A, K, Ctrl/⌘ Shift S). Text, shapes, sticky notes and pictures keep their own buttons.
- **A shorter pen tray.** It shows the ballpoint, fountain pen and pencil, plus the highlighter and eraser. The rainbow and fading pens show only while you use them. Tap your pen again to choose any of the five pens.
- **Phones and tablets in portrait show just the pen in your hand,** plus the highlighter and eraser. That brings the colours into view without scrolling. Tap the pen to switch to another one.
- **No hand tool on phones.** Two fingers already move and zoom the page, so the button steps aside. It's still there on tablets and computers, and H still works.
- On a computer the whole row now fits with room to spare, even at 1024 px.

**Top bar**
- **One place to export:** the ⋯ menu (Picture, PDF, Screenshot, JasNotes file). The separate export button is gone.
- **No Paste button with a keyboard and mouse.** Ctrl/⌘ V does the same. On touch screens the button stays.
- **Share appears once you're signed in.** Before, it only showed a message saying you needed to sign in.

**Notes page**
- **The Continue card shows only when you have more than 4 notes.** With fewer, the open note is right there in the grid.
- **Trash on phones shows once something is in it.** It's still in the sidebar on bigger screens.
- **One main button.** Sign in in the sidebar is now a plain button, so **New** is the only blue one. The open note's thumbnail has a thin outline instead of a glow.

**Settings**
- The small grey section title (GENERAL, PEN & TOUCH…) repeated the menu item you'd just tapped, so it's hidden. Screen readers still read it.

## v1.34.1 — 11 December 2026

### Interface polish (compared against Excalidraw)
- **A blank note now tells you where to start.** A new, empty note shows a short hint in the middle: on a laptop the keys for Pen, Text, Shapes and moving around; on a phone or tablet how to write, type and zoom. It disappears as soon as you draw or type anything.
- **Tool keys on the buttons.** With a mouse and keyboard, each tool shows its shortcut letter in the corner (V, O, H, T, R, N, I, L, A, K), like Excalidraw. Hidden on touch screens.
- **The whole tool row fits at 1440 px.** The last tool (Import PDF) used to be cut off and faded at the right edge on common laptop screens. The spacing between groups is a bit tighter, so it fits now.
- **The fade at the edge of the tool row only shows when there are more tools.** On phones it fades on the right while there's more to scroll to, and on the left once you've scrolled, so you can tell which way to swipe. When everything fits, nothing fades.
- **Pens show up in dark mode.** The fading pen and the fountain pen's tip used the dark ink colour, so they nearly vanished on the dark top bar. They now use the ink colour as it looks on dark paper.

## v1.34.0 — 10 December 2026

### Your own handwriting as a font
- **New font: My handwriting.** It's made from letters you drew yourself. Pick it from the font menu for text boxes, sticky notes, shapes, tables and arrow labels, just like Sans, Serif, Mono and Handwriting.
- It has capital letters, small letters and numbers. Punctuation like . , ! ? isn't drawn yet, so those characters show in the Handwriting font (Caveat) so they still look hand-written.
- It works offline and looks the same on every device, including shared links.

## v1.32.0 — 3 December 2026

### Smooth curves
- **Hold still at the end of a curve and its wobbles smooth out.** Draw a curve with the pen and keep the pen still for a moment before lifting. The shaky line becomes one smooth curve with the same ends and the same overall path. Small or tangled strokes, like handwriting, are left alone.
- Turn it on or off in the pen options (**Hold to neaten → Smooth curves**) or in **Settings → Smooth curves**. The same spot in the pen options also switches **Shapes** (neat lines, circles and boxes) on or off.

### Arrows can snap to shapes
- **New "Snap to shapes" option for the Arrow tool.** When it's on, an arrow's ends pin to the exact spot on a shape, pen curve or line they land on, and follow it when it moves. When it's off (the default), arrows stay free as before.
- **Change it for arrows you've already drawn:** select them and tap **Ends → Snap to shapes**. Turning it off lets go of anything they were pinned to.

## v1.31.1 — 3 December 2026

### Sharper arrows
- **Arrow tips are sharp now.** The line used to run all the way to the tip, so its rounded end poked out past the point of the head. The line now stops inside the head.
- **Heads on thick arrows are wider,** so they always stand out clearly from the line. This also fixes arrows and connectors you've already drawn.

## v1.31.0 — 3 December 2026

### Lines no longer grab everything
- **Lines you draw with the pen don't stick to boxes or pictures any more.** Before, dragging a line's end over a picture, a shape or a text box snapped it to that thing's outer box, so the end jumped to the edge of a square. Now a pen line's end stays exactly where you put it.
- **Line ends pin to the exact spot on any outline.** Drag a line's end onto a circle, a curve you drew with the pen, a triangle or another line, and it pins to that exact point. A small ring shows where it'll land. Move, resize or rotate the shape and the end stays on the same spot.
- **Moving a line on its own lets go of what it's pinned to.** Select it together with the shape to move them both.
- **Connector arrows meet the real outline.** A connector to a circle, triangle, cloud, heart or turned shape now touches its actual edge, not the corner of an invisible box. Connectors still attach to flowchart boxes, sticky notes, text and tables. They don't attach to pictures any more.
- Lines that were already stuck to a picture or a box stay as they are until you drag their end once.

### New: Arrow tool (A)
- **Small arrows you drag anywhere,** like the ones in flowcharts, but they never attach to anything. It's in Insert (+) and on the top bar, or press **A**.
- Choose the colour, thickness, one or two heads, and the head size (Small, Medium or Large). Hold **Shift** while you drag to keep it straight across, up and down, or at 45°.
- **Head size for any arrow:** select an arrow or connector and pick Small, Medium or Large under Arrow head.

### New: Copy style
- **Copy one thing's look onto others.** Select something and tap the paintbrush (or Copy style, or press **Ctrl/⌘ Alt C**). Then tap other things to give them the same colour, fill, line thickness, dash, opacity, font and arrow heads. Press **Esc** or tap empty space to stop.
- **Paste style** (**Ctrl/⌘ Alt V**) gives the copied look to everything you've selected.
- **Use colour for pen** makes the selected thing's colour your pen, text and arrow colour.

## v1.30.3 — 29 November 2026

### Security
- **A stranger can no longer lock you out of your account.** Before, 10 wrong passwords typed for your username, from anywhere, blocked it for 15 minutes. Now the 10-try limit applies per username from one internet address. A much higher limit (100 in 15 minutes) still slows guessing that's spread across many addresses. You can sign in from your own devices even while someone else is guessing.
- **Pinned build tools.** The deploy now uses an exact wrangler version and exact GitHub Actions commits instead of "whatever is newest". That protects deploys from a hijacked package release.
- **Removed a leftover test file** (a local test cookie, `f.txt`) from the repo, and set git to ignore files like it.

## v1.30.2 — 28 November 2026

### Rainbow pen
- **The rainbow pen is drawn as one smooth, solid line.** Its colours now blend gradually along the stroke, with no dashed edges and no darker patches where the pieces overlapped. This also changes rainbow writing you've already done.

## v1.30.1 — 28 November 2026

### Writing on iPad
- **Resting your palm no longer loses letters.** iPadOS treated a resting palm as a long press and cancelled the Apple Pencil stroke in progress, so every other letter could vanish. Now the canvas stops that long press, and a stroke the system does cancel is kept instead of thrown away.
- **No more Paste / Select / Select All menu popping up while you write.** It came from the same long press. Any search or rename box left open also lets go when you start drawing.

### On a computer
- **The right mouse button no longer erases.** Right-clicking the note opens its menu, and the pen's side button still erases as before.

## v1.30.0 — 27 November 2026

### New home: Cloudflare
- **JasNotes now runs on Cloudflare instead of your home server.** It starts fresh: the first account you create becomes the owner. It stays free on Cloudflare's free plan: up to 5 GB in total and up to 1 GB per account.
- **Every note you're signed in to is now live.** Changes show up on your other devices within about a second, as they already did for shared notes. If you go offline, your changes are kept on the device and sent when you're back.
- **Backups:** Cloudflare can roll everything back to any moment in the last 30 days, so the monthly GitHub backup isn't needed any more.
- **The owner can set a password for any account:** Settings → Accounts → Set password.

## v1.29.3 — 27 November 2026

### Safer
- **Shared edit links can't fill up your server.** People editing through a can-edit link now have their own limits, even on the owner account (which has no storage limit): up to 200 MB of new pictures per link, up to 60 new pictures every 15 minutes from one address, and a shared note can't grow past 50 MB through their edits. If a guest hits a limit, they see a message asking the owner for room. Deleting things still works. The server settings `SHARE_UPLOAD_MB` and `GUEST_UPLOADS` change the first two.
- **Sign-in and sign-up only accept small requests.** The server no longer reads large uploads on those pages before anyone has signed in.
- **The Android app's signing key is out of the repository.** The app build now takes the key from GitHub secrets. The key itself hasn't changed, so the next app version still installs over the one on your phone.

### Easier to use
- **Delete buttons are easier to read in dark mode.** Their white text on light red was hard to read; it's now dark text.
- **You can pinch-zoom the menus, panels and dialogs** if text is too small. Pinching on the note still zooms the note, and double-tapping a button no longer zooms the page.
- Greyed-out buttons now look greyed out in colour too, not just faded.
- Screen readers now name the note canvas and the colour picker, and skip decorative icons.

### Welcome page
- Tidier opening: the small "Handwriting · diagrams · tables · PDFs" line above the headline is gone (the headline already says it), dashes in the text were swapped for plainer punctuation, and the picture rows can't push the page sideways on narrow screens.

## v1.29.2 — 27 November 2026

### Fixed
- **Shared notes work again.** Opening a note from a share link (view-only or can-edit) showed a stretched, blurry page where drawing landed in the wrong place, so the note couldn't be used. The page is now sized to the screen the moment the link opens, so the note looks sharp and drawing, moving and zooming work for the people you share with.

## v1.29.1 — 21 November 2026

### Better on phones and tablets
- **Buttons respond the moment you touch them.** Tools, buttons, chips, tabs and the note list press in slightly under your finger or pen, so you can feel the tap land.
- **No stuck highlights.** Buttons, menu rows, tabs and notes no longer stay highlighted after you tap them. Hover effects now only show when you're using a mouse.
- **Taps are quicker.** Buttons no longer wait to check for a double-tap before they react.
- **Menus and dialogs fit the screen.** The ☰ menu and pop-up dialogs size to the part of the screen you can actually see, so their bottom edge isn't hidden behind the browser bar.

### Smoother
- With **Reduce motion** turned on in your device settings, fades are kept but nothing slides or moves.

### Fixed
- "1 people in this note", "1 files" and "of 1 notes" now read "1 person", "1 file" and "of 1 note".

## v1.29.0 — 19 November 2026

### New
- **Share a note with a link.** Tap the new **person +** button next to Export. You can turn on two links, separately:
  - **View only:** people see the note, and changes appear as you make them. They can move around and zoom, but can't change anything.
  - **Can edit:** people draw, type, move things and add pictures with you, live. No account or sign-in is needed. The first time, they're asked for a name.
- **Edit together, live.** When a note is shared, changes from everyone show up within about a second, both ways. If two people change the same item, the last change wins.
- **Undo only takes back your own changes.** Someone else's work stays when you press undo.
- **See who's here.** Coloured initials in the title bar show who has the note open. Tap them for the list (owner, editing or viewing). Guests can change their name there.
- **Links can expire:** never, 1 day, 7 days or 30 days. Changing the expiry keeps the same link.
- **Turn a link off any time.** Anyone using it is sent to a "Can't open this note" page straight away. Turning it on again makes a brand-new link.
- **Send…** button for the phone's share sheet, next to Copy.
- If a phone drops the connection, it catches up with everything it missed when it reconnects.

### Notes
- Sharing needs your JasNotes server. The test site has no server, so the Share button there says so.
- People using a link don't see your other notes, tabs, settings or export.
- Pictures added by people with an edit link count toward your storage limit.
- Deleting a note turns its links off.

## v1.28.0 — 18 November 2026

### New
- **Press, hold and drag to move.** Hold a finger on something until the menu opens, then keep holding and drag. The menu closes and the item follows your finger. If you lift without moving, the menu stays open.
- **More in the empty-space menu.** Press and hold empty space to get:
  - **Paste here**
  - **Select all**: selects everything you can move.
  - **Insert picture here**: the picture lands exactly where you held.
- **Choose how long to hold.** Settings → Pen & touch → **Press and hold**: Quick (0.4 s), Normal (0.5 s) or Slow (0.8 s). Pick Slow if the menu sometimes opens when you start a slow finger stroke.

### Changed
- **Easier to tap small buttons on a phone.** The undo/redo and top-bar icons, the size dots, the shape buttons, and the ⋯ buttons on notes, folders and pages now respond to taps in a full 44-pixel area. They look exactly the same as before.

## v1.27.0 — 18 November 2026

### New
- **Tap with a finger to select, like other note apps.** With the pen, highlighter, eraser, lasso, tape, laser, connector or hand tool, a quick finger tap switches to **Select**:
  - Tap **empty space**: you're in Select mode.
  - Tap **something**: it's selected straight away.
  - **Touch the S-Pen down** and you're back to the tool you had, ready to write. (Touching the pen on the current selection still moves or resizes it.)
  - **Text, shapes and sticky notes** still place a new box where you tap.
  - The eraser still erases whatever you tap.
- **Press and hold for a menu.** Hold a finger still for half a second. A ring fills up, the phone gives a short buzz, and a menu opens next to your finger:
  - **On empty space:** **Paste here** puts what you copied right at that spot.
  - **On something:** Edit text, Cut, Copy, Duplicate, Paste here, Bring to front, Send to back, Lock, Delete.
  - **On a locked picture or PDF page:** **Unlock**. You no longer have to hold for 3 seconds with a finger.
- **Right-click** with a mouse opens the same menu.

### Changed
- The rows in pop-up menus are taller on touch screens, so they're easier to hit.

## v1.26.0 — 16 November 2026

### New
- **Screenshot to clipboard.** Tap the new **screenshot button** in the top bar (next to Import PDF), or use ⋯ → Export → **Screenshot to clipboard**, the share button, the floating toolbar's Insert menu, or **Ctrl/⌘ Shift S**. Then:
  - **Drag a box** over any part of the note to copy just that.
  - **Tap** anywhere (or **Screen**) to copy everything on screen.
  - **Whole note** copies everything in the note, even what's off screen.
  - **White paper** copies on light paper like an export, instead of matching your dark theme (it's remembered).
- **High quality:** the picture is drawn fresh at twice your screen's sharpness (a phone gets about 6 pixels for every screen point), so text and ink stay crisp when you zoom into the pasted picture. It's a real PNG, ready to paste into email, chat, docs or another note.
- **JasNotes for Android** can now put the picture on the system clipboard too. Install the new app from the "android" release. On the older app, or a browser that can't copy pictures, the screenshot is saved as a PNG instead.

## v1.25.0 — 16 November 2026

### New
- **JasNotes files (.jasnotes.json).** Export notes into one file you can import back later, here or anywhere: another browser, another account, or after a reset. The file holds everything: strokes, shapes, text, tables, layers, page settings, folders, and pictures and PDF pages (embedded, so nothing is left behind).
  - **Export one note:** ⋯ → Export → **JasNotes file**, the share button → **Export JasNotes file**, or a note's ⋯ in Files.
  - **Export every note:** Settings → General → JasNotes file → **Export all**.
  - **Import:** Files → New → **Import JasNotes file…**, Settings → **Import…**, or drop the file onto a note.
  - Importing always **adds** notes and never overwrites one. Folders are recreated. A single imported note opens straight away.

### Fixed
- Moving notes made in the browser into your account after signing in gave every moved note the layers of whichever note was open. Each note now keeps its own layers.

## v1.24.0 — 15 November 2026

### Changed
- **Your colours stay put.** The colours in the top bar and the options panel no longer shuffle around as you use them. They're your favourite colours, always in the same places. **Press and hold a colour** to change it.
- **Rainbow pen has no settings.** It draws in its own colours, so there's no colour row and no options panel for it.
- **Fading pen keeps it simple:** just the colour, plus **Fades after 1 s or 3 s** (tap the fading pen again to choose).
- **Scribble to erase moved to Settings → Drawing.** It's no longer in the pen's options.
- **New laser pointer icon.** A pointer with a beam instead of something that looked like a brightness button. The dot glows red while the laser is on.
- **Premium Import PDF icon.** A real document with a red PDF label.

### Fixed
- **Icons in the top bar weren't centred** in their buttons (undo, redo, sticky note, table, picture, connector, tape, laser, PDF). They're now dead centre.
- **A grey box stayed on a button after you tapped it** on phones and tablets. Hover highlights now show only with a mouse.
- Dashes and glow only apply to the ballpoint, fountain pen and pencil, so a dashed or glowing setting no longer carries over to the rainbow or fading pen without you seeing it.
- Long-pressing a colour no longer brings up the phone's text-select or copy menu.

## v1.23.1 — 15 November 2026

A full test-and-tidy pass over the whole app: every screen checked on tablet, phone (down to 320 px wide), dark mode and both toolbar styles, plus the full automated test suite.

### Fixed
- **Tabs could cover the buttons on the right.** When a button appeared in the top row (like **Add page** on a page note), the tabs didn't make room and sat over it. They now always stop short of the buttons.
- **Page buttons in the tab row** (thumbnails, all pages) now appear as soon as you switch a note to pages, not only after reopening it.
- **The pen's full options popped open by themselves** after typing text or using the zoom box. In the top bar they now open only when you tap the chosen pen again.
- **A note whose folder had been removed** (for example after restoring it from the Trash) could disappear from Files. It now shows at the top level.
- Tabs for notes that were deleted are now cleared for guests too, not only when signed in.

### Polished
- The top bar's options no longer repeat the pen kinds — they're already in the tray.
- Tabs can be reached and opened with the keyboard, the pen tray announces which pen is chosen, and the text box has a label for screen readers.
- Bigger close buttons on tabs and bigger colour dots in the bar on touch screens.

### Cleaned up
- Removed leftover styles and code from older layouts (about 40 overridden style rules and a few unused pieces), so the app is a little lighter.

## v1.23.0 — 14 November 2026

### New: top bar with tabs (the new default)
- **Tabs for your open notes** across the top, like a browser. Tap a tab to switch, **×** to close it, **+** for a new note, and double-tap the open tab to rename it. Your tabs are remembered next time.
- **A full-width tool row** under the tabs, flush to the edges:
  - undo and redo
  - select, lasso and pan
  - **a pen tray** — ballpoint, fountain pen, pencil, rainbow pen, fading pen, highlighter and eraser drawn as real pens; the one you're using lifts up
  - your **colours and sizes** right in the bar for the pen and highlighter
  - text, shapes, sticky note, table, picture, connector, tape, laser and Import PDF — no menu needed
- **Tap the chosen pen again** for all its options (every colour, thickness slider, dashes, glow); tap again or touch the page to close them.
- Page buttons in the tab row on page notes: page thumbnails beside the page, and all pages.
- **On phones** both rows scroll sideways — swipe the tool row to reach everything.
- Prefer the old floating toolbar? **Settings → General → Toolbar → Floating** brings it back (and you can still drag it to any edge).

## v1.22.4 — 13 November 2026

### Fixed
- The **Settings** icon in the Files sidebar (and the phone header) is now a proper gear instead of looking like a sun.

## v1.22.3 — 13 November 2026

### Changed
- **Premium pen tray.** The pen kinds are now drawn as real pens standing in a tray — a pearl ballpoint, a lacquer fountain pen with a gold nib, a wooden pencil, a rainbow-striped pen and a fading glass pen. Their tips show your current ink colour, and the chosen pen lifts up out of the tray.

## v1.22.2 — 13 November 2026

### Changed
- **Pen kinds are icons now:** ballpoint, fountain nib, pencil, a rainbow squiggle and a fading squiggle (Pen → ˅). Hold or hover for the name.

## v1.22.1 — 13 November 2026

### Fixed
- The **+** in the rainbow "any colour" ring is now bigger and exactly centred.
- The options panel, menus, dialogs and page thumbnails show a **scroll bar** when there's more to see (phones and tablets hide it otherwise).

## v1.22.0 — 13 November 2026

### New look
**Note screen**
- **One slim bar across the top.** On the left: **‹ Files**, then the note's name and a cloud that ticks when everything is saved (dots while saving, a red **!** with the reason if something goes wrong). On the right: undo, redo, paste, **add page** (on page notes), zoom, **export** and ⋯.
- **Tools in three groups.** Select, lasso and pan; pen, highlighter and eraser; text and shapes. Then one **⊕ Insert** button holds sticky note, connector arrow, table, picture, Import PDF, tape and the laser pointer. While you use one of those, the Insert button shows its icon.
- **The pen and highlighter show your ink.** The icon takes the colour and a bar underneath shows it.
- **The options panel sits next to its tool,** with a small pointer, and is titled e.g. **Pen · Ballpoint**. The "any colour" button is now a rainbow ring with a **+**, so it no longer looks like a colour.
- **⋯ menu redesigned:** one list with icons in **Note**, **View** and **Export** sections, plus keyboard shortcuts beside each item.

**Files**
- **A sidebar** (tablets and computers) with **All notes**, your **Folders** (drag notes onto them), **Trash**, your account and storage, and **Settings**.
- **Continue** card at the top takes you back to the note you were in (replaces the ✕).
- **+ New** opens New note, New folder or **Import PDF as a new note**.
- **Grid or list view**, and a tidier sort menu.
- Blank notes show their paper (dots, lines or grid) instead of a generic icon.
- **Export all notes** moved to Settings → General.

**Polish**
- One icon style and line weight everywhere, softer corners, sentence-case labels, and bigger buttons for fingers.
- Phones: the header shows just ‹, the name and the save cloud, and the bottom toolbar fades at the edge when there are more tools to scroll to.

### Changed
- Dark mode moved out of the top bar: Settings → General → Theme, or press **Shift+D**.

## v1.21.1 — 13 November 2026

### Changed
- **Smoother scrolling and zooming.** While you pan or zoom, the note is drawn once and slid along instead of redrawing every stroke each frame, so busy notes and PDFs move smoothly; it sharpens again the moment you stop.
- **Fling to scroll.** Flick with a finger or the pen (Pan tool) and the page keeps gliding, slowing to a stop. Touch the screen to stop it. Turned off when your device asks for reduced motion.
- **Mouse wheel** scrolls in a short smooth slide instead of jumping; trackpads still follow your fingers exactly.

## v1.21.0 — 13 November 2026

### New
- **Long PDF pages are split onto separate pages.** When a PDF page is much taller than a normal page (a long scrolling note exported as one page), JasNotes cuts it into page-sized pieces, each on its own page. Each cut goes through a blank or quiet row, so it doesn't slice through your writing. PDF pages also render sharper.
- **Split into pages** for pictures and PDF pages already on the board: select a long picture (unlock a PDF page first by pressing and holding it for 3 s) → **Split into pages**. Undo puts it back.
- **Rainbow pen** — Pen → ˅ → **Rainbow**. The ink runs through the colours of the rainbow as you write, with a soft halo. Turn on **Glow** for the full neon look.
- **Laser pointer** — **⋯ → Laser pointer**, or press **K**. Drag to point: a glowing dot with a short trail that fades away. Red, green or blue. Nothing is drawn on the note or saved.

### Changed
- PDFs up to **500 MB** can be imported (was 200 MB).

## v1.20.0 — 9 November 2026

### New
- **Settings is now its own page.** Open it from **⋯ → Settings** or the **Settings** button at the bottom of the Files page. A list of sections on the left (tabs on a phone): **General**, **Pen & touch**, **Drawing**, **Account** and **About**. Each setting has a short description, and the on/off options are proper switches.
- **Account in one place.** Your storage use, backups, the owner's Accounts page, change password and sign out are all in Settings → Account. The Files page footer is now just your storage line and a Settings button.
- Back (or Esc) closes Settings and returns you to where you were.

### Changed
- The ⋯ menu is shorter: the Theme, Pen & fingers and Settings groups moved into the new page. The theme button in the top bar still toggles dark and light.

## v1.19.0 — 9 November 2026

### New
- **Trash.** Deleted notes go to a **Trash** tile on the Files page. You can **restore** a note, which puts it back in its folder, delete it for good, or **empty the trash**. Notes are erased from the server automatically after **30 days**.
- **Deleting really deletes.** When you delete a note from the Trash, or it expires, it's erased from the server with no copy kept. Pictures and PDF pages that no other note uses are erased too, which frees their space.
- **Export all.** A new button on the Files page puts every note into **one PDF** in a single click, grouped by folder.
- **Drag notes into folders.** Drag a note card onto a folder to move it there, or onto "Your notes" to take it out again. With a mouse, just drag. On touch or with the pen, press and hold the card, then drag.
- **Folder menu on every folder tile.** Each folder now has a **⋯** button with Rename and Delete, so you no longer have to open a folder to delete it.

### Changed
- **The trash counts toward an account's storage limit.** Empty it to free space.
- **Your old trash has been emptied.** The notes your account had already deleted were erased from the server once, when this version started.
- Empty notes the app opened for you and you never used are now erased outright, so they don't fill up the Trash.

## v1.18.0 — 9 November 2026

### New
- **Storage limits per account.** New accounts get **50 MB** for their notes and pictures. Notes in the trash don't count. When an account is full, its notes stay on that device and save once there's room again. Changes that make a note smaller, such as deleting, always save.
- **Accounts page for the owner.** In **Files → Accounts** you can see every username, how much storage it uses and its limit. Change a limit and it saves right away; leave it empty for no limit. Only the owner account (the first one created) can see this page.
- **Your storage at a glance.** The bottom of the Files page now shows how much you've used, for example "Signed in as jas · 12 MB of 50 MB used". It turns red when you're over 90%.

### Notes
- Your owner account and any accounts created before this update have no limit. You can set one on the Accounts page.

## v1.17.0 — 9 November 2026

### New
- **Opens on your notes list.** Visiting the site now shows the Files page first, with your last note open behind it, instead of starting a new note. To change this, go to ⋯ → Settings → *When JasNotes opens* and pick Files, New note or Last note.
- **Anyone can create an account.** The sign-in page now has a **Create an account** link. Each account gets its own private notes. To limit abuse, at most 5 new accounts can be created from one address every 15 minutes.

### Notes for the server
- The `ALLOW_SIGNUP` setting is gone, because sign-up is always on. If your Dockge stack still sets it, that line is ignored and can be removed.

## v1.16.0 — 9 November 2026

### New
- **Fonts for text:** Sans, Serif, Mono and **Handwriting** (Caveat). Choose one from the font menu in the text options. It applies to the text you're typing or the text you've selected, and new text boxes use it from then on. Fonts are stored on your own server, so they also work offline.
- **Smaller tool options.** Each tool now shows a single compact panel: the tool's name, your **4 most recently used colours** with the colour wheel, and its size. Tap **˅** for everything else, such as pen type, style, all colours and fills.
- **The partial eraser now cuts shapes.** In Partial mode, rubbing over a shape erases only the part you rub, like ink. Undo brings the whole shape back.

### Improved
- **Text size and colour change the text you're working on.** Using A− / A+ or a colour while typing in a text box (or with one selected) now changes that box, not just the next one you make.
- **Text options open by themselves** when you start typing in a text box or select one.
- **Shape tool:** the shape list stays tucked away. After you pick a shape it collapses again, leaving just colour and thickness, and the panel shows which shape is active.
- With the on-screen keyboard up, only the compact row shows, so it doesn't cover your writing.

### Fixed
- **A note you wrote in offline could be deleted.** When JasNotes starts, it removes the empty notes it opened for you automatically. If you'd written in one of those while offline, the server copy was still empty, so the next start removed it and your unsynced writing was left stranded on the device. Notes with unsynced writing are never removed now.

## v1.15.1 — 9 November 2026

### Fixed
- **Unsynced changes now come back complete.** When a note couldn't reach the server (offline, or the tab closed mid-save), JasNotes keeps a copy on the device and restores it the next time you open the note. That copy kept your ink but not the page layout: added pages, page sizes, paper and pattern were lost. They're now saved and restored too.

### Under the hood
- A code review tidied up repeated code in the eraser and in arrow handling for copy, paste and delete. Nothing changes in how they work.
- **Android app:** stopped accepting third-party cookies, which the app never needed. This comes with a new APK build.

## v1.15.0 — 9 November 2026

### New
- **Pages can be different sizes.** One notebook can now hold portrait, landscape and different paper sizes together. To change one page, open **Pages**, tap the page's **⋯** and choose **Page size…**. Only that page changes, and what's on it stays put.
- **Imported PDF pages keep their own size.** A landscape slide or a different-size PDF page now gets a page of exactly that size and fills it edge to edge, with no empty margins or squashed pages. This applies to imports from now on; pages you imported earlier stay as they are.

### Improved
- **Export to PDF** gives each page its own size, matching the notebook.
- **Notebook size or orientation changes** (⋯ → Page & paper) now move what's on each page along with that page. Before, your writing stayed where it was while the pages moved underneath it. Pages with their own size, such as PDF pages, keep that size.
- Copying, pasting and deleting a page keep each page's size, and the page sorter shows each page in its real shape.

## v1.14.3 — 9 November 2026

### Changed
- **The app is now called JasNotes**, with a capital J and N. The new name appears in the browser tab, on the notes, sign-in and welcome pages, in ⋯ → Settings and on your phone's home screen. Your notes, sign-in and the web address (note.jskrnh.xyz) stay the same.
- **Android app:** the launcher label reads **JasNotes**, and saved files go to Downloads/JasNotes. Install the new `jasnotes.apk` from the **JasNotes for Android** release. For a browser shortcut, remove it and add it again to pick up the new name.

## v1.14.2 — 9 November 2026

### Fixed
- **The icon fits with your other apps.** The journal was drawn too large for Android's icon shape, so its edges and the strap were cut off. It now sits in the middle with a cream margin, like the other app icons. This applies to the Android app and to home-screen shortcuts added from the browser. Install the new `jasnotes.apk` from the **jasNotes for Android** release; for a browser shortcut, remove it and add it again.

## v1.14.1 — 9 November 2026

### New
- **A new icon.** jasNotes now shows a tan leather journal with a stitched flap, a wrap strap with a knot, and a black pen. It appears in the browser tab, on the notes page and sign-in page, and on your phone's home screen. Phones that crop icons into circles or rounded squares get a full-bleed version, and iPhones get their own home-screen icon.
- **Android app (1.0.11):** the launcher icon is the new journal too. Install the new `jasnotes.apk` from the **jasNotes for Android** release.

If your phone still shows the old icon on the home screen, remove the shortcut and add it again. Home screens keep the icon from when you added it.

## v1.14.0 — 8 November 2026

### New
- **OLED black.** ⋯ → View → Theme → **OLED** makes the app, and notes on Auto paper, true black, like xnotes. That saves battery on OLED screens. There's also an **OLED** paper colour for individual notes (⋯ → Page & paper). The moon button remembers whether you use Dark or OLED.
- **Fold the options.** The panel of tool and selection options has a small ⌄ button at the top that folds it down to a single **Options** button; tap it to open the panel again. It stays folded until you open it. While you type with the phone's keyboard up, the panel folds itself so it doesn't cover your text.

### Fixed
- **Scroll-zoom jumps.** A small Ctrl/⌘ + mouse-wheel scroll could jump from 50% to 1200%. Each wheel notch now zooms about 12%, and trackpad pinch zoom stays smooth.
- **Blurry PDF export.** Pages are now drawn at about 300 dpi instead of 144, with higher-quality image scaling and JPEG compression. Newly imported PDFs are also stored sharper, so they print well; PDFs you imported before keep their old resolution.
- **Android app (version 1.0.9 or later):** the status bar turns true black with the OLED theme. Install the new `jasnotes.apk` from the **jasNotes for Android** release to get this.

## v1.13.0 — 7 November 2026

### New
- **A finger tap selects while you're using the pen.** While you write with the pen, fingers pan. Now a quick finger tap on something selects it, and the selection tool comes up. Tap empty space to go back to the pen. A finger drag still pans.
- **The version shows in the menu:** ⋯ → Settings, at the bottom (for example "jasNotes 1.13.0"). It tells you whether an update has reached your phone.

### Changed
- **Basic shapes are plain drawings.** Shapes from the Shapes tab use your pen colour, thickness and line style. They have no fill by default (the Shapes tab has its own fill choice), no text box pops up, and there are no + connector buttons. A new shape is selected straight away, so you can resize it, and tapping empty space takes you back to the Shapes tool. Held pen shapes work the same way. Flowchart shapes keep their white fill, text box and + buttons.
- **The eraser removes a shape when you rub anywhere on it**, inside or on its outline, not just across the outline.

## v1.12.0 — 7 November 2026

### Shapes
- **Hold-to-shape makes real shapes.** Draw a shape, hold still, and it becomes a shape object, the same kind the Shapes tool makes. Before, it stayed as pen ink. It keeps your pen colour, thickness and line style, with no fill. Rectangles, circles and ellipses snap to the clean Rectangle and Ellipse. Triangles and other four-sided shapes keep the corners you drew.
- **Corner handles.** Select a shape you drew by holding and each corner gets a handle you can drag. The usual box still moves, resizes and rotates the whole shape. Corner moves can be undone.
- **The eraser removes shapes and connectors.** Rub across a shape's outline, or anywhere on a filled shape, and the whole shape goes, with any text inside it. Lines and arrows go the same way. This works in both Whole and Partial modes, and Undo brings anything back. Rubbing inside an empty shape leaves it alone.
- **Shapes | Flowchart tabs.** The Shapes tool now has two tabs: basic shapes (rectangle, circle, triangle, star, arrow…) and flowchart shapes (process, decision, document…), with nothing repeated. Switching tabs picks a shape from that tab. When a shape is selected, its "change shape" list shows only the set it belongs to.

## v1.11.0 — 7 November 2026

The toolbar layout stays the same: no new toolbar buttons.

### Pens
- **Pencil:** a new pen type with a grainy, real-pencil look.
- **Fading:** disappearing ink for presenting. It fades a second or so after you stop writing and is never saved.
- **Line style:** solid, dashed or dotted, for the pen and for selected ink, shapes and connectors.
- **Glow:** a neon glow on pen ink.
- **Scribble to erase:** scratch back and forth over ink to delete it, and Undo brings it back. You can turn it off in the pen's Style row.
- **Coloured icons:** the pen and highlighter icons show the colour you're writing with, as it looks on your paper. Very light or very dark inks get a thin outline so the icon still shows.

### Shapes and selections
- **Tap to fill:** with the Shapes tool, tap an existing shape to fill it with the chosen fill colour.
- **Mirror:** ⇆ and ⇅ in the selection options flip what's selected left-right or upside down, as one block. Text stays readable.

### Tape
- **Tape** (⋯ menu → Tape): drag to cover something, then tap the tape to peel it back and tap again to cover it. **Cover all** and **Peel all** are in its options. It's good for testing yourself.

### Paper
- **New paper:** Graph paper, Isometric, and a **Daily planner** page template (hours, top 3, notes).
- **One Pattern picker:** a single list for both the infinite canvas and pages.
- **Page thumbnails beside the page:** turn them on in ⋯ → Page & paper; tap a thumbnail to jump to that page.

### Text
- **Markdown in text boxes:** `#` headings, `-` lists, `1.` lists, `- [ ]` and `- [x]` checkboxes, `>` quotes, `**bold**`, `*italic*`, `` `code` `` and `~~strike~~`. You see the formatting once you finish typing.

### Notes page
- **Pin to top:** from a note's ⋯ menu. Pinned notes stay first, show a pin, and stay pinned on every device.
- **Search inside notes:** the search box now also finds typed text in text boxes, sticky notes, shapes, connector labels and tables, with a snippet under each result. Handwriting and imported PDF pages aren't searched.

### Menu
- **A shorter ⋯ menu:** quick actions at the top (Pages, Layers, Tape, Zoom box, Import PDF), then five groups that open one at a time: Page & paper, View, Export, Pen & fingers, Settings.

### Fixed
- **Esc with a menu checkbox selected:** pressing Esc while a checkbox or slider in a menu was selected didn't close the menu.

## v1.10.2 — 7 November 2026

### Removed
- The **Pen mode · fingers pan & zoom** banner. Fingers still pan while you write and draw again a few seconds later. To change that, use ⋯ → **Fingers**.

## v1.10.1 — 7 November 2026

### Changed
- Back to the v1.9.2 layout: v1.10.0's features (scribble to erase, glow, fading pen, tape, insert space, page drag) are taken out for now, and the pen-mode banner is back, while you choose which features to keep.

## v1.9.2 — 7 November 2026

### Fixed
- **S-Pen button in the Android app** — as the pen touched the screen, Android's "pen stopped hovering" event made the app report the button as released, then pressed again a moment later. So **Hold to erase** started the stroke as ink, and **Click to switch** toggled twice, which looked like nothing happened. The app now keeps the button state through that event. A press that lands just as the pen touches down also switches that stroke to erasing. Install the new `jasnotes.apk` from the **jasNotes for Android** release.

## v1.9.1 — 7 November 2026

### Fixed
- **S-Pen button in the Android app** — with the side button held, the phone's web view treated the pen as a long press for a context menu, so the stroke never reached your note. The app now tells jasNotes the button is down, then passes the stroke on as a normal pen stroke, so holding the button erases. Install the new `jasnotes.apk` from the **jasNotes for Android** release; it installs over the old one.
- **Pen button test** — inside the app, the log now also shows what the app itself sees: "app: pen down, buttons=…", hover presses and pen keys.

## v1.9.0 — 7 November 2026

### New
- **jasNotes for Android, with the S-Pen button** — a small Android app that opens your jasNotes and reads the S-Pen side button straight from the phone. Firefox never passes the button to a web page, so the web version couldn't see it. The app reads it the way xnotes-android does, including the special codes some Samsung phones send while the button is held.
  - **Hold to erase:** hold the side button while writing to erase, including when you press it partway through a stroke. Let go and the pen writes again.
  - **Click to switch:** each press switches between pen and eraser.
  - **Downloads:** files you save (page images, PDFs, backups) land in **Downloads/jasNotes**.
  - **Status bar:** it follows the app's light or dark theme.
- **Get it:** open the **jasNotes for Android** release on GitHub (Releases → *android*) on your phone, download `jasnotes.apk` and install it. Later versions install over it.
- The pen button test (⋯ → **Test your pen button…**) shows "app button down/up" when the app reports a press.

## v1.8.0 — 5 November 2026

### New
- **Page sorter, like Samsung Notes** — on a note with pages, the **1/5** pill at the top right shows which page you're on. Tap it (or ⋯ → **Pages…**) to see every page as a thumbnail. Tap a page to jump to it, or tap **+** to add a page at the end.
- **Page menu** — the ⋮ on each thumbnail has **Add page** (after this one), **Copy**, **Cut**, **Paste after this page** (once you've copied or cut one), **Delete**, **Erase page** (clears it but keeps the page) and **Save as image** (a PNG of that page). Cut and paste is how you move a page. Everything can be undone, and Ctrl/Cmd+Z works inside the sorter.
- The phone's back button and Esc close the sorter.

### Changed
- The **Remove page** button from v1.7.4 is replaced by the page indicator. Delete a page from the sorter instead.

## v1.7.4 — 5 November 2026

### New
- **Remove page button** — on a paged note with two or more pages, a **Remove page N** button sits at the top right, for the page you're looking at. It asks first, and you can undo it. (It was previously only in the ⋯ menu.)

## v1.7.3 — 5 November 2026

### Changed
- **S-Pen button** — pressing the side button while the pen tip is on the screen now switches to the eraser for as long as the tip stays down, then goes back to the pen when you lift. Firefox on Android doesn't report a side-button press while the pen is only hovering, so that case can't switch tools.

## v1.7.2 — 5 November 2026

### Fixed
- **S-Pen button switches to the eraser on Firefox for Android** — with the pen hovering, pressing the side button now switches between pen and eraser (press again to switch back). Holding the side button while the tip touches still erases until you lift the pen.

## v1.7.1 — 4 November 2026

### Fixed
- **S-Pen button works on Firefox for Android** — Firefox doesn't pass the side button on as a normal button press. It sends a context-menu event instead, and then sends the rest of the pen's movement as mouse input. Holding the side button while drawing now switches to erasing and keeps erasing until you lift the pen, even though the pen's movement arrives in that different form.
- **Pen button test** — a press with the tip down is now recognised as a working side button, instead of "only works while hovering".

## v1.7.0 — 4 November 2026

### New
- **Groups** — select two or more things and tap **Group** in the selection options (or press Ctrl/Cmd+G). Tapping any part of a group selects the whole group, and moving, rotating or scaling moves them together. **Ungroup** (or Ctrl/Cmd+Shift+G) splits them again. Copies you paste never join the original's group.
- **Layers** — the new **Layers…** item in the ⋯ menu opens a simple layer manager. Add or delete layers, rename them, move them up or down, and use **Move selection here** to put things on a layer. Top layers are drawn in front.
- **Hide a layer** — switch a layer to Hidden to hide everything on it. Hidden things can't be selected, erased or edited until you show the layer again.
- **Opacity slider** — with a selection, the **Opacity** slider fades those items (one undo step per drag). Each layer also has its own opacity slider in the layer manager, so a whole layer can be faded for tracing or to sit it behind your writing.

## v1.6.2 — 4 November 2026

### New
- **Held lines are editable** — when you draw a straight pen line and hold the pen still, it becomes a real line with a handle on each end. Later, pick it with Select (even after switching tools) and drag either handle to reshape it. Thickness and colour carry over; lines stay plain, without arrowheads. Highlighter lines and quick, un-held strokes stay as ink.

---

## v1.6.1 — 4 November 2026

### Changed
- **Tool options tuck away while you work** — as soon as you touch the page (start writing, circle, tap empty space), the options panel for the current tool closes, and an expanded toolbar folds back up. This works for every tool. Tap the tool's button again (or switch tools) to bring the options back. Options for a selection (after a lasso or tap on an item) still appear, since those are what you'll want next.

---

## v1.6.0 — 4 November 2026

### Changed
- **Toolbar docks to any side, on every device** — drag the dotted grip toward an edge and let go. Top and bottom give a horizontal bar, left and right a vertical one, always centred on that side, on desktop and phone alike. The bars are now translucent (frosted glass) so more of your page shows through. When there isn't room for every tool, the extra ones tuck behind a **›** button; tap it to expand (the vertical bar grows extra columns), tap again to tuck them away. Your side is remembered; older corner settings reset to the default (left on computers, bottom on phones).
- **"Boards" are now "notes"** everywhere in the app.
- **Notes page replaces the side drawer** — the grid button (top left, or B) opens a full page with your folders and notes as thumbnail cards, search across everything, sort by last edited, name or date created, and a ⋯ menu on each note (Open, Rename, Move to folder, Delete). The phone's back button or Esc closes it. Sign-in, backups and password options are at the bottom.
- **Tapping empty space no longer leaves you stuck in Select** — inserting a picture, table, text or shape still selects it, but that is now temporary: tap empty space and you're back on the tool you were using (for shapes, the tap just finishes the label). Choosing Select yourself still stays on Select.
- **New look** — a self-hosted typeface pair (Instrument Sans for the interface, Fraunces for headings), keyboard focus rings, better contrast for blue buttons in dark mode, and no motion for people who turn on "reduce motion".

### New
- **Folders** — make empty folders with **New folder**, open one and tap **New note** to create notes inside it. **Folder…** renames or deletes a folder; deleting moves its notes back to Your notes, it never deletes them. Folders are saved on your server (or in the browser before you sign in, and they move with your notes when you sign in).
- **Editable favourite colours** — the pencil button at the end of each colour row edits that palette: tap a colour to change or remove it, **+** to add one, **Reset** for the defaults. Ink, highlighter, shape fill and sticky-note colours each have their own palette. In the colour picker, **☆ Favourite** saves the colour you picked.
- **Welcome page** — first-time visitors see a page with real screenshots of what jasNotes does, then **Start writing** opens the app. It shows only once per browser (signed-in users never see it); it's always at `/welcome.html` and linked from the notes page as **About jasNotes**.

### Under the hood
- New server endpoints `GET/PUT /api/folders` (stored in `boards/<user>/folders.json`, included in backups).
- PDF export draws each page through the shared view helper instead of swapping the camera by hand; removed dead drawer, chip and welcome-dialog code.
- Service-worker cache bumped to `jasnotes-v8` so phones pick up the new files.

---

## v1.5.0 — 4 November 2026

### Fixed
- **S-Pen eraser** — Chrome on Android uses the S-Pen button for its own text selection and often doesn't pass "button held + touching" to web pages. jasNotes now catches the button every way a browser can report it: pressed before touching (including when it's only reported while the pen hovers), pressed mid-stroke, or sent as a right-click/context menu. New **Click to switch** mode (⋯ → S-Pen / stylus side button) switches pen ⇄ eraser with a click while hovering, for phones where holding can't work. The pen-button tester now says which mode works on your device, offers to switch, and keeps a copyable log.

### New
- **Neat shapes** — draw a line, circle, ellipse, rectangle, triangle or diamond and keep the pen still for half a second: it snaps into a clean shape in the same ink. Lines snap to horizontal, vertical and 45°. Highlighter strokes snap to straight lines. Turn it off in the ⋯ menu.
- **Page templates** — ruled with margin, Cornell notes, to-do list (with checkboxes), weekly planner and music staff, plus lined, dots, grid and blank. Pick one in New board (for page sizes) or switch any time in the ⋯ menu. Templates are included in PDF exports.
- **Folders** — the folder button on each board in the boards list moves it into a folder (or a new one). Folder chips at the top filter the list; new boards go into the folder you're viewing.
- **Thumbnails** — the boards list shows a small preview of each board, updated a few seconds after you stop editing. Older boards get one the next time they're opened.
- **Monthly backup to GitHub** — the server packs all boards, pictures and accounts (not sign-in sessions) into a .tar.gz once a month and commits it to a private GitHub repo. ☰ → Backups shows the last backup and has Back up now. Set-up and restore steps are in the README.
- **Zoom writing box** — ⋯ → Zoom writing box (or Z). Write big in a panel at the bottom; the ink lands small inside a dashed box on the page. Writing into the shaded right end moves the box along and wraps to the next line at the page edge (adding a page when needed). ‹ › move the box, ↵ starts a new line, − + change the zoom, and the box can be dragged by its tab.

---

## v1.4.0 — 4 November 2026

### Changed
- **Rotate and scale selections as one block** — a selection now has a single frame that turns with it, like Samsung Notes. Drag the round handle to rotate everything around the group's centre (it clicks into place at 0°, 90°, 180° and 270°; Shift for 15° steps). Drag a corner to scale the whole block evenly from the opposite corner — ink thickness, text size and pictures scale together. The frame keeps its angle while you move, rotate or scale the group again. Drag anywhere inside a group to move it; tap one item inside to pick just that one.
- **Colour picker is now built in** — the rainbow swatch opens the same full-spectrum picker on phones, tablets and computers (colour square, hue bar, hex code, your recent colours), instead of the browser's own picker, which only offered a few swatches on Android.

### New
- **Movable toolbar** — drag the dotted grip at the top of the toolbar; let go and it snaps to the nearest corner. The options panel follows it. On phones it docks at the top or bottom. Your choice is remembered.
- **General shapes** — rectangle, rounded rectangle, circle, triangle, right triangle, diamond, pentagon, hexagon, octagon, star, heart, cloud, arrow, plus and speech bubble, alongside the flowchart shapes. All take labels, fills and outline colours.
- **Thickness sliders** — for the pen, highlighter and eraser, next to the preset sizes, plus a slider for selected ink, arrows and shape outlines (one undo step per drag).
- **Partial eraser** — Eraser → Partial removes only the ink under the eraser and leaves the rest of the line; Whole stroke works as before. The S-Pen button uses whichever mode is chosen.

### Fixed
- **Paste on phones** — phones usually won't let a web page read the clipboard by itself. If that happens, Paste now opens a box: press and hold inside it and tap Paste (or tap the keyboard's clipboard). Text, tables and pictures all work. If you copied something in jasNotes and haven't left the app, Paste uses it straight away. Pasting several times no longer stacks items exactly on top of each other.
- **Text rotation** — text boxes and tables now rotate (and can be edited while rotated); before, only ink, pictures and shapes turned.

### Test site
- Every push to the `dev` branch can now deploy automatically to jasnotes.jskrnh.workers.dev (needs two Cloudflare secrets in GitHub — see README). The test copy has no server: sign-in is hidden there, boards stay in the browser, and PDF import works because pdf.js is bundled.

---

## v1.3.0 — 3 November 2026

### New
- **Colour spectrum** — a rainbow swatch at the end of every colour row opens your device's full colour picker. The last six colours you picked stay in the row. Works for pen, highlighter, text, shape fills, sticky notes and selected items.
- **Fountain pen** — Pen → Fountain. Lines go thick and thin with the stroke direction, like a real nib, and still respond to pressure.
- **Lasso select** — new tool under the arrow (shortcut O). Draw a loop around things to select them; drag inside the selection to move it, or use the corner handles to resize.
- **Crop and rotate pictures** — select a picture: ⟲ / ⟳ rotate by 90°, Crop opens a crop box with corner handles. "Whole picture" undoes a crop.
- **Rotation handle** — like Samsung Notes: drag the round handle above any selection to turn it. Ink, arrows, pictures and shapes turn freely and click into place at 0°, 90°, 180° and 270° (Shift for 15° steps); text and tables stay upright and swing with the group. A live angle readout shows while you turn.
- **Hold to unlock** — press and hold a locked picture or PDF page for 3 seconds (select or lasso tool, or a finger) to unlock it. A ring shows the progress.
- **Remove any page** — ⋯ → Remove this page… removes the page in the middle of the screen and everything on it; pages below move up. Undo brings it back. Pages are now numbered.
- **New board on startup** — opening jasNotes starts a fresh board using your last paper and size. If you don't put anything on it, it's cleaned up automatically. ⋯ → When jasNotes opens → Last board switches back to the old behaviour.
- **Scale to fit page sizes** — on page boards, pictures shrink to fit the page and each PDF page fills one board page (pages are added as needed). ⋯ → Scale everything to fit the page shrinks existing work to the page width. Endless boards can now be exported as PDF too, scaled onto Letter, A4 or any size — fitted to the width over several pages, or onto one page.
- **Cut** — next to Copy in the selection bar.

### Fixed
- **Clipboard** — Copy then Paste now always works inside jasNotes, even when the browser blocks clipboard access or the site is opened over plain http. The message explains what to do when a browser blocks pasting from other apps.
- **S-Pen button** — the side button now erases however the browser reports it (right, middle or eraser button), including when pressed in the middle of a stroke. ⋯ → Test your pen button… shows exactly what your pen sends, and the button can be turned off.

### Changed
- **Top bar** — on phones both bars now sit on one line with smaller buttons. The zoom percentage is hidden there; ⋯ → Zoom to 100% replaces it.

---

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
