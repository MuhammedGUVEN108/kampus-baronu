import * as T from './vendor/three.module.js';

// ---- Blender piyonları (blender/piyonlar.py -> public/models/piyon-*.glb) ----
// Model gelene kadar (ya da hiç gelmezse) aşağıdaki prosedürel piyon görünür.
const MODEL_KEYS = new Set(['bus', 'train', 'treeStar', 'coffee', 'star', 'cap']);
const models = new Map();
let loader = null;
let modelVersion = 0; // her model değişiminde artar; çizimi tetikler
export function loadGLB(url) {
  loader ??= import('./vendor/addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader());
  return loader.then((l) => l.loadAsync(url)).then((g) => g.scene);
}
function loadModel(key) {
  if (!models.has(key)) models.set(key, loadGLB(`./models/piyon-${key}.glb`).catch(() => null));
  return models.get(key);
}
function swapInModel(group, key, color) {
  loadModel(key).then((src) => {
    if (!src || group.userData.disposed) return;
    const old = group.children.find((o) => o.isGroup);
    let shadow = false;
    group.traverse((o) => { if (o.isMesh && o.castShadow) shadow = true; });
    const model = src.clone(true);
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = shadow;
      o.userData.shared = true; // geometri ve malzeme tüm piyonlarda ortak, silinmez
      if (o.material.name === 'Oyuncu') {
        o.material = o.material.clone();
        o.material.color.set(color);
        o.userData.ownMaterial = true;
      }
    });
    const figure = new T.Group();
    if (old) figure.rotation.copy(old.rotation);
    figure.add(model);
    disposePiece(group, true);
    group.clear();
    group.add(figure);
    modelVersion++;
  });
}

const material = (color, roughness = .48, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const box = (x, y, z) => new T.BoxGeometry(x, y, z);
function part(group, geometry, finish, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, finish);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function sign(text) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 96 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b211e';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#ffd16b';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 51);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}

function vehicle(group, metro) {
  const length = metro ? 1.48 : 1.26;
  const shell = material(metro ? '#b9c6cd' : '#398ac2', .32, .15);
  const trim = material(metro ? '#2e5e91' : '#143d65');
  const glass = material('#233b4d', .18, .27);
  const rubber = material('#22252a', .88);
  const steel = material('#9faeb4', .29, .45);
  const headlight = material('#fff5c9');
  headlight.emissive.set('#a47c3e');
  headlight.emissiveIntensity = .45;
  part(group, box(length, .47, .47), shell, 0, .39);
  part(group, box(length + .01, .08, .49), trim, 0, .19);
  part(group, box(length * .91, .055, .41), shell, -.02, .65);
  part(group, box(.33, .05, .25), steel, -.16, .69);
  for (const side of [-1, 1]) {
    for (const x of [-.42, -.16, .09]) {
      part(group, box(.21, .16, .02), glass, x, .47, side * .24);
    }
    part(group, box(.22, .31, .025), trim, .38, .36, side * .242);
    for (const x of [.33, .43]) part(group, box(.075, .18, .026), glass, x, .42, side * .25);
    for (const x of [-length * .32, length * .32]) {
      const tire = part(group, new T.CylinderGeometry(.09, .09, .043, 16), rubber, x, .16, side * .21);
      tire.rotation.x = Math.PI / 2;
      const hub = part(group, new T.CylinderGeometry(.043, .043, .01, 12), steel, x, .16, side * .236);
      hub.rotation.x = Math.PI / 2;
    }
    part(group, box(.018, .056, .085), headlight, length / 2 + .006, .26, side * .147);
  }
  part(group, box(.018, .17, .38), glass, length / 2, .43);
  const route = part(group, new T.PlaneGeometry(.31, .105), sign(metro ? 'M1A' : '41AT'), length / 2 + .013, .563);
  route.rotation.y = Math.PI / 2;
}

function star(group, x, y, size) {
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? .45 : 1;
    const coords = [Math.cos(angle) * r * size, Math.sin(angle) * r * size];
    if (i === 0) shape.moveTo(...coords);
    else shape.lineTo(...coords);
  }
  shape.closePath();
  part(group, new T.ExtrudeGeometry(shape, {
    depth: size * .26, bevelEnabled: true, bevelSize: size * .065,
    bevelThickness: size * .055, bevelSegments: 2,
  }), material('#df9f35', .29, .57), x, y);
}

function tree(group) {
  part(group, new T.CylinderGeometry(.055, .078, .35, 10), material('#634229', .94), 0, .2);
  const finishes = ['#315956', '#41776a', '#608c7d', '#71968c'].map((c) => material(c, .94));
  for (let level = 0; level < 4; level++) {
    const cone = part(group, new T.ConeGeometry(.36 - level * .067, .43, 10), finishes[level], 0, .45 + level * .18);
    cone.rotation.y = level * .35;
    for (let i = 0; i < 4; i++) {
      const angle = i * 1.57 + level * .9;
      const radius = .31 - level * .055;
      part(group, new T.SphereGeometry(.039, 10, 8), material(['#edaa45', '#c83846', '#aacfdf', '#f2d479'][i], .27, .26),
        Math.cos(angle) * radius, .31 + level * .18, Math.sin(angle) * radius);
    }
  }
  star(group, 0, 1.26, .12);
}

