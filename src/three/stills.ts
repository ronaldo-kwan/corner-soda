import type * as THREE from 'three'
import { buildCan, freeCan, type CanInfo } from './can'
import { createStage, type Stage } from './stage'

const TURN = Math.PI * 2
/** The label is drawn with the page's font, so it has to arrive first. */
export const fontReady = () => Promise.all(['700', '800', '900'].map((weight) => document.fonts?.load(`${weight} 40px "Inter Tight Variable"`))).catch(() => {})

// Browsers limit how many 3D canvases a page can have, so every still and every spinning card shares this one.
let stage: Stage | null | undefined
function shared() {
  stage ??= createStage(document.createElement('canvas'), true)
  return stage
}
function aim({ renderer, camera }: Stage, width: number, height: number, far: number, up: number) {
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.position.set(0, up, far)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
}
const small = (s: Stage) => aim(s, 640, 640, 5.6, 0.5)
function snap(s: Stage, cans: THREE.Group[]): string {
  s.scene.add(...cans)
  s.renderer.render(s.scene, s.camera)
  s.scene.remove(...cans)
  cans.forEach(freeCan)
  return s.renderer.domElement.toDataURL()
}

const kept = new Map<string, Promise<string | null>>()
let queue: Promise<unknown> = Promise.resolve()
const key = ({ name, fruit, juice, notes }: CanInfo) => JSON.stringify([name, fruit, juice, notes])
/** Draws one picture per frame, so the page stays smooth, and keeps the results. */
function draw(id: string, make: (s: Stage) => string) {
  const old = kept.get(id)
  if (old) return old
  const picture = queue.then(async () => {
    await fontReady()
    await new Promise((done) => requestAnimationFrame(done))
    const s = shared()
    if (!s) return null
    stopSpin()
    return make(s)
  }).catch(() => null)
  queue = picture
  kept.set(id, picture)
  if (kept.size > 200) kept.delete(kept.keys().next().value!)
  return picture
}
export const canStill = (info: CanInfo) => draw(key(info), (s) => {
  small(s)
  const can = buildCan(info)
  can.rotation.set(0.1, -0.25, -0.12)
  return snap(s, [can])
})
export const packStill = (infos: CanInfo[]) => draw(`pack${infos.map(key).join()}`, (s) => {
  aim(s, 1200, 760, 7.4, 0.7)
  return snap(s, infos.map((info, i) => {
    const can = buildCan(info), side = i - (infos.length - 1) / 2
    can.position.set(side * 1.12, -Math.abs(side) * 0.1, i % 2 ? 0.45 : -0.25)
    can.rotation.set(0.08, -side * 0.14, -side * 0.11)
    return can
  }))
})

let stopSpin = () => {}
/** Spins a live can inside `box`, over its still picture. Call the result to let it finish its turn and stop. */
export function spinIn(box: HTMLElement, info: CanInfo): () => void {
  const s = shared()
  if (!s) return () => {}
  stopSpin()
  small(s)
  const can = buildCan(info), canvas = s.renderer.domElement
  s.scene.add(can)
  let inside = true, angle = 0, id = 0, before = performance.now()
  const stop = () => {
    cancelAnimationFrame(id)
    s.scene.remove(can)
    freeCan(can)
    canvas.remove()
    box.classList.remove('spinning')
    stopSpin = () => {}
  }
  const turn = (now: number) => {
    const step = Math.min(0.033, Math.max(0, now - before) / 1000)
    before = now
    const goal = Math.ceil(angle / TURN - 0.02) * TURN
    angle += inside ? step * 3 : Math.min(step * 9, Math.max(0, goal - angle))
    if ((!inside && goal - angle < 0.01) || !box.isConnected) return stop()
    can.rotation.set(Math.sin(angle) * 0.1, -0.25 + angle, -0.12)
    s.renderer.render(s.scene, s.camera)
    id = requestAnimationFrame(turn)
  }
  stopSpin = stop
  turn(before)
  box.append(canvas)
  box.classList.add('spinning')
  return () => { inside = false }
}
