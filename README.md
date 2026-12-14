# Prompt Kütüphanesi

Değişkenli yapay zeka promptlarını kaydedin, otomatik oluşan formla doldurun ve tek tıkla kopyalayın.

**Canlı sürüm:** [prompt-kutuphanesi.vercel.app](https://prompt-kutuphanesi.vercel.app) · [![CI](https://github.com/GorkemGonenc/prompt-kutuphanesi/actions/workflows/ci.yml/badge.svg)](https://github.com/GorkemGonenc/prompt-kutuphanesi/actions/workflows/ci.yml)

![Demo: yeni prompt yazılırken değişkenler sağ panelde form alanı olarak beliriyor; kaydedilen prompt formla doldurulup panoya kopyalanıyor](docs/demo.gif)

## Ne yapar?

Bir promptun değişen kısımlarını süslü parantezle işaretlersiniz. Uygulama bunları okuyup bir form üretir; doldurdukça sonuç canlı güncellenir.

```
{{alıcı}} kişisine {{konu}} hakkında {{ton:resmi|samimi}} bir e-posta yaz.
En fazla {{uzunluk=120}} kelime olsun.

{{bağlam:uzun}}
```

| Yazım | Formda |
|---|---|
| `{{konu}}` | Kısa metin alanı |
| `{{dil=Türkçe}}` | Varsayılan değerli alan |
| `{{kod:uzun}}` | Çok satırlı alan |
| `{{ton:resmi\|samimi}}` | Açılır liste (ilk seçenek varsayılan) |
| `\{{ … }}` | Değişken sayılmaz, olduğu gibi kalır |

Aynı değişken birden fazla yerde geçerse tek alan olarak sorulur. Hatalı yazımlar (kapanmayan parantez, tek seçenekli liste vb.) editörde uyarı olarak gösterilir.

**Özellikler**

- Prompt ekleme, düzenleme, silme; favoriler, etiketler ve renkli koleksiyonlar
- Başlık, metin ve etiketlerde Türkçe duyarlı arama; filtreler adres çubuğunda saklanır
- Doldur ve kopyala ekranı: canlı önizleme, boş alan uyarısı, kullanım sayacı; pano izni yoksa elle kopyalama yedeği
- JSON yedekleme: dışa aktarma, doğrulamalı içe aktarma (birleştir ya da değiştir)
- "Bu uygulamayı yaparken kullandığım promptlar" örnek paketi (ilk açılışta yüklenir)
- Mobil uyumlu, klavyeyle ve ekran okuyucuyla kullanılabilir arayüz

## Ekran görüntüleri

| Kütüphane | Editör |
|---|---|
| ![Kütüphane: koleksiyon ve etiket filtreleri, arama ve prompt listesi](docs/ekran-kutuphane.png) | ![Editör: prompt metni yazılırken algılanan form alanları, yazım kuralları ve önizleme](docs/ekran-editor.png) |
| **Doldur ve kopyala** | **Mobil** |
| ![Doldur ve kopyala: soldaki form doldukça sağdaki sonuç canlı güncelleniyor](docs/ekran-doldur.png) | <img src="docs/ekran-mobil.png" alt="Kütüphane ekranının telefondaki görünümü" width="260"> |

## Kurulum

Node.js 24 LTS (en az 22.22) gerekir.

```bash
git clone https://github.com/GorkemGonenc/prompt-kutuphanesi.git
cd prompt-kutuphanesi
npm ci
npm run dev        # http://localhost:5173
npm run check      # lint + güvenlik taraması + testler + build
```

Üretim derlemesi `npm run build` ile `dist/` klasörüne çıkar. Vercel, `main` dalına her push'ta otomatik yayınlar; SPA yönlendirmesi ve güvenlik başlıkları `vercel.json` içindedir.

## Kullanılan teknolojiler

React 19 · Vite 8 · TypeScript 7 · Tailwind CSS 4 · React Router 8 · Zustand 5 · Zod 4 · Vitest 5 + Testing Library · oxlint · GitHub Actions · Vercel

Veriler tarayıcının LocalStorage'ında tutulur; sunucu, hesap ya da dış API yoktur.

## Proje yapısı

```
src/
  lib/template.ts     {{değişken}} ayrıştırıcısı (saf fonksiyon, 24 birim testi)
  lib/schema.ts       Zod şemaları ve sınırlar
  lib/storage.ts      LocalStorage'a erişen tek modül (sürümlü, doğrulamalı)
  store/library.ts    Zustand deposu; her değişiklik tek commit() üzerinden
  pages/              Kütüphane, Editör, Doldur ve kopyala, Koleksiyonlar ve yedek
  components/         Önizleme ve ortak bileşenler
  data/samples.ts     Örnek paket
scripts/              Yasaklı kalıp taraması (CI'da çalışır)
docs/                 Ekran görüntüleri, demo ve yapay zeka günlüğü
CLAUDE.md             Yapay zeka asistanı için proje kuralları
```

## Mimari ve güvenlik

- **Ayrıştırıcı** (`src/lib/template.ts`) DOM'a dokunmayan saf bir fonksiyon; 24 birim testiyle korunuyor. Projede toplam 46 test var.
- **Tek depolama modülü** (`src/lib/storage.ts`): sürümlü zarf, migration zinciri, Zod doğrulaması, kota hatası yönetimi. Okunamayan veri silinmez, ayrı bir anahtara yedeklenir.
- **Ham HTML yok:** kullanıcı metni her zaman düz metin olarak basılır; yasaklı kalıplar (`innerHTML`, `eval`, odak göstergesini kapatan `outline-none` vb.) CI'da taranır.
- **HTTP güvenlik başlıkları** (`vercel.json`): zorunlu CSP (`script-src 'self'`, satır içi betik ve `eval` yok), `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`. CSP önce Report-Only modunda yayına alındı, konsol temizlendikten sonra zorunlu moda geçildi.
- **Tedarik zinciri:** az bağımlılık, kilit dosyası, `npm ci`, 7 günlük sürüm bekleme süresi (`.npmrc`), SHA ile sabitlenmiş CI action'ları.

## Performans ve erişilebilirlik

PageSpeed Insights, canlı site (14 Aralık 2026):

| | Performans | Erişilebilirlik | En iyi uygulamalar | SEO |
|---|---|---|---|---|
| Mobil | 100 | 100 | 100 | 100 |
| Masaüstü | 100 | 100 | 100 | 100 |

Dört ekranın her biri yerelde Lighthouse 13 ile ayrıca ölçüldü; hepsi mobil ve masaüstünde 100.

Otomatik puan erişilebilirliğin yalnızca bir kısmını ölçtüğü için ayrıca şunlar yapıldı:

- **axe-core** ile 12 ekran ve durum tarandı (boş/sonuçsuz liste, editör uyarıları, silme onayı, kopyalandı durumu, 404, mobil): WCAG 2.2 AA ihlali yok.
- **Klavyeyle uçtan uca akış** (kütüphane → yeni prompt → kaydet → doldur → kopyala) fare kullanmadan tamamlandı. Her odaklanan öğede görünür bir odak çerçevesi var: koyu mürekkep çizgi ve içinde sarı halka, her zeminde en az 3:1 kontrast.
- Sayfa değişince odak yeni sayfanın başlığına taşınır ve sekme başlığı ekrana göre değişir; "Kopyalandı" gibi durumlar ekran okuyucuya duyurulur.

## Yapay zekayı nasıl kullandım

Geliştirmede Claude kullandım: planlama ve araştırma Claude Projects'te; kodlama, test, GitHub'a yükleme ve Vercel yayını Claude'un bulut çalışma alanında (terminal + tarayıcı) yapıldı. Asistanın uyduğu kurallar repodaki `CLAUDE.md` dosyasında. Ayrıntılı günlük: [`docs/ai-log.md`](docs/ai-log.md).

Son olarak repo kendi bilgisayarımda VS Code'da Claude Code eklentisiyle açıldı. Eklenti `CLAUDE.md` kurallarını okudu ve `npm run check`'i çalıştırdı: lint temiz, yasaklı kalıp taraması ihlalsiz, 46/46 test geçti, build başarılı.

![VS Code'da Claude Code eklentisi: solda proje dosyaları, ortada CLAUDE.md, sağda eklentinin npm run check özeti (46/46 test geçti, build başarılı)](docs/ekran-ide.png)

| Aşama | Ne için | Ne yanlış çıktı, nasıl doğruladım |
|---|---|---|
| Fikir ve planlama | Proje seçenekleri, ekranlar, veri modeli | Beş aday karşılaştırıldı; seçim yönerge maddelerine göre kontrol edildi |
| Değişken sözdizimi | Benzer araçların incelenmesi | `{{…}}` sektörde yaygın; kendi sade kurallarımı belirledim |
| Ayrıştırıcı ve testler | Saf fonksiyon + sınır durumu testleri | Testler önce yazıldı, ayrıştırıcı bunlara göre düzeltildi |
| Bileşenler | Tailwind ile ekranlar | Tailwind 4'te `@apply` hatası çıktı, `@utility` ile çözüldü |
| Hata ayıklama | TypeScript ve lint uyarıları | Her değişiklikten sonra `npm run check` |
| Yayın ve güvenlik | GitHub, Vercel, CSP | Canlı sitede Report-Only CSP, Zod'un `new Function` denemesini yakaladı; `z.config({ jitless: true })` ile giderildi, sonra CSP zorunlu yapıldı |
| Kalite kontrolü | Lighthouse, axe-core, klavye testi | Lighthouse 100 verirken axe ve klavye testi gerçek sorunlar buldu: form alanlarında odak çerçevesi kapalıydı, sarı odak çizgisi beyazda okunmuyordu, sayfa geçişinde odak kayboluyordu. Düzeltildi ve test eklendi |
| Dokümantasyon | README, demo GIF, ekran görüntüleri | Görüntüler başsız Chrome ile üretildi; README günlükten derlendi ve elle gözden geçirildi |
| IDE doğrulaması | VS Code + Claude Code eklentisi | Eklenti `CLAUDE.md`'yi okuyup `npm run check`'i yerel makinede çalıştırdı; bulutta geçen kontroller yerelde de geçti (46/46) |

## Yönerge karşılaştırması

| Yönerge maddesi | Bu projede |
|---|---|
| Modern JS kütüphanesi veya çatısı | React 19, Vite 8 `react-ts` şablonuyla kuruldu |
| Veriler LocalStorage'da | `src/lib/storage.ts` (Zod doğrulamalı, sürümlü) |
| En az bir yapay zeka asistanı | Claude (ayrıntılar yukarıda ve `docs/ai-log.md`) |
| Yapay zeka eklentili IDE | VS Code + Claude Code eklentisi: repo yerelde açıldı, eklenti `CLAUDE.md`'yi okuyup `npm run check`'i çalıştırdı ([`docs/ekran-ide.png`](docs/ekran-ide.png)). Kodun çoğu Claude'un bulut çalışma alanında yazıldı |
| Tailwind CSS, Bootstrap 5 veya saf CSS | Tailwind CSS 4 |
| Fikir, ekranlar ve veri modeli yapay zekayla planlandı | `docs/ai-log.md` Oturum 1 ve 2–3 |
| Bileşen üretimi, hata ayıklama, stil önerisi | Yukarıdaki tablo ve günlükteki "yanlış çıkanlar" bölümleri |
| En az 1 ekran görüntüsü | 4 uygulama ekran görüntüsü + IDE ekran görüntüsü + demo GIF |
| README: açıklama, kurulum, teknolojiler, yapay zeka kullanımı | Bu dosya |
| Public GitHub deposu | [github.com/GorkemGonenc/prompt-kutuphanesi](https://github.com/GorkemGonenc/prompt-kutuphanesi) |
| Netlify, Vercel veya benzerinde canlı yayın | [prompt-kutuphanesi.vercel.app](https://prompt-kutuphanesi.vercel.app) |
