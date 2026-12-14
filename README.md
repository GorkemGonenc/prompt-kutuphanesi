# Prompt Kütüphanesi

Değişkenli yapay zeka promptlarını kaydedin, otomatik oluşan formla doldurun ve tek tıkla kopyalayın.

**Canlı sürüm:** [prompt-kutuphanesi.vercel.app](https://prompt-kutuphanesi.vercel.app) · [![CI](https://github.com/GorkemGonenc/prompt-kutuphanesi/actions/workflows/ci.yml/badge.svg)](https://github.com/GorkemGonenc/prompt-kutuphanesi/actions/workflows/ci.yml)

![Doldur ve kopyala ekranı](docs/ekran-doldur.png)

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
- "Bu uygulamayı yaparken kullandığım promptlar" örnek paketi
- Mobil uyumlu, klavyeyle kullanılabilir arayüz

## Kurulum

Node.js 24 LTS (en az 22.22) gerekir.

```bash
git clone https://github.com/GorkemGonenc/prompt-kutuphanesi.git
cd prompt-kutuphanesi
npm ci
npm run dev        # http://localhost:5173
npm run check      # lint + güvenlik taraması + testler + build
```

## Kullanılan teknolojiler

React 19 · Vite 8 · TypeScript 7 · Tailwind CSS 4 · React Router 8 · Zustand 5 · Zod 4 · Vitest 5 + Testing Library · oxlint · GitHub Actions · Vercel

## Mimari ve güvenlik

- **Ayrıştırıcı** (`src/lib/template.ts`) DOM'a dokunmayan saf bir fonksiyon; 24 birim testiyle korunuyor.
- **Tek depolama modülü** (`src/lib/storage.ts`): sürümlü zarf, migration zinciri, Zod doğrulaması, kota hatası yönetimi. Okunamayan veri silinmez, ayrı bir anahtara yedeklenir.
- **Ham HTML yok:** kullanıcı metni her zaman düz metin olarak basılır; yasaklı kalıplar CI'da taranır.
- **HTTP güvenlik başlıkları** (`vercel.json`): zorunlu CSP (`script-src 'self'`, satır içi betik ve `eval` yok), `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`. CSP önce Report-Only modunda yayına alındı, konsol temizlendikten sonra zorunlu moda geçildi.
- **Tedarik zinciri:** az bağımlılık, kilit dosyası, `npm ci`, 7 günlük sürüm bekleme süresi (`.npmrc`), SHA ile sabitlenmiş CI action'ları.

## Yapay zekayı nasıl kullandım

Geliştirmede Claude kullandım: planlama ve araştırma Claude Projects'te; kodlama, test, GitHub'a yükleme ve Vercel yayını Claude'un bulut çalışma alanında (terminal + tarayıcı) yapıldı. Kurallar repodaki `CLAUDE.md` dosyasında. Ayrıntılı günlük: [`docs/ai-log.md`](docs/ai-log.md).

| Aşama | Ne için | Ne yanlış çıktı, nasıl doğruladım |
|---|---|---|
| Fikir ve planlama | Proje seçenekleri, ekranlar, veri modeli | Beş aday karşılaştırıldı; seçim yönerge maddelerine göre kontrol edildi |
| Değişken sözdizimi | Benzer araçların incelenmesi | `{{…}}` sektörde yaygın; kendi sade kurallarımı belirledim |
| Ayrıştırıcı ve testler | Saf fonksiyon + sınır durumu testleri | Testler önce yazıldı, ayrıştırıcı bunlara göre düzeltildi |
| Bileşenler | Tailwind ile ekranlar | Tailwind 4'te `@apply` hatası çıktı, `@utility` ile çözüldü |
| Hata ayıklama | TypeScript ve lint uyarıları | Her değişiklikten sonra `npm run check` |
| Yayın ve güvenlik | GitHub, Vercel, CSP | Canlı sitede Report-Only CSP, Zod'un `new Function` denemesini yakaladı; `z.config({ jitless: true })` ile giderildi, sonra CSP zorunlu yapıldı |
| Dokümantasyon | README ve bu tablo | Günlükten derlendi, elle gözden geçirildi |
