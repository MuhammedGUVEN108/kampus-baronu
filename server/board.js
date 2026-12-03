'use strict';
// =====================================================================
//  KAMPÜS BARONU — YTÜ tahtası
//  Yerelleştirme için düzenlenecek TEK dosya burası: kare adları, fiyatlar,
//  kiralar ve kart metinleri. Kare sayısı 40 kalmalı; köşe kareleri
//  (0 başlangıç, 10 disiplin, 20 mola, 30 disipline git) yerinde durmalı.
// =====================================================================

// Renk grupları (mülk setleri). houseCost: bir ev/otel kurma bedeli.
const GROUPS = {
  kahve:    { name: 'Kapı Önü',          color: '#8b5a2b', houseCost: 50 },
  acikmavi: { name: 'Çarşı',             color: '#5bb8dc', houseCost: 50 },
  pembe:    { name: 'Spor Alanları',     color: '#d6439b', houseCost: 100 },
  turuncu:  { name: 'Sosyal Alanlar',    color: '#f28c28', houseCost: 100 },
  kirmizi:  { name: 'Sosyal Fakülteler', color: '#d7263d', houseCost: 150 },
  sari:     { name: 'Mühendislik I',     color: '#e8b31a', houseCost: 150 },
  yesil:    { name: 'Mühendislik II',    color: '#2e9e5b', houseCost: 200 },
  lacivert: { name: 'Zirve',             color: '#1d3a8a', houseCost: 200 },
};

// rent: [arsa, 1 ev, 2 ev, 3 ev, 4 ev, otel]
const P = (name, short, group, price, rent) => ({ type: 'property', name, short, group, price, rent });
const T = (name, short) => ({ type: 'transit', name, short, price: 200 });
const U = (name, short) => ({ type: 'utility', name, short, price: 150 });

const BOARD = [
  { type: 'go', name: 'Kayıt Yenileme', short: 'BAŞLA' },
  P('Esenler Durağı', 'Esenler Durağı', 'kahve', 60, [2, 10, 30, 90, 160, 250]),
  { type: 'chest', name: 'Kampüs Dedikodusu', short: 'Dedikodu' },
  P('Terazidere Kantini', 'Terazidere Kantini', 'kahve', 60, [4, 20, 60, 180, 320, 450]),
  { type: 'tax', name: 'Harç Ödemesi', short: 'Harç', amount: 200 },
  T('Davutpaşa-YTÜ Metro', 'Metro'),
  P('Fotokopici', 'Fotokopici', 'acikmavi', 100, [6, 30, 90, 270, 400, 550]),
  { type: 'chance', name: 'Rektörlük Duyurusu', short: 'Duyuru' },
  P('Kırtasiye', 'Kırtasiye', 'acikmavi', 100, [6, 30, 90, 270, 400, 550]),
  P('Öğrenci Kafesi', 'Öğrenci Kafesi', 'acikmavi', 120, [8, 40, 100, 300, 450, 600]),
  { type: 'jail', name: 'Disiplin Kurulu', short: 'Disiplin' },
  P('Spor Salonu', 'Spor Salonu', 'pembe', 140, [10, 50, 150, 450, 625, 750]),
  U('Kampüs Wi-Fi', 'Wi-Fi'),
  P('Kapalı Yüzme Havuzu', 'Yüzme Havuzu', 'pembe', 140, [10, 50, 150, 450, 625, 750]),
  P('Futbol Sahası', 'Futbol Sahası', 'pembe', 160, [12, 60, 180, 500, 700, 900]),
  T('Ring Servisi', 'Ring'),
  P('Yemekhane', 'Yemekhane', 'turuncu', 180, [14, 70, 200, 550, 750, 950]),
  { type: 'chest', name: 'Kampüs Dedikodusu', short: 'Dedikodu' },
  P('Öğrenci Kulüpleri Binası', 'Kulüpler Binası', 'turuncu', 180, [14, 70, 200, 550, 750, 950]),
  P('Kongre ve Kültür Merkezi', 'Kongre Merkezi', 'turuncu', 200, [16, 80, 220, 600, 800, 1000]),
  { type: 'parking', name: 'Çimlerde Mola', short: 'Çimler' },
  P('Fen-Edebiyat Fakültesi', 'Fen-Edebiyat', 'kirmizi', 220, [18, 90, 250, 700, 875, 1050]),
  { type: 'chance', name: 'Rektörlük Duyurusu', short: 'Duyuru' },
  P('İktisadi ve İdari Bilimler Fakültesi', 'İİBF', 'kirmizi', 220, [18, 90, 250, 700, 875, 1050]),
  P('Eğitim Fakültesi', 'Eğitim Fak.', 'kirmizi', 240, [20, 100, 300, 750, 925, 1100]),
  T('Barbaros Bulvarı Durağı', 'Barbaros'),
  P('Kimya-Metalurji Fakültesi', 'Kimya-Metalurji', 'sari', 260, [22, 110, 330, 800, 975, 1150]),
  P('İnşaat Fakültesi', 'İnşaat Fak.', 'sari', 260, [22, 110, 330, 800, 975, 1150]),
  U('Kampüs Enerji', 'Enerji'),
  P('Makine Fakültesi', 'Makine Fak.', 'sari', 280, [24, 120, 360, 850, 1025, 1200]),
  { type: 'gotojail', name: 'Kopya Çekerken Yakalandın!', short: 'Kopya!' },
  P('Elektrik-Elektronik Fakültesi', 'Elektrik-Elektronik', 'yesil', 300, [26, 130, 390, 900, 1100, 1275]),
  P('Gemi İnşaatı ve Denizcilik Fakültesi', 'Gemi İnşaatı', 'yesil', 300, [26, 130, 390, 900, 1100, 1275]),
  { type: 'chest', name: 'Kampüs Dedikodusu', short: 'Dedikodu' },
  P('Mimarlık Fakültesi', 'Mimarlık Fak.', 'yesil', 320, [28, 150, 450, 1000, 1200, 1400]),
  T('Beşiktaş İskelesi', 'İskele'),
  { type: 'chance', name: 'Rektörlük Duyurusu', short: 'Duyuru' },
  P('Yıldız Teknopark', 'Teknopark', 'lacivert', 350, [35, 175, 500, 1100, 1300, 1500]),
  { type: 'tax', name: 'Bütünleme Ücreti', short: 'Bütünleme', amount: 100 },
  P('Tarihi Yıldız Kampüsü', 'Yıldız Kampüsü', 'lacivert', 400, [50, 200, 600, 1400, 1700, 2000]),
];
BOARD.forEach((sq, i) => { sq.i = i; });

