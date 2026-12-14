import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Dot, StarIcon } from '../components/ui'
import { parseTemplate } from '../lib/template'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { allTags, filterPrompts, type PromptFilter, type SortKey } from '../lib/utils'
import { useLibrary } from '../store/library'

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'updated', label: 'Son düzenlenen' },
  { value: 'used', label: 'En çok kullanılan' },
  { value: 'title', label: 'Başlık (A–Z)' },
]

export function LibraryPage() {
  const prompts = useLibrary((s) => s.prompts)
  const collections = useLibrary((s) => s.collections)
  const toggleFavorite = useLibrary((s) => s.toggleFavorite)
  const loadSamples = useLibrary((s) => s.loadSamples)
  const [params, setParams] = useSearchParams()
  useDocumentTitle('Kütüphane')

  // Filtreler URL'de tutulur: sayfa yenilense ya da link paylaşılsa da korunur.
  const filter: PromptFilter = {
    query: params.get('q') ?? '',
    collectionId: params.get('k') ?? 'all',
    tag: params.get('e'),
    favoritesOnly: params.get('f') === '1',
    sort: (SORTS.find((s) => s.value === params.get('s'))?.value ?? 'updated') as SortKey,
  }

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value === null || value === '') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const visible = filterPrompts(prompts, filter)
  const tags = useMemo(() => allTags(prompts), [prompts])
  const collectionById = new Map(collections.map((c) => [c.id, c]))
  const isFiltered = params.size > 0 && [...params.keys()].some((k) => k !== 's')

  const sideItem = (active: boolean) =>
    `flex w-full items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-1.5 text-left text-sm ${active ? 'bg-surface font-semibold shadow-[inset_3px_0_0_var(--color-ink)]' : 'text-ink-soft hover:text-ink'}`

  if (prompts.length === 0) {
    return (
      <section className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-2xl font-bold">Kütüphaneniz boş</h1>
        <p className="mt-2 text-ink-soft">
          İlk promptunuzu yazın. Değişen kısımları <span className="slot">{'{{çift süslü parantez}}'}</span> içine alın;
          kullanırken bunlar için otomatik bir form açılır.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/yeni" className="btn-primary">
            İlk promptu yaz
          </Link>
          <button type="button" className="btn-ghost" onClick={() => loadSamples()}>
            Örnek paketi yükle
          </button>
        </div>
      </section>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-[13rem_1fr]">
      <aside aria-label="Filtreler" className="min-w-0 space-y-6">
        <div>
          <h2 className="mb-1 px-2.5 text-xs font-semibold text-ink-soft">Koleksiyon</h2>
          <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 md:mx-0 md:block md:space-y-0.5 md:overflow-visible md:px-0 md:pb-0">
            <li>
              <button type="button" className={sideItem(filter.collectionId === 'all')} onClick={() => update('k', null)}>
                Tümü <span className="ml-auto text-xs font-normal">{prompts.length}</span>
              </button>
            </li>
            {collections.map((c) => (
              <li key={c.id}>
                <button type="button" className={sideItem(filter.collectionId === c.id)} onClick={() => update('k', c.id)}>
                  <Dot color={c.color} />
                  <span className="truncate">{c.name}</span>
                  <span className="ml-auto text-xs font-normal">{prompts.filter((p) => p.collectionId === c.id).length}</span>
                </button>
              </li>
            ))}
            <li>
              <button type="button" className={sideItem(filter.collectionId === 'none')} onClick={() => update('k', 'none')}>
                Koleksiyonsuz
              </button>
            </li>
          </ul>
        </div>
        {tags.length > 0 && (
          <div className="hidden md:block">
            <h2 className="mb-2 px-2.5 text-xs font-semibold text-ink-soft">Etiket</h2>
            <div className="flex flex-wrap gap-1.5 px-2.5">
              {tags.map((t) => {
                const active = filter.tag?.toLocaleLowerCase('tr') === t.toLocaleLowerCase('tr')
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update('e', active ? null : t)}
                    className={`rounded-full border px-2.5 py-0.5 text-xs ${active ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink-soft hover:border-ink/40'}`}
                  >
                    {t}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </aside>

      <section aria-labelledby="liste-baslik">
        <div className="flex flex-wrap items-end gap-3">
          <h1 id="liste-baslik" className="sr-only">
            Promptlar
          </h1>
          <label className="min-w-56 flex-1">
            <span className="label">Ara</span>
            <input
              type="search"
              className="field"
              placeholder="Başlık, metin veya etiket"
              value={filter.query}
              onChange={(e) => update('q', e.target.value)}
            />
          </label>
          <label>
            <span className="label">Sırala</span>
            <select className="field" value={filter.sort} onChange={(e) => update('s', e.target.value === 'updated' ? null : e.target.value)}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" className="size-4 accent-ink" checked={filter.favoritesOnly} onChange={(e) => update('f', e.target.checked ? '1' : null)} />
            Yalnızca favoriler
          </label>
        </div>

        <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
          {visible.length} prompt
          {isFiltered && (
            <button type="button" className="ml-3 underline" onClick={() => setParams({}, { replace: true })}>
              Filtreleri temizle
            </button>
          )}
        </p>

        {visible.length === 0 ? (
          <p className="mt-6 rounded-md border border-dashed border-line bg-surface p-6 text-center text-ink-soft">
            Bu filtrelere uyan prompt yok. Aramayı kısaltın ya da filtreleri temizleyin.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {visible.map((p) => {
              const vars = parseTemplate(p.body).variables.length
              const col = p.collectionId ? collectionById.get(p.collectionId) : undefined
              return (
                <li key={p.id} className="flex flex-wrap gap-3 px-4 py-3.5 hover:bg-paper/60 sm:flex-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(p.id)}
                    aria-pressed={p.favorite}
                    aria-label={p.favorite ? `${p.title} favorilerden çıkar` : `${p.title} favorilere ekle`}
                    className={`mt-0.5 self-start rounded-sm ${p.favorite ? '' : 'text-ink-soft/70 hover:text-ink'}`}
                  >
                    <StarIcon filled={p.favorite} />
                  </button>
                  <div className="min-w-0 flex-1 basis-[calc(100%-2.5rem)] sm:basis-auto">
                    <Link to={`/prompt/${p.id}`} className="font-semibold hover:underline">
                      {p.title}
                    </Link>
                    {p.description && <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{p.description}</p>}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                      {col && (
                        <span className="inline-flex items-center gap-1.5">
                          <Dot color={col.color} />
                          {col.name}
                        </span>
                      )}
                      <span>{vars === 0 ? 'Değişken yok' : `${vars} değişken`}</span>
                      {p.useCount > 0 && <span>{p.useCount} kez kullanıldı</span>}
                      {p.tags.map((t) => (
                        <span key={t} className="rounded bg-paper px-1.5 py-0.5">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="ml-8 flex shrink-0 items-start gap-2 sm:ml-0">
                    <Link to={`/prompt/${p.id}`} className="btn-primary px-3 py-1.5">
                      Doldur
                    </Link>
                    <Link to={`/prompt/${p.id}/duzenle`} className="btn-ghost px-3 py-1.5" aria-label={`${p.title} düzenle`}>
                      Düzenle
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
