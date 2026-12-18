// Камера нерухома, поки не натиснуто «Продовжити».
// Етап 1: вибираємо продукти на столі праворуч.
// Етап 2: камера залітає в прохід ліворуч і повертається до кухні.

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const MODEL_DIR = '/models/Models/GLTF format/'

function showError(message) {
  const el = document.querySelector('#load-status')
  if (!el) return
  el.hidden = false
  el.textContent = message
}

function setDiagnostic(text) {
  const el = document.querySelector('#load-status')
  if (!el) return
  el.hidden = false
  el.textContent = text
}

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xf3e7d3)

// Звичайна камера: дивиться прямо на кімнату, без ізометрії.
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(0, 1.7, 6)
const lookTarget = new THREE.Vector3(0, 1.7, 0)
camera.lookAt(lookTarget)

let renderer
try {
  renderer = new THREE.WebGLRenderer({ antialias: true })
} catch (error) {
  showError(`WebGL не працює: ${error.message}`)
  throw error
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
document.querySelector('#scene').appendChild(renderer.domElement)

scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c4a5, 1.1))
const sun = new THREE.DirectionalLight(0xffffff, 1.3)
sun.position.set(4, 8, 5)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
scene.add(sun)

// ---------- кімната ----------
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0xd9c4a5 }),
)
floor.rotation.x = -Math.PI / 2
floor.receiveShadow = true
scene.add(floor)

const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xf0e2cd })

// Кут із двох простих стін ("півквадрата") — без моделей.
function boxWall(w, h, d, x, y, z) {
  const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMaterial)
  part.position.set(x, y, z)
  part.receiveShadow = true
  scene.add(part)
}

// Горизонтальна стіна ззаду (на екрані — нижня лінія), z = -4.
boxWall(14, 3, 0.2, -2, 1.5, -4)

// Вертикальна стіна зліва (на екрані — ліва лінія), x = -3.
// У ній проєм: z від -3.5 до -1.5 (туди залітає камера).
boxWall(0.2, 3, 4.5, -3, 1.5, 0.75)  // частина спереду прою
boxWall(0.2, 3, 0.5, -3, 1.5, -3.75) // частина за проєм
boxWall(0.2, 0.5, 2, -3, 2.75, -2.5) // перемичка над проєм

// ---------- моделі Kenney ----------
const loader = new GLTFLoader()

function loadModel(name, x, y, z, scale = 2, rotationY = 0) {
  loader.load(
    encodeURI(`${MODEL_DIR}${name}.glb`),
    (gltf) => {
      const object = gltf.scene
      object.position.set(x, y, z)
      object.scale.setScalar(scale)
      object.rotation.y = rotationY
      object.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })
      scene.add(object)
    },
    undefined,
    () => showError(`Не вдалося завантажити модель ${name}`),
  )
}

// Зона вибору (перед стіною).
// NEWFridge.glb: реальний розмір ~2.4 × 4.2 × 2.1, тому масштаб 0.5 → ~2 м.
let fridgeDoor = null
let fridgeObject = null
let doorTarget = 0
let doorOpen = false

loader.load(
  '/models/NEWFridge.glb',
  (gltf) => {
    const object = gltf.scene
    object.position.set(-0.1, 0, 1.6)
    object.scale.setScalar(0.5)
    // Фасад моделі вже дивиться в +Z (тут стоїть камера) — поворот не потрібен.
    object.rotation.y = 0
    object.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
      if (child.name && child.name.toLowerCase().includes('door')) fridgeDoor = child
    })
    // Якщо назва не збіглася — беремо останню меш-частину як дверцята.
    if (!fridgeDoor) {
      const meshes = []
      object.traverse((child) => { if (child.isMesh) meshes.push(child) })
      fridgeDoor = meshes[meshes.length - 1] || null
    }
    scene.add(object)
    fridgeObject = object
    setDiagnostic(
      `NEWFridge завантажено. Дверцята: ${fridgeDoor ? fridgeDoor.name : 'НЕ ЗНАЙДЕНО'}`,
    )
  },
  undefined,
  () => showError('Не вдалося завантажити NEWFridge.glb'),
)

