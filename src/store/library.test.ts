import { describe, expect, it } from 'vitest'
import { SAMPLE_LIBRARY } from '../data/samples'
import { loadLibrary, type StorageLike } from '../lib/storage'
import { createLibraryStore } from './library'

const memory = (): StorageLike => {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}

const input = { title: 'Deneme', description: '', body: 'Merhaba {{ad}}', tags: [' a ', 'A', 'b'], collectionId: null }

describe('library store', () => {
  it('ilk açılışta örnek paketle başlar ve bunu kaydeder', () => {
    const s = memory()
    const store = createLibraryStore(s)
    expect(store.getState().prompts).toHaveLength(SAMPLE_LIBRARY.prompts.length)
    expect(loadLibrary(s).status).toBe('ok')
  })

  it('prompt ekler, etiketleri normalize eder ve kalıcı yapar', () => {
    const s = memory()
    const store = createLibraryStore(s)
    const r = store.getState().addPrompt(input)
    expect(r.ok).toBe(true)
    const added = store.getState().prompts[0]
    expect(added.tags).toEqual(['a', 'b'])
    const reloaded = loadLibrary(s)
    expect(reloaded.status === 'ok' && reloaded.data.prompts[0].id).toBe(added.id)
  })

  it('geçersiz girdiyi reddeder', () => {
    const store = createLibraryStore(memory())
    const r = store.getState().addPrompt({ ...input, title: '   ' })
    expect(r.ok).toBe(false)
  })

  it('koleksiyon silinince promptları koleksiyonsuz bırakır', () => {
    const store = createLibraryStore(memory())
    store.getState().deleteCollection('ornek-proje')
    const { prompts, collections } = store.getState()
    expect(collections.some((c) => c.id === 'ornek-proje')).toBe(false)
    expect(prompts.filter((p) => p.collectionId === 'ornek-proje')).toHaveLength(0)
    expect(prompts).toHaveLength(SAMPLE_LIBRARY.prompts.length)
  })

  it('aynı adlı ikinci koleksiyonu reddeder', () => {
    const store = createLibraryStore(memory())
    expect(store.getState().addCollection('günlük İŞLER', 'rose').ok).toBe(false)
  })

  it('örnek paketi ikinci kez yüklemek kopya oluşturmaz', () => {
    const store = createLibraryStore(memory())
    expect(store.getState().loadSamples()).toBe(0)
    expect(store.getState().prompts).toHaveLength(SAMPLE_LIBRARY.prompts.length)
  })

  it('kullanım sayısını artırır', () => {
    const store = createLibraryStore(memory())
    store.getState().recordUse('ornek-ozet')
    const p = store.getState().prompts.find((x) => x.id === 'ornek-ozet')!
    expect(p.useCount).toBe(1)
    expect(p.lastUsedAt).not.toBeNull()
  })
})
