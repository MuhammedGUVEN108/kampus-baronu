# Kampüs referansları — Kampüs Baronu tahtası

Bu klasör, `server/board.js` içindeki karelerin gerçek YTÜ karşılıklarına ait
**kaynak bağlantılarını** ve 3B modellerin (`public/campus.mjs`) neye dayandığını tutar.
Tahta düzeni (40 kare, fiyatlar, kurallar) bu çalışmada **değiştirilmedi**.

Son güncelleme: 2026-12-07 · Durum: **araştırma taslağı — görsel doğrulama yapılamadı**

## Bu taslağı okumadan önce: doğrulama durumu

- Bu oturumda ağ erişimi (curl, PowerShell, tarayıcı) izne takıldı. **Hiçbir fotoğraf, PDF sayfası
  veya video karesi bizzat açılıp incelenemedi.** Elde olan yalnızca (a) kullanıcının/Codex'in
  verdiği kaynak listesi ve kısa tarifleri, (b) web arama motorunun metin özetleridir.
- Bu nedenle tablodaki hiçbir cephe ayrıntısı "doğrulandı" sayılmamalıdır.
- Klasöre **fotoğraf kopyalanmadı**: hem indirilemedi hem de lisans durumu görülemedi.
  Kaynaklar yalnızca bağlantı olarak verildi. (Wikimedia Commons dosyaları genelde CC lisanslıdır;
  lisans dosya sayfasında teyit edildikten sonra atıfla `fotograflar/` altına konabilir.)
- PDF kaynaklarının boyutu ölçülemedi; indirme öncesinde 100 MB sınırı ayrıca kontrol edilmeli.

### Görsel kalitesi etiketleri

| Etiket | Anlamı |
|---|---|
| **fotoğraf (doğrulandı)** | Fotoğraf bizzat incelendi. *Şimdilik yalnız Çukursaray (39), `fotograflar/cukursaray.jpg`.* |
| **fotoğraf-bağlantısı (açılamadı)** | Kaynakta fotoğraf olduğu belirtiliyor, bu oturumda açılamadı. |
| **harita** | Yalnızca konum/harita bilgisi. |
| **metin** | Yalnızca yazılı kaynak (haber, ilan, makale özeti). |
| **doğrulanmadı** | Yapının yeri ya da kimliği bile kanıtlanmadı. |
| **temsili** | Oyun modeli kaynaktan değil, genel tipolojiden üretildi. |

Cephe notlarında kaynak türü parantezle belirtilir: *(Codex tarifi)* = kullanıcının ilettiği özet,
*(arama özeti)* = arama motorunun metin özeti; ikisi de bu oturumda birincil kaynaktan okunmadı.

## Ana kaynaklar (tüm kayıtlar için)

- YTÜ kampüsler: https://www.yildiz.edu.tr/kampusler
- Wikimedia Commons, Davutpaşa Kampüsü kategorisi: https://commons.wikimedia.org/wiki/Category:Davutpa%C5%9Fa_Campus_of_Y%C4%B1ld%C4%B1z_Technical_University
- TET oryantasyon 2026-27 (kampüs haritası, s. 38): https://tet.yildiz.edu.tr/sites/tet.yildiz.edu.tr/files/tet_oryantasyon_guz-2026-2027.pdf#page=38
- Kampüs turu videosu: https://www.youtube.com/watch?v=hyNVUK8uIbM — işaretli anlar (Codex): 06:06 İnşaat/Sanat, 13:24 FSM, 18:48 Taş Bina, 20:37 Büyük Ev, 21:19 yemek, 25:55 İİBF ve B Kapısı
- İkinci kampüs videosu: https://www.youtube.com/watch?v=3q8Cyuv9Dpw
- KABEV YTÜ dosyası (fotoğraf dizini, s. 44 EEF): https://www.kabev.org/wp-content/uploads/2024/05/YTU-CSYP.pdf#page=44
- KABEV genel sunum (s. 52): https://www.kabev.org/wp-content/uploads/2025/04/KABEV_17042025_Genel-sunum.pdf#page=52
- Davutpaşa Kışlası (genel tarih; 1826–1832, Krikor Balyan; 1999'da YTÜ'ye devir — arama özeti): https://en.wikipedia.org/wiki/Davutpa%C5%9Fa_Barracks