loadModel('table', 0.75, 0, 2, 3)

// Кухня за лівою стіною
loadModel('kitchenCabinet', -5.5, 0, -1, 2)
loadModel('kitchenSink', -5.5, 0, 0, 2)
loadModel('kitchenStove', -5.5, 0, 1, 2)
loadModel('hoodLarge', -5.5, 1.05, 0.7, 2)
loadModel('kitchenFridgeLarge', -5.5, 0, 2.5, 2)
loadModel('kitchenBar', -7, 0, -1, 2)
loadModel('table', -7, 0, 1, 2)
loadModel('chair', -6.4, 0, 0, 1.6)

// ---------- продукти ----------
// Одне слово вирішує, де вони лежать: 'table' або 'fridge'.
const PRODUCT_PLACEMENT = 'table'

const PLACES = {
  // На столі (стіл зараз присунутий до холодильника, x = 0.75).
  table: {
    y: 1.15,
    points: [
      [1.0, 1.3], [1.5, 1.3], [2.0, 1.3],
      [1.0, 1.75], [1.5, 1.75], [2.0, 1.75],
    ],
  },
  // Усередині нового холодильника (x = -1.0, масштаб 0.5).
  fridge: {
    y: 1.0,
    points: [
      [-1.3, 1.7], [-1.0, 1.7], [-0.7, 1.7],
      [-1.3, 2.0], [-1.0, 2.0], [-0.7, 2.0],
    ],
  },
}

// Справжні моделі їжі з папки "Models/GLB format".
// scale підібраний так, щоб кожен продукт був ~0.3 одиниці.
const FOOD_DIR = '/models/FoodPack/'

// Моделі з LowPolyFoodPack розраховані на спеціальний shader-атлас,
// який не працює як звичайна текстура. Тому даємо кожному products
// простий яскравий колір — так його добре видно.
const PRODUCTS = [
  { id: 'tomato', name: 'Томат', model: 'tomato', scale: 3, color: 0xe5392b },
  { id: 'chicken', name: 'Куриця', model: 'chickenBreast', scale: 1.5, color: 0xf0c090 },
  { id: 'egg', name: 'Яйце', model: 'eggBase', scale: 4, color: 0xfff4d6 },
  { id: 'mushroom', name: 'Гриби', model: 'mushroom01', scale: 4, color: 0x9b7653 },
  { id: 'potato', name: 'Картопля', model: 'potato', scale: 2.3, color: 0xb98a52 },
  { id: 'onion', name: 'Цибуля', model: 'onionYellow', scale: 5, color: 0xc9a227 },
]

const productMeshes = []
const productObjects = new Map()
const place = PLACES[PRODUCT_PLACEMENT]

PRODUCTS.forEach((product, index) => {
  const [px, pz] = place.points[index]
  loader.load(
    encodeURI(`${FOOD_DIR}${product.model}.glb`),
    (gltf) => {
      const object = gltf.scene
      object.scale.setScalar(product.scale)
      object.position.set(px, place.y, pz)
      object.userData.product = product
      object.traverse((child) => {
        if (child.isMesh) {
          child.material = new THREE.MeshStandardMaterial({
            color: product.color,
            roughness: 0.65,
            side: THREE.DoubleSide,
          })
          child.castShadow = true
          child.receiveShadow = true
          child.userData.product = product
        }
      })
      productMeshes.push(object)
      productObjects.set(product.id, object)
      scene.add(object)
    },
    undefined,
    () => showError(`Не вдалося завантажити ${product.model}.glb`),
  )
})

const selected = new Set()
const continueBtn = document.querySelector('#continue-btn')
const doorTestBtn = document.querySelector('#door-test')

