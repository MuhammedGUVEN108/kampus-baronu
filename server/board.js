'use strict';
// =====================================================================
//  Yıldızpoly — YTÜ tahtası
//  Yerelleştirme için düzenlenecek TEK dosya burası: kare adları, fiyatlar,
//  kiralar ve kart metinleri. Kare sayısı 40 kalmalı; köşe kareleri
//  (0 başlangıç, 10 disiplin, 20 mola, 30 disipline git) yerinde durmalı.
// =====================================================================

// Renk grupları (mülk setleri). houseCost: bir ev/otel kurma bedeli.
const GROUPS = {
  kahve:    { name: 'Yurtlar',           color: '#8b5a2b', houseCost: 50 },
  acikmavi: { name: 'Sanat ve Sosyal',   color: '#5bb8dc', houseCost: 50 },
  pembe:    { name: 'Yeme-İçme',         color: '#d6439b', houseCost: 100 },
  turuncu:  { name: 'Kampüs Hayatı',     color: '#f28c28', houseCost: 100 },
  kirmizi:  { name: 'Kültür ve Tarih',   color: '#d7263d', houseCost: 150 },
  sari:     { name: 'Mühendislik I',     color: '#e8b31a', houseCost: 150 },
  yesil:    { name: 'Mühendislik II',    color: '#2e9e5b', houseCost: 200 },
  lacivert: { name: 'Zirve',             color: '#1d3a8a', houseCost: 200 },
};

// rent: [arsa, 1 ev, 2 ev, 3 ev, 4 ev, otel]
const P = (name, short, group, price, rent) => ({ type: 'property', name, short, group, price, rent });
// line: karede görünen hat kodu, color: rozet rengi, kind: metro | bus
const T = (name, short, line, color, kind) => ({ type: 'transit', name, short, price: 200, line, color, kind });
const U = (name, short) => ({ type: 'utility', name, short, price: 150 });

const BOARD = [
  { type: 'go', name: 'Kayıt Yenileme', short: 'BAŞLA' },
  P('FSM Yurdu', 'FSM Yurdu', 'kahve', 60, [2, 10, 30, 90, 160, 250]),
  { type: 'chest', name: 'Kampüs Dedikodusu', short: 'Dedikodu' },
  P('Gülbahar Hatun Yurdu', 'Gülbahar Hatun', 'kahve', 60, [4, 20, 60, 180, 320, 450]),
  { type: 'tax', name: 'Harç Ödemesi', short: 'Harç', amount: 200 },
  T('M1A Metro Hattı', 'Metro', 'M1A', '#d8232a', 'metro'),
  P('Mimarlık Fakültesi', 'Mimarlık', 'acikmavi', 100, [6, 30, 90, 270, 400, 550]),
  { type: 'chance', name: 'Rektörlük Duyurusu', short: 'Duyuru' },
  P('Sanat ve Tasarım Fakültesi', 'Sanat ve Tasarım', 'acikmavi', 100, [6, 30, 90, 270, 400, 550]),
  P('İktisadi ve İdari Bilimler Fakültesi', 'İİBF', 'acikmavi', 120, [8, 40, 100, 300, 450, 600]),
  { type: 'jail', name: 'Disiplin Kurulu', short: 'Disiplin' },
  Object.assign(P('21co', '21co', 'pembe', 140, [10, 50, 150, 450, 625, 750]), { keepCase: true }), // marka adı: karede küçük harf kalsın
  U('Kampüs Wi-Fi', 'Wi-Fi'),
  P('Büyük Ev', 'Büyük Ev', 'pembe', 140, [10, 50, 150, 450, 625, 750]),
  P('Hokka', 'Hokka', 'pembe', 160, [12, 60, 180, 500, 700, 900]),
  T('Kampüs İçi Ring', 'Ring', 'RİNG', '#1b3a8c', 'bus'),
  P('Yemekhane', 'Yemekhane', 'turuncu', 180, [14, 70, 200, 550, 750, 950]),
  { type: 'chest', name: 'Kampüs Dedikodusu', short: 'Dedikodu' },
  P('Kulüpler Vadisi', 'Kulüpler Vadisi', 'turuncu', 180, [14, 70, 200, 550, 750, 950]),
  P('Festival Alanı', 'Festival Alanı', 'turuncu', 200, [16, 80, 220, 600, 800, 1000]),
  { type: 'parking', name: 'Orta Bahçe', short: 'Orta Bahçe' },
  P('Merkez Kütüphane', 'Kütüphane', 'kirmizi', 220, [18, 90, 250, 700, 875, 1050]),
  { type: 'chance', name: 'Rektörlük Duyurusu', short: 'Duyuru' },
  P('Tarihi Hamam', 'Tarihi Hamam', 'kirmizi', 220, [18, 90, 250, 700, 875, 1050]),
  P('Kongre Merkezi', 'Kongre Merkezi', 'kirmizi', 240, [20, 100, 300, 750, 925, 1100]),
  T('M1B Metro Hattı', 'Metro', 'M1B', '#d8232a', 'metro'),
  P('Elektrik-Elektronik Fakültesi', 'Elektrik-Elektronik', 'sari', 260, [22, 110, 330, 800, 975, 1150]),
  P('Makine Fakültesi', 'Makine Fak.', 'sari', 260, [22, 110, 330, 800, 975, 1150]),
  U('Kampüs Enerji', 'Enerji'),
  P('İnşaat Fakültesi', 'İnşaat Fak.', 'sari', 280, [24, 120, 360, 850, 1025, 1200]),
  { type: 'gotojail', name: 'Kopya Çekerken Yakalandın!', short: 'Kopya!' },
  P('Kimya-Metalurji Fakültesi', 'Kimya-Metalurji', 'yesil', 300, [26, 130, 390, 900, 1100, 1275]),
  P('Gemi İnşaatı ve Denizcilik Fakültesi', 'Gemi İnşaatı', 'yesil', 300, [26, 130, 390, 900, 1100, 1275]),
  { type: 'chest', name: 'Kampüs Dedikodusu', short: 'Dedikodu' },
  P('Bilgisayar ve Bilişim Bilimleri Fakültesi', 'Bilgisayar ve Bilişim', 'yesil', 320, [28, 150, 450, 1000, 1200, 1400]),
  T('41AT Otobüs Hattı', 'Otobüs', '41AT', '#0a7f5a', 'bus'),
  { type: 'chance', name: 'Rektörlük Duyurusu', short: 'Duyuru' },
  // GEÇİCİ: Koyu Mavi'nin ikinci yeri henüz seçilmedi; ad ve kısa adı buradan değiştir
  P('Yıldız Teknopark', 'Teknopark', 'lacivert', 350, [35, 175, 500, 1100, 1300, 1500]),
  { type: 'tax', name: 'Bütünleme Ücreti', short: 'Bütünleme', amount: 100 },
  P('Çukursaray', 'Çukursaray', 'lacivert', 400, [50, 200, 600, 1400, 1700, 2000]),
];
BOARD.forEach((sq, i) => { sq.i = i; });

