'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { io: Client } = require('socket.io-client');
const { server, io, rooms } = require('../server/index');

const emit = (s, ev, data) => new Promise((r) => s.emit(ev, data, r));
const connect = (url) => new Promise((r) => { const s = Client(url, { transports: ['websocket'], forceNew: true }); s.on('connect', () => r(s)); });

test('uçtan uca: oda kur, katıl, başlat, oyna, yeniden bağlan; 120 eşzamanlı istemci', async (t) => {
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  t.after(() => { io.close(); server.close(); });

  const a = await connect(url), b = await connect(url);
  const ra = await emit(a, 'create', { name: 'Ayşe', token: 'tokenAAAAAAAAAAAAAAAA' });
  assert.ok(ra.ok, ra.error);
  const rb = await emit(b, 'join', { code: ra.code.toLowerCase(), name: 'Bora', token: 'tokenBBBBBBBBBBBBBBBB' });
  assert.ok(rb.ok, rb.error);
  const noTest = await emit(b, 'createTest', { name: 'X', token: 'tokenXXXXXXXXXXXXXXXX', bots: 2 });
  assert.strictEqual(noTest.ok, false, 'normal sunucuda test masası kurulamamalı');
  const noDebug = await emit(a, 'debug', { type: 'setMoney', data: { pid: ra.playerId, money: 99999 } });
  assert.strictEqual(noDebug.ok, false);
  const bad = await emit(b, 'action', { type: 'start' });
  assert.strictEqual(bad.ok, false);
  assert.ok((await emit(a, 'action', { type: 'start' })).ok);

  const g = rooms.get(ra.code).game;
  const sockOf = { [ra.playerId]: a, [rb.playerId]: b };
  const cur = sockOf[g.cur().id];
  assert.ok((await emit(cur, 'action', { type: 'roll' })).ok);
  assert.ok((await emit(cur, 'chat', { text: '<img src=x onerror=alert(1)>' })).ok);

  // yeniden bağlanma: aynı token aynı koltuğa oturur
  b.disconnect();
  await new Promise((r) => setTimeout(r, 50));
  assert.strictEqual(g.player(rb.playerId).connected, false);
  const b2 = await connect(url);
  const rb2 = await emit(b2, 'join', { code: ra.code, token: 'tokenBBBBBBBBBBBBBBBB' });
  assert.strictEqual(rb2.playerId, rb.playerId);
  assert.strictEqual(g.player(rb.playerId).connected, true);

  // başlamış oyuna yabancı katılamaz
  const c = await connect(url);
  const rc = await emit(c, 'join', { code: ra.code, name: 'Cem', token: 'tokenCCCCCCCCCCCCCCCC' });
  assert.strictEqual(rc.ok, false);

  // yük: 120 istemci, 30 odada 4'er kişi
  const clients = await Promise.all(Array.from({ length: 120 }, () => connect(url)));
  for (let r = 0; r < 30; r++) {
    const group = clients.slice(r * 4, r * 4 + 4);
    const res = await emit(group[0], 'create', { name: `h${r}`, token: `loadtoken${r}x0aaaaaaa` });
    assert.ok(res.ok, res.error);
    for (let k = 1; k < 4; k++) assert.ok((await emit(group[k], 'join', { code: res.code, name: `p${k}`, token: `loadtoken${r}x${k}aaaaaaa` })).ok);
    assert.ok((await emit(group[0], 'action', { type: 'start' })).ok);
  }
  assert.ok(rooms.size >= 31);
  for (const s of [a, b2, c, ...clients]) s.disconnect();
});
