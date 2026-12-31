// Turns your passphrase into the value for VITE_DEV_KEY_HASH. Must match src/game/devmode.svelte.ts.
import { pbkdf2Sync } from 'node:crypto'
const phrase = process.argv[2]
if (!phrase || phrase.length < 10) { console.error('Use a passphrase of 10+ characters: npm run dev-key -- "your passphrase"'); process.exit(1) }
console.log(pbkdf2Sync(phrase, 'traversal-dev', 310000, 32, 'sha256').toString('hex'))
