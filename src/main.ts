import { mount } from 'svelte'
import './app.css'
import './mp/mp.css'

// #host is the multiplayer table, #join=CODE is a phone, anything else is pass-and-play.
const target = document.getElementById('app')!
const code = /^#join=([A-Za-z0-9]{5})$/.exec(location.hash)?.[1]?.toUpperCase()
const online = location.hash=='#host' || !!code
addEventListener('hashchange', () => { if (online || location.hash=='#host' || location.hash.startsWith('#join=')) location.reload() })
if (code) import('./modes/Join.svelte').then(m => mount(m.default, { target, props: { code } }))
else if (location.hash=='#host') import('./modes/Host.svelte').then(m => mount(m.default, { target }))
else import('./modes/Local.svelte').then(m => mount(m.default, { target }))
