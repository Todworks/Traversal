/** Long-press (or right-click) to inspect. */
export function hold(node: HTMLElement, show: () => void) {
  let timer = 0, held = false
  node.addEventListener('click', e => { if (held) { held = false; e.stopImmediatePropagation(); e.preventDefault() } }, true)
  node.addEventListener('pointerdown', () => held = false)
  const stop = () => clearTimeout(timer)
  node.addEventListener('pointerdown', () => timer = window.setTimeout(() => { held = true; show() }, 500))
  for (const e of ['pointerup','pointerleave','pointercancel','pointermove']) node.addEventListener(e, ev => { if (e!='pointermove' || Math.abs((ev as PointerEvent).movementX)>3) stop() })
  node.addEventListener('contextmenu', e => { e.preventDefault(); stop(); show() })
  return { destroy: stop }
}
/** Drag a card upwards onto the board; reports where it was dropped. */
export function drag(node: HTMLElement, drop: (x: number, y: number) => void) {
  let start: [number,number]|null = null
  node.style.touchAction = 'pan-x'
  let dragged = false
  node.addEventListener('click', e => { if (dragged) { dragged = false; e.stopImmediatePropagation() } }, true)
  node.onpointerdown = e => { start = [e.clientX,e.clientY]; node.setPointerCapture(e.pointerId) }
  node.onpointermove = e => { if (start && start[1]-e.clientY>20) { node.style.transform = `translate(${e.clientX-start[0]}px,${e.clientY-start[1]}px) scale(1.15)`; node.style.zIndex = '20' } }
  node.onpointerup = node.onpointercancel = e => { const far = start && start[1]-e.clientY>60; dragged = false; const moved = !!node.style.transform; start = null; node.style.transform = node.style.zIndex = ''; if (far && e.type=='pointerup') drop(e.clientX,e.clientY); dragged = moved }
}
