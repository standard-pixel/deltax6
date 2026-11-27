# DELTAX6 — Creative Portfolio

DELTAX6 is a responsive portfolio site featuring an interactive standing character viewer and the DELTAX5 creative studio portfolio.

## Character viewer

- Three.js view with orbit, zoom, outfit colors, reset, mobile pause, and a short entrance scale animation.
- The standing character model and its existing pose are left as supplied. No external rifle is attached or animated.
- The supplied gear sound plays once when a rotation gesture begins, cuts off as soon as rotation stops, and plays again on the next gesture. Zooming and page scrolling stay silent.
- The DELTAX6 wordmark expands from a circular reveal after the entrance settles. The `TIVE` and `PORTFOLIO` title portions use a dark-background key so the character image shows through the type.

## Assets

- `assets/character-standing.glb` — standing rigged character.
- `assets/GipsyAvenger_Rigged_Blender.blend` — editable character scene.
- `assets/ui-gear.mp3` — one-shot rotation sound.

The optional sound assets and control changes are in a separate reversible commit. The DELTAX5 site is linked from the portfolio section and is not modified here.
