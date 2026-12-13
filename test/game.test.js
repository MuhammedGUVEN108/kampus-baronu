'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { Game, GameError } = require('../server/game');
const B = require('../server/board');

// tekrarlanabilir rastgelelik
function seeded(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
}
function setup(n = 3, seed = 1) {
  const g = new Game('TEST1', { rng: seeded(seed) });
  for (let k = 0; k < n; k++) g.addPlayer(`p${k}`, `Oyuncu${k}`);
  g.act('p0', 'start');
  return g;
}
const tryAct = (g, pid, type, data) => { try { g.act(pid, type, data); return true; } catch (e) { if (!(e instanceof GameError)) throw e; return false; } };

test('tahta 40 kare, köşeler yerinde', () => {
  assert.strictEqual(B.BOARD.length, 40);
  assert.deepStrictEqual([0, 10, 20, 30].map((i) => B.BOARD[i].type), ['go', 'jail', 'parking', 'gotojail']);
});

test('sıra dışı oyuncu zar atamaz, kurucu dışı başlatamaz', () => {
  const g = new Game('X', { rng: seeded(3) });
  g.addPlayer('a', 'A'); g.addPlayer('b', 'B');
  assert.throws(() => g.act('b', 'start'), GameError);
  g.act('a', 'start');
  const other = g.players.find((p) => p !== g.cur());
  assert.throws(() => g.act(other.id, 'roll'), /Sıra sende değil/);
});

test('çok oyunculu masada tapu boşta bırakılabilir veya açık artırmaya çıkarılabilir', () => {
  const g = setup(2);
  g.production = true;
  const p = g.cur();
  g.turn.pendingBuy = 1;
  g.turn.hasRolled = true;
  g.act(p.id, 'endTurn');
  assert.strictEqual(g.props[1].owner, null);
  assert.strictEqual(g.turn.pendingBuy, null);
  assert.strictEqual(g.auction, null);
  assert.notStrictEqual(g.cur().id, p.id);

  g.turn.pendingBuy = 3;
  g.act(g.cur().id, 'decline');
  assert.strictEqual(g.auction.i, 3);
});

test('kira, set ikiye katlama ve ev kurma', () => {
  const g = setup(2);
  const [a, b] = g.players;
  g.props[1].owner = a.id; g.props[3].owner = a.id;
  assert.strictEqual(g.rentFor(1), 4); // 2 × set bonusu
  g.current = g.players.indexOf(a);
  g.act(a.id, 'build', { i: 1 });
  assert.throws(() => g.act(a.id, 'build', { i: 1 }), /eşit/);
  g.act(a.id, 'build', { i: 3 });
  g.act(a.id, 'build', { i: 1 });
  assert.strictEqual(g.rentFor(1), 30);
  assert.throws(() => g.act(a.id, 'mortgage', { i: 3 }), /binaları sat/);
  assert.throws(() => g.act(b.id, 'build', { i: 1 }), /senin değil/);
});

test('takas: para ve mülk el değiştirir, binalı set takas edilemez', () => {
  const g = setup(2);
  const [a, b] = g.players;
  g.props[5].owner = a.id; g.props[6].owner = b.id;
  g.act(a.id, 'tradePropose', { to: b.id, give: { money: 100, props: [5] }, get: { money: 0, props: [6] } });
  const id = g.trades[0].id;
  g.act(b.id, 'tradeAccept', { id });
  assert.strictEqual(g.props[5].owner, b.id);
  assert.strictEqual(g.props[6].owner, a.id);
  assert.strictEqual(a.money, 1400); assert.strictEqual(b.money, 1600);
  assert.throws(() => g.act(a.id, 'tradePropose', { to: b.id, give: { money: 99999, props: [] }, get: {} }), /yetmiyor/);
});

