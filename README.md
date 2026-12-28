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
Push to the Git repository connected to Vercel. Vercel detects Vite and needs no config file.

## Architecture
Dependencies point downward only: modes → ui/beyond → game → core.

| Folder | What lives there |
|---|---|
| `src/core` | Rules, maps and `match.ts` (every move as a validated message). No screen code. |
| `src/game` | Shared logic: the play controller, effects director, card choices, preferences. |
| `src/ui` | Screens and components: one `GameScreen` for every full board. |
| `src/beyond` | 3D renderer and interface. |
| `src/modes` | Thin entry points: `Local`, `Host` (table, `#host`), `Join` (phone, `#join=CODE`). |
| `src/mp` | Networking and phone controller. |

A rule change goes in `core`. A new card also needs an icon or artwork in `ui`, and every mode then gets it.

Not yet built: restoring a multiplayer match after the table refreshes, and skipping an absent player.
