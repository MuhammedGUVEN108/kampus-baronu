// =====================================================================
//  Kampüs Baronu — tarayıcı içi sunucu (GitHub Pages sürümü)
//  server/index.js'in yalnızca test masası kısmını taklit eder: oyun motoru
//  (server/game.js) aynen tarayıcıda çalışır, socket.io yerine bu nesne konur.
//  tools/pages.js bu dosyayı board.js + game.js ile birleştirip local-server.js yapar.
// =====================================================================
const B = __r('board');
const { Game, GameError } = __r('game');
const BOT_NAMES = ['Bora', 'Cemre', 'Deniz', 'Ece', 'Kaan'];
const STORE = 'kb_local_room';
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

let room = null; // { game, tokens: Map<token, pid>, ownerPid }
let me = null;   // bu sekmedeki oyuncunun kimliği

function save() {
  try {
    if (room) localStorage.setItem(STORE, JSON.stringify({ game: room.game, tokens: [...room.tokens], ownerPid: room.ownerPid }));
    else localStorage.removeItem(STORE);
  } catch (_) { /* depolama dolu ya da kapalı: oyun yine de sürer */ }
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!saved) return;
    const game = Object.assign(new Game(saved.game.code), saved.game);
    for (const p of game.players) p.connected = true;
    room = { game, tokens: new Map(saved.tokens), ownerPid: saved.ownerPid };
  } catch (_) { room = null; }
}

const listeners = {};
const fire = (event, data) => (listeners[event] || []).slice().forEach((fn) => fn(data));
function broadcast() {
  save();
  const state = room.game.publicState();
  setTimeout(() => fire('state', state), 0);
}
function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}
function needRoom() { if (!room) throw new GameError('Bir masada değilsin'); }

const handlers = {
  createTest({ name, bots }) {
    const n = Math.min(5, Math.max(1, Number(bots) || 3));
    const game = new Game(newCode());
    game.test = true;
    const pid = uuid();
    game.addPlayer(pid, name || 'Test');
    for (let k = 0; k < n; k++) game.addPlayer(uuid(), BOT_NAMES[k]);
    game.act(pid, 'start');
    room = { game, tokens: new Map(), ownerPid: pid };
    room.tokens.set(this.token, pid);
    me = pid;
    broadcast();
    return { code: game.code, playerId: pid };
  },
  create() { throw new GameError('Bu sürümde yalnızca test masası var. Aşağıdaki "Test masası kur" ile başla.'); },
  join({ code, token }) {
    code = String(code || '').toUpperCase().trim();
    const pid = room && room.game.code === code && room.tokens.get(token);
    if (!pid) throw new GameError('Masa bulunamadı. Bu sürümde masalar yalnızca bu tarayıcıda durur.');
    me = pid;
    broadcast();
    return { code, playerId: pid };
  },
  leave() { room = null; me = null; save(); },
  debug({ type, data }) {
    needRoom();
    room.game.debug(String(type), data);
    broadcast();
  },
  action({ type, data, as }) {
    needRoom();
    const actor = as && room.game.player(as) ? as : me;
    room.game.act(actor, String(type), data);
    broadcast();
  },
  chat({ text }) {
    needRoom();
    room.game.addChat(me, text);
    broadcast();
  },
};

const socket = {
  connected: true,
  on(event, fn) { (listeners[event] ||= []).push(fn); return socket; },
  off(event, fn) { listeners[event] = (listeners[event] || []).filter((f) => f !== fn); return socket; },
  emit(event, data, cb) {
    if (typeof data === 'function') { cb = data; data = {}; }
    const fn = handlers[event];
    let out;
    try {
      if (!fn) throw new GameError('Bu sürümde desteklenmiyor');
      const d = data && typeof data === 'object' ? data : {};
      out = { ok: true, ...(fn.call({ token: d.token }, d) || {}) };
    } catch (e) {
      if (!(e instanceof GameError)) console.error(e);
      out = { ok: false, error: e instanceof GameError ? e.message : 'Beklenmeyen hata' };
    }
    if (typeof cb === 'function') setTimeout(() => cb(out), 0);
    return socket;
  },
};

restore();
window.io = () => {
  setTimeout(() => {
    fire('connect');
    fire('board', {
      board: B.BOARD, groups: B.GROUPS, testMode: true, local: true,
      cards: { chance: B.CHANCE.map((c) => c.text), chest: B.CHEST.map((c) => c.text) },
    });
  }, 0);
  return socket;
};
