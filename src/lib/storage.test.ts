import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { SAMPLE_LIBRARY } from '../data/samples'
import type { LibraryData } from './schema'
import {
  decodeEnvelope,
  encodeEnvelope,
  loadLibrary,
  migrate,
  saveLibrary,
  STORAGE_KEY,
  type StorageLike,
} from './storage'

class MemoryStorage implements StorageLike {
  map = new Map<string, string>()
  failWith: Error | null = null
  getItem(key: string) {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string) {
    if (this.failWith) throw this.failWith
    this.map.set(key, value)
  }
  removeItem(key: string) {
    this.map.delete(key)
  }
}

const sample: LibraryData = structuredClone(SAMPLE_LIBRARY)

describe('storage', () => {
  it('Zod JIT kapalı: sıkı CSP altında eval denemesi yapılmaz', () => {
    expect(z.config().jitless).toBe(true)
  })

  it('boş depoda "empty" döner', () => {
    expect(loadLibrary(new MemoryStorage())).toEqual({ status: 'empty' })
  })

  it('kaydedilen veriyi aynen geri okur', () => {
    const s = new MemoryStorage()
    expect(saveLibrary(sample, s)).toEqual({ ok: true })
    expect(loadLibrary(s)).toEqual({ status: 'ok', data: sample })
  })

  it('bozuk JSON\'u silmeden yedekler', () => {
    const s = new MemoryStorage()
    s.map.set(STORAGE_KEY, '{bozuk')
    const r = loadLibrary(s)
    expect(r.status).toBe('corrupt')
    const backups = [...s.map.keys()].filter((k) => k.includes(':corrupt-'))
    expect(backups).toHaveLength(1)
    expect(s.map.get(backups[0])).toBe('{bozuk')
  })

  it('şemaya uymayan veriyi reddeder', () => {
    const s = new MemoryStorage()
    const bad = JSON.parse(encodeEnvelope(sample))
    bad.data.prompts[0].title = ''
    s.map.set(STORAGE_KEY, JSON.stringify(bad))
    expect(loadLibrary(s).status).toBe('corrupt')
  })

  it('bilinmeyen ek alanları (ör. __proto__ / script) kabul etmez', () => {
    const bad = JSON.parse(encodeEnvelope(sample))
    bad.data.prompts[0].onclick = 'alert(1)'
    expect('error' in decodeEnvelope(JSON.stringify(bad))).toBe(true)
  })

  it('başka uygulamaya ait JSON\'u reddeder', () => {
    const r = decodeEnvelope(JSON.stringify({ prompts: [] }))
    expect('error' in r && r.error).toContain('yedeği değil')
  })

  it('daha yeni sürümü ve eksik geçiş adımını reddeder', () => {
    expect(migrate(99, {})).toHaveProperty('error')
    expect(migrate(1, { a: 1 })).toEqual({ data: { a: 1 } })
  })

  it('kota hatasını anlaşılır mesaja çevirir', () => {
    const s = new MemoryStorage()
    s.failWith = new DOMException('dolu', 'QuotaExceededError')
    const r = saveLibrary(sample, s)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.message).toContain('dolu')
  })

  it('depolama yoksa "unavailable" döner', () => {
    expect(loadLibrary(null).status).toBe('unavailable')
  })

  it('kopya kimlikleri ve kayıp koleksiyon bağlarını onarır', () => {
    const data = structuredClone(sample)
    data.prompts.push(structuredClone(data.prompts[0]))
    data.prompts[1].collectionId = 'olmayan'
    const r = decodeEnvelope(encodeEnvelope(data))
    expect('data' in r).toBe(true)
    if ('data' in r) {
      expect(r.data.prompts).toHaveLength(sample.prompts.length)
      expect(r.data.prompts[1].collectionId).toBeNull()
    }
  })
})
