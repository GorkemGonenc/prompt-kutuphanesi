import type { Prompt } from './schema'

/** crypto.randomUUID yalnızca güvenli bağlamda var; değilse getRandomValues ile üret. */
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export const nowIso = () => new Date().toISOString()

const fold = (s: string) => s.toLocaleLowerCase('tr').normalize('NFC')

export type SortKey = 'updated' | 'used' | 'title'

export interface PromptFilter {
  query: string
  collectionId: string | 'all' | 'none'
  tag: string | null
  favoritesOnly: boolean
  sort: SortKey
}

export const defaultFilter: PromptFilter = {
  query: '',
  collectionId: 'all',
  tag: null,
  favoritesOnly: false,
  sort: 'updated',
}

/** Arama ve filtreleme: başlık, açıklama, metin ve etiketlerde Türkçe duyarlı arama. */
export function filterPrompts(prompts: Prompt[], filter: PromptFilter): Prompt[] {
  const terms = fold(filter.query).split(/\s+/).filter(Boolean)
  const tagKey = filter.tag ? fold(filter.tag) : null

  const result = prompts.filter((p) => {
    if (filter.favoritesOnly && !p.favorite) return false
    if (filter.collectionId === 'none' && p.collectionId !== null) return false
    if (filter.collectionId !== 'all' && filter.collectionId !== 'none' && p.collectionId !== filter.collectionId)
      return false
    if (tagKey && !p.tags.some((t) => fold(t) === tagKey)) return false
    if (terms.length) {
      const haystack = fold([p.title, p.description, p.body, ...p.tags].join('\n'))
      return terms.every((term) => haystack.includes(term))
    }
    return true
  })

  const collator = new Intl.Collator('tr', { sensitivity: 'base' })
  return result.sort((a, b) => {
    if (filter.sort === 'title') return collator.compare(a.title, b.title)
    if (filter.sort === 'used') return b.useCount - a.useCount || b.updatedAt.localeCompare(a.updatedAt)
    return b.updatedAt.localeCompare(a.updatedAt)
  })
}

export function allTags(prompts: Prompt[]): string[] {
  const map = new Map<string, string>()
  for (const p of prompts) for (const t of p.tags) if (!map.has(fold(t))) map.set(fold(t), t)
  return [...map.values()].sort(new Intl.Collator('tr').compare)
}

/**
 * Panoya kopyalama. navigator.clipboard güvenli bağlam ve kullanıcı etkileşimi ister;
 * bu yüzden doğrudan tıklama işleyicisinden çağrılmalıdır. Başarısız olursa false döner
 * ve arayüz metni seçili hâle getirip elle kopyalamayı önerir.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* aşağıda false döner */
  }
  return false
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' }).format(new Date(iso))
}

/** Bir dosyayı tarayıcıda indirir (yalnızca Blob URL; harici adres yok). */
export function downloadText(filename: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
