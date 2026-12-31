/** Device preferences, shared by every screen. */
function stored(): Look {
  const base = defaultLook(), old = read(KEY+'look')
  return { ...base, ...old, seats: base.seats.map((s,i) => ({ ...s, ...old?.seats?.[i] })) }
}
import { defaultLook, type Look } from './cosmetics.ts'
import { read, write, KEY } from './store.ts'
export const prefs = $state({
  look: stored() as Look, mute: !!read(KEY+'m'), sfx: 1, music: .4,
  fast: false, zoom: false,
})
$effect.root(() => {
  $effect(() => { write(KEY+'look',prefs.look); document.body.dataset.table = prefs.look.table; document.body.dataset.cards = prefs.look.cards; document.body.dataset.back = prefs.look.back })
  $effect(() => write(KEY+'m',prefs.mute))
  $effect(() => { document.body.classList.toggle('fast',prefs.fast) })
})
