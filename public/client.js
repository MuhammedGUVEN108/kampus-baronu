(() => {
  'use strict';

  // ================= yardımcılar =================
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
      if (kid == null || kid === false || kid === '') continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const reducedPref = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // arka plandaki sekmede zamanlayıcılar yavaşlar; animasyonu atla ki geri dönünce tahta güncel olsun
  const fast = () => reducedPref || document.hidden;
  const fmt = (n) => `${Number(n).toLocaleString('tr-TR')} YL`;
  function toast(msg, err) {
    const t = h('div', { class: 'toast' + (err ? ' err' : '') }, msg);
    $('#toasts').append(t);
    setTimeout(() => t.remove(), 3600);
  }

  // Lucide tarzı çizgi ikonlar (sabit içerik)
  const ICON = {
    tune:'<path d="M3 6h4m4 0h10M3 18h10m4 0h4"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="18" r="2"/>',
    cat:'<path d="M3 12 4 3l5 4h6l5-4 1 9q0 9-9 9t-9-9Z"/><path d="M8 12h.1m7.9 0h.1M11 15l1 1 1-1M6 16l-5 1m17-1 5 1"/>',
    plane:'<path d="m2 14 8-5 1-6q1-3 2 0l1 6 8 5v2l-8-2v4l2 3H8l2-3v-4l-8 2Z"/>',
    book:'<path d="M2 5q6-2 10 1 4-3 10-1v15q-6-2-10 0-4-2-10 0ZM12 6v14M5 9l4 1m-4 3 4 1"/>',
    bowl:'<path d="M2 11h20q-1 10-10 10T2 11ZM7 8Q4 6 7 4m5 4q-3-2 0-5m5 5q-3-2 0-4"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2q0-5 7-5t7 5v2M16 4q7 4 0 8m2 3q4 1 4 6"/>',
    pauseTour: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
    playTour: '<path fill="currentColor" d="M6 4v16l13-8z"/>',
    rotateTour: '<path d="M4 9a9 9 0 1 1 0 6M4 3v6h6"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 2.5l2.9 6.4 7 .7-5.2 4.7 1.5 6.9L12 17.7l-6.2 3.5 1.5-6.9L2.1 9.6l7-.7z"/>',
    gateArt: '<path d="M2 20h20M3 19V7h4v12m10 0V7h4v12M7 9h10M8 7h8m-7 12v-4a3 3 0 0 1 6 0v4M3 5h18"/>',
    hamamArt: '<path d="M2 20h20M4 19v-7h16v7M5 12a7 7 0 0 1 14 0M12 5V3m-2 16v-3a2 2 0 0 1 4 0v3M6 15h1m10 0h1"/>',
    palaceArt: '<path d="M2 21h20M3 20V8h4m10 0h4v12M7 20V6l5-3 5 3v14M5 11v2m0 3v2m5-7v2m4-2v2m5-2v2m0 3v2m-9 3v-3h4v3"/>',
    gardenArt: '<path d="M2 21h20M6 20v-6m-4 0h8L6 4zm10 4h9m-8 0v3m6-3v3m-7-6h8v3"/><circle cx="18" cy="6" r="2"/>',
    coffee: '<path d="M5 6h14m-13 0 2 15h8l2-15M7 3h10l2 3H5l2-3zm0 8h10m-9 5h8"/>',
    treeStar: '<path d="M9 4 4 12h2l-4 6h14l-4-6h2L9 4zm0 14v4"/><path fill="currentColor" stroke="none" d="m18 2 1.2 2.8 3 .3L20 7l.6 3L18 8.5 15.4 10l.6-3-2.2-1.9 3-.3z"/>',
    cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/><path d="M22 10v6"/>',
    scale: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/><path d="m16 16 3-8 3 8c-.9.7-1.9 1-3 1s-2.1-.3-3-1z"/><path d="m2 16 3-8 3 8c-.9.7-1.9 1-3 1s-2.1-.3-3-1z"/>',
    tree: '<path d="M12 2 6 11h3l-4 6h14l-4-6h3z"/><path d="M12 17v5"/>',
    siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 18h14v3H5z"/><path d="M12 2v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14"/><path d="M9 14h.01"/><path d="M15 14h.01"/><path d="m8 21 1.5-4"/><path d="m16 21-1.5-4"/>',
    bus: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M7 17v3"/><path d="M17 17v3"/><path d="M7 13.5h.01"/><path d="M17 13.5h.01"/>',
    ship: '<path d="M2 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/><path d="M4 17 3 12h18l-1 5"/><path d="M6 12V7h12v5"/><path d="M12 4v3"/>',
    wifi: '<path d="M12 20h.01"/><path d="M2 8.8a15 15 0 0 1 20 0"/><path d="M5 12.9a10 10 0 0 1 14 0"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>',
    crown: '<path d="m2 6 4 11h12l4-11-6 5-4-7-4 7z"/><path d="M5 21h14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    next: '<path d="M5 12h12"/><path d="m13 6 6 6-6 6"/><path d="M4 5v14"/>',
    cube: '<path d="m21 8-9-5-9 5 9 5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    wifiOff: '<path d="M12 20h.01"/><path d="m2 2 20 20"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/>',
    ticket: '<path d="M2 9a3 3 0 0 0 0 6v3a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3a3 3 0 0 0 0-6V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22"/><path d="M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8"/><path d="M18 2H6v7a6 6 0 0 0 12 0z"/>',
  };
  function icon(name, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'i' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICON[name];
    return s;
  }
  const PAWNS = [
    ['bus', '41AT Otobüsü'], ['treeStar', 'Yıldızlı Ağaç'], ['train', 'M1A Metro'],
    ['coffee', '21co Kahve Bardağı'], ['star', 'Yıldız'], ['cap', 'Mezuniyet Kepi'],
  ];
  function pawnModel(key) {
    let parts;
    if (key === 'bus' || key === 'train') {
      const route = key === 'bus' ? '41AT' : 'M1A';
      const side = (extra = '') => h('span', { class: 'model-side ' + extra },
        h('i'), h('i'), h('i'), h('span', { class: 'model-door' }));
      parts = [
        side(), side('far'),
        h('span', { class: 'model-rear' }, h('i')),
        h('span', { class: 'model-front' }, h('b', null, route), h('i')),
        h('span', { class: 'model-roof' }),
        h('span', { class: 'model-wheel first' }),
        h('span', { class: 'model-wheel last' }),
        h('span', { class: 'model-wheel first far' }),
        h('span', { class: 'model-wheel last far' }),
      ];
    } else if (key === 'treeStar') {
      parts = [h('span', { class: 'model-trunk' }), h('span', { class: 'model-crown cross' }), h('span', { class: 'model-crown' }), h('span', { class: 'model-garland' }), icon('star', 'model-tree-star')];
    } else if (key === 'coffee') {
      parts = [
        h('span', { class: 'model-cup cross' }),
        h('span', { class: 'model-cup' }, h('b', null, '21co')),
        h('span', { class: 'model-lid' }),
      ];
    } else {
      parts = [
        ...Array.from({ length: 4 }, (_, layer) => {
          const face = icon(key, 'model-metal back');
          face.style.setProperty('--layer', String(layer));
          return face;
        }),
        icon(key, 'model-metal front'),
      ];
    }
    return h('span', { class: `pawn-model model-${key}`, 'aria-hidden': 'true' }, parts);
  }

  let pawnRenderer;
  function mountMiniatures(board) {
    if (board.dataset.mini) return; // aynı tahtaya ikinci WebGL katmanı açma
    board.dataset.mini = '1';
    pawnRenderer ??= import('./miniatures.mjs').catch(() => null);
    pawnRenderer.then((module) => {
      if (board.isConnected) module?.mountMiniatures(board);
    });
  }

  // ---------- 3B kampüs sahnesi: WebGL yoksa ya da kapatılırsa DOM tahtası kalır ----------
  let campus = null, campusLoad = null;
  const campusWanted = () => localStorage.getItem('kb_campus') !== '0';
  const campusOn = () => !!campus && S.view === 'game' && campusWanted();
  function loadCampus() {
    campusLoad ??= import('./campus.mjs').then((m) => {
      campus = m.createCampus({
        board: S.board, groups: S.groups, pieceKey: (p) => pawnInfo(p)[0],
        getView: () => ({ settings, sky: climate(S.view==='game'?S.state?.turnNo:1), state: S.state, shown: S.shown, me: S.me, selected: S.modal && S.modal.type === 'deed' ? S.modal.i : null }),
        onPick: (i) => openDeed(i),
        onLost: () => { campus = null; placeCampus(); toast('3B sahne kapandı, tahta görünümüne geçildi', true); },
      });
      placeCampus();
      return campus;
    }).catch((e) => { console.warn('3B kampüs yüklenemedi', e); return null; });
    return campusLoad;
  }
  function placeCampus() {
    const game = $('.game');
    if (game) {
      const on = campusOn();
      game.classList.toggle('campus', on);
      const btn = $('#campusBtn');
      if (btn) {
        btn.hidden = !campus;
        btn.textContent = on ? 'Tahta görünümü' : 'Kampüs görünümü';
        btn.setAttribute('aria-pressed', String(on));
      }
      if (on) {
        campus.attach($('.table'), 'game');
        if (S.state && S.state.lastDice) campus.roll(S.state.lastDice, false); // geç yüklenince de doğru zar
      }
      else {
        if (campus && campus.mode === 'game') campus.detach();
        const b = $('#board');
        if (b) requestAnimationFrame(() => mountMiniatures(b));
      }
      return;
    }
    const stage = $('.preview-stage');
    if (stage && campus) {
      stage.removeAttribute('aria-hidden');
      stage.classList.add('campus-live');
      stage.replaceChildren();
      campus.attach(stage, 'showcase');
      const pause = h('button', { class: 'tour-toggle', onclick: () => {
        campus.paused = !campus.paused;
        update();
      } });
      function update() {
        pause.replaceChildren(icon(campus.paused ? 'playTour' : 'pauseTour'));
        pause.title = campus.paused ? 'Kamera turunu başlat' : 'Kamera turunu duraklat';
        pause.setAttribute('aria-label', pause.title);
      }
      update();
      stage.append(h('div', { class: 'tour' }, icon('palaceArt'), 'Davutpaşa Kampüsü',
        pause, h('button', { title: 'Kamerayı çevir', 'aria-label': 'Kamerayı çevir', onclick: () => campus.turnView() }, icon('rotateTour'))));
    }
  }

  const pawnInfo = (p) => PAWNS[p.pawn] || PAWNS[0];
  const pawnBadge = (p) => {
    const [key, label] = pawnInfo(p);
    return h('div', { class: 'coin pawn-badge', style: { '--pc': p.color },
      title: label, role: 'img', 'aria-label': label }, icon(key));
  };
  const CELL_ICON = { 0: 'cap', 10: 'scale', 20: 'tree', 30: 'siren', 5: 'train', 15: 'bus', 25: 'bus', 35: 'ship', 12: 'wifi', 28: 'zap' };
  const TYPE_ICON = { chance: 'megaphone', chest: 'chat', tax: 'receipt' };
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const FACE_ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };
  const SLOTS = [[0, 0], [-2.2, -1.8], [2.2, 1.8], [-2.2, 1.8], [2.2, -1.8], [0, 2.8]];

  // ================= oturum =================
  let token = localStorage.getItem('kb_token');
  if (!token || !/^[A-Za-z0-9_-]{16,64}$/.test(token)) {
    token = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^A-Za-z0-9]/g, '');
    localStorage.setItem('kb_token', token);
  }
  const S = {
    board: null, groups: null, state: null, me: null, code: localStorage.getItem('kb_room'), view: null,
    modal: null, rollKey: null, cardKey: null, shown: {}, money: {}, tab: 'log', chatSeen: 0, flat: localStorage.getItem('kb_flat') === '1',
    testMode: false, cards: null, self: null, ctrl: 'follow', manual: null, botTimer: null,
    armed: { roll: 0, buy: 0, skip: 0, end: 0 }, armSig: {}, // eylem yuvalarının kilit açılma anı
  };
  const els = { pawns: {}, plates: {} };

  const socket = io();
  let queue = Promise.resolve();
  socket.on('board', (d) => { S.board = d.board; S.groups = d.groups; S.testMode = !!d.testMode; S.local = !!d.local; S.cards = d.cards; if (S.view === 'home') S.view = null; render(); loadCampus(); });
  socket.on('connect', () => {
    if (!S.code) return render();
    socket.emit('join', { code: S.code, token }, (res) => {
      if (res && res.ok) { S.me = S.self = res.playerId; render(); } else { forgetRoom(); render(); }
    });
  });
  socket.on('disconnect', () => toast('Bağlantı koptu. Yeniden bağlanılıyor…', true));
  socket.on('state', (st) => { queue = queue.then(() => applyState(st)).catch((e) => console.error(e)); });

  function forgetRoom() {
    localStorage.removeItem('kb_room');
    clearTimeout(S.botTimer);
    S.code = null; S.state = null; S.me = S.self = null; S.ctrl = 'follow'; S.manual = null; S.view = null; closeLayer();
    history.replaceState({}, '', location.pathname);
  }
  function leaveRoom() {
    socket.emit('leave', {}, (res) => {
      if (!res?.ok) return toast(res?.error || 'Masadan kalkılamadı', true);
      forgetRoom();
      render();
    });
  }
  function enterRoom(res) {
    S.me = S.self = res.playerId; S.code = res.code;
    localStorage.setItem('kb_room', res.code);
    history.replaceState({}, '', `${location.pathname}?oda=${res.code}`);
    render();
  }
  function act(type, data) {
    const dock = $('#dock');
    if (dock) dock.classList.add('busy'); // yeni durum gelene kadar çift tıklamayı engelle
    socket.emit('action', { type, data, as: asField() }, (res) => {
      if (!res || !res.ok) { if (dock) dock.classList.remove('busy'); toast((res && res.error) || 'İşlem yapılamadı', true); }
    });
  }

  // ================= durum okuyucular =================
  const st = () => S.state;
  const player = (id) => st().players.find((p) => p.id === id);
  const me = () => player(S.me);
  const ownable = (sq) => sq.type === 'property' || sq.type === 'transit' || sq.type === 'utility';
  const groupOf = (i) => S.board.filter((s) => s.group === S.board[i].group).map((s) => s.i);
  const groupHasHouses = (i) => S.board[i].type === 'property' && groupOf(i).some((j) => st().props[j].houses > 0);
  const sqColor = (sq) => (sq.group ? S.groups[sq.group].color : sq.type === 'transit' ? sq.color || '#3ee6ff' : sq.type === 'utility' ? '#3dffa2' : '#7d8cd9');
  const rollKeyOf = (s) => { const l = [...s.log].reverse().find((x) => x.text.includes('zar attı')); return l ? l.t + l.text : null; };
  const cardKeyOf = (s) => {
    if (!s.lastCard) return null;
    const l = [...s.log].reverse().find((x) => x.text.includes(s.lastCard.text));
    return l ? l.t + s.lastCard.text : null;
  };

  // ================= ana akış =================
  const {settings, sound, climate} = Festival;
  const reactions = ['👏','😂','😱','🤝','🔥','💸'];
  function weatherLabel() {
    const n=st().turnNo, sky=climate(n);
    return n+'. tur · '+sky.period+(sky.rain?' · Yağmur':'')+(sky.exam?' · Sınav haftası':'');
  }
  function preferences() {
    const set=(key,v)=>{
      Festival.change(key,v);
      if ($('#weather')) $('#weather').textContent=weatherLabel();
      campus?.sync();
    };
    const slider=(title,key)=>{
      const value=h('output',null,settings[key]+'%');
      return h('label',null,title,value,h('input',{type:'range',min:0,max:100,value:settings[key],
        oninput:e=>{set(key,+e.target.value);value.textContent=e.target.value+'%';},
        onchange:()=>{if(key==='fx')sound('money');}}));
    };
    const choose=(title,key,values)=>h('label',null,title,h('select',{onchange:e=>
      set(key,typeof settings[key]==='number'?+e.target.value:e.target.value)},
      Object.entries(values).map(([v,text])=>h('option',{value:v,selected:String(settings[key])===v},text))));
    S.modal={type:'preferences'};
    showLayer(h('section',{class:'sheet glass preferences'},h('h2',null,'Masa ayarları'),
      slider('Müzik ve ortam','music'),slider('Ses efektleri','fx'),
      choose('Animasyon hızı','speed',{1:'Normal',2:'2×',3:'3×'}),
      choose('Kamera','cinema',{1:'Hamleyi takip et',0:'Seçtiğim açıda kal'}),
      choose('Günün saati','time',{auto:'Tura göre',Sabah:'Sabah',Öğle:'Öğle','Gün batımı':'Gün batımı',Gece:'Gece'}),
      choose('Hava','weather',{auto:'Tura göre',rain:'Yağmur',clear:'Açık'}),
      h('button',{class:'btn primary',onclick:closeLayer},'Tamam')));
  }
  const ranking=s=>[...s.players].sort((a,b)=>Number(a.bankrupt)-Number(b.bankrupt)||(b.wealth??b.money)-(a.wealth??a.money));
  function scores(s) {
    const rows=ranking(s), winner=player(s.winner);
    const result=winner?winner.name+' kazandı':s.standings?'Berabere':'Oyun bitti';
    const awards=[];
    for(const [key,title] of [['rentEarned','En çok kira'],['doublesRolled','En çok çift zar'],['paid','En çok ödeme']]){
      const best=Math.max(...rows.map(p=>p[key]||0));
      if(best) awards.push([title,rows.filter(p=>p[key]===best).map(p=>p.name).join(', ')+' · '+(key==='doublesRolled'?best:fmt(best))]);
    }
    const debt=rows.filter(p=>p.maxDebt>0).sort((a,b)=>b.maxDebt-a.maxDebt)[0];
    if(debt) awards.push(['En yüksek borç',debt.name+' · '+fmt(debt.maxDebt)]);
    const values=Object.entries(s.props).filter(([,p])=>p.owner).map(([i,p])=>{
      const sq=S.board[i];
      return [sq.short||sq.name,sq.price+(p.houses||0)*(S.groups[sq.group]?.houseCost||0),player(p.owner)?.name];
    }).sort((a,b)=>b[1]-a[1]);
    if(values.length) awards.push(['En değerli mülk',values[0][0]+' · '+values[0][2]+' · '+fmt(values[0][1])]);
    return {rows,awards,result};
  }
  function downloadScore(s,share=false) {
    const {rows,awards,result}=scores(s), canvas=h('canvas',{width:1080,height:Math.max(1350,880+awards.length*100)}), c=canvas.getContext('2d');
    const grad=c.createLinearGradient(0,0,900,1350);
    grad.addColorStop(0,'#194866'); grad.addColorStop(1,'#071326');c.fillStyle=grad;c.fillRect(0,0,1080,canvas.height);
    const line=(text,x,y,size,color='#f6fbff',w=920)=>{
      c.font='bold '+size+'px "Manrope", sans-serif';c.fillStyle=color;c.fillText(text,x,y,w);
    };
    line('★  Yıldızpoly',70,110,58,'#ffce52');line(s.turnNo+'. tur',825,110,34,'#73dccb',180);
    line(result,70,230,66);line('SERVET SIRALAMASI',70,325,29,'#73dccb');
    rows.forEach((p,i)=>{
      const y=406+i*77;
      line((i+1)+'.  '+p.name,70,y,40,p.color,600);
      c.textAlign='right';line(p.bankrupt?'İflas':fmt(p.wealth??p.money),1000,y,40,'#ffffff',310);c.textAlign='left';
    });
    awards.forEach(([k,v],i)=>{line(k,70,895+i*100,27,'#73dccb');line(v,70,938+i*100,37);});
    const download=()=>h('a',{download:'Yildizpoly-sonuc.png',href:canvas.toDataURL()}).click();
    if(!share)return download();
    canvas.toBlob(async blob=>{
      if(!blob)return download();
      const files=[new File([blob],'Yildizpoly.png',{type:'image/png'})];
      if(!navigator.canShare?.({files}))return download();
      try {await navigator.share({files,title:'Yıldızpoly',text:result});}
      catch(err){if(err.name!=='AbortError')download();}
    });
  }
  function scoreboard(s,final=false) {
    const {rows,awards,result}=scores(s);
    return h('section',{class:'sheet glass awards'},
      final?icon('trophy'):null,h('h2',null,final?result:'Servet sıralaması'),
      h('p',{class:'dim'},s.turnNo+'. tur · Nakit, tapu ve bina değeri'),
      rows.map((p,i)=>h('div',{class:'score-line'},h('b',{style:{'--player':p.color}},(i+1)+'. '+p.name),
        h('span',null,p.bankrupt?'İflas':fmt(p.wealth??p.money)), h('small',null,(p.rolls||0)+' atış · '+(p.doublesRolled||0)+' çift · '+fmt(p.rentEarned||0)+' kira geliri'))),
      awards.map(([k,v])=>h('div',{class:'prize'},h('small',null,k),h('b',null,v))),
      h('div',{class:'acts'},final?h('button',{class:'btn cyan',onclick:()=>downloadScore(s)},'Sonuç kartını indir'):null,
        final&&navigator.canShare?h('button',{class:'btn',onclick:()=>downloadScore(s,true)},'Paylaş'):null,
        h('button',{class:'btn primary',onclick:final?leaveRoom:closeLayer},final?'Yeni masa kur':'Kapat')));
  }
  function openScores() { S.modal={type:'score'};showLayer(scoreboard(st())); }
  function react(text) {socket.emit('chat',{text},r=>{if(r?.error)toast(r.error,true);});}
  function visualEvents(previous,next) {
    for(const p of next.players){
      const old=previous.players.find(q=>q.id===p.id);
      if(!old)continue;
      if(!old.bankrupt&&p.bankrupt) sound('lose');
      if(p.money!==old.money) {
        if(campusOn()) campus.amount(p.id,p.money-old.money);
        if(p.id===S.me&&p.money>old.money) sound('money');
      }
    }
    for(const msg of next.chat.slice(-4)){
      if(!reactions.includes(msg.text)||previous.chat.some(m=>m.t===msg.t&&m.from===msg.from&&m.text===msg.text))continue;
      const bubble=h('span',{class:'reaction-pop'},msg.text);
      els.plates[msg.from]?.append(bubble);
      setTimeout(()=>bubble.remove(),2000);
      if(campusOn())campus.amount(msg.from,msg.text);
    }
  }
  function cardArt(text) {
    const key=[[/kedi/i,'cat'],[/kahve|Hokka|21Co/i,'coffee'],[/41AT|Ring/,'bus'],[/Erasmus/,'plane'],
      [/Vizeden|ders|Kütüphane/,'book'],[/Yemek/i,'bowl'],[/Disiplin/,'scale'],[/ağaç/,'treeStar'],
      [/OBS|Eduroam/,'wifi'],[/şenliği/i,'megaphone'],[/park/,'bus']].find(([re])=>re.test(text))?.[1]||'palaceArt';
    return h('div',{class:'card-art'},icon('star'),icon(key),icon('star'));
  }

  async function applyState(next) {
    const previous = S.state;
    S.state = next;
    if (!S.code || next.code !== S.code || next.phase === 'lobby' || S.view !== 'game') return render();
    renderFeed();
    const rk = rollKeyOf(next);
    if (rk && rk !== S.rollKey) {
      S.rollKey = rk;
      sound('dice');
      if(next.lastDice[0]===next.lastDice[1]) setTimeout(()=>sound('double'),700/settings.speed);
      rollDice(next.lastDice, true);
      if (!fast()) await wait(950/settings.speed);
    }
    if (S.state !== next || S.view !== "game") return;
    await movePawns(next);
    if (S.state !== next || S.view !== "game") return;
    updateGame();
    if (previous?.code === next.code && previous.phase === 'playing') {
      visualEvents(previous,next);
      const seen = new Set(previous.log.map((line) => line.t + line.text));
      for (const line of next.log.filter((entry) => entry.effect && !seen.has(entry.t + entry.text)).slice(-3)) {
        if(['purchase','auction'].includes(line.effect.kind)) sound('purchase');
        if(line.effect.kind==='rent' && campusOn()) campus.transfer(line.effect);
        showBoardEffect(line);
      }
      if (campusOn()) { // yalnızca görsel: disipline gidiş ve yeni bina
        for (const p of next.players) {
          const was = previous.players.find((q) => q.id === p.id);
          if (was && !was.inJail && p.inJail) campus.effect('jail');
        }
        for (const [i, pr] of Object.entries(next.props)) {
          if (pr.houses > ((previous.props[i] && previous.props[i].houses) || 0)) {sound('build'); campus.effect('build', Number(i));}
        }
      }
    }
    const ck = cardKeyOf(next);
    if (ck && ck !== S.cardKey) { S.cardKey = ck; showCard(next.lastCard); }
  }

  function render() {
    const app = $('#app');
    if (!S.board) { app.replaceChildren(h('div', { class: 'hero' }, h('p', { class: 'dim' }, 'Yükleniyor…'))); return; }
    if (!S.code || !S.state || S.state.code !== S.code) { if (S.view !== 'home') renderHome(); return; }
    if (S.state.phase === 'lobby') return renderLobby();
    if (S.view !== 'game') {
      buildGame();
      S.rollKey = rollKeyOf(st()); S.cardKey = cardKeyOf(st());
      if (st().lastDice) rollDice(st().lastDice, false);
      for (const p of st().players) { S.shown[p.id] = p.pos; S.money[p.id] = p.money; }
      requestAnimationFrame(layoutPawns);
      renderFeed();
    }
    updateGame();
  }

  // ================= tahta =================
  function cellPos(i) {
    if (i <= 10) return [11, 11 - i];
    if (i <= 20) return [11 - (i - 10), 1];
    if (i <= 30) return [1, 1 + (i - 20)];
    return [1 + (i - 30), 11];
  }
  const cellSide = (i) => (i % 10 === 0 ? 'corner' : i < 10 ? 's-b' : i < 20 ? 's-l' : i < 30 ? 's-t' : 's-r');

  const lineBadge = (sq) => h('div', { class: 'line-badge ' + sq.kind, style: { '--lc': sq.color } }, sq.line);

  function showBoardEffect({ text, effect }) {
    const cell = $(`#board .cell[data-i="${effect.i}"]`);
    const inCampus = campusOn();
    if (inCampus) campus.effect(effect.kind, effect.i);
    if (effect.kind === 'purchase' && cell) {
      const square = S.board[effect.i];
      const table = $('.table');
      table.querySelector('.purchase-confirmation')?.remove();
      const confirmation = h('div', {
        class: 'purchase-confirmation', role: 'status',
        style: { '--deed-color': sqColor(square) },
      },
        icon('ticket'), h('strong', null, square.name),
        h('span', null, fmt(square.price)),
        h('span', { class: 'purchase-stamp' }, 'Tapu alındı'));
      table.append(confirmation);
      setTimeout(() => confirmation.remove(), 2450);
      return;
    }
    if (cell && !fast() && !inCampus) {
      const stamp = h('span', { class: `tile-effect ${effect.kind}`, 'aria-hidden': 'true' },
        icon(effect.kind === 'rent' ? 'receipt' : effect.kind === 'auction' ? 'trophy' : 'ticket'));
      cell.append(stamp);
      setTimeout(() => stamp.remove(), 900);
    }
    toast(text);
  }

  const LANDMARKS = { 'Tarihi Hamam': 'hamamArt', 'Çukursaray': 'palaceArt' };

  function buildBoard(withPieces) {
    const cells = S.board.map((sq) => {
      const [r, c] = cellPos(sq.i), side = cellSide(sq.i), kids = [];
      const landmark = LANDMARKS[sq.name];
      if (sq.type === 'property') kids.push(h('div', { class: 'bar' }),
        h('div', { class: sq.keepCase ? 'nm keep' : 'nm' }, sq.short),
        landmark ? icon(landmark, 'landmark-art') : null,
        h('div', { class: 'pr' }, fmt(sq.price)));
      // Başla köşesi: FSM Yurdu tarafı A Kapısı, Çukursaray tarafı B Kapısı, köşegende BAŞLA
      else if (sq.type === 'go') kids.push(h('div', { class: 'gate a' }, 'Kapısı'), h('div', { class: 'gate b' }, 'Kapısı'),
        icon('gateArt', 'gate-art'), h('div', { class: 'go-mark' }, sq.short));
      else if (side === 'corner') kids.push(h('div', { class: 'ic' }, icon(sq.type === 'parking' ? 'gardenArt' : CELL_ICON[sq.i])), h('div', { class: 'nm' }, sq.short));
      else if (sq.line) kids.push(h('div', { class: 'nm' }, sq.short), lineBadge(sq), h('div', { class: 'pr' }, fmt(sq.price)));
      else kids.push(h('div', { class: 'nm' }, sq.short), h('div', { class: 'ic' }, icon(CELL_ICON[sq.i] || TYPE_ICON[sq.type])),
        h('div', { class: 'pr' }, sq.price ? fmt(sq.price) : sq.amount ? fmt(sq.amount) : ''));
      kids.push(h('div', { class: 'blds' }));
      return h('div', {
        class: `cell ${side}${side === 'corner' ? ' corner' : ''}${sq.type === 'property' ? ' prop' : ''}`, 'data-i': sq.i, title: sq.name,
        style: { 'grid-row': String(r), 'grid-column': String(c), '--c': sq.group ? S.groups[sq.group].color : 'transparent' },
        onclick: withPieces ? () => openDeed(sq.i) : null,
      }, kids);
    });
    const mid = h('div', { class: 'mid' },
      h('div', { class: 'emblem' }, icon('star'), h('div', { class: 't' }, 'YILDIZ', h('br'), 'TEKNİK', h('br'), 'OLARAK', h('br'), 'BİZİM')),
      h('div', { class: 'deck chance' }, h('div', null, icon('megaphone'), 'Rektörlük Duyurusu')),
      h('div', { class: 'deck chest' }, h('div', null, icon('chat'), 'Kampüs Dedikodusu')),
      withPieces ? h('div', { class: 'dice' }, cube('d0'), cube('d1')) : null,
    );
    const board = h('div', { class: 'board', id: withPieces ? 'board' : null }, cells, mid, withPieces ? h('div', { class: 'pawns', id: 'pawns' }) : null);
    new ResizeObserver(() => {
      board.style.setProperty('--u', `${board.offsetWidth / 100}px`);
      if (withPieces) layoutPawns();
    }).observe(board);
    if (withPieces) requestAnimationFrame(() => { if (!campusOn()) mountMiniatures(board); });
    return board;
  }
  function cube(id) {
    return h('div', { class: 'cube', id, 'data-spin': '0' },
      [1, 2, 3, 4, 5, 6].map((v) => h('div', { class: `face f${v}` }, Array.from({ length: 9 }, (_, k) => h('i', { class: PIPS[v].includes(k) ? 'on' : null })))));
  }
  function rollDice(vals, spin) {
    if (!vals) return;
    if (campusOn()) campus.roll(vals, spin);
    vals.forEach((v, k) => {
      const c = $(`#d${k}`); if (!c) return;
      const n = Number(c.dataset.spin) + (spin && !fast() ? 2 + k : 0);
      c.dataset.spin = n;
      const [rx, ry] = FACE_ROT[v];
      c.style.transform = `rotateX(${rx + 360 * n}deg) rotateY(${ry + 360 * n + (k ? 8 : -8)}deg)`;
    });
  }

  // ---------- piyonlar ----------
  function pawnEl(p) {
    if (els.pawns[p.id]) return els.pawns[p.id];
    const [key, label] = pawnInfo(p);
    const body = h('div', { class: 'pawn-body' }, h('div', { class: 'base' }),
      pawnModel(key));
    const wrap = h('div', { class: 'pawn-pos', 'data-piece': key, 'data-color': p.color, style: { '--pc': p.color } },
      h('div', { class: 'pawn-shadow' }), h('div', { class: 'pawn' + (p.id === S.me ? ' me' : ''), title: `${p.name} · ${label}` }, body));
    wrap.body = body;
    $('#pawns').append(wrap);
    els.pawns[p.id] = wrap;
    return wrap;
  }
  function cellCenter(i, slot) {
    const cell = $(`#board .cell[data-i="${i}"]`);
    const u = $('#board').offsetWidth / 100, [dx, dy] = SLOTS[slot % SLOTS.length];
    return [cell.offsetLeft + cell.offsetWidth / 2 + dx * u, cell.offsetTop + cell.offsetHeight / 2 + dy * u];
  }
  function placePawn(p, i, slot) {
    const [x, y] = cellCenter(i, slot);
    pawnEl(p).style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (campus) campus.sync();
  }
  function layoutPawns() {
    if (!st() || !$('#pawns')) return;
    const byCell = {};
    for (const p of st().players) {
      const w = els.pawns[p.id];
      if (p.bankrupt) { if (w) w.remove(); delete els.pawns[p.id]; continue; }
      const i = S.shown[p.id] ?? p.pos;
      const slot = (byCell[i] = (byCell[i] ?? -1) + 1);
      placePawn(p, i, slot);
    }
  }
  async function movePawns(s) {
    for (const p of s.players) {
      if (p.bankrupt) continue;
      const from = S.shown[p.id];
      if (from == null) { S.shown[p.id] = p.pos; continue; }
      if (from === p.pos) continue;
      const steps = (p.pos - from + 40) % 40, w = pawnEl(p);
      const direct = fast() || steps > 12 || (p.inJail && p.pos === 10);
      if (direct) {
        w.classList.add('glide');
        S.shown[p.id] = p.pos; layoutPawns();
        await wait(fast() ? 0 : 950/settings.speed);
        w.classList.remove('glide');
      } else {
        for (let k = 1; k <= steps; k++) {
          const i = (from + k) % 40;
          S.shown[p.id] = i;
          placePawn(p, i, 0);
          w.body.classList.remove('hop'); void w.body.offsetWidth; w.body.classList.add('hop');
          sound('hop'); await wait(310/settings.speed); // kare başına; kampüs ve CSS zıplaması da buna göre
        }
      }
      const cell = $(`#board .cell[data-i="${p.pos}"]`);
      cell.classList.remove('land'); void cell.offsetWidth; cell.classList.add('land');
    }
    layoutPawns();
  }

  // ================= giriş & lobi =================
  function heroShell(left) {
    return h('div', { class: 'hero ' + S.view },
      h('div', { class: 'hero-copy' },
        h('div', { class: 'edition' }, icon('cap'), 'Yıldız Teknik sürümü'),
        h('h1', null, h('span', { class: 'die-logo', 'aria-hidden': 'true' }, icon('star')), 'Yıldız', h('span', null, 'poly')),
        left),
      // WebGL varsa gündüz kampüsü arka planda döner; yoksa eski dönen tahta
      h('div', { class: 'preview-stage' + (campus ? ' campus-live' : ''), 'aria-hidden': 'true' }, campus ? null : buildBoard(false)));
  }

  function renderHome() {
    S.view = 'home';
    const urlCode = S.local ? '' : (new URLSearchParams(location.search).get('oda') || '').toUpperCase();
    const name = h('input', { id: 'name', maxlength: 16, placeholder: 'Adını yaz', value: localStorage.getItem('kb_name') || '', autocomplete: 'nickname' });
    const code = h('input', { class: 'code-in', maxlength: 5, placeholder: 'Oda kodu', value: urlCode, 'aria-label': 'Oda kodu' });
    const getName = () => {
      const n = name.value.trim();
      if (!n) { toast('Önce bir takma ad yaz', true); name.focus(); return null; }
      localStorage.setItem('kb_name', n);
      return n;
    };
    if (S.local) {
      const bots = h('select', { 'aria-label': 'Bot sayısı' },
        [1, 2, 3, 4, 5].map((n) => h('option', { value: n, selected: n === 3 }, `${n} bot`)));
      const start = () => {
        const name = getName();
        if (!name) return;
        socket.emit('createSolo', { name, token, bots: Number(bots.value) }, (res) => {
          if (res.ok) enterRoom(res);
          else toast(res.error, true);
        });
      };
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });
      $('#app').replaceChildren(heroShell([
        h('p', { class: 'lead' }, 'Kampüsü keşfet, mülk al ve botlarla yarış.'),
        h('div', { class: 'join-card glass' },
          h('label', { class: 'lbl', for: 'name' }, 'Takma adın'), name,
          h('div', { class: 'row' }, bots, h('button', { class: 'btn primary big', onclick: start }, 'Botlarla oyna'))),
        h('p', { class: 'fine' }, 'Sayfayı yenilediğinde masan bu tarayıcıda kaldığı yerden açılır.'),
        S.testMode ? testCard(getName) : null,
      ]));
      placeCampus();
      if (matchMedia('(pointer:fine)').matches) name.focus({ preventScroll: true });
      return;
    }
    const quick = h('input', { type: 'checkbox', id: 'quick' });
    const create = () => { const n = getName(); if (n) socket.emit('create', { name: n, token, quick: quick.checked }, (r) => (r.ok ? enterRoom(r) : toast(r.error, true))); };
    const join = () => {
      const n = getName(); if (!n) return;
      const c = code.value.trim().toUpperCase();
      if (c.length !== 5) return toast('Oda kodu 5 karakterden oluşur', true);
      socket.emit('join', { code: c, name: n, token }, (r) => (r.ok ? enterRoom(r) : toast(r.error, true)));
    };
    code.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') (urlCode ? join() : create()); });
    $('#app').replaceChildren(heroShell([
      h('p', { class: 'lead' }, urlCode
        ? 'Arkadaşın seni masaya çağırdı. Adını yaz ve otur.'
        : 'Kampüste mülk al, kira topla, arkadaşlarını geride bırak.'),
      h('div', { class: 'join-card glass' },
        h('label', { class: 'lbl', for: 'name' }, 'Takma adın'), name,
        urlCode ? null : h('div', { style: { 'margin-top': '12px' } }, h('button', { class: 'btn primary big', style: { width: '100%' }, onclick: create }, icon('plus'), 'Yeni masa kur')),
        urlCode ? null : h('label', { class: 'quick-option', for: 'quick' }, icon('zap'), 'Hızlı masa', h('small', null, '25 dk'), quick),
        h('div', { class: 'or' }, urlCode ? 'Oda kodu' : 'veya kodla katıl'),
        h('div', { class: 'row' }, code, h('button', { class: urlCode ? 'btn primary' : 'btn cyan', onclick: join }, 'Katıl', icon('arrow')))),
      h('p', { class: 'fine' }, icon('people'), '2–6 oyuncu', icon('star'), 'Kayıt gerekmez'),
      S.testMode && !urlCode ? testCard(getName) : null,
    ]));
    placeCampus();
    if (matchMedia('(pointer:fine)').matches) name.focus({ preventScroll: true });
  }

  function renderLobby() {
    S.view = 'lobby';
    const s = st(), isHost = s.hostId === S.me, link = `${location.origin}${location.pathname}?oda=${s.code}`;
    const share = async () => {
      try {
        if (navigator.share) await navigator.share({ title: 'Yıldızpoly', text: 'Yıldızpoly’de masama gel', url: link });
        else { await navigator.clipboard.writeText(link); toast('Davet linki kopyalandı'); }
      } catch (_) { /* vazgeçildi */ }
    };
    const seats = Array.from({ length: 6 }, (_, k) => {
      const p = s.players[k];
      if (!p) return h('li', { class: 'empty' }, h('div', { class: 'coin', style: { '--pc': '#24306b' } }, ''), 'Boş koltuk');
      return h('li', null, pawnBadge(p),
        h('div', { style: { flex: '1' } }, h('b', null, p.name), p.id === S.me ? h('span', { class: 'dim' }, ' (sen)') : null),
        p.id === s.hostId ? h('span', { class: 'tag' }, icon('crown'), 'Kurucu') : null,
        p.connected ? null : h('span', { class: 'dim', title: 'Bağlı değil' }, icon('wifiOff')));
    });
    $('#app').replaceChildren(heroShell([
      h('div', { class: 'join-card glass' },
        h('div', { class: 'dim', style: { 'text-align': 'center' } }, 'Masa kodu'),
        h('div', { class: 'code-big' }, s.code),
        h('button', { class: 'btn cyan', style: { width: '100%' }, onclick: share }, icon('link'), 'Davet linkini paylaş'),
        h('div', { class: 'seat-title' }, icon('people'), 'Oyuncular', h('span', null, s.players.length + ' / 6')), h('ul', { class: 'seat-list' }, seats),
        h('fieldset', { class: 'pawn-picker' },
          h('legend', null, 'Piyonunu seç'),
          ...PAWNS.map(([key, label], index) => {
            const holder = s.players.find((p) => p.pawn === index);
            const selected = holder?.id === S.me;
            return h('button', { class: 'btn pawn-choice', type: 'button',
              disabled: !!holder && !selected, 'aria-pressed': String(selected),
              title: holder && !selected ? `${holder.name} seçti` : label,
              onclick: () => { if (!selected) act('choosePawn', { index }); } },
              h('span', { class: 'pawn-preview', 'aria-hidden': 'true' },
                h('img', { src: `./models/piyon-${key}.png`, alt: '', width: 192, height: 192,
                  onerror: (event) => event.target.replaceWith(pawnModel(key)) })),
              h('span', null, label));
          })),
        isHost
          ? h('button', { class: 'btn primary big', style: { width: '100%' }, disabled: s.players.length < 2, onclick: () => act('start') },
            s.players.length < 2 ? 'En az bir arkadaşını bekle' : `Oyunu başlat (${s.players.length} oyuncu)`)
          : h('p', { class: 'dim', style: { 'text-align': 'center', margin: '6px 0' } }, 'Kurucunun oyunu başlatması bekleniyor'),
        h('div', { style: { 'text-align': 'center', 'margin-top': '10px' } },
          h('button', { class: 'btn quiet sm', onclick: leaveRoom }, 'Masadan kalk'))),
    ]));
    placeCampus();
  }

  // ================= oyun ekranı =================
  function buildGame() {
    S.view = 'game'; els.pawns = {}; els.plates = {}; S.shown = {}; S.money = {}; S.chatSeen = 0;
    const chatIn = h('input', { maxlength: 200, placeholder: 'Masaya bir şey yaz', 'aria-label': 'Mesaj' });
    const chatForm = h('form', {
      class: 'chat-row', onsubmit: (e) => {
        e.preventDefault();
        const text = chatIn.value.trim(); if (!text) return;
        socket.emit('chat', { text }, (r) => { if (!r.ok) toast(r.error, true); });
        chatIn.value = '';
      },
    }, chatIn, h('button', { class: 'btn sm cyan' }, 'Gönder'));
    const viewBtn = h('button', { class: 'btn quiet sm', id: 'viewBtn', onclick: () => {
      S.flat = !S.flat; localStorage.setItem('kb_flat', S.flat ? '1' : '0');
      $('.game').classList.toggle('flat', S.flat); viewBtn.textContent = S.flat ? '3B görünüm' : 'Düz görünüm';
    } }, S.flat ? '3B görünüm' : 'Düz görünüm');
    const campusBtn = h('button', { class: 'btn quiet sm', id: 'campusBtn', type: 'button', hidden: !campus, onclick: () => {
      localStorage.setItem('kb_campus', campusWanted() ? '0' : '1');
      placeCampus();
    } }, 'Kampüs görünümü');
    const share = async () => { try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?oda=${st().code}`); toast('Davet linki kopyalandı'); } catch (_) { /* yok */ } };

    $('#app').replaceChildren(h('div', { class: 'game' + (S.flat ? ' flat' : '') },
      h('section', { class: 'stage' },
        h('header', { class: 'topbar' },
          h('div', { class: 'brand' }, icon('star'), h('span', { class: 'bt' }, 'Yıldızpoly')),
          h('div', { class: 'room' }, 'Masa ', h('b', null, st().code)),
          h('div', { class: 'sp' }),
          h('button',{class:'btn sm settings-btn',title:'Masa ayarları','aria-label':'Masa ayarları',onclick:preferences},icon('tune')),
          campusBtn,
          viewBtn,
          st().test ? h('button', { class: 'btn cyan sm', onclick: toggleTestPanel }, 'Test paneli') : null,
          S.local ? null : h('button', { class: 'btn quiet sm', onclick: share, title: 'Davet linkini kopyala' }, icon('link')),
          h('button', { class: 'btn quiet sm', title: 'Masadan kalk', onclick: () => {
            if (st().phase !== 'playing' || confirm(S.local ? 'Bu masa kapatılacak. Masadan kalkılsın mı?' : 'Masadan kalkarsan koltuğun boş bekler. Aynı tarayıcıdan linke girerek geri dönebilirsin.')) leaveRoom();
          } }, icon('out'))),
        h('div', { class: 'table' }, buildBoard(true)),
        h('div', { class: 'dock glass', id: 'dock' })),
      h('aside', { class: 'side' },
        h('div',{class:'sky-row'},h('span',{id:'weather'}),h('button',{class:'btn sm',onclick:openScores},icon('trophy'),'Sıralama')),
        h('div', { class: 'plates', id: 'plates' }),
        h('div',{class:'reactions'},reactions.map(text=>h('button',{title:'Tepki gönder '+text,onclick:()=>react(text)},text))),
        h('div', { class: 'trades', id: 'trades' }),
        h('div', { class: 'panel glass' }, h('h2', null, 'Tapuların'), h('div', { class: 'deeds', id: 'deeds' })),
        h('div', { class: 'panel glass grow' },
          h('div', { class: 'tabs' },
            h('button', { id: 'tabLog', onclick: () => { S.tab = 'log'; renderFeed(); } }, 'Olaylar'),
            h('button', { id: 'tabChat', onclick: () => { S.tab = 'chat'; renderFeed(); } }, 'Sohbet')),
          h('div', { class: 'feed', id: 'feed' }), h('div', { id: 'chatWrap' }, chatForm))),
      h('div', { id: 'win' }), st().test ? buildTestPanel() : null));
    placeCampus();
  }

  function updateGame() {
    syncControl();
    const s = st(), m = me();
    if (!m || !$('#board')) return;
    scheduleBot();
    // mülkler ve binalar
    for (const sq of S.board) {
      if (!ownable(sq)) continue;
      const cell = $(`#board .cell[data-i="${sq.i}"]`), pr = s.props[sq.i], owner = pr.owner ? player(pr.owner) : null;
      cell.classList.toggle('owned', !!owner);
      cell.style.setProperty('--owner', owner ? owner.color : 'transparent');
      cell.classList.toggle('mort', pr.mortgaged);
      cell.querySelector('.blds').replaceChildren(...(pr.houses === 5 ? [h('div', { class: 'hotel' })] : Array.from({ length: pr.houses }, () => h('div', { class: 'house' }))));
    }
    renderPlates();
    renderDock();
    // tapular
    const mine = S.board.filter((sq) => ownable(sq) && s.props[sq.i].owner === S.me);
    $('#deeds').replaceChildren(...(mine.length
      ? mine.map((sq) => h('button', { class: 'deed-mini' + (s.props[sq.i].mortgaged ? ' mort' : ''), style: { '--c': sqColor(sq) }, onclick: () => openDeed(sq.i) },
        sq.short, s.props[sq.i].houses ? (s.props[sq.i].houses === 5 ? ' · otel' : ` · ${s.props[sq.i].houses} ev`) : ''))
      : [h('span', { class: 'dim', style: { 'font-size': '.88rem' } }, 'Henüz tapun yok. Sahipsiz bir yere gelince satın alabilirsin.')]));
    // takaslar
    $('#trades').replaceChildren(...s.trades.filter((t) => t.to === S.me || t.from === S.me).map(tradeView));
    $('#weather').textContent=weatherLabel();
    if(s.phase==='ended'&&!$('#win .win-veil')) {
      closeLayer();
      sound(s.winner===S.me?'win':'lose');
      $('#win').append(h('div',{class:'win-veil'},scoreboard(s,true)));
      if(campusOn()) campus.effect('doubles');
    } else if(S.modal?.type==='score') {
      const panel=$('#layer .awards');
      if(panel){const top=panel.scrollTop;panel.replaceChildren(...scoreboard(s).childNodes);panel.scrollTop=top;}
    }
    if (S.modal && S.modal.type === 'deed') renderDeed();
    if (campus) campus.sync();
  }

  function renderPlates() {
    const s = st(), box = $('#plates'), ranked=ranking(s);
    for (const p of s.players) {
      let el = els.plates[p.id];
      if (!el) {
        el = h('div', { class: 'plate', style: { '--pc': p.color }, onclick: () => takeSeat(p.id) },
          pawnBadge(p),
          h('div', { class: 'who' }, h('b'), h('small')),
          h('div', { class: 'money' }), h('div', { class: 'kick' }));
        el.money = el.querySelector('.money');
        els.plates[p.id] = el;
        box.append(el);
        el.money.textContent = fmt(p.money);
      }
      el.classList.toggle('turn', p.id === s.current);
      el.classList.toggle('out', p.bankrupt);
      el.querySelector('.who b').textContent = p.name + (p.id === S.me ? ' (sen)' : '');
      const rank=ranked.indexOf(p);
      el.style.order=rank;
      el.classList.toggle('leader',rank===0 && p.wealth>ranked[1]?.wealth);
      const info = [];
      if(!p.bankrupt)info.push(h('span',{class:'wealth'},'Servet '+fmt(p.wealth??p.money)));
      if (s.solo && p.id !== S.self) info.push('Bot');
      if (!s.solo && p.id === s.hostId) info.push(h('span', { class: 'tag' }, icon('crown'), 'Kurucu'));
      if (p.bankrupt) info.push('İflas etti');
      else if (p.inJail) info.push(h('span', null, icon('scale'), ' Disiplinde'));
      if (p.skipTurns) info.push(h('span', { title: 'Bu kadar tur bekleyecek' }, `⏳ ${p.skipTurns} tur bekliyor`));
      if (p.jailCards) info.push(h('span', { title: 'Disiplin affı kartı' }, icon('ticket'), ` ${p.jailCards}`));
      if (!p.connected && !p.bankrupt) info.push(h('span', { title: 'Bağlantısı koptu' }, icon('wifiOff'), ' Çevrimdışı'));
      el.querySelector('.who small').replaceChildren(...info);
      el.querySelector('.kick').replaceChildren(!s.solo && s.hostId === S.me && p.id !== S.me && !p.bankrupt && s.phase === 'playing'
        ? h('button', { class: 'btn quiet sm', title: `${p.name} oyundan çıkar`, onclick: () => confirm(`${p.name} oyundan çıkarılsın mı? Tapuları bankaya döner.`) && act('kick', { target: p.id }) }, '×')
        : '');
      // para animasyonu
      const was = S.money[p.id] ?? p.money;
      if (was !== p.money) {
        const diff = p.money - was;
        el.append(Object.assign(h('div', { class: 'float ' + (diff > 0 ? 'up' : 'down') }, `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}`), {}));
        setTimeout(() => { const f = el.querySelector('.float'); if (f) f.remove(); }, 1700);
        tweenMoney(el.money, was, p.money);
      } else el.money.textContent = fmt(p.money);
      el.money.classList.toggle('neg', p.money < 0);
      S.money[p.id] = p.money;
    }
  }
  function tweenMoney(node, a, b) {
    if (fast()) { node.textContent = fmt(b); return; }
    const t0 = performance.now(), dur = 650;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(Math.round(a + (b - a) * e));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function updateClocks() {
    for (const el of document.querySelectorAll('[data-deadline]')) {
      const seconds = Math.max(0, Math.ceil((Number(el.dataset.deadline) - Date.now()) / 1000));
      el.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    }
  }
  setInterval(updateClocks, 250);

  function clockLabel(label, deadline) {
    return h('p', { class: 'msg game-clock' }, label + ' ', h('strong', { 'data-deadline': deadline }));
  }

  function renderDock() {
    const s = st(), m = me(), t = s.turn, mine = s.current === S.me, dock = $('#dock');
    const msg = [], btns = [];
    dock.classList.remove('busy');
    dock.classList.toggle('mine', mine && s.phase === 'playing');
    if (s.phase !== 'playing') return dock.replaceChildren(h('div', { class: 'msg' }, 'Oyun bitti.'));
    if (m.bankrupt) {
      return dock.replaceChildren(h('div', { class: 'msg' }, 'İflas ettin. Masayı izlemeye devam edebilirsin.'),
        h('button', { class: 'btn', onclick: leaveRoom }, 'Ana sayfa'));
    }
    if (m.money < 0) msg.push(h('div', { class: 'msg debt' }, `Bakiyen ${fmt(m.money)}. Bir tapuna dokunup bina sat ya da ipotek et.`));
    if (s.endsAt) msg.push(clockLabel('Masa süresi', s.endsAt));
    if (s.auction) {
      const a = s.auction;
      const amount = a.amount + 10;
      const bidder = a.bidder && player(a.bidder);
      dock.replaceChildren(...msg,
        h('div', { class: 'msg' }, h('strong', null, S.board[a.i].name), ' açık artırmada'),
        clockLabel('Kalan süre', Math.min(a.endsAt, s.endsAt || Infinity)),
        h('div', { class: 'msg' }, bidder ? `${bidder.name} · ${fmt(a.amount)}` : 'Henüz teklif yok'),
        h('button', { class: 'btn primary big', disabled: m.money < amount || a.bidder === m.id,
          onclick: () => act('bid', { amount }) }, `${fmt(amount)} teklif et`));
      updateClocks();
      return;
    }
    if (s.turnDeadline) msg.push(clockLabel(mine ? 'Sıra sende' : 'Sıra süresi', s.turnDeadline));
    // Dört sabit yuva: her eylemin kendi yeri ve rengi var; sırası gelmeyen sönük durur, kaybolmaz.
    const ctx = [];
    const slot = { roll: null, buy: null, skip: null, end: null };
    if (mine) {
      if (t.pendingBuy != null) {
        const sq = S.board[t.pendingBuy];
        msg.push(h('div', { class: 'msg' }, h('b', null, sq.name), ' sahipsiz.'));
        slot.buy = { label: `Satın al · ${fmt(sq.price)}`, disabled: m.money < sq.price, run: () => act('buy') };
        ctx.push(h('button', { class: 'btn sm', onclick: () => openDeed(sq.i) }, 'Tapuya bak'));
        slot.skip = { label: 'Boşta bırak', run: () => act('decline', { auction: false }) };
        if (!s.test && !s.solo) {
          ctx.push(h('button', { class: 'btn sm', onclick: () => act('decline') }, 'Açık artırmaya çıkar'));
        }
      } else if (!t.hasRolled) {
        if (m.inJail) {
          msg.push(h('div', { class: 'msg' }, `Disiplin Kurulu'ndasın (${m.jailTurns}/3). Çift atarsan çıkarsın.`));
          slot.roll = { label: 'Çift dene', disabled: m.money < 0, run: () => act('roll') };
          ctx.push(h('button', { class: 'btn sm', disabled: m.money < 50, onclick: () => act('payJail') }, '50 YL ceza öde'));
          if (m.jailCards) ctx.push(h('button', { class: 'btn sm cyan', onclick: () => act('useJailCard') }, icon('ticket'), 'Af kartını kullan'));
        } else {
          if (t.doubles > 0) msg.push(h('div', { class: 'msg' }, 'Çift attın, bir daha at.'));
          slot.roll = { label: 'Zar at', disabled: m.money < 0, run: () => act('roll') };
        }
      }
      if (t.hasRolled) {
        slot.end = { label: 'Sırayı devret', disabled: m.money < 0, run: () => act('endTurn') };
      }
    } else if (s.current) {
      const c = player(s.current);
      msg.push(h('div', { class: 'msg' }, h('b', { style: { color: c.color } }, c.name), ' oynuyor'));
    }
    const now = performance.now();
    const SLOTS = [['roll', 'cube', 'Zar at'], ['buy', 'home', 'Satın al'], ['skip', 'x', 'Alma'], ['end', 'next', 'Sırayı devret']];
    const spaceSlot = SLOTS.find(([key]) => key !== 'skip' && slot[key] && !slot[key].disabled)?.[0];
    const main = SLOTS.map(([key, ic, idle]) => {
      const a = slot[key], on = !!a && !a.disabled;
      // yeni açılan yuva kısa süre kilitli: hızlı el/çift tıklama bir sonraki adımı yanlışlıkla yapmasın
      // aynı yuva yeni bir adım için açıldıysa (ör. çiftten sonra tekrar zar) kilit yeniden başlar
      const sig = [s.turnNo, s.current, t.doubles, t.hasRolled, t.pendingBuy].join(':');
      if (on && S.armSig[key] !== sig) { S.armed[key] = now + 550; S.armSig[key] = sig; }
      if (!on) { S.armed[key] = 0; S.armSig[key] = null; }
      const arming = on && S.armed[key] > now;
      const el = h('button', {
        class: `slot slot-${key}${on ? ' on' : ''}${arming ? ' arming' : ''}`, disabled: !on,
        onclick: () => { if (on && performance.now() >= S.armed[key]) a.run(); },
      }, icon(ic), h('span', null, a ? a.label : idle), key === spaceSlot ? h('span', { class: 'kbd' }, 'Boşluk') : null);
      if (arming) setTimeout(() => el.classList.remove('arming'), S.armed[key] - now);
      return el;
    });
    const side = [
      h('button', { class: 'btn', onclick: openTrade, title: 'Takas teklif et' }, icon('swap'), 'Takas'),
      h('button', {
        class: m.money < 0 ? 'btn danger' : 'btn quiet',
        onclick: () => confirm(m.money < 0 ? 'İflas etmek istediğine emin misin?' : 'Pes edersen tapuların bankaya döner. Emin misin?') && act('bankrupt'),
      }, m.money < 0 ? 'İflas et' : 'Pes et'),
    ];
    dock.replaceChildren(
      h('div', { class: 'dock-top' }, ...msg, ...ctx),
      h('div', { class: 'dock-row' }, h('div', { class: 'slots' }, ...main), ...side));
    updateClocks();
  }
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || S.view !== 'game' || S.modal || /INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)) return;
    const b = $('#dock .slot.on:not(.slot-skip)') || $('#dock .btn.primary:not(:disabled)');
    if (b) { e.preventDefault(); if (!e.repeat) b.click(); }
  });

  function renderFeed() {
    const s = st(), feed = $('#feed'); if (!feed) return;
    $('#tabLog').classList.toggle('on', S.tab === 'log');
    $('#tabChat').classList.toggle('on', S.tab === 'chat');
    $('#chatWrap').classList.toggle('hidden', S.tab !== 'chat');
    const unread = S.tab !== 'chat' && s.chat.length > S.chatSeen;
    const dot = $('#tabChat .dot');
    if (unread && !dot) $('#tabChat').append(h('span', { class: 'dot' }));
    if (!unread && dot) dot.remove();
    if (S.tab === 'log') feed.replaceChildren(...[...s.log].reverse().map((l) => h('div', { class: 'ev' }, l.text)));
    else {
      S.chatSeen = s.chat.length;
      feed.replaceChildren(...(s.chat.length ? s.chat.map((c) => h('div', { class: 'cm', style: { '--c': c.color } }, h('b', null, c.name), ' ', c.text))
        : [h('div', { class: 'dim' }, 'Henüz mesaj yok. Masaya ilk lafı sen at.')]));
      feed.scrollTop = feed.scrollHeight;
    }
  }

  function offerText(o) {
    const items = o.props.map((i) => S.board[i].short);
    if (o.money) items.push(fmt(o.money));
    return items.length ? items.join(', ') : 'hiçbir şey';
  }
  function tradeView(tr) {
    const from = player(tr.from), to = player(tr.to), incoming = tr.to === S.me;
    return h('div', { class: 'trade' },
      h('b', null, incoming ? `${from.name} takas teklif ediyor` : `${to.name} oyuncusuna teklifin bekliyor`),
      h('div', null, `${from.name} verir: ${offerText(tr.give)}`),
      h('div', null, `${to.name} verir: ${offerText(tr.get)}`),
      h('div', { class: 'acts' }, incoming
        ? [h('button', { class: 'btn sm primary', onclick: () => act('tradeAccept', { id: tr.id }) }, 'Kabul et'),
          h('button', { class: 'btn sm', onclick: () => act('tradeReject', { id: tr.id }) }, 'Reddet')]
        : [h('button', { class: 'btn sm', onclick: () => act('tradeCancel', { id: tr.id }) }, 'Teklifi geri çek')]));
  }

  // ================= katmanlar: tapu, takas, kart =================
  function closeLayer() { S.modal = null; $('#layer').replaceChildren(); if (campus) campus.sync(); }
  function showLayer(content) {
    const open = $('#layer .veil');
    if (open && S.modal && S.modal.type === 'deed' && open.firstChild && open.firstChild.classList.contains('deed')) {
      content.classList.add('no-anim'); open.replaceChildren(content); return;
    }
    $('#layer').replaceChildren(h('div', { class: 'veil', onclick: (e) => { if (e.target.classList.contains('veil')) closeLayer(); } }, content));
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLayer(); });

  function openDeed(i) { S.modal = { type: 'deed', i }; renderDeed(); if (campus) campus.sync(); }
  function renderDeed() {
    const s = st(), sq = S.board[S.modal.i], light = sq.group === 'sari' || sq.type === 'utility' || sq.group === 'acikmavi';
    const head = h('div', { class: 'deed-head', style: { '--c': sqColor(sq), color: light ? '#0b1236' : '#fff' } },
      h('small', null, sq.group ? S.groups[sq.group].name : { transit: sq.kind === 'metro' ? 'Metro hattı' : 'Otobüs hattı', utility: 'Kampüs hizmeti', chance: 'Kart', chest: 'Kart', tax: 'Ödeme', go: 'Köşe', jail: 'Köşe', parking: 'Köşe', gotojail: 'Köşe' }[sq.type]),
      h('h2', null, sq.name), sq.line ? lineBadge(sq) : null);
    const close = h('button', { class: 'btn', onclick: closeLayer }, 'Kapat');
    if (!ownable(sq)) {
      const desc = {
        go: 'Buradan her geçişinde 200 YL burs alırsın.',
        jail: 'Ziyarete geldiysen bir şey olmaz. Cezalıysan çift atman, 50 YL ödemen ya da af kartı kullanman gerekir.',
        parking: 'Orta Bahçe\'de güneşlen, nefeslen. Burada bir şey olmaz.',
        gotojail: 'Doğrudan Disiplin Kurulu\'na gidersin. Başlangıçtan geçsen de burs alamazsın.',
        chance: 'Rektörlük Duyurusu destesinden bir kart çekersin.',
        chest: 'Kampüs Dedikodusu destesinden bir kart çekersin.',
        tax: `Bankaya ${fmt(sq.amount || 0)} ödersin.`,
      }[sq.type];
      return showLayer(h('div', { class: 'deed' }, head, h('p', null, desc), h('div', { class: 'acts' }, close)));
    }
    const pr = s.props[sq.i], owner = pr.owner ? player(pr.owner) : null, rows = [];
    const row = (a, b, now) => h('tr', { class: now ? 'now' : null }, h('td', null, a), h('td', null, b));
    if (sq.type === 'property') {
      const full = owner && groupOf(sq.i).every((j) => s.props[j].owner === owner.id);
      rows.push(row('Arsa kirası', fmt(sq.rent[0]), owner && pr.houses === 0 && !full));
      rows.push(row('Set tamamsa', fmt(sq.rent[0] * 2), owner && pr.houses === 0 && full));
      ['1 ev', '2 ev', '3 ev', '4 ev', 'Otel'].forEach((l, k) => rows.push(row(l, fmt(sq.rent[k + 1]), owner && pr.houses === k + 1)));
      rows.push(row('Ev ya da otel kurmak', fmt(S.groups[sq.group].houseCost)));
    } else if (sq.type === 'transit') {
      [25, 50, 100, 200].forEach((r, k) => rows.push(row(`${k + 1} hattın varsa`, fmt(r))));
    } else {
      rows.push(row('Tek hizmet', 'zar × 4'), row('İki hizmet', 'zar × 10'));
    }
    rows.push(row('İpotek değeri', fmt(Math.floor(sq.price / 2))));
    const btns = [];
    if (owner && owner.id === S.me && s.phase === 'playing' && !me().bankrupt) {
      if (sq.type === 'property' && !pr.mortgaged) {
        const canSet = groupOf(sq.i).every((j) => s.props[j].owner === S.me);
        btns.push(h('button', { class: 'btn go', disabled: pr.houses >= 5 || !canSet, title: canSet ? null : 'Önce setin tamamını topla', onclick: () => act('build', { i: sq.i }) },
          pr.houses === 4 ? 'Otel dik' : 'Ev kur'));
        if (pr.houses > 0) btns.push(h('button', { class: 'btn', onclick: () => act('sellHouse', { i: sq.i }) }, `Bina sat (+${fmt(Math.floor(S.groups[sq.group].houseCost / 2))})`));
      }
      if (!pr.mortgaged) btns.push(h('button', { class: 'btn', disabled: groupHasHouses(sq.i), onclick: () => act('mortgage', { i: sq.i }) }, `İpotek et (+${fmt(Math.floor(sq.price / 2))})`));
      else btns.push(h('button', { class: 'btn primary', onclick: () => act('unmortgage', { i: sq.i }) }, `İpoteği kaldır (${fmt(Math.ceil(sq.price * 0.55))})`));
    }
    btns.push(close);
    showLayer(h('div', { class: 'deed' }, head,
      h('table', null, rows),
      h('div', { class: 'owner' }, owner
        ? [h('div', { class: 'coin', style: { '--pc': owner.color } }, owner.name[0].toLocaleUpperCase('tr')), h('span', null, h('b', null, owner.name), pr.mortgaged ? ' · ipotekli' : '')]
        : h('span', { class: 'dim' }, `Sahipsiz. Fiyatı ${fmt(sq.price)}`)),
      h('div', { class: 'acts' }, btns)));
  }

  function showCard(card) {
    sound('card');
    const chance = card.deck === 'chance';
    if (campusOn()) campus.effect('card', card.deck);
    const host = h('div', { class: 'card-stage' }, h('div', {
      class: 'flip', title: 'Kapatmak için dokun',
      style: { '--bg': chance ? 'linear-gradient(135deg,#ff4f9a,#a12a8a)' : 'linear-gradient(135deg,#3ee6ff,#2a6bd6)', '--g': chance ? 'rgba(255,79,154,.5)' : 'rgba(62,230,255,.45)', '--k': chance ? '#c2186b' : '#1665c0' },
    }, h('div', { class: 'back' }, h('div', null, icon(chance ? 'megaphone' : 'chat'), h('div', null, card.title))),
      h('div', { class: 'front' }, h('small', null, card.title), cardArt(card.text), h('p', null, card.text))));
    const veil = h('div', { class: 'veil', onclick: () => veil.remove() }, host);
    document.body.append(veil);
    const origin=campusOn()?campus.deckPoint(card.deck):null;
    if(origin&&!fast())host.animate([{transform:'translate('+origin.x+'px,'+origin.y+'px) scale(.13) rotate(-15deg)'},{transform:'none'}],{duration:510/settings.speed,easing:'ease-out'});
    setTimeout(() => veil.remove(), 5200/Math.sqrt(settings.speed));
  }

  function openTrade() {
    const s = st(), others = s.players.filter((p) => p.id !== S.me && !p.bankrupt);
    if (s.phase !== 'playing') return;
    if (!others.length) return toast('Takas yapabileceğin kimse kalmadı', true);
    S.modal = { type: 'trade' };
    const sel = h('select', { 'aria-label': 'Takas yapılacak oyuncu' }, others.map((p) => h('option', { value: p.id }, p.name)));
    const giveMoney = h('input', { type: 'number', min: 0, step: 10, value: 0, 'aria-label': 'Vereceğin para' });
    const getMoney = h('input', { type: 'number', min: 0, step: 10, value: 0, 'aria-label': 'İstediğin para' });
    const giveList = h('div', { class: 'picks' }), getList = h('div', { class: 'picks' });
    const fill = (pid, el) => {
      const items = S.board.filter((sq) => ownable(sq) && st().props[sq.i].owner === pid && !groupHasHouses(sq.i));
      el.replaceChildren(...(items.length ? items.map((sq) => h('label', { style: { '--c': sqColor(sq) } },
        h('input', { type: 'checkbox', value: sq.i }), sq.short, st().props[sq.i].mortgaged ? ' (ipotekli)' : ''))
        : [h('span', { class: 'dim', style: { 'font-size': '.85rem' } }, 'Takaslanabilir tapu yok')]));
    };
    const refresh = () => { fill(S.me, giveList); fill(sel.value, getList); };
    sel.addEventListener('change', refresh); refresh();
    const picked = (el) => [...el.querySelectorAll('input:checked')].map((x) => Number(x.value));
    const send = () => {
      const data = {
        to: sel.value,
        give: { money: Math.max(0, Math.floor(Number(giveMoney.value) || 0)), props: picked(giveList) },
        get: { money: Math.max(0, Math.floor(Number(getMoney.value) || 0)), props: picked(getList) },
      };
      socket.emit('action', { type: 'tradePropose', data, as: asField() }, (r) => {
        if (!r.ok) return toast(r.error, true);
        toast('Teklif gönderildi'); closeLayer();
      });
    };
    showLayer(h('div', { class: 'sheet glass' },
      h('h2', null, 'Takas teklifi'),
      h('p', { class: 'dim', style: { margin: '0 0 12px' } }, 'Üzerinde bina olan setler takas edilemez.'),
      h('label', { class: 'lbl' }, 'Kiminle?'), sel,
      h('div', { class: 'trade-cols' },
        h('div', null, h('h3', null, 'Senin verdiklerin'), giveList, h('label', { class: 'lbl' }, 'Para'), giveMoney),
        h('div', null, h('h3', null, 'Karşılığında istediklerin'), getList, h('label', { class: 'lbl' }, 'Para'), getMoney)),
      h('div', { class: 'acts' }, h('button', { class: 'btn primary', onclick: send }, 'Teklifi gönder'), h('button', { class: 'btn', onclick: closeLayer }, 'Vazgeç'))));
  }

  // ================= test modu =================
  const isTest = () => !!(st() && st().test);
  function asField() { return isTest() ? S.me : undefined; }

  function testCard(getName) {
    const bots = h('select', { 'aria-label': 'Hayali oyuncu sayısı' },
      [1, 2, 3, 4, 5].map((n) => h('option', { value: n, selected: n === 3 }, `${n} hayali oyuncu`)));
    const create = () => {
      const n = getName(); if (!n) return;
      socket.emit('createTest', { name: n, token, bots: Number(bots.value) }, (r) => (r.ok ? enterRoom(r) : toast(r.error, true)));
    };
    return h('div', { class: 'join-card glass test-card' },
      h('h2', null, 'Test modu açık'),
      h('p', { class: 'dim' }, 'Tek başına her özelliği dene: hayali oyuncular, istediğin zar, ışınlanma, para ve tapu ayarı.'),
      h('div', { class: 'row' }, bots, h('button', { class: 'btn cyan', onclick: create }, 'Test masası kur')));
  }

  // Hangi koltuğu oynattığımızı belirle
  function syncControl() {
    if (!isTest()) { S.me = S.self; return; }
    const s = st(), alive = (id) => { const p = player(id); return p && !p.bankrupt; };
    if (S.ctrl === 'follow' && s.current) S.me = s.current;
    else if (S.ctrl === 'manual' && S.manual && alive(S.manual)) S.me = S.manual;
    else S.me = S.self;
    const lbl = $('#tpWho');
    if (lbl) { const p = player(S.me); lbl.textContent = p ? p.name : '—'; lbl.style.color = p ? p.color : ''; }
  }
  function takeSeat(pid) {
    if (!isTest()) return;
    S.ctrl = 'manual'; S.manual = pid;
    const r = $(`#tp input[value="manual"]`); if (r) r.checked = true;
    updateGame();
    toast(`Artık ${player(pid).name} koltuğundasın`);
  }

  // "Diğerleri bot" modunda sıra hayali oyuncudayken kendi kendine oynar
  const botsEnabled = () => st()?.solo || (isTest() && S.ctrl === 'bots');
  function scheduleBot() {
    clearTimeout(S.botTimer);
    if (!botsEnabled() || st().phase !== 'playing') return;
    S.botTimer = setTimeout(botStep, 700);
  }
  function botStep() {
    const s = st(); if (!botsEnabled() || s.phase !== 'playing') return;
    const send = (type, data, as) => socket.emit('action', { type, data, as }, () => {});
    const value = (o) => o.money + o.props.reduce((a, i) => a + S.board[i].price, 0);
    for (const tr of s.trades) {
      if (tr.to === S.self || tr.from !== S.self) continue;
      return send(value(tr.give) >= value(tr.get) ? 'tradeAccept' : 'tradeReject', { id: tr.id }, tr.to);
    }
    const p = player(s.current), t = s.turn;
    if (!p || p.id === S.self) return;
    if (p.money < 0) {
      const mine = S.board.filter((sq) => ownable(sq) && s.props[sq.i].owner === p.id);
      const built = mine.find((sq) => s.props[sq.i].houses > 0 &&
        groupOf(sq.i).every((i) => s.props[i].houses <= s.props[sq.i].houses));
      if (built) return send('sellHouse', { i: built.i }, p.id);
      const free = mine.find((sq) => !s.props[sq.i].mortgaged && !groupHasHouses(sq.i));
      return free ? send('mortgage', { i: free.i }, p.id) : send('bankrupt', {}, p.id);
    }
    if (t.pendingBuy != null) return send(p.money >= S.board[t.pendingBuy].price + 100 ? 'buy' : 'decline', {}, p.id);
    if (!t.hasRolled) return send(p.inJail && p.money >= 300 ? 'payJail' : 'roll', {}, p.id);
    if (s.solo) {
      const tile = S.board.find((sq) => {
        const prop = s.props[sq.i];
        if (sq.type !== 'property' || prop.owner !== p.id || prop.houses >= 5) return false;
        if (p.money < S.groups[sq.group].houseCost + 300) return false;
        return groupOf(sq.i).every((i) => {
          const other = s.props[i];
          return other.owner === p.id && !other.mortgaged && other.houses >= prop.houses;
        });
      });
      if (tile) return send('build', { i: tile.i }, p.id);
    }
    send('endTurn', {}, p.id);
  }

  function debug(type, data) {
    socket.emit('debug', { type, data }, (r) => { if (!r.ok) toast(r.error, true); });
  }
  function toggleTestPanel() { $('#tp').classList.toggle('hidden'); }

  function buildTestPanel() {
    const s = st();
    const opt = (v, t, sel) => h('option', { value: v, selected: !!sel }, t);
    const players = () => s.players.map((p) => opt(p.id, p.name));
    const target = h('select', { 'aria-label': 'Hedef oyuncu' }, opt('', 'Oynattığım oyuncu', true), players());
    const pid = () => target.value || S.me;
    const squares = (filter) => S.board.filter(filter).map((sq) => opt(sq.i, `${sq.i} · ${sq.name}`));
    const dieSel = (v) => h('select', { 'aria-label': 'Zar' }, [1, 2, 3, 4, 5, 6].map((n) => opt(n, String(n), n === v)));
    const sec = (title, ...kids) => h('section', { class: 'tp-sec' }, h('h3', null, title), kids);
    const row = (...kids) => h('div', { class: 'tp-row' }, kids);
    const b = (label, fn, cls) => h('button', { class: 'btn sm ' + (cls || ''), onclick: fn }, label);

    const mode = (v, label) => h('label', { class: 'tp-radio' },
      h('input', { type: 'radio', name: 'ctrl', value: v, checked: S.ctrl === v, onchange: () => { S.ctrl = v; if (v === 'manual' && !S.manual) S.manual = S.me; updateGame(); } }), label);

    const d1 = dieSel(3), d2 = dieSel(4);
    const tpSq = h('select', { 'aria-label': 'Kare' }, squares(() => true));
    const money = h('input', { type: 'number', value: 1500, step: 50, 'aria-label': 'Bakiye' });
    const ownSq = h('select', { 'aria-label': 'Tapu' }, squares(ownable));
    const houses = h('select', { 'aria-label': 'Bina' }, [0, 1, 2, 3, 4, 5].map((n) => opt(n, n === 5 ? 'Otel' : `${n} ev`)));
    const groupSel = h('select', { 'aria-label': 'Set' },
      Object.entries(S.groups).map(([k, g]) => opt(k, g.name)), opt('transit', 'Hatlar (4)'), opt('utility', 'Hizmetler (2)'));
    const deck = h('select', { 'aria-label': 'Deste' }, opt('chance', 'Rektörlük Duyurusu'), opt('chest', 'Kampüs Dedikodusu'));
    const card = h('select', { 'aria-label': 'Kart' });
    const fillCards = () => card.replaceChildren(...S.cards[deck.value].map((t, k) => opt(k, t)));
    deck.addEventListener('change', fillCards); fillCards();

    return h('aside', { class: 'test-panel glass hidden', id: 'tp' },
      h('div', { class: 'tp-head' }, h('h2', null, 'Test paneli'), b('Kapat', toggleTestPanel, 'quiet')),
      h('p', { class: 'dim tp-who' }, 'Oynattığın koltuk: ', h('b', { id: 'tpWho' }, '—'), '. Bir oyuncunun kartına tıklayarak koltuğunu alabilirsin.'),
      sec('Kontrol', mode('follow', 'Sıra kimdeyse onu ben oynatırım'), mode('bots', 'Ben tek oyuncuyum, diğerleri bot'), mode('manual', 'Koltuğu elle seçerim')),
      sec('Hedef oyuncu', target),
      sec('Zar', row(d1, d2, b('Sonraki zarı ayarla', () => debug('setDice', { d1: +d1.value, d2: +d2.value }), 'cyan')),
        row(b('Çift ayarla (6+6)', () => debug('setDice', { d1: 6, d2: 6 })), b('Zar at', () => act('roll'), 'primary'))),
      sec('Piyon', tpSq, row(
        b('Işınla, kareyi oynat', () => debug('teleport', { pid: pid(), i: +tpSq.value, land: true }), 'cyan'),
        b('Sadece taşı', () => debug('teleport', { pid: pid(), i: +tpSq.value, land: false })))),
      sec('Para', row(money, b('Bakiyeyi ayarla', () => debug('setMoney', { pid: pid(), money: Math.round(+money.value) }), 'cyan')),
        row(b('+500 YL', () => debug('setMoney', { pid: pid(), money: player(pid()).money + 500 })),
          b('−500 YL', () => debug('setMoney', { pid: pid(), money: player(pid()).money - 500 })),
          b('Borca sok', () => debug('setMoney', { pid: pid(), money: -300 }), 'danger'))),
      sec('Tapu', ownSq,
        row(b('Hedefe ver', () => debug('setOwner', { i: +ownSq.value, pid: pid() }), 'cyan'), b('Bankaya geri al', () => debug('setOwner', { i: +ownSq.value, pid: null }))),
        row(houses, b('Bina sayısını ayarla', () => debug('setHouses', { i: +ownSq.value, n: +houses.value }))),
        row(b('İpotek aç/kapat', () => debug('toggleMortgage', { i: +ownSq.value })), b('Tapuyu aç', () => openDeed(+ownSq.value), 'quiet')),
        row(groupSel, b('Seti hedefe ver', () => debug('giveGroup', { pid: pid(), group: groupSel.value }), 'cyan'))),
      sec('Kart', deck, card, b('Bu kartı sıradaki oyuncuya oynat', () => debug('card', { pid: st().current, deck: deck.value, k: +card.value }), 'cyan')),
      sec('Disiplin', row(b('Disipline gönder', () => debug('jail', { pid: pid() })), b('Af kartı ver', () => debug('jailCard', { pid: pid() })))),
      sec('Tur', row(b('Turu sıfırla', () => debug('resetTurn')), b('Sırayı geçir', () => debug('forceNext')))),
      sec('Hazır senaryolar', row(
        b('Tapuları rastgele dağıt', () => debug('scatter'), 'cyan'),
        b('Tahtayı temizle', () => debug('clearBoard'))),
      row(b('Bana Zirve seti + otel', async () => {
        debug('giveGroup', { pid: pid(), group: 'lacivert' });
        await wait(150); debug('setHouses', { i: 37, n: 5 }); await wait(150); debug('setHouses', { i: 39, n: 5 });
      }), b('Hedefi iflasa sürükle', () => debug('setMoney', { pid: pid(), money: -5000 }), 'danger'))),
    );
  }

  render();
})();
