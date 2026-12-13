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
