/** Device preferences, shared by every screen. */
import { defaultLook, type Look } from './cosmetics.ts'
import { read, write, KEY } from './store.ts'
export const prefs = $state({
  look: { ...defaultLook(), ...read(KEY+'look') } as Look, mute: !!read(KEY+'m'), sfx: 1, music: .4,
  fast: false, zoom: false, beyond: !!read(KEY+'beyond'), dev: !!read(KEY+'dev'),
})
$effect.root(() => {
  $effect(() => { write(KEY+'look',prefs.look); document.body.dataset.table = prefs.look.table; document.body.dataset.cards = prefs.look.cards })
  $effect(() => write(KEY+'m',prefs.mute))
  $effect(() => write(KEY+'beyond',prefs.beyond))
  $effect(() => write(KEY+'dev',prefs.dev))
  $effect(() => { document.body.classList.toggle('fast',prefs.fast) })
})