// Kart türleri:
//  money{amount, move?}  moveTo{target}  back{n}  nearest{target:'transit'|'faculty'}  jail  jailCard
//  payEach{amount}  collectEach{amount}  allPay{amount}  perOwned{amount, filter:'faculty'}
//  repairs{house, hotel}  skip{n}: oyuncu sırası geldiğinde n tur bekler
const CHANCE = [ // Şans kartları — Rektörlük Duyurusu destesi
  { text: 'OBS çöktü. 2 tur bekle. (Sisteme girene kadar mezun olursun.)', kind: 'skip', n: 2 },
  { text: 'Ring gelmedi. Yokuşu yürüdün. 1 tur atla ve “bir daha asla” de.', kind: 'skip', n: 1 },
  { text: 'Yemekhane’de sadece 2 turnike açık. Sıra sende bitti, 150 YL öde.', kind: 'money', amount: -150 },
  { text: 'Kütüphanede yer bulamadın, merdivenlerde çalıştın. 100 YL ceza + bel ağrısı.', kind: 'money', amount: -100 },
  { text: 'Kendi fakültene girdin, herkes seni tanıdı. 150 YL al (aidiyet parası).', kind: 'money', amount: 150 },
  { text: 'Büyük Ev’de otururken hesap “kişi başı” geldi. 120 YL öde.', kind: 'money', amount: -120 },
  { text: 'Kampüs köpekleri seni takip etti. 3 kare geri git.', kind: 'back', n: 3 },
  { text: 'Kaloriferler çalışmıyor. Mont + bere + eldivenle derse girdin. 1 tur atla.', kind: 'skip', n: 1 },
  { text: 'YTÜ İtiraf’a düşmeyi sonunda başardın. 100 YL al (ama biraz utandın).', kind: 'money', amount: 100 },
  { text: 'Orta Bahçe’de stant açmaya çalıştın, güvenlik “izinsiz” dedi. 80 YL ceza.', kind: 'money', amount: -80 },
  { text: '“Yıldızlı yıldızlıyı görür, korur, yüceltir!” dedin ve bir yıldızlıya yardım ettin. 200 YL ödül al.', kind: 'money', amount: 200 },
  { text: 'Yemekhanede et çıktı! Herkes senin kadar şanslı değil, 70 YL al.', kind: 'money', amount: 70 },
  { text: '41AT dolu geçti. 1 tur bekle ve içinden küfret.', kind: 'skip', n: 1 },
  { text: 'Eduroam çok yavaş, hücresel veriden kotanı aştın. 150 YL ceza.', kind: 'money', amount: -150 },
  { text: 'Kütüphanenin tavanı yine çöktü. Baret parası olarak 150 YL öde.', kind: 'money', amount: -150 },
  { text: 'OBS’te “harç borcunuz bulunmaktadır” uyarısı çıktı. 120 YL öde.', kind: 'money', amount: -120 },
  { text: 'Vizeden 100 aldın! Başarı bursundan 150 YL al.', kind: 'money', amount: 150 },
  { text: 'Yemekhaneye zam geldi. 50 YL öde.', kind: 'money', amount: -50 },
];

