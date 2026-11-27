# DELTAX6 — Mythic Armor

A single-page DELTAX6 armor showcase built with semantic HTML, CSS, and Three.js. The standing character is shown in an interactive WebGL viewer, with matching sword and contact sections below.

## Run locally

The site uses browser ES modules, so open it through a local HTTP server rather than `file://`:

```powershell
python -m http.server 5173
```

Then open `http://localhost:5173/` from this project directory. Three.js 0.187.0 and its addons load from jsDelivr; an internet connection is needed for the 3D runtime and Google Fonts. If WebGL is unavailable, the page falls back to the standing character render.

## Scene and controls

| Page section | User goal | Scene and composition | Controls and fallback |
| --- | --- | --- | --- |
| Armor (`#experience`) | Inspect the standing character and change finishes | Graphite stage with red and cyan accents, reflective armor, and a restrained control panel | Drag or touch-drag to orbit; wheel or pinch to zoom; reset restores the camera. Five outfit presets change the model's material groups. Reduced motion stops idle movement. |
| Artifact (`#artifact`) | View the sword design | Dark section with matching red and cyan gradients and concise material notes | Native anchor navigation; content remains available if WebGL is unavailable. |
| Contact (`#contact`) | Send a project enquiry | Matching dark gradient, accessible enquiry form, and direct contact links | The form opens a prefilled email draft; WhatsApp remains available as a direct link. |

The sword is defined separately in `src/sword.js`, with its own materials, geometry, violet core, and light. It attaches to an explicit dorsal mount and stays outside the outfit recolor system.

## Character asset status

The live scene loads the user-provided **standing Gipsy Avenger model** from `assets/character-standing.glb`. The editable Blender project at `assets/GipsyAvenger_Rigged_Blender.blend` keeps its 64 mesh pieces and 68-bone armature; the supplied high-resolution diffuse, normal, and roughness maps are packed into the project. The VX-01 mythic sword is included as a separate back-mounted object with its violet energy core. The page uses Three.js and GLTFLoader for full orbit and zoom interaction. Outfit presets recolor the model's material groups while protecting the sword.

The second and third supplied design boards are retained in `assets/reference/`. If WebGL cannot load, the interface shows a clearly labelled still render of the standing model.

## Project files

- `index.html` — semantic page content, navigation, preset controls, fallback view.
- `styles.css` — responsive editorial layout and accessible control states.
- `src/main.js` — renderer, camera, rigged model loading, material presets, interaction, idle movement, and reset.
- `src/sword.js` — reusable standalone VX-01 sword geometry and materials.
- `assets/character-standing.glb` — web-ready rigged character and sword.
- `assets/GipsyAvenger_Rigged_Blender.blend` — editable Blender project with packed textures, rig, camera, lights, and render setup.
- `assets/gipsy-avenger-standing-preview.png` — full-body render and labelled 2D fallback.
- `assets/character.fbx` — earlier source FBX preserved in the project.
- `assets/reference/` — supplied DELTAX6 and DELTAX5 design boards.

## Deployment

This output is a standalone static project. Connect this folder to a GitHub repository and deploy it as a Render Static Site with the project directory as the publish directory and no build command. The Gipsy Avenger asset is used because the user supplied and explicitly selected it; the prior DELTAX5 project files were left untouched.

## Reference

- [Three.js GLTFLoader documentation](https://threejs.org/docs/pages/GLTFLoader.html)
- [Three.js installation guide](https://threejs.org/manual/pages/installation.html)
