<script lang="ts">
  import { Scene, type Snapshot } from './scene.ts'
  let { snapshot, onpick, onfail, view = $bindable() }: { snapshot: Snapshot, onpick: (i: number) => void, onfail: () => void, view?: Scene|null } = $props()
  function mount(canvas: HTMLCanvasElement) {
    try { view = new Scene(canvas, i => onpick(i)) } catch { onfail(); return }
    return { destroy() { view?.destroy(); view = null } }
  }
  $effect(() => { view?.update(snapshot) })
</script>
<canvas class="stage3d" use:mount aria-label="3D game board. Tap a glowing tile to choose it."></canvas>
