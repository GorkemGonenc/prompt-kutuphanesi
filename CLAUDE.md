# Prompt Kütüphanesi: Claude Code kuralları

`{{değişken}}` destekli yapay zeka prompt kütüphanesi. Backend yok; veriler LocalStorage'da.
Ortak durum belgesi Claude Projects'te: `claude/Proje durumu ve kararlar.md`. Her oturumu `docs/ai-log.md`'ye bir kayıtla bitir.

## Komutlar

- `npm run dev`: geliştirme sunucusu
- `npm run check`: lint + yasaklı kalıp taraması + test + build. **"Bitti" demeden önce mutlaka çalıştır ve geçmeli.**
- `npm test`, `npm run lint`, `npm run build` ayrı ayrı da çalışır.

## Yığın (kurulu sürüme göre yaz, hafızaya göre değil)

React 19.3 + Vite 8 + TypeScript 7 · Tailwind CSS 4 (`@import "tailwindcss"`, `@theme`, özel sınıflar `@utility` ile; `tailwind.config.js` yok) · React Router 8 declarative (import'lar `react-router`'dan, `react-router-dom` yok) · Zustand 5 · Zod 4 · Vitest 5 + Testing Library + jsdom · oxlint.
ESLint/typescript-eslint EKLEME (TS 7 ile çakışır).

## Mimari

- `src/lib/template.ts`: şablon ayrıştırıcı (saf fonksiyon, imza özelliği). Sözdizimi değişirse önce testini yaz.
- `src/lib/schema.ts`: Zod şemaları ve sınırlar. Kalıcı veri biçimi değişirse `CURRENT_VERSION` artır ve `storage.ts` içindeki `migrations`'a adım ekle.
- `src/lib/storage.ts`: LocalStorage'a erişen **tek** modül. Başka yerde `localStorage` kullanma.
- `src/store/library.ts`: tüm değişiklikler `commit()` üzerinden geçer (state + kalıcılık).
- `src/pages/*`: Kütüphane, Editör, Doldur-kopyala, Koleksiyonlar ve yedek.

## Güvenlik kuralları (ihlal etme)

- Prompt ve kullanıcı metni yalnızca React metin düğümü olarak basılır. `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, string argümanlı `setTimeout` yasak (`npm run check:patterns` yakalar).
- LocalStorage ve içe aktarılan JSON güvenilmez: her zaman `decodeEnvelope` (Zod) üzerinden.
- **Yeni npm paketi eklemeden önce kullanıcıya sor.** Eklenirse: npmjs'de indirme sayısı, repo ve yaşı kontrol et; `.npmrc` içindeki `min-release-age=7` kuralına uy.
- Sır/API anahtarı yok; `VITE_*` içine hiçbir şey koyma.
- `vercel.json` içindeki güvenlik başlıklarını gevşetme. CSP zorunlu modda (`script-src 'self'`, `style-src 'self'`); satır içi stil/betik ve `eval` çalışmaz.
- `.claude/`, `.vscode/`, `.github/workflows/`, `package.json` ve lockfile değişikliklerini commit öncesi kullanıcıya göster.
- CI'da `pull_request_target` kullanma; action'lar commit SHA ile sabit.

## Erişilebilirlik

- Odak göstergesini kapatma: `outline-none` yasak (`check:patterns` yakalar). Odak stili `index.css` içinde.
- Her sayfa bileşeni `useDocumentTitle(...)` ile sekme başlığını koyar; sayfa değişince odak `App.tsx` tarafından h1'e taşınır.
- Form alanının her zaman görünür bir etiketi olur; ek bilgi `aria-describedby` ile bağlanır. Durum mesajları `role="status"`, hatalar `role="alert"`.
- Yeni metin/zemin çifti en az 4,5:1, simge ve kontrol sınırı en az 3:1 kontrast.

## Stil

Görsel dil: sakin mürekkep mavisi arayüz + tek vurgu olarak fosforlu sarı "boşluk" (`slot`, `slot-empty`). Prompt metni `font-doc` (serif). Yeni renk/yazı tipi ekleme. Arayüz metinleri Türkçe, cümle düzeninde; butonlar ne yaptığını söyler ("Promptu kaydet").

## Commit

Her özellik için ayrı, Türkçe ve açıklayıcı commit (`özellik: …`, `düzeltme: …`, `test: …`, `doküman: …`).
