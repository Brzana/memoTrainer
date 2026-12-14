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

## Use your own letter scheme

Edit [`js/scheme.js`](js/scheme.js). Each key is a sticker id `<piece>-<type>-<face>`
(for example `UFR-corner-F` is the F-face sticker of the UFR corner); each value is a letter.
The default is Speffz. When the page loads, the scheme is checked for missing, unknown and duplicate
entries, and any problems show in a yellow bar above the cube.

Colours, timing and the visibility threshold are in [`js/config.js`](js/config.js).

## Project layout

```
index.html              markup only: loads css/styles.css and js/main.js
css/styles.css          all styling (dark theme, phone layout below 820px)
js/
  scheme.js             the letter scheme (the file to edit)
  config.js             colours, timings, defaults, storage keys
  stickers.js           the 54 sticker definitions, ids, letterOf(), describe()
  validation.js         validateScheme()
  pool.js               buffer exclusion, piece filter, weighted picking
  stats.js              statistics model: record answers, weakest stickers, history
  storage.js            localStorage load/save
  trainer.js            the question state machine (idle → asking → feedback)
  main.js               entry point: wires everything together
  loadCheck.js          shows a message if the modules never start
  view/
    CubeView.js         three.js scene: cube, orientation, visibility, highlights, picking
    dragRotate.js       mouse/touch drag and tap handling
    shapes.js           rounded-square shapes for stickers and highlight rings
  ui/
    elements.js         every DOM element the app uses, looked up once
    questionPanel.js    prompt, typed letter, feedback, buttons, letter pad
    settingsPanel.js    settings and buffer controls
    statsPanel.js       session numbers, weakest stickers, history
    keyboard.js         keyboard shortcuts
    format.js           small text helpers
tests/                  unit tests for the pure modules (Node's built-in test runner)
```

How it fits together: `main.js` creates a `CubeView` (drawing only) and a `Trainer` (rules and flow).
The trainer changes its public state and calls `onChange`; `main.js` then re-renders the panels from that state.
The modules in the top level of `js/` (except `trainer.js`, `storage.js`, `main.js` and `loadCheck.js`) don't touch the browser or three.js,
so they can be tested in Node.

## Tests

```powershell
node --test tests/*.test.js
```

Node 21 or newer is needed (for the glob pattern). The tests cover sticker ids, scheme validation, buffer exclusion and statistics.

## Keyboard

| Key | Action |
| --- | --- |
| A–Z | type a letter |
| Backspace | erase |
| Enter | start session / submit / next |
| Space | next question |
| Esc | end session |
