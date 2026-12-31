import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import Lenis from 'lenis'
import { buildCan, freeCan } from './can.js'
import { createPour } from './splash.js'

const DRINKS = [
  { fruit: 'Lemon', ingredients: 'Carbonated water, lemon juice (12%), cane sugar, citric acid, natural lemon flavouring', calories: 92, sugar: 22, name: 'Loud Lemon', colour: '#FFC917', shade: '#FF9E0B', darkText: true, fizz: 'Big', juice: 12, notes: ['Zesty', 'Cloudy', 'Sour'], price: '$2.50', stock: 48, lines: ['Squeeze', 'the day'], text: 'Cloudy, sharp and properly sour.' },
  { fruit: 'Cherry', ingredients: 'Carbonated water, cherry juice (15%), cane sugar, citric acid, natural cherry flavouring', calories: 100, sugar: 24, name: 'Very Cherry', colour: '#E0163D', shade: '#9C0A28', fizz: 'Soft', juice: 15, notes: ['Juicy', 'Dark', 'Sweet'], price: '$2.75', stock: 36, lines: ['Cherry', 'on top'], text: 'Dark cherries, soft bubbles and a sweet finish.' },
  { fruit: 'Lime', ingredients: 'Carbonated water, lime juice (10%), cane sugar, citric acid, natural lime flavouring', calories: 88, sugar: 21, name: 'Super Lime', colour: '#8FD014', shade: '#4FA80C', darkText: true, fizz: 'Big', juice: 10, notes: ['Tangy', 'Crisp', 'Cold'], price: '$2.50', stock: 3, lines: ['Stay', 'sharp'], text: 'Crisp, tangy and best with too much ice.' },
  { fruit: 'Blueberry', ingredients: 'Carbonated water, blueberry juice (18%), cane sugar, citric acid, natural blueberry flavouring', calories: 96, sugar: 23, name: 'Deep Blue', colour: '#2A3FD6', shade: '#18248C', fizz: 'Medium', juice: 18, notes: ['Ripe', 'Smooth', 'Bold'], price: '$3.00', stock: 24, lines: ['Out of', 'the blue'], text: 'Ripe blueberries with a smooth, bold fizz.' }
]
const PACK = { name: 'The Mixed Four', price: '$9.50' }
const $ = (id) => document.getElementById(id)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (x, top = 1) => Math.min(top, Math.max(0, x))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)
const bounce = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
const TURN = Math.PI * 2
await Promise.all(['900', '800', '600', '500'].map((weight) => document.fonts.load(`${weight} 40px "Inter Tight"`)))
const glide = calm ? null : new Lenis({ lerp: 0.065, wheelMultiplier: 0.9, anchors: true, autoRaf: true })
const play = (element, frames, options) => calm ? null : element.animate(frames, { easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards', ...options })

function stage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.toneMapping = THREE.NeutralToneMapping
  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.62
  const key = new THREE.DirectionalLight('#FFF4E6', 2.2)
  key.position.set(-3, 5, 5)
  const rim = new THREE.DirectionalLight('#FFFFFF', 1.3)
  rim.position.set(4, 2, -3)
  scene.add(key, rim)
  return { renderer, scene, camera: new THREE.PerspectiveCamera(28, 1, 0.1, 50) }
}

const hero = stage($('hero3d')), actors = new THREE.Group(), pour = createPour(hero.scene, calm)
hero.scene.add(actors)
const bubbleMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }), BUBBLE = new THREE.SphereGeometry(1, 24, 16)
const bubbles = Array.from({ length: 60 }, () => {
  const mesh = new THREE.Mesh(BUBBLE, bubbleMaterial), size = 0.012 + Math.random() ** 3 * 0.06
  mesh.scale.setScalar(size)
  hero.scene.add(mesh)
  return { mesh, angle: Math.random() * TURN, radius: 0.75 + Math.random() * 0.75, y: Math.random() * 3.6, rise: 0.25 + size * 9 + Math.random() * 0.25, phase: Math.random() * 6 }
})
let boost = 0
const bubbleColour = new THREE.Color(), aim = { x: 0, y: 0, sx: 0, sy: 0 }, drag = { on: false, x: 0, angle: 0, speed: 0 }
let width = 1, height = 1, scrolled = 0, rush = 0, visible = true, running = false, last = 0

