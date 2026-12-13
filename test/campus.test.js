'use strict';
// 3B kampüs sahnesinin duman testi: tarayıcı yok, bu yüzden DOM ve WebGL
// sahte nesnelerle taklit edilir. Amaç sahne grafiğinin hatasız kurulması,
// durum eşitlemesi, efektler ve kare döngüsünün çalışmasıdır (görüntü değil).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const nodeModule = require('node:module');
const { register } = nodeModule;
const { pathToFileURL } = require('node:url');
const B = require('../server/board');

const root = path.join(__dirname, '..');
const threeFile = pathToFileURL(path.join(path.dirname(require.resolve('three', { paths: [root] })), 'three.module.js')).href;
const fakeThree = 'data:text/javascript,' + encodeURIComponent(`
  export * from ${JSON.stringify(threeFile)};
  export class WebGLRenderer {
    constructor() {
      this.domElement = globalThis.__fakeEl('canvas');
      this.shadowMap = {}; this.info = { render: { calls: 0, triangles: 0 } }; this.renders = 0;
    }
    getContext() { return {}; }
    setPixelRatio() {} setSize() {} dispose() {}
    render(scene, camera) { this.renders++; scene.updateMatrixWorld(); globalThis.__renders = this.renders; }
  }`);
const hooks = 'data:text/javascript,' + encodeURIComponent(`
  const map = { '/vendor/three.module.js': ${JSON.stringify(fakeThree)}, './vendor/three.module.js': ${JSON.stringify(fakeThree)},
    './miniatures.mjs': ${JSON.stringify(pathToFileURL(path.join(root, 'public', 'miniatures.mjs')).href)},
    '/miniatures.mjs': ${JSON.stringify(pathToFileURL(path.join(root, 'public', 'miniatures.mjs')).href)} };
  export async function resolve(spec, ctx, next) {
    return map[spec] ? { url: map[spec], shortCircuit: true } : next(spec, ctx);
  }`);

function installDom() {
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: String(s).length * 14 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  class El {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentElement = null; this.style = {};
      this.attrs = {}; this.listeners = {}; this.className = ''; this.width = 300; this.height = 150;
      const cls = new Set();
      this.classList = { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c),
        toggle: (c, on) => ((on ?? !cls.has(c)) ? cls.add(c) : cls.delete(c)) };
    }
    getContext() { return ctx; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    removeAttribute(k) { delete this.attrs[k]; }
    append(...kids) { for (const k of kids) { k.remove && k.remove(); k.parentElement = this; this.children.push(k); } }
    remove() { const p = this.parentElement; if (p) p.children = p.children.filter((c) => c !== this); this.parentElement = null; }
    contains(n) { for (; n; n = n.parentElement) if (n === this) return true; return false; }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    dispatch(type, ev) { for (const fn of this.listeners[type] || []) fn({ preventDefault() {}, target: this, ...ev }); }
    getBoundingClientRect() { return { left: 0, top: 0, ...globalThis.__rect }; }
  }
  const frames = [];
  const store = new Map();
  Object.assign(globalThis, {
    __fakeEl: (tag) => new El(tag),
    document: { createElement: (t) => new El(t), hidden: false, addEventListener() {} },
    matchMedia: () => ({ matches: false }),
    devicePixelRatio: 1,
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: (fn) => { frames.push(fn); return frames.length; },
    cancelAnimationFrame() {},
  });
  return { El, pump(n) { let t = 0; for (let k = 0; k < n; k++) { const fn = frames.shift(); if (!fn) break; t += 16; fn(t); } } };
}

