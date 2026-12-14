import { useEffect } from 'react'

export const APP_TITLE = 'Prompt Kütüphanesi'

/**
 * Sekme başlığını ekrana göre ayarlar (WCAG 2.4.2). `undefined` verilirse dokunmaz;
 * böylece "bulunamadı" gibi alt bileşenlerin koyduğu başlık ebeveyn tarafından ezilmez.
 */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (title !== undefined) document.title = `${title} · ${APP_TITLE}`
  }, [title])
}
