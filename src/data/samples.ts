import type { LibraryData } from '../lib/schema'

/**
 * Örnek paket: "Bu uygulamayı yaparken kullandığım promptlar".
 * İlk açılışta ve Koleksiyonlar sayfasındaki düğmeyle yüklenir.
 * Kimlikler sabit olduğu için ikinci kez yüklemek kopya oluşturmaz.
 */
const T = '2026-12-14T00:00:00.000Z'

const base = { favorite: false, useCount: 0, createdAt: T, updatedAt: T, lastUsedAt: null }

export const SAMPLE_LIBRARY: LibraryData = {
  collections: [
    { id: 'ornek-proje', name: 'Bu projeyi yaparken', color: 'indigo', createdAt: T },
    { id: 'ornek-gunluk', name: 'Günlük işler', color: 'emerald', createdAt: T },
  ],
  prompts: [
    {
      ...base,
      id: 'ornek-planlama',
      title: 'Uygulama fikrini ekranlara ve veri modeline böl',
      description: 'Planlama aşamasında kullanılan prompt.',
      tags: ['planlama', 'react'],
      collectionId: 'ornek-proje',
      favorite: true,
      body: `Sen deneyimli bir {{rol=frontend mimarı}}sın.

{{uygulama fikri:uzun}}

Bu fikri {{çatı:React + Vite|Vue 3|Svelte}} ile, backend olmadan ve verileri LocalStorage'da tutarak yapacağım.
1. Çekirdek ekranları ve aralarındaki akışı listele.
2. TypeScript tipleriyle veri modelini öner.
3. Kapsam dışı bırakılması gerekenleri ayrıca belirt.
Cevabı {{dil=Türkçe}} ver.`,
    },
    {
      ...base,
      id: 'ornek-bilesen',
      title: 'Tailwind ile erişilebilir bileşen üret',
      description: 'Bileşen üretimi için.',
      tags: ['bileşen', 'tailwind', 'erişilebilirlik'],
      collectionId: 'ornek-proje',
      body: `React 19 ve Tailwind CSS 4 ile "{{bileşen adı}}" adında bir bileşen yaz.

Gereksinimler:
{{gereksinimler:uzun}}

Kurallar:
- Kullanıcı metnini asla ham HTML olarak basma; düz metin olarak göster.
- Klavye ile kullanılabilir olsun, form alanlarının etiketi olsun.
- Yalnızca projede kurulu paketleri kullan, yeni paket önerme.`,
    },
    {
      ...base,
      id: 'ornek-hata',
      title: 'Hata ayıklama: belirti → neden → düzeltme',
      description: 'Hata mesajını ve ilgili kodu verip kök nedeni buldurmak için.',
      tags: ['hata ayıklama'],
      collectionId: 'ornek-proje',
      favorite: true,
      body: `Aşağıdaki hatayı alıyorum.

Hata mesajı:
{{hata mesajı:uzun}}

İlgili kod:
{{kod:uzun}}

Beklenen davranış: {{beklenen}}
Önce olası kök nedenleri olasılık sırasına göre listele, sonra en olası neden için en küçük düzeltmeyi öner. Emin olmadığın yerde bunu açıkça söyle.`,
    },
    {
      ...base,
      id: 'ornek-test',
      title: 'Saf fonksiyon için Vitest testleri yaz',
      description: 'Ayrıştırıcının testleri bu promptla başladı.',
      tags: ['test', 'vitest'],
      collectionId: 'ornek-proje',
      body: `Aşağıdaki TypeScript fonksiyonu için Vitest testleri yaz.

{{fonksiyon:uzun}}

Normal durumları, sınır durumlarını ({{sınır durumları=boş girdi, geçersiz girdi, çok uzun girdi}}) ve hata durumlarını ayrı describe blokları altında topla. Her testin adı ne doğruladığını Türkçe anlatsın.`,
    },
    {
      ...base,
      id: 'ornek-readme',
      title: 'README taslağı',
      description: 'Teslim için README iskeleti.',
      tags: ['dokümantasyon'],
      collectionId: 'ornek-proje',
      body: `"{{proje adı=Prompt Kütüphanesi}}" için bir README yaz. Bölümler: kısa açıklama, canlı link ({{canlı link}}), ekran görüntüsü yeri, özellikler, kurulum adımları, kullanılan teknolojiler ve "Yapay zekayı nasıl kullandım" bölümü.
Ton: {{ton:sade|teknik|samimi}}.`,
    },
    {
      ...base,
      id: 'ornek-eposta',
      title: 'Kibar takip e-postası',
      description: 'Başvuru veya toplantı sonrası takip.',
      tags: ['e-posta', 'iş'],
      collectionId: 'ornek-gunluk',
      body: `{{alıcı}} kişisine {{konu}} hakkında kısa ve kibar bir takip e-postası yaz.
Bağlam: {{bağlam:uzun}}
Ton {{ton:resmi|samimi}} olsun, en fazla {{uzunluk=120}} kelime.`,
    },
    {
      ...base,
      id: 'ornek-ozet',
      title: 'Metni madde madde özetle',
      description: '',
      tags: ['özet'],
      collectionId: 'ornek-gunluk',
      body: `Aşağıdaki metni {{madde sayısı=5}} maddede özetle. Her madde tek cümle olsun ve metinde olmayan bilgi ekleme.

{{metin:uzun}}`,
    },
  ],
}
