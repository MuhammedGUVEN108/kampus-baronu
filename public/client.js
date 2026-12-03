(() => {
  'use strict';

  // ---------- küçük yardımcılar ----------
  const $ = (s, r = document) => r.querySelector(s);
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') for (const [sk, sv] of Object.entries(v)) el.style.setProperty(sk, sv);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  const fmt = (n) => `${Number(n).toLocaleString('tr-TR')}₺`;
  function toast(msg, err) {
    const t = h('div', { class: 'toast' + (err ? ' err' : '') }, msg);
    $('#toasts').append(t);
    setTimeout(() => t.remove(), 3500);
  }
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const ICONS = { 0: '🎓', 10: '⚖️', 20: '🌳', 30: '🚨', 5: '🚇', 15: '🚐', 25: '🚌', 35: '⛴️', 12: '📶', 28: '⚡' };
  const TYPE_ICON = { chance: '📢', chest: '💬', tax: '🧾' };

  // ---------- oturum ----------
  let token = localStorage.getItem('kb_token');
  if (!token || !/^[A-Za-z0-9_-]{16,64}$/.test(token)) {
    token = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^A-Za-z0-9]/g, '');
    localStorage.setItem('kb_token', token);
  }
  const S = { board: null, groups: null, state: null, me: null, code: localStorage.getItem('kb_room'), view: null, modal: null, diceKey: null, chatLen: 0 };

  const socket = io();
  socket.on('board', (d) => { S.board = d.board; S.groups = d.groups; render(); });
  socket.on('connect', () => {
    if (!S.code) return render();
    socket.emit('join', { code: S.code, token }, (res) => {
      if (res && res.ok) { S.me = res.playerId; render(); }
      else { forgetRoom(); render(); }
    });
  });
  socket.on('disconnect', () => toast('Bağlantı koptu, yeniden bağlanılıyor…', true));
  socket.on('state', (st) => { S.state = st; render(); });

  function forgetRoom() {
    localStorage.removeItem('kb_room');
    S.code = null; S.state = null; S.me = null; S.view = null; closeModal();
    history.replaceState({}, '', '/');
  }
  function enterRoom(res) {
    S.me = res.playerId; S.code = res.code;
    localStorage.setItem('kb_room', res.code);
    history.replaceState({}, '', `/?oda=${res.code}`);
    render();
  }
  function act(type, data) {
    socket.emit('action', { type, data }, (res) => { if (!res || !res.ok) toast((res && res.error) || 'Hata', true); });
  }

  // ---------- durum okuyucular ----------
  const st = () => S.state;
  const player = (id) => st().players.find((p) => p.id === id);
  const me = () => player(S.me);
  const groupOf = (i) => S.board.filter((s) => s.group === S.board[i].group).map((s) => s.i);
  const groupHasHouses = (i) => S.board[i].type === 'property' && groupOf(i).some((j) => st().props[j].houses > 0);
  const sqColor = (sq) => (sq.group ? S.groups[sq.group].color : '#0b2a55');
  const ownable = (sq) => ['property', 'transit', 'utility'].includes(sq.type);

  // ---------- ana çizim ----------
  function render() {
    const app = $('#app');
    if (!S.board) { app.replaceChildren(h('div', { class: 'home' }, h('div', { class: 'card' }, 'Yükleniyor…'))); return; }
    if (!S.code || !S.state || S.state.code !== S.code) { if (S.view !== 'home' || !app.children.length) renderHome(); return; }
    if (S.state.phase === 'lobby') return renderLobby();
    if (S.view !== 'game') buildGame();
    updateGame();
  }

  function logoBlock() {
    return [
      h('div', { class: 'logo' },
        h('img', { class: 'star', src: '/favicon.svg', alt: '' }),
        h('h1', null, 'Kampüs Baronu')),
      h('p', { class: 'tag' }, 'Yıldızlıların emlak ticareti oyunu. Kampüsü satın al, arkadaşlarını iflas ettir.'),
    ];
  }

  function renderHome() {
    S.view = 'home';
    const urlCode = new URLSearchParams(location.search).get('oda') || '';
    const name = h('input', { id: 'name', maxlength: 16, placeholder: 'Örn. Ayşe', value: localStorage.getItem('kb_name') || '', autocomplete: 'nickname' });
    const code = h('input', { class: 'code-input', maxlength: 5, placeholder: 'KOD', value: urlCode.toUpperCase() });
    const getName = () => {
      const n = name.value.trim();
      if (!n) { toast('Önce bir takma ad yaz', true); name.focus(); return null; }
      localStorage.setItem('kb_name', n);
      return n;
    };
    const create = () => {
      const n = getName(); if (!n) return;
      socket.emit('create', { name: n, token }, (res) => res.ok ? enterRoom(res) : toast(res.error, true));
    };
    const join = () => {
      const n = getName(); if (!n) return;
      const c = code.value.trim().toUpperCase();
      if (c.length !== 5) return toast('Oda kodu 5 karakter', true);
      socket.emit('join', { code: c, name: n, token }, (res) => res.ok ? enterRoom(res) : toast(res.error, true));
    };
    code.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
    $('#app').replaceChildren(h('div', { class: 'home' }, h('div', { class: 'card' },
      logoBlock(),
      h('div', { class: 'field' }, h('label', { for: 'name' }, 'Takma adın'), name),
      urlCode ? null : h('button', { class: 'gold', style: { width: '100%' }, onclick: create }, 'Yeni oda kur'),
      urlCode ? null : h('div', { class: 'or' }, 'ya da arkadaşının odasına katıl'),
      h('div', { class: 'row' }, code, h('button', { onclick: join }, 'Katıl')),
      h('p', { class: 'foot' }, '2–6 kişi · Kayıt yok · Telefonda da çalışır'),
    )));
  }

  function renderLobby() {
    S.view = 'lobby';
    const s = st(), isHost = s.hostId === S.me;
    const link = `${location.origin}/?oda=${s.code}`;
    const share = async () => {
      try {
        if (navigator.share) await navigator.share({ title: 'Kampüs Baronu', text: 'Kampüs Baronu odama gel!', url: link });
        else { await navigator.clipboard.writeText(link); toast('Davet linki kopyalandı'); }
      } catch (_) { /* iptal */ }
    };
    $('#app').replaceChildren(h('div', { class: 'home' }, h('div', { class: 'card' },
      logoBlock(),
      h('div', { class: 'muted' }, 'Oda kodu'),
      h('div', { class: 'room-code' }, s.code),
      h('button', { class: 'ghost', style: { width: '100%' }, onclick: share }, '🔗 Davet linkini paylaş'),
      h('ul', { class: 'lobby-list' }, s.players.map((p) => h('li', null,
        h('span', { class: 'dot', style: { background: p.color } }),
        h('span', { style: { flex: '1' } }, p.name, p.id === S.me ? ' (sen)' : ''),
        p.id === s.hostId ? h('span', { class: 'badge' }, 'kurucu') : null,
        p.connected ? null : h('span', { class: 'off' }, 'bağlı değil'),
      ))),
      isHost
        ? h('button', { class: 'gold', style: { width: '100%' }, disabled: s.players.length < 2, onclick: () => act('start') },
          s.players.length < 2 ? 'Arkadaşlarını bekle (en az 2 kişi)' : `Oyunu başlat (${s.players.length} kişi)`)
        : h('p', { class: 'muted', style: { 'text-align': 'center' } }, 'Kurucunun oyunu başlatması bekleniyor…'),
      h('p', { class: 'foot' }, h('a', { href: '#', onclick: (e) => { e.preventDefault(); socket.emit('leave', {}, () => {}); forgetRoom(); render(); } }, 'Odadan ayrıl')),
    )));
  }

  // ---------- oyun ekranı ----------
  function cellPos(i) {
    if (i <= 10) return [11, 11 - i];
    if (i <= 20) return [11 - (i - 10), 1];
    if (i <= 30) return [1, 1 + (i - 20)];
    return [1 + (i - 30), 11];
  }
  function cellSide(i) {
    if (i % 10 === 0) return 'corner';
    if (i < 10) return 'side-b';
    if (i < 20) return 'side-l';
    if (i < 30) return 'side-t';
    return 'side-r';
  }

  function buildGame() {
    S.view = 'game'; S.diceKey = null; S.chatLen = 0;
    const cells = S.board.map((sq) => {
      const [r, c] = cellPos(sq.i), side = cellSide(sq.i);
      const kids = [];
      if (sq.type === 'property') kids.push(h('div', { class: 'band' }), h('div', { class: 'nm' }, sq.short), h('div', { class: 'pr' }, fmt(sq.price)));
      else if (side === 'corner') kids.push(h('div', { class: 'ic' }, ICONS[sq.i]), h('div', { class: 'nm' }, sq.short));
      else {
        kids.push(h('div', { class: 'nm' }, sq.short), h('div', { class: 'ic' }, ICONS[sq.i] || TYPE_ICON[sq.type] || ''));
        kids.push(h('div', { class: 'pr' }, sq.price ? fmt(sq.price) : sq.amount ? fmt(sq.amount) : ''));
      }
      kids.push(h('div', { class: 'houses' }), h('div', { class: 'tokens' }));
      return h('div', {
        class: `cell ${side}${side === 'corner' ? ' corner' : ''}`, id: `c${sq.i}`, title: sq.name,
        style: { 'grid-row': String(r), 'grid-column': String(c), '--c': sq.group ? S.groups[sq.group].color : 'transparent' },
        onclick: () => openSquare(sq.i),
      }, kids);
    });
    const chatInput = h('input', { maxlength: 200, placeholder: 'Mesaj yaz…' });
    const chatForm = h('form', {
      class: 'chat-form', onsubmit: (e) => {
        e.preventDefault();
        const text = chatInput.value.trim(); if (!text) return;
        socket.emit('chat', { text }, (res) => { if (!res.ok) toast(res.error, true); });
        chatInput.value = '';
      },
    }, chatInput, h('button', { class: 'small' }, 'Gönder'));

    $('#app').replaceChildren(h('div', { class: 'game' },
      h('div', { class: 'board-wrap' }, h('div', { class: 'board', id: 'board' }, cells, h('div', { class: 'center', id: 'center' }))),
      h('div', { class: 'panel' },
        h('div', { class: 'box' }, h('h3', null, 'Oyuncular'), h('ul', { class: 'players', id: 'players' })),
        h('div', { class: 'box act-box' }, h('h3', null, 'Hamlen'), h('div', { id: 'actions' })),
        h('div', { class: 'box', id: 'trades-box' }, h('h3', null, 'Takas teklifleri'), h('div', { id: 'trades' })),
        h('div', { class: 'box' }, h('h3', null, 'Mülklerin'), h('div', { class: 'my-props', id: 'myprops' })),
        h('div', { class: 'box' }, h('h3', null, 'Sohbet'), h('div', { class: 'chatlog', id: 'chat' }), chatForm),
        h('div', { class: 'box' }, h('h3', null, 'Olaylar'), h('div', { class: 'log', id: 'log' })),
      ),
      h('div', { id: 'win' }),
    ));
  }

  function die(v, anim) {
    return h('div', { class: 'die' + (anim ? ' roll' : '') },
      Array.from({ length: 9 }, (_, k) => h('span', { style: { visibility: PIPS[v] && PIPS[v].includes(k) ? 'visible' : 'hidden' } })));
  }

  function updateGame() {
    const s = st(), m = me();
    if (!m) return;
    // tahta
    for (const sq of S.board) {
      const cell = $(`#c${sq.i}`);
      if (ownable(sq)) {
        const pr = s.props[sq.i], owner = pr.owner ? player(pr.owner) : null;
        cell.classList.toggle('owned', !!owner);
        cell.style.setProperty('--owner', owner ? owner.color : 'transparent');
        cell.classList.toggle('mortgaged', pr.mortgaged);
        const hs = cell.querySelector('.houses');
        hs.replaceChildren(...(pr.houses === 5 ? [h('div', { class: 'hotel' })] : Array.from({ length: pr.houses }, () => h('div', { class: 'house' }))));
      }
      cell.querySelector('.tokens').replaceChildren(...s.players.filter((p) => !p.bankrupt && p.pos === sq.i).map((p) =>
        h('div', { class: 'token' + (p.id === S.me ? ' me' : ''), style: { '--pc': p.color }, title: p.name }, p.name[0].toLocaleUpperCase('tr'))));
    }
    // orta alan
    const cur = s.current ? player(s.current) : null;
    const lastRoll = [...s.log].reverse().find((l) => l.text.includes('zar attı'));
    const key = lastRoll ? lastRoll.t + lastRoll.text : null;
    const anim = key && key !== S.diceKey; S.diceKey = key;
    $('#center').replaceChildren(...[
      h('div', { class: 'sub' }, 'Yıldız Teknik Sürümü'),
      h('div', { class: 'title' }, 'KAMPÜS BARONU'),
      s.lastDice ? h('div', { class: 'dice' }, die(s.lastDice[0], anim), die(s.lastDice[1], anim)) : null,
      cur ? h('div', { class: 'turn-banner', style: { color: cur.color } }, cur.id === S.me ? 'Sıra sende!' : `Sıra: ${cur.name}`) : null,
      s.lastCard ? h('div', { class: 'card-pop' }, h('b', null, s.lastCard.title), s.lastCard.text) : null,
    ].filter(Boolean));
    // oyuncular
    $('#players').replaceChildren(...s.players.map((p) => h('li', { class: (p.id === s.current ? 'turn' : '') + (p.bankrupt ? ' bk' : '') },
      h('span', { class: 'dot', style: { background: p.color } }),
      h('span', { class: 'nm' }, p.id === s.hostId ? '👑 ' : '', p.name, p.id === S.me ? ' (sen)' : '', p.inJail ? ' ⚖️' : '', p.jailCards ? ` 🎫×${p.jailCards}` : ''),
      p.connected ? null : h('span', { class: 'off' }, 'çevrimdışı'),
      h('span', { class: 'money' + (p.money < 0 ? ' neg' : '') }, fmt(p.money)),
      s.hostId === S.me && p.id !== S.me && !p.bankrupt && s.phase === 'playing'
        ? h('button', { class: 'small ghost', title: 'Oyundan çıkar', onclick: () => confirm(`${p.name} oyundan çıkarılsın mı? Mülkleri bankaya döner.`) && act('kick', { target: p.id }) }, '✕')
        : null,
    )));
    renderActions();
    // mülklerim
    const mine = S.board.filter((sq) => ownable(sq) && s.props[sq.i].owner === S.me);
    $('#myprops').replaceChildren(...(mine.length ? mine.map((sq) => h('button', {
      class: 'chip' + (s.props[sq.i].mortgaged ? ' mort' : ''), style: { '--c': sqColor(sq) }, onclick: () => openSquare(sq.i),
    }, sq.short, s.props[sq.i].houses ? ` (${s.props[sq.i].houses === 5 ? 'otel' : s.props[sq.i].houses + ' ev'})` : '')) : [h('span', { class: 'muted' }, 'Henüz mülkün yok.')]));
    // takaslar
    const myTrades = s.trades.filter((t) => t.to === S.me || t.from === S.me);
    $('#trades-box').classList.toggle('hidden', !myTrades.length);
    $('#trades').replaceChildren(...myTrades.map(tradeView));
    // sohbet (sadece yeni mesaj gelince yeniden çiz)
    if (s.chat.length !== S.chatLen || s.chat.length === 60) {
      const box = $('#chat'), atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 30;
      box.replaceChildren(...s.chat.map((c) => h('div', { class: 'msg', style: { '--c': c.color } }, h('b', null, c.name, ': '), c.text)));
      if (atBottom || S.chatLen === 0) box.scrollTop = box.scrollHeight;
      S.chatLen = s.chat.length;
    }
    // olay günlüğü (yeniden eskiye)
    $('#log').replaceChildren(...[...s.log].reverse().map((l) => h('div', null, l.text)));
    // kazanan
    const winner = s.phase === 'ended' && s.winner ? player(s.winner) : null;
    $('#win').replaceChildren(s.phase === 'ended' ? h('div', { class: 'win' }, h('div', { class: 'card' },
      h('div', { style: { 'font-size': '3rem' } }, '🏆'),
      h('h2', null, winner ? winner.name : 'Oyun bitti'),
      h('p', null, winner ? 'Kampüsün yeni baronu!' : ''),
      h('button', { class: 'gold', onclick: () => { forgetRoom(); render(); } }, 'Ana sayfaya dön'))) : '');
    if (S.modal && S.modal.type === 'sq') renderSquareModal();
  }

  function renderActions() {
    const s = st(), m = me(), t = s.turn, isTurn = s.current === S.me, box = $('#actions');
    const parts = [];
    const btns = [];
    if (m.bankrupt) {
      parts.push(h('p', { class: 'hint' }, 'İflas ettin. Oyunu izlemeye devam edebilirsin.'));
      btns.push(h('button', { class: 'ghost', onclick: () => { forgetRoom(); render(); } }, 'Ana sayfa'));
      return box.replaceChildren(...parts, h('div', { class: 'actions' }, btns));
    }
    if (m.money < 0) parts.push(h('div', { class: 'warn' }, `Bakiyen eksi (${fmt(m.money)}). Mülklerine dokunup bina sat ya da ipotek et; olmuyorsa iflas et.`));
    if (isTurn) {
      if (t.pendingBuy != null) {
        const sq = S.board[t.pendingBuy];
        parts.push(h('p', { class: 'hint' }, `${sq.name} sahipsiz. ${fmt(sq.price)} karşılığında almak ister misin?`));
        btns.push(h('button', { class: 'gold', disabled: m.money < sq.price, onclick: () => act('buy') }, `Satın al (${fmt(sq.price)})`));
        btns.push(h('button', { class: 'ghost', onclick: () => act('decline') }, 'Pas geç'));
        btns.push(h('button', { class: 'ghost', onclick: () => openSquare(sq.i) }, 'Detay'));
      } else if (!t.hasRolled) {
        if (m.inJail) {
          parts.push(h('p', { class: 'hint' }, `Disiplin Kurulu'ndasın (${m.jailTurns}/3). Çift atarsan çıkarsın.`));
          btns.push(h('button', { class: 'gold', disabled: m.money < 0, onclick: () => act('roll') }, '🎲 Çift dene'));
          btns.push(h('button', { disabled: m.money < 50, onclick: () => act('payJail') }, 'Ceza öde (50₺)'));
          if (m.jailCards) btns.push(h('button', { class: 'ok', onclick: () => act('useJailCard') }, 'Af kartı kullan'));
        } else {
          if (t.doubles > 0) parts.push(h('p', { class: 'hint' }, 'Çift attın, bir daha at!'));
          btns.push(h('button', { class: 'gold', disabled: m.money < 0, onclick: () => act('roll') }, '🎲 Zar at'));
        }
      } else {
        btns.push(h('button', { class: 'gold', disabled: m.money < 0, onclick: () => act('endTurn') }, 'Turu bitir ➜'));
      }
    } else if (s.current) {
      parts.push(h('p', { class: 'hint muted' }, `${player(s.current).name} oynuyor…`));
    }
    btns.push(h('button', { class: 'ghost', onclick: openTrade }, '🤝 Takas'));
    btns.push(h('button', {
      class: m.money < 0 ? 'danger' : 'ghost',
      onclick: () => confirm(m.money < 0 ? 'İflas etmek istediğine emin misin?' : 'Pes etmek istediğine emin misin? Mülklerin bankaya döner.') && act('bankrupt'),
    }, m.money < 0 ? 'İflas et' : 'Pes et'));
    box.replaceChildren(...parts, h('div', { class: 'actions' }, btns));
  }

  function offerText(o) {
    const items = o.props.map((i) => S.board[i].short);
    if (o.money) items.push(fmt(o.money));
    return items.length ? items.join(', ') : 'hiçbir şey';
  }
  function tradeView(tr) {
    const from = player(tr.from), to = player(tr.to), incoming = tr.to === S.me;
    return h('div', { class: 'trade' },
      h('div', null, h('b', null, incoming ? `${from.name} teklif ediyor` : `${to.name} oyuncusuna teklifin`)),
      h('div', null, `${from.name} verir: ${offerText(tr.give)}`),
      h('div', null, `${to.name} verir: ${offerText(tr.get)}`),
      h('div', { class: 'row' }, incoming
        ? [h('button', { class: 'small ok', onclick: () => act('tradeAccept', { id: tr.id }) }, 'Kabul et'),
          h('button', { class: 'small danger', onclick: () => act('tradeReject', { id: tr.id }) }, 'Reddet')]
        : [h('button', { class: 'small ghost', onclick: () => act('tradeCancel', { id: tr.id }) }, 'Geri çek')]));
  }

  // ---------- pencereler ----------
  function closeModal() { S.modal = null; $('#modal').classList.add('hidden'); }
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  function showModal(...kids) { $('#modal-box').replaceChildren(...kids); $('#modal').classList.remove('hidden'); }

  function openSquare(i) { S.modal = { type: 'sq', i }; renderSquareModal(); }
  function renderSquareModal() {
    const s = st(), sq = S.board[S.modal.i];
    const head = h('div', { class: 'modal-head', style: { '--c': sqColor(sq) } },
      h('h2', null, sq.name), h('small', null, sq.group ? S.groups[sq.group].name : ({ transit: 'Ulaşım', utility: 'Kampüs hizmeti', chance: 'Kart', chest: 'Kart', tax: 'Ödeme' }[sq.type] || 'Köşe')));
    const body = h('div', { class: 'modal-body' });
    const close = h('button', { class: 'ghost', onclick: closeModal }, 'Kapat');
    if (!ownable(sq)) {
      const desc = {
        go: 'Buradan her geçişte 200₺ burs alırsın.', jail: 'Sadece ziyaret ediyorsan bir şey olmaz. Cezalıysan çift atman, 50₺ ödemen ya da af kartı kullanman gerekir.',
        parking: 'Çimlerde dinlen. Hiçbir şey olmaz.', gotojail: 'Doğrudan Disiplin Kurulu\'na gidersin, başlangıçtan geçmezsin.',
        chance: 'Rektörlük Duyurusu destesinden bir kart çekersin.', chest: 'Kampüs Dedikodusu destesinden bir kart çekersin.',
        tax: `Bankaya ${fmt(sq.amount || 0)} ödersin.`,
      }[sq.type];
      body.append(h('p', null, desc), h('div', { class: 'actions' }, close));
      return showModal(head, body);
    }
    const pr = s.props[sq.i], owner = pr.owner ? player(pr.owner) : null;
    const rows = [];
    if (sq.type === 'property') {
      const labels = ['Arsa (set tamamsa ×2)', '1 ev', '2 ev', '3 ev', '4 ev', 'Otel'];
      sq.rent.forEach((r, k) => rows.push(h('tr', { class: owner && pr.houses === k ? 'now' : '' }, h('td', null, labels[k]), h('td', null, fmt(r)))));
      rows.push(h('tr', null, h('td', null, 'Ev / otel maliyeti'), h('td', null, fmt(S.groups[sq.group].houseCost))));
    } else if (sq.type === 'transit') {
      [25, 50, 100, 200].forEach((r, k) => rows.push(h('tr', null, h('td', null, `${k + 1} ulaşım noktası`), h('td', null, fmt(r)))));
    } else {
      rows.push(h('tr', null, h('td', null, '1 hizmet'), h('td', null, 'zar × 4')), h('tr', null, h('td', null, '2 hizmet'), h('td', null, 'zar × 10')));
    }
    rows.push(h('tr', null, h('td', null, 'İpotek değeri'), h('td', null, fmt(Math.floor(sq.price / 2)))));
    body.append(
      h('p', null, 'Fiyat: ', h('b', null, fmt(sq.price)), ' · Sahibi: ', owner ? h('b', { style: { color: owner.color } }, owner.name) : 'yok',
        pr.mortgaged ? h('b', { style: { color: 'var(--bad)' } }, ' (ipotekli)') : ''),
      h('table', { class: 'rent-table' }, rows),
    );
    const btns = [];
    if (owner && owner.id === S.me && s.phase === 'playing' && !me().bankrupt) {
      if (sq.type === 'property' && !pr.mortgaged) {
        btns.push(h('button', { class: 'ok', disabled: pr.houses >= 5 || !groupOf(sq.i).every((j) => s.props[j].owner === S.me), title: 'Ev kurmak için setin tamamına sahip olmalısın', onclick: () => act('build', { i: sq.i }) }, pr.houses === 4 ? 'Otel kur' : 'Ev kur'));
        if (pr.houses > 0) btns.push(h('button', { onclick: () => act('sellHouse', { i: sq.i }) }, `Bina sat (+${fmt(Math.floor(S.groups[sq.group].houseCost / 2))})`));
      }
      if (!pr.mortgaged) btns.push(h('button', { class: 'ghost', disabled: groupHasHouses(sq.i), onclick: () => act('mortgage', { i: sq.i }) }, `İpotek et (+${fmt(Math.floor(sq.price / 2))})`));
      else btns.push(h('button', { class: 'gold', onclick: () => act('unmortgage', { i: sq.i }) }, `İpoteği kaldır (${fmt(Math.ceil(sq.price * 0.55))})`));
    }
    btns.push(close);
    body.append(h('div', { class: 'actions' }, btns));
    showModal(head, body);
  }

  function openTrade() {
    const s = st();
    const others = s.players.filter((p) => p.id !== S.me && !p.bankrupt);
    if (!others.length) return toast('Takas yapacak kimse yok', true);
    if (s.phase !== 'playing') return;
    S.modal = { type: 'trade' };
    const sel = h('select', null, others.map((p) => h('option', { value: p.id }, p.name)));
    const giveMoney = h('input', { type: 'number', min: 0, step: 10, value: 0 });
    const getMoney = h('input', { type: 'number', min: 0, step: 10, value: 0 });
    const giveList = h('div', { class: 'checks' }), getList = h('div', { class: 'checks' });
    const listFor = (pid, el) => {
      const items = S.board.filter((sq) => ownable(sq) && st().props[sq.i].owner === pid && !groupHasHouses(sq.i));
      el.replaceChildren(...(items.length ? items.map((sq) => h('label', { style: { '--c': sqColor(sq) } },
        h('input', { type: 'checkbox', value: sq.i }), sq.short, st().props[sq.i].mortgaged ? ' (ipotekli)' : '')) : [h('span', { class: 'muted' }, 'Takaslanabilir mülk yok')]));
    };
    const refresh = () => { listFor(S.me, giveList); listFor(sel.value, getList); };
    sel.addEventListener('change', refresh);
    refresh();
    const picked = (el) => [...el.querySelectorAll('input:checked')].map((x) => Number(x.value));
    const send = () => {
      const data = {
        to: sel.value,
        give: { money: Math.max(0, Math.floor(Number(giveMoney.value) || 0)), props: picked(giveList) },
        get: { money: Math.max(0, Math.floor(Number(getMoney.value) || 0)), props: picked(getList) },
      };
      socket.emit('action', { type: 'tradePropose', data }, (res) => {
        if (!res.ok) return toast(res.error, true);
        toast('Teklif gönderildi'); closeModal();
      });
    };
    showModal(
      h('div', { class: 'modal-head' }, h('h2', null, '🤝 Takas teklifi'), h('small', null, 'Binası olan setler takas edilemez')),
      h('div', { class: 'modal-body' },
        h('div', { class: 'field' }, h('label', null, 'Kiminle?'), sel),
        h('div', { class: 'trade-cols' },
          h('div', null, h('h4', null, 'Ben veriyorum'), giveList, h('h4', null, 'Para (₺)'), giveMoney),
          h('div', null, h('h4', null, 'Ben istiyorum'), getList, h('h4', null, 'Para (₺)'), getMoney)),
        h('div', { class: 'actions', style: { 'margin-top': '14px' } },
          h('button', { class: 'gold', onclick: send }, 'Teklifi gönder'),
          h('button', { class: 'ghost', onclick: closeModal }, 'Vazgeç'))));
  }

  render();
})();
