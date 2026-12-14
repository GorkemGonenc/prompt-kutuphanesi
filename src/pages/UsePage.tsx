import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { TemplatePreview } from '../components/TemplatePreview'
import { Dot, StarIcon } from '../components/ui'
import { initialValues, missingVariables, parseTemplate, renderTemplate, type VariableDef, type VariableValues } from '../lib/template'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { copyText, formatDate } from '../lib/utils'
import { useLibrary } from '../store/library'
import { NotFoundPage } from './NotFoundPage'

type CopyState = 'idle' | 'copied' | 'manual'

function VariableField({ v, index, value, onChange }: { v: VariableDef; index: number; value: string; onChange: (value: string) => void }) {
  // Sıra numarasıyla: "a b" ve "a-b" gibi farklı adlar aynı id'ye düşmesin.
  const id = `alan-${index}`
  return (
    <div>
      <label htmlFor={id} className="label">
        {v.name}
        {v.occurrences > 1 && <span className="ml-1.5 font-normal text-ink-soft">({v.occurrences} yerde)</span>}
      </label>
      {v.kind === 'select' ? (
        <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
          {v.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : v.kind === 'long' ? (
        <textarea id={id} className="field min-h-28 resize-y" value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className="field" value={value} placeholder={v.defaultValue} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  )
}

export function UsePage() {
  const { id } = useParams()
  return <UseView key={id} id={id} />
}

function UseView({ id }: { id: string | undefined }) {
  const prompt = useLibrary((s) => s.prompts.find((p) => p.id === id))
  const collection = useLibrary((s) => s.collections.find((c) => c.id === prompt?.collectionId))
  const recordUse = useLibrary((s) => s.recordUse)
  const toggleFavorite = useLibrary((s) => s.toggleFavorite)

  const parsed = useMemo(() => parseTemplate(prompt?.body ?? ''), [prompt?.body])
  const [edited, setValues] = useState<VariableValues>({})
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const manualRef = useRef<HTMLTextAreaElement>(null)

  useDocumentTitle(prompt?.title)

  useEffect(() => {
    if (copyState === 'manual') {
      // Odak da taşınır ki klavye kullanıcısı doğrudan Ctrl+C yapabilsin.
      manualRef.current?.focus()
      manualRef.current?.select()
    }
    if (copyState !== 'copied') return
    const t = setTimeout(() => setCopyState('idle'), 2500)
    return () => clearTimeout(t)
  }, [copyState])

  if (!prompt) return <NotFoundPage message="Bu prompt bulunamadı. Silinmiş ya da başka bir tarayıcıda oluşturulmuş olabilir." />

  // Kullanıcının girdikleri varsayılanların üzerine yazılır; prompt değişse de yeni alanlar varsayılanla gelir.
  const values: VariableValues = { ...initialValues(parsed.variables), ...edited }
  const output = renderTemplate(parsed, values)
  const missing = missingVariables(parsed, values)

  const onCopy = async () => {
    const ok = await copyText(output)
    setCopyState(ok ? 'copied' : 'manual')
    if (ok) recordUse(prompt.id)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold">{prompt.title}</h1>
          {prompt.description && <p className="mt-1 text-ink-soft">{prompt.description}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            {collection && (
              <span className="inline-flex items-center gap-1.5">
                <Dot color={collection.color} />
                {collection.name}
              </span>
            )}
            <span>Güncellendi: {formatDate(prompt.updatedAt)}</span>
            <span>{prompt.useCount} kez kullanıldı</span>
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost"
          aria-pressed={prompt.favorite}
          onClick={() => toggleFavorite(prompt.id)}
        >
          <span className={prompt.favorite ? 'text-mark-strong' : 'text-ink-soft'}>
            <StarIcon filled={prompt.favorite} />
          </span>
          {prompt.favorite ? 'Favorilerde' : 'Favorilere ekle'}
        </button>
        <Link to={`/prompt/${prompt.id}/duzenle`} className="btn-ghost">
          Düzenle
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <section aria-labelledby="form-baslik" className="space-y-4 rounded-lg border border-line bg-surface p-4 lg:self-start">
          <h2 id="form-baslik" className="font-semibold">
            Boşlukları doldurun
          </h2>
          {parsed.variables.length === 0 ? (
            <p className="text-sm text-ink-soft">Bu promptta değişken yok; olduğu gibi kopyalayabilirsiniz.</p>
          ) : (
            <>
              {parsed.variables.map((v, i) => (
                <VariableField
                  key={v.name}
                  v={v}
                  index={i}
                  value={values[v.name] ?? ''}
                  onChange={(value) => setValues((prev) => ({ ...prev, [v.name]: value }))}
                />
              ))}
              <button type="button" className="text-sm text-ink-soft underline" onClick={() => setValues({})}>
                Alanları sıfırla
              </button>
            </>
          )}
        </section>

        <section aria-labelledby="sonuc-baslik" className="rounded-lg border border-line bg-surface">
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <h2 id="sonuc-baslik" className="font-semibold">
              Sonuç
            </h2>
            <p className="text-sm text-ink-soft" aria-live="polite">
              {missing.length > 0 ? `${missing.length} boş alan: ${missing.join(', ')}` : 'Tüm alanlar dolu'}
            </p>
            <button type="button" className="btn-primary ml-auto" onClick={onCopy}>
              {copyState === 'copied' ? 'Kopyalandı' : 'Panoya kopyala'}
            </button>
            {/* Odaktaki düğmenin metin değişimi her ekran okuyucuda duyurulmaz; ayrı durum bölgesi. */}
            <p role="status" className="sr-only">
              {copyState === 'copied' ? 'Sonuç panoya kopyalandı.' : ''}
            </p>
          </div>
          <div className="p-4">
            <TemplatePreview parsed={parsed} values={values} />
          </div>
          {copyState === 'manual' && (
            <div className="border-t border-line p-4">
              <label htmlFor="elle-kopyala" className="label">
                Tarayıcı panoya erişime izin vermedi. Metin seçildi; Ctrl+C (Mac'te ⌘+C) ile kopyalayın.
              </label>
              <textarea id="elle-kopyala" ref={manualRef} readOnly className="field min-h-32" value={output} />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
