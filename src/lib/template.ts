/**
 * Prompt şablonu ayrıştırıcısı (uygulamanın imza özelliği).
 *
 * Desteklenen sözdizimi:
 *   {{konu}}                     tek satırlık metin alanı
 *   {{konu=Yapay zeka}}          varsayılan değerli metin alanı
 *   {{metin:uzun}}               çok satırlı alan
 *   {{ton:resmi|samimi|esprili}} açılır liste (ilk seçenek varsayılan)
 *   \{{ ... }}                   kaçış: değişken sayılmaz, olduğu gibi yazılır
 *
 * Saf fonksiyonlardan oluşur; DOM'a dokunmaz ve hiçbir girdiyi HTML olarak yorumlamaz.
 */

export type VariableKind = 'text' | 'long' | 'select'

export interface VariableDef {
  /** Formda gösterilen ve değerleri eşleştiren ad. */
  name: string
  kind: VariableKind
  defaultValue: string
  options: string[]
  /** Şablonda kaç kez geçtiği. */
  occurrences: number
}

export type Segment =
  | { type: 'text'; value: string }
  | { type: 'var'; name: string; raw: string }

export interface ParsedTemplate {
  segments: Segment[]
  variables: VariableDef[]
  warnings: string[]
}

export const MAX_VARIABLES = 30
export const MAX_NAME_LENGTH = 40
/** Harf (Türkçe dahil), rakam, boşluk, alt çizgi ve tire. */
const NAME_PATTERN = /^[\p{L}\p{N}_ -]+$/u

interface Placeholder {
  name: string
  kind: VariableKind
  defaultValue: string
  options: string[]
}

/** Süslü parantez içeriğini çözümler; geçersizse hata mesajı döner. */
function parsePlaceholder(inner: string): Placeholder | string {
  let namePart = inner
  let kind: VariableKind = 'text'
  let defaultValue = ''
  let options: string[] = []

  const eq = inner.indexOf('=')
  const colon = inner.indexOf(':')

  if (eq !== -1 && (colon === -1 || eq < colon)) {
    namePart = inner.slice(0, eq)
    defaultValue = inner.slice(eq + 1).trim()
  } else if (colon !== -1) {
    namePart = inner.slice(0, colon)
    const spec = inner.slice(colon + 1).trim()
    if (spec.toLocaleLowerCase('tr') === 'uzun') {
      kind = 'long'
    } else {
      options = [...new Set(spec.split('|').map((o) => o.trim()).filter(Boolean))]
      if (options.length < 2) {
        return `"${inner.trim()}": seçim listesi için en az iki seçenek gerekir (ör. {{ton:resmi|samimi}}).`
      }
      kind = 'select'
      defaultValue = options[0]
    }
  }

  const name = namePart.trim().replace(/\s+/g, ' ')
  if (!name) return 'Boş değişken adı: "{{}}" yok sayıldı.'
  if (name.length > MAX_NAME_LENGTH) {
    return `"${name.slice(0, 20)}…": değişken adı en fazla ${MAX_NAME_LENGTH} karakter olabilir.`
  }
  if (!NAME_PATTERN.test(name)) {
    return `"${name}": değişken adında yalnızca harf, rakam, boşluk, "_" ve "-" kullanılabilir.`
  }
  return { name, kind, defaultValue, options }
}

export function parseTemplate(source: string): ParsedTemplate {
  const segments: Segment[] = []
  const warnings: string[] = []
  const byKey = new Map<string, VariableDef>()

  let buffer = ''
  let i = 0

  const flush = () => {
    if (buffer) {
      segments.push({ type: 'text', value: buffer })
      buffer = ''
    }
  }

  while (i < source.length) {
    // Kaçış: \{{ → {{ olarak kalır.
    if (source.startsWith('\\{{', i)) {
      buffer += '{{'
      i += 3
      continue
    }

    if (source.startsWith('{{', i)) {
      const close = source.indexOf('}}', i + 2)
      if (close === -1) {
        warnings.push('Kapanmayan "{{" bulundu; metin olduğu gibi bırakıldı.')
        buffer += source.slice(i)
        break
      }

      const inner = source.slice(i + 2, close)
      const raw = source.slice(i, close + 2)

      if (inner.includes('{{') || inner.includes('\n')) {
        warnings.push(`"${raw.slice(0, 30)}…" bir değişken olarak okunamadı; metin olarak bırakıldı.`)
        buffer += '{{'
        i += 2
        continue
      }

      const result = parsePlaceholder(inner)
      if (typeof result === 'string') {
        warnings.push(result)
        buffer += raw
        i = close + 2
        continue
      }

      const key = result.name.toLocaleLowerCase('tr')
      const existing = byKey.get(key)
      if (existing) {
        existing.occurrences += 1
        const conflicting =
          (result.kind !== 'text' && result.kind !== existing.kind) ||
          (result.defaultValue !== '' && result.defaultValue !== existing.defaultValue)
        if (conflicting) {
          warnings.push(`"${existing.name}" birden fazla farklı tanımla kullanılmış; ilk tanım geçerli.`)
        }
      } else {
        if (byKey.size >= MAX_VARIABLES) {
          warnings.push(`En fazla ${MAX_VARIABLES} farklı değişken desteklenir; "${result.name}" metin olarak bırakıldı.`)
          buffer += raw
          i = close + 2
          continue
        }
        byKey.set(key, { ...result, occurrences: 1 })
      }

      flush()
      segments.push({ type: 'var', name: byKey.get(key)!.name, raw })
      i = close + 2
      continue
    }

    buffer += source[i]
    i += 1
  }
  flush()

  return { segments, variables: [...byKey.values()], warnings: [...new Set(warnings)] }
}

export type VariableValues = Record<string, string>

/** Formun başlangıç değerleri: her değişkenin varsayılanı. */
export function initialValues(variables: VariableDef[]): VariableValues {
  return Object.fromEntries(variables.map((v) => [v.name, v.defaultValue]))
}

/**
 * Şablonu verilen değerlerle doldurur. Değeri boş kalan değişkenin varsayılanı
 * kullanılır; o da yoksa yer tutucu {{ad}} olarak bırakılır ki eksik alan fark edilsin.
 */
export function renderTemplate(parsed: ParsedTemplate, values: VariableValues): string {
  const defs = new Map(parsed.variables.map((v) => [v.name, v]))
  return parsed.segments
    .map((seg) => {
      if (seg.type === 'text') return seg.value
      const value = values[seg.name]
      if (value !== undefined && value !== '') return value
      const fallback = defs.get(seg.name)?.defaultValue
      return fallback ? fallback : `{{${seg.name}}}`
    })
    .join('')
}

/** Değeri ve varsayılanı boş olan değişkenler. */
export function missingVariables(parsed: ParsedTemplate, values: VariableValues): string[] {
  return parsed.variables
    .filter((v) => !(values[v.name] ?? '').trim() && !v.defaultValue)
    .map((v) => v.name)
}
