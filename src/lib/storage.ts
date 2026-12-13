import {
  CURRENT_VERSION,
  describeIssues,
  envelopeSchema,
  libraryDataSchema,
  repairRelations,
  type LibraryData,
} from './schema'

/**
 * Uygulamanın tek kalıcılık modülü. LocalStorage'a yalnızca buradan erişilir.
 * Zarf biçimi: { app, version, updatedAt, data }. Okunan her şey güvenilmez sayılır.
 */

export const STORAGE_KEY = 'prompt-kutuphanesi:data'
const CORRUPT_PREFIX = 'prompt-kutuphanesi:corrupt-'
export const MAX_IMPORT_BYTES = 1_000_000

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type LoadResult =
  | { status: 'empty' }
  | { status: 'ok'; data: LibraryData }
  | { status: 'corrupt'; message: string }
  | { status: 'unavailable'; message: string }

export type SaveResult = { ok: true } | { ok: false; message: string }

export const emptyLibrary = (): LibraryData => ({ prompts: [], collections: [] })

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    // Bazı tarayıcılarda (ör. çerezler kapalıyken) erişim SecurityError fırlatır.
    return null
  }
}

/**
 * Sürüm geçişleri. Yeni bir şema sürümü eklendiğinde buraya `from → from+1`
 * adımı yazılır ve CURRENT_VERSION artırılır.
 */
const migrations: Record<number, (data: unknown) => unknown> = {
  // 1: (data) => ({ ...data, yeniAlan: varsayılan }),
}

export function migrate(version: number, data: unknown): { data: unknown } | { error: string } {
  if (version > CURRENT_VERSION) {
    return { error: `Veri uygulamadan daha yeni bir sürüme ait (v${version}).` }
  }
  let current = data
  for (let v = version; v < CURRENT_VERSION; v++) {
    const step = migrations[v]
    if (!step) return { error: `v${v} için geçiş adımı yok.` }
    current = step(current)
  }
  return { data: current }
}

/** JSON metnini zarf → geçiş → şema sırasıyla doğrular. */
export function decodeEnvelope(text: string): { data: LibraryData } | { error: string } {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { error: 'Dosya geçerli bir JSON değil.' }
  }

  const envelope = envelopeSchema.safeParse(json)
  if (!envelope.success) {
    return { error: `Bu bir Prompt Kütüphanesi yedeği değil (${describeIssues(envelope.error, 2)}).` }
  }

  const migrated = migrate(envelope.data.version, envelope.data.data)
  if ('error' in migrated) return migrated

  const parsed = libraryDataSchema.safeParse(migrated.data)
  if (!parsed.success) {
    return { error: `Veri doğrulanamadı: ${describeIssues(parsed.error)}` }
  }
  return { data: repairRelations(parsed.data) }
}

export function encodeEnvelope(data: LibraryData, now = new Date()): string {
  return JSON.stringify({
    app: 'prompt-kutuphanesi',
    version: CURRENT_VERSION,
    updatedAt: now.toISOString(),
    data,
  })
}

export function loadLibrary(storage: StorageLike | null = defaultStorage()): LoadResult {
  if (!storage) {
    return { status: 'unavailable', message: 'Tarayıcı depolaması kullanılamıyor; değişiklikler kaydedilmeyecek.' }
  }

  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { status: 'unavailable', message: 'Tarayıcı depolamasına erişilemedi; değişiklikler kaydedilmeyecek.' }
  }
  if (raw === null) return { status: 'empty' }

  const decoded = decodeEnvelope(raw)
  if ('data' in decoded) return { status: 'ok', data: decoded.data }

  // Bozuk veriyi silmeden kenara al; kullanıcı verisi asla sessizce kaybolmasın.
  const backupKey = `${CORRUPT_PREFIX}${Date.now()}`
  let backedUp = false
  try {
    storage.setItem(backupKey, raw)
    backedUp = true
  } catch {
    /* kota dolu olabilir; aşağıdaki mesaj durumu bildirir */
  }
  return {
    status: 'corrupt',
    message: backedUp
      ? `Kayıtlı veri okunamadı (${decoded.error}). Ham veri "${backupKey}" anahtarına yedeklendi.`
      : `Kayıtlı veri okunamadı (${decoded.error}). Yedek alınamadı; yeni bir kayıt yapmadan önce verinizi dışa aktarın.`,
  }
}

function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  )
}

export function saveLibrary(data: LibraryData, storage: StorageLike | null = defaultStorage()): SaveResult {
  if (!storage) return { ok: false, message: 'Tarayıcı depolaması kullanılamıyor.' }
  try {
    storage.setItem(STORAGE_KEY, encodeEnvelope(data))
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      message: isQuotaError(error)
        ? 'Depolama alanı dolu. Bazı promptları silin ya da dışa aktarıp yer açın.'
        : 'Kayıt sırasında beklenmeyen bir hata oluştu.',
    }
  }
}
