'use strict';
// Yazdırılabilir oyun rehberi üretir: docs/oyun-rehberi.html
// Kullanım: npm run rehber   (PDF için: npm run rehber-pdf)
// Veriler doğrudan oyunun kendi dosyalarından okunur; tahta değişirse rehber de değişir.
const fs = require('fs');
const path = require('path');
const B = require('../server/board');
const { START_MONEY } = require('../server/game');

// Klasik İstanbul Monopoly tahtası (kare sırasıyla). Kaynak: github.com/mubatu/monopoly, data/board.istanbul.json
const IST = [
  'Başlangıç', 'Kasımpaşa', 'Kamu Fonu', 'Dolapdere', 'Gelir Vergisi', 'Haydarpaşa Garı', 'Sultanahmet', 'Şans',
  'Karaköy', 'Sirkeci', 'Kodes / Sadece Ziyaretçi', 'Beyoğlu', 'Elektrik İdaresi', 'Beşiktaş', 'Taksim',
  'Kadıköy Vapur İskelesi', 'Harbiye', 'Kamu Fonu', 'Şişli', 'Mecidiyeköy', 'Ücretsiz Otopark', 'Bostancı', 'Şans',
  'Erenköy', 'Caddebostan', 'Kabataş Vapur İskelesi', 'Nişantaşı', 'Teşvikiye', 'Sular İdaresi', 'Maçka',
  "Kodes'e Gir", 'Levent', 'Etiler', 'Kamu Fonu', 'Bebek', 'Sirkeci Garı', 'Şans', 'Tarabya', 'Lüks Vergisi', 'Yeniköy',
];
const IST_GROUP = {
  kahve: 'Kahverengi', acikmavi: 'Açık mavi', pembe: 'Pembe', turuncu: 'Turuncu',
  kirmizi: 'Kırmızı', sari: 'Sarı', yesil: 'Yeşil', lacivert: 'Lacivert',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const yl = (n) => `${Number(n).toLocaleString('tr-TR')}&nbsp;YL`;
const goSquare = B.BOARD.find((s) => s.type === 'go');
const taxes = B.BOARD.filter((s) => s.type === 'tax');

function typeLabel(sq) {
  if (sq.group) return IST_GROUP[sq.group];
  return {
    transit: 'Ulaşım', utility: 'Hizmet', chance: 'Kart', chest: 'Kart', tax: 'Ödeme',
    go: 'Köşe', jail: 'Köşe', parking: 'Köşe', gotojail: 'Köşe',
  }[sq.type];
}
function ourName(sq) {
  if (sq.type === 'go') return 'BAŞLA (A Kapısı / B Kapısı)';
  if (sq.type === 'jail') return `${sq.name} (ziyaret / cezalı)`;
  return sq.name;
}
const swatch = (sq) => (sq.group ? `<i class="sw" style="background:${B.GROUPS[sq.group].color}"></i>`
  : sq.type === 'transit' ? `<i class="sw" style="background:${sq.color}"></i>` : '<i class="sw none"></i>');

function cardEffect(c) {
  switch (c.kind) {
    case 'money': return (c.amount >= 0 ? `${yl(c.amount)} alırsın` : `Bankaya ${yl(-c.amount)} ödersin`)
      + (c.move ? `, sonra ${c.move} kare ilerlersin` : '');
    case 'skip': return c.n === 1 ? 'Sıran bir kez atlanır' : `Sıran ${c.n} kez atlanır`;
    case 'back': return `${c.n} kare geri gidersin`;
    case 'jail': return 'Doğrudan Disiplin Kurulu’na gidersin, burs alamazsın';
    case 'payEach': return `Her oyuncuya ${yl(c.amount)} ödersin`;
    case 'collectEach': return `Her oyuncu sana ${yl(c.amount)} öder`;
    case 'allPay': return `Sen dahil herkes bankaya ${yl(c.amount)} öder`;
    case 'perOwned': return `Sahip olduğun her fakülte için ${yl(c.amount)} alırsın`;
    case 'nearest': return c.target === 'faculty'
      ? 'Sana ait olmayan en yakın fakülteye gidersin; sahibi varsa kira ödersin, yoksa satın alabilirsin'
      : 'En yakın hatta gidersin';
    case 'moveTo': return `${B.BOARD[c.target].name} karesine gidersin`;
    case 'jailCard': return 'Disiplin affı kartı alırsın, saklayabilirsin';
    case 'repairs': return `Her ev için ${yl(c.house)}, her otel için ${yl(c.hotel)} ödersin`;
    default: return '';
  }
}

// ---------- bölümler ----------
const terms = [
  ['Para birimi: Türk lirası (₺)', 'Yıldız Tozu (YL)'],
  ['Başlangıç parası', `${yl(START_MONEY)}`],
  ['Başlangıç’tan geçince 200 alınır', `BAŞLA’dan geçince ${yl(200)} burs`],
  ['Başlangıç karesi', 'BAŞLA: bir yanı A Kapısı, bir yanı B Kapısı'],
  ['Kodes (hapis)', 'Disiplin Kurulu'],
  ['Kodes’e Gir', 'Kopya Çekerken Yakalandın!'],
  ['Ücretsiz Otopark', 'Orta Bahçe'],
  ['Şans kartları', 'Rektörlük Duyurusu (Şans kartları)'],
  ['Kamu Fonu kartları', 'Kampüs Dedikodusu (Kader kartları)'],
  ['Kodes’ten Ücretsiz Çık kartı', 'Disiplin affı kartı (şu an destelerde yok)'],
  ['Gelir Vergisi', `${taxes[0].name}: ${yl(taxes[0].amount)}`],
  ['Lüks Vergisi', `${taxes[1].name}: ${yl(taxes[1].amount)}`],
  ['Tren garları ve vapur iskeleleri (4)', 'Hatlar: M1A, Kampüs İçi Ring, M1B, 41AT'],
  ['Elektrik ve Sular İdaresi', 'Kampüs Wi-Fi ve Kampüs Enerji'],
  ['Semtler (22)', 'Yurtlar, fakülteler ve kampüs mekânları (22)'],
  ['Ev ve otel', 'Ev ve otel (aynı)'],
];

const boardRows = B.BOARD.map((sq) => `<tr class="${sq.type === 'property' ? '' : 'muted'}">
  <td class="n">${sq.i}</td><td>${esc(IST[sq.i])}</td><td class="arrow">→</td>
  <td>${swatch(sq)}<b>${esc(ourName(sq))}</b></td><td>${esc(typeLabel(sq))}</td>
  <td class="r">${sq.price ? yl(sq.price) : sq.amount ? `öde ${yl(sq.amount)}` : ''}</td></tr>`).join('');

const props = B.BOARD.filter((s) => s.type === 'property');
const rentRows = props.map((sq) => {
  const g = B.GROUPS[sq.group];
  return `<tr><td>${esc(IST[sq.i])}</td><td>${swatch(sq)}<b>${esc(sq.name)}</b></td><td class="r">${yl(sq.price)}</td>
  <td class="r">${sq.rent[0]}</td><td class="r">${sq.rent[0] * 2}</td>
  ${sq.rent.slice(1).map((r) => `<td class="r">${r.toLocaleString('tr-TR')}</td>`).join('')}
  <td class="r">${g.houseCost}</td><td class="r">${Math.floor(sq.price / 2)}</td></tr>`;
}).join('');

const groupRows = Object.entries(B.GROUPS).map(([k, g]) => {
  const members = props.filter((s) => s.group === k);
  return `<tr><td><i class="sw" style="background:${g.color}"></i>${IST_GROUP[k]}</td>
  <td>${members.map((s) => esc(IST[s.i])).join(', ')}</td><td class="arrow">→</td>
  <td><b>${esc(g.name)}</b>: ${members.map((s) => esc(s.name)).join(', ')}</td></tr>`;
}).join('');

const transit = B.BOARD.filter((s) => s.type === 'transit');
const utils = B.BOARD.filter((s) => s.type === 'utility');
const deckTable = (title, classic, cards) => `
  <h3>${title} <span class="sub">klasik oyundaki karşılığı: ${classic} · ${cards.length} kart</span></h3>
  <table class="cards tight"><thead><tr><th class="n">#</th><th>Kartta yazan</th><th>Oyunda ne olur</th></tr></thead><tbody>
  ${cards.map((c, k) => `<tr><td class="n">${k + 1}</td><td>${esc(c.text)}</td><td>${cardEffect(c)}</td></tr>`).join('')}
  </tbody></table>`;

const today = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

const html = `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><title>Kampüs Baronu — Oyun Rehberi</title>
<style>
  @page { size: A4; margin: 14mm 13mm 16mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #17181c; font-size: 9.6pt; line-height: 1.38; margin: 0; }
  main { max-width: 186mm; margin: 0 auto; }
  header.cover { border-bottom: 2.5pt solid #17181c; padding-bottom: 8pt; margin-bottom: 12pt; display: flex; justify-content: space-between; align-items: flex-end; gap: 16pt; }
  header.cover h1 { font-size: 26pt; line-height: 1; margin: 0; letter-spacing: -.02em; }
  header.cover p { margin: 4pt 0 0; color: #4a4a48; max-width: 115mm; }
  header.cover .meta { text-align: right; font-size: 8.5pt; color: #4a4a48; white-space: nowrap; }
  h2 { font-size: 14pt; margin: 18pt 0 6pt; padding-top: 4pt; border-top: 1pt solid #17181c; break-after: avoid; }
  h2 small { font-weight: 400; color: #4a4a48; font-size: 9pt; margin-left: 6pt; }
  h3 { font-size: 11pt; margin: 12pt 0 4pt; break-after: avoid; }
  h3 .sub { font-weight: 400; color: #4a4a48; font-size: 8.8pt; margin-left: 4pt; }
  p.note { color: #4a4a48; margin: 0 0 6pt; max-width: 165mm; }
  table { width: 100%; border-collapse: collapse; margin: 2pt 0 4pt; }
  th, td { border-bottom: .5pt solid #b9b4a3; padding: 2.6pt 4pt; text-align: left; vertical-align: top; }
  thead th { border-bottom: 1.2pt solid #17181c; font-size: 8.4pt; color: #4a4a48; font-weight: 600; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  tr.muted td { color: #4a4a48; }
  td.n, th.n { width: 7mm; color: #7a776d; text-align: right; padding-right: 6pt; }
  td.r, th.r { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  td.arrow { width: 5mm; color: #9a9585; text-align: center; padding: 2.6pt 0; }
  .left { color: #4a4a48; }
  .sw { display: inline-block; width: 7pt; height: 7pt; border: .5pt solid #17181c; margin-right: 5pt; vertical-align: -.5pt; }
  .sw.none { border-color: transparent; }
  table.rent { font-size: 8.4pt; }
  table.tight { font-size: 8.9pt; }
  table.tight th, table.tight td { padding: 1.7pt 4pt; }
  table.groups td:first-child { white-space: nowrap; }
  table.rent th, table.rent td { padding: 2.2pt 3pt; }
  table.cards td:nth-child(3) { width: 62mm; color: #33332f; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10pt; }
  ol.rules { padding-left: 15pt; margin: 4pt 0; }
  ol.rules li { margin-bottom: 4pt; break-inside: avoid; }
  ol.rules b { font-weight: 650; }
  .box { border: 1pt solid #17181c; padding: 6pt 8pt; margin: 6pt 0; break-inside: avoid; }
  .page-break { break-before: page; }
  footer { margin-top: 16pt; padding-top: 6pt; border-top: .5pt solid #b9b4a3; font-size: 7.8pt; color: #7a776d; }
  @media screen { body { background: #e9e6dc; } main { background: #fff; padding: 14mm 13mm; margin: 10mm auto; box-shadow: 0 2px 14px rgba(0,0,0,.15); } }
</style></head>
<body><main>
<header class="cover">
  <div><h1>Kampüs Baronu</h1>
  <p>Oyun rehberi: tahta, tapular, kartlar ve kurallar. Her tabloda solda klasik İstanbul Monopoly’deki karşılığı, sağda Kampüs Baronu’ndaki hali yazar.</p></div>
  <div class="meta">Yıldız Teknik sürümü<br>${today}</div>
</header>

<h2>Terimler <small>klasik oyun → Kampüs Baronu</small></h2>
<table><thead><tr><th>İstanbul Monopoly</th><th class="arrow"></th><th>Kampüs Baronu</th></tr></thead><tbody>
${terms.map(([a, b]) => `<tr><td class="left">${esc(a)}</td><td class="arrow">→</td><td><b>${b}</b></td></tr>`).join('')}
</tbody></table>

<h2>Renk grupları <small>22 mülk, 8 set</small></h2>
<table class="groups"><thead><tr><th>Renk</th><th>İstanbul Monopoly</th><th class="arrow"></th><th>Kampüs Baronu</th></tr></thead><tbody>${groupRows}</tbody></table>

<h2 class="page-break">Tahta, kare kare <small>BAŞLA’dan başlayıp saat yönünün tersine</small></h2>
<table class="tight"><thead><tr><th class="n">#</th><th>İstanbul Monopoly</th><th class="arrow"></th><th>Kampüs Baronu</th><th>Tür</th><th class="r">Fiyat</th></tr></thead>
<tbody>${boardRows}</tbody></table>

<h2 class="page-break">Tapular ve kiralar <small>tutarlar YL</small></h2>
<p class="note">“Set” sütunu: bir grubun bütün yerleri aynı oyuncudaysa ve üzerlerinde bina yoksa arsa kirası iki katına çıkar. “Bina” bir ev ya da otel kurma bedelidir. İpotekli yerden kira alınmaz.</p>
<table class="rent"><thead><tr><th>İstanbul</th><th>Kampüs Baronu</th><th class="r">Fiyat</th><th class="r">Arsa</th><th class="r">Set</th>
<th class="r">1 ev</th><th class="r">2 ev</th><th class="r">3 ev</th><th class="r">4 ev</th><th class="r">Otel</th><th class="r">Bina</th><th class="r">İpotek</th></tr></thead>
<tbody>${rentRows}</tbody></table>

<div class="two">
<div><h3>Hatlar <span class="sub">her biri ${yl(200)}, ipotek ${yl(100)}</span></h3>
<table><thead><tr><th>İstanbul</th><th class="arrow"></th><th>Kampüs Baronu</th></tr></thead><tbody>
${transit.map((s) => `<tr><td class="left">${esc(IST[s.i])}</td><td class="arrow">→</td><td>${swatch(s)}<b>${esc(s.name)}</b></td></tr>`).join('')}
</tbody></table>
<table><tbody>${[1, 2, 3, 4].map((k) => `<tr><td>${k} hattın varsa</td><td class="r">${yl(25 * 2 ** (k - 1))}</td></tr>`).join('')}</tbody></table></div>
<div><h3>Hizmetler <span class="sub">her biri ${yl(150)}, ipotek ${yl(75)}</span></h3>
<table><thead><tr><th>İstanbul</th><th class="arrow"></th><th>Kampüs Baronu</th></tr></thead><tbody>
${utils.map((s) => `<tr><td class="left">${esc(IST[s.i])}</td><td class="arrow">→</td><td><b>${esc(s.name)}</b></td></tr>`).join('')}
</tbody></table>
<table><tbody><tr><td>Tek hizmetin varsa</td><td class="r">zar toplamı × 4</td></tr><tr><td>İkisi de sendeyse</td><td class="r">zar toplamı × 10</td></tr></tbody></table></div>
</div>

<h2 class="page-break">Kartlar</h2>
<p class="note">Klasik oyundaki Şans ve Kamu Fonu kartlarının metinleri burada kullanılmıyor; iki deste baştan yazıldı. Kartlar karıştırılır, bitince deste yeniden karılır.</p>
${deckTable('Rektörlük Duyurusu', 'Şans', B.CHANCE)}
${deckTable('Kampüs Dedikodusu', 'Kamu Fonu', B.CHEST)}

<h2 class="page-break">Nasıl oynanır</h2>
<ol class="rules">
  <li><b>Kuruluş.</b> 2–6 oyuncu. Herkes ${yl(START_MONEY)} ile ve BAŞLA karesinde başlar. Sırayı oyunu kuran başlatır.</li>
  <li><b>Tur.</b> İki zar atılır, piyon toplam kadar ilerler. Çift atan bir daha atar. Aynı turda üst üste üç çift atan doğrudan Disiplin Kurulu’na gider.</li>
  <li><b>BAŞLA.</b> BAŞLA’dan her geçişte ${yl(200)} burs alınır. Piyonlar A Kapısı tarafından çıkar, turu B Kapısı tarafından tamamlar.</li>
  <li><b>Sahipsiz bir yere gelmek.</b> Fiyatını ödeyip tapusunu alabilirsin. Almazsan yer sahipsiz kalır; klasik oyundaki açık artırma yoktur.</li>
  <li><b>Başkasının yerine gelmek.</b> Tapudaki kirayı sahibine ödersin. Mülklerde set tamamsa arsa kirası iki katıdır; hatlarda kira sahibin kaç hattı olduğuna, hizmetlerde attığın zara göre değişir.</li>
  <li><b>Ev ve otel.</b> Bir grubun bütün yerleri sendeyse ve hiçbiri ipotekli değilse bina kurabilirsin. Evler set içinde eşit dağıtılır: bir yere ikinci evi koymadan önce diğerlerinde birer ev olmalı. Dört evden sonra otel gelir. Binayı yarı fiyatına bankaya satabilirsin.</li>
  <li><b>İpotek.</b> Setinde bina olmayan bir yeri ipotek edersen fiyatının yarısını alırsın. İpoteği kaldırmak fiyatın %55’i kadardır. İpotekli yerden kira alınmaz.</li>
  <li><b>Disiplin Kurulu.</b> Ceza köşesine düşmek yalnızca ziyarettir. Kopya Çekerken Yakalandın! karesine gelen ya da kartla gönderilen oyuncu cezalı olur, BAŞLA’dan geçmez. Çıkmak için: sırasında ${yl(50)} öder, af kartı kullanır ya da çift atar. Üç denemede çift atamazsa ${yl(50)} öder ve çıkar.</li>
  <li><b>Ödemeler.</b> ${esc(taxes[0].name)} karesinde ${yl(taxes[0].amount)}, ${esc(taxes[1].name)} karesinde ${yl(taxes[1].amount)} bankaya ödenir. Orta Bahçe’de hiçbir şey olmaz.</li>
  <li><b>Kartlar.</b> Rektörlük Duyurusu ve Kampüs Dedikodusu karelerinde ilgili desteden kart çekilir ve hemen uygulanır. “Tur bekle” kartı çeken oyuncunun sırası o kadar kez atlanır; o tur çift atmış olsa bile tekrar atamaz.</li>
  <li><b>Takas.</b> Sırası gelmese de her oyuncu bir başkasına tapu ve para karışık takas teklifi yapabilir. Setinde bina bulunan yerler, binalar satılmadan takas edilemez.</li>
  <li><b>Borç ve iflas.</b> Ödeyemediğin borç bakiyeni eksiye düşürür. Bina satarak ya da ipotek ederek borcu kapatmazsan sıranı bitiremezsin. Kapatamazsan iflas edersin: borçluysan mülklerin alacaklına, bankaya borçluysan bankaya geçer.</li>
  <li><b>Kazanan.</b> Diğer herkes iflas edince ayakta kalan son oyuncu Kampüs Baronu olur.</li>
</ol>

<div class="box"><b>Klasik oyundan farkları:</b> açık artırma yok; Ücretsiz Otopark’ta (Orta Bahçe) para toplanmaz; “tur bekle”, “herkes bankaya öder”, “fakülte başına para” ve “en yakın rakip fakülte” kartları bu oyuna özgüdür; para birimi YL.</div>

<footer>İstanbul Monopoly kare adları için kaynak: github.com/mubatu/monopoly (data/board.istanbul.json). Monopoly, Hasbro’nun tescilli markasıdır; Kampüs Baronu onunla bağlantısı olmayan bağımsız bir öğrenci projesidir. Bu rehber oyunun kendi verisinden otomatik üretildi (tools/rehber.js).</footer>
</main></body></html>`;

const out = path.join(__dirname, '..', 'docs', 'oyun-rehberi.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('yazıldı:', out);
