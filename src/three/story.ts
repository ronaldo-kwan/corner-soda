import * as THREE from 'three'
import { FRUIT_LOOK } from '../../shared/shop'
import { scrollSpeed } from '../motion/glide'
import { along, bounce, clamp, mix, ribbonPaths } from '../motion/path'
import { buildCan, freeCan, type CanInfo } from './can'
import { createPour } from './splash'
import { createStage } from './stage'
import { fontReady } from './stills'

const TURN = Math.PI * 2
type Parts = {
  story: HTMLElement, hero: HTMLElement, sticky: HTMLElement, canvas: HTMLCanvasElement
  ribbons: SVGPathElement[], words: HTMLElement, rows: HTMLElement[], calm: boolean, onLost(): void
}
export type Story = { choose(info: CanInfo): void, lift(): void, canBox(): DOMRect, stop(): void }

/** Runs the big can, bubbles, ribbons and giant words behind the first three panels. */
export function createStory({ story, hero, sticky, canvas, ribbons, words, rows, calm, onLost }: Parts): Story {
  const stage = createStage(canvas), scene = stage?.scene ?? new THREE.Scene(), camera = stage?.camera ?? new THREE.PerspectiveCamera(28, 1, 0.1, 50)
  if (!stage) onLost()
  const actors = new THREE.Group(), pour = createPour(scene, calm)
  scene.add(actors)
  const shape = new THREE.SphereGeometry(1, 24, 16)
  const skin = new THREE.MeshPhysicalMaterial({ roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false })
  const bubbles = Array.from({ length: 60 }, () => {
    const mesh = new THREE.Mesh(shape, skin), size = 0.012 + Math.random() ** 3 * 0.06
    mesh.scale.setScalar(size)
    scene.add(mesh)
    return { mesh, angle: Math.random() * TURN, radius: 0.75 + Math.random() * 0.75, y: Math.random() * 3.6, rise: 0.25 + size * 9 + Math.random() * 0.25, phase: Math.random() * 6 }
  })
  const tint = new THREE.Color(), aim = { x: 0, y: 0, sx: 0, sy: 0 }, drag = { on: false, x: 0, angle: 0, speed: 0 }
  let width = 1, height = 1, scrolled = 0, rush = 0, boost = 0, last = 0, visible = true, lost = false, id = 0, over = false, turn = 0

  const progress = () => clamp(scrollY / (hero.offsetHeight || 1), 2)
  function layout() {
    width = sticky.clientWidth || 1
    height = sticky.clientHeight || 1
    stage?.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    stage?.renderer.setSize(width, height, false)
    camera.aspect = width / height
  }
  const place = (s: number) => width > 860
    ? { x: along([0.225, -0.23, 0], s), y: along([0.02, 0.035, 0.03], s) }
    : { x: 0, y: along([0.285, -0.2, -0.06], s) }
  function placeCamera(s: number) {
    const wide = width > 860, far = wide ? Math.max(5.7, 10.4 * height / width - 0.8) : 11.4, at = place(s)
    camera.position.set(0, along([0.3, 0.6, 0.15], s), far * along([1, wide ? 1.12 : 0.98, wide ? 1.1 : 0.98], s) * (1 - Math.abs(Math.sin(s * Math.PI)) * 0.16))
    camera.lookAt(0, 0, 0)
    camera.setViewOffset(width, height, -at.x * width, -at.y * height, width, height)
    camera.updateProjectionMatrix()
  }
  function draw(time: number, step: number) {
    const t = calm ? 0 : time / 1000
    scrolled = calm ? progress() : scrolled + (progress() - scrolled) * Math.min(1, step * 8)
    const s = scrolled, between = Math.sin(s * Math.PI), wide = width > 860
    rush += (scrollSpeed() - rush) * Math.min(1, step * 7)
    ribbonPaths(t, s).forEach((path, i) => ribbons[i].setAttribute('d', path))
    const shown = clamp((s - 1.25) / 0.5)
    words.style.opacity = String(shown)
    rows[0].style.transform = `translate3d(${-260 - t * 46 % 900 - s * 420}px,${(1 - shown) * 120}px,0)`
    rows[1].style.transform = `translate3d(${-1700 + t * 46 % 900 + s * 420}px,${(shown - 1) * 120}px,0)`
    if (!stage || lost) return
    placeCamera(s)
    aim.sx += (aim.x - aim.sx) * Math.min(1, step * 6)
    aim.sy += (aim.y - aim.sy) * Math.min(1, step * 6)
    if (!drag.on) {
      drag.speed += (Math.round(drag.angle / TURN) * TURN - drag.angle) * step * 7
      drag.speed *= Math.exp(-step * 1.7)
      drag.angle += drag.speed * step
    }
    for (const actor of [...actors.children]) {
      const { born, dying } = actor.userData as { born: number, dying: number }
      const enter = calm ? 1 : clamp((time - born - 110) / 740), leave = dying ? clamp((time - dying) / 480) : 0
      if (dying && (leave === 1 || calm)) {
        actors.remove(actor)
        freeCan(actor)
        continue
      }
      const spring = enter ? bounce(enter) : 0, gone = leave * leave
      if (!dying) Object.assign(actor.userData, { open: pour.open, swell: pour.swell })
      const { open, swell } = actor.userData as { open: number, swell: number }, jolt = dying ? 0 : pour.hit, squeeze = dying ? 0 : pour.squeeze
      const size = spring * (1 - gone) * mix(0.9, wide ? mix(0.71, 0.95, swell) : mix(0.75, 0.98, swell), open), bulge = 1 + open * swell * 0.06 - squeeze * 0.4
      const body: THREE.Mesh = actor.children[0].userData.body
      body.morphTargetInfluences![0] = Math.max(0, open * swell - squeeze * 0.5)
      actor.scale.set(size * bulge, size * (1 + squeeze - jolt * 0.05), size * bulge).clampScalar(0.0001, 2)
      actor.position.set(gone * 0.9, Math.sin(t * 1.3) * 0.07 - (1 - spring) * 1.5 + gone * 2.1 - open * (wide ? mix(0.47, 0.37, swell) : 0.12) - jolt * 0.06 + squeeze * 0.55, 0)
      actor.rotation.set(
        along([0.16, 0.2, 0.12], s) + open * 0.3 + aim.sy * 0.3 + rush * 0.3,
        along([-0.3, TURN * 1.5 + 0.05, TURN * 3], s) + Math.sin(t * 0.6) * 0.2 + aim.sx * 0.7 + drag.angle - (1 - spring) * 5 + gone * 6,
        along([-0.24, 0.2, -0.1], s) * (1 - open * 0.7) + Math.sin(t * 0.85) * 0.04 - between * 0.3 - rush * 0.12)
    }
    skin.color.lerp(tint, calm ? 1 : Math.min(1, step * 5))
    boost *= Math.exp(-step * 1.8)
    for (const b of bubbles) {
      if (!calm) b.y = (b.y + step * b.rise * (1 + boost + Math.max(0, rush) * 5)) % 3.6
      const a = b.angle + s * 2.2 + Math.sin(t + b.phase) * 0.12
      b.mesh.position.set(Math.cos(a) * b.radius, b.y - 1.8 + Math.min(0, rush) * 0.5, Math.sin(a) * b.radius * 0.8)
    }
    pour.move(step, actors.children.find((actor) => !actor.userData.dying))
    stage.renderer.render(scene, camera)
  }
  function frame(time: number) {
    id = 0
    const step = Math.min(0.033, (time - last) / 1000 || 0.016)
    last = time
    draw(time, step)
    if (!calm) wake()
  }
  // Browsers already pause these frames in a hidden tab, so only being off screen needs a check.
  function wake() {
    if (!id && visible && !over) id = requestAnimationFrame(frame)
  }

  const off = new AbortController(), { signal } = off
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  })
  seen.observe(story)
  story.addEventListener('pointerdown', (e) => {
    if (calm || e.button || (e.target as Element).closest('button,label,a,h1,h2,p,dl')) return
    Object.assign(drag, { on: true, x: e.clientX })
    story.classList.add('held')
  }, { signal })
  addEventListener('pointermove', (e) => {
    aim.x = e.clientX / innerWidth - 0.5
    aim.y = e.clientY / innerHeight - 0.5
    if (!drag.on) return
    const move = (e.clientX - drag.x) * 0.011
    drag.angle += move
    drag.speed = mix(drag.speed, move * 60, 0.35)
    drag.x = e.clientX
  }, { signal })
  for (const end of ['pointerup', 'pointercancel']) {
    addEventListener(end, () => {
      if (drag.on && Math.abs(drag.speed) > 5) boost = 5
      drag.on = false
      story.classList.remove('held')
    }, { signal })
  }
  addEventListener('scroll', wake, { signal, passive: true })
  addEventListener('resize', () => {
    layout()
    wake()
  }, { signal })
  canvas.addEventListener('webglcontextlost', () => {
    if (over) return
    lost = true
    onLost()
  }, { signal })
  layout()
  wake()

  return {
    async choose(info) {
      const mine = ++turn
      await fontReady()
      // A newer choice, or leaving the page, may have happened while the font loaded.
      if (over || mine !== turn || !stage) return
      const now = performance.now(), { colour } = FRUIT_LOOK[info.fruit]
      actors.children.forEach((actor) => { actor.userData.dying ||= now })
      const actor = new THREE.Group(), can = buildCan(info)
      actor.add(can)
      pour.start(info.fruit, colour, can)
      actor.scale.setScalar(0.0001)
      actor.userData = { born: now, dying: 0, open: pour.open, swell: 0 }
      actors.add(actor)
      tint.set(colour).lerp(new THREE.Color('#FFFFFF'), 0.35)
      boost = 9
      wake()
    },
    lift() { boost = 5 },
    canBox() {
      const box = sticky.getBoundingClientRect(), side = Math.min(box.width, box.height) * 0.6, at = place(progress())
      return new DOMRect(box.left + box.width * (0.5 + at.x) - side / 2, box.top + box.height * (0.5 + at.y) - side / 2, side, side)
    },
    stop() {
      over = true
      cancelAnimationFrame(id)
      off.abort()
      seen.disconnect()
      story.classList.remove('held')
      actors.children.forEach(freeCan)
      pour.stop()
      shape.dispose()
      skin.dispose()
      stage?.stop()
    }
  }
}