test('iflas: varlıklar alacaklıya geçer, son kalan kazanır', () => {
  const g = setup(2);
  const [a, b] = g.players;
  g.props[39].owner = b.id;
  g.props[1].owner = a.id;
  a.money = 10;
  g.current = g.players.indexOf(a);
  g.pay(a, b, 50, 'test');
  assert.ok(a.money < 0);
  assert.throws(() => g.act(a.id, 'endTurn'));
  g.act(a.id, 'bankrupt');
  assert.strictEqual(g.props[1].owner, b.id);
  assert.strictEqual(g.phase, 'ended');
  assert.strictEqual(g.winner, b.id);
});

test('simülasyon: 300 rastgele bot oyunu hatasız işler', () => {
  let ended = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const n = 2 + (seed % 5);
    const g = setup(n, seed);
    const rnd = seeded(seed * 7);
    for (let step = 0; step < 6000 && g.phase === 'playing'; step++) {
      const p = g.cur();
      // borç varsa kurtarmaya çalış, olmazsa iflas
      if (p.money < 0) {
        const mine = Object.entries(g.props).filter(([, pr]) => pr.owner === p.id).map(([i]) => +i);
        const ok = mine.some((i) => tryAct(g, p.id, 'sellHouse', { i })) || mine.some((i) => tryAct(g, p.id, 'mortgage', { i }));
        if (!ok) g.act(p.id, 'bankrupt');
        continue;
      }
      // pasif oyuncular da arada bina kurar / takas önerir
      const other = g.players[Math.floor(rnd() * g.players.length)];
      if (!other.bankrupt && rnd() < 0.15) tryAct(g, other.id, 'build', { i: Math.floor(rnd() * 40) });
      if (!other.bankrupt && rnd() < 0.02) {
        const to = g.alive().find((x) => x !== other);
        const theirs = Object.entries(g.props).filter(([, pr]) => pr.owner === to.id).map(([i]) => +i).slice(0, 1);
        tryAct(g, other.id, 'tradePropose', { to: to.id, give: { money: 50, props: [] }, get: { money: 0, props: theirs } });
      }
      for (const tr of [...g.trades]) if (rnd() < 0.3) tryAct(g, tr.to, rnd() < 0.5 ? 'tradeAccept' : 'tradeReject', { id: tr.id });

      const t = g.turn;
      if (t.pendingBuy != null) { if (!tryAct(g, p.id, 'buy')) g.act(p.id, 'decline'); }
      else if (!t.hasRolled) {
        if (p.inJail && p.money > 200 && rnd() < 0.5) g.act(p.id, 'payJail');
        else g.act(p.id, 'roll');
      } else g.act(p.id, 'endTurn');

      // değişmezler
      for (const pl of g.players) {
        assert.ok(Number.isInteger(pl.money), 'para tam sayı');
        assert.ok(pl.pos >= 0 && pl.pos < 40, 'konum geçerli');
      }
      for (const pr of Object.values(g.props)) {
        assert.ok(pr.houses >= 0 && pr.houses <= 5);
        if (pr.owner) assert.ok(!g.player(pr.owner).bankrupt, 'iflas edenin mülkü kalmaz');
      }
      assert.ok(!g.cur().bankrupt || g.phase !== 'playing', 'sıra iflas edende olamaz');
    }
    if (g.phase === 'ended') ended++;
    JSON.stringify(g.publicState());
  }
  assert.ok(ended > 100, `en az 100 oyun bitmeli (biten: ${ended})`);
});

