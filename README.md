# BLD Memo Trainer

A browser app for drilling a blindfolded-cubing letter scheme on a 3D 3x3x3 cube.
A sticker is highlighted and you type its letter, or a letter is shown and you tap its sticker.
There's no build step, no backend and no npm dependencies. three.js is loaded from a CDN.

## Run it

The app uses ES modules, which browsers refuse to load from `file://`, so serve the folder:

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000>. Any static server works (`npx serve`, VS Code Live Server, …).
It also works when hosted on GitHub Pages or any other static host.

## Modes

- **Practice:** each question is a random sticker from the pool, so stickers can repeat.
  The session lasts for the chosen length, and it can ask weak stickers more often.
- **Recap:** the pool is shuffled into a deck once. Each question takes the next sticker until
  the deck is empty, so every sticker comes up exactly once. When it ends, you see which
  stickers you missed.

**Pieces** (all, corners only or edges only) and the buffers decide which stickers are in the
pool for both modes.

## Use your own letter scheme

There are two ways to do it.

**In the browser.** Press **Edit scheme on the cube** in the side panel. Every corner and edge
sticker shows its letter. Hover a sticker to highlight it, click it, and type its new letter.
Delete or Backspace removes a letter; Esc deselects, or closes the editor when nothing is selected.
Duplicate letters (within corners, or within edges) get a red frame and badge on the cube.
Stickers without a letter get an amber one.
Browser edits are saved in localStorage and override `js/scheme.js` until you press
**Reset to js/scheme.js**. **Copy as code** puts the scheme on the clipboard so you can paste it
over the `SCHEME` block in `js/scheme.js` and keep it in the project.

**In the file.** Edit [`js/scheme.js`](js/scheme.js). Each key is a sticker id `<piece>-<type>-<face>`
(for example `UFR-corner-F` is the F-face sticker of the UFR corner); each value is a letter.
When the page loads, the scheme is checked for missing, unknown and duplicate entries, and any problems
show in a yellow bar above the cube.

Colours, timing, the visibility threshold and `MIN_VISIBLE_PIECE_STICKERS` (how many stickers of the asked
piece must be visible: 2 by default, so you always see at least one neighbour of the highlighted sticker)
are in [`js/config.js`](js/config.js).

## Project layout

```
index.html              markup only: loads css/styles.css and js/main.js
css/styles.css          all styling (dark theme, phone layout below 820px)
js/
  scheme.js             the letter scheme (the file to edit)
  config.js             colours, timings, defaults, storage keys
  stickers.js           the 54 sticker definitions, ids, letterOf(), describe()
  validation.js         findSchemeIssues() and validateScheme()
  schemeExport.js       turns a scheme back into js/scheme.js source code
  pool.js               buffer exclusion, piece filter, weighted picking
  stats.js              statistics model: record answers, weakest stickers, history
  storage.js            localStorage load/save (stats, buffers, settings, edited scheme)
  trainer.js            the question state machine (idle → asking → feedback)
  schemeEditor.js       the scheme editor: hover, select, set letters, conflicts
  main.js               entry point: wires everything together
  loadCheck.js          shows a message if the modules never start
  view/
    CubeView.js         three.js scene: cube, orientation, visibility, highlights,
                        letter labels, markers, picking and hover
    dragRotate.js       mouse/touch drag, tap and hover handling
    shapes.js           rounded-square shapes for stickers and highlight rings
    labelTextures.js    canvas textures for letters drawn on stickers
  ui/
    elements.js         every DOM element the app uses, looked up once
    questionPanel.js    prompt, typed letter, feedback, buttons, letter pad
    editorPanel.js      scheme editor bar and the "Letter scheme" card
    settingsPanel.js    settings and buffer controls
    statsPanel.js       session numbers, weakest stickers, history
    keyboard.js         keyboard shortcuts
    format.js           small text helpers
tests/                  unit tests for the pure modules (Node's built-in test runner)
```

How it fits together: `main.js` creates a `CubeView` (drawing only), a `Trainer` (practice rules and flow)
and a `SchemeEditor`. Both change their public state and call `onChange`; `main.js` then re-renders the panels
from that state. The modules in the top level of `js/` (except `trainer.js`, `schemeEditor.js`, `storage.js`,
`main.js` and `loadCheck.js`) don't touch the browser or three.js,
so they can be tested in Node.

## Tests

```powershell
node --test tests/*.test.js
```

Node 21 or newer is needed (for the glob pattern). The tests cover sticker ids, scheme validation and export, buffer exclusion and statistics.
They use a fixed Speffz scheme (`tests/fixtures/speffz.js`), so editing `js/scheme.js` doesn't break them;
`tests/scheme.test.js` checks that your `js/scheme.js` is valid.

## Keyboard

| Key | Action |
| --- | --- |
| A–Z | type a letter |
| Backspace | erase |
| Enter | start session / submit / next |
| Space | next question |
| Esc | end session |

In the scheme editor: A–Z sets the selected sticker's letter, Delete/Backspace removes it,
Esc deselects (or closes the editor).
