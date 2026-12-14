# Yapay zeka kullanım günlüğü

README'deki "Yapay zekayı nasıl kullandım" bölümü bu günlükten derlenir. Her kayıt: kullanılan araç, istem, ne üretildi, ne yanlış çıktı, nasıl doğrulandı.

## Oturum 1 (13 Aralık 2026): Proje seçimi

- **Araç:** Claude (Claude Projects, derin araştırma)
- **İstem özeti:** "Ders yönergesine göre kısa sürede yapılabilecek, ortalamanın üstünde, güvenlik açısından sorunsuz web projesi seçenekleri sun."
- **Üretilen:** Beş adaylı karşılaştırma raporu, varsayılan teknoloji yığını, 2026 npm tedarik zinciri saldırılarına göre güvenlik kontrol listesi.
- **Karar:** Prompt Kütüphanesi seçildi (API gerektirmiyor, imza özelliği test edilebilir saf bir fonksiyon).

## Oturum 2–3 (14 Aralık 2026): Araştırma, plan, iskelet ve çekirdek ekranlar

- **Araç:** Claude (Claude Projects bulut çalışma alanı: terminal, npm, Vitest, başsız Chrome)
- **İstemler:**
  - "Benzer prompt yöneticilerinin değişken sözdizimini incele, bize uygun sade bir sözdizimi öner." → `{{ad}}`, `{{ad=varsayılan}}`, `{{ad:uzun}}`, `{{ad:a|b}}`, kaçış `\{{`. Open WebUI, Langfuse ve PromptKit gibi araçların da `{{…}}` kullandığı görüldü.
  - "Ayrıştırıcıyı saf fonksiyon olarak yaz, sınır durumları için Vitest testleri ekle."
  - "Zod ile sürümlü zarf + migration + bozuk veri yedeği yapan tek bir storage modülü yaz."
  - "Kütüphane, Editör, Doldur-kopyala ve Koleksiyonlar/yedek ekranlarını Tailwind 4 ile yaz."
- **Yanlış çıkanlar ve düzeltmeler:**
  - Tailwind 4'te `@layer components` içinde özel sınıfı `@apply` ile kullanmak build'i kırdı (`Cannot apply unknown utility class btn`). Sınıflar `@utility` bloklarına taşındı.
  - TypeScript, `addPrompt`/`updatePrompt` sonuçlarının tek ifadede birleştirilmesini reddetti; iki dal ayrıldı.
  - oxlint, efekt içinde senkron `setState` çağrısını uyardı; form değerleri render sırasında türetilecek şekilde yeniden yazıldı.
  - Bileşen testinde varsayılan değeri yanlış bekledim (`''` yerine `'5'`); test düzeltildi, davranış doğruydu.
  - Örnek prompt metni yasaklı kalıp taramasına takıldı (metinde `dangerouslySetInnerHTML` sözcüğü geçiyordu); metin değiştirildi.
- **Doğrulama:** `npm run check` (oxlint, yasaklı kalıp taraması, 44 test, build). Başsız Chrome ile ekran görüntüleri ve uçtan uca akış: yeni prompt → kaydet → doldur → panoya kopyala → sayfayı yenile → kullanım sayacı 1, etiket filtresi ve 404 sayfası.
- **Tedarik zinciri:** Paketler `npm install --before=<7 gün önce>` ile kuruldu; kilit dosyasında bir haftadan yeni sürüm yok.

## Oturum 4 (14 Aralık 2026): GitHub, Vercel ve CSP

- **Araç:** Claude (bulut çalışma alanı: terminal, npm, git; Claude masaüstü uygulamasının yerleşik tarayıcısı)
- **Yapılanlar:**
  - Teslim edilen zip açıldı, `npm ci` ve `npm run check` temiz geçti (44 test).
  - Commit yazarı, kişisel e-posta açığa çıkmasın diye GitHub'ın `noreply` adresine çevrildi; tarihler ve 11 commit korundu.
  - Public `GorkemGonenc/prompt-kutuphanesi` reposu açıldı ve yüklendi; GitHub Actions CI yeşil.
  - Vercel Hobby projesi bağlandı (Vite ön ayarı); `main`'e her push otomatik yayınlanıyor.
- **Yanlış çıkanlar ve düzeltmeler:**
  - Canlı sitede Report-Only CSP, her sayfa yüklemesinde `unsafe-eval` ihlali raporladı. Kaynak Zod 4'tü: hızlı doğrulama yolu için `new Function("")` deniyor. `z.config({ jitless: true })` eklendi, bunu koruyan bir test yazıldı (45 test). Yeniden yayından sonra dört ekranda da konsol temizdi.
  - `upgrade-insecure-requests` yönergesi Report-Only modunda yok sayılıyor uyarısı, CSP zorunlu moda alınınca kendiliğinden kalktı.
  - Vercel'in GitHub uygulamasını kuran açılır pencere tarayıcıda engellendi; kurulum GitHub'daki uygulama sayfasından, yalnızca bu repo seçilerek yapıldı.
