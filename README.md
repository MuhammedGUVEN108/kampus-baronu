# Kampüs Baronu · YTÜ

Yıldız Teknik Üniversitesi öğrencileri için tarayıcıda, arkadaş gruplarıyla oynanan
çok oyunculu emlak ticareti oyunu. Kayıt yok: biri oda kurar, linki paylaşır, 2–6 kişi oynar.

## Özellikler

- Oda kodu / davet linki ile katılım, lobi, kurucu oyunu başlatır
- Zar, çift atınca tekrar, 3 çiftte disiplin, Disiplin Kurulu (hapis) kuralları
- Mülk satın alma, kira, renk seti ×2, ulaşım ve hizmet kiraları
- Ev/otel kurma (eşit dağıtım kuralı), bina satma, ipotek / ipotek kaldırma
- İki deste kart: **Rektörlük Duyurusu** ve **Kampüs Dedikodusu**
- Oyuncular arası takas (mülk + para), iflas (varlıklar alacaklıya), kazanan ekranı
- Sohbet, olay günlüğü, telefon uyumlu arayüz
- Sayfa yenilense ya da bağlantı kopsa aynı koltuğa geri dönme
- Kurucu bağlantısını kaybederse 60 sn sonra yetki devri; kurucu oyuncu çıkarabilir
- **Hileye kapalı:** tüm kurallar sunucuda doğrulanır, istemci sadece istek gönderir

## Yerelleştirme

Kare adları, fiyatlar, kiralar ve kart metinleri tek dosyada: [`server/board.js`](server/board.js).
40 kare ve köşe kareleri (0, 10, 20, 30) sabit kalmalı; gerisini istediğin gibi değiştir.

## Yerelde çalıştırma

```bash
npm install
npm start          # http://localhost:3000
npm test           # kural testleri + 300 bot oyunu + 120 eşzamanlı istemci testi
```

Aynı bilgisayarda iki oyuncu denemek için bir pencereyi normal, diğerini gizli sekmede aç.

## Tarayıcıda botlarla oyna

`npm run preview` komutuyla statik derlemeyi oluştur ve `http://localhost:3000`
adresinde önizle. **Botlarla oyna** düğmesi 1–5 botla
tek kişilik masa kurar. Sayfa yenilendiğinde oyun aynı tarayıcıda devam eder.

Arkadaşlarınla oda kodu üzerinden oynamak için Node.js sunucusunu kullan.

## Test modu (tek başına her özelliği deneme)

```bash
npm run test-modu   # http://localhost:3000 — giriş ekranında "Test masası kur" çıkar
```

- Sen + 1–5 hayali oyuncuyla masa kurulur, oyun hemen başlar.
- **Kontrol:** sıra kimdeyse onu sen oynatırsın / sen tek oyuncusun, diğerleri bot / koltuğu elle seçersin
  (bir oyuncunun kartına tıklamak o koltuğa geçirir).
- **Test paneli:** sonraki zarı ayarla, piyonu ışınla, bakiye ayarla, tapu/set/ev/otel/ipotek ata,
  istediğin kartı oynat, disipline gönder, af kartı ver, turu sıfırla, hazır senaryolar.

Test modu yalnızca `--test` bayrağı (ya da `KB_TEST_MODE=1`) ile açılır. Yayındaki sunucuyu
**asla** bu bayrakla başlatma; normal sunucu test masası ve test komutlarını reddeder (testlerle doğrulanır).

## Ücretsiz yayına alma (önerilen: Render)

100+ eşzamanlı oyuncu bu sunucu için hafif bir yük (her oda birkaç KB bellek; testte 120 istemci
yarım saniyede bağlandı). Render'ın ücretsiz planı WebSocket destekler ve yeterli.

1. Bu klasörü GitHub'a yükle (özel depo olabilir).
2. [render.com](https://render.com) → GitHub ile giriş → **New → Blueprint** → depoyu seç.
   `render.yaml` her şeyi ayarlar (Frankfurt bölgesi, ücretsiz plan). Kredi kartı istemez.
3. Birkaç dakika sonra `https://kampus-baronu.onrender.com` gibi bir adresin olur.

**Bilinmesi gerekenler (ücretsiz plan):**
- 15 dk kimse girmezse sunucu uyur; ilk giren ~30–60 sn bekler. Önlemek için
  [UptimeRobot](https://uptimerobot.com) (ücretsiz) ile `https://ADRESIN/health` adresini 5 dakikada
  bir yoklat. Tek servis ayda ~744 saat çalışır, ücretsiz 750 saat kotasına sığar.
- Oyunlar bellekte tutulur: yeni sürüm yüklediğinde (deploy) süren oyunlar silinir.
  Güncellemeleri kimsenin oynamadığı saatlerde yap.

Alternatifler: Koyeb ve Fly.io da Node + WebSocket çalıştırır; kod değişmeden taşınır
(`PORT` ortam değişkenini okur).

## Yasal not

"Monopoly" Hasbro'nun tescilli markasıdır; bu yüzden oyunun adı, görselleri ve kart metinleri
özgündür. YTÜ adını/logosunu resmî bir ürün gibi kullanmadan önce üniversiteden izin almak iyi olur.

## Yapı

```
server/board.js   tahta, gruplar, kartlar (yerelleştirme)
server/game.js    oyun motoru (saf mantık, test edilebilir)
server/index.js   HTTP + Socket.IO sunucusu, odalar, yeniden bağlanma
public/           istemci (framework yok: HTML + CSS + JS)
test/             node:test testleri
```
