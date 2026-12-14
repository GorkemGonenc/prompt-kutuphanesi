import { useEffect, useRef } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { STORAGE_KEY } from './lib/storage'
import { CollectionsPage } from './pages/CollectionsPage'
import { EditorPage } from './pages/EditorPage'
import { LibraryPage } from './pages/LibraryPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { UsePage } from './pages/UsePage'
import { useLibrary } from './store/library'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-ink/8 font-semibold text-ink' : 'text-ink-soft hover:text-ink'}`

export default function App() {
  const notice = useLibrary((s) => s.notice)
  const setNotice = useLibrary((s) => s.setNotice)
  const reloadFromStorage = useLibrary((s) => s.reloadFromStorage)

  // Başka bir sekmede yapılan değişiklikleri bu sekmeye yansıt.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) reloadFromStorage()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [reloadFromStorage])

  // Sayfa değişince odağı yeni sayfanın başlığına taşı; ekran okuyucu yeni ekranı duyurur,
  // klavye kullanıcısı sayfanın başından devam eder. Yalnızca yol değişince (filtreler hariç).
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo(0, 0)
    const heading = document.querySelector<HTMLElement>('#icerik h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }, [pathname])

  return (
    <div className="min-h-screen">
      <a href="#icerik" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        İçeriğe geç
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-baseline gap-1.5 text-lg font-bold tracking-tight">
            <span className="slot">{'{{'}prompt{'}}'}</span>
            <span>kütüphanesi</span>
          </Link>
          <nav aria-label="Ana menü" className="flex gap-1">
            <NavLink to="/" end className={navClass}>
              Kütüphane
            </NavLink>
            <NavLink to="/koleksiyonlar" className={navClass}>
              Koleksiyonlar ve yedek
            </NavLink>
          </nav>
          <Link to="/yeni" className="btn-primary ml-auto">
            Yeni prompt
          </Link>
        </div>
      </header>

      {notice && (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`border-b px-4 py-2 text-sm ${notice.kind === 'error' ? 'border-danger/30 bg-danger/8 text-danger' : 'border-line bg-mark/30'}`}
        >
          <div className="mx-auto flex max-w-6xl items-start gap-3">
            <p className="flex-1">{notice.message}</p>
            <button type="button" className="underline" onClick={() => setNotice(null)}>
              Kapat
            </button>
          </div>
        </div>
      )}

      <main id="icerik" className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route index element={<LibraryPage />} />
          <Route path="yeni" element={<EditorPage />} />
          <Route path="prompt/:id" element={<UsePage />} />
          <Route path="prompt/:id/duzenle" element={<EditorPage />} />
          <Route path="koleksiyonlar" element={<CollectionsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-ink-soft">
        Veriler yalnızca bu tarayıcıda saklanır. Düzenli olarak dışa aktarmanız önerilir.
      </footer>
    </div>
  )
}