const progress = () => clamp(scrollY / ($('hero').offsetHeight || 1), 2)
const along = (stops, s) => s < 1 ? mix(stops[0], stops[1], smooth(s)) : mix(stops[1], stops[2], smooth(s - 1))
function layout() {
  width = $('sticky').clientWidth
  height = $('sticky').clientHeight
  hero.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  hero.renderer.setSize(width, height, false)
  hero.camera.aspect = width / height
}
const place = (s) => width > 860
  ? { x: along([0.225, -0.23, 0], s), y: along([0.02, 0.035, 0.03], s) }
  : { x: 0, y: along([0.285, -0.2, -0.06], s) }
function placeCamera(s) {
  const wide = width > 860, far = wide ? Math.max(5.7, 10.4 * height / width - 0.8) : 11.4, at = place(s)
  hero.camera.position.set(0, along([0.3, 0.6, 0.15], s), far * along([1, wide ? 1.12 : 0.98, wide ? 1.1 : 0.98], s) * (1 - Math.abs(Math.sin(s * Math.PI)) * 0.16))
  hero.camera.lookAt(0, 0, 0)
  hero.camera.setViewOffset(width, height, -at.x * width, -at.y * height, width, height)
  hero.camera.updateProjectionMatrix()
}
function ribbons(t, s) {
  const w = (n, size) => Math.sin(t * 0.6 + n) * size, x = s * -430, turn = s * 210
  $('r1').setAttribute('d', `M${838 + x + w(0, 34)}-20C${800 + x + w(1, 90)} ${250 + w(2, 40)} ${700 + turn + w(3, 80)} ${560 + w(4, 40)} ${430 + turn * 2 + w(5, 50)} 920H${760 + turn * 2 + w(6, 50)}C${1010 + turn + w(7, 80)} ${690 + w(8, 40)} ${1130 + x + w(9, 80)} ${330 + w(1, 40)} ${1226 + x + w(2, 34)}-20Z`)
  $('r2').setAttribute('d', `M1460 ${50 - s * 160 + w(3, 26)}C${1290 + w(4, 40)} ${110 - s * 130} ${1160 + s * 60 + w(5, 36)} ${285 - s * 90} ${1166 + s * 70 + w(6, 34)} ${470 - s * 100}C${1172 + s * 80 + w(7, 34)} ${625 - s * 120} ${1310 + w(8, 30)} ${712 - s * 150 + w(1, 30)} 1460 ${690 - s * 190 + w(2, 26)}Z`)
  $('r3').setAttribute('d', `M-20 ${672 - s * 100 + w(6, 30)}C${150 + w(7, 40)} ${640 - s * 80 + w(8, 34)} ${330 + s * 70 + w(9, 44)} ${740 - s * 30 + w(0, 34)} ${590 + s * 130 + w(3, 44)} 920H-20Z`)
}
function drawHero(time, step) {
  const t = calm ? 0 : time / 1000
  scrolled = calm ? progress() : scrolled + (progress() - scrolled) * Math.min(1, step * 8)
  const s = scrolled, between = Math.sin(s * Math.PI)
  rush += (Math.max(-1, Math.min(1, (glide?.velocity ?? 0) / 40)) - rush) * Math.min(1, step * 7)
  placeCamera(s)
  ribbons(t, s)
  const words = clamp((s - 1.25) / 0.5)
  $('words').style.opacity = words
  $('row1').style.transform = `translate3d(${-260 - t * 46 % 900 - s * 420}px,${(1 - words) * 120}px,0)`
  $('row2').style.transform = `translate3d(${-1700 + t * 46 % 900 + s * 420}px,${(words - 1) * 120}px,0)`
  aim.sx += (aim.x - aim.sx) * Math.min(1, step * 6)
  aim.sy += (aim.y - aim.sy) * Math.min(1, step * 6)
  if (!drag.on) {
    drag.speed += (Math.round(drag.angle / TURN) * TURN - drag.angle) * step * 7
    drag.speed *= Math.exp(-step * 1.7)
    drag.angle += drag.speed * step
  }
  for (const actor of [...actors.children]) {
    const { born, dying } = actor.userData
    const enter = calm ? 1 : clamp((time - born - 110) / 740), leave = dying ? clamp((time - dying) / 480) : 0
    if (dying && (leave === 1 || calm)) {
      actors.remove(actor)
      freeCan(actor)
      continue
    }
    const spring = enter ? bounce(enter) : 0, gone = leave * leave, wide = width > 860
    if (!dying) Object.assign(actor.userData, { open: pour.open, swell: pour.swell })
    const { open, swell } = actor.userData, jolt = dying ? 0 : pour.hit, squeeze = dying ? 0 : pour.squeeze
    const size = spring * (1 - gone) * mix(0.9, wide ? mix(0.71, 0.95, swell) : mix(0.75, 0.98, swell), open), bulge = 1 + open * swell * 0.06 - squeeze * 0.4
    actor.children[0].userData.body.morphTargetInfluences[0] = Math.max(0, open * swell - squeeze * 0.5)
    actor.scale.set(size * bulge, size * (1 + squeeze - jolt * 0.05), size * bulge).clampScalar(0.0001, 2)
    actor.position.set(gone * 0.9, Math.sin(t * 1.3) * 0.07 - (1 - spring) * 1.5 + gone * 2.1 - open * (wide ? mix(0.47, 0.37, swell) : 0.12) - jolt * 0.06 + squeeze * 0.55, 0)
    actor.rotation.set(
      along([0.16, 0.2, 0.12], s) + open * 0.3 + aim.sy * 0.3 + rush * 0.3,
      along([-0.3, TURN * 1.5 + 0.05, TURN * 3], s) + Math.sin(t * 0.6) * 0.2 + aim.sx * 0.7 + drag.angle - (1 - spring) * 5 + gone * 6,
      along([-0.24, 0.2, -0.1], s) * (1 - open * 0.7) + Math.sin(t * 0.85) * 0.04 - between * 0.3 - rush * 0.12)
  }
  bubbleMaterial.color.lerp(bubbleColour, calm ? 1 : Math.min(1, step * 5))
  boost *= Math.exp(-step * 1.8)
  for (const b of bubbles) {
    b.y = calm ? b.y : (b.y + step * b.rise * (1 + boost + Math.max(0, rush) * 5)) % 3.6
    const a = b.angle + s * 2.2 + Math.sin(t + b.phase) * 0.12
    b.mesh.position.set(Math.cos(a) * b.radius, b.y - 1.8 + Math.min(0, rush) * 0.5, Math.sin(a) * b.radius * 0.8)
  }
  pour.move(step, actors.children.find((actor) => !actor.userData.dying))
  hero.renderer.render(hero.scene, hero.camera)
}
function frame(time) {
  const step = Math.min(0.033, (time - last) / 1000 || 0.016)
  last = time
  drawHero(time, step)
  if (visible && !calm) requestAnimationFrame(frame)
  else running = false
}
function wake() {
  if (running) return
  running = true
  requestAnimationFrame(frame)
}

