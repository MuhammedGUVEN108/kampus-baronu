// =====================================================================
//  Yıldızpoly — 3B Davutpaşa kampüsü (stilize yorum)
//  Oyun kuralı içermez: tahtanın 40 karesi kampüsün yürüyüş aksıdır,
//  durum (sahiplik, ev, ipotek, piyon yeri) istemciden okunur.
// =====================================================================
import { garden as createPark } from './garden.mjs';
import * as T from './vendor/three.module.js';
import { createPiece, disposePiece, loadGLB } from './miniatures.mjs';

const FR = 0.42;                 // DOM tahtasındaki 1fr = 0.42 birim
const TOTAL = 99.8;              // 13 + 9 × 8.2 + 13
const HALF = TOTAL * FR / 2;     // halkanın dış yarı genişliği
const SIDE = 8.2 * FR;           // kenar karesinin halka boyunca genişliği
const DEEP = 13 * FR;            // karenin derinliği (köşe karesi kenarı)
const INNER = HALF - DEEP;       // halkanın iç kenarı
const SLAB = 0.22;               // kare taşının kalınlığı
const WALK = 1.7;                // kare ile bina arasındaki kaldırım
const ROAD = 30.4;               // ring yolunun yarı genişliği
const FONT = '"Manrope", "Segoe UI", system-ui, sans-serif';
const DISPLAY = '"Bricolage Grotesque", "Manrope", "Segoe UI", system-ui, sans-serif';
const DOCK = 110;                // masaüstünde eylem çubuğunun kapladığı alt şerit (px)
const SLOTS = [[0, 0], [-2.2, -1.8], [2.2, 1.8], [-2.2, 1.8], [2.2, -1.8], [0, 2.8]];

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const upper = (s) => s.toLocaleUpperCase('tr');
const ease = (k) => 1 - Math.pow(1 - k, 3);

// ---------------- tahta geometrisi (client.js cellPos ile aynı) ----------------
function cellPos(i) {
  if (i <= 10) return [11, 11 - i];
  if (i <= 20) return [11 - (i - 10), 1];
  if (i <= 30) return [1, 1 + (i - 20)];
  return [1 + (i - 30), 11];
}
const axis = (k) => (k === 1 ? 6.5 : k === 11 ? TOTAL - 6.5 : 13 + (k - 2) * 8.2 + 4.1);
function tileFrame(i) {
  const [r, c] = cellPos(i);
  const pos = V((axis(c) - TOTAL / 2) * FR, 0, (axis(r) - TOTAL / 2) * FR);
  const corner = i % 10 === 0;
  let inward;
  if (corner) inward = V(-Math.sign(pos.x), 0, -Math.sign(pos.z)).normalize();
  else inward = i < 10 ? V(0, 0, -1) : i < 20 ? V(1, 0, 0) : i < 30 ? V(0, 0, 1) : V(-1, 0, 0);
  const seg = Math.floor((i % 40) / 10);
  const travel = [V(-1, 0, 0), V(0, 0, -1), V(1, 0, 0), V(0, 0, 1)][seg];
  const rot = corner ? 0 : Math.atan2(-inward.x, -inward.z);
  return { i, pos, inward, travel, corner, rot, w: corner ? DEEP : SIDE, d: DEEP };
}

// ---------------- doku yardımcıları ----------------
function canvasTex(w, h, draw, repeat) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.redraw = () => { ctx.clearRect(0, 0, w, h); draw(ctx, w, h); tex.needsUpdate = true; };
  return tex;
}
function wrapLines(ctx, text, max) {
  const words = text.split(/\s+/), lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (ctx.measureText(next).width > max && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function fitText(ctx, text, max, size, weight = 800, family = FONT, maxLines = 3) {
  let lines;
  for (let s = size; s >= 14; s -= 2) {
    ctx.font = `${weight} ${s}px ${family}`;
    lines = wrapLines(ctx, text, max);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= max)) return { lines, size: s };
  }
  return { lines, size: 14 };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

const windowTex = {
  rect: canvasTex(64, 64, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 64);
    const g = c.createLinearGradient(0, 10, 0, 50);
    g.addColorStop(0, '#5f86a6'); g.addColorStop(1, '#243848');
    c.fillStyle = g; c.fillRect(12, 12, 40, 36);
    c.fillStyle = '#e9e4d8'; c.fillRect(31, 12, 2, 36); c.fillRect(12, 46, 40, 4);
  }, true),
  arch: canvasTex(64, 64, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#3b4652';
    c.beginPath(); c.moveTo(18, 54); c.lineTo(18, 26); c.arc(32, 26, 14, Math.PI, 0); c.lineTo(46, 54); c.closePath(); c.fill();
    c.strokeStyle = '#cdbf9f'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#d9ccad'; c.fillRect(14, 54, 36, 4);
  }, true),
  glass: canvasTex(64, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 64, 64);
    g.addColorStop(0, '#bfe3f5'); g.addColorStop(.55, '#5f9cc4'); g.addColorStop(1, '#2f5f86');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#e7f1f6'; c.fillRect(0, 0, 64, 3); c.fillRect(0, 0, 3, 64);
  }, true),
};

// ---------------- malzeme ve parça yardımcıları ----------------
const matCache = new Map();
function mat(color, rough = 0.82, metal = 0, extra) {
  const key = color + rough + metal + (extra ? extra.key : '');
  if (!matCache.has(key)) {
    const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (extra) Object.assign(m, extra.props);
    matCache.set(key, m);
  }
  return matCache.get(key);
}
const wallMat = (color, kind = 'rect') => mat(color, 0.86, 0, { key: 'w' + kind, props: { map: windowTex[kind] } });
function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
const blk = (parent, w, h, d, material, x = 0, y = 0, z = 0) => add(parent, new T.BoxGeometry(w, h, d), material, x, y + h / 2, z);
function roundedBox(w,h,d,r,steps=8){
    const g=new T.BoxGeometry(w,h,d,steps,steps,steps), p=g.attributes.position,n=g.attributes.normal;
    const v=V(),inner=V(),limit=V(w/2-r,h/2-r,d/2-r),lo=limit.clone().negate();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);inner.copy(v).clamp(lo,limit);
      v.sub(inner).normalize();n.setXYZ(i,v.x,v.y,v.z);
      inner.addScaledVector(v,r);p.setXYZ(i,inner.x,inner.y,inner.z);
    }
    return g;
  }
function facade(parent, w, h, d, wall, roof, x = 0, y = 0, z = 0, kind = 'rect', floor = 1.15, bay = 0.95) {
  const geo = roundedBox(w,h,d,Math.min(.09,w/4,h/4,d/4),4);
  const uv = geo.attributes.uv;
  for (let face = 0; face < 6; face++) {
    if (face === 2 || face === 3) continue;
    const su = (face < 2 ? d : w) / bay, sv = h / floor;
    for (let k = 0; k < uv.count/6; k++) { const n = face * (uv.count/6) + k; uv.setXY(n, uv.getX(n) * su, uv.getY(n) * sv); }
  }
  const wm = wallMat(wall, kind), rm = mat(roof, 0.9);
  return add(parent, geo, [wm, wm, rm, rm, wm, wm], x, y + h / 2, z);
}
const signCache = new Map();
function signMat(text, bg = '#1b211e', fg = '#ffd16b', w = 512, h = 128) {
  const key = [text, bg, fg, w, h].join('|');
  if (!signCache.has(key)) {
    const tex = canvasTex(w, h, (c) => {
      c.fillStyle = bg; roundRect(c, 0, 0, w, h, h * 0.18); c.fill();
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      const { lines, size } = fitText(c, text, w * 0.9, h * 0.62, 800, DISPLAY, 1);
      c.font = `800 ${size}px ${DISPLAY}`;
      c.fillText(lines[0], w / 2, h / 2 + size * 0.05);
    });
    signCache.set(key, new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
  }
  return signCache.get(key);
}
function sign(parent, text, width, x, y, z, bg, fg, ry = 0) {
  const mesh = add(parent, new T.PlaneGeometry(width, width / 4), signMat(text, bg, fg), x, y, z);
  mesh.rotation.y = ry;
  return mesh;
}
function cone(parent, r, h, seg, material, x, y, z, ry = 0) {
  const m = add(parent, new T.ConeGeometry(r, h, seg), material, x, y + h / 2, z);
  m.rotation.y = ry;
  return m;
}
function cyl(parent, rt, rb, h, seg, material, x, y, z) {
  return add(parent, new T.CylinderGeometry(rt, rb, h, seg), material, x, y + h / 2, z);
}
function dome(parent, r, material, x, y, z) {
  return add(parent, new T.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), material, x, y, z);
}
function gable(parent, w, h, d, material, x, y, z) {
  const shape = new T.Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  return add(parent, geo, material, x, y, z);
}
function umbrella(parent, color, x, z) {
  cyl(parent, 0.03, 0.03, 1.1, 6, mat('#8a8f94', 0.4, 0.5), x, 0, z);
  cone(parent, 0.62, 0.32, 8, mat(color, 0.7), x, 1.0, z);
  cyl(parent, 0.28, 0.28, 0.05, 10, mat('#efe8da'), x, 0.5, z);
}