// Kart türleri:
//  money{amount}  moveTo{target}  back{n}  nearest{target:'transit'}  jail  jailCard
//  payEach{amount}  collectEach{amount}  repairs{house, hotel}
const CHANCE = [ // Rektörlük Duyurusu
  { text: 'Kayıt yenileme haftası! Başlangıca ilerle.', kind: 'moveTo', target: 0 },
  { text: 'Tarihi Yıldız Kampüsü\'nde törene davetlisin. Oraya ilerle.', kind: 'moveTo', target: 39 },
  { text: 'Yemekhanede pilav günü! Yemekhane\'ye ilerle.', kind: 'moveTo', target: 16 },
  { text: 'Fen-Edebiyat\'ta seçmeli ders kaydı. Oraya ilerle.', kind: 'moveTo', target: 21 },
  { text: 'Derse geç kaldın, en yakın ulaşım noktasına koş.', kind: 'nearest', target: 'transit' },
  { text: 'Unuttuğun öğrenci kartı için 3 kare geri dön.', kind: 'back', n: 3 },
  { text: 'Kopya şüphesi! Doğrudan Disiplin Kurulu\'na git, başlangıçtan geçme.', kind: 'jail' },
  { text: 'Disiplin affı çıktı. Bu kartı saklayabilirsin.', kind: 'jailCard' },
  { text: 'Bursun hesabına yattı: 150₺ al.', kind: 'money', amount: 150 },
  { text: 'Kütüphane kitabını geç teslim ettin: 15₺ ceza.', kind: 'money', amount: -15 },
  { text: 'Kulüp başkanı seçildin, herkese çay ısmarla: her oyuncuya 50₺ öde.', kind: 'payEach', amount: 50 },
  { text: 'Binalarına deprem güçlendirmesi: ev başı 25₺, otel başı 100₺.', kind: 'repairs', house: 25, hotel: 100 },
  { text: 'Proje yarışmasında derece yaptın: 100₺ ödül.', kind: 'money', amount: 100 },
];

const CHEST = [ // Kampüs Dedikodusu
  { text: 'Hocan bir not hatasını düzeltti. Başlangıca ilerle.', kind: 'moveTo', target: 0 },
  { text: 'Erasmus hibesi onaylandı: 200₺ al.', kind: 'money', amount: 200 },
  { text: 'Doğum günün! Her oyuncu sana 10₺ verir.', kind: 'collectEach', amount: 10 },
  { text: 'Sağlık merkezinde muayene: 50₺ öde.', kind: 'money', amount: -50 },
  { text: 'Eski ders kitaplarını sattın: 45₺ al.', kind: 'money', amount: 45 },
  { text: 'Disiplin affı çıktı. Bu kartı saklayabilirsin.', kind: 'jailCard' },
  { text: 'Projeyi birinden kopyaladığın anlaşıldı. Disiplin Kurulu\'na git.', kind: 'jail' },
  { text: 'Yaz stajı maaşın yattı: 100₺ al.', kind: 'money', amount: 100 },
  { text: 'Bitirme projesi için 3D baskı: 100₺ öde.', kind: 'money', amount: -100 },
  { text: 'Ders kaydında hata, ek harç: 50₺ öde.', kind: 'money', amount: -50 },
  { text: 'Ev arkadaşın sonunda borcunu ödedi: 25₺ al.', kind: 'money', amount: 25 },
  { text: 'Bahar şenliği bileti: 20₺ öde.', kind: 'money', amount: -20 },
  { text: 'Binalarına bakım: ev başı 40₺, otel başı 115₺.', kind: 'repairs', house: 40, hotel: 115 },
];

const isOwnable = sq => sq.type === 'property' || sq.type === 'transit' || sq.type === 'utility';

if (BOARD.length !== 40) throw new Error('Tahta 40 kare olmalı');

module.exports = { BOARD, GROUPS, CHANCE, CHEST, isOwnable };