function say(headline, lines) {
  headline.setAttribute('aria-label', lines.join(' ') + '.')
  headline.replaceChildren(...lines.map((text, row) => {
    const line = document.createElement('span')
    line.className = 'line'
    line.setAttribute('aria-hidden', 'true')
    const letters = [...text].map((letter) => [letter, ''])
    if (row === lines.length - 1) letters.push(['.', 'dot'])
    letters.forEach(([letter, kind], i) => {
      const b = document.createElement('b')
      b.textContent = letter
      b.className = kind
      line.append(b)
      if (kind) play(b, [{ transform: 'translateY(-260%) scale(.7)' }, { transform: 'none', offset: 0.55 }, { transform: 'translateY(-38%)', offset: 0.74 }, { transform: 'none' }], { duration: 900, delay: 520, easing: 'ease-in-out' })
      else play(b, [{ transform: 'translateY(115%) rotate(14deg)' }, { transform: 'none' }], { duration: 720, delay: 90 + row * 110 + i * 24 })
    })
    return line
  }))
}

let cart = 0
function addToCart(drink, start) {
  cart++
  $('bag').setAttribute('aria-label', `Cart, ${cart} items`)
  $('said').textContent = `${drink.name} added to cart`
  const arrive = () => {
    $('count').textContent = cart
    play($('bag'), [{ transform: 'none' }, { transform: 'scale(1.35) rotate(-12deg)' }, { transform: 'scale(.92) rotate(7deg)' }, { transform: 'none' }], { duration: 480 })
  }
  if (calm) return arrive()
  const end = $('bag').getBoundingClientRect(), size = Math.min(300, start.width)
  const x = start.left + start.width / 2 - size / 2, y = start.top + start.height / 2 - size / 2
  const dx = end.left + end.width / 2 - size / 2, dy = end.top + end.height / 2 - size / 2
  const image = Object.assign(new Image(size, size), { src: drink.still, alt: '', className: 'fly' })
  document.body.append(image)
  const path = Array.from({ length: 13 }, (_, i) => {
    const k = i / 12
    return { transform: `translate(${mix(x, dx, k)}px,${mix(y, dy, k) - Math.sin(k * Math.PI) * 130}px) rotate(${k * 380}deg) scale(${mix(1, 0.1, k)})` }
  })
  image.animate(path, { duration: 780, easing: 'cubic-bezier(.45,0,.7,.6)' }).finished.finally(() => {
    image.remove()
    arrive()
  })
}