const CHEST = [ // Kader kartları — Kampüs Dedikodusu destesi
  { text: 'Disiplin soruşturması açıldı. Doğrudan Disiplin Kurulu’na git. (Nedenini sen de bilmiyorsun.)', kind: 'jail' },
  { text: 'Yemekhane zammı geldi. Her oyuncuya 50 YL öde (dayanışma).', kind: 'payEach', amount: 50 },
  { text: 'Bahar Şenliği / YıldızFest yine ertelendi. 150 YL öde ve hayal kırıklığını yaşa.', kind: 'money', amount: -150 },
  { text: 'Erasmus kazandın! 300 YL al ve 2 kare ilerle. (Sonra vize reddedilir belki.)', kind: 'money', amount: 300, move: 2 },
  { text: 'Öğrenci işleri “sistemde gözükmüyor” dedi. 1 tur bekle.', kind: 'skip', n: 1 },
  { text: 'Rektörlük “öngörülemeyen teknik sorun” açıkladı. Herkes 40 YL ödesin.', kind: 'allPay', amount: 40 },
  { text: 'Kendi fakülten tadilatta. En yakın rakip fakülteye git ve üzül.', kind: 'nearest', target: 'faculty' },
  { text: 'Kulüp kapatıldı. Disiplin Kurulu’na git (ifade özgürlüğü cezan).', kind: 'jail' },
  { text: 'Otopark aboneliğin bitti, çıkışta 280 YL kesti.', kind: 'money', amount: -280 },
  { text: 'OBS ders kaydında kontenjan doldu. En sevdiğin dersi alamadın, 100 YL ceza.', kind: 'money', amount: -100 },
  { text: 'Hokka’da filtre kahve içtin, moralin düzeldi. 80 YL al.', kind: 'money', amount: 80 },
  { text: 'FSM / Gülbahar Hatun yurdunda sıcak su yok. 1 tur atla.', kind: 'skip', n: 1 },
  { text: 'ÇUKURSARAY BİZİMDİR! Ama artık orada ders alamıyorsun. 2 kare geri git ve hasret çek.', kind: 'back', n: 2 },
  { text: 'Yıldız Store’dan hoodie aldın. 150 YL öde ama havalı oldun.', kind: 'money', amount: -150 },
  { text: 'Yıldızlı ağaç için süs aldın, yıldızın parlasın. 90 YL öde.', kind: 'money', amount: -90 },
  { text: '“Yıldızlıyım” dedin, karşı taraf saygı duydu. 120 YL al.', kind: 'money', amount: 120 },
  { text: 'Kampüs kedilerini besledin. Mama için 30 YL öde.', kind: 'money', amount: -30 },
  { text: '21Co’da arkadaşlarına kahve ısmarladın. Her oyuncuya 25 YL öde.', kind: 'payEach', amount: 25 },
];

// Fakülte kareleri (kartlarda "fakülte" diye geçenler)
const isFaculty = (sq) => sq.type === 'property' && /Fakültesi$/.test(sq.name);

const isOwnable = sq => sq.type === 'property' || sq.type === 'transit' || sq.type === 'utility';

if (BOARD.length !== 40) throw new Error('Tahta 40 kare olmalı');

module.exports = { isFaculty, BOARD, GROUPS, CHANCE, CHEST, isOwnable };
