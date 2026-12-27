# Traversal

A crumbling-floor board game for 2–4 players. Svelte 5, TypeScript, Vite, Three.js (Beyond) and PeerJS (multiplayer).

## Run it
Needs Node 22.

    npm ci
    npm run dev      # local development
    npm run build    # production build in dist/
    npm run check    # type check
    npm test         # random-game simulations

## Deploy
Push to the Git repository connected to Vercel. `vercel.json` sets the build command and output folder.

## Layout
- `src/engine.ts`, `src/maps.ts` — the rules (no screen code)
- `src/App.svelte` — pass-and-play
- `src/beyond/` — the 3D version
- `src/mp/` — multiplayer lobby: table (`#host`) and phones (`#join=CODE`)

Multiplayer matches can't be started yet; the phone controller is the next stage.