const small = stage(document.createElement('canvas'))
small.renderer.setSize(640, 640, false)
small.camera.position.set(0, 0.5, 5.6)
small.camera.lookAt(0, 0, 0)
let spinning = null
function stopSpin() {
  if (!spinning) return
  cancelAnimationFrame(spinning.id)
  small.scene.remove(spinning.model)
  freeCan(spinning.model)
  small.renderer.domElement.remove()
  spinning.image.style.visibility = ''
  spinning = null
}
function spinOnHover(card, drink) {
  card.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return
    stopSpin()
    const model = buildCan(drink), image = card.querySelector('img'), me = { card, model, image, inside: true, angle: 0, id: 0 }
    spinning = me
    small.scene.add(model)
    let before = performance.now()
    const turn = (now) => {
      const step = clamp((now - before) / 1000, 0.033)
      before = now
      const goal = Math.ceil(me.angle / TURN - 0.02) * TURN
      me.angle += me.inside ? step * 3 : Math.min(step * 9, Math.max(0, goal - me.angle))
      if (!me.inside && goal - me.angle < 0.01) return stopSpin()
      model.rotation.set(Math.sin(me.angle) * 0.1, -0.25 + me.angle, -0.12)
      small.renderer.render(small.scene, small.camera)
      me.id = requestAnimationFrame(turn)
    }
    turn(before)
    image.after(small.renderer.domElement)
    image.style.visibility = 'hidden'
  })
  card.addEventListener('pointerleave', () => {
    if (spinning?.card === card) spinning.inside = false
  })
}
const arriving = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting).forEach((e, i) => {
  arriving.unobserve(e.target)
  e.target.classList.remove('wait')
  play(e.target, [{ opacity: 0, transform: `translateY(170px) rotate(${i % 2 ? 7 : -7}deg) scale(.84)` }, { opacity: 1, transform: 'none' }], { duration: 950, delay: i * 110, easing: 'cubic-bezier(.2,1.25,.35,1)' })
}), { rootMargin: '0px 0px -8% 0px' })
for (const drink of DRINKS) {
  const model = buildCan(drink)
  model.rotation.set(0.1, -0.25, -0.12)
  small.scene.add(model)
  small.renderer.render(small.scene, small.camera)
  small.scene.remove(model)
  freeCan(model)
  drink.still = small.renderer.domElement.toDataURL()
  const card = $('card').content.cloneNode(true).firstElementChild, find = (query) => card.querySelector(query)
  card.style.setProperty('--p', drink.colour)
  find('img').src = drink.still
  find('h3').textContent = drink.name
  find('.fruit').textContent = drink.fruit
  find('.notes').textContent = drink.notes.join(', ')
  find('.price').textContent = drink.price
  find('.plus').setAttribute('aria-label', `Add ${drink.name} to cart`)
  find('.plus').addEventListener('click', () => addToCart(drink, find('.pic').getBoundingClientRect()))
  find('.what').setAttribute('aria-label', `Ingredients in ${drink.name}`)
  find('.what').addEventListener('click', () => showIngredients(drink))
  $('grid').append(card)
  if (calm) continue
  spinOnHover(card, drink)
  card.classList.add('wait')
  arriving.observe(card)
}

