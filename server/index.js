'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');
const { Game, GameError } = require('./game');
const B = require('./board');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, '..', process.argv.includes('--pages') ? '_site' : 'public');
const THREE_BUILD = path.dirname(require.resolve('three'));
const THREE_FILES = new Map([
  ['/vendor/three.module.js', path.join(THREE_BUILD, 'three.module.js')],
  ['/vendor/three.core.js', path.join(THREE_BUILD, 'three.core.js')],
  // Blender'dan gelen .glb piyonları için yükleyici ve bağımlılıkları
  ...['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js', 'utils/SkeletonUtils.js'].map((f) =>
    ['/vendor/addons/' + f, path.join(THREE_BUILD, '..', 'examples', 'jsm', f)]),
]);
const MAX_ROOMS = Number(process.env.MAX_ROOMS) || 500;
const IDLE_ROOM_MS = 20 * 60 * 1000;   // kimsenin bağlı olmadığı oda bu süre sonra silinir
const HOST_HANDOFF_MS = 60 * 1000;     // kurucu bu kadar süre kopuk kalırsa yetki devredilir
// Test modu: tek kişinin tüm koltukları oynatıp hile paneli kullanabildiği masalar.
// Yayında KAPALI kalmalı; sadece 'node server/index.js --test' ya da KB_TEST_MODE=1 ile açılır.
const TEST_MODE = process.env.KB_TEST_MODE === '1' || process.argv.includes('--test');
const BOT_NAMES = ['Bora', 'Cemre', 'Deniz', 'Ece', 'Kaan'];

const MIME = {
  '.mjs': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.glb': 'model/gltf-binary', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
};

const SAVE_DIR = process.env.KB_SAVE_DIR || (require.main === module && path.join(__dirname, '..', '.rooms'));
const rooms = new Map(); // code -> { game, tokens: Map<token, playerId>, sockets: Map<playerId, Set<socketId>>, emptySince }

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://x');
  const dependency = THREE_FILES.get(url.pathname);
  if (dependency) {
    return fs.readFile(dependency, (err, data) => {
      res.writeHead(err ? 404 : 200, { 'content-type': MIME['.js'] });
      res.end(err ? '' : data);
    });
  }
  if (url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: io.engine.clientsCount }));
  }
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) {
      // bilinmeyen yollar ana sayfaya düşer (/?oda=KOD paylaşım linkleri vb.)
      return fs.readFile(path.join(PUBLIC, 'index.html'), (e2, html) => {
        if (e2) { res.writeHead(404); return res.end('Bulunamadı'); }
        res.writeHead(200, { 'content-type': MIME['.html'] });
        res.end(html);
      });
    }
    res.writeHead(200, {
      'content-type': MIME[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-cache', // küçük dosyalar; yeni sürüm hemen görünsün
    });
    res.end(data);
  });
}

const server = http.createServer(serveStatic);
const io = new Server(server, {
  maxHttpBufferSize: 16 * 1024,
  pingInterval: 20000,
  pingTimeout: 25000,
  cors: process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN } : undefined,
});

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // karışan harfler yok (I, O, 0, 1)
  for (let tries = 0; tries < 50; tries++) {
    let c = '';
    for (let i = 0; i < 5; i++) c += A[crypto.randomInt(A.length)];
    if (!rooms.has(c)) return c;
  }
  throw new GameError('Oda kodu üretilemedi, tekrar dene');
}

