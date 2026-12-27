# Reusable interactive hex family · A05
User requested hexes next, with reusable click/key/highlight behaviour. This family uses exact procedural geometry rather than painted state images. Six500-byte SVG terrain masters (3000bytes total), a shared DOM/SVG component, layered CSS and a board/input adapter are original project assets. No AI image generation was used. REGIONS/CELLS remain colour/topology authority. The live Three.js GLB and world renderer are unchanged.

## Files
- hex.js: terrainSVG/terrainMarkup exports and createHex.
- hex.css: independent terrain, ownership, resource and interaction layers.
- hex-board.js:84instance layout, native-button grid, roving focus, gesture guard and disposal.
- assets/: six reusable quiet terrain SVGs.
- review.js: isolated rule-backed placement sandbox and16state examples. It never reads/writes a saved duel.
- assets.json: provenance, formats, layers, input/state and integration boundaries.

## Component contract
```js
import {createHex} from './hex.js';
const tile=createHex({id:'demo',region:'green',legal:true});
container.append(tile.element);
tile.element.addEventListener('hex-intent',({detail})=>{
  // detail: {id,source:'pointer'|'keyboard',state}; consumer decides action.
});
tile.update({preview:{kind:'number',owner:0,value:2}});
// Commit only after controller revalidates legal action and resolves resources.
tile.update({legal:false,preview:null,owner:0,value:2,lastMove:true});
const copy=tile.getState(); // detached snapshot
// On removal:
tile.destroy();
```
Identity id is immutable. Regions must exist. Flags are booleans; ownership is null/0/1 and committed values0–3 (zero is valid). Preview is null, number with owner/value, or block. Preview requires legal empty tile; blocked/occupied/loading/unavailable tiles cannot be legal. A resource is null or {type:'relic'|'crate',status:'available'|'collected'|'lost'}; occupying a resource requires its status change in the same patch. Invalid patches throw before mutation. Equal-state updates preserve existing SVG; changed state preserves the native button/focus. No renderer independently commits game state.

## Board and input contract
```js
import {createHexBoard} from './hex-board.js';
const board=createHexBoard(mount,cellsWithStates,{
  onIntent(detail){ /* controller previews, inspects or confirms */ },
  onGesture(){ /* cancel pending draft, never place */ },
  size:76
});
board.update(id,patch); board.focus(id); board.setSize(88);
board.get(id).getState(); board.destroy();
```
Grid/row/gridcell semantics wrap native action buttons; aria-selected belongs to gridcells. One roving tab stop, axial neighbours filtered with live inner-face geometry, Arrow/Home/End navigation and scroll-into-view. No candidate leaves boundary scrolling to browser. No unmodified character shortcuts. Enter/Space use native button activation; repeated keydown cannot turn one held press into preview+commit. Escape belongs to sandbox controller. A full controller must independently revalidate legality before every commit, cancel on turn/effect change, and preflight whole linked shapes before atomic commit (D28).

Pointer movement over8px, cancellation, two pointers or window blur invalidate activation and cancel a pending preview. Native scrolling and browser pinch are allowed; this is not a custom CoC camera. Explicit size controls preserve64px minimum tile boxes; polygon hit areas exclude transparent corners and remain44px+in the demonstration. Bind placement through the gesture-aware board adapter, not a raw click listener. Native focus/hover states coexist; colour is reinforced with plus/X/line style/circle/diamond/triangle and descriptive labels. Reduced-motion removes movement. Resting unavailable map cells stay visually quiet; focus/inspection reveals their minus. Resource symbols are functional preview marks, not approved sculpted prop art.

## Verification / evidence
With npm run dev already running: node tests/hex-components-browser.mjs. Browser320/390/1280checks84map cells,16gallery states, exact six colours, touch preview/commit, hold-Enter, Space/Escape, arrows/Home/End, unavailable/blocked inspection, explicit confirm/cancel, drag/two-finger pinch suppression, polygon corner hits, repeated reset/listener disposal, atomic invalid updates, detached snapshots, zero tokens, stable no-op SVG updates, focus, minimum target/size bounds, reduced motion and untouched saved-match sentinel; no page errors/overflow. output/hex-family holds screenshots/results. Standard game client smoke screenshot/state inspected.35existing tests/build passed; existing large-bundle warning remains. Native action-button/grid-selection semantics separately checked. Physical phone/Safari/screen reader/gamepad not verified; no production/live integration claimed.
