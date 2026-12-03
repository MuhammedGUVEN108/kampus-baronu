'use strict';
// =====================================================================
//  KAMPÜS BARONU — YTÜ tahtası
//  Yerelleştirme için düzenlenecek TEK dosya burası: kare adları, fiyatlar,
//  kiralar ve kart metinleri. Kare sayısı 40 kalmalı; köşe kareleri
//  (0 başlangıç, 10 disiplin, 20 mola, 30 disipline git) yerinde durmalı.
// =====================================================================

// Renk grupları (mülk setleri). houseCost: bir ev/otel kurma bedeli.
const GROUPS = {
  kahve:    { name: 'Yurtlar',           color: '#8b5a2b', houseCost: 50 },
  acikmavi: { name: 'Sanat ve Sosyal',   color: '#5bb8dc', houseCost: 50 },
  pembe:    { name: 'Yeme-İçme',         color: '#d6439b', houseCost: 100 },
  turuncu:  { name: 'Kampüs Meydanları', color: '#f28c28', houseCost: 100 },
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
  P('Yemekhane', 'Yemekhane', 'pembe', 140, [10, 50, 150, 450, 625, 750]),
  U('Kampüs Wi-Fi', 'Wi-Fi'),
  P('Büyük Ev', 'Büyük Ev', 'pembe', 140, [10, 50, 150, 450, 625, 750]),
  P('Hokka', 'Hokka', 'pembe', 160, [12, 60, 180, 500, 700, 900]),
  T('Kampüs İçi Ring', 'Ring', 'RİNG', '#1b3a8c', 'bus'),
  P('Orta Bahçe', 'Orta Bahçe', 'turuncu', 180, [14, 70, 200, 550, 750, 950]),
  { type: 'chest', name: 'Kampüs Dedikodusu', short: 'Dedikodu' },
  P('Kulüpler Vadisi', 'Kulüpler Vadisi', 'turuncu', 180, [14, 70, 200, 550, 750, 950]),
  P('Festival Alanı', 'Festival Alanı', 'turuncu', 200, [16, 80, 220, 600, 800, 1000]),
  { type: 'parking', name: 'Çimlerde Mola', short: 'Çimler' },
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
//  money{amount}  moveTo{target}  back{n}  nearest{target:'transit'}  jail  jailCard
//  payEach{amount}  collectEach{amount}  repairs{house, hotel}
const CHANCE = [ // Rektörlük Duyurusu
  { text: 'Kayıt yenileme haftası! Başlangıca ilerle.', kind: 'moveTo', target: 0 },
  { text: 'Çukursaray\'da törene davetlisin. Oraya ilerle.', kind: 'moveTo', target: 39 },
  { text: 'Yemekhanede pilav günü! Yemekhane\'ye ilerle.', kind: 'moveTo', target: 11 },
  { text: 'Final haftası! Merkez Kütüphane\'ye ilerle.', kind: 'moveTo', target: 21 },
  { text: 'Derse geç kaldın, en yakın hatta koş.', kind: 'nearest', target: 'transit' },
  { text: 'Unuttuğun öğrenci kartı için 3 kare geri dön.', kind: 'back', n: 3 },
  { text: 'Kopya şüphesi! Doğrudan Disiplin Kurulu\'na git, başlangıçtan geçme.', kind: 'jail' },
  { text: 'Disiplin affı çıktı. Bu kartı saklayabilirsin.', kind: 'jailCard' },
  { text: 'Bursun hesabına yattı: 150 YL al.', kind: 'money', amount: 150 },
  { text: 'Kütüphane kitabını geç teslim ettin: 15 YL ceza.', kind: 'money', amount: -15 },
  { text: 'Kulüp başkanı seçildin, herkese çay ısmarla: her oyuncuya 50 YL öde.', kind: 'payEach', amount: 50 },
  { text: 'Binalarına deprem güçlendirmesi: ev başı 25 YL, otel başı 100 YL.', kind: 'repairs', house: 25, hotel: 100 },
  { text: 'Proje yarışmasında derece yaptın: 100 YL ödül.', kind: 'money', amount: 100 },
];

const CHEST = [ // Kampüs Dedikodusu
  { text: 'Hocan bir not hatasını düzeltti. Başlangıca ilerle.', kind: 'moveTo', target: 0 },
  { text: 'Erasmus hibesi onaylandı: 200 YL al.', kind: 'money', amount: 200 },
  { text: 'Doğum günün! Her oyuncu sana 10 YL verir.', kind: 'collectEach', amount: 10 },
  { text: 'Sağlık merkezinde muayene: 50 YL öde.', kind: 'money', amount: -50 },
  { text: 'Eski ders kitaplarını sattın: 45 YL al.', kind: 'money', amount: 45 },
  { text: 'Disiplin affı çıktı. Bu kartı saklayabilirsin.', kind: 'jailCard' },
  { text: 'Projeyi birinden kopyaladığın anlaşıldı. Disiplin Kurulu\'na git.', kind: 'jail' },
  { text: 'Yaz stajı maaşın yattı: 100 YL al.', kind: 'money', amount: 100 },
  { text: 'Bitirme projesi için 3D baskı: 100 YL öde.', kind: 'money', amount: -100 },
  { text: 'Ders kaydında hata, ek harç: 50 YL öde.', kind: 'money', amount: -50 },
  { text: 'Ev arkadaşın sonunda borcunu ödedi: 25 YL al.', kind: 'money', amount: 25 },
  { text: 'Bahar şenliği bileti: 20 YL öde.', kind: 'money', amount: -20 },
  { text: 'Binalarına bakım: ev başı 40 YL, otel başı 115 YL.', kind: 'repairs', house: 40, hotel: 115 },
];

const isOwnable = sq => sq.type === 'property' || sq.type === 'transit' || sq.type === 'utility';

if (BOARD.length !== 40) throw new Error('Tahta 40 kare olmalı');

module.exports = { BOARD, GROUPS, CHANCE, CHEST, isOwnable };
