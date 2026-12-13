'use strict';
// Oyun motoru: saf mantık, ağdan bağımsız. Tüm kurallar burada doğrulanır.
const B = require('./board');

const START_MONEY = 1500;
const GO_SALARY = 200;
const JAIL_FINE = 50;
const JAIL_POS = 10;
const MAX_PLAYERS = 6;
const MIN_PLAYERS = 2;
const MAX_OPEN_TRADES = 3;
const COLORS = ['#e6194b', '#2fa84f', '#3b6fe0', '#f58231', '#8e3ccb', '#17b5c9'];
const DECK_NAMES = { chance: 'Rektörlük Duyurusu', chest: 'Kampüs Dedikodusu' };

class GameError extends Error {}
const fail = (msg) => { throw new GameError(msg); };
const newTurn = () => ({ hasRolled: false, doubles: 0, dice: null, pendingBuy: null });
const isInt = (n) => Number.isInteger(n);

class Game {
  constructor(code, opts = {}) {
    this.code = code;
    this.production = !!opts.production;
    this.quick = !!opts.quick;
    this.endsAt = null;
    this.auction = null;
    this.standings = null;
    this.rng = opts.rng || Math.random;
    this.phase = 'lobby'; // lobby | playing | ended
    this.players = [];
    this.hostId = null;
    this.props = {};
    for (const sq of B.BOARD) if (B.isOwnable(sq)) this.props[sq.i] = { owner: null, houses: 0, mortgaged: false };
    this.current = 0;
    this.turn = newTurn();
    this.turnNo = 0;
    this.log = [];
    this.chat = [];
    this.trades = [];
    this.tradeSeq = 1;
    this.winner = null;
    this.lastCard = null;
    this.version = 0;
    this.decks = { chance: this.shuffled(B.CHANCE.length), chest: this.shuffled(B.CHEST.length) };
  }

  // ---------- yardımcılar ----------
  shuffled(n) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  die() { return 1 + Math.floor(this.rng() * 6); }
  player(id) { return this.players.find((p) => p.id === id); }
  cur() { return this.players[this.current]; }
  alive() { return this.players.filter((p) => !p.bankrupt); }
  addLog(text, effect) {
    this.log.push({ t: Date.now(), text, ...(effect ? { effect } : {}) });
    if (this.log.length > 80) this.log.splice(0, this.log.length - 80);
  }
  addChat(pid, text) {
    const p = this.player(pid);
    if (!p) return;
    text = String(text || '').trim().slice(0, 200);
    if (!text) return;
    this.chat.push({ t: Date.now(), from: p.id, name: p.name, color: p.color, text });
    if (this.chat.length > 60) this.chat.splice(0, this.chat.length - 60);
    this.version++;
  }
  groupOf(i) { const g = B.BOARD[i].group; return B.BOARD.filter((s) => s.group === g).map((s) => s.i); }
  ownsGroup(pid, i) { return this.groupOf(i).every((j) => this.props[j].owner === pid); }
  groupHasHouses(i) { return B.BOARD[i].type === 'property' && this.groupOf(i).some((j) => this.props[j].houses > 0); }
  countOwned(pid, type) { return B.BOARD.filter((s) => s.type === type && this.props[s.i].owner === pid).length; }
  sq(i) {
    if (!isInt(i) || i < 0 || i >= B.BOARD.length || !B.isOwnable(B.BOARD[i])) fail('Geçersiz kare');
    return B.BOARD[i];
  }
  requirePlaying() { if (this.phase !== 'playing') fail('Oyun şu an oynanmıyor'); }
  requireTurn(p) {
    this.requirePlaying();
    if (this.cur() !== p) fail('Sıra sende değil');
  }

