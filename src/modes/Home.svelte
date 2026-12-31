<script lang="ts">
  /** The front door: choose how to play. Each choice is its own address, so Back works. */
  import { fly } from 'svelte/transition'
  import Icon from '../ui/Icon.svelte'
  import DevGate from '../ui/DevGate.svelte'
  import { dev, available } from '../game/devmode.svelte.ts'
  import Panels from '../ui/Panels.svelte'
  import { newState } from '../core/engine.ts'
  import { createPlay } from '../game/play.svelte.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import { read, KEY } from '../game/store.ts'
  import { LOG, VERSION } from '../game/changelog.ts'
  const p = createPlay()
  const saved = read(KEY), live = saved?.v==newState().v && saved.phase!='setup' && saved.phase!='over'
  const table = read('traversal-host')
  let code = $state(''), knocks = 0, settle = 0
  // Five quick taps on the version badge opens the workshop door; one tap opens the log.
  function knock() {
    clearTimeout(settle); knocks++
    if (available && knocks>=5) { knocks = 0; dev.prompt = true; return }
    settle = window.setTimeout(() => { if (knocks==1) p.ui.panel = 'notes'; knocks = 0 }, 450)
  }
  const go = (hash: string) => location.hash = hash
  const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {})
  $effect(() => { document.body.classList.add('at-home'); return () => document.body.classList.remove('at-home') })
</script>
<main class="menu-home">
  <header in:fly={{y:-40}}><h1 class="logo">Traversal</h1><p>The floor is disappearing. Grab the gold.</p></header>
  {#if live}<button class="door continue" in:fly={{y:30}} onclick={() => go('play')}><Icon n="rewind" /><span><b>Continue match</b><small>Round {saved.round} · {saved.P.map((q: {name:string}) => q.name).join(', ')}</small></span></button>{/if}
  <nav>
    <button class="door" in:fly={{y:40,delay:80}} onclick={() => go('play')}><Icon n="step" /><span><b>{live ? 'This device' : 'Play here'}</b><small>Pass one device around, 2–4 players</small></span></button>
    <button class="door" in:fly={{y:40,delay:160}} onclick={() => go('host')}><Icon n="midas" /><span><b>{table ? 'Resume your table' : 'Host a table'}</b><small>Big screen for the board, phones for hands</small></span></button>
    <form class="door" in:fly={{y:40,delay:240}} onsubmit={e => { e.preventDefault(); if (code.length==5) go('join='+code.toUpperCase()) }}><Icon n="swap" /><span><b>Join a table</b><small>Scan its QR code, or type the code</small></span>
      <input bind:value={code} maxlength="5" placeholder="CODE" aria-label="Room code" autocapitalize="characters" autocomplete="off"><button class="b" disabled={code.length!=5}>Join</button></form>
  </nav>
  <div class="foot"><button class="b" onclick={() => p.ui.panel = 'rules'}>How to play</button><button class="b" onclick={() => p.ui.panel = 'wardrobe'}>Wardrobe</button><button class="b" onclick={() => p.ui.panel = 'notes'}>Update log</button><button class="b" onclick={() => prefs.mute = !prefs.mute}>{prefs.mute ? 'Sound off' : 'Sound on'}</button><button class="b" onclick={full}>Full screen</button></div>
  <button class="version" onclick={knock}>Version {VERSION} · {LOG[0].title}</button>
</main>
<Panels {p} />
{#if dev.prompt}<DevGate />{/if}