- **Doğrulama:** `npm run check`; canlı sitede Kütüphane, Editör, Doldur-kopyala ve Koleksiyonlar ekranlarında konsol ve ağ istekleri; yanıt başlıklarında zorunlu CSP.

## Oturum 5 (14 Aralık 2026): Performans, erişilebilirlik ve teslim

- **Araç:** Claude (bulut çalışma alanı: terminal, başsız Chrome + Playwright, Lighthouse 13, axe-core; Claude masaüstü uygulamasının yerleşik tarayıcısında PageSpeed Insights)
- **İstemler:**
  - "Dört ekranı mobil ve masaüstünde Lighthouse ile ölç, 90'ın altındaki maddeleri düzelt."
  - "axe-core ile ekranları farklı durumlarda tara; klavyeyle yeni prompt → doldur → kopyala akışını fare olmadan dene, her adımda odak göstergesinin görünür olduğunu doğrula."
  - "Demo GIF'i ve ekran görüntülerini canlı arayüzden üret; README'yi yönerge maddeleriyle karşılaştırarak bitir."
- **Yanlış çıkanlar ve düzeltmeler:**
  - Lighthouse yalnızca SEO'da 91 verdi: SPA yönlendirmesi `/robots.txt` isteğine `index.html` döndürüyordu. `public/robots.txt` eklendi, dört skor da 100 oldu.
  - Lighthouse erişilebilirlikte 100 verdiği hâlde axe ve klavye testi gerçek sorunlar buldu: form alanlarında `focus:outline-none` odak çerçevesini kapatıyordu; sarı odak çizgisi beyaz zeminde 1,6:1 kontrastla okunmuyordu; sayfa değişince odak kayboluyor ve sekme başlığı hep aynı kalıyordu; editördeki kaydırılabilir önizlemeye klavyeyle ulaşılamıyordu; boş favori yıldızı neredeyse görünmüyordu.
  - Düzeltmeler: mürekkep + sarı iç halkalı odak çerçevesi, `useDocumentTitle`, sayfa geçişinde odağın h1'e taşınması, odaklanabilir önizleme bölgesi, kopyalama için ayrı `role="status"` duyurusu, elle kopyalama alanına odak, karakter sayacının `aria-describedby` ile bağlanması. `outline-none` yasaklı kalıp taramasına eklendi ki sorun geri gelmesin.
  - axe, silme onayı düğmesinde kontrast hatası raporladı; inceleyince fare üzerindeyken renk geçişinin ortasında ölçüm yapıldığı görüldü. Geçiş bitince kontrast 6,5:1; test fareyi uzaklaştırıp bekleyecek şekilde düzeltildi.
  - Ekran görüntüsü betiği zorunlu CSP'ye takıldı (satır içi stil engellendi). Bu CSP'nin çalıştığını da gösterdi; test tarayıcısında CSP yalnızca görüntü alma için atlandı.
- **Doğrulama:** `npm run check` (46 test). axe-core 12 ekran/durumda 0 ihlal. Klavyeyle uçtan uca akış: panoya doğru metin kopyalandı, durum duyuruldu, konsol temiz. Canlı sitede PageSpeed Insights mobil ve masaüstü 100/100/100/100.

## Oturum 6 (14 Aralık 2026): VS Code + Claude Code eklentisiyle doğrulama

- **Araç:** VS Code + Claude Code eklentisi (Windows, yerel makine; Opus 5.5)
- **Yapılanlar:** Repo GitHub'dan yerel makineye klonlandı, `npm ci` ile bağımlılıklar kuruldu (0 güvenlik açığı). Klasör VS Code'da açıldı.
- **İstem:** "CLAUDE.md'yi oku, npm run check çalıştır ve sonucu özetle."
- **Sonuç:** Eklenti kuralları doğru özetledi (tek storage modülü, yasaklı kalıplar, odak göstergesi, "bitti" demeden önce `npm run check`). Kontroller: oxlint temiz, yasaklı kalıp taraması 19 dosyada ihlalsiz, 4 dosyada 46/46 test geçti, build başarılı (206 modül).
- **Doğrulama:** Bulut çalışma alanında geçen kontroller farklı bir işletim sisteminde (Windows) ve temiz kurulumda da geçti; kilit dosyası ve kurulum adımları başka makinede tekrarlanabilir. Kanıt: `docs/ekran-ide.png`.