// ---------------- binalar: ön yüz +z (halkaya bakar), arkaya doğru -z ----------------
const PALETTE = {
  stone: '#e4dccb', brick: '#b5654a', cream: '#efe4cc', concrete: '#c9c6bf', slate: '#5d6470',
  roof: '#6f7378', lead: '#7f8a93', wood: '#8a5a3a',
};
function dorm(g, sq, accent) {
  facade(g, 3.0, 6.2, 3.6, PALETTE.cream, PALETTE.roof, 0, 0, -1.9);
  blk(g, 3.06, 0.35, 3.66, mat(accent, 0.7), 0, 6.2, -1.9);
  blk(g, 1.2, 0.08, 0.9, mat('#5b6168'), 0, 1.35, 0.35);
  blk(g, 0.9, 1.2, 0.06, mat('#33414d', 0.3), 0, 0, 0.01);
  sign(g, upper(sq.short), 2.4, 0, 1.75, 0.02, accent, '#ffffff');
  blk(g, 0.8, 0.6, 0.8, mat(PALETTE.concrete), 0.6, 6.55, -2.4);
}
function faculty(g, sq, accent, wall = PALETTE.stone, h = 4.6) {
  facade(g, 3.1, h, 4.2, wall, PALETTE.roof, 0, 0, -2.2);
  blk(g, 3.16, 0.4, 4.26, mat(accent, 0.65), 0, h, -2.2);
  blk(g, 1.6, 1.4, 0.7, mat('#e9e6df'), 0, 0, 0.25);
  blk(g, 1.0, 1.1, 0.05, mat('#2c3a46', 0.25, 0.2), 0, 0, 0.61);
  sign(g, upper(sq.short), 2.9, 0, h - 0.55, 0.03, '#ffffff', '#1d2733');
}
function artFaculty(g, sq, accent) {
  facade(g, 3.0, 4.2, 3.8, '#f4f1ea', PALETTE.roof, 0, 0, -2, 'glass', 1.05, 0.8);
  for (let k = 0; k < 5; k++) blk(g, 0.14, 4.4, 0.3, mat(['#5bb8dc', '#f2b134', '#e4572e', '#76b041', '#5bb8dc'][k], 0.6), -1.2 + k * 0.6, 0, 0.0);
  sign(g, upper(sq.short), 2.8, 0, 4.55, 0.1, '#ffffff', '#1d2733');
}
function cafe21co(g, sq) {
  blk(g, 2.6, 2.2, 2.4, mat('#5b3b2b', 0.8), 0, 0, -1.6);
  blk(g, 2.0, 1.2, 0.06, mat('#d9b98a', 0.4), 0, 0.3, -0.39);
  blk(g, 2.9, 0.18, 1.3, mat('#2f241d'), 0, 2.2, -0.75);
  sign(g, sq.name, 2.2, 0, 2.65, -0.38, '#2b1d15', '#ffe2b8');
  umbrella(g, '#e9dcc4', -0.9, 0.9); umbrella(g, '#c84b31', 0.9, 0.9);
}
function bigHouse(g, sq, accent) {
  facade(g, 2.8, 2.6, 3.0, '#f2e6cf', PALETTE.roof, 0, 0, -1.6, 'rect', 1.3, 0.9);
  gable(g, 3.1, 1.4, 3.2, mat('#a5432f', 0.8), 0, 2.6, -1.6);
  sign(g, upper(sq.short), 2.0, 0, 2.25, 0.0, accent, '#ffffff');
  umbrella(g, '#f3d36b', 0, 0.95);
}
function hokka(g, sq, accent) {
  blk(g, 2.6, 2.3, 2.2, mat('#f0ebe1'), 0, 0, -1.5);
  for (let k = 0; k < 6; k++) blk(g, 0.45, 0.08, 0.9, mat(k % 2 ? '#ffffff' : accent, 0.7), -1.12 + k * 0.45, 2.0, -0.1);
  blk(g, 1.8, 1.2, 0.05, mat('#2c3a46', 0.25, 0.2), 0, 0.35, -0.39);
  sign(g, upper(sq.short), 1.8, 0, 2.6, -0.38, accent, '#ffffff');
}
// Yemekhane: docs/kampus-referanslari — dikdörtgen kütle, kırmızı cephe, koyu kırmızı çatı
// (Codex tarifi; görsel doğrulanmadı, çatı eğimi ve pencere ritmi tahmini)
function dining(g, sq, accent) {
  const red = '#a93a2c', dark = mat('#5e1f1a', 0.85);
  blk(g, 3.5, 0.3, 5.0, mat('#cfc6b6', 0.95), 0, 0, -2.5);                       // kaide
  facade(g, 3.3, 2.7, 4.8, red, '#5e1f1a', 0, 0.3, -2.5, 'rect', 1.35, 0.72);    // uzun salon
  blk(g, 3.5, 0.12, 5.0, dark, 0, 3.0, -2.5);                                    // saçak
  gable(g, 3.5, 0.75, 5.0, dark, 0, 3.12, -2.5);                                 // koyu kırmızı çatı
  blk(g, 1.5, 1.9, 0.5, mat('#8e2f24', 0.8), 0, 0.3, 0.1);                       // giriş çıkması
  blk(g, 1.0, 1.4, 0.05, mat('#2c3a46', 0.25, 0.2), 0, 0.3, 0.36);               // cam kapı
  blk(g, 2.1, 0.1, 1.0, dark, 0, 2.2, 0.2);                                      // giriş saçağı
  sign(g, upper(sq.short), 2.6, 0, 2.65, 0.03, accent, '#ffffff');
}
// İnşaat Fakültesi: çok bloklu, beyaz çatılı, gri/kahverengi cephe (Codex tarifi; görsel doğrulanmadı)
function civil(g, sq, accent) {
  const white = '#f3f2ee', gray = '#9a9c9b', brown = '#8a6a52';
  facade(g, 2.0, 5.0, 2.6, brown, white, 0.55, 0, -3.1, 'rect', 1.1, 0.8);       // arka yüksek blok
  facade(g, 3.3, 2.5, 1.7, gray, white, 0, 0, -0.95, 'rect', 1.25, 0.85);        // ön alçak blok
  facade(g, 1.1, 3.8, 2.4, gray, white, -1.1, 0, -3.0, 'rect', 1.25, 0.85);      // yan blok
  blk(g, 2.06, 0.18, 2.66, mat(white, 0.7), 0.55, 5.0, -3.1);                    // beyaz çatı kenarları
  blk(g, 3.36, 0.16, 1.76, mat(white, 0.7), 0, 2.5, -0.95);
  blk(g, 1.16, 0.16, 2.46, mat(white, 0.7), -1.1, 3.8, -3.0);
  blk(g, 1.2, 1.4, 0.05, mat('#2c3a46', 0.25, 0.2), 0, 0, -0.07);
  blk(g, 1.8, 0.1, 0.7, mat(white, 0.7), 0, 1.6, 0.25);
  sign(g, upper(sq.short), 2.7, 0, 2.05, -0.07, '#ffffff', '#1d2733');
}
// EEF: önden cephe ve camlı bağlantı köprüsü (Codex tarifi; görsel doğrulanmadı).
// Blok sayısı (iki) köprüden çıkarılan tahmindir.
function eef(g, sq, accent) {
  const wall = '#d9d6cf';
  for (const x of [-0.95, 0.95]) {
    facade(g, 1.35, 4.6, 4.0, wall, PALETTE.roof, x, 0, -2.4, 'rect', 1.15, 0.7);
    blk(g, 1.41, 0.3, 4.06, mat(accent, 0.65), x, 4.6, -2.4);
  }
  const glass = new T.MeshStandardMaterial({ color: '#9fd0ea', transparent: true, opacity: 0.6, roughness: 0.1, metalness: 0.2 });
  blk(g, 0.62, 1.0, 1.2, glass, 0, 2.5, -1.6);                                   // camlı köprü
  blk(g, 0.62, 0.08, 1.2, mat('#7f8a93', 0.5, 0.4), 0, 3.5, -1.6);
  blk(g, 0.62, 0.08, 1.2, mat('#7f8a93', 0.5, 0.4), 0, 2.42, -1.6);
  blk(g, 1.0, 1.3, 0.05, mat('#2c3a46', 0.25, 0.2), -0.95, 0, -0.38);
  sign(g, 'ELEKTRİK-ELEKTRONİK', 2.9, 0, 4.2, -0.37, '#ffffff', '#1d2733');
}
function clubs(g, sq) {
  const colors = ['#e4572e', '#29a3d6', '#f2b134', '#76b041', '#a05195'];
  for (let k = 0; k < 4; k++) {
    const x = -1.1 + (k % 2) * 2.2, z = -0.7 - Math.floor(k / 2) * 2.1;
    blk(g, 1.3, 1.1, 1.3, mat('#f6f1e7'), x, 0, z);
    cone(g, 1.05, 0.9, 4, mat(colors[k], 0.7), x, 1.1, z, Math.PI / 4);
  }
  sign(g, upper(sq.short), 2.6, 0, 0.55, 0.02, '#1d2733', '#ffd16b');
}
function festival(g, sq, accent) {
  blk(g, 3.2, 0.6, 3.0, mat('#3b3f46'), 0, 0, -1.9);
  for (const x of [-1.5, 1.5]) for (const z of [-0.5, -3.3]) blk(g, 0.14, 3.6, 0.14, mat('#9aa2ab', 0.4, 0.6), x, 0, z);
  blk(g, 3.3, 0.22, 3.0, mat('#9aa2ab', 0.4, 0.6), 0, 3.6, -1.9);
  blk(g, 3.0, 2.4, 0.06, mat(accent, 0.7), 0, 1.0, -3.3);
  blk(g, 0.5, 1.0, 0.5, mat('#1d1f24'), -1.3, 0.6, -0.8); blk(g, 0.5, 1.0, 0.5, mat('#1d1f24'), 1.3, 0.6, -0.8);
  sign(g, 'BAHAR ŞENLİĞİ', 2.6, 0, 3.25, -0.42, accent, '#ffffff');
}
// Merkez Kütüphane (21): TEB Mimarlık 2024 yapısı (docs/kampus-referanslari/FOTOGRAF-ATIFLARI.md) —
// L planlı alçak cam ana kütle + kare planlı şeffaf özel hacim; ikisi zemin altında, çökertilmiş avlu
// üzerinden bağlanır; açık amfi ve çatı ışıklıkları. Eski kütüphane binası değildir. Ölçüler oyun ölçeği.
function library(g, sq) {
  const stone = mat('#cfc8bb', 0.95), white = mat('#eef0f0', 0.6), sky = mat('#cfeaf6', 0.15, 0.1);
  const clear = new T.MeshStandardMaterial({ color: '#a8d4ea', transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.2 });
  const P = 0.3, H = 1.45;                                                           // kaide, cam kat
  blk(g, 3.3, P, 1.4, stone, 0, 0, -4.0);                                            // L: arka kol kaidesi
  blk(g, 1.4, P, 3.6, stone, -0.95, 0, -1.5);                                        // L: sol kol kaidesi
  facade(g, 3.2, H, 1.3, '#e6f0f4', '#d5d9db', 0, P, -4.0, 'glass', 0.72, 0.55);
  facade(g, 1.28, H, 3.8, '#e6f0f4', '#d5d9db', -0.94, P, -1.7, 'glass', 0.72, 0.55);
  blk(g, 3.3, 0.07, 1.4, white, 0, P + H, -4.0);                                     // ince çatı plakaları
  blk(g, 1.4, 0.07, 3.6, white, -0.95, P + H, -1.5);
  for (const x of [-1.1, -0.35, 0.4, 1.15]) blk(g, 0.38, 0.12, 0.55, sky, x, P + H + 0.07, -4.0); // ışıklıklar
  for (const z of [-2.3, -1.0]) blk(g, 0.55, 0.12, 0.38, sky, -0.95, P + H + 0.07, z);
  // çökertilmiş avlu: kaide kotunun altında, alt kata cam cephe ve amfi basamakları
  blk(g, 1.9, 0.03, 2.3, mat('#a9a196', 0.95), 0.7, 0, -2.15);
  blk(g, 1.58, 0.26, 0.03, sky, 0.54, 0.02, -3.28);                                  // alt kat camı (arka)
  blk(g, 0.32, P, 2.3, clear, 1.49, 0, -2.15);                                       // zemin altı bağlantı galerisi
  blk(g, 0.36, 0.04, 2.3, white, 1.47, P, -2.15);
  for (let k = 0; k < 3; k++) blk(g, 0.28, P * (3 - k) / 4, 1.9, stone, -0.11 + k * 0.28, 0, -2.2); // açık amfi
  // kare planlı şeffaf özel hacim
  const S = 1.1, SH = 1.55, sx = 1.0, sz = -0.4;
  blk(g, 1.9, P, 1.3, stone, 0.7, 0, -0.35);
  blk(g, 0.5, SH - 0.1, 0.5, mat(PALETTE.wood, 0.8), sx, P, sz);                    // içteki raf çekirdeği
  blk(g, S, SH, S, clear, sx, P, sz);
  blk(g, S - 0.02, 0.04, S - 0.02, white, sx, P + SH * 0.5, sz);                     // ara kat
  blk(g, S + 0.08, 0.07, S + 0.08, white, sx, P + SH, sz);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) blk(g, 0.04, SH, 0.04, white, sx + dx * S / 2, P, sz + dz * S / 2);
  blk(g, 0.5, 0.1, 0.5, sky, sx, P + SH + 0.07, sz);
  sign(g, 'KÜTÜPHANE', 1.24, -0.94, P + H - 0.22, 0.22, '#1d2733', '#e9f3f7');
}
function hamam(g, sq) {
  const stone = mat('#d8c7a4', 0.95), lead = mat(PALETTE.lead, 0.5, 0.4);
  facade(g, 3.2, 2.0, 4.2, '#d8c7a4', '#d8c7a4', 0, 0, -2.2, 'arch', 1.9, 1.0);
  blk(g, 3.2, 0.25, 4.2, stone, 0, 2.0, -2.2);
  dome(g, 1.15, lead, 0, 2.25, -2.6);
  cyl(g, 0.05, 0.05, 0.5, 6, mat('#c9a646', 0.4, 0.7), 0, 3.35, -2.6);
  for (const x of [-1.05, 1.05]) dome(g, 0.45, lead, x, 2.25, -0.9);
  for (const x of [-1.05, 0, 1.05]) dome(g, 0.32, lead, x, 2.25, -3.7);
  sign(g, 'TARİHİ HAMAM', 2.4, 0, 1.75, 0.02, '#5a4632', '#f3e2bd');
}
function congress(g, sq, accent) {
  facade(g, 3.2, 3.6, 4.4, '#dfe3e6', PALETTE.roof, 0, 0, -2.4, 'glass', 1.2, 1.0);
  add(g, new T.CylinderGeometry(2.4, 2.4, 3.2, 24, 1, false, Math.PI / 2 - 0.6, 1.2), mat('#c3ccd3', 0.5, 0.3), 0, 1.6, -2.4).rotation.z = Math.PI / 2;
  blk(g, 3.4, 0.12, 1.2, mat(accent, 0.6), 0, 2.4, -0.3);
  sign(g, 'KONGRE MERKEZİ', 2.8, 0, 2.95, 0.03, accent, '#ffffff');
}
function engineering(g, sq, accent) {
  const h = 4.4 + (sq.price % 3) * 0.4;
  faculty(g, sq, accent, PALETTE.brick, h);
  if (/Gemi/.test(sq.name)) {
    const hull = blk(g, 1.2, 0.35, 0.45, mat('#d8232a', 0.6), 0, 0.15, 0.95);
    hull.scale.set(1, 1, 1);
    blk(g, 0.5, 0.35, 0.35, mat('#ffffff'), 0.15, 0.5, 0.95);
  } else if (/Elektrik/.test(sq.name)) {
    cyl(g, 0.04, 0.06, 1.6, 6, mat('#9aa2ab', 0.4, 0.6), 1.0, h + 0.4, -3.0);
  } else if (/Kimya/.test(sq.name)) {
    cyl(g, 0.2, 0.25, 1.4, 10, mat('#b0b5ba', 0.5, 0.4), -1.0, h + 0.4, -3.2);
  } else if (/Bilgisayar/.test(sq.name)) {
    add(g, new T.SphereGeometry(0.4, 12, 8), mat('#eef2f5', 0.4), 1.0, h + 0.8, -3.0);
  }
}
function teknopark(g, sq, accent) {
  facade(g, 3.0, 9.5, 3.6, '#ffffff', '#3b4652', 0, 0, -2.2, 'glass', 0.9, 0.9);
  blk(g, 3.06, 0.3, 3.66, mat(accent, 0.5), 0, 9.5, -2.2);
  blk(g, 2.2, 0.08, 1.2, mat('#3b4652'), 0, 1.4, 0.2);
  sign(g, 'TEKNOPARK', 2.6, 0, 8.9, -0.38, accent, '#ffffff');
}
// Bir kat pencere sırası: beyaz çerçeveler tek ExtrudeGeometry (orta kayıt ve kemer camı delik),
// camlar tek ShapeGeometry. head: 'round' tam yuvarlak kemer, 'segment' basık kemer.
function windowRow(g, xs, y, w, h, head, frameMat, glassMat, z, f = 0.045, m = 0.018) {
  const frames = [], panes = [];
  const rect = (x0, x1, y0, y1) => { const p = new T.Path(); p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.closePath(); return p; };
  for (const x of xs) {
    const L = x - w / 2, R = x + w / 2, outer = new T.Shape(), glass = new T.Shape();
    outer.moveTo(L - f, y - f); outer.lineTo(R + f, y - f); outer.lineTo(R + f, y + h);
    glass.moveTo(L, y); glass.lineTo(R, y); glass.lineTo(R, y + h);
    if (head === 'round') {
      outer.absarc(x, y + h, w / 2 + f, 0, Math.PI, false);
      glass.absarc(x, y + h, w / 2, 0, Math.PI, false);
    } else {
      const s = w * 0.22;
      outer.quadraticCurveTo(x, y + h + 2 * (s + f), L - f, y + h);
      glass.quadraticCurveTo(x, y + h + 2 * s, L, y + h);
    }
    outer.closePath(); glass.closePath();
    outer.holes.push(rect(L, x - m, y, y + h), rect(x + m, R, y, y + h));
    if (head === 'round') {
      const fan = new T.Path(), t = m * 1.5;
      fan.moveTo(x + w / 2 - t, y + h + t); fan.absarc(x, y + h + t, w / 2 - t, 0, Math.PI, false); fan.closePath();
      outer.holes.push(fan);
    }
    frames.push(outer); panes.push(glass);
  }
  add(g, new T.ExtrudeGeometry(frames, { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), frameMat, 0, 0, z);
  add(g, new T.ShapeGeometry(panes, 10), glassMat, 0, 0, z + 0.01);
}
// Çukursaray (39): docs/kampus-referanslari/fotograflar/cukursaray.jpg (2007) — iki kat gül kurusu sıva,
// beyaz kaide, kat silmesi, korniş ve pilasterler; zeminde tam yuvarlak, üstte basık kemerli dikey
// pencereler; koyu, alçak çatı. Pencere sayısı ve oranlar oyun ölçeğine göre seçildi.
function cukursaray(g, sq, accent) {
  const rose = mat('#c4847c', 0.9), white = mat('#f3efe6', 0.7), dark = mat('#3a3d42', 0.85);
  const glass = mat('#2e3d4a', 0.3, 0.2), F = -0.2;                                 // F: ön cephe düzlemi
  blk(g, 3.5, 0.28, 3.6, white, 0, 0, -1.9);                                        // kaide
  blk(g, 3.3, 3.04, 3.4, rose, 0, 0.28, -1.9);                                      // iki katlı kütle
  blk(g, 3.42, 0.16, 3.52, white, 0, 1.62, -1.9);                                   // kat silmesi
  blk(g, 3.5, 0.1, 3.6, white, 0, 3.32, -1.9);                                      // saçak altı
  blk(g, 3.6, 0.16, 3.7, white, 0, 3.42, -1.9);                                     // korniş
  for (const [x, w] of [[-1.58, 0.18], [-0.55, 0.14], [0.55, 0.14], [1.58, 0.18]]) blk(g, w, 3.04, 0.1, white, x, 0.28, F + 0.05); // pilasterler
  const xs = [-1.28, -0.84, -0.24, 0.24, 0.84, 1.28];
  windowRow(g, xs, 0.5, 0.3, 0.68, 'round', white, glass, F);                       // zemin kat
  windowRow(g, xs, 1.98, 0.28, 0.98, 'segment', white, glass, F);                   // üst kat
  const roof = cone(g, 2.55, 0.62, 4, dark, 0, 3.58, -1.9, Math.PI / 4);            // koyu kırma çatı
  roof.scale.set(1, 1, 1.03);
  blk(g, 0.22, 0.5, 0.22, rose, 0.5, 3.75, -2.3);                                   // baca
  blk(g, 1.0, 0.14, 0.4, white, 0, 0, F + 0.2);                                     // giriş sahanlığı
  sign(g, 'ÇUKURSARAY', 2.2, 0, 3.95, -0.1, '#5a4632', '#f3e2bd');
}
function metroEntry(g, sq) {
  blk(g, 2.6, 0.12, 3.0, mat('#3b3f46'), 0, 0, -1.6);
  for (const x of [-1.2, 1.2]) blk(g, 0.12, 2.0, 0.12, mat('#9aa2ab', 0.4, 0.6), x, 0, -0.2);
  const canopy = blk(g, 2.8, 0.08, 2.4, mat('#9fd0ea', 0.15, 0.1), 0, 2.0, -1.3);
  canopy.material = new T.MeshStandardMaterial({ color: '#9fd0ea', transparent: true, opacity: 0.55, roughness: 0.1 });
  blk(g, 0.5, 3.0, 0.5, mat('#d8232a', 0.6), 1.55, 0, 0.3);
  sign(g, 'M', 0.5, 1.55, 2.6, 0.56, '#d8232a', '#ffffff');
  sign(g, sq.line, 1.4, 0, 1.75, -0.18, sq.color, '#ffffff');
}
function busStop(g, sq, ring) {
  blk(g, 2.8, 0.12, 1.4, mat('#cfd4d8'), 0, 0, -0.9);
  for (const x of [-1.3, 1.3]) blk(g, 0.1, 2.0, 0.1, mat('#5d6470', 0.4, 0.6), x, 0, -1.5);
  blk(g, 2.9, 0.1, 1.3, mat(sq.color, 0.6), 0, 2.0, -0.95);
  const glass = blk(g, 2.6, 1.6, 0.05, mat('#bfe0ef'), 0, 0.2, -1.55);
  glass.material = new T.MeshStandardMaterial({ color: '#bfe0ef', transparent: true, opacity: 0.45, roughness: 0.1 });
  blk(g, 1.8, 0.1, 0.4, mat(PALETTE.wood), 0, 0.5, -1.3);
  cyl(g, 0.04, 0.04, 2.6, 6, mat('#5d6470', 0.4, 0.6), 1.65, 0, -0.2);
  sign(g, sq.line, 0.9, 1.65, 2.5, -0.15, sq.color, '#ffffff');
  sign(g, ring ? 'RİNG DURAĞI' : sq.line + ' DURAĞI', 2.2, 0, 1.75, -0.88, sq.color, '#ffffff');
}
function wifiMast(g, sq) {
  blk(g, 1.6, 0.2, 1.6, mat(PALETTE.concrete), 0, 0, -1.4);
  cyl(g, 0.12, 0.22, 6.5, 6, mat('#c7ccd1', 0.4, 0.5), 0, 0.2, -1.4);
  for (const [a, y] of [[0, 5.2], [2.1, 4.6], [4.2, 5.8]]) {
    const d = add(g, new T.CylinderGeometry(0.35, 0.35, 0.08, 14), mat('#f2f4f6', 0.5), Math.sin(a) * 0.3, y, -1.4 + Math.cos(a) * 0.3);
    d.rotation.set(Math.PI / 2, a, 0);
  }
  add(g, new T.SphereGeometry(0.12, 8, 6), mat('#e4572e', 0.4), 0, 6.8, -1.4);
  sign(g, 'WI-FI', 1.2, 0, 0.75, -0.55, '#1d3557', '#ffffff');
}
function energy(g, sq) {
  for (let k = 0; k < 3; k++) {
    const p = blk(g, 2.6, 0.06, 0.9, mat('#203a5c', 0.2, 0.4), 0, 0.6, -0.6 - k * 1.2);
    p.rotation.x = -0.45;
    blk(g, 0.08, 0.6, 0.08, mat('#9aa2ab'), 0, 0, -0.6 - k * 1.2);
  }
  blk(g, 1.0, 1.4, 0.8, mat('#9aa7a0', 0.6, 0.2), 1.0, 0, -4.1);
  sign(g, 'ENERJİ', 1.2, -0.6, 1.0, -3.69, '#f2b134', '#1d2733');
}
function noticeBoard(g) {
  for (const x of [-0.9, 0.9]) blk(g, 0.1, 1.9, 0.1, mat(PALETTE.wood), x, 0, -0.4);
  blk(g, 2.0, 1.2, 0.1, mat('#b48a5a', 0.9), 0, 0.7, -0.4);
  const colors = ['#ffffff', '#f6a33a', '#ffe28a', '#8fcde9', '#ffffff', '#f7b2c4'];
  for (let k = 0; k < 6; k++) blk(g, 0.42, 0.5, 0.02, mat(colors[k], 0.9), -0.65 + (k % 3) * 0.65, 0.78 + Math.floor(k / 3) * 0.56, -0.34).rotation.z = (k - 2.5) * 0.06;
  sign(g, 'REKTÖRLÜK DUYURUSU', 2.0, 0, 2.15, -0.34, '#f6a33a', '#1d2733');
}
function gossipBench(g) {
  for (const x of [-0.8, 0.8]) {
    blk(g, 1.2, 0.08, 0.45, mat(PALETTE.wood), x, 0.42, -0.6);
    blk(g, 1.2, 0.4, 0.06, mat(PALETTE.wood), x, 0.5, -0.82);
  }
  cyl(g, 0.4, 0.5, 0.5, 12, mat('#9aa2ab', 0.6), 0, 0, -1.8);
  add(g, new T.IcosahedronGeometry(0.55, 0), mat('#5f9b57'), 0, 0.85, -1.8);
}
function cashier(g, sq) {
  blk(g, 1.8, 2.2, 1.6, mat('#efe7d6'), 0, 0, -1.0);
  blk(g, 2.0, 0.12, 1.8, mat('#c8342b', 0.7), 0, 2.2, -1.0);
  blk(g, 1.0, 0.7, 0.05, mat('#2c3a46', 0.25, 0.2), 0, 1.0, -0.19);
  sign(g, 'VEZNE', 1.4, 0, 2.55, -0.08, '#c8342b', '#ffffff');
}
function gate(g) {
  const stone = mat('#e2d3b2', 0.9);
  for (const x of [-2.4, 2.4]) { blk(g, 1.0, 3.8, 1.0, stone, x, 0, 0); cone(g, 0.75, 0.5, 4, mat(PALETTE.lead, 0.5, 0.4), x, 3.8, 0, Math.PI / 4); }
  blk(g, 5.8, 0.7, 0.8, stone, 0, 3.1, 0);
  sign(g, 'YILDIZ TEKNİK ÜNİVERSİTESİ', 5.2, 0, 3.45, 0.42, '#1d3a8a', '#ffd16b');
  sign(g, 'DAVUTPAŞA', 2.2, 0, 2.6, 0.42, '#e2d3b2', '#1d3a8a');
}
function discipline(g) {
  facade(g, 4.4, 4.0, 4.0, '#d6d3cc', PALETTE.roof, 0, 0, -2.2, 'rect', 1.3, 1.0);
  for (let k = 0; k < 4; k++) cyl(g, 0.13, 0.15, 3.2, 10, mat('#efece6'), -1.5 + k, 0, -0.1);
  blk(g, 4.4, 0.4, 0.8, mat('#c9c5bc'), 0, 3.2, -0.2);
  sign(g, 'DİSİPLİN KURULU', 3.4, 0, 3.42, 0.22, '#2b2f36', '#f3f0e8');
}
function garden(g) {
  cyl(g, 1.3, 1.4, 0.4, 20, mat('#cfc7b6'), 0, 0, -1.6);
  cyl(g, 1.1, 1.1, 0.06, 20, mat('#6fb6d9', 0.1, 0.1), 0, 0.36, -1.6);
  cyl(g, 0.12, 0.18, 1.0, 8, mat('#cfc7b6'), 0, 0.4, -1.6);
  for (const a of [0.6, 2.2, 3.8, 5.4]) {
    const b = blk(g, 1.1, 0.08, 0.4, mat(PALETTE.wood), Math.cos(a) * 2.4, 0.42, -1.6 + Math.sin(a) * 2.4);
    b.rotation.y = -a + Math.PI / 2;
  }
  sign(g, 'ORTA BAHÇE', 2.0, 0, 0.55, 0.9, '#2e8a4f', '#ffffff');
}
function security(g) {
  blk(g, 1.6, 2.2, 1.6, mat('#e9eef2'), 0, 0, -0.9);
  blk(g, 1.8, 0.12, 1.8, mat('#1d3557'), 0, 2.2, -0.9);
  blk(g, 1.0, 0.7, 0.05, mat('#2c3a46', 0.25, 0.2), 0, 1.0, -0.09);
  const light = add(g, new T.SphereGeometry(0.2, 10, 8), new T.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 0.6 }), 0, 2.5, -0.9);
  g.userData.siren = light;
  blk(g, 2.6, 0.9, 0.12, mat('#d6d1c4'), 0, 0, 0.7).rotation.y = 0.1;
  sign(g, 'GÜVENLİK', 1.4, 0, 2.45, -0.02, '#1d3557', '#ffffff');
}