const hooksAvailable = !!(nodeModule.registerHooks || nodeModule.register);
test('3B kampüs: sahne kurulur, durum ve efektler hatasız işlenir', { skip: !hooksAvailable && 'Node 20.6+ gerekir' }, async () => {
  globalThis.__rect = { width: 1380, height: 840 };
  const map = {
    '/vendor/three.module.js': fakeThree,
    './vendor/three.module.js': fakeThree,
    './miniatures.mjs': pathToFileURL(path.join(root, 'public', 'miniatures.mjs')).href,
    '/miniatures.mjs': pathToFileURL(path.join(root, 'public', 'miniatures.mjs')).href,
  };
  if (nodeModule.registerHooks) {
    nodeModule.registerHooks({ resolve: (spec, ctx, next) => (map[spec] ? { url: map[spec], shortCircuit: true } : next(spec, ctx)) });
  } else register(hooks);
  const dom = installDom();
  const { createCampus } = await import(pathToFileURL(path.join(root, 'public', 'campus.mjs')).href);
  const players = [
    { id: 'a', name: 'Ayşe', color: '#e4572e', pawn: 0, pos: 0, bankrupt: false, inJail: false },
    { id: 'b', name: 'Barış', color: '#29a3d6', pawn: 3, pos: 0, bankrupt: false, inJail: false },
  ];
  const props = {};
  for (const sq of B.BOARD) if (B.isOwnable(sq)) props[sq.i] = { owner: null, houses: 0, mortgaged: false };
  const view = { state: { phase: 'lobby', players, props, current: 'a' }, shown: {}, me: 'a', selected: null };
  const picked = [];
  const campus = createCampus({
    board: B.BOARD, groups: B.GROUPS, getView: () => view, onPick: (i) => picked.push(i), onLost() {},
    pieceKey: (p) => ['bus', 'treeStar', 'train', 'coffee', 'star', 'cap'][p.pawn],
  });
  assert.ok(campus, 'sahne oluşturulmalı');

  const lobby = new dom.El('div');
  assert.ok(campus.attach(lobby, 'showcase'));
  dom.pump(5);
  assert.ok(globalThis.__renders > 0, 'vitrin karesi çizilmeli');

  const table = new dom.El('div');
  view.state = { ...view.state, phase: 'playing' };
  campus.attach(table, 'game');
  assert.strictEqual(campus.mode, 'game');
  // sahiplik, ev, ipotek ve hareket
  props[11] = { owner: 'a', houses: 3, mortgaged: false };
  props[39] = { owner: 'b', houses: 5, mortgaged: false };
  props[5] = { owner: 'b', houses: 0, mortgaged: true };
  for (let i = 1; i <= 7; i++) { view.shown.a = i; campus.sync(); dom.pump(3); }
  view.shown.b = 30; campus.sync(); view.shown.b = 10; campus.sync();
  view.sky={period:'Gece',rain:true,exam:true};
  view.settings={speed:2,cinema:1};
  campus.sync();
  assert.ok(campus.info().developmentCount>=3);
  campus.amount('a',-50);campus.amount('b',50);campus.amount('a','👏');
  campus.transfer({from:'a',to:'b'});
  campus.roll([4, 4], true);
  for (const kind of ['purchase', 'rent', 'auction', 'build']) campus.effect(kind, 11);
  campus.effect('card', 'chest'); campus.effect('jail'); campus.effect('go'); campus.effect('doubles');
  dom.pump(240);
  assert.deepStrictEqual(campus.info().diceHeights,[.5,.5]);
  view.sky={period:'Sabah',rain:false,exam:false};
  view.settings={speed:1,cinema:0};
  view.shown.a = 39; campus.sync(); view.shown.a = 0; campus.sync(); // başlangıçtan geçiş
  dom.pump(30);

  // klavye: ok tuşlarıyla kare seç, Enter tapuyu açar
  campus.host.dispatch('keydown', { key: 'ArrowRight' });
  campus.host.dispatch('keydown', { key: 'ArrowRight' });
  campus.host.dispatch('keydown', { key: 'Enter' });
  assert.deepStrictEqual(picked, [1]);
  assert.ok(campus.info().students > 0);

  // kadraj: genel planda 40 karenin hepsi ekranda, sis odak noktasını örtmüyor
  const frameAt = (w, h, m) => {
    globalThis.__rect = { width: w, height: h };
    campus.host.dispatch('focusout', { relatedTarget: null });
    campus.attach(m === 'game' ? table : lobby, m);
    dom.pump(4);
    return campus.info();
  };
  for (const [w, h] of [[1380, 840], [390, 608], [820, 700]]) {
    const info = frameAt(w, h, 'game');
    assert.strictEqual(info.tilesOut, 0, `${w}×${h} genel planda kare taşmamalı`);
    assert.ok(info.fogNear > info.distance, `${w}×${h} sis odakta başlamamalı`);
  }
  const phone = frameAt(390, 844, 'showcase');
  assert.ok(phone.fogNear > phone.distance, 'telefon vitrininde sis kampüsü örtmemeli');
  campus.detach();
  assert.strictEqual(campus.mode, null);
});
