# Ember Pact HUD kit

Open `/design/hud-kit/` through Vite or the production build. This is a layout sandbox with labelled sample state, not a playable match.

## Pieces

`src/hud-pieces.js` owns the shared HUD shell, clan score/region badge templates and `HUD_PIECES` registry. `data-hud-piece` identifies each surface. `src/hud-kit.css` owns art bindings; `src/game.css` still owns responsive game placement. Engine actions remain in `main.js`/`engine.js` and attach through the existing IDs/data attributes.

The kit includes clan scores, six individual region badges, turn banner, learning hint, dice/action tray, reference tools, camera tools, map confirmation, individual dice, primary action and power card. The workshop groups six badges into a rail for movement; each badge retains its own identity/frame. Red/blue scores move separately.

## Art specification

Existing moss-green surfaces, brass cut corners, warm labels and restrained highlights. Ten64×64SVG frame masters use16px corner slices; transparent36×40symbols and32×36clan crests. Native labels and state colours stay out of the art. Frames use noninteractive CSS overlays; dice centres stay transparent so `REGIONS.color` remains accurate. SVGs need no mipmaps, texture atlas or new font dependency.

All22SVGs and provenance/approval metadata are in `public/assets/hud/manifest.json`. Files are original project-authored vectors; clan crests were extracted from the existing inline artwork. New art remains pending visual review. This request authorizes producing the current HUD kit together; it does not approve future art families.

## Arranging

Drag only the labelled44pxhandle. Focus it and use arrows (10px) or Shift+arrows (1px), or select a piece and tap the directional controls. All movement clamps to the sample stage. Phone/Desktop selects baseline layouts; Reset restores that baseline. Save uses only `ember-hud-layout-v1`; Export JSON records pieces, coordinates, sizes and registry. Nothing writes the duel save or applies sample positions to a live game.

## Integration limits

Changing live-game positions later also requires updating camera safe bounds, preview confirmation positioning, hit targets and responsive constraints. The workshop is a review tool, not proof of gameplay-safe placement. SVG surfaces are integrated now; gameplay layout retains its existing anchors with separated banner/hint/tray frames. No deployment or physical-phone acceptance is implied.
