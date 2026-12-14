import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ConfirmButton, Dot } from '../components/ui'
import { COLOR_CLASS, COLOR_LABEL } from '../lib/colors'
import { COLLECTION_COLORS, LIMITS, type Collection, type CollectionColor, type LibraryData } from '../lib/schema'
import { decodeEnvelope, encodeEnvelope, MAX_IMPORT_BYTES } from '../lib/storage'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { downloadText } from '../lib/utils'
import { useLibrary } from '../store/library'

function ColorPicker({ value, onChange, name }: { value: CollectionColor; onChange: (c: CollectionColor) => void; name: string }) {
  return (
    <fieldset className="flex gap-1.5">
      <legend className="sr-only">Renk</legend>
      {COLLECTION_COLORS.map((c) => (
        <label key={c} className="cursor-pointer" title={COLOR_LABEL[c]}>
          <input type="radio" name={name} value={c} checked={value === c} onChange={() => onChange(c)} className="peer sr-only" />
          <span className={`block size-6 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[5px] peer-focus-visible:outline-ink ${COLOR_CLASS[c]}`} />
          <span className="sr-only">{COLOR_LABEL[c]}</span>
        </label>
      ))}
    </fieldset>
  )
}

function CollectionRow({ collection, count }: { collection: Collection; count: number }) {
  const updateCollection = useLibrary((s) => s.updateCollection)
  const deleteCollection = useLibrary((s) => s.deleteCollection)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(collection.name)
  const [color, setColor] = useState(collection.color)
  const [error, setError] = useState<string | null>(null)

  const onSave = (e: FormEvent) => {
    e.preventDefault()
    const r = updateCollection(collection.id, name, color)
    if (!r.ok) return setError(r.message)
    setError(null)
    setEditing(false)
  }

  if (editing) {
    return (
      <li className="px-4 py-3">
        <form onSubmit={onSave} className="flex flex-wrap items-center gap-3">
          <label className="min-w-48 flex-1">
            <span className="sr-only">Koleksiyon adı</span>
            <input className="field" value={name} maxLength={LIMITS.collectionName} onChange={(e) => setName(e.target.value)} autoFocus />
          </label>
          <ColorPicker value={color} onChange={setColor} name={`renk-${collection.id}`} />
          <button type="submit" className="btn-primary">
            Kaydet
          </button>
          <button type="button" className="btn-ghost" onClick={() => { setEditing(false); setName(collection.name); setColor(collection.color); setError(null) }}>
            Vazgeç
          </button>
        </form>
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      </li>
    )
  }

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <Dot color={collection.color} />
      <span className="font-medium">{collection.name}</span>
      <span className="text-sm text-ink-soft">{count} prompt</span>
      <span className="ml-auto flex gap-2">
        <button type="button" className="btn-ghost px-3 py-1.5" onClick={() => setEditing(true)}>
          Düzenle
        </button>
        <ConfirmButton className="btn-danger px-3 py-1.5" confirmLabel="Eminim, sil" onConfirm={() => deleteCollection(collection.id)}>
          Sil
        </ConfirmButton>
      </span>
    </li>
  )
}

