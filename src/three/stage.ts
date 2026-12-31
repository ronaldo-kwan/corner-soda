import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type Stage = { renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, stop(): void }

/** A canvas with lights and a camera, or null when the browser can't show 3D. */
export function createStage(canvas: HTMLCanvasElement, keepPicture = false): Stage | null {
  let renderer: THREE.WebGLRenderer
  try {
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: keepPicture })) return null
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: keepPicture })
  } catch {
    return null
  }
  renderer.toneMapping = THREE.NeutralToneMapping
  const scene = new THREE.Scene(), light = new THREE.PMREMGenerator(renderer), room = light.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = room.texture
  scene.environmentIntensity = 0.62
  const key = new THREE.DirectionalLight('#FFF4E6', 2.2), rim = new THREE.DirectionalLight('#FFFFFF', 1.3)
  key.position.set(-3, 5, 5)
  rim.position.set(4, 2, -3)
  scene.add(key, rim)
  return {
    renderer, scene, camera: new THREE.PerspectiveCamera(28, 1, 0.1, 50),
    stop() {
      room.dispose()
      light.dispose()
      renderer.dispose()
    }
  }
}
