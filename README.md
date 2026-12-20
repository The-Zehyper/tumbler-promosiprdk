# FORM / 01 — Tumbler 3D Landing Page (Vercel-ready)

## Vercel settings
- Framework Preset: Other
- Root Directory: `./`
- Build Command: leave empty / None
- Output Directory: `public` (enable Override if needed)
- Install Command: leave empty / None

The deployable site is inside `public/`: `public/index.html` and `public/assets/*`.
Vercel serves `public/index.html` at `/` and `public/assets/*` at `/assets/*`.

## Local preview
From the project root run:

```bash
npx serve public
```

Open the local URL shown by the command.

## Assets included
- `public/assets/tumbler_orange.glb`
- `public/assets/tumbler_blue.glb`
- `public/assets/tumbler_white.glb`
- Reference images extracted from the user's `BotolMinum.zip`

The GLB files were supplied by the user. Three.js GLTFLoader normalizes their scale and clones/adjusts material roughness at runtime. No third-party model download is used.

## Interactions
- Drag/touch the product: damped OrbitControls rotation.
- Scroll: smooth product parallax across the page.
- Click/tap and variant selection: synthesized pop sound.
- Drag: speed-sensitive synthesized whoosh layer.
- Sound is off by default; the sound button enables/disables it.
- Ambient rings and floating beads are lightweight Three.js meshes.