small.renderer.setSize(1200, 760, false)
small.camera.aspect = 1200 / 760
small.camera.position.set(0, 0.7, 7.4)
small.camera.lookAt(0, 0, 0)
small.camera.updateProjectionMatrix()
const together = DRINKS.map((drink, i) => {
  const model = buildCan(drink), side = i - 1.5
  model.position.set(side * 1.12, -Math.abs(side) * 0.1, i % 2 ? 0.45 : -0.25)
  model.rotation.set(0.08, -side * 0.14, -side * 0.11)
  small.scene.add(model)
  return model
})
small.renderer.render(small.scene, small.camera)
PACK.still = small.renderer.domElement.toDataURL()
for (const model of together) {
  small.scene.remove(model)
  freeCan(model)
}
small.renderer.setSize(640, 640, false)
small.camera.aspect = 1
small.camera.position.set(0, 0.5, 5.6)
small.camera.lookAt(0, 0, 0)
small.camera.updateProjectionMatrix()
$('packPic').src = PACK.still
$('packAdd').addEventListener('click', () => addToCart(PACK, $('packPic').getBoundingClientRect()))
$('grid').append($('pack'))
if (!calm) {
  $('pack').classList.add('wait')
  arriving.observe($('pack'))
}

let asked = null
function showIngredients(drink) {
  asked = drink
  $('panel').style.setProperty('--p', drink.colour)
  $('panelPic').src = drink.still
  $('panelName').textContent = drink.name
  $('recipe').textContent = drink.ingredients + '.'
  $('calories').textContent = drink.calories
  $('sugar').textContent = `${drink.sugar} g`
  $('panelJuice').textContent = `${drink.juice}%`
  $('panelAdd').firstElementChild.textContent = drink.price
  $('panel').showModal()
  glide?.stop()
}
$('panel').addEventListener('close', () => glide?.start())
$('panel').addEventListener('click', (e) => { if (e.target === $('panel')) $('panel').close() })
$('panelClose').addEventListener('click', () => $('panel').close())
$('panelAdd').addEventListener('click', () => {
  const from = $('panelPic').getBoundingClientRect()
  $('panel').close()
  addToCart(asked, from)
})
$('ask').addEventListener('click', () => showIngredients(current))

