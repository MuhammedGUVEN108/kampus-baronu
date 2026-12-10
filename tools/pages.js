// GitHub Pages için statik site üretir: npm run pages -> _site/
// Çok oyunculu sunucu yok; oyun motoru tarayıcıda çalışır (tools/local-server.src.js), botlu oyun ve test masası.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const THREE = path.dirname(require.resolve('three'));

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });

// three.js ve GLTF yükleyicisi (sunucuda /vendor/ altından sunulanların aynısı)
const vendor = [
  ['three.module.js', path.join(THREE, 'three.module.js')],
  ['three.core.js', path.join(THREE, 'three.core.js')],
  ...['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js', 'utils/SkeletonUtils.js']
    .map((f) => ['addons/' + f, path.join(THREE, '..', 'examples', 'jsm', f)]),
];
for (const [name, src] of vendor) {
  const dst = path.join(OUT, 'vendor', name);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

// board.js + game.js + tarayıcı sunucusu -> tek betik
const wrap = (name, file) =>
  `__m[${JSON.stringify(name)}] = function (module, exports, require) {\n${fs.readFileSync(path.join(ROOT, file), 'utf8')}\n};\n`;
const bundle = `(function () {
'use strict';
const __m = {}, __c = {};
function __r(n) {
  n = n.replace(/^\\.\\//, '');
  if (__c[n]) return __c[n].exports;
  const module = { exports: {} };
  __c[n] = module;
  __m[n](module, module.exports, __r);
  return module.exports;
}
${wrap('board', 'server/board.js')}
${wrap('game', 'server/game.js')}
${fs.readFileSync(path.join(__dirname, 'local-server.src.js'), 'utf8')}
})();
`;
fs.writeFileSync(path.join(OUT, 'local-server.js'), bundle);

const index = path.join(OUT, 'index.html');
const html = fs.readFileSync(index, 'utf8');
if (!html.includes('/socket.io/socket.io.min.js')) throw new Error('index.html içinde socket.io betiği bulunamadı');
fs.writeFileSync(index, html.replace('/socket.io/socket.io.min.js', 'local-server.js'));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log('Pages sitesi hazır:', OUT);