function buildFor(sq, groups) {
  const g = new T.Group();
  const accent = sq.group ? groups[sq.group].color : sq.color || '#1d3a8a';
  const n = sq.name;
  if (sq.type === 'property') {
    if (/Yurdu$/.test(n)) dorm(g, sq, accent);
    else if (/Mimarlık|Sanat/.test(n)) artFaculty(g, sq, accent);
    else if (/^21co$/i.test(n)) cafe21co(g, sq);
    else if (/Büyük Ev/.test(n)) bigHouse(g, sq, accent);
    else if (/Hokka/.test(n)) hokka(g, sq, accent);
    else if (/Yemekhane/.test(n)) dining(g, sq, accent);
    else if (/Kulüp/.test(n)) clubs(g, sq);
    else if (/Festival/.test(n)) festival(g, sq, accent);
    else if (/Kütüphane/.test(n)) library(g, sq);
    else if (/Hamam/.test(n)) hamam(g, sq);
    else if (/Kongre/.test(n)) congress(g, sq, accent);
    else if (/Teknopark/.test(n)) teknopark(g, sq, accent);
    else if (/Çukursaray/.test(n)) cukursaray(g, sq, accent);
    else if (/İktisadi/.test(n)) faculty(g, sq, accent);
    else if (/^Elektrik/.test(n)) eef(g, sq, accent);
    else if (/^İnşaat/.test(n)) civil(g, sq, accent);   // "Gemi İnşaatı" ile çakışmasın diye ^
    else engineering(g, sq, accent);
  } else if (sq.type === 'transit') {
    if (sq.kind === 'metro') metroEntry(g, sq);
    else busStop(g, sq, /Ring/i.test(n));
  } else if (sq.type === 'utility') {
    if (/Wi-?Fi/i.test(n)) wifiMast(g, sq); else energy(g, sq);
  } else if (sq.type === 'chance') noticeBoard(g, sq);
  else if (sq.type === 'chest') gossipBench(g, sq);
  else if (sq.type === 'tax') cashier(g, sq);
  else if (sq.type === 'go') gate(g, sq);
  else if (sq.type === 'jail') discipline(g, sq);
  else if (sq.type === 'parking') garden(g, sq);
  else if (sq.type === 'gotojail') security(g, sq);
  return g;
}

// ---------------- kare yüzeyi ----------------
function drawTile(ctx, w, h, sq, groups) {
  ctx.fillStyle = '#f5efdc'; ctx.fillRect(0, 0, w, h);
  const grad = ctx.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.3, h * 0.2, w);
  grad.addColorStop(0, 'rgba(255,255,255,.45)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#17181c'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#17181c';
  const name = sq.keepCase ? sq.short : upper(sq.short);
  const price = (n) => `${Number(n).toLocaleString('tr-TR')} YL`;
  const drawName = (y, size, maxLines = 3) => {
    const { lines, size: s } = fitText(ctx, name, w * 0.84, size, 800, FONT, maxLines);
    ctx.font = `800 ${s}px ${FONT}`;
    lines.forEach((l, k) => ctx.fillText(l, w / 2, y + k * s * 1.08));
    return y + lines.length * s * 1.08;
  };
  if (sq.type === 'property') {
    ctx.fillStyle = groups[sq.group].color; ctx.fillRect(4, 4, w - 8, h * 0.17);
    ctx.fillStyle = '#17181c'; ctx.fillRect(4, h * 0.17 + 4, w - 8, 4);
    drawName(h * 0.31, 40);
    ctx.font = `700 34px ${FONT}`; ctx.fillStyle = '#4a4a48';
    ctx.fillText(price(sq.price), w / 2, h * 0.88);
  } else if (sq.type === 'transit') {
    drawName(h * 0.13, 38, 1);
    const bw = w * 0.66, bh = h * 0.16;
    ctx.fillStyle = sq.color; roundRect(ctx, (w - bw) / 2, h * 0.38, bw, bh, sq.kind === 'metro' ? 10 : bh / 2); ctx.fill();
    ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = `800 ${Math.round(bh * 0.55)}px ${DISPLAY}`;
    ctx.fillText(sq.line, w / 2, h * 0.38 + bh / 2 + 2);
    ctx.fillStyle = '#4a4a48'; ctx.font = `700 34px ${FONT}`; ctx.fillText(price(sq.price), w / 2, h * 0.88);
  } else if (sq.type === 'utility' || sq.type === 'chance' || sq.type === 'chest' || sq.type === 'tax') {
    drawName(h * 0.13, 38, 2);
    const cx = w / 2, cy = h * 0.52, r = w * 0.24;
    ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.strokeStyle = '#17181c';
    if (sq.type === 'chance') {
      ctx.fillStyle = '#f6a33a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#17181c'; ctx.font = `800 ${r * 1.4}px ${DISPLAY}`; ctx.fillText('?', cx, cy + 4);
    } else if (sq.type === 'chest') {
      ctx.fillStyle = '#8fcde9'; roundRect(ctx, cx - r * 1.2, cy - r * 0.8, r * 2.4, r * 1.5, 18); ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#17181c'; for (const dx of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(cx + dx * r * 0.6, cy - r * 0.05, 7, 0, Math.PI * 2); ctx.fill(); }
    } else if (sq.type === 'tax') {
      ctx.lineWidth = 6; ctx.strokeRect(cx - r * 0.8, cy - r, r * 1.6, r * 2);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy - r * 0.45 + k * r * 0.45); ctx.lineTo(cx + r * 0.45, cy - r * 0.45 + k * r * 0.45); ctx.stroke(); }
    } else if (/Wi-?Fi/i.test(sq.name)) {
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(cx, cy + r * 0.7, r * 0.42 * k, Math.PI * 1.22, Math.PI * 1.78); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.7, 7, 0, Math.PI * 2); ctx.fillStyle = '#17181c'; ctx.fill();
    } else {
      ctx.fillStyle = '#f2b134'; ctx.beginPath();
      ctx.moveTo(cx + r * 0.2, cy - r); ctx.lineTo(cx - r * 0.6, cy + r * 0.15); ctx.lineTo(cx, cy + r * 0.15);
      ctx.lineTo(cx - r * 0.2, cy + r); ctx.lineTo(cx + r * 0.6, cy - r * 0.15); ctx.lineTo(cx, cy - r * 0.15); ctx.closePath();
      ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
    }
    const amount = sq.price || sq.amount;
    if (amount) { ctx.fillStyle = '#4a4a48'; ctx.font = `700 34px ${FONT}`; ctx.fillText(price(amount), w / 2, h * 0.88); }
  } else if (sq.type === 'go') {
    ctx.fillStyle = '#f3dccb'; ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(4, h - 4); ctx.lineTo(w - 4, h - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d5e3ee'; ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(w - 4, 4); ctx.lineTo(w - 4, h - 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#17181c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(w - 4, h - 4); ctx.stroke();
    ctx.font = `800 120px ${DISPLAY}`; ctx.fillStyle = '#c8342b'; ctx.fillText('A', w * 0.2, h * 0.8);
    ctx.fillStyle = '#2366a8'; ctx.fillText('B', w * 0.8, h * 0.2);
    ctx.font = `800 34px ${DISPLAY}`; ctx.fillStyle = '#17181c';
    ctx.fillText('KAPISI', w * 0.43, h * 0.86); ctx.fillText('KAPISI', w * 0.62, h * 0.36);
    ctx.save(); ctx.translate(w * 0.3, h * 0.3); ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#f5efdc'; ctx.fillRect(-120, -34, 240, 68); ctx.strokeRect(-120, -34, 240, 68);
    ctx.fillStyle = '#c8342b'; ctx.font = `800 46px ${DISPLAY}`; ctx.fillText(upper(sq.short), 0, 3);
    ctx.restore();
  } else {
    ctx.fillStyle = '#efe7cf'; ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.strokeRect(2, 2, w - 4, h - 4);
    const color = { jail: '#2366a8', parking: '#2e8a4f', gotojail: '#c8342b' }[sq.type] || '#17181c';
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(w / 2, h * 0.4, w * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = `800 ${w * 0.17}px ${DISPLAY}`;
    ctx.fillText({ jail: '⚖', parking: '✿', gotojail: '!' }[sq.type] || '★', w / 2, h * 0.41);
    ctx.fillStyle = '#17181c';
    const { lines, size } = fitText(ctx, upper(sq.short), w * 0.86, 62, 800, DISPLAY, 2);
    ctx.font = `800 ${size}px ${DISPLAY}`;
    lines.forEach((l, k) => ctx.fillText(l, w / 2, h * 0.72 + k * size * 1.05));
  }
}

function diceFace(v) {
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  return new T.MeshStandardMaterial({
    roughness: 0.35,
    map: canvasTex(128, 128, (c) => {
      c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, 128, 128);
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 6; c.strokeRect(3, 3, 122, 122);
      for (const k of PIPS[v]) {
        c.fillStyle = v === 1 ? '#c8342b' : '#17181c';
        c.beginPath(); c.arc(28 + (k % 3) * 36, 28 + Math.floor(k / 3) * 36, v === 1 ? 17 : 12, 0, Math.PI * 2); c.fill();
      }
    }),
  });
}
const FACE_UP = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] };

