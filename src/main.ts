import { mount } from 'svelte'
import './app.css'
import './mp/mp.css'

// Multiplayer lives at #host and #join=CODE. Everything else is the unchanged pass-and-play game.
const target = document.getElementById('app')!
const hash = location.hash
const code = /^#join=([A-Za-z0-9]{5})$/.exec(hash)?.[1]?.toUpperCase()
const online = hash=='#host' || !!code
addEventListener('hashchange', () => { if (online || location.hash=='#host' || location.hash.startsWith('#join=')) location.reload() })
if (code) import('./mp/Join.svelte').then(m => mount(m.default, { target, props: { code } }))
else if (hash=='#host') import('./mp/Host.svelte').then(m => mount(m.default, { target }))
else import('./App.svelte').then(m => mount(m.default, { target }))
