<img src="ikon/texgah.svg" width="72" alt="TeXgâh logosu">

# TeXgâh

TeX + tezgâh: tarayıcıda çalışan Türkçe LaTeX editörü. Belge kendi cihazında derlenir. Kendi gizli GitHub depona yedeklemeyi açmadıkça metin hiçbir sunucuya gönderilmez. Hesap ve kurulum gerekmez.

## Özellikler

- pdfTeX, WebAssembly ile tarayıcının içinde çalışır
- Yan yana kod ve PDF, telefonda sekmeli görünüm
- Projeler, proje klasörleri, renkli etiketler, toplu işlemler, belge taslağı, sürüm geçmişi, çöp kutusu
- 10 Türkçe şablon: sunum, envanter, makale, rapor, deney raporu, ödev, dilekçe, özgeçmiş ve diğerleri
- Proje içinde klasör açma, dosya taşıma, iç içe klasörler
- Kendi şablonlarını özel GitHub deposundan okuma
- `beamer` ile sunum
- Tablo düzenleyici: hücrelere yazma, Excel'den yapıştırma, var olan tabloyu düzenleme
- Açık ve koyu görünüm
- Overleaf'ten inen zip'leri tek tek veya topluca açma
- Üstü çizili, vurgulu, renkli yazı ve diğer biçimler için düğmeler
- Telefona veya bilgisayara uygulama gibi kurma, internetsiz çalışma
- Komut, etiket, kaynak ve dosya adı tamamlama
- Türkçe hata açıklamaları ve tek dokunuşla hatalı satıra gitme
- `.tex` ve `.zip` yükleme, sürükleyip bırakma, tüm projeleri yedekleme
- PDF'te çift tıklanan yazının koddaki yerini bulma

## Kullanım

**Web'de:** GitHub'da *Settings > Pages* bölümünde *Deploy from a branch*, sonra `main` ve `/ (root)` seçilirse sayfa kendi adresinde açılır.

**Kendi bilgisayarında:**

```sh
git clone https://github.com/pisanzapra/texgah
cd texgah
python3 -m http.server 8000
```

Tarayıcıda `http://localhost:8000` adresini aç. `index.html` dosyasına çift tıklamak yetmez, tarayıcı veri dosyalarını okumaz.

**İnternetsiz, çift tıklamalı sürüm:** `python3 araclar/yerel-paket.py` komutu `dist/TeXgah.zip` dosyasını üretir.

## Kendi şablonların

Bu depoda yalnızca genel şablonlar durur. Kişisel şablonlar ayrı ve **özel** bir GitHub deposunda (ör. `texgah-veri`) tutulur, uygulama onları senin erişim anahtarınla okur. Anahtar yalnızca o cihazda saklanır, herkese açık depoya bağlanılmaz.

1. GitHub'da *Settings > Developer settings > Fine-grained tokens* bölümünde yalnızca o depoya erişen, *Contents: Read and write* izinli bir anahtar oluştur. Yalnızca şablonları okuyacaksan *Read-only* yeter, o durumda proje yedeğini kapat.
2. TeXgâh'ta *Kendi şablonlarım* düğmesine bas, kullanıcı adını, depoyu ve anahtarı yaz.

Depoda `sablonlar.json` (`id`, `ad`, `grup`, `aciklama`, `dosya`, `zip`, `surum` alanlı liste), `sablonlar/*.zip` ve `onizleme.zip` (`<id>.png`) bulunur. `zip` yerine `belge` alanı olan kayıtlar (Word, PDF) proje açmaz, olduğu gibi iner.

## Projelerin yedeği

Bağlandıktan sonra projeler aynı özel depoya kendiliğinden yedeklenir (`projeler/<kimlik>/`). Değişen her proje ayrı bir commit olur, eski hâller depo geçmişinde kalır. Başka cihazda değişmiş bir projenin üstüne sorulmadan yazılmaz. *Yedekten al* düğmesi projeleri yeni bir cihaza getirir. Cihazdan silinen projenin yedeği silinmez.

## Bilinmesi gerekenler

- Projeler tarayıcının IndexedDB alanında durur. Tarayıcı verileri silinirse projeler de gider, "Hepsini zip indir" ile zip alın.
- İlk derlemede en çok 25 MB iner, sonra cihazda saklanır. Tam internetsiz kullanım için Ayarlar'dan her şeyi indirin.
- Yaygın paketler vardır, hepsi yoktur. XeLaTeX ve LuaLaTeX desteklenmez. `biblatex` yalnızca `backend=bibtex` seçeneğiyle çalışır.
- `babel` Türkçe ile kullanılırken `\usepackage[turkish,shorthands=off]{babel}` yazın, yoksa `=` işareti bozulur.

## Dosyalar

| Yer | İçerik |
|---|---|
| `index.html` | Arayüz ve stiller |
| `uygulama.js` | Uygulama kodu |
| `sablon.json`, `onizleme/` | Şablonlar ve küçük resimleri |
| `tex/` | Derleyici, paketler ve yazı tipleri |
| `pdf/` | PDF.js |
| `sw.js`, `uygulama.webmanifest`, `ikon/` | Uygulama gibi kurma ve internetsiz açılma |
| `araclar/` | Yerel sürümü üreten betik |

## Lisans

AGPL-3.0, çünkü derleyici motoru (SwiftLaTeX) bu lisansla dağıtılıyor. Diğer parçalar: [lisanslar/README.md](lisanslar/README.md).

Bağımsız bir projedir, Overleaf ile ilgisi yoktur.
