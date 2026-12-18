// Vue 3D en perspective du logo LAGUINEDJE : extrusion réelle des tracés vectoriels (paths.json).
// Paramètres d'URL : variant=clair|sombre, wall=none|clair|sombre, w, h, ry, rx (radians)
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
RectAreaLightUniformsLib.init();

const q = new URLSearchParams(location.search);
const VARIANT = q.get('variant') || 'clair';
const WALL = q.get('wall') || 'none';
const W = +(q.get('w') || 2400), H = +(q.get('h') || 2800);
const RY = +(q.get('ry') || -0.42), RX = +(q.get('rx') || -0.07);

const COUL = {
  clair:  { lb: '#3AB6FF', nv: '#031C69', fish: '#060606', text: '#3AB6FF' },
  sombre: { lb: '#3AB6FF', nv: '#031C69', fish: '#F3F6FA', text: '#F3F6FA' },
}[VARIANT];
// épaisseur (unités du logo ; le logo mesure 1000 × 1320) : le poisson ressort davantage
const DEPTH = { lb: 20, nv: 20, fish: 30, text: 18 };
const BEVEL = { lb: 2.2, nv: 2.2, fish: 3.2, text: 1.6 };

const P = await (await fetch('../paths.json')).json();

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

// ---------- géométrie ----------
const CX = 264 + 500, CY = 120 + 660;     // centre du cadre du logo (coordonnées SVG)
const logo = new THREE.Group();
const loader = new SVGLoader();

function material(hex, part) {
  const c = new THREE.Color(hex);
  const dark = c.getHSL({}).l < 0.08;
  const white = c.getHSL({}).l > 0.9;
  const m = new THREE.MeshPhysicalMaterial({
    color: part === 'side' ? c.clone().multiplyScalar(dark ? 1 : white ? 0.82 : 0.62) : c,
    roughness: dark ? 0.22 : 0.3,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: dark ? 0.06 : 0.1,
    envMapIntensity: dark ? 1.6 : 0.8,
  });
  return m;
}

for (const key of ['lb', 'nv', 'fish', 'text']) {
  // repère SVG (y vers le bas) -> repère 3D (y vers le haut), centré sur le cadre du logo
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path transform="translate(${-CX} ${CY}) scale(1 -1)" fill-rule="evenodd" d="${P[key]}"/></svg>`;
  const data = loader.parse(svg);
  const shapes = [];
  for (const p of data.paths) shapes.push(...SVGLoader.createShapes(p));
  const bs = BEVEL[key];
  let geo = new THREE.ExtrudeGeometry(shapes, {
    depth: DEPTH[key] - 2 * bs, curveSegments: 10,
    bevelEnabled: true, bevelThickness: bs * 1.2, bevelSize: bs, bevelOffset: -bs, bevelSegments: 5,
  });
  // normales lissées (flancs courbes sans facettes)
  geo.deleteAttribute('normal'); geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-3);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, [material(COUL[key], 'face'), material(COUL[key], 'side')]);
  mesh.castShadow = true; mesh.receiveShadow = true;
  logo.add(mesh);
}

// ---------- mur (support) : invisible (ombre seule) ou coloré ----------
const wallGeo = new THREE.PlaneGeometry(6000, 6000);
let wallMat;
if (WALL === 'none') wallMat = new THREE.ShadowMaterial({ opacity: 0.32 });
else wallMat = new THREE.MeshStandardMaterial({ color: WALL === 'clair' ? '#DCE2EA' : '#0B1430', roughness: 0.95, metalness: 0, envMapIntensity: 0.3 });
const wall = new THREE.Mesh(wallGeo, wallMat);
wall.position.z = -26;               // le logo est fixé à 26 unités du mur (entretoises)
wall.receiveShadow = true;
const rig = new THREE.Group();
rig.add(logo); rig.add(wall);
rig.rotation.set(RX, RY, 0);
scene.add(rig);

// ---------- lumières ----------
const key = new THREE.DirectionalLight(0xffffff, WALL === 'sombre' ? 2.4 : 1.9);
key.position.set(-1100, 1500, 1900);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
Object.assign(key.shadow.camera, { left: -1100, right: 1100, top: 1100, bottom: -1100, near: 100, far: 6000 });
key.shadow.radius = 10; key.shadow.blurSamples = 25; key.shadow.bias = -0.0002;
scene.add(key);
const rim = new THREE.DirectionalLight(0x9fd8ff, 0.9);
rim.position.set(1400, -600, 900);
scene.add(rim);
scene.add(new THREE.AmbientLight(0xffffff, WALL === 'sombre' ? 0.25 : 0.15));
// boîte à lumière (reflet doux sur les faces brillantes, surtout le noir)
const soft = new THREE.RectAreaLight(0xffffff, 1.1, 1400, 1000);
soft.position.set(-2100, 650, 1800); soft.lookAt(0, 0, 0);
scene.add(soft);

// ---------- caméra ----------
const camera = new THREE.PerspectiveCamera(26, W / H, 10, 20000);
camera.position.set(0, 0, 3400);
camera.lookAt(0, 0, 0);
// cadrage : on ajuste la distance pour que le logo occupe ~86 % du cadre
const box = new THREE.Box3().setFromObject(logo);
rig.updateMatrixWorld(true);
const pts = [];
logo.traverse(o => { if (o.isMesh) { const g = o.geometry; g.computeBoundingBox(); const b = g.boundingBox;
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld)); } });
for (let it = 0; it < 30; it++) {
  camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  let mx = 0, my = 0, sx = 0, sy = 0;
  const ndc = pts.map(p => p.clone().project(camera));
  const minx = Math.min(...ndc.map(p => p.x)), maxx = Math.max(...ndc.map(p => p.x));
  const miny = Math.min(...ndc.map(p => p.y)), maxy = Math.max(...ndc.map(p => p.y));
  const ext = Math.max((maxx - minx) / 2, (maxy - miny) / 2);
  // recentrage
  const cxn = (minx + maxx) / 2, cyn = (miny + maxy) / 2;
  camera.position.z *= ext / 0.86;
  const dist = camera.position.z;
  const vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
  camera.position.x += cxn * vh * camera.aspect / 2 * 0.9;
  camera.position.y += cyn * vh / 2 * 0.9;
  camera.lookAt(camera.position.x, camera.position.y, 0);
}

renderer.render(scene, camera);
window.__done = true;