let current = null
function choose(fruit) {
  const p = DRINKS.find((drink) => drink.fruit === fruit), now = performance.now()
  current = p
  document.documentElement.style.setProperty('--c', p.colour)
  document.documentElement.style.setProperty('--on', p.darkText ? '#151316' : '#F8F1E2')
  $('switch').style.setProperty('--i', DRINKS.indexOf(p))
  document.querySelectorAll('#switch input').forEach((input) => { input.checked = input.value === fruit })
  say($('headline'), p.lines)
  $('drink').textContent = p.name
  $('text').textContent = p.text
  $('dockName').textContent = p.name
  $('dockPic').src = p.still
  document.querySelectorAll('.story .price, .dock .price').forEach((price) => { price.textContent = p.price })
  $('stock').textContent = p.stock < 5 ? `Only ${p.stock} left` : '330 ml'
  $('name').textContent = p.name
  $('fizz').textContent = p.fizz
  $('juice').textContent = `${p.juice}%`
  $('taste').textContent = `${p.notes[0]}, ${p.notes[1].toLowerCase()} and ${p.notes[2].toLowerCase()}.`
  const row = Array(6).fill(p.notes).flat()
  $('row1').textContent = row.join('. ') + '.'
  $('row2').textContent = [...row].reverse().join('. ') + '.'
  play($('about'), [{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 320 })
  play($('hero').querySelector('.buy'), [{ opacity: 0, transform: 'translateX(-40px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 50 })
  actors.children.forEach((actor) => { actor.userData.dying ||= now })
  const actor = new THREE.Group()
  const can = buildCan(p)
  actor.add(can)
  pour.start(p.fruit, p.colour, can)
  actor.scale.setScalar(0.0001)
  actor.userData = { born: now, dying: 0 }
  actors.add(actor)
  bubbleColour.set(p.colour).lerp(new THREE.Color('#FFFFFF'), 0.35)
  boost = 9
  wake()
}
document.querySelectorAll('#switch input').forEach((input) => input.addEventListener('change', () => choose(input.value)))
document.querySelectorAll('.add').forEach((button) => button.addEventListener('click', () => {
  if ($('story').getBoundingClientRect().bottom < innerHeight * 0.6) return addToCart(current, $('dockPic').getBoundingClientRect())
  const box = $('sticky').getBoundingClientRect(), side = Math.min(box.width, box.height) * 0.6, at = place(progress())
  addToCart(current, new DOMRect(box.left + box.width * (0.5 + at.x) - side / 2, box.top + box.height * (0.5 + at.y) - side / 2, side, side))
  boost = 5
}))
const facts = document.querySelector('.facts')
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return
  const parts = [facts.querySelector('h2'), ...facts.querySelectorAll('dl div'), facts.querySelector('button')]
  parts.forEach((part, i) => play(part, [{ opacity: 0, transform: 'translateX(140px)' }, { opacity: 1, transform: 'none' }], { duration: 850, delay: i * 85 }))
}, { threshold: 0.25 }).observe(facts)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  if (visible) wake()
}).observe($('story'))
const story = $('story')
story.addEventListener('pointerdown', (e) => {
  if (calm || e.button || e.target.closest('button,label,a,h1,h2,p,dl')) return
  Object.assign(drag, { on: true, x: e.clientX })
  story.classList.add('held')
})
addEventListener('pointermove', (e) => {
  aim.x = e.clientX / innerWidth - 0.5
  aim.y = e.clientY / innerHeight - 0.5
  if (!drag.on) return
  const move = (e.clientX - drag.x) * 0.011
  drag.angle += move
  drag.speed = mix(drag.speed, move * 60, 0.35)
  drag.x = e.clientX
})
for (const end of ['pointerup', 'pointercancel']) {
  addEventListener(end, () => {
    if (drag.on && Math.abs(drag.speed) > 5) boost = 5
    drag.on = false
    story.classList.remove('held')
  })
}
function onScroll() {
  $('bar').classList.toggle('solid', scrollY > 30)
  const foot = $('foot').getBoundingClientRect()
  // The buy bar takes over once the first "Add to cart" button has scrolled away, and steps aside for the mixed pack and footer, which it would cover.
  const docked = $('hero').querySelector('.main').getBoundingClientRect().bottom < 70 && $('pack').getBoundingClientRect().top > innerHeight - 20
  $('dock').classList.toggle('up', docked)
  $('dock').inert = !docked
  if (!calm && foot.top < innerHeight) $('big').style.transform = `translateX(${(1 - clamp((innerHeight - foot.top) / foot.height)) * 34}%)`
  if (calm && visible) wake()
}
addEventListener('scroll', onScroll, { passive: true })
addEventListener('resize', () => {
  layout()
  wake()
})
layout()
onScroll()
choose('Lemon')