doorTestBtn.addEventListener('click', () => {
  doorOpen = !doorOpen
  doorTarget = doorOpen ? 1.5 : 0
  setDiagnostic(
    `ТЕСТ: відчинено=${doorOpen}, ціль=${doorTarget}, дверцята=${fridgeDoor ? fridgeDoor.name : 'нема'}, кут=${fridgeDoor ? fridgeDoor.rotation.y.toFixed(2) : '-'}`,
  )
})

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let down = null

renderer.domElement.addEventListener('pointerdown', (event) => {
  down = { x: event.clientX, y: event.clientY }

  // Клік по холодильнику — відчиняє/зачиняє дверцята й лишає їх у такому стані.
  if (!fridgeObject || flight) return
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointer, camera)
  if (raycaster.intersectObject(fridgeObject, true).length > 0) {
    doorOpen = !doorOpen
    doorTarget = doorOpen ? 1.5 : 0
  }
})
renderer.domElement.addEventListener('pointerup', (event) => {
  if (!down || flight) return
  const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y)
  down = null
  if (moved > 6) return

  const rect = renderer.domElement.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointer, camera)
  const hits = raycaster.intersectObjects(productMeshes, true)
  if (!hits.length || !hits[0].object.userData.product) return

  const product = hits[0].object.userData.product
  const id = product.id
  const object = productObjects.get(id)
  if (!object) return

  if (selected.has(id)) selected.delete(id)
  else selected.add(id)

  const active = selected.has(id)
  object.traverse((child) => {
    if (child.isMesh) child.material.emissive.setHex(active ? 0x555555 : 0x000000)
  })
  object.scale.setScalar(active ? product.scale * 1.25 : product.scale)
  continueBtn.hidden = selected.size === 0
})

// Наведення на холодильник — дверцята плавно відчиняються.
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!fridgeObject || flight) return
  const rect = renderer.domElement.getBoundingClientRect()
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointer, camera)
  const hovering = raycaster.intersectObject(fridgeObject, true).length > 0
  doorTarget = hovering || doorOpen ? 1.5 : 0
  renderer.domElement.style.cursor = hovering ? 'pointer' : 'default'
  setDiagnostic(
    `Наведення: ${hovering ? 'так' : 'ні'} | дверцята: ${fridgeDoor ? fridgeDoor.name : 'нема'} | кут: ${fridgeDoor ? fridgeDoor.rotation.y.toFixed(2) : '-'}`,
  )
})

// ---------- політ камери ----------
let flight = null

function startFlight() {
  // Спочатку підлітаємо до проходу, потім залітаємо в кухню.
  const p1 = new THREE.Vector3(-2.5, 1.7, 1.5)
  const t1 = new THREE.Vector3(-3, 1.5, -2.5)
  const p2 = new THREE.Vector3(-4.5, 1.6, -2.5)
  const t2 = new THREE.Vector3(-6.5, 1.3, -1)

  flight = {
    index: 0,
    segments: [
      { fromP: camera.position.clone(), toP: p1, fromT: lookTarget.clone(), toT: t1, t: 0, frames: 90 },
      { fromP: p1, toP: p2, fromT: t1, toT: t2, t: 0, frames: 110 },
    ],
  }
  continueBtn.hidden = true
}

continueBtn.addEventListener('click', startFlight)

function updateFlight() {
  if (!flight) return
  const segment = flight.segments[flight.index]
  segment.t += 1 / segment.frames
  const raw = Math.min(segment.t, 1)
  const k = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2

  camera.position.lerpVectors(segment.fromP, segment.toP, k)
  lookTarget.lerpVectors(segment.fromT, segment.toT, k)
  camera.lookAt(lookTarget)

  if (raw >= 1) {
    flight.index += 1
    if (flight.index >= flight.segments.length) flight = null
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

function animate() {
  requestAnimationFrame(animate)
  updateFlight()

  // Саме тут кут дверцят наближається до цілі — без цього вони не відчиняються.
  if (fridgeDoor) {
    fridgeDoor.rotation.y += (doorTarget - fridgeDoor.rotation.y) * 0.1
  }

  renderer.render(scene, camera)
}
animate()
