import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { TemplatePreview } from '../components/TemplatePreview'
import { ConfirmButton } from '../components/ui'
import { LIMITS } from '../lib/schema'
import { parseTemplate, type VariableKind } from '../lib/template'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { useLibrary } from '../store/library'
import { NotFoundPage } from './NotFoundPage'

const KIND_LABEL: Record<VariableKind, string> = {
  text: 'Kısa metin',
  long: 'Uzun metin',
  select: 'Seçim listesi',
}

const SYNTAX: [string, string][] = [
  ['{{konu}}', 'kısa metin alanı'],
  ['{{dil=Türkçe}}', 'varsayılan değerli alan'],
  ['{{kod:uzun}}', 'çok satırlı alan'],
  ['{{ton:resmi|samimi}}', 'açılır liste'],
  ['\\{{ ... }}', 'değişken sayılmaz, olduğu gibi kalır'],
]

export function EditorPage() {
  const { id } = useParams()
  // Yeni ↔ düzenle arasında geçişte formun eski durumu taşımaması için key kullanılır.
  return <EditorForm key={id ?? 'yeni'} id={id} />
}

function EditorForm({ id }: { id: string | undefined }) {
  const navigate = useNavigate()
  const existing = useLibrary((s) => (id ? s.prompts.find((p) => p.id === id) : undefined))
  const collections = useLibrary((s) => s.collections)
  const addPrompt = useLibrary((s) => s.addPrompt)
  const updatePrompt = useLibrary((s) => s.updatePrompt)
  const deletePrompt = useLibrary((s) => s.deletePrompt)

  const [title, setTitle] = useState(existing?.title ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [body, setBody] = useState(existing?.body ?? '')
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '')
  const [collectionId, setCollectionId] = useState<string>(existing?.collectionId ?? '')
  const [error, setError] = useState<string | null>(null)

  const parsed = useMemo(() => parseTemplate(body), [body])
  useDocumentTitle(!id ? 'Yeni prompt' : existing ? `Düzenle: ${existing.title}` : undefined)

  if (id && !existing) return <NotFoundPage message="Düzenlemek istediğiniz prompt bulunamadı. Silinmiş olabilir." />

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setError('Başlık boş olamaz.')
    if (!body.trim()) return setError('Prompt metni boş olamaz.')
    const input = {
      title,
      description,
      body,
      tags: tags.split(','),
      collectionId: collectionId || null,
    }
    if (existing) {
      const result = updatePrompt(existing.id, input)
      if (!result.ok) return setError(result.message)
      navigate(`/prompt/${existing.id}`)
    } else {
      const result = addPrompt(input)
      if (!result.ok) return setError(result.message)
      navigate(`/prompt/${result.value}`)
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" noValidate>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{existing ? 'Promptu düzenle' : 'Yeni prompt'}</h1>

        <label className="block">
          <span className="label">Başlık</span>
          <input className="field" value={title} maxLength={LIMITS.title} required onChange={(e) => setTitle(e.target.value)} />
        </label>

        <label className="block">
          <span className="label">
            Açıklama <span className="font-normal text-ink-soft">(isteğe bağlı)</span>
          </span>
          <input className="field" value={description} maxLength={LIMITS.description} onChange={(e) => setDescription(e.target.value)} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Koleksiyon</span>
            <select className="field" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
              <option value="">Koleksiyonsuz</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">
              Etiketler <span className="font-normal text-ink-soft">(virgülle ayırın)</span>
            </span>
            <input className="field" value={tags} placeholder="ör. e-posta, iş" onChange={(e) => setTags(e.target.value)} />
          </label>
        </div>

        <div>
          <label className="block">
            <span className="label">Prompt metni</span>
            <textarea
              className="field min-h-72 resize-y font-doc text-[1.02rem] leading-7"
              value={body}
              maxLength={LIMITS.body}
              required
              spellCheck={false}
              aria-describedby="govde-sayac"
              placeholder={'ör. {{alıcı}} kişisine {{konu}} hakkında {{ton:resmi|samimi}} bir e-posta yaz.'}
              onChange={(e) => setBody(e.target.value)}
            />
          </label>
          {/* Sayaç etiketin dışında: alan adı "Prompt metni" olarak okunur, sayaç açıklama olarak. */}
          <p id="govde-sayac" className="mt-1 text-right text-xs text-ink-soft">
            {body.length.toLocaleString('tr-TR')} / {LIMITS.body.toLocaleString('tr-TR')} karakter
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/8 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-primary">
            {existing ? 'Değişiklikleri kaydet' : 'Promptu kaydet'}
          </button>
          <Link to={existing ? `/prompt/${existing.id}` : '/'} className="btn-ghost">
            Vazgeç
          </Link>
          {existing && (
            <span className="ml-auto">
              <ConfirmButton
                onConfirm={() => {
                  deletePrompt(existing.id)
                  navigate('/')
                }}
              >
                Promptu sil
              </ConfirmButton>
            </span>
          )}
        </div>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-4 lg:self-start" aria-label="Algılanan değişkenler">
        <section className="rounded-lg border border-line bg-surface p-4">
          <h2 className="font-semibold">Form alanları</h2>
          {parsed.variables.length === 0 ? (
            <p className="mt-1 text-sm text-ink-soft">Henüz değişken yok. Metinde değişen yerleri süslü parantezle işaretleyin.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {parsed.variables.map((v) => (
                <li key={v.name} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="slot font-medium">{v.name}</span>
                  <span className="text-ink-soft">
                    {KIND_LABEL[v.kind]}
                    {v.kind === 'select' && `: ${v.options.join(', ')}`}
                    {v.kind !== 'select' && v.defaultValue && `, varsayılan "${v.defaultValue}"`}
                    {v.occurrences > 1 && `, ${v.occurrences} yerde`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {parsed.warnings.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm text-danger" aria-live="polite">
              {parsed.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-line bg-surface p-4">
          <h2 className="font-semibold">Yazım kuralları</h2>
          <dl className="mt-2 space-y-1.5 text-sm">
            {SYNTAX.map(([code, desc]) => (
              <div key={code} className="flex flex-wrap gap-x-2">
                <dt>
                  <code className="rounded bg-paper px-1">{code}</code>
                </dt>
                <dd className="text-ink-soft">{desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        {body.trim() && (
          <section className="rounded-lg border border-line bg-surface p-4">
            <h2 className="mb-2 font-semibold">Önizleme</h2>
            <TemplatePreview parsed={parsed} className="max-h-64 overflow-auto text-sm" scrollLabel="Önizleme metni" />
          </section>
        )}
      </aside>
    </form>
  )
}