  // ---------- lobi ----------
  addPlayer(id, name) {
    if (this.phase !== 'lobby') fail('Oyun başladı, yeni oyuncu katılamaz');
    if (this.players.length >= MAX_PLAYERS) fail(`Oda dolu (en fazla ${MAX_PLAYERS} oyuncu)`);
    name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Oyuncu';
    let base = name, k = 2;
    while (this.players.some((p) => p.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) name = `${base} ${k++}`;
    const color = COLORS.find((c) => !this.players.some((p) => p.color === c));
    const p = { id, name, color, money: START_MONEY, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, skipTurns: 0, bankrupt: false, connected: true, creditor: null };
    p.pawn = COLORS.map((_, i) => i).find((i) => !this.players.some((other) => this.pawnIndex(other) === i));
    this.players.push(p);
    if (!this.hostId) this.hostId = id;
    this.addLog(`${name} odaya katıldı`);
    this.version++;
    return p;
  }
  pawnIndex(p) {
    return p.pawn ?? COLORS.indexOf(p.color);
  }

  choosePawn(p, index) {
    if (this.phase !== 'lobby') fail('Piyon yalnızca lobide seçilebilir');
    if (!isInt(index) || index < 0 || index >= COLORS.length) fail('Geçersiz piyon');
    if (this.players.some((other) => other !== p && this.pawnIndex(other) === index)) fail('Bu piyon seçilmiş');
    p.pawn = index;
  }

  removePlayer(id) {
    if (this.phase !== 'lobby') fail('Oyun başladıktan sonra ayrılmak için pes et');
    const p = this.player(id);
    if (!p) return;
    this.players = this.players.filter((x) => x !== p);
    if (this.hostId === id) this.hostId = this.players[0] ? this.players[0].id : null;
    this.addLog(`${p.name} odadan ayrıldı`);
    this.version++;
  }

  // ---------- eylem dağıtıcı ----------
  act(pid, type, data = {}) {
    const p = this.player(pid);
    if (!p) fail('Bu odada oyuncu değilsin');
    if (p.bankrupt && type !== 'tradeCancel') fail('İflas ettin, sadece izleyebilirsin');
    data = data && typeof data === 'object' ? data : {};
    if (this.auction && !['bid', 'tradeReject', 'tradeCancel'].includes(type)) {
      fail('Önce açık artırmanın bitmesini bekle');
    }
    if (this.endsAt && Date.now() >= this.endsAt && this.phase === 'playing') fail('Oyun süresi doldu');
    switch (type) {
      case 'bid': this.bid(p, data.amount); break;
      case 'choosePawn': this.choosePawn(p, data.index); break;
      case 'start': this.start(p); break;
      case 'roll': this.roll(p); break;
      case 'buy': this.buy(p); break;
      case 'decline': this.decline(p, data.auction !== false); break;
      case 'endTurn': this.endTurn(p); break;
      case 'payJail': this.payJail(p); break;
      case 'useJailCard': this.useJailCard(p); break;
      case 'build': this.build(p, data.i); break;
      case 'sellHouse': this.sellHouse(p, data.i); break;
      case 'mortgage': this.mortgage(p, data.i); break;
      case 'unmortgage': this.unmortgage(p, data.i); break;
      case 'bankrupt': this.requirePlaying(); this.goBankrupt(p); break;
      case 'kick': this.kick(p, data.target); break;
      case 'tradePropose': this.tradePropose(p, data); break;
      case 'tradeAccept': this.tradeAccept(p, data.id); break;
      case 'tradeReject': this.tradeClose(p, data.id, 'to'); break;
      case 'tradeCancel': this.tradeClose(p, data.id, 'from'); break;
      default: fail('Bilinmeyen eylem');
    }
    this.version++;
  }

  start(p) {
    if (this.phase !== 'lobby') fail('Oyun zaten başladı');
    if (p.id !== this.hostId) fail('Oyunu sadece oda kurucusu başlatabilir');
    if (this.players.length < MIN_PLAYERS) fail(`En az ${MIN_PLAYERS} oyuncu gerekli`);
    // oturma sırasını karıştır
    const order = this.shuffled(this.players.length);
    this.players = order.map((i) => this.players[i]);
    this.phase = 'playing';
    this.current = 0;
    this.turn = newTurn();
    this.turnNo = 1;
    if (this.quick) this.endsAt = Date.now() + 25 * 60_000;
    this.addLog(`Oyun başladı! İlk sıra: ${this.cur().name}`);
  }

  // ---------- tur ----------
  roll(p) {
    this.requireTurn(p);
    const t = this.turn;
    if (t.hasRolled) fail('Bu tur zar zaten atıldı');
    if (t.pendingBuy != null) fail('Önce satın alma kararını ver');
    if (p.money < 0) fail('Bakiyen eksi: önce borcunu kapat');
    const forced = this.forcedDice; this.forcedDice = null;
    const d1 = forced ? forced[0] : this.die(), d2 = forced ? forced[1] : this.die(), dbl = d1 === d2;
    p.rolls = (p.rolls || 0) + 1;
    if (dbl) p.doublesRolled = (p.doublesRolled || 0) + 1;
    t.dice = [d1, d2];
    this.lastDice = t.dice;
    this.lastCard = null;
    this.addLog(`${p.name} zar attı: ${d1} + ${d2}${dbl ? ' (çift!)' : ''}`);

    if (p.inJail) {
      t.hasRolled = true;
      if (dbl) {
        p.inJail = false; p.jailTurns = 0;
        this.addLog(`${p.name} çift attı, Disiplin Kurulu'ndan çıktı`);
        this.moveBy(p, d1 + d2);
        return;
      }
      p.jailTurns++;
      if (p.jailTurns >= 3) {
        this.pay(p, null, JAIL_FINE, 'disiplin cezası');
        p.inJail = false; p.jailTurns = 0;
        this.moveBy(p, d1 + d2);
      } else {
        this.addLog(`${p.name} Disiplin Kurulu'nda kaldı (${p.jailTurns}/3)`);
      }
      return;
    }

    if (dbl) {
      t.doubles++;
      if (t.doubles >= 3) {
        this.addLog(`${p.name} üst üste 3 çift attı, şüpheli bulundu!`);
        this.sendToJail(p);
        return;
      }
    }
    t.hasRolled = !dbl; // çift attıysa tekrar atacak
    this.moveBy(p, d1 + d2);
  }

  endTurn(p) {
    this.requireTurn(p);
    const t = this.turn;
    if (!t.hasRolled) fail('Önce zar atmalısın');
    if (p.money < 0) fail('Bakiyen eksi: ev sat, ipotek et ya da iflas et');
    if (t.pendingBuy != null) this.decline(p, false);
    this.nextTurn();
  }

  nextTurn() {
    if (this.phase !== 'playing') return;
    const n = this.players.length;
    let idx = this.current;
    // "tur bekle" kartı olanların sırası atlanır; her atlamada bekleme bir azalır
    for (let guard = 0; guard < n * 20; guard++) {
      idx = (idx + 1) % n;
      const q = this.players[idx];
      if (q.bankrupt) continue;
      if (q.skipTurns > 0 && this.alive().length > 1) {
        q.skipTurns--;
        this.addLog(`${q.name} bu turu bekliyor${q.skipTurns ? ` (${q.skipTurns} tur daha)` : ''}`);
        continue;
      }
      break;
    }
    this.current = idx;
    this.turn = newTurn();
    this.turnNo++;
    this.addLog(`Sıra: ${this.cur().name}`);
  }

  // ---------- hareket ----------
  collectGo(p) {
    p.money += GO_SALARY;
    this.addLog(`${p.name} başlangıçtan geçti, ${GO_SALARY} YL burs aldı`);
  }
  moveBy(p, n) {
    if (n >= 0) {
      let np = p.pos + n;
      if (np >= 40) { np -= 40; this.collectGo(p); }
      p.pos = np;
    } else {
      p.pos = (p.pos + n + 40) % 40;
    }
    this.land(p);
  }
  moveTo(p, target) {
    if (target < p.pos) this.collectGo(p);
    p.pos = target;
    this.land(p);
  }
  sendToJail(p) {
    p.pos = JAIL_POS; p.inJail = true; p.jailTurns = 0;
    if (this.cur() === p) this.turn.hasRolled = true;
    this.addLog(`${p.name} Disiplin Kurulu'na gönderildi`);
  }

  land(p) {
    const sq = B.BOARD[p.pos];
    switch (sq.type) {
      case 'property': case 'transit': case 'utility': {
        const pr = this.props[sq.i];
        if (pr.owner == null) { this.turn.pendingBuy = sq.i; return; }
        if (pr.owner === p.id) return;
        if (pr.mortgaged) { this.addLog(`${sq.name} ipotekli, kira yok`); return; }
        const owner = this.player(pr.owner);
        this.pay(p, owner, this.rentFor(sq.i), `${sq.name} kirası`, sq.i);
        return;
      }
      case 'tax': this.pay(p, null, sq.amount, sq.name); return;
      case 'chance': case 'chest': this.drawCard(p, sq.type); return;
      case 'gotojail': this.sendToJail(p); return;
      default: return; // go, jail (ziyaret), parking
    }
  }

  rentFor(i) {
    const sq = B.BOARD[i], pr = this.props[i];
    if (sq.type === 'property') {
      if (pr.houses > 0) return sq.rent[pr.houses];
      return sq.rent[0] * (this.ownsGroup(pr.owner, i) ? 2 : 1);
    }
    if (sq.type === 'transit') return 25 * Math.pow(2, this.countOwned(pr.owner, 'transit') - 1);
    if (sq.type === 'utility') {
      const d = this.turn.dice ? this.turn.dice[0] + this.turn.dice[1] : 7;
      return d * (this.countOwned(pr.owner, 'utility') >= 2 ? 10 : 4);
    }
    return 0;
  }

  pay(from, to, amount, reason, rentTile) {
    amount = Math.max(0, Math.round(amount));
    if (to && rentTile != null) to.rentEarned = (to.rentEarned || 0) + amount;
    from.paid = (from.paid || 0) + amount;
    from.money -= amount;
    from.maxDebt = Math.max(from.maxDebt || 0, -from.money);
    if (to) to.money += amount;
    if (from.money < 0) from.creditor = to ? to.id : null;
    this.addLog(`${from.name} → ${to ? to.name : 'Banka'}: ${amount} YL (${reason})`,
      rentTile != null && amount > 0 ? { kind: 'rent', i: rentTile, from: from.id, to: to.id, amount } : null);
  }

  drawCard(p, deck) {
    const list = deck === 'chance' ? B.CHANCE : B.CHEST;
    if (!this.decks[deck].length) this.decks[deck] = this.shuffled(list.length);
    this.applyCard(p, deck, list[this.decks[deck].shift()]);
  }

  applyCard(p, deck, c) {
    this.lastCard = { deck, title: DECK_NAMES[deck], text: c.text };
    this.addLog(`${p.name} — ${DECK_NAMES[deck]}: ${c.text}`);
    const others = this.alive().filter((o) => o !== p);
    switch (c.kind) {
      case 'money':
        if (c.amount >= 0) p.money += c.amount; else this.pay(p, null, -c.amount, 'kart');
        if (c.move) this.moveBy(p, c.move);
        break;
      case 'moveTo': this.moveTo(p, c.target); break;
      case 'back': this.moveBy(p, -c.n); break;
      case 'nearest': {
        const fits = c.target === 'faculty' ? B.isFaculty : (sq) => sq.type === c.target;
        // "rakip" fakülte: mümkünse oyuncunun kendisine ait olmayan ilk fakülte
        const near = (ok) => { for (let k = 1; k <= 40; k++) { const j = (p.pos + k) % 40; if (fits(B.BOARD[j]) && ok(j)) return j; } return -1; };
        let j = c.target === 'faculty' ? near((i) => this.props[i].owner !== p.id) : -1;
        if (j < 0) j = near(() => true);
        this.moveTo(p, j);
        break;
      }
      case 'jail': this.sendToJail(p); break;
      case 'jailCard': p.jailCards++; break;
      case 'payEach': for (const o of others) this.pay(p, o, c.amount, 'kart'); break;
      case 'collectEach': for (const o of others) this.pay(o, p, c.amount, 'kart'); break;
      case 'allPay': for (const o of this.alive()) this.pay(o, null, c.amount, 'kart'); break;
      case 'perOwned': {
        const k = B.BOARD.filter((sq) => B.isFaculty(sq) && this.props[sq.i].owner === p.id).length;
        if (k) { p.money += k * c.amount; this.addLog(`${p.name}, ${k} fakülte için ${k * c.amount} YL aldı`); }
        else this.addLog(`${p.name} hiç fakülteye sahip değil, bir şey alamadı`);
        break;
      }
      case 'skip':
        p.skipTurns = (p.skipTurns || 0) + c.n;
        if (this.cur() === p) this.turn.hasRolled = true; // çift atmış olsa bile turu biter
        break;
      case 'repairs': {
        let cost = 0;
        for (const [i, pr] of Object.entries(this.props)) {
          if (pr.owner !== p.id) continue;
          if (pr.houses === 5) cost += c.hotel; else cost += pr.houses * c.house;
          void i;
        }
        if (cost > 0) this.pay(p, null, cost, 'bina bakımı');
        break;
      }
      default: break;
    }
  }

  // ---------- satın alma ----------
  buy(p) {
    this.requireTurn(p);
    const i = this.turn.pendingBuy;
    if (i == null) fail('Satın alınacak bir yer yok');
    const sq = B.BOARD[i];
    if (p.money < sq.price) fail('Paran yetmiyor');
    p.money -= sq.price;
    this.props[i].owner = p.id;
    this.turn.pendingBuy = null;
    this.addLog(`${p.name}, ${sq.name} aldı (${sq.price} YL)`, { kind: 'purchase', i });
  }
  decline(p, auction = true) {
    this.requireTurn(p);
    const i = this.turn.pendingBuy;
    if (i == null) fail('Satın alınacak bir yer yok');
    this.turn.pendingBuy = null;
    this.addLog(`${p.name}, ${B.BOARD[i].name} almadı`);
    if (this.production && auction) {
      this.auction = { i, amount: 0, bidder: null, endsAt: Date.now() + 20_000 };
      this.addLog(`${B.BOARD[i].name} açık artırmaya çıktı`);
    }
  }

  bid(p, amount) {
    const a = this.auction;
    if (!a || Date.now() >= a.endsAt) fail('Açık artırma sona erdi');
    if (!Number.isSafeInteger(amount) || amount < a.amount + 10) fail('Teklifi en az 10 YL artır');
    if (amount > p.money) fail('Paran yetmiyor');
    a.amount = amount;
    a.bidder = p.id;
    a.endsAt = Math.max(a.endsAt, Date.now() + 5_000);
  }

  settleAuction() {
    const a = this.auction;
    if (!a) return;
    const buyer = this.player(a.bidder);
    if (buyer && !buyer.bankrupt && buyer.money >= a.amount) {
      buyer.money -= a.amount;
      this.props[a.i].owner = buyer.id;
      this.addLog(`${buyer.name}, ${B.BOARD[a.i].name} açık artırmasını ${a.amount} YL ile kazandı`, { kind: 'auction', i: a.i });
    } else {
      this.addLog(`${B.BOARD[a.i].name} açık artırmada satılmadı`);
    }
    this.auction = null;
    this.version++;
  }

  wealth(p) {
    if (p.bankrupt) return 0;
    let total = p.money;
    for (const [i, prop] of Object.entries(this.props)) {
      if (prop.owner !== p.id) continue;
      const square = B.BOARD[i];
      total += prop.mortgaged ? Math.floor(square.price / 2) : square.price;
      if (prop.houses) total += prop.houses * Math.floor(B.GROUPS[square.group].houseCost / 2);
    }
    return total;
  }

  finishQuickGame() {
    this.settleAuction();
    this.standings = this.alive().map(p => ({ id: p.id, total: this.wealth(p) }))
      .sort((a, b) => b.total - a.total);
    this.phase = 'ended';
    this.winner = this.standings[0]?.total === this.standings[1]?.total ? null : this.standings[0]?.id || null;
    this.addLog('Hızlı masa tamamlandı');
    this.version++;
  }

  playAutomaticTurn() {
    const p = this.cur();
    if (this.auction) return;
    for (let step = 0; step < 80 && this.cur() === p && !this.auction && this.phase === 'playing'; step++) {
      const { pendingBuy, hasRolled } = this.turn;
      if (p.money < 0) {
        const owned = Object.keys(this.props).map(Number).filter((i) => this.props[i].owner === p.id);
        const building = owned.find((i) => this.props[i].houses > 0 &&
          this.groupOf(i).every((j) => this.props[j].houses <= this.props[i].houses));
        const mortgage = owned.find((i) => !this.props[i].mortgaged && !this.groupHasHouses(i));
        if (building !== undefined) this.act(p.id, 'sellHouse', { i: building });
        else if (mortgage !== undefined) this.act(p.id, 'mortgage', { i: mortgage });
        else this.act(p.id, 'bankrupt');
      } else if (pendingBuy != null) {
        if (p.money - B.BOARD[pendingBuy].price >= 300) this.act(p.id, 'buy');
        else this.act(p.id, 'decline', { auction: false });
      } else if (hasRolled) {
        this.act(p.id, 'endTurn');
        return;
      } else this.act(p.id, 'roll');
    }
  }

  // ---------- disiplin (hapis) ----------
  payJail(p) {
    this.requireTurn(p);
    if (!p.inJail) fail('Disiplin Kurulu\'nda değilsin');
    if (this.turn.hasRolled) fail('Bu tur zar attın');
    if (p.money < JAIL_FINE) fail('Paran yetmiyor');
    this.pay(p, null, JAIL_FINE, 'disiplin cezası');
    p.inJail = false; p.jailTurns = 0;
  }
  useJailCard(p) {
    this.requireTurn(p);
    if (!p.inJail) fail('Disiplin Kurulu\'nda değilsin');
    if (this.turn.hasRolled) fail('Bu tur zar attın');
    if (p.jailCards < 1) fail('Af kartın yok');
    p.jailCards--; p.inJail = false; p.jailTurns = 0;
    this.addLog(`${p.name} disiplin affı kullandı`);
  }

  // ---------- bina ve ipotek (oyun boyunca istenen an) ----------
  build(p, i) {
    this.requirePlaying();
    const sq = this.sq(i), pr = this.props[i];
    if (sq.type !== 'property') fail('Buraya bina kurulamaz');
    if (pr.owner !== p.id) fail('Bu yer senin değil');
    if (!this.ownsGroup(p.id, i)) fail('Önce bu renk setinin tamamına sahip olmalısın');
    const grp = this.groupOf(i);
    if (grp.some((j) => this.props[j].mortgaged)) fail('Setteki ipotekli yerleri önce kurtar');
    if (pr.houses >= 5) fail('Zaten otel var');
    if (pr.houses > Math.min(...grp.map((j) => this.props[j].houses))) fail('Evleri set içinde eşit dağıtmalısın');
    const cost = B.GROUPS[sq.group].houseCost;
    if (p.money < cost) fail('Paran yetmiyor');
    p.money -= cost; pr.houses++;
    this.addLog(`${p.name}, ${sq.name} üzerine ${pr.houses === 5 ? 'otel' : pr.houses + '. ev'} kurdu (${cost} YL)`);
  }
  sellHouse(p, i) {
    this.requirePlaying();
    const sq = this.sq(i), pr = this.props[i];
    if (pr.owner !== p.id) fail('Bu yer senin değil');
    if (pr.houses < 1) fail('Burada bina yok');
    const grp = this.groupOf(i);
    if (pr.houses < Math.max(...grp.map((j) => this.props[j].houses))) fail('Önce setteki en çok binalı yerden sat');
    const refund = Math.floor(B.GROUPS[sq.group].houseCost / 2);
    pr.houses--; p.money += refund;
    this.addLog(`${p.name}, ${sq.name} üzerindeki bir binayı sattı (+${refund} YL)`);
  }
  mortgage(p, i) {
    this.requirePlaying();
    const sq = this.sq(i), pr = this.props[i];
    if (pr.owner !== p.id) fail('Bu yer senin değil');
    if (pr.mortgaged) fail('Zaten ipotekli');
    if (this.groupHasHouses(i)) fail('Önce setteki binaları sat');
    const v = Math.floor(sq.price / 2);
    pr.mortgaged = true; p.money += v;
    this.addLog(`${p.name}, ${sq.name} yerini ipotek etti (+${v} YL)`);
  }
  unmortgage(p, i) {
    this.requirePlaying();
    const sq = this.sq(i), pr = this.props[i];
    if (pr.owner !== p.id) fail('Bu yer senin değil');
    if (!pr.mortgaged) fail('İpotekli değil');
    const cost = Math.ceil(sq.price * 0.55);
    if (p.money < cost) fail('Paran yetmiyor');
    pr.mortgaged = false; p.money -= cost;
    this.addLog(`${p.name}, ${sq.name} ipoteğini kaldırdı (${cost} YL)`);
  }

  // ---------- iflas ----------
  goBankrupt(p, forceBank = false) {
    if (p.bankrupt) return;
    const wasCurrent = this.cur() === p;
    // binaları yarı fiyata bankaya sat
    for (const [i, pr] of Object.entries(this.props)) {
      if (pr.owner === p.id && pr.houses > 0) {
        p.money += pr.houses * Math.floor(B.GROUPS[B.BOARD[i].group].houseCost / 2);
        pr.houses = 0;
      }
    }
    const creditor = !forceBank && p.money < 0 && p.creditor ? this.player(p.creditor) : null;
    if (creditor && !creditor.bankrupt) {
      creditor.money += p.money; // eksi bakiye, alacaklının aldığı fazlayı geri alır
      for (const pr of Object.values(this.props)) if (pr.owner === p.id) pr.owner = creditor.id;
      creditor.jailCards += p.jailCards;
      this.addLog(`${p.name} iflas etti! Varlıkları ${creditor.name} oyuncusuna geçti`);
    } else {
      for (const pr of Object.values(this.props)) {
        if (pr.owner === p.id) { pr.owner = null; pr.mortgaged = false; }
      }
      this.addLog(`${p.name} iflas etti! Mülkleri bankaya döndü`);
    }
    p.money = 0; p.bankrupt = true; p.inJail = false; p.jailCards = 0;
    this.trades = this.trades.filter((t) => t.from !== p.id && t.to !== p.id);

    const alive = this.alive();
    if (alive.length <= 1) {
      this.phase = 'ended';
      this.winner = alive[0] ? alive[0].id : null;
      this.addLog(`🏆 Oyun bitti! Kazanan: ${alive[0] ? alive[0].name : '—'}`);
      return;
    }
    if (wasCurrent) this.nextTurn();
  }

  kick(host, target) {
    this.requirePlaying();
    if (host.id !== this.hostId) fail('Sadece oda kurucusu oyuncu çıkarabilir');
    const p = this.player(target);
    if (!p || p.bankrupt) fail('Oyuncu bulunamadı');
    if (p === host) fail('Kendini çıkaramazsın, pes et');
    this.addLog(`${host.name}, ${p.name} oyuncusunu oyundan çıkardı`);
    this.goBankrupt(p, true);
  }

  // ---------- takas ----------
  cleanOffer(o, ownerId) {
    o = o && typeof o === 'object' ? o : {};
    const money = Number(o.money) || 0;
    if (!isInt(money) || money < 0 || money > 1e6) fail('Geçersiz para miktarı');
    const props = Array.isArray(o.props) ? [...new Set(o.props)] : [];
    if (props.length > 28) fail('Geçersiz teklif');
    for (const i of props) {
      const sq = this.sq(i);
      if (this.props[i].owner !== ownerId) fail(`${sq.name} teklif edenin elinde değil`);
      if (this.groupHasHouses(i)) fail(`${sq.name} setinde bina var; önce binaları sat`);
    }
    return { money, props };
  }
  validateTrade(tr) {
    const a = this.player(tr.from), b = this.player(tr.to);
    if (!a || !b || a.bankrupt || b.bankrupt) fail('Takas tarafları geçersiz');
    const give = this.cleanOffer(tr.give, a.id), get = this.cleanOffer(tr.get, b.id);
    if (give.money > a.money) fail(`${a.name} oyuncusunun parası yetmiyor`);
    if (get.money > b.money) fail(`${b.name} oyuncusunun parası yetmiyor`);
    if (!give.money && !get.money && !give.props.length && !get.props.length) fail('Boş takas olmaz');
    return { give, get };
  }
  tradePropose(p, data) {
    this.requirePlaying();
    const to = this.player(data.to);
    if (!to || to === p || to.bankrupt) fail('Geçersiz oyuncu');
    if (this.trades.filter((t) => t.from === p.id).length >= MAX_OPEN_TRADES) fail('Çok fazla açık teklifin var');
    const tr = { id: this.tradeSeq++, from: p.id, to: to.id, give: data.give, get: data.get };
    const { give, get } = this.validateTrade(tr);
    tr.give = give; tr.get = get;
    this.trades.push(tr);
    this.addLog(`${p.name}, ${to.name} oyuncusuna takas teklif etti`);
  }
  tradeAccept(p, id) {
    this.requirePlaying();
    const tr = this.trades.find((t) => t.id === id);
    if (!tr || tr.to !== p.id) fail('Teklif bulunamadı');
    const a = this.player(tr.from), b = p;
    let v;
    try { v = this.validateTrade(tr); } catch (e) {
      this.trades = this.trades.filter((t) => t !== tr);
      throw e;
    }
    a.money += v.get.money - v.give.money;
    b.money += v.give.money - v.get.money;
    for (const i of v.give.props) this.props[i].owner = b.id;
    for (const i of v.get.props) this.props[i].owner = a.id;
    this.trades = this.trades.filter((t) => t !== tr);
    this.addLog(`🤝 ${a.name} ile ${b.name} takas yaptı`);
  }
  tradeClose(p, id, side) {
    const tr = this.trades.find((t) => t.id === id);
    if (!tr || tr[side] !== p.id) fail('Teklif bulunamadı');
    this.trades = this.trades.filter((t) => t !== tr);
    this.addLog(side === 'to' ? `${p.name} takas teklifini reddetti` : `${p.name} takas teklifini geri çekti`);
  }

  // ---------- test modu (sadece test masalarında, sunucu --test ile açıldıysa) ----------
  debug(type, d = {}) {
    if (!this.test) fail('Bu masa test masası değil');
    if (this.phase !== 'playing') fail('Oyun şu an oynanmıyor');
    d = d && typeof d === 'object' ? d : {};
    const P = (id) => { const p = this.player(id); if (!p || p.bankrupt) fail('Oyuncu bulunamadı'); return p; };
    const sqIndex = (i) => { i = Number(i); if (!isInt(i) || i < 0 || i >= 40) fail('Geçersiz kare'); return i; };
    const resetGroupHouses = (i) => { if (B.BOARD[i].group) for (const j of this.groupOf(i)) this.props[j].houses = 0; };
    const T = (text) => this.addLog(`🧪 ${text}`);
    switch (type) {
      case 'setDice': {
        const a = Number(d.d1), b = Number(d.d2);
        if (![a, b].every((v) => isInt(v) && v >= 1 && v <= 6)) fail('Zar 1 ile 6 arasında olmalı');
        this.forcedDice = [a, b];
        T(`Sonraki zar ${a} + ${b} olarak ayarlandı`);
        break;
      }
      case 'teleport': {
        const p = P(d.pid), i = sqIndex(d.i);
        if (d.land && this.cur() !== p) fail('Kare etkisi sadece sırası gelen oyuncu için uygulanır');
        this.turn.pendingBuy = d.land ? null : this.turn.pendingBuy;
        p.pos = i;
        T(`${p.name} → ${B.BOARD[i].name}${d.land ? ' (kare etkisi uygulandı)' : ''}`);
        if (d.land) this.land(p);
        break;
      }
      case 'setMoney': {
        const p = P(d.pid), m = Number(d.money);
        if (!isInt(m) || m < -100000 || m > 10000000) fail('Geçersiz miktar');
        p.money = m;
        if (m < 0) p.creditor = null;
        T(`${p.name} bakiyesi ${m} YL yapıldı`);
        break;
      }
      case 'setOwner': {
        const i = sqIndex(d.i), sq = this.sq(i), pr = this.props[i];
        const owner = d.pid ? P(d.pid) : null;
        resetGroupHouses(i);
        pr.owner = owner ? owner.id : null;
        if (!owner) pr.mortgaged = false;
        T(`${sq.name} sahibi: ${owner ? owner.name : 'Banka'}`);
        break;
      }
      case 'setHouses': {
        const i = sqIndex(d.i), sq = this.sq(i), pr = this.props[i], n = Number(d.n);
        if (sq.type !== 'property') fail('Buraya bina kurulamaz');
        if (!pr.owner) fail('Önce bir sahip ata');
        if (!isInt(n) || n < 0 || n > 5) fail('Bina sayısı 0–5 olmalı');
        pr.houses = n; pr.mortgaged = false;
        T(`${sq.name}: ${n === 5 ? 'otel' : n + ' ev'}`);
        break;
      }
      case 'toggleMortgage': {
        const i = sqIndex(d.i), sq = this.sq(i), pr = this.props[i];
        if (!pr.owner) fail('Sahipsiz yer ipotek edilemez');
        resetGroupHouses(i);
        pr.mortgaged = !pr.mortgaged;
        T(`${sq.name} ${pr.mortgaged ? 'ipotekli' : 'ipotekten çıktı'}`);
        break;
      }
      case 'giveGroup': {
        const p = P(d.pid), g = String(d.group);
        const squares = B.BOARD.filter((s) => (g === 'transit' || g === 'utility' ? s.type === g : s.group === g));
        if (!squares.length) fail('Geçersiz set');
        for (const s of squares) Object.assign(this.props[s.i], { owner: p.id, houses: 0, mortgaged: false });
        T(`${p.name} şu seti aldı: ${squares.map((s) => s.short).join(', ')}`);
        break;
      }
      case 'card': {
        const p = P(d.pid), deck = d.deck === 'chest' ? 'chest' : 'chance', list = deck === 'chance' ? B.CHANCE : B.CHEST, k = Number(d.k);
        if (!isInt(k) || !list[k]) fail('Kart bulunamadı');
        if (this.cur() !== p) fail('Kart sadece sırası gelen oyuncuya uygulanır');
        this.applyCard(p, deck, list[k]);
        break;
      }
      case 'jail': this.sendToJail(P(d.pid)); break;
      case 'jailCard': { const p = P(d.pid); p.jailCards++; T(`${p.name} bir af kartı aldı`); break; }
      case 'resetTurn': this.turn = { hasRolled: false, doubles: 0, dice: null, pendingBuy: null }; T('Tur sıfırlandı, zar yeniden atılabilir'); break;
      case 'forceNext': T('Sıra zorla geçirildi'); this.nextTurn(); break;
      case 'scatter': {
        const alive = this.alive();
        for (const s of B.BOARD) if (B.isOwnable(s)) Object.assign(this.props[s.i], { owner: alive[Math.floor(this.rng() * alive.length)].id, houses: 0, mortgaged: false });
        T('Tüm tapular oyunculara rastgele dağıtıldı');
        break;
      }
      case 'clearBoard': {
        for (const pr of Object.values(this.props)) Object.assign(pr, { owner: null, houses: 0, mortgaged: false });
        T('Tüm tapular bankaya döndü');
        break;
      }
      default: fail('Bilinmeyen test komutu');
    }
    this.version++;
  }

  // ---------- istemciye giden durum ----------
  publicState() {
    const cur = this.cur();
    return {
      code: this.code,
      phase: this.phase,
      hostId: this.hostId,
      players: this.players.map((p) => ({
        id: p.id, name: p.name, color: p.color, pawn: this.pawnIndex(p), money: p.money, pos: p.pos, inJail: p.inJail,
        maxDebt: p.maxDebt || 0, wealth: this.wealth(p), rentEarned: p.rentEarned || 0, paid: p.paid || 0,
        rolls: p.rolls || 0, doublesRolled: p.doublesRolled || 0,
        jailTurns: p.jailTurns, jailCards: p.jailCards, skipTurns: p.skipTurns || 0, bankrupt: p.bankrupt, connected: p.connected,
      })),
      props: this.props,
      current: this.phase === 'playing' && cur ? cur.id : null,
      turn: this.turn,
      turnNo: this.turnNo,
      log: this.log.slice(-40),
      chat: this.chat,
      trades: this.trades,
      winner: this.winner,
      auction: this.auction,
      quick: this.quick,
      endsAt: this.endsAt,
      turnDeadline: this.turnDeadline || null,
      standings: this.standings,
      lastCard: this.lastCard,
      test: !!this.test,
      solo: !!this.solo,
      forcedDice: this.test ? this.forcedDice || null : null,
      lastDice: this.lastDice || null,
      version: this.version,
    };
  }
}

module.exports = { Game, GameError, MAX_PLAYERS, START_MONEY };