function saveRoom(room) {
  if (!SAVE_DIR || room.test) return;
  const file = path.join(SAVE_DIR, room.game.code + '.json');
  fs.writeFileSync(file + '.tmp', JSON.stringify({
    schema: 1, game: room.game, tokens: [...room.tokens],
  }), { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
}

function restoreRooms() {
  if (!SAVE_DIR) return;
  fs.mkdirSync(SAVE_DIR, { recursive: true, mode: 0o700 });
  for (const name of fs.readdirSync(SAVE_DIR)) {
    if (!/^[A-Z2-9]{5}\.json$/.test(name)) continue;
    try {
      const saved = JSON.parse(fs.readFileSync(path.join(SAVE_DIR, name), 'utf8'));
      if (saved.schema !== 1 || saved.game.code + '.json' !== name) continue;
      const game = Object.assign(new Game(saved.game.code), saved.game);
      for (const p of game.players) {
        p.connected = false;
        p.disconnectedAt = Date.now();
      }
      rooms.set(game.code, {
        game, tokens: new Map(saved.tokens), sockets: new Map(), emptySince: Date.now(),
      });
    } catch (e) {
      console.error('Masa kaydı okunamadı:', name, e.message);
    }
  }
}

function deleteRoom(code) {
  if (SAVE_DIR && !rooms.get(code)?.test) {
    fs.rmSync(path.join(SAVE_DIR, code + '.json'), { force: true });
  }
  rooms.delete(code);
}

function broadcast(room) {
  const g = room.game;
  if (g.phase === 'playing' && !room.test && room.clockTurn !== g.turnNo) {
    room.clockTurn = g.turnNo;
    g.turnDeadline = Date.now() + 90_000;
  }
  saveRoom(room);
  io.to(room.game.code).emit('state', room.game.publicState());
}

function setConnected(room, pid) {
  const p = room.game.player(pid);
  if (!p) return;
  const set = room.sockets.get(pid);
  p.connected = !!(set && set.size);
  if (!p.connected) p.disconnectedAt = Date.now();
}

function maintainRoom(room, now) {
  const g = room.game;
  const p = g.cur();
  const host = g.player(g.hostId);
  if (host && !host.connected && now - host.disconnectedAt >= HOST_HANDOFF_MS) {
    const next = g.alive().find((player) => player.connected);
    if (next) {
      g.hostId = next.id;
      g.addLog(`Yeni kurucu: ${next.name}`);
      g.version++;
      broadcast(room);
    }
  }
  if (g.phase !== 'playing' || room.test) return;
  if (!g.alive().some((player) => player.connected) && !g.quick) return;
  if (g.endsAt && now >= g.endsAt) {
    g.finishQuickGame();
  } else if (g.auction) {
    if (now < g.auction.endsAt) return;
    g.settleAuction();
    g.turnDeadline = now + 30_000;
  } else {
    const deadline = p.connected ? g.turnDeadline : Math.min(g.turnDeadline, p.disconnectedAt + 30_000);
    if (now < deadline) return;
    g.addLog(`${p.name} için otomatik tur`);
    g.playAutomaticTurn();
    g.turnDeadline = now + 90_000;
  }
  broadcast(room);
}

function attach(socket, room, pid) {
  // önce başka odadan ayır
  detach(socket);
  socket.data.code = room.game.code;
  socket.data.pid = pid;
  socket.join(room.game.code);
  if (!room.sockets.has(pid)) room.sockets.set(pid, new Set());
  room.sockets.get(pid).add(socket.id);
  room.emptySince = null;
  setConnected(room, pid);
  const host = room.game.player(room.game.hostId);
  if (host && !host.connected && Date.now() - host.disconnectedAt >= HOST_HANDOFF_MS) {
    room.game.hostId = pid;
  }
}

function detach(socket) {
  const { code, pid } = socket.data;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.code = null; socket.data.pid = null;
  if (!room) return;
  const set = room.sockets.get(pid);
  if (set) set.delete(socket.id);
  setConnected(room, pid);
  if (![...room.sockets.values()].some((s) => s.size)) room.emptySince = Date.now();
  // kurucu koparsa bir süre sonra yetkiyi bağlı birine devret
  if (room.game.hostId === pid) {
    setTimeout(() => {
      const g = room.game, host = g.player(g.hostId);
      if (!rooms.has(code) || !host || host.connected) return;
      const next = g.players.find((p) => p.connected && !p.bankrupt);
      if (next) {
        g.hostId = next.id;
        g.addLog(`Oda kurucusu bağlantıyı kaybetti; yeni kurucu ${next.name}`);
        g.version++;
        try { broadcast(room); } catch (e) { console.error(e); }
      }
    }, HOST_HANDOFF_MS).unref();
  }
}

// basit hız sınırı: soket başına saniyede ~8 olay
function rateOk(socket) {
  const now = Date.now();
  const r = socket.data.rate || (socket.data.rate = { tokens: 16, at: now });
  r.tokens = Math.min(16, r.tokens + ((now - r.at) / 1000) * 8);
  r.at = now;
  if (r.tokens < 1) return false;
  r.tokens -= 1;
  return true;
}

const validToken = (t) => typeof t === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(t);
const reply = (cb, payload) => { if (typeof cb === 'function') cb(payload); };

function handler(socket, fn) {
  return (data, cb) => {
    if (typeof data === 'function') { cb = data; data = {}; }
    if (!rateOk(socket)) return reply(cb, { ok: false, error: 'Çok hızlısın, biraz yavaşla' });
    try {
      const out = fn(socket, data && typeof data === 'object' ? data : {});
      reply(cb, { ok: true, ...(out || {}) });
    } catch (e) {
      if (!(e instanceof GameError)) console.error(e);
      reply(cb, { ok: false, error: e instanceof GameError ? e.message : 'Sunucu hatası' });
    }
  };
}

io.on('connection', (socket) => {
  socket.emit('board', {
    board: B.BOARD, groups: B.GROUPS, testMode: TEST_MODE,
    cards: TEST_MODE ? { chance: B.CHANCE.map((c) => c.text), chest: B.CHEST.map((c) => c.text) } : null,
  });

  socket.on('createTest', handler(socket, function (s, { name, token, bots }) {
    if (!TEST_MODE) throw new GameError('Test modu bu sunucuda kapalı');
    if (!validToken(token)) throw new GameError('Geçersiz oturum');
    if (rooms.size >= MAX_ROOMS) throw new GameError('Sunucu şu an dolu');
    const n = Math.min(5, Math.max(1, Number(bots) || 3));
    const code = newCode();
    const game = new Game(code);
    game.test = true;
    const room = { game, tokens: new Map(), sockets: new Map(), emptySince: null, test: true };
    rooms.set(code, room);
    const pid = crypto.randomUUID();
    game.addPlayer(pid, name || 'Test');
    room.tokens.set(token, pid);
    room.ownerPid = pid;
    for (let k = 0; k < n; k++) game.addPlayer(crypto.randomUUID(), BOT_NAMES[k]);
    game.act(pid, 'start');
    attach(s, room, pid);
    broadcast(room);
    return { code, playerId: pid };
  }));

  socket.on('debug', handler(socket, function (s, { type, data }) {
    const room = rooms.get(s.data.code);
    if (!TEST_MODE || !room || !room.test || room.ownerPid !== s.data.pid) throw new GameError('Test komutu kullanılamaz');
    room.game.debug(String(type), data);
    broadcast(room);
  }));

  socket.on('create', handler(socket, function (s, { name, token, quick }) {
    if (!validToken(token)) throw new GameError('Geçersiz oturum');
    if (rooms.size >= MAX_ROOMS) throw new GameError('Sunucu şu an dolu, biraz sonra dene');
    const code = newCode();
    const room = { game: new Game(code, { production: true, quick: quick === true }), tokens: new Map(), sockets: new Map(), emptySince: null };
    const pid = crypto.randomUUID();
    room.game.addPlayer(pid, name);
    rooms.set(code, room);
    room.tokens.set(token, pid);
    attach(s, room, pid);
    broadcast(room);
    return { code, playerId: pid };
  }));

  socket.on('join', handler(socket, function (s, { code, name, token }) {
    if (!validToken(token)) throw new GameError('Geçersiz oturum');
    code = String(code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) throw new GameError('Oda bulunamadı. Kodu kontrol et');
    let pid = room.tokens.get(token);
    if (!pid || !room.game.player(pid)) {
      if (name == null) throw new GameError('Oda bulunamadı');
      pid = crypto.randomUUID();
      room.game.addPlayer(pid, name); // oyun başladıysa hata fırlatır
      room.tokens.set(token, pid);
    }
    attach(s, room, pid);
    broadcast(room);
    return { code, playerId: pid };
  }));

  socket.on('leave', handler(socket, function (s) {
    const room = rooms.get(s.data.code);
    if (!room) return;
    const pid = s.data.pid;
    if (room.game.phase === 'lobby') {
      room.game.removePlayer(pid);
      for (const [t, id] of room.tokens) if (id === pid) room.tokens.delete(t);
      room.sockets.delete(pid);
    }
    detach(s);
    if (!room.game.players.length) deleteRoom(room.game.code);
    else broadcast(room);
  }));

  socket.on('action', handler(socket, function (s, { type, data, as }) {
    const room = rooms.get(s.data.code);
    if (!room) throw new GameError('Bir odada değilsin');
    // test masasında kurucu, herhangi bir koltuk adına oynayabilir
    const actor = TEST_MODE && room.test && as && room.ownerPid === s.data.pid && room.game.player(as) ? as : s.data.pid;
    room.game.act(actor, String(type), data);
    broadcast(room);
  }));

  socket.on('chat', handler(socket, function (s, { text }) {
    const room = rooms.get(s.data.code);
    if (!room) throw new GameError('Bir odada değilsin');
    room.game.addChat(s.data.pid, text);
    broadcast(room);
  }));

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.code);
    detach(socket);
    if (room) {
      try { broadcast(room); } catch (e) { console.error(e); }
    }
  });
});

// boş odaları temizle
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    try {
      if (room.emptySince && room.game.phase !== 'playing' && now - room.emptySince > IDLE_ROOM_MS) {
        deleteRoom(code);
      }
    } catch (e) { console.error(e); }
  }
}, 60 * 1000).unref();

restoreRooms();
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    try { maintainRoom(room, now); } catch (e) { console.error(e); }
  }
}, 500).unref();

if (require.main === module) {
  server.listen(PORT, () => console.log(`Kampüs Baronu http://localhost:${PORT} adresinde`));
}

module.exports = { server, io, rooms };
