import { useEffect, useState, type ReactNode } from 'react'
import { COLOR_CLASS } from '../lib/colors'
import type { CollectionColor } from '../lib/schema'

export function Dot({ color }: { color: CollectionColor }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${COLOR_CLASS[color]}`} />
}

/** İki adımlı onay: ilk tıklamada "Emin misiniz?" sorar, 4 saniye içinde ikinci tıklamada çalışır. */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = 'Eminim, sil',
  className = 'btn-danger',
}: {
  onConfirm: () => void
  children: ReactNode
  confirmLabel?: string
  className?: string
}) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <button
      type="button"
      className={className}
      aria-live="polite"
      onClick={() => {
        if (armed) {
          setArmed(false)
          onConfirm()
        } else setArmed(true)
      }}
    >
      {armed ? confirmLabel : children}
    </button>
  )
}

/** Dolu yıldız: sarı dolgu + mürekkep kontur (sarı tek başına beyazda 3:1 kontrastı tutturmuyor). */
export function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={`size-5 ${filled ? 'fill-mark-strong stroke-ink' : 'fill-none stroke-current'}`} strokeWidth="1.5">
      <path d="M10 2.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z" strokeLinejoin="round" />
    </svg>
  )
}