function cup(group) {
  part(group, new T.CylinderGeometry(.31, .205, .76, 28), material('#d5bb90', .76), 0, .47);
  part(group, new T.CylinderGeometry(.28, .242, .29, 28), material('#443326', .82), 0, .45);
  part(group, new T.CylinderGeometry(.33, .33, .09, 28), material('#ede9df', .44), 0, .86);
  part(group, new T.CylinderGeometry(.26, .3, .055, 28), material('#d8d3c8', .46), 0, .93);
  part(group, box(.10, .015, .045), material('#221d19'), 0, .965, .14);
  part(group, new T.PlaneGeometry(.38, .145), sign('21co'), 0, .46, .275);
}

function createPiece(key, color) {
  const group = new T.Group();
  part(group, new T.CylinderGeometry(.5, .55, .10, 28), material(color, .33), 0, .055);
  const figure = new T.Group();
  figure.position.y = .05;
  figure.rotation.set(.24, key === 'bus' || key === 'train' ? -.58 : -.25, 0);
  group.add(figure);
  if (key === 'bus' || key === 'train') vehicle(figure, key === 'train');
  else if (key === 'treeStar') tree(figure);
  else if (key === 'coffee') cup(figure);
  else if (key === 'star') star(figure, 0, .51, .44);
  else {
    const cap = material('#263357', .59);
    part(figure, new T.CylinderGeometry(.23, .28, .26, 16), cap, 0, .25);
    part(figure, box(.69, .065, .69), cap, 0, .42).rotation.y = Math.PI / 4;
  }
  if (MODEL_KEYS.has(key)) swapInModel(group, key, color);
  return group;
}

function disposePiece(piece, keepAlive = false) {
  if (!keepAlive) piece.userData.disposed = true;
  piece.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.userData.shared) {
      if (obj.userData.ownMaterial) obj.material.dispose();
      return;
    }
    obj.geometry.dispose();
    obj.material.map?.dispose();
    obj.material.dispose();
  });
}

export function mountMiniatures(board) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return;
  }
  const table = board.parentElement;
  const canvas = renderer.domElement;
  canvas.className = 'miniatures-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  table.append(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 1, 0, -1, .1, 1200);
  camera.position.z = 400;
  scene.add(new T.HemisphereLight('#e1edff', '#a17a54', 1.8));
  const key = new T.DirectionalLight('#fff1d6', 3.7);
  key.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight('#b8d9ff', 1.5);
  rim.position.set(2, 3, -3);
  scene.add(key, rim);

  const pieces = new Map();
  const pawns = board.querySelector('.pawns');
  let width = 0;
  let height = 0;
  let active = true;
  let frameId;
  let seenVersion = modelVersion;
  function cleanUp() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frameId);
    board.classList.remove('webgl-pawns');
    canvas.remove();
    for (const piece of pieces.values()) disposePiece(piece);
    pieces.clear();
    renderer.dispose();
  }
  canvas.addEventListener('webglcontextlost', cleanUp, { once: true });

  function draw() {
    if (!board.isConnected) return cleanUp();
    frameId = requestAnimationFrame(draw);
    if (document.hidden) return;
    const bounds = table.getBoundingClientRect();
    const w = Math.round(bounds.width);
    const h = Math.round(bounds.height);
    if (!w || !h) return;
    let dirty = seenVersion !== modelVersion;
    seenVersion = modelVersion;
    if (width !== w || height !== h) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.right = w;
      camera.bottom = -h;
      camera.updateProjectionMatrix();
      dirty = true;
    }
    for (const [anchor, piece] of pieces) {
      if (anchor.parentElement === pawns) continue;
      scene.remove(piece);
      disposePiece(piece);
      pieces.delete(anchor);
      dirty = true;
    }

    const size = Math.max(19, board.offsetWidth * .042);
    for (const anchor of pawns.children) {
      const { x, y } = anchor.getBoundingClientRect();
      const hop = anchor.querySelector('.pawn-body').getBoundingClientRect().bottom;
      let piece = pieces.get(anchor);
      if (!piece) {
        piece = createPiece(anchor.dataset.piece, anchor.dataset.color);
        pieces.set(anchor, piece);
        scene.add(piece);
        piece.position.x = NaN;
      }
      const dx = x - bounds.left;
      const dy = bounds.top - (Number.isFinite(hop) ? hop : y);
      if (piece.position.x !== dx || piece.position.y !== dy || piece.scale.x !== size) {
        piece.position.set(dx, dy, (y - bounds.top) * .12);
        piece.scale.setScalar(size);
        dirty = true;
      }
    }
    if (dirty) {
      renderer.render(scene, camera);
      board.classList.add('webgl-pawns');
    }
  }
  frameId = requestAnimationFrame(draw);
}

// Kampüs sahnesi aynı piyon modellerini kullanır.
export { createPiece, disposePiece };