Videolar yalnızca inceleme içindir; kare/asset kopyalanmaz.

## Renkli mülkler (22)

| Kare | Oyundaki ad | Kampüs | Kaynak | Görsel kalitesi | Cephe / not | Oyun modeli |
|---:|---|---|---|---|---|---|
| 1 | FSM Yurdu | Davutpaşa (video) | [kampüs videosu 13:24](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=804s) | fotoğraf-bağlantısı (açılamadı) | Bilgi yok. | temsili (`dorm`) |
| 3 | Gülbahar Hatun Yurdu | KYK yurdu; YTÜ ile ilişkisi haberde | [Evrensel haberi](https://www.evrensel.net/haber/502136/ytudeki-kyk-yurtlarinda-kalan-ogrenciler-ne-dirimizin-ne-olumuzun-gozlerinde-degeri-var) | metin | Kampüs içi mi dışı mı doğrulanmadı. | temsili (`dorm`) |
| 6 | Mimarlık Fakültesi | Yıldız (Beşiktaş) — eski kampüs; taşınma tartışmaları var | [Mimarlık broşürü s. 1](https://iletisim.yildiz.edu.tr/brosur/M%C4%B0MARLIK%20FAK%C3%9CLTES%C4%B0.pdf#page=1) | fotoğraf-bağlantısı (açılamadı) | Güncel adres doğrulanmadı; [sol.org.tr haberi](https://haber.sol.org.tr/toplum/erdogan-istedi-yildiz-teknik-universitesi-rektorlugu-ve-cukursaray-tasiniyor-195693) Beşiktaş'tan taşınma planı aktarıyor (tarihsiz, arama özeti). | temsili (`artFaculty`) |
| 8 | Sanat ve Tasarım Fakültesi | Davutpaşa | [video 06:06](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=366s); [Evrensel, Ekim 2026](https://www.evrensel.net/haber/6005355/ytu-de-yeni-donem-sorunlarla-basladi) | fotoğraf-bağlantısı (açılamadı) | **Eski adres:** Taş Bina. **Yeni adres:** İnşaat Fakültesi binası (Evrensel, arama özeti; haber okunmadı). | temsili (`artFaculty`) |
| 9 | İİBF | Davutpaşa | [video 25:55](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=1555s) | fotoğraf-bağlantısı (açılamadı) | B Kapısı'na yakın gösteriliyor (Codex tarifi). | temsili (`faculty`) |
| 11 | 21co | Davutpaşa, Yemekhane içi (öğrenci paylaşımı, ikincil kaynak) | [Öğrenci paylaşımı (Reddit)](https://www.reddit.com/r/ytu/comments/1ef19sl/kamp%C3%BCs%C3%BCn_i%C3%A7indeki_sosyal_mekanlar/) — [FOTOGRAF-ATIFLARI.md](FOTOGRAF-ATIFLARI.md) | metin | Öğrenciler yeri yemekhane içinde tarif ediyor; yalnız varlık için ikincil kanıt. Cephe veya bardak baskısı için referans **değil**; cephe uydurulmadı. **Eski/yeni adres:** kanıt yok. | temsili (`cafe21co`) |
| 13 | Büyük Ev | Davutpaşa (video) | [video 20:37](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=1237s) | fotoğraf-bağlantısı (açılamadı) | Bilgi yok. | temsili (`bigHouse`) |
| 14 | Hokka | Davutpaşa (varlık kaydı) | [LinkedIn paylaşımı](https://tr.linkedin.com/posts/egemen-g%C3%B6ktan-3b3845316_y%C4%B1ld%C4%B1z-teknik-%C3%BCniversitesi-davutpa%C5%9Fa-kamp%C3%BCs%C3%BCm%C3%BCzdeki-activity-7414336311047880704-PGZb) | doğrulanmadı | Varlığı belirtiliyor, **cephe belirsiz** (Codex tarifi). **Eski adres:** kanıt yok. **Yeni adres:** kanıt yok. | temsili (`hokka`) |
| 16 | Yemekhane | Davutpaşa | [KABEV sunum s. 52](https://www.kabev.org/wp-content/uploads/2025/04/KABEV_17042025_Genel-sunum.pdf#page=52); [video 21:19](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=1279s) | fotoğraf-bağlantısı (açılamadı) | Dikdörtgen kütle, **kırmızı cephe, koyu kırmızı çatı** (Codex tarifi). | **tarife dayalı** (`dining`, 2026-12-07) — görsel doğrulanmadı |
| 18 | Kulüpler Vadisi | Davutpaşa (YTÜ kampüs haritası) | [TET oryantasyon 2026-27, harita s. 38](https://tet.yildiz.edu.tr/sites/tet.yildiz.edu.tr/files/tet_oryantasyon_guz-2026-2027.pdf#page=38) — [FOTOGRAF-ATIFLARI.md](FOTOGRAF-ATIFLARI.md) | harita | Ad ve konum YTÜ haritasında işaretli. Cephe ve sokak donatıları için fotoğraf yok, aranmalı. | temsili (`clubs`) |
| 19 | Festival Alanı | doğrulanmadı | — | doğrulanmadı | Oyun kavramı (Bahar Şenliği alanı); konum yok. | temsili (`festival`) |
| 21 | Merkez Kütüphane (2024 yapısı) | Davutpaşa | [TEB Mimarlık (müellif)](https://tebmimarlik.com/yildiz-kutuphane); [mimarizm proje galerisi](https://www.mimarizm.com/mimari-projeler/egitim/yildiz-teknik-universitesi-merkez-kutuphane-binasi_137919); [BirGün haberi](https://www.birgun.net/haber/ytude-9-ay-once-acilan-kutuphanede-calisma-masalarinin-uzerine-tavan-parcalari-dustu-580912) | metin (müellif tarifi; fotoğraflar açılmadı) | TEB Mimarlık 2024: **L planlı alçak cam ana kütle + kare planlı şeffaf özel hacim**, zemin altında **çökertilmiş avlu** üzerinden bağlı; **açık amfi**, çatıda **ışıklıklar**. Eski kütüphane binasıyla karıştırılmamalı. | **tarife dayalı** (`library`, 2026-12-07) — ölçüler oyun ölçeği |
| 23 | Tarihi Hamam | Davutpaşa | [YTÜ 2021 İdare Faaliyet Raporu s. 13](https://stg.yildiz.edu.tr/images/files/2021%20YILI%20YTU%20IDARE%20FAALIYET%20RAPORU-%2828_02_2022-%20INTERNET%20SAYFASI%29%281%29.pdf#page=13) | fotoğraf-bağlantısı (açılamadı) | Arama özetinde bağımsız teyit çıkmadı. Kampüste Davut Paşa Sarayı/Hünkâr Kasrı çalışmasında "Hamam" başlığı geçiyor ([FSM açık erişim](https://acikerisim.fsm.edu.tr/bitstreams/f52fa01e-c0b7-40a0-af0a-6b6cd1485bf0/download)). Kampüsteki **fil ahırı** ayrı bir yapıdır ([Hürriyet](https://www.hurriyet.com.tr/egitim/fil-ahiri-kantin-oluyor-42318875)); karıştırılmamalı. | temsili (`hamam`) — **güçlü kaynak, model bekliyor** |
| 24 | Kongre Merkezi | Davutpaşa — "2010 Avrupa Kültür Başkenti Kongre ve Kültür Merkezi" | [YTÜ Yapı İşleri 2019 s. 4](https://ypi.yildiz.edu.tr/sites/ypi.yildiz.edu.tr/images/images/2019yapiislerifaaliyetleri.pdf#page=4); [ihale ilanı (adres)](https://www.turkiyegazetesi.com.tr/resmi-ilan/yuksekogretim-kurumlari-yildiz-teknik-universitesi-yapi-isleri-ve-teknik-daire-baskanligi-442); [seramik pano makalesi](https://openaccess.iku.edu.tr/entities/publication/bef709d7-c003-4fc5-bedd-ff17ef1d0a07/full); [video (yalnız inceleme)](https://www.youtube.com/watch?v=_Q57nGKZ_3Y) | fotoğraf-bağlantısı (açılamadı) | Modernist yapı; tasarlanmış **seramik duvar panosu** var (makale özeti). Panonun yeri/ölçüsü bilinmiyor. | temsili (`congress`) — **güçlü kaynak, model bekliyor** |
| 26 | Elektrik-Elektronik Fakültesi | Davutpaşa | [KABEV YTÜ s. 44](https://www.kabev.org/wp-content/uploads/2024/05/YTU-CSYP.pdf#page=44); [Unay Mimarlık portfolyo](https://unaymimarlik.com.tr/portfolio/yildiz-teknik-universitesi-elektrik-elektronik-fakulte-binalari/) | fotoğraf-bağlantısı (açılamadı) | Önden cephe ve iki blok arasında **camlı bağlantı köprüsü** (Codex tarifi). KABEV enerji verimliliği kapsamındaki 11 binadan biri ([Birlik gazetesi](https://www.gazetebirlik.com/istanbul-haberleri/yildiz-teknik-universitesinde-paydas-katilim-toplantisi/154472), arama özeti). Unay–EEF bağı arama özetinde teyit edilmedi. | **tarife dayalı** (`eef`, 2026-12-07) — görsel doğrulanmadı |
| 27 | Makine Fakültesi | **belirsiz** | — | doğrulanmadı | 1992'de Mühendislik Fakültesi'nden ayrıldı (arama özeti). **Eski adres:** Beşiktaş (Yıldız) — [sol.org.tr](https://haber.sol.org.tr/toplum/erdogan-istedi-yildiz-teknik-universitesi-rektorlugu-ve-cukursaray-tasiniyor-195693) taşınma planından söz ediyor (tarihsiz, arama özeti). **Yeni adres:** kanıt yok; Davutpaşa'daki bloğu uydurulmadı. | temsili (`engineering`) |
| 29 | İnşaat Fakültesi | Davutpaşa | [KABEV sunum s. 52](https://www.kabev.org/wp-content/uploads/2025/04/KABEV_17042025_Genel-sunum.pdf#page=52); [KABEV YTÜ fotoğraf dizini](https://www.kabev.org/wp-content/uploads/2024/05/YTU-CSYP.pdf); [video 06:06](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=366s) | fotoğraf-bağlantısı (açılamadı) | **Çok bloklu, beyaz çatı, gri/kahverengi cephe** (Codex tarifi). Ekim 2026 haberine göre Sanat ve Tasarım da bu binaya taşındı (arama özeti). | **tarife dayalı** (`civil`, 2026-12-07) — görsel doğrulanmadı |
| 31 | Kimya-Metalurji Fakültesi | Davutpaşa (genel bilgi, teyitsiz) | [Archnet: KMF (1. etap)](https://www.archnet.org/sites/14798) | fotoğraf-bağlantısı (açılamadı) | Archnet kaydı var; içerik okunmadı. | temsili (`engineering`) |
| 32 | Gemi İnşaatı ve Denizcilik Fakültesi | **belirsiz — eski/yeni adres ayrılmadı** | [Yandex harita galerisi](https://yandex.com.tr/maps/org/ytu_gemi_insaati_ve_denizcilik_fakultesi/1170824814/gallery/) | harita + fotoğraf-bağlantısı (açılamadı) | 2009'da Makine Fakültesi'nden ayrıldı (arama özeti). **Eski adres:** Beşiktaş (Yıldız) — [sol.org.tr](https://haber.sol.org.tr/toplum/erdogan-istedi-yildiz-teknik-universitesi-rektorlugu-ve-cukursaray-tasiniyor-195693) "Gemi-Makina" taşınma planı (tarihsiz, arama özeti). **Yeni adres:** kanıt yok; Yandex kaydı açılamadı. | temsili (`engineering`) |
| 34 | Bilgisayar ve Bilişim Bilimleri Fakültesi | **belirsiz** | — | doğrulanmadı | Bir arama özeti bu adda bir YTÜ fakültesi bulamadı ve Bilgisayar Mühendisliği'ni EEF altında gösterdi (eski sayfa). **İki yönde de hüküm verilmedi**; güncel YTÜ fakülte listesiyle teyit edilmeli. **Eski adres:** kanıt yok. **Yeni adres:** kanıt yok. | temsili (`engineering`) |
| 37 | Yıldız Teknopark | Davutpaşa (genel bilgi, teyitsiz) | [Teknopark videosu](https://www.youtube.com/watch?v=6ZkWPnzWBHQ) | fotoğraf-bağlantısı (açılamadı) | Bilgi yok. Kare `board.js`'de "GEÇİCİ" işaretli. | temsili (`teknopark`) |
| 39 | Çukursaray | Yıldız (Beşiktaş), tarihi yapı | [yerel fotoğraf](fotograflar/cukursaray.jpg) (Commons, PD-self, 2007 — [atıf](FOTOGRAF-ATIFLARI.md)); [YTÜ arşivi s. 63](https://stg.yildiz.edu.tr/images/files/2016%20Y%C4%B1l%C4%B1%20YTU%20Idare%20Faaliyet%20Raporu%20%28REVIZE%29%281%29.pdf#page=63); [sol.org.tr haberi](https://haber.sol.org.tr/toplum/erdogan-istedi-yildiz-teknik-universitesi-rektorlugu-ve-cukursaray-tasiniyor-195693) | fotoğraf (doğrulandı, 2007) | İki kat **gül kurusu** sıva, ayrıntılı **beyaz korniş/pilaster**, **koyu çatı**; zeminde **tam yuvarlak kemerli**, üstte **basık kemerli dikey** pencereler. Fotoğraf 2007 tarihli; güncel hâl teyitsiz. | **fotoğrafa dayalı** (`cukursaray`, 2026-12-07) — pencere sayısı/oranlar oyun ölçeği |

## Ulaşım (4)

| Kare | Oyundaki ad | Kaynak | Görsel | Not |
|---:|---|---|---|---|
| 5 | M1A Metro Hattı | [Davutpaşa–YTÜ istasyonu](https://en.wikipedia.org/wiki/Davutpa%C5%9Fa%E2%80%93YT%C3%9C_station) | metin | İstasyon M1 hattında, Esenler'de, YTÜ girişine yakın (arama özeti). |
| 15 | Kampüs İçi Ring | [YTÜ ring servisi](https://welcome.yildiz.edu.tr/welcome-desk/life-on-campus/campus-ring-service/) | metin | Sayfa okunmadı. |
| 25 | M1B Metro Hattı | [Metro İstanbul M1B](https://metro.istanbul/Hatlarimiz/HatDetay?hat=M1B) | metin | **Gerçek coğrafya farkı:** Genel bilgiye göre M1 hattı Otogar'dan sonra ayrılır; Davutpaşa–YTÜ istasyonu M1A kolundadır, M1B ise Esenler üzerinden Kirazlı'ya gider ve kampüs kapısına doğrudan durmaz. Bu bilgi resmi sayfadan bu oturumda **okunmadı, doğrulanacak**. Oyunda M1B ayrı kare olarak **yerinde kalıyor** (oyun kurgusu). |
| 35 | 41AT Otobüs Hattı | [İETT 41AT](https://www.iett.istanbul/EnRouteDetail?hkod=41AT) | metin | Güzergâh okunmadı. |

## Hizmetler (2)

| Kare | Oyundaki ad | Kaynak | Görsel | Not |
|---:|---|---|---|---|
| 12 | Kampüs Wi-Fi | — | temsili | Oyun kavramı (anten direği). |
| 28 | Kampüs Enerji | [KABEV YTÜ](https://www.kabev.org/wp-content/uploads/2024/05/YTU-CSYP.pdf) | temsili | Yalnızca tematik bağ (KABEV enerji verimliliği programı). Kampüste güneş paneli alanı olup olmadığı bilinmiyor; model oyun kurgusu. |

## Kamusal alanlar ve kapılar

| Kare | Oyundaki ad | Gerçek karşılık | Kaynak | Görsel | Not |
|---:|---|---|---|---|---|
| 0 | Kayıt Yenileme (başlangıç) | Davutpaşa **A Kapısı** — eşleme oyun yorumu; Commons dosyasının hangi kapıyı gösterdiği teyitsiz | [Commons: kampüs kapısı](https://commons.wikimedia.org/wiki/File:Y%C4%B1ld%C4%B1z_Technical_University_Davutpa%C5%9Fa_campus_gate.jpg); [W-HS Erasmus raporu s. 3](https://www.w-hs.de/fileadmin/Oeffentlich/Dezernat-2-Studierendenservice/International-Office/Erasmus_/SMS/Erfahrungsberichte/Erfahrungsbericht_Yildiz_RumUE.pdf#page=3) | fotoğraf-bağlantısı (açılamadı) | Commons dosyası lisans teyidinden sonra atıfla eklenebilir. Model temsili (`gate`) — **güçlü kaynak, model bekliyor**. |
| — | (tahtada yok) | Davutpaşa **B Kapısı** | [video 25:55](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=1555s) | fotoğraf-bağlantısı (açılamadı) | İİBF yakınında (Codex tarifi). **Oyunda A/B tek "kapı" karesinde birleşik**; gerçekte ayrı girişlerdir. |
| 10 | Disiplin Kurulu | — | — | temsili | Oyun kavramı. |
| 20 | Orta Bahçe | Davutpaşa Orta Bahçe | [YTÜ haberi](https://www.yildiz.edu.tr/universite/haberler/yildizin-kalbi-davutpasa-orta-bahcede-atiyor) | fotoğraf-bağlantısı (açılamadı) | Model temsili (`garden`). |
| 30 | Kopya Çekerken Yakalandın! | — | — | temsili | Güvenlik kulübesi. |
| — | (tahtada yok) | Taş Bina | [video 18:48](https://www.youtube.com/watch?v=hyNVUK8uIbM&t=1128s) | fotoğraf-bağlantısı (açılamadı) | Sanat ve Tasarım'ın eski adresi. |
| — | (tahtada yok) | Davutpaşa Kışlası, Sancak Köşkü, fil ahırı | [Wikipedia](https://en.wikipedia.org/wiki/Davutpa%C5%9Fa_Barracks); [Hürriyet](https://www.hurriyet.com.tr/egitim/fil-ahiri-kantin-oluyor-42318875) | metin | Kampüsün tarihi yapıları; Tarihi Hamam ile karıştırılmamalı. |

## Oyuna eklenen modellerin durumu

| Model | Fonksiyon | Dayanak | Durum |
|---|---|---|---|
| Yemekhane (16) | `dining` | Codex tarifi: dikdörtgen, kırmızı cephe, koyu kırmızı çatı | Tarife göre yeniden yapıldı; eski tonoz kaldırıldı. **Görsel doğrulanmadı.** |
| İnşaat (29) | `civil` | Codex tarifi: çok bloklu, beyaz çatı, gri/kahverengi cephe | Üç blok + bağlantı. **Görsel doğrulanmadı.** |
| EEF (26) | `eef` | Codex tarifi: önden cephe, camlı bağlantı köprüsü | İki blok (sayı köprüden çıkarılan **tahmin**) + üst katta cam köprü. **Görsel doğrulanmadı.** |
| Kütüphane (21) | `library` | TEB Mimarlık 2024 tarifi | L cam kütle + kare şeffaf hacim, çökertilmiş avlu, amfi basamakları, ışıklıklar. Müellif fotoğrafları açılmadı. |
| Çukursaray (39) | `cukursaray` | `fotograflar/cukursaray.jpg` (2007) | Gül kurusu kütle, beyaz korniş/pilaster, gerçek mesh kemerli pencere sıraları, koyu kırma çatı. |
| Hamam, Kongre, A Kapısı | eski fonksiyonlar | Güçlü kaynak var ama açılamadı | **Bekliyor.** Hafızadan cephe uydurulmadı. |

Pencere ritmi, kat sayısı, Yemekhane çatı eğimi, EEF cephe rengi ve köprünün kat hizası kaynaktan
**ölçülmedi**; oyun ölçeğine göre seçildi. Doğrulama: `node --check public/campus.mjs` ve
`node --test test/` (10/10 geçti). Sahne testi yalnızca sahnenin hatasız kurulduğunu ve kadrajı
denetler; geometrinin gerçeğe benzerliğini **denetlemez**.
Görsel doğrulama yapılınca bu tablo ve modeller güncellenmeli.

## Sonraki adım (izin gerektirir)

1. Kaynak PDF'lerin boyutunu ölç (her biri 100 MB altında olmalı), işaretli sayfaları aç.
2. Commons dosyalarının lisansını oku; uygunsa `fotograflar/` altına atıf dosyasıyla koy.
3. Hamam, Kütüphane, Kongre ve A Kapısı'nı fotoğrafa bakarak modelle; bu README'deki "Bekliyor" ve "görsel doğrulanmadı" etiketlerini güncelle.