// ---------------- kalabalık ----------------
const CLOTHES = ['#3d5a80', '#e07a5f', '#81b29a', '#f2cc8f', '#2b2d42', '#d62828', '#577590', '#f9c74f', '#90be6d', '#6d597a', '#f4f1ea', '#1d3557', '#e9c46a', '#264653', '#c8553d', '#8ecae6'];
const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#ffdbac', '#a86b3c'];
const BAGS = ['#222222', '#3a5a40', '#7f5539', '#1d3557', '#9d0208', '#5c677d'];
function rectPoint(a, s, lat) {
  const P = 8 * a;
  s = ((s % P) + P) % P;
  const edge = Math.floor(s / (2 * a)), k = s - edge * 2 * a;
  // alt kenar sağdan sola, sol kenar aşağıdan yukarı... (oyun yönü)
  if (edge === 0) return [a - k, a + lat, -1, 0];
  if (edge === 1) return [-a - lat, a - k, 0, -1];
  if (edge === 2) return [-a + k, -a - lat, 1, 0];
  return [a + lat, -a + k, 0, 1];
}

export function createCampus({ board, groups, getView, onPick, onLost, pieceKey }) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  if (!renderer.getContext()) return null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const light = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); // telefonda 1.5 bulanık görünüyordu
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.className = 'campus-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  // ---------- DOM kabuğu: tuval + kamera düğmeleri + erişilebilirlik ----------
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const host = el('div', 'campus-host');
  const hud = el('div', 'campus-hud');
  const camGroup = el('div', 'campus-cam');
  camGroup.setAttribute('role', 'group');
  camGroup.setAttribute('aria-label', 'Kamera');
  const btnOverview = el('button', 'btn sm', 'Genel plan');
  const btnFollow = el('button', 'btn sm', 'Piyonu izle');
  const btnLeft = el('button', 'btn sm quiet', '⟲');
  const btnRight = el('button', 'btn sm quiet', '⟳');
  btnLeft.setAttribute('aria-label', 'Kamerayı sola çevir');
  btnRight.setAttribute('aria-label', 'Kamerayı sağa çevir');
  for (const b of [btnOverview, btnFollow, btnLeft, btnRight]) b.type = 'button';
  camGroup.append(btnOverview, btnFollow);
  hud.append(camGroup, btnLeft, btnRight);
  const diceChip = el('div', 'campus-dice');
  diceChip.setAttribute('aria-hidden', 'true');
  const tip = el('div', 'campus-tip');
  tip.hidden = true;
  const live = el('div', 'sr-only');
  live.setAttribute('aria-live', 'polite');
  host.append(canvas, hud, diceChip, tip, live);

  // ---------- sahne ----------
  const scene = new T.Scene();
  scene.background = canvasTex(4, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5f9fe0'); g.addColorStop(0.55, '#a9d1f2'); g.addColorStop(1, '#f3ead8');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  scene.fog = new T.Fog('#cfe2f0', 95, 230);
  const camera = new T.PerspectiveCamera(36, 1, 0.5, 500);
  const hemi=new T.HemisphereLight('#e6f2ff','#9a8a68',1.55);
  scene.add(hemi);
  const sun = new T.DirectionalLight('#fff1d8', 2.7);
  sun.position.set(-34, 52, 30);
  sun.castShadow = !light;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 140 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  const world = new T.Group();
  scene.add(world);

  // zemin katmanları
  const ground = add(world, new T.PlaneGeometry(420, 420), mat('#9cbf7c', 1), 0, -0.02, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow=true;
  const plaza = add(world, new T.PlaneGeometry(ROAD * 2 - 3.4, ROAD * 2 - 3.4), mat('#ddd5c3', 0.95), 0, 0, 0);
  plaza.rotation.x = -Math.PI / 2;
  // Orta Bahçe (YTÜ Davutpaşa): açık çim, açık renkli kesişen yollar, avlu kenarı yürüyüş bandı
  const LAWN = INNER - 1.6, walkMat = mat('#efe8d6', 0.95);
  const lawn = add(world, new T.PlaneGeometry(LAWN * 2, LAWN * 2), mat('#93c46c', 1), 0, 0.02, 0);
  lawn.receiveShadow=plaza.receiveShadow=true;
  lawn.rotation.x = -Math.PI / 2;
  const flat = (w, d, x, z, y = 0.03, ry = 0, m = walkMat) => {
    const p = add(world, new T.PlaneGeometry(w, d), m, x, y, z);
    p.rotation.set(-Math.PI / 2, 0, ry);
    p.receiveShadow = true;
    return p;
  };
  for (const s of [1, -1]) flat(1.6, LAWN * 2 * Math.SQRT2, 0, 0, 0.03, s * Math.PI / 4);
  flat(LAWN * 2, 1.4, 0, -1.2, 0.028);                          // doğu-batı aksı
  flat(1.4, LAWN - 5.8, 0, -(LAWN + 5.8) / 2, 0.028);           // kuzey aksı (meydandan avlu kenarına)
  for (const s of [1, -1]) { flat(LAWN * 2, 1.1, 0, s * (LAWN - 0.55), 0.029); flat(1.1, LAWN * 2, s * (LAWN - 0.55), 0, 0.029); }
  const center = add(world, new T.CircleGeometry(4.6, 40), mat('#f1ead9', 0.95), 0, 0.035, -1.2);
  center.rotation.x = -Math.PI / 2;
  const centerRim = add(world, new T.RingGeometry(4.6, 4.95, 48), mat('#d9cfb8', 0.9), 0, 0.036, -1.2);
  centerRim.rotation.x = -Math.PI / 2;
  // avlu kenarında birkaç bank (içe, ağaca dönük)
  const benchWood = mat('#9a6b43', 0.85), benchIron = mat('#3b4048', 0.6, 0.4);
  for (const [x, z, ry] of [[-4.5, -LAWN + 1.5, 0], [4.5, -LAWN + 1.5, 0], [-LAWN + 1.5, -6, Math.PI / 2], [LAWN - 1.5, -6, -Math.PI / 2], [-LAWN + 1.5, 4, Math.PI / 2], [LAWN - 1.5, 4, -Math.PI / 2]]) {
    const b = new T.Group();
    b.position.set(x, 0, z); b.rotation.y = ry;
    world.add(b);
    blk(b, 1.8, 0.08, 0.5, benchWood, 0, 0.42, 0);
    blk(b, 1.8, 0.4, 0.07, benchWood, 0, 0.52, -0.24);
    for (const lx of [-0.75, 0.75]) blk(b, 0.08, 0.42, 0.45, benchIron, lx, 0, 0);
    b.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  // az sayıda kulüp masası (örtü + küçük flama)
  for (const [x, z, cloth, ry] of [[-6.2, -9.2, '#1d3a8a', 0.2], [6.4, -9.4, '#c83846', -0.25], [11, 8.8, '#2e8a4f', -0.6]]) {
    const t = new T.Group();
    t.position.set(x, 0, z); t.rotation.y = ry;
    world.add(t);
    blk(t, 1.6, 0.06, 0.8, mat('#f4f1e6', 0.9), 0, 0.72, 0);
    blk(t, 1.62, 0.5, 0.02, mat(cloth, 0.85), 0, 0.26, 0.41);
    for (const lx of [-0.7, 0.7]) blk(t, 0.06, 0.72, 0.06, benchIron, lx, 0, 0);
    cyl(t, 0.025, 0.025, 1.6, 6, benchIron, 0.7, 0.78, -0.3);
    add(t, new T.PlaneGeometry(0.5, 0.32), new T.MeshStandardMaterial({ color: cloth, roughness: 0.8, side: T.DoubleSide }), 0.96, 2.2, -0.3);
    t.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }
  // ring yolu
  const asphalt = mat('#5f636a', 0.95), lane = mat('#f4f1e6', 0.8), curb = mat('#c9c3b5', 0.9);
  for (let k = 0; k < 4; k++) {
    const horiz = k < 2, sgn = k % 2 ? -1 : 1, len = ROAD * 2 + 3.4;
    const road = add(world, new T.PlaneGeometry(horiz ? len : 3.4, horiz ? 3.4 : len), asphalt, horiz ? 0 : sgn * ROAD, 0.01, horiz ? sgn * ROAD : 0);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    const line = add(world, new T.PlaneGeometry(horiz ? len - 3.4 : 0.12, horiz ? 0.12 : len - 3.4), lane, horiz ? 0 : sgn * ROAD, 0.02, horiz ? sgn * ROAD : 0);
    line.rotation.x = -Math.PI / 2;
    blk(world, horiz ? len : 0.25, 0.15, horiz ? 0.25 : len, curb, horiz ? 0 : sgn * (ROAD - 1.8), 0, horiz ? sgn * (ROAD - 1.8) : 0);
  }
  for (const m of [ground, plaza, lawn, center]) m.receiveShadow = true;

  // ---------- 40 kare ----------
  const tiles = [];
  const pickables = [];
  const tileGeo = roundedBox(1, SLAB, 1,.038);
  const stoneMat = mat('#cbbf9f', 0.9);
  const labelRedraws = [];
  for (const sq of board) {
    const f = tileFrame(sq.i);
    const g = new T.Group();
    g.position.copy(f.pos);
    g.rotation.y = f.rot;
    world.add(g);
    const slabMat = new T.MeshStandardMaterial({ color: '#cbbf9f', roughness: 0.9 });
    const slab = add(g, tileGeo, slabMat, 0, SLAB / 2, 0);
    slab.scale.set(f.w - 0.06, 1, f.d - 0.06);
    slab.receiveShadow = true;
    const [cw, ch] = f.corner ? [400, 400] : [256, 406];
    const tex = canvasTex(cw, ch, (c, w, h) => drawTile(c, w, h, sq, groups));
    labelRedraws.push(tex);
    const labelMat = new T.MeshStandardMaterial({ map: tex, roughness: 0.92, emissive: '#ffd34d', emissiveIntensity: 0 });
    const label = add(g, new T.PlaneGeometry(f.w - 0.16, f.d - 0.16), labelMat, 0, SLAB + 0.005, 0);
    label.rotation.x = -Math.PI / 2;
    label.receiveShadow = true;
    slab.userData.tile = label.userData.tile = sq.i;
    pickables.push(slab, label);

    // kampüs yapısı (halkanın dışında, yüzü halkaya dönük)
    const b = buildFor(sq, groups);
    b.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.tile = sq.i; pickables.push(o); } });
    if (f.corner) {
      const out = f.inward.clone().multiplyScalar(-(DEEP * 0.72 + 2.4));
      b.position.copy(f.pos).add(out);
      b.rotation.y = Math.atan2(f.inward.x, f.inward.z);
      world.add(b);
    } else {
      b.position.set(0, 0, f.d / 2 + WALK);
      b.rotation.y = Math.PI;
      g.add(b);
    }
    tiles.push({ sq, f, g, slabMat, labelMat, building: b, houses: [], houseCount: -1, flag: null, owner: undefined, mortgaged: false });
  }
  if (document.fonts) document.fonts.ready.then(() => { for (const t of labelRedraws) t.redraw(); for (const m of signCache.values()) m.map.redraw(); });

  // ---------- orta bahçe: Yıldızlı Ağaç, desteler, zar ----------
  const yard = new T.Group();
  yard.position.set(0, 0, -1.2);
  world.add(yard);
  cyl(yard, 2.2, 2.4, 0.45, 32, mat('#cfc4ad', 0.9), 0, 0, 0);
  cyl(yard, 1.95, 1.95, 0.05, 32, mat('#6e9e52', 1), 0, 0.45, 0);
  cyl(yard, 0.32, 0.45, 2.0, 10, mat('#6b4a2e', 0.95), 0, 0.45, 0);
  const crownColors = ['#2f5d52', '#3d7364', '#4e8a76', '#5e9a85', '#6aa58f'];
  for (let k = 0; k < 5; k++) cone(yard, 2.4 - k * 0.42, 2.0, 12, mat(crownColors[k], 0.92), 0, 1.6 + k * 1.05, 0, k * 0.4);
  const ornament = ['#f2b134', '#c83846', '#aacfdf', '#f6d36b', '#ffffff'];
  for (let k = 0; k < 34; k++) {
    const lvl = k % 5, a = k * 2.4, r = 2.05 - lvl * 0.4;
    add(yard, new T.SphereGeometry(0.12, 8, 6), mat(ornament[k % 5], 0.3, 0.3), Math.cos(a) * r, 1.9 + lvl * 1.05, Math.sin(a) * r);
  }
  const starShape = new T.Shape();
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.32 : 0.75;
    if (k === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starMat = new T.MeshStandardMaterial({ color: '#f2b134', roughness: 0.3, metalness: 0.6, emissive: '#b07812', emissiveIntensity: 0.5 });
  const treeStar = add(yard, new T.ExtrudeGeometry(starShape, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), starMat, 0, 7.75, 0);
  yard.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // tabela
  const plaque = new T.Group();
  plaque.position.set(0, 0, 3.6);
  world.add(plaque);
  blk(plaque, 5.4, 0.9, 0.5, mat('#e2d3b2', 0.9), 0, 0, 0);
  add(plaque, new T.PlaneGeometry(5.2, 0.62), signMat('YILDIZ TEKNİK OLARAK BİZİM', '#e2d3b2', '#1d3a8a', 1024, 122), 0, 0.46, 0.26);
  // kart desteleri
  function deck(x, color, text, ry) {
    const d = new T.Group();
    d.position.set(x, 0, 6.4);
    d.rotation.y = ry;
    world.add(d);
    for (let k = 0; k < 6; k++) blk(d, 3.0, 0.07, 2.0, mat(k % 2 ? '#f5efdc' : color, 0.8), 0, k * 0.07, 0);
    const top = add(d, new T.PlaneGeometry(2.9, 1.9), new T.MeshStandardMaterial({
      roughness: 0.8,
      map: canvasTex(300, 196, (c, w, h) => {
        c.fillStyle = color; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#17181c'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6);
        c.fillStyle = '#17181c'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const { lines, size } = fitText(c, text, w * 0.86, 40, 800, DISPLAY, 2);
        c.font = `800 ${size}px ${DISPLAY}`;
        lines.forEach((l, k) => c.fillText(l, w / 2, h / 2 + (k - (lines.length - 1) / 2) * size * 1.1));
      }),
    }), 0, 0.43, 0);
    top.rotation.x = -Math.PI / 2;
    d.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return d;
  }
  const decks = { chance: deck(-7.4, '#f6a33a', 'Rektörlük Duyurusu', 0.25), chest: deck(7.4, '#8fcde9', 'Kampüs Dedikodusu', -0.25) };
  // zarlar
  const diceGeo = roundedBox(1,1,1,.125);
  const faceMats = [3, 4, 1, 6, 2, 5].map(diceFace);
  const dice = [0, 1].map((k) => {
    const m = add(world, diceGeo, faceMats, (k ? 1 : -1) * 0.9, 0.5, 7.4);
    m.castShadow = true;
    return { mesh: m, base: V((k ? 1 : -1) * 0.9, 0.5, 7.4), q: new T.Quaternion(), from: new T.Quaternion(), t: 1, spinAxis: V(1, 0, 0), yaw: 0 };
  });
  function setDie(d, v, yaw) {
    const [x, y, z] = FACE_UP[v] || FACE_UP[1];
    const qFace = new T.Quaternion().setFromEuler(new T.Euler(x, 0, z));
    d.q.setFromAxisAngle(V(0, 1, 0), yaw).multiply(qFace);
  }
  dice.forEach((d, k) => { setDie(d, k ? 4 : 3, k ? -0.2 : 0.15); d.mesh.quaternion.copy(d.q); });

  // ---------- çevre: ağaçlar, kışla, tepeler ----------
  const treeSpots = [];
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  for (let k = 0; k < (light ? 130 : 250); k++) {
    const a = rnd() * Math.PI * 2, r = 34 + rnd() * 30;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.max(Math.abs(x), Math.abs(z)) < ROAD + 2.6) continue; // bina ve yol alanına düşmesin
    if (z < -36 && Math.abs(x) < 33) continue; // kışla önü açık kalsın
    treeSpots.push([x, z, 0.8 + rnd() * 0.7]);
  }
  for (const [x, z] of [[-11, -11], [11, -11], [-11, 10], [11, 10]]) treeSpots.push([x, z, 0.75]); // çimin ortası açık kalsın
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.24, 1.6, 6), mat('#6b4a2e'), treeSpots.length);
  const crowns = new T.InstancedMesh(new T.IcosahedronGeometry(1.4, 1), new T.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), treeSpots.length);
  const tmp = new T.Object3D(), tcol = new T.Color();
  treeSpots.forEach(([x, z, s], k) => {
    tmp.position.set(x, 0.8 * s, z); tmp.scale.setScalar(s); tmp.rotation.set(0, k, 0); tmp.updateMatrix(); trunks.setMatrixAt(k, tmp.matrix);
    tmp.position.set(x, 2.5 * s, z); tmp.scale.set(s, s * 1.15, s); tmp.updateMatrix(); crowns.setMatrixAt(k, tmp.matrix);
    crowns.setColorAt(k, tcol.set(['#4f8a4a', '#5e9b51', '#6aa35a', '#3f7a45', '#7fae5f'][k % 5]));
  });
  trunks.castShadow = crowns.castShadow = true;
  world.add(trunks, crowns);
  // tarihî kışla cephesi (ufukta)
  const barracks = new T.Group();
  barracks.position.set(0, 0, -44);
  world.add(barracks);
  facade(barracks, 62, 6.5, 6, '#e6d6b4', '#e6d6b4', 0, 0, 0, 'arch', 2.1, 1.6);
  blk(barracks, 62.4, 0.4, 6.4, mat('#cdb88f'), 0, 6.5, 0);
  // kırma çatı: 45° dönüşü geometriye uygula, yoksa ölçek döndürülmüş piramide binip ufka dev bir üçgen çiziyordu
  const kRoof = cone(barracks, 1, 1, 4, mat('#a5432f', 0.85), 0, 6.9, 0);
  kRoof.geometry.rotateY(Math.PI / 4);
  kRoof.scale.set(44, 2.2, 4.6);
  kRoof.position.y = 6.9 + 1.1;
  facade(barracks, 10, 9, 7.2, '#ead9b4', '#ead9b4', 0, 0, 0.4, 'arch', 2.2, 1.6);
  gable(barracks, 10.4, 2.4, 1, mat('#e0cca2'), 0, 9, 3.6);
  add(barracks, new T.CircleGeometry(0.8, 24), mat('#f6f1e4', 0.6), 0, 10.0, 4.15);
  sign(barracks, 'DAVUTPAŞA KIŞLASI', 7.2, 0, 7.6, 4.05, '#ead9b4', '#5a4632');
  barracks.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // uzak tepeler ve şehir
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI * 0.95 + k * 0.38, r = 150 + (k % 3) * 18;
    const hill = add(world, new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: k % 2 ? '#8fae79' : '#7d9f6c', flatShading: true, roughness: 1 }), Math.cos(a) * r, -6, Math.sin(a) * r);
    hill.scale.set(38 + (k % 4) * 8, 16 + (k % 3) * 6, 26);
  }
  const park=createPark({world,scene,sun,hemi,ground,lawn,plaza,asphalt,walkMat,crowns,treeSpots,
    rnd,light,reduced,tiles,canvasTex,blk,mat,add});

  // ---------- ring otobüsü ----------
  function busModel(color, text) {
    const g = new T.Group();
    blk(g, 3.4, 1.2, 1.3, mat(color, 0.4, 0.15), 0, 0.3, 0);
    blk(g, 3.0, 0.45, 1.32, mat('#22303c', 0.2, 0.3), -0.1, 0.85, 0);
    blk(g, 3.42, 0.12, 1.32, mat('#f4f1e6'), 0, 0.3, 0);
    for (const x of [-1.1, 1.1]) for (const z of [-0.62, 0.62]) {
      const w = add(g, new T.CylinderGeometry(0.28, 0.28, 0.18, 12), mat('#1d1f24', 0.9), x, 0.28, z);
      w.rotation.x = Math.PI / 2;
    }
    add(g, new T.PlaneGeometry(1.1, 0.28), signMat(text, '#1b211e', '#ffd16b'), 1.71, 1.25, 0).rotation.y = Math.PI / 2;
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  const ringSq = board.find((s) => s.type === 'transit' && /Ring/i.test(s.name));
  const ringBus = busModel(ringSq ? ringSq.color : '#1b3a8c', 'RİNG');
  world.add(ringBus);
  // Blender'daki 41AT otobüsü gelince basit kutu otobüsün yerini alır (aynı boy: 3.4 birim)
  loadGLB('./models/arac-41at.glb').then((model) => {
    model.scale.setScalar(3.4 / 1.2);
    model.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    ringBus.clear();
    ringBus.add(model);
  }).catch(() => { /* model yoksa kutu otobüs kalır */ });
  const stopS = (() => { // ring durağının yol üzerindeki karşılığı
    if (!ringSq) return 0;
    const f = tileFrame(ringSq.i);
    const onRoad = f.pos.clone().addScaledVector(f.inward, -(ROAD - (HALF - DEEP / 2)));
    let best = 0, bd = Infinity;
    for (let s = 0; s < 8 * ROAD; s += 0.5) {
      const [x, z] = rectPoint(ROAD, s, -0.85);
      const d = Math.hypot(x - onRoad.x, z - onRoad.z);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  })();
  const bus = { s: stopS - 40, wait: 0, lastStop: -99 };

  // ---------- öğrenciler ----------
  const crowd = [];
  const COUNT = light ? 80 : 170;
  const walkOuter = HALF + WALK / 2, walkInner = INNER - 0.85;
  for (let k = 0; k < COUNT; k++) {
    const roll = rnd();
    const c = { cloth: CLOTHES[k % CLOTHES.length], skin: SKIN[(k * 7) % SKIN.length], bag: BAGS[(k * 5) % BAGS.length], phase: rnd() * 10, h: 0.92 + rnd() * 0.16 };
    if (roll < 0.36) Object.assign(c, { kind: 'loop', a: walkOuter, s: rnd() * 8 * walkOuter, v: (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 0.6), lat: (rnd() - 0.5) * 1.1 });
    else if (roll < 0.62) Object.assign(c, { kind: 'loop', a: walkInner, s: rnd() * 8 * walkInner, v: (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 0.6), lat: (rnd() - 0.5) * 0.9 });
    else if (roll < 0.74) Object.assign(c, { kind: 'path', corner: k % 4, u: rnd(), v: (0.05 + rnd() * 0.04) * (rnd() < 0.5 ? -1 : 1), lat: (rnd() - 0.5) * 0.8 });
    else Object.assign(c, { kind: 'idle' });
    crowd.push(c);
  }
  // durağan kümeler: 21co terası, ring durağı, dedikodu bankları, festival, çimler
  const spots = [];
  const tileOut = (i, extra) => { const f = tileFrame(i); return f.pos.clone().addScaledVector(f.inward, -(f.d / 2 + extra)); };
  for (const sq of board) {
    if (/^21co$/i.test(sq.name)) spots.push([tileOut(sq.i, 0.6), 6, 0.9]);
    if (sq.type === 'transit') spots.push([tileOut(sq.i, 0.7), 4, 0.8]);
    if (sq.type === 'chest') spots.push([tileOut(sq.i, 0.6), 3, 0.7]);
    if (/Festival/.test(sq.name)) spots.push([tileOut(sq.i, 0.8), 8, 1.1]);
    if (/Kütüphane|Yemekhane/.test(sq.name)) spots.push([tileOut(sq.i, 0.6), 3, 0.7]);
    if (sq.type === 'go') spots.push([tileOut(sq.i, 1.2), 4, 1.0]);
  }
  // çim üzerinde küçük öğrenci grupları (yollardan uzak) + kulüp masası başında birer kişi
  for (const [x, z] of [[-7.5, -4], [7.2, -4.6], [-9, 3.2], [9.5, 2.5]]) spots.push([V(x, 0, z), 3, 0.75, true]);
  spots.push([V(-6.2, 0, -8.2), 1, 0.1], [V(6.4, 0, -8.4), 1, 0.1], [V(10.4, 0, 8), 1, 0.1]);
  const idle = crowd.filter((c) => c.kind === 'idle');
  let at = 0;
  for (const [p, n, r, sit] of spots) {
    for (let k = 0; k < n && at < idle.length; k++, at++) {
      const a = (k / n) * Math.PI * 2 + rnd() * 0.4;
      Object.assign(idle[at], { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, face: Math.atan2(-Math.cos(a), -Math.sin(a)), sit: !!sit });
    }
  }
  for (; at < idle.length; at++) Object.assign(idle[at], { kind: 'loop', a: walkOuter, s: rnd() * 8 * walkOuter, v: 1, lat: 0.4 });
  const bodyMesh = new T.InstancedMesh(new T.CapsuleGeometry(0.17, 0.42, 3, 8), new T.MeshStandardMaterial({ roughness: 0.85 }), COUNT);
  const headMesh = new T.InstancedMesh(new T.SphereGeometry(0.15, 10, 8), new T.MeshStandardMaterial({ roughness: 0.7 }), COUNT);
  const bagMesh = new T.InstancedMesh(new T.BoxGeometry(0.24, 0.28, 0.12), new T.MeshStandardMaterial({ roughness: 0.8 }), COUNT);
  crowd.forEach((c, k) => {
    bodyMesh.setColorAt(k, tcol.set(c.cloth)); headMesh.setColorAt(k, tcol.set(c.skin)); bagMesh.setColorAt(k, tcol.set(c.bag));
  });
  for (const m of [bodyMesh, headMesh, bagMesh]) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; world.add(m); }
  function updateCrowd(dt, time) {
    const move = reduced ? 0 : dt;
    crowd.forEach((c, k) => {
      let x, z, dx, dz, walking = true;
      if (c.kind === 'loop') {
        c.s += c.v * move;
        [x, z, dx, dz] = rectPoint(c.a, c.s, c.lat);
        if (c.v < 0) { dx = -dx; dz = -dz; }
      } else if (c.kind === 'path') {
        c.u += c.v * move;
        if (c.u > 1 || c.u < 0) { c.v = -c.v; c.u = Math.min(1, Math.max(0, c.u)); }
        const sx = c.corner % 2 ? 1 : -1, sz = c.corner < 2 ? 1 : -1, L = INNER - 2.2;
        const ex = sx * 4.6 * Math.SQRT1_2, ez = sz * 4.6 * Math.SQRT1_2 - 1.2;
        x = sx * L + (ex - sx * L) * c.u + c.lat * sz * Math.SQRT1_2; z = sz * L + (ez - sz * L) * c.u - c.lat * sx * Math.SQRT1_2;
        dx = (ex - sx * L) * Math.sign(c.v); dz = (ez - sz * L) * Math.sign(c.v);
      } else {
        x = c.x; z = c.z; walking = false;
        dx = Math.sin(c.face + Math.sin(time * 0.6 + c.phase) * 0.25); dz = Math.cos(c.face + Math.sin(time * 0.6 + c.phase) * 0.25);
      }
      if(park.queue && k<12) {
        const {pos,inward,d}=park.queue;
        const side=(k%6-2.5)*.47,dist=d/2+.4+Math.floor(k/6)*.58;
        x=pos.x-inward.x*dist+inward.z*side; z=pos.z-inward.z*dist-inward.x*side;
        walking=false;dx=-inward.x;dz=-inward.z;
      }
      const yaw = Math.atan2(dx, dz);
      const bob = walking && !reduced ? Math.abs(Math.sin(time * 7 + c.phase)) * 0.06 : 0;
      const sway = walking && !reduced ? Math.sin(time * 7 + c.phase) * 0.06 : 0;
      const base = c.sit ? -0.32 : 0;
      tmp.rotation.set(0, yaw, sway);
      tmp.scale.set(1, c.h, 1);
      tmp.position.set(x, base + 0.47 * c.h + bob, z); tmp.updateMatrix(); bodyMesh.setMatrixAt(k, tmp.matrix);
      tmp.scale.setScalar(1);
      tmp.position.set(x, base + 0.98 * c.h + bob, z); tmp.updateMatrix(); headMesh.setMatrixAt(k, tmp.matrix);
      tmp.position.set(x - Math.sin(yaw) * 0.2, base + 0.62 * c.h + bob, z - Math.cos(yaw) * 0.2); tmp.updateMatrix(); bagMesh.setMatrixAt(k, tmp.matrix);
    });
    bodyMesh.instanceMatrix.needsUpdate = headMesh.instanceMatrix.needsUpdate = bagMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- seçim çerçevesi ----------
  const frame = new T.Group();
  const frameMat = new T.MeshBasicMaterial({ color: '#ffcf3d', toneMapped: false });
  const bars = [0, 1, 2, 3].map(() => add(frame, new T.BoxGeometry(1, 0.08, 1), frameMat));
  frame.visible = false;
  world.add(frame);
  function showFrame(i, color) {
    if (i == null) { frame.visible = false; return; }
    const { f } = tiles[i];
    frame.visible = true;
    frameMat.color.set(color || '#ffcf3d');
    frame.position.set(f.pos.x, SLAB + 0.06, f.pos.z);
    frame.rotation.y = f.rot;
    const w = f.w, d = f.d, t = 0.16;
    bars[0].scale.set(w, 1, t); bars[0].position.set(0, 0, -d / 2 + t / 2);
    bars[1].scale.set(w, 1, t); bars[1].position.set(0, 0, d / 2 - t / 2);
    bars[2].scale.set(t, 1, d); bars[2].position.set(-w / 2 + t / 2, 0, 0);
    bars[3].scale.set(t, 1, d); bars[3].position.set(w / 2 - t / 2, 0, 0);
  }

  // ---------- mülk durumu: bayrak, ev/otel, ipotek ----------
  const houseBody = mat('#2e8a4f', 0.7), houseRoof = mat('#1f5f37', 0.7), hotelMat = mat('#c8342b', 0.65);
  const houseModels = { ev: null, otel: null }; // Blender: public/models/ev.glb, otel.glb
  for (const key of Object.keys(houseModels)) {
    loadGLB(`./models/${key}.glb`).then((m) => {
      houseModels[key] = m;
      for (const t of tiles) if (t.houseCount > 0) setBuildings(t, t.houseCount);
      needShadow = true;
    }).catch(() => { /* model yoksa basit ev/otel kalır */ });
  }
  function setBuildings(t, n) {
    for (const m of t.houses) t.g.remove(m);
    t.houses = [];
    const z = -t.f.d / 2 + 0.42;
    if (n === 5) {
      let h;
      if (houseModels.otel) h = houseModels.otel.clone();
      else { h = new T.Group(); blk(h, 1.5, 0.62, 0.5, hotelMat); gable(h, 1.5, 0.3, 0.52, mat('#8f211b'), 0, 0.62, 0); }
      h.position.set(0, SLAB, z); t.g.add(h); t.houses.push(h);
    } else {
      for (let k = 0; k < n; k++) {
        let h;
        if (houseModels.ev) h = houseModels.ev.clone();
        else { h = new T.Group(); blk(h, 0.42, 0.36, 0.38, houseBody); cone(h, 0.36, 0.26, 4, houseRoof, 0, 0.36, 0, Math.PI / 4); }
        h.position.set(-1.05 + k * 0.7, SLAB, z); t.g.add(h); t.houses.push(h);
      }
    }
    for (const h of t.houses) h.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }
  // Binaların arka bölümüne katlar ekle. Model yeniden yüklendiğinde ölçüleri yenile.
  function development(t,owner,n) {
    if(t.extension) {
      t.g.remove(t.extension);
      t.extension.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      t.extension=null;
    }
    if(!owner||t.f.corner)return;
    const group=new T.Group();
    t.g.add(group); t.extension=group;
    const building=t.building;
    building.updateWorldMatrix(true,true);
    const bounds=new T.Box3().setFromObject(building);
    const top=Math.max(1.5,bounds.max.y),base=building.position.z;
    const paint=mat(t.mortgaged?'#717681':owner.color);
    const gold=mat('#ffc34c',.28,.34);
    const signBoard=sign(group,owner.name,2.6,0,1.65,base-.39,'#10213a',owner.color,Math.PI);
    signBoard.material.side=T.DoubleSide;
    for(const x of [-1,1])blk(group,.055,1.54,.055,paint,x,0,base-.38);
    blk(group,2.52,.16,1.95,paint,0,top,base+1.52);
    if(n){
      const facade=wallMat(n===5?'#fff0c1':'#dbedfa');
      const layers=n===5?6:n;
      for(let j=0;j<layers;j++){
        const w=j>3?1.62:2.25;
        blk(group,w,.72,1.66,facade,0,top+.16+j*.82,base+1.55);
        blk(group,w+.16,.1,1.82,n===5?gold:paint,0,top+.88+j*.82,base+1.55);
      }
      if(n===5) {
        const neon=mat('#f9c64c',.3,0,{key:'hotel',props:{emissive:new T.Color('#ffa52b'),emissiveIntensity:1.2}});
        blk(group,.085,2.3,.08,neon,.86,top+2.7,base+.69);
        sign(group,'★ OTEL ★',2.32,0,top+5.33,base+1,'#342445','#ffe78a',Math.PI);
      }
    }
    group.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  }

  function amount(id,value){
    const entry=pawns.get(id);
    if(!entry||reduced)return;
    const emoji=typeof value==='string';
    const tex=canvasTex(384,112,(c,w,h)=>{
      if(!emoji){c.fillStyle=value>0?'#006644':'#ac2642';roundRect(c,1,1,w-2,h-2,32);c.fill();}
      c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
      c.font=emoji?'90px "Segoe UI Emoji"':'800 56px '+FONT;
      c.fillText(emoji?value:(value>0?'+':'')+value.toLocaleString('tr-TR')+' YL',w/2,h/2,w-22);
    });
    const label=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,depthWrite:false,transparent:true}));
    label.renderOrder=100;world.add(label);
    const scale=clamp(camPos.distanceTo(camLook)/50,.6,1.6);
    label.scale.set(5*scale,1.46*scale,1);
    flash(1.65,k=>{
      label.position.copy(entry.piece.position);label.position.y+=2.8+3*ease(k);
      label.material.opacity=Math.min(1,(1-k)*4);
    },()=>{world.remove(label);label.material.dispose();tex.dispose();});
  }
  const coinGeo=new T.CylinderGeometry(.21,.21,.07,12);
  const coinMat=new T.MeshStandardMaterial({color:'#ffc636',emissive:'#ae6114',metalness:.45,roughness:.25});
  function transfer({from,to}) {
    const a=pawns.get(from)?.piece.position.clone(),b=pawns.get(to)?.piece.position.clone();
    if(!a||!b||reduced)return;
    for(let i=0;i<9;i++){
      const coin=add(world,coinGeo,coinMat,a.x,a.y,a.z);
      flash(1.25,k=>{
        const t=clamp(k*1.5-i*.06,0,1);
        coin.position.lerpVectors(a,b,t);coin.position.y+=1+Math.sin(Math.PI*t)*(3+i*.19);
        coin.rotation.x=t*13;coin.rotation.z=i+t*5;
      },()=>world.remove(coin));
    }
  }
  function deckPoint(deck){
    const v=decks[deck]?.position.clone().project(camera);
    if(!v||Math.abs(v.x)>1||Math.abs(v.y)>1)return null;
    const r=host.getBoundingClientRect();
    return {x:r.left+(1+v.x)*r.width/2-innerWidth/2,y:r.top+(1-v.y)*r.height/2-innerHeight/2};
  }
  function setOwner(t, owner, mortgaged) {
    if (!t.flag) {
      const flag = new T.Group();
      cyl(flag, 0.035, 0.035, 1.7, 6, mat('#d9d6cf', 0.4, 0.6), 0, 0, 0);
      const cloth = add(flag, new T.PlaneGeometry(0.75, 0.46), new T.MeshStandardMaterial({ color: '#ffffff', side: T.DoubleSide, roughness: 0.8 }), 0.39, 1.45, 0);
      flag.userData.cloth = cloth;
      flag.position.set(t.f.corner ? 0 : t.f.w / 2 - 0.3, SLAB, t.f.d / 2 - 0.3);
      flag.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      t.g.add(flag);
      t.flag = flag;
    }
    t.flag.visible = !!owner;
    if (owner) t.flag.userData.cloth.material.color.set(owner.color);
    t.flag.userData.cloth.position.y = mortgaged ? 0.85 : 1.45; // ipotekte yarıya iner
    t.slabMat.color.set(owner ? owner.color : '#cbbf9f');
    t.labelMat.color.set(mortgaged ? '#9a9a9a' : '#ffffff');
    greyBuilding(t.building, mortgaged);
  }
  function greyBuilding(b, mortgaged) {
    const grey = mat('#a3a3a3', 0.9);
    b.traverse((o) => {
      if (!o.isMesh || o.material.isMeshBasicMaterial) return;
      if (mortgaged && !o.userData.ownMat) {
        o.userData.ownMat = o.material;
        o.material = Array.isArray(o.material) ? o.material.map(() => grey) : grey;
      }
      else if (!mortgaged && o.userData.ownMat) { o.material = o.userData.ownMat; delete o.userData.ownMat; }
    });
  }
  // Blender binası gelince prosedürel binanın yerini alır; ad tabelası YTÜ yön tabelası renginde
  function swapBuilding(t, model) {
    const b = t.building;
    b.traverse((o) => { if (o.isMesh) { const k = pickables.indexOf(o); if (k >= 0) pickables.splice(k, 1); } });
    b.clear();
    b.add(model);
    park.register(model);
    b.updateMatrixWorld(true);
    let spot = null;
    model.traverse((o) => { if (!spot && /^tabela/.test(o.name)) spot = o; });
    if (spot) {
      const at = spot.getWorldPosition(V());
      b.worldToLocal(at);
      const width = spot.scale.x || 2.2;
      sign(b, upper(t.sq.short || t.sq.name), width, at.x, at.y, at.z + 0.03, '#1d3a8c', '#ffd84a');
    }
    b.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.tile = t.sq.i; pickables.push(o); } });
    if (t.mortgaged) greyBuilding(b, true);
    if(t.owner) development(t,t.owner,t.houseCount);
    needShadow = true;
  }
  for (const t of tiles) {
    if (t.sq.type !== 'property'||t.sq.i===39) continue; // Çukursaray kodla çiziliyor
    loadGLB(`./models/bina-${t.sq.i}.glb`).then((m) => swapBuilding(t, m)).catch(() => { /* model yoksa prosedürel bina kalır */ });
  }

  // ---------- piyonlar ----------
  const pawns = new Map(); // id -> { piece, tag, idx, slot, from, to, t0, dur, arc }
  const meRing = add(world, new T.TorusGeometry(0.72, 0.06, 8, 32), new T.MeshBasicMaterial({ color: '#ffcf3d', toneMapped: false }));
  meRing.rotation.x = -Math.PI / 2; meRing.visible = false;
  const turnRing = add(world, new T.RingGeometry(0.8, 1.05, 36), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, toneMapped: false, side: T.DoubleSide }));
  turnRing.rotation.x = -Math.PI / 2; turnRing.visible = false;
  function nameTag(name, color) {
    const tex = canvasTex(256, 64, (c, w, h) => {
      c.font = `800 30px ${FONT}`;
      const tw = Math.min(w - 8, c.measureText(name).width + 40);
      c.fillStyle = 'rgba(255,250,240,.94)'; roundRect(c, (w - tw) / 2, 6, tw, h - 12, 18); c.fill();
      c.fillStyle = color; c.beginPath(); c.arc((w - tw) / 2 + 18, h / 2, 8, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#17181c'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(name, w / 2 + 8, h / 2 + 1, tw - 36);
    });
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false }));
    s.scale.set(2.4, 0.6, 1);
    s.renderOrder = 10;
    return s;
  }
  function slotPos(i, slot) {
    const { f } = tiles[i], [dx, dz] = SLOTS[slot % SLOTS.length];
    return f.pos.clone().add(V(dx * 0.42, SLAB, dz * 0.42));
  }
  function orientPiece(entry, i) {
    const { f } = tiles[i];
    if (entry.vehicle) entry.piece.rotation.y = Math.atan2(-f.travel.z, f.travel.x);
    else entry.piece.rotation.y = Math.atan2(f.inward.x, f.inward.z);
  }
  let focusId = null, focusUntil = 0, needShadow = true;
  function syncPawns(view) {
    const s = view.state;
    const show = s && (mode === 'game' ? s.phase !== 'lobby' : s.phase === 'lobby');
    const seen = new Set(), byCell = {};
    if (show) {
      for (const p of s.players) {
        if (p.bankrupt) continue;
        const i = mode === 'game' ? (view.shown[p.id] ?? p.pos) : 0;
        const slot = (byCell[i] = (byCell[i] ?? -1) + 1);
        seen.add(p.id);
        let e = pawns.get(p.id);
        const key = pieceKey(p);
        if (e && (e.key !== key || e.color !== p.color)) { world.remove(e.piece, e.tag); disposePiece(e.piece); pawns.delete(p.id); e = null; }
        if (!e) {
          const piece = createPiece(key, p.color);
          const figure = piece.children.find((o) => o.isGroup);
          const vehicle = key === 'bus' || key === 'train';
          if (figure) figure.rotation.set(0, vehicle ? 0 : -0.25, 0);
          piece.scale.setScalar(1.2);
          piece.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          const tag = nameTag(p.name, p.color);
          world.add(piece, tag);
          e = { piece, tag, key, color: p.color, vehicle, idx: i, slot, t0: 0, dur: 0, arc: 0, from: slotPos(i, slot), to: slotPos(i, slot) }; // arc yoksa y NaN olup piyon kayboluyordu
          piece.position.copy(e.to);
          orientPiece(e, i);
          pawns.set(p.id, e);
          needShadow = true;
        }
        if (e.idx !== i || e.slot !== slot) {
          const steps = (i - e.idx + 40) % 40;
          e.from = e.piece.position.clone();
          e.to = slotPos(i, slot);
          e.t0 = clock;
          e.dur = reduced || document.hidden ? 0 : (steps <= 1 ? .3 : .95)/(view.settings?.speed||1);
          e.arc = steps === 1 ? 0.7 : steps === 0 ? 0.2 : 3.2;
          if (steps) { focusId = p.id; focusUntil = clock + 1.65/(view.settings?.speed||1); }
          if (mode === 'game' && e.idx === 39 && i === 0 && steps === 1) effect('go');
          e.idx = i; e.slot = slot;
          orientPiece(e, i);
        }
        e.me = p.id === view.me;
      }
    }
    for (const [id, e] of pawns) {
      if (seen.has(id)) continue;
      world.remove(e.piece, e.tag); disposePiece(e.piece); e.tag.material.map.dispose(); e.tag.material.dispose();
      pawns.delete(id);
    }
  }
  const crown=new T.Group();
  const crownGold=new T.MeshStandardMaterial({color:'#ffcd33',emissive:'#bb6400',emissiveIntensity:.66});
  cyl(crown,.4,.35,.17,12,crownGold,0,0,0);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    cone(crown,.145,.36,4,crownGold,.31*Math.sin(a),.13,.31*Math.cos(a));
  }
  world.add(crown);
  let leaderId;
  function animatePawns() {
    const first=pawns.get(leaderId);
    crown.visible=!!first && mode==='game';
    if(first) {
      crown.position.copy(first.piece.position);crown.position.y+=2.65;
      if(!reduced)crown.rotation.y=clock;
    }
    let moving = false;
    for (const e of pawns.values()) {
      const k = e.dur ? Math.min(1, (clock - e.t0) / e.dur) : 1;
      if (k < 1) moving = true;
      e.piece.position.lerpVectors(e.from, e.to, k);
      e.piece.position.y = SLAB + Math.sin(Math.PI * k) * e.arc;
      e.tag.position.set(e.piece.position.x, e.piece.position.y + 2.05, e.piece.position.z);
    }
    if (moving) needShadow = true;
    const view = lastView;
    const meE = view && pawns.get(view.me);
    meRing.visible = !!meE && mode === 'game';
    if (meE) meRing.position.set(meE.piece.position.x, SLAB + 0.03, meE.piece.position.z);
    const cur = view && view.state && view.state.phase === 'playing' && pawns.get(view.state.current);
    turnRing.visible = !!cur && mode === 'game';
    if (cur) {
      turnRing.position.set(cur.piece.position.x, SLAB + 0.02, cur.piece.position.z);
      const pulse = reduced ? 1 : 1 + Math.sin(clock * 4) * 0.12;
      turnRing.scale.setScalar(pulse);
      turnRing.material.color.set(cur.color);
    }
  }

  // ---------- kısa görsel sürprizler ----------
  const CONF = 260;
  const confetti = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1 }), CONF);
  confetti.instanceMatrix.setUsage(T.DynamicDrawUsage);
  confetti.frustumCulled = false;
  const parts = Array.from({ length: CONF }, () => ({ life: 0, p: V(), v: V(), r: V(), s: V(1, 1, 1), spin: 0, grav: 9 }));
  parts.forEach((_, k) => confetti.setColorAt(k, tcol.set('#ffffff')));
  world.add(confetti);
  let nextPart = 0;
  function burst(at, colors, n, opts = {}) {
    for (let k = 0; k < n; k++) {
      const q = parts[nextPart], idx = nextPart;
      nextPart = (nextPart + 1) % CONF;
      q.life = (opts.life || 1.3) * (0.7 + Math.random() * 0.5);
      q.p.copy(at).add(V((Math.random() - 0.5) * (opts.spread || 1), 0, (Math.random() - 0.5) * (opts.spread || 1)));
      const sp = opts.speed || 5;
      q.v.set((Math.random() - 0.5) * sp, sp * (0.7 + Math.random() * 0.6), (Math.random() - 0.5) * sp);
      q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      q.spin = 4 + Math.random() * 8;
      q.s.set(...(opts.size || [0.18, 0.02, 0.1]));
      q.grav = opts.grav ?? 9;
      confetti.setColorAt(idx, tcol.set(colors[k % colors.length]));
    }
    confetti.instanceColor.needsUpdate = true;
  }
  function updateParticles(dt) {
    parts.forEach((q, k) => {
      if (q.life <= 0) { tmp.scale.setScalar(0); tmp.position.set(0, -50, 0); tmp.updateMatrix(); confetti.setMatrixAt(k, tmp.matrix); return; }
      q.life -= dt;
      q.v.y -= q.grav * dt; q.v.multiplyScalar(1 - 1.6 * dt);
      q.p.addScaledVector(q.v, dt);
      if (q.p.y < 0.25) { q.p.y = 0.25; q.v.set(0, 0, 0); }
      q.r.x += q.spin * dt; q.r.z += q.spin * 0.7 * dt;
      tmp.position.copy(q.p); tmp.rotation.set(q.r.x, q.r.y, q.r.z); tmp.scale.copy(q.s).multiplyScalar(Math.min(1, q.life * 3));
      tmp.updateMatrix(); confetti.setMatrixAt(k, tmp.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
  }
  const flashes = []; // { obj, t0, dur, update(k) }
  const beam = add(world, new T.CylinderGeometry(0.6, 2.4, 14, 24, 1, true), new T.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
  beam.visible = false;
  const siren = new T.PointLight('#ff3030', 0, 14, 1.5);
  world.add(siren);
  const pigeons = new T.Group();
  const pigeonMat = mat('#6f747c', 0.8);
  for (let k = 0; k < 9; k++) {
    const p = new T.Group();
    add(p, new T.BoxGeometry(0.16, 0.12, 0.34), pigeonMat);
    const l = add(p, new T.BoxGeometry(0.42, 0.02, 0.16), pigeonMat, -0.22, 0.03, 0); const r = add(p, new T.BoxGeometry(0.42, 0.02, 0.16), pigeonMat, 0.22, 0.03, 0);
    p.userData = { l, r, off: V((k % 3 - 1) * 1.1 + Math.random() * 0.4, (Math.random() - 0.5) * 0.8, Math.floor(k / 3) * 1.0), ph: Math.random() * 6 };
    pigeons.add(p);
  }
  pigeons.visible = false;
  world.add(pigeons);
  function flash(dur, update, done) { flashes.push({ t0: clock, dur, update, done }); }
  function tileTop(i, y = 0.6) { const { f } = tiles[i]; return V(f.pos.x, SLAB + y, f.pos.z); }
  function groupColor(i) { const sq = board[i]; return sq.group ? groups[sq.group].color : sq.color || '#ffcf3d'; }
  function effect(kind, arg) {
    if (!attachedMode || mode !== 'game') return;
    const quiet = reduced || document.hidden;
    if (kind === 'purchase' && tiles[arg]) {
      if (!quiet) burst(tileTop(arg), [groupColor(arg), '#ffcf3d', '#ffffff'], 46, { speed: 6, life: 1.4 });
      const t = tiles[arg];
      if (t.flag && !quiet) flash(0.9, (k) => { t.flag.scale.y = ease(k); }, () => { t.flag.scale.y = 1; });
    } else if (kind === 'rent' && tiles[arg]) {
      if (!quiet) burst(tileTop(arg, 1.2), ['#f2b134', '#ffd86b', '#c99419'], 22, { speed: 4, life: 1.1, size: [0.26, 0.05, 0.26] });
    } else if (kind === 'auction' && tiles[arg]) {
      const p = tileTop(arg, 7);
      beam.position.copy(p); beam.visible = true;
      if (!quiet) burst(tileTop(arg), ['#ffcf3d', '#ffffff'], 30, { speed: 5 });
      flash(quiet ? 0.6 : 1.6, (k) => { beam.material.opacity = Math.sin(Math.PI * k) * 0.32; }, () => { beam.visible = false; });
    } else if (kind === 'build' && tiles[arg]) {
      const t = tiles[arg];
      if (!quiet) {
        burst(tileTop(arg, 0.3).addScaledVector(t.f.inward, t.f.d / 2 - 0.5), ['#d9d3c5', '#bdb6a6'], 16, { speed: 2.4, life: 0.8, size: [0.22, 0.22, 0.22], grav: -0.5 });
        for (const h of t.houses) flash(0.45, (k) => h.scale.setScalar(0.4 + ease(k) * 0.6), () => h.scale.setScalar(1));
      }
    } else if (kind === 'card') {
      const d = decks[arg === 'chest' ? 'chest' : 'chance'];
      if (!quiet) burst(d.position.clone().add(V(0, 0.6, 0)), ['#ffffff', '#f5efdc', arg === 'chest' ? '#8fcde9' : '#f6a33a'], 14, { speed: 3.4, life: 1.5, size: [0.5, 0.01, 0.34], grav: 2.2 });
      if (!quiet) flash(0.9, (k) => { d.position.y = Math.sin(Math.PI * k) * 0.25; }, () => { d.position.y = 0; });
    } else if (kind === 'jail') {
      const jail = board.findIndex((s) => s.type === 'jail');
      siren.position.copy(tileTop(jail, 3));
      flash(quiet ? 0.5 : 1.6, (k) => {
        siren.intensity = 60 * Math.sin(Math.PI * k);
        siren.color.set(Math.floor(k * 10) % 2 ? '#2f6bff' : '#ff3030');
      }, () => { siren.intensity = 0; });
    } else if (kind === 'go') {
      if (!quiet) burst(tileTop(0), ['#c8342b', '#2366a8', '#ffcf3d', '#ffffff'], 40, { speed: 6 });
    } else if (kind === 'doubles') {
      if (quiet || pigeons.visible) return;
      pigeons.visible = true;
      const a = Math.random() * Math.PI * 2, from = V(Math.cos(a) * 34, 3, Math.sin(a) * 34), to = V(-Math.cos(a) * 34, 9, -Math.sin(a) * 34);
      const dir = Math.atan2(to.x - from.x, to.z - from.z);
      flash(3.6, (k) => {
        pigeons.position.lerpVectors(from, to, k);
        pigeons.position.y = 3 + Math.sin(Math.PI * k) * 5 + k * 3;
        pigeons.rotation.y = dir;
        for (const p of pigeons.children) {
          p.position.copy(p.userData.off);
          const f = Math.sin(clock * 22 + p.userData.ph) * 0.7;
          p.userData.l.rotation.z = f; p.userData.r.rotation.z = -f;
        }
      }, () => { pigeons.visible = false; });
    }
  }
  function updateFlashes() {
    for (let k = flashes.length - 1; k >= 0; k--) {
      const f = flashes[k], q = Math.min(1, (clock - f.t0) / f.dur);
      f.update(q);
      if (q >= 1) { f.done && f.done(); flashes.splice(k, 1); }
    }
  }

  // ---------- zar atışı ----------
  function roll(vals, spin) {
    if (!vals) return;
    diceChip.textContent = `Zar ${vals[0]} + ${vals[1]}${vals[0] === vals[1] ? ' · çift' : ''}`;
    diceChip.classList.add('on');
    vals.forEach((v, k) => {
      const d = dice[k];
      d.from.copy(d.mesh.quaternion);
      const side=k?1:-1;
      d.mesh.position.set(side*2.1,.66,d.base.z+3.25);
      d.velocity=V(-side*4.9,16.2,-5.65);
      setDie(d, v, (Math.random() - 0.5) * 0.9);
      d.t = spin && !reduced && !document.hidden ? 0 : 1;
      d.spinAxis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    });
    if (spin && vals[0] === vals[1]) setTimeout(() => effect('doubles'), 700/(lastView?.settings?.speed||1));
  }
  const qSpin = new T.Quaternion();
  // Kısa alt adımlar, düşük kare hızında da zarların birbirinin içinden geçmesini önler.
  // Çarpışma için yuvarlatılmış hacim kullanılır. Son yüz sunucunun zarına sabitlenir.
  const normal=V(),relative=V();
  function updateDice(dt) {
    if(dice.every(d=>d.t>=1)){
      for(const d of dice){d.mesh.quaternion.copy(d.q);d.mesh.position.copy(d.base);}
      return;
    }
    let remain=dt*(lastView?.settings?.speed||1);
    while(remain>0){
      const step=Math.min(remain,1/120);
      remain-=step;
      for(const d of dice) {
        d.t=Math.min(1,d.t+step/.9);
        const v=d.velocity,p=d.mesh.position;
        v.y-=73*step;
        p.addScaledVector(v,step);
        qSpin.setFromAxisAngle(d.spinAxis,(1-ease(d.t))*Math.PI*6);
        const q=d.mesh.quaternion.copy(d.q).premultiply(qSpin);
        const floor=.5*(Math.abs(2*(q.x*q.y+q.w*q.z))+Math.abs(1-2*(q.x*q.x+q.z*q.z))+Math.abs(2*(q.y*q.z-q.w*q.x)));
        if(p.y<floor) {
          p.y=floor;
          if(v.y<0){
            v.y=Math.abs(v.y)>.85?-v.y*.55:0;
            v.x*=.6;v.z*=.67;
          }
        }
        if(d.t>.84){
          const settle=(d.t-.84)/.16;
          p.lerp(d.base,1-Math.exp(-step*settle*70));
        }
      }
      const [a,b]=dice;
      normal.subVectors(b.mesh.position,a.mesh.position);
      const dist=normal.length();
      if(dist>0 && dist<1.42){
        normal.divideScalar(dist);
        const closing=relative.subVectors(b.velocity,a.velocity).dot(normal);
        if(closing<0) {
          const impulse=-.69*closing;
          a.velocity.addScaledVector(normal,-impulse);
          b.velocity.addScaledVector(normal,impulse);
        }
        a.mesh.position.addScaledVector(normal,-(1.42-dist)/2);
        b.mesh.position.addScaledVector(normal,(1.42-dist)/2);
      }
    }
    needShadow=true;
  }

  // ---------- kamera ----------
  let mode = 'showcase', camMode = localStorage.getItem('kb_cam') === 'follow' ? 'follow' : 'overview';
  let tourPaused = reduced;
  let yaw = 0, orbit = 0.6, cursor = null, hover = null, attachedMode = null;
  // serbest kamera: eğim (sürükle yukarı/aşağı), yakınlık (tekerlek/iki parmak), kaydırma (sağ tık / Shift + sürükle)
  let pitchAdj = 0, zoom = 1;
  const pan = V();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const camPos = V(0, 70, 70), camLook = V(0, 0, 0), wantPos = V(), wantLook = V();
  let snapCam = true;
  function setCamMode(m) {
    camMode = m;
    localStorage.setItem('kb_cam', m);
    btnOverview.setAttribute('aria-pressed', String(m === 'overview'));
    btnFollow.setAttribute('aria-pressed', String(m === 'follow'));
    btnOverview.classList.toggle('on', m === 'overview');
    btnFollow.classList.toggle('on', m === 'follow');
    yaw = 0; pitchAdj = 0; zoom = 1; // genel plandaki yakınlık/dönüş piyon izlemeye taşınmasın
    if (m === 'overview') pan.set(0, 0, 0);
  }
  setCamMode(camMode);
  btnOverview.addEventListener('click', () => setCamMode('overview'));
  btnFollow.addEventListener('click', () => setCamMode('follow'));
  btnLeft.addEventListener('click', () => { yaw -= Math.PI / 4; });
  btnRight.addEventListener('click', () => { yaw += Math.PI / 4; });
  function fitDistance(radius, pitch) {
    const vHalf = T.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    const half = Math.min(vHalf, hHalf);
    return (radius / Math.tan(half)) * (half === vHalf ? 0.62 + 0.38 * Math.cos(pitch) : 1) + radius * 0.35;
  }
  function desiredCamera(dt) {
    if (mode === 'showcase') {
      if (!tourPaused) orbit += dt * 0.035;
      const pitch = 0.5, dist = Math.max(62, fitDistance(34, pitch) * (camera.aspect < 1.3 ? 1.06 : 0.85));
      wantLook.set(0, 2, 0);
      wantPos.set(Math.sin(orbit) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(orbit) * Math.cos(pitch) * dist);
      return;
    }
    const focusTile = cursor ?? null;
    const tracking=!reduced && lastView?.settings?.cinema && clock<focusUntil && focusId && cursor==null;
    if (camMode === 'overview' && focusTile == null && !tracking) {
      const pitch = clamp(0.92 + pitchAdj, 0.1, 1.53), dist = fitDistance(camera.aspect > 1 ? 29 : 27, 0.92) * zoom;
      wantLook.set(0, 0, 1.5).add(pan);
      wantPos.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist).add(wantLook);
      return;
    }
    let target, inward;
    if (focusTile != null) { target = tileTop(focusTile, 0); inward = tiles[focusTile].f.inward; }
    else {
      const s = lastView && lastView.state;
      const id = focusId && clock < focusUntil ? focusId : s && s.current;
      const e = pawns.get(id) || pawns.get(lastView && lastView.me);
      if (!e) { target = V(0, 0, 0); inward = V(0, 0, -1); }
      else { target = e.piece.position.clone(); target.y = 0; inward = tiles[e.idx].f.inward; }
    }
    const dir = inward.clone().applyAxisAngle(V(0, 1, 0), yaw);
    const back = (camera.aspect < 1 ? 18 : 13)*(tracking?1.38:1); // piyon ve çevresindeki kareler birlikte görünsün
    const pitch = clamp(Math.atan(0.78) + pitchAdj, 0.1, 1.53), rad = Math.hypot(back, back * 0.78) * clamp(zoom, 0.75, 2); // piyon hep görünsün
    wantLook.copy(target).addScaledVector(inward, -1.6).add(V(0, 1.2, 0));
    wantPos.copy(target).addScaledVector(dir, Math.cos(pitch) * rad).add(V(0, Math.sin(pitch) * rad, 0));
  }

  // ---------- etkileşim: dokun, sürükle, klavye ----------
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.tile : null;
  }
  let drag = null;
  const touches = new Map();
  let pinch = null;
  const pinchInfo = () => {
    const [a, b] = [...touches.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, y: (a.y + b.y) / 2, a: Math.atan2(b.y - a.y, b.x - a.x) };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'game') return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { const p = pinchInfo(); pinch = { d0: p.d, y0: p.y, a0: p.a, zoom0: zoom, pitch0: pitchAdj, yaw0: yaw }; drag = null; return; }
    // telefonda tek parmak harita gibi kaydırır; döndürme/eğme iki parmakla
    drag = { x: e.clientX, y: e.clientY, moved: false, yaw0: yaw, pitch0: pitchAdj, pan0: pan.clone(),
      panning: e.button === 2 || e.shiftKey || (e.pointerType === 'touch' && camMode === 'overview') };
  });
  canvas.addEventListener('contextmenu', (e) => { if (mode === 'game') e.preventDefault(); });
  canvas.addEventListener('wheel', (e) => {
    if (mode !== 'game') return;
    e.preventDefault();
    zoom = clamp(zoom * Math.exp(e.deltaY * 0.0012), 0.2, 2.6);
  }, { passive: false });
  const dropTouch = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
  canvas.addEventListener('pointerup', dropTouch);
  canvas.addEventListener('pointercancel', dropTouch);
  canvas.addEventListener('pointermove', (e) => {
    if (mode !== 'game') return;
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size >= 2) { // iki parmak: aç-kapa yakınlaştırır, çevirme döndürür, birlikte yukarı/aşağı eğer
      const p = pinchInfo();
      let da = p.a - pinch.a0;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      zoom = clamp(pinch.zoom0 * pinch.d0 / p.d, 0.2, 2.6);
      yaw = pinch.yaw0 - da;
      pitchAdj = clamp(pinch.pitch0 + (p.y - pinch.y0) * 0.006, -0.85, 0.62);
      return;
    }
    if (drag && (e.buttons || e.pointerType === 'touch')) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) drag.moved = true;
      if (!drag.moved) return;
      if (drag.panning) {
        if (camMode !== 'overview') setCamMode('overview');
        const k = (e.pointerType === 'touch' ? 0.07 : 0.045) * zoom, c = Math.cos(yaw), sn = Math.sin(yaw);
        pan.copy(drag.pan0).add(V(-dx * k * c - dy * k * sn, 0, dx * k * sn - dy * k * c));
        pan.x = clamp(pan.x, -45, 45); pan.z = clamp(pan.z, -45, 45);
      } else {
        yaw = drag.yaw0 - dx * 0.006;
        if (e.pointerType !== 'touch') pitchAdj = clamp(drag.pitch0 + dy * 0.005, -0.85, 0.62);
      }
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const i = pickAt(e.clientX, e.clientY);
    if (i !== hover) setHover(i);
    if (i != null) {
      const r = host.getBoundingClientRect();
      tip.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 10}px)`;
    }
  });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerup', (e) => {
    if (mode !== 'game' || !drag) return;
    const tap = !drag.moved;
    drag = null;
    if (!tap) return;
    const i = pickAt(e.clientX, e.clientY);
    if (i != null) onPick(i);
  });
  function tileLabel(i) {
    const sq = board[i], s = lastView && lastView.state, pr = s && s.props && s.props[i];
    let text = `${i}. kare · ${sq.name}`;
    if (pr) {
      const owner = pr.owner && s.players.find((p) => p.id === pr.owner);
      text += owner ? ` · sahibi ${owner.name}` : ' · sahipsiz';
      if (pr.houses) text += pr.houses === 5 ? ' · otel' : ` · ${pr.houses} ev`;
      if (pr.mortgaged) text += ' · ipotekli';
    }
    const here = s && s.players.filter((p) => !p.bankrupt && (lastView.shown[p.id] ?? p.pos) === i).map((p) => p.name);
    if (here && here.length) text += ` · burada: ${here.join(', ')}`;
    return text;
  }
  function setHover(i) {
    hover = i;
    canvas.style.cursor = i == null ? '' : 'pointer';
    tip.hidden = i == null;
    if (i != null) tip.textContent = tileLabel(i);
    refreshFrame();
  }
  function refreshFrame() {
    const sel = lastView && lastView.selected;
    const i = cursor ?? hover ?? sel;
    showFrame(i ?? null, cursor != null ? '#ffcf3d' : hover != null ? '#ffffff' : '#ffcf3d');
    for (const t of tiles) t.labelMat.emissiveIntensity = (t.baseGlow||0)+(t.sq.i === i ? 0.18 : 0);
  }
  host.addEventListener('keydown', (e) => {
    if (mode !== 'game' || e.target !== host) return;
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step) {
      e.preventDefault();
      const s = lastView && lastView.state;
      const start = cursor ?? (s && lastView.shown[lastView.me]) ?? 0;
      cursor = (start + (cursor == null ? 0 : step) + 40) % 40;
      live.textContent = tileLabel(cursor);
      refreshFrame();
    } else if (e.key === 'Home') {
      e.preventDefault(); cursor = 0; live.textContent = tileLabel(0); refreshFrame();
    } else if (e.key === 'Enter' && cursor != null) {
      e.preventDefault(); onPick(cursor);
    } else if (e.key === 'Escape' && cursor != null) {
      cursor = null; refreshFrame();
    }
  });
  host.addEventListener('focusout', (e) => { if (!host.contains(e.relatedTarget)) { cursor = null; refreshFrame(); } });

  // ---------- durum eşitleme ----------
  let lastView = null;
  function sync() {
    if (!attachedMode) return;
    const view = getView();
    lastView = view;
    park.set(view.sky||{period:'Sabah'});
    const s = view.state;
    const props = mode === 'game' && s && s.phase !== 'lobby' ? s.props : null;
    for (const t of tiles) {
      const pr = props && props[t.sq.i];
      const owner = pr && pr.owner ? s.players.find((p) => p.id === pr.owner) : null;
      const houses = pr ? pr.houses || 0 : 0, mort = !!(pr && pr.mortgaged);
      const signature=[owner?.id,owner?.name,owner?.color,houses,mort].join('|');
      if(t.signature!==signature){
        t.signature=signature;t.owner=owner;t.mortgaged=mort;
        development(t,owner,houses);
      }
      if (t.ownerKey !== (owner ? owner.id + owner.color : '') || t.mortgaged !== mort) {
        t.ownerKey = owner ? owner.id + owner.color : '';
        t.mortgaged = mort;
        if (owner || t.flag) setOwner(t, owner, mort);
        needShadow = true;
      }
      if (t.houseCount !== houses) { t.houseCount = houses; setBuildings(t, houses); needShadow = true; }
    }
    const rich=[...(s?.players||[])].filter(p=>!p.bankrupt).sort((a,b)=>b.wealth-a.wealth);
    leaderId=rich[0]?.wealth>(rich[1]?.wealth??0)?rich[0].id:null;
    syncPawns(view);
    refreshFrame();
  }

  // ---------- boyut, görünürlük, döngü ----------
  let width = 0, height = 0, running = false, visible = true, clock = 0, last = 0, raf = 0;
  const ro = new ResizeObserver(() => resize());
  const io = new IntersectionObserver((entries) => { visible = entries.some((e) => e.isIntersecting); if (visible) start(); });
  function resize() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (mode === 'game' && w > 700) camera.setViewOffset(w, h + DOCK, 0, DOCK, w, h); // alttaki eylem çubuğuna yer aç
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function frame_(now) {
    raf = 0;
    if (!running || !attachedMode || !visible || document.hidden) { running = false; return; }
    raf = requestAnimationFrame(frame_);
    const dt = Math.min(0.12, last ? (now - last) / 1000 : 0.016);
    last = now;
    clock += dt;
    resize();
    animatePawns();
    desiredCamera(dt);
    // piyon izlerken kamera yürüyen piyona yetişsin (genel planda yumuşak kalsın)
    const k = snapCam || reduced ? 1 : 1 - Math.exp(-dt * (camMode === 'follow' || cursor != null || (clock<focusUntil && lastView?.settings?.cinema) ? 11 : 3.2));
    snapCam = false;
    camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    const focusDist = camPos.distanceTo(camLook); // dar ekranda kamera uzaklaşır; sis kampüsü yutmasın
    scene.fog.near = focusDist + 25; scene.fog.far = focusDist + 170;
    // uzaklaşınca derinlik hassasiyeti düşüp yüzeyler titriyordu: yakın düzlemi uzaklıkla büyüt
    const near = clamp(focusDist * 0.04, 0.5, 6), far = focusDist + 200;
    if (Math.abs(camera.near - near) > 0.05 || camera.far !== far) { camera.near = near; camera.far = far; camera.updateProjectionMatrix(); }
    park.frame(dt,clock);
    updateCrowd(dt, clock);
    updateDice(dt);
    updateParticles(dt);
    updateFlashes();
    // ring otobüsü: durakta kısa bekler
    if (!reduced) {
      if (bus.wait > 0) bus.wait -= dt;
      else {
        bus.s += dt * 5.5;
        const P = 8 * ROAD, near = ((bus.s - stopS) % P + P) % P;
        if (near < 0.3 && clock - bus.lastStop > 10) { bus.wait = 3; bus.lastStop = clock; }
      }
    }
    const [bx, bz, dx, dz] = rectPoint(ROAD, bus.s, -0.85);
    ringBus.position.set(bx, 0, bz);
    ringBus.rotation.y = Math.atan2(-dz, dx);
    starMat.emissiveIntensity = reduced ? 0.5 : 0.45 + Math.sin(clock * 2) * 0.2;
    treeStar.rotation.y = reduced ? 0 : Math.sin(clock * 0.6) * 0.5;
    for (const t of tiles) if (t.building.userData.siren) t.building.userData.siren.material.emissiveIntensity = reduced ? 0.6 : 0.4 + Math.abs(Math.sin(clock * 3)) * 0.8;
    if (needShadow && renderer.shadowMap.enabled) { renderer.shadowMap.needsUpdate = true; needShadow = false; }
    renderer.render(scene, camera);
  }
  function start() {
    if (running || !attachedMode) return;
    running = true; last = 0;
    if (!raf) raf = requestAnimationFrame(frame_);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    running = false;
    host.remove();
    onLost && onLost();
  }, { once: true });

  function attach(container, m) {
    if (lost) return false;
    mode = m;
    attachedMode = m;
    host.classList.toggle('showcase', m === 'showcase');
    host.tabIndex = m === 'game' ? 0 : -1;
    if (m === 'game') {
      host.removeAttribute('aria-hidden');
      host.setAttribute('role', 'group');
      host.setAttribute('aria-roledescription', '3B kampüs');
      host.setAttribute('aria-label', 'Kampüs tahtası. Kareleri sağ ve sol ok tuşlarıyla gez, Enter ile tapuyu aç. Zar için Boşluk.');
    } else {
      host.setAttribute('aria-hidden', 'true');
      host.removeAttribute('role');
      cursor = null; hover = null;
    }
    if (host.parentElement !== container) container.append(host);
    width = height = 0;
    snapCam = true;
    for (const e of pawns.values()) { world.remove(e.piece, e.tag); disposePiece(e.piece); }
    pawns.clear();
    ro.disconnect(); ro.observe(host);
    io.disconnect(); io.observe(host);
    needShadow = true;
    sync();
    start();
    return true;
  }
  function detach() {
    attachedMode = null;
    running = false;
    host.remove();
  }

  return {
    host, attach, detach, sync, roll, effect, amount, transfer, deckPoint,
    get paused() { return tourPaused; },
    set paused(value) { tourPaused = value; },
    turnView() { orbit += Math.PI / 2; },
    get lost() { return lost; },
    get mode() { return attachedMode; },
    info: () => {
      // karelerin ekran içinde kalıp kalmadığı (test ve hata ayıklama için)
      camera.updateMatrixWorld();
      const ndc = tiles.map((t) => t.f.pos.clone().project(camera));
      return {
        developmentCount:tiles.filter(t=>t.extension).length,
        diceHeights:dice.map(d=>d.mesh.position.y),
        calls: renderer.info.render.calls, students: COUNT, shadows: renderer.shadowMap.enabled,
        distance: camPos.distanceTo(camLook), fogNear: scene.fog.near,
        tilesOut: ndc.filter((p) => Math.abs(p.x) > 1 || Math.abs(p.y) > 1).length,
        lowestY: Math.min(...ndc.map((p) => p.y)),
      };
    },
  };
}