export function CollectionsPage() {
  const collections = useLibrary((s) => s.collections)
  const prompts = useLibrary((s) => s.prompts)
  const addCollection = useLibrary((s) => s.addCollection)
  const importLibrary = useLibrary((s) => s.importLibrary)
  const loadSamples = useLibrary((s) => s.loadSamples)
  const resetAll = useLibrary((s) => s.resetAll)
  useDocumentTitle('Koleksiyonlar ve yedek')

  const [name, setName] = useState('')
  const [color, setColor] = useState<CollectionColor>('indigo')
  const [addError, setAddError] = useState<string | null>(null)

  const [pending, setPending] = useState<LibraryData | null>(null)
  const [backupMessage, setBackupMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    const r = addCollection(name, color)
    if (!r.ok) return setAddError(r.message)
    setAddError(null)
    setName('')
  }

  const onExport = () => {
    const date = new Date().toISOString().slice(0, 10)
    downloadText(`prompt-kutuphanesi-${date}.json`, encodeEnvelope({ prompts, collections }))
    setBackupMessage({ kind: 'ok', text: `${prompts.length} prompt ve ${collections.length} koleksiyon dışa aktarıldı.` })
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setPending(null)
    if (!file) return
    if (file.size > MAX_IMPORT_BYTES) {
      return setBackupMessage({ kind: 'error', text: 'Dosya 1 MB sınırını aşıyor.' })
    }
    const decoded = decodeEnvelope(await file.text())
    if ('error' in decoded) return setBackupMessage({ kind: 'error', text: decoded.error })
    setPending(decoded.data)
    setBackupMessage(null)
  }

  const applyImport = (mode: 'merge' | 'replace') => {
    if (!pending) return
    const r = importLibrary(pending, mode)
    setPending(null)
    setBackupMessage({
      kind: 'ok',
      text: mode === 'replace' ? `Kütüphane yedekle değiştirildi (${r.added} prompt).` : `${r.added} prompt eklendi, ${r.updated} prompt güncellendi.`,
    })
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="koleksiyon-baslik" className="space-y-4">
        <h1 id="koleksiyon-baslik" className="text-2xl font-bold">
          Koleksiyonlar
        </h1>
        <form onSubmit={onAdd} className="space-y-3 rounded-lg border border-line bg-surface p-4">
          <label className="block">
            <span className="label">Yeni koleksiyon</span>
            <input className="field" value={name} maxLength={LIMITS.collectionName} placeholder="ör. Kod incelemesi" onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <ColorPicker value={color} onChange={setColor} name="yeni-renk" />
            <button type="submit" className="btn-primary ml-auto" disabled={!name.trim()}>
              Koleksiyon ekle
            </button>
          </div>
          {addError && <p role="alert" className="text-sm text-danger">{addError}</p>}
        </form>

        {collections.length === 0 ? (
          <p className="text-ink-soft">Henüz koleksiyon yok. Promptlarınızı konuya göre gruplamak için bir tane ekleyin.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {collections.map((c) => (
              <CollectionRow key={c.id} collection={c} count={prompts.filter((p) => p.collectionId === c.id).length} />
            ))}
          </ul>
        )}
        <p className="text-sm text-ink-soft">Bir koleksiyonu silmek içindeki promptları silmez; promptlar koleksiyonsuz kalır.</p>
      </section>

      <section aria-labelledby="yedek-baslik" className="space-y-4">
        <h2 id="yedek-baslik" className="text-2xl font-bold">
          Yedek
        </h2>
        <div className="space-y-3 rounded-lg border border-line bg-surface p-4">
          <p className="text-sm text-ink-soft">
            Veriler yalnızca bu tarayıcıda durur. Tarayıcı verisi silinirse kaybolur; başka bir cihaza taşımak için JSON olarak dışa aktarın.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={onExport}>
              JSON olarak dışa aktar
            </button>
            <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
              Yedekten içe aktar
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={onFile} />
          </div>

          {pending && (
            <div className="rounded-md border border-mark-strong bg-mark/20 p-3 text-sm">
              <p>
                Yedekte {pending.prompts.length} prompt ve {pending.collections.length} koleksiyon var. Nasıl içe aktarılsın?
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn-primary" onClick={() => applyImport('merge')}>
                  Mevcutlarla birleştir
                </button>
                <ConfirmButton className="btn-danger" confirmLabel="Eminim, değiştir" onConfirm={() => applyImport('replace')}>
                  Tümünü yedekle değiştir
                </ConfirmButton>
                <button type="button" className="btn-ghost" onClick={() => setPending(null)}>
                  Vazgeç
                </button>
              </div>
            </div>
          )}

          {backupMessage && (
            <p role={backupMessage.kind === 'error' ? 'alert' : 'status'} className={`text-sm ${backupMessage.kind === 'error' ? 'text-danger' : 'text-ink'}`}>
              {backupMessage.text}
            </p>
          )}
        </div>

        <div className="space-y-3 rounded-lg border border-line bg-surface p-4">
          <h3 className="font-semibold">Örnek paket</h3>
          <p className="text-sm text-ink-soft">
            Bu uygulamayı yaparken kullandığım promptlar: planlama, bileşen üretimi, hata ayıklama, test ve README. Silinmiş örnekleri geri getirir, mevcutları değiştirmez.
          </p>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              const added = loadSamples()
              setBackupMessage({ kind: 'ok', text: added ? `${added} örnek prompt eklendi.` : 'Örneklerin hepsi zaten kütüphanede.' })
            }}
          >
            Örnek paketi yükle
          </button>
        </div>

        <div className="space-y-3 rounded-lg border border-danger/30 bg-surface p-4">
          <h3 className="font-semibold text-danger">Tüm verileri sil</h3>
          <p className="text-sm text-ink-soft">Bütün promptlar ve koleksiyonlar bu tarayıcıdan silinir. Geri alınamaz; önce dışa aktarın.</p>
          <ConfirmButton
            confirmLabel="Eminim, her şeyi sil"
            onConfirm={() => {
              resetAll()
              setBackupMessage({ kind: 'ok', text: 'Kütüphane temizlendi.' })
            }}
          >
            Tüm verileri sil
          </ConfirmButton>
        </div>
      </section>
    </div>
  )
}
