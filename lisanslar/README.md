# Başkalarına ait parçalar

TeXgâh, AGPL-3.0 lisanslı SwiftLaTeX motorunu kullandığı için bütünüyle AGPL-3.0 ile dağıtılır (`LICENSE`).
Aşağıdaki parçaların telifi kendi sahiplerine aittir.

| Parça | Dosya | Lisans | Kaynak |
|---|---|---|---|
| SwiftLaTeX pdfTeX motoru | `tex/pdftex.wasm`, `tex/pdftex-worker.js` | AGPL-3.0 | https://github.com/SwiftLaTeX/SwiftLaTeX/tree/v20022022 |
| PDF.js 3.11.174 | `pdf/` | Apache-2.0 | https://github.com/mozilla/pdf.js |
| TeX Live 2023 paketleri | `tex/temel.json`, `tex/paketler.json`, `tex/cizim.json`, `tex/sunum.json`, `tex/bicim.json`, `tex/sablon-paket.json`, `tex/kaynakca.json` | Pakete göre değişir, çoğu LPPL | https://ctan.org |
| Latin Modern, AMS, CM-Super, Lato, Raleway, Cochineal, Font Awesome ve diğer yazı tipleri | `tex/yazitipi*.json`, `tex/sablon-yazi*.json` | Yazı tipine göre değişir (GUST, OFL, GPL) | https://ctan.org |

`tex/pdftex-worker.js` değiştirildi: ağdan dosya indiren bölüm çıkarıldı, dosyalar bellekteki paketlerden okunuyor.
Paket dosyalarının içindeki telif ve lisans notları korunmuştur.
