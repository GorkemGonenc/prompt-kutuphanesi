import { z } from 'zod'

// Zod 4 hızlı yol için `new Function` dener. Sıkı CSP (`script-src 'self'`) bunu engeller ve konsola
// ihlal raporu düşer. JIT kapalıyken doğrulama sonucu aynıdır; yalnızca derlenmiş hızlı yol kullanılmaz.
z.config({ jitless: true })

/** Kalıcı veri şemaları. LocalStorage ve içe aktarılan JSON bu şemalardan geçmeden kullanılmaz. */

export const LIMITS = {
  title: 120,
  description: 500,
  body: 20_000,
  tags: 10,
  tag: 30,
  collectionName: 60,
  prompts: 2_000,
  collections: 100,
} as const

export const COLLECTION_COLORS = ['slate', 'indigo', 'emerald', 'amber', 'rose', 'sky'] as const

const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/, 'Geçersiz kimlik')
const timestamp = z.iso.datetime()

export const promptSchema = z.strictObject({
  id,
  title: z.string().trim().min(1, 'Başlık gerekli').max(LIMITS.title),
  description: z.string().max(LIMITS.description),
  body: z.string().min(1, 'Prompt metni gerekli').max(LIMITS.body),
  tags: z.array(z.string().trim().min(1).max(LIMITS.tag)).max(LIMITS.tags),
  collectionId: id.nullable(),
  favorite: z.boolean(),
  useCount: z.number().int().min(0),
  createdAt: timestamp,
  updatedAt: timestamp,
  lastUsedAt: timestamp.nullable(),
})

export const collectionSchema = z.strictObject({
  id,
  name: z.string().trim().min(1, 'Ad gerekli').max(LIMITS.collectionName),
  color: z.enum(COLLECTION_COLORS),
  createdAt: timestamp,
})

export const libraryDataSchema = z.strictObject({
  prompts: z.array(promptSchema).max(LIMITS.prompts),
  collections: z.array(collectionSchema).max(LIMITS.collections),
})

export const CURRENT_VERSION = 1

export const envelopeSchema = z.strictObject({
  app: z.literal('prompt-kutuphanesi'),
  version: z.number().int().min(1),
  updatedAt: timestamp,
  data: z.unknown(),
})

export type Prompt = z.infer<typeof promptSchema>
export type Collection = z.infer<typeof collectionSchema>
export type CollectionColor = (typeof COLLECTION_COLORS)[number]
export type LibraryData = z.infer<typeof libraryDataSchema>
export type Envelope = z.infer<typeof envelopeSchema>

/** Etiketleri normalize eder: kırpar, tekrarları atar, sınırı uygular. */
export function normalizeTags(input: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of input) {
    const tag = raw.trim().replace(/\s+/g, ' ').slice(0, LIMITS.tag)
    const key = tag.toLocaleLowerCase('tr')
    if (tag && !seen.has(key)) {
      seen.add(key)
      out.push(tag)
    }
    if (out.length === LIMITS.tags) break
  }
  return out
}

/** Bozuk kayıtların tamamını atmamak için ilişkileri onarır. */
export function repairRelations(data: LibraryData): LibraryData {
  const collectionIds = new Set(data.collections.map((c) => c.id))
  const seenPromptIds = new Set<string>()
  const prompts = data.prompts.filter((p) => {
    if (seenPromptIds.has(p.id)) return false
    seenPromptIds.add(p.id)
    return true
  })
  return {
    collections: data.collections.filter(
      (c, i, all) => all.findIndex((x) => x.id === c.id) === i,
    ),
    prompts: prompts.map((p) =>
      p.collectionId && !collectionIds.has(p.collectionId) ? { ...p, collectionId: null } : p,
    ),
  }
}

/** Zod hatasını kullanıcıya gösterilebilir kısa bir metne çevirir. */
export function describeIssues(error: z.ZodError, max = 3): string {
  return error.issues
    .slice(0, max)
    .map((issue) => `${issue.path.join('.') || 'kök'}: ${issue.message}`)
    .join('; ')
}
