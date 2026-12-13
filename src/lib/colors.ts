import type { CollectionColor } from './schema'

/** Tailwind sınıfları sabit yazılır ki derleyici onları bulabilsin. */
export const COLOR_CLASS: Record<CollectionColor, string> = {
  slate: 'bg-slate-500',
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
}

export const COLOR_LABEL: Record<CollectionColor, string> = {
  slate: 'Gri',
  indigo: 'Lacivert',
  emerald: 'Yeşil',
  amber: 'Turuncu',
  rose: 'Pembe',
  sky: 'Mavi',
}
