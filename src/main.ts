import { mount } from 'svelte'
import './app.css'
import './mp/mp.css'
import './game/home.css'

// Home, #play (this device), #host (the table) or #join=CODE (a phone).
const target = document.getElementById('app')!
const code = /^#join=([A-Za-z0-9]{5})$/.exec(location.hash)?.[1]?.toUpperCase()
addEventListener('hashchange', () => location.reload())
if (code) import('./modes/Join.svelte').then(m => mount(m.default, { target, props: { code } }))
else if (location.hash=='#host') import('./modes/Host.svelte').then(m => mount(m.default, { target }))
else if (location.hash=='#play') import('./modes/Local.svelte').then(m => mount(m.default, { target }))
else import('./modes/Home.svelte').then(m => mount(m.default, { target }))