test('test modu: komutlar sadece test masasında çalışır ve doğru etki eder', () => {
  const normal = setup(2);
  assert.throws(() => normal.debug('setMoney', { pid: 'p0', money: 9999 }), /test masası değil/);

  const g = setup(3);
  g.test = true;
  const p = g.cur();
  g.debug('setDice', { d1: 2, d2: 3 });
  g.act(p.id, 'roll');
  assert.deepStrictEqual(g.turn.dice, [2, 3]);
  assert.strictEqual(p.pos, 5);

  g.debug('giveGroup', { pid: p.id, group: 'lacivert' });
  g.debug('setHouses', { i: 39, n: 5 });
  assert.strictEqual(g.props[39].houses, 5);
  assert.strictEqual(g.rentFor(39), 2000);

  g.debug('setMoney', { pid: p.id, money: -300 });
  assert.strictEqual(p.money, -300);
  g.debug('jailCard', { pid: p.id });
  assert.strictEqual(p.jailCards, 1);

  g.debug('resetTurn');
  g.debug('card', { pid: p.id, deck: 'chance', k: 0 }); // USİS çöktü: 2 tur bekle
  assert.strictEqual(p.skipTurns, 2);
  assert.throws(() => g.debug('setDice', { d1: 7, d2: 1 }), /1 ile 6/);
  assert.throws(() => g.debug('nope'), /Bilinmeyen/);
});

test('yeni kartlar: tur bekleme, herkes öder, fakülte başına para, en yakın rakip fakülte, para + ilerle', () => {
  const g = setup(3, 7);
  const [a, b, c] = g.players;
  const card = (p, kind, extra) => g.applyCard(p, 'chest', { text: 't', kind, ...extra });

  // tur bekleme: a 2 tur bekler, sıra onu atlar
  g.current = g.players.indexOf(c);
  card(a, 'skip', { n: 2 });
  g.nextTurn(); assert.strictEqual(g.cur(), b); assert.strictEqual(a.skipTurns, 1);
  g.nextTurn(); assert.strictEqual(g.cur(), c);
  g.nextTurn(); assert.strictEqual(g.cur(), b); assert.strictEqual(a.skipTurns, 0);
  g.nextTurn(); g.nextTurn(); assert.strictEqual(g.cur(), a);

  // herkes bankaya öder
  const before = g.players.map((p) => p.money);
  card(a, 'allPay', { amount: 40 });
  g.players.forEach((p, k) => assert.strictEqual(p.money, before[k] - 40));

  // fakülte başına para: 6 ve 8 fakülte, 11 (21co) değil
  for (const i of [6, 8, 11]) g.props[i].owner = a.id;
  const m = a.money;
  card(a, 'perOwned', { amount: 60, filter: 'faculty' });
  assert.strictEqual(a.money, m + 120);

  // en yakın rakip fakülte: 6 ve 8 a'nın, 9 değil → 9'a gider
  a.pos = 5;
  card(a, 'nearest', { target: 'faculty' });
  assert.strictEqual(a.pos, 9);

  // para + 2 kare ilerle
  a.pos = 37;
  const m2 = a.money;
  card(a, 'money', { amount: 300, move: 2 });
  assert.strictEqual(a.pos, 39);
  assert.strictEqual(a.money, m2 + 300);

  // destelerde 15'er kart, hiçbirinde TL yok
  assert.strictEqual(B.CHANCE.length, 18);
  assert.strictEqual(B.CHEST.length, 18);
  assert.ok(B.CHANCE.concat(B.CHEST).every((k) => !/TL|₺/.test(k.text)));
});

test('Servet sıralaması hızlı masa ile aynı; kira ve kart ödemeleri ayrı sayılır', () => {
  const g = setup(), [a,b] = g.players;
  g.props[1].owner = b.id;
  g.pay(a,b,50,'kira',1);
  assert.strictEqual(g.log.at(-1).effect.amount,50);
  g.applyCard(a,'chest',B.CHEST.at(-1));
  g.applyCard(a,'chest',B.CHEST.at(-2));
  g.applyCard(a,'chance',B.CHANCE.at(-2));
  g.applyCard(a,'chance',B.CHANCE.at(-1));
  const players = g.publicState().players;
  assert.strictEqual(players[1].rentEarned,50);
  assert.strictEqual(players[0].paid,180);
  assert.strictEqual(players[1].wealth,b.money+B.BOARD[1].price);
  g.finishQuickGame();
  for (const p of players) assert.strictEqual(p.wealth,g.standings.find(x=>x.id===p.id).total);
});
