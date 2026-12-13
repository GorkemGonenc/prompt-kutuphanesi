import { create } from 'zustand'
import { SAMPLE_LIBRARY } from '../data/samples'
import {
  collectionSchema,
  describeIssues,
  normalizeTags,
  promptSchema,
  type Collection,
  type CollectionColor,
  type LibraryData,
  type Prompt,
} from '../lib/schema'
import { emptyLibrary, loadLibrary, saveLibrary, type StorageLike } from '../lib/storage'
import { newId, nowIso } from '../lib/utils'

export interface PromptInput {
  title: string
  description: string
  body: string
  tags: string[]
  collectionId: string | null
}

export type Result<T = void> = ({ ok: true } & (T extends void ? unknown : { value: T })) | { ok: false; message: string }

export interface Notice {
  kind: 'error' | 'info'
  message: string
}

export interface LibraryState extends LibraryData {
  notice: Notice | null
  addPrompt: (input: PromptInput) => Result<string>
  updatePrompt: (id: string, input: PromptInput) => Result
  deletePrompt: (id: string) => void
  toggleFavorite: (id: string) => void
  recordUse: (id: string) => void
  addCollection: (name: string, color: CollectionColor) => Result<string>
  updateCollection: (id: string, name: string, color: CollectionColor) => Result
  deleteCollection: (id: string) => void
  importLibrary: (data: LibraryData, mode: 'merge' | 'replace') => { added: number; updated: number }
  loadSamples: () => number
  resetAll: () => void
  reloadFromStorage: () => void
  setNotice: (notice: Notice | null) => void
}

function initialState(storage: StorageLike | null | undefined): { data: LibraryData; notice: Notice | null } {
  const result = loadLibrary(storage)
  switch (result.status) {
    case 'ok':
      return { data: result.data, notice: null }
    case 'empty': {
      // İlk açılış: örnek paketle başla ki uygulama boş görünmesin.
      saveLibrary(SAMPLE_LIBRARY, storage)
      return { data: structuredClone(SAMPLE_LIBRARY), notice: null }
    }
    case 'corrupt':
      return { data: emptyLibrary(), notice: { kind: 'error', message: result.message } }
    case 'unavailable':
      return { data: structuredClone(SAMPLE_LIBRARY), notice: { kind: 'error', message: result.message } }
  }
}

export function createLibraryStore(storage?: StorageLike | null) {
  const persist = (data: LibraryData): Notice | null => {
    const saved = saveLibrary(data, storage)
    return saved.ok ? null : { kind: 'error', message: saved.message }
  }

  const { data, notice } = initialState(storage)

  return create<LibraryState>()((set, get) => {
    /** Tüm değişiklikler buradan geçer: state güncellenir ve kalıcı hâle getirilir. */
    const commit = (next: LibraryData) => {
      const error = persist(next)
      set({ ...next, ...(error ? { notice: error } : {}) })
    }
    const snapshot = (): LibraryData => ({ prompts: get().prompts, collections: get().collections })

    const buildPrompt = (input: PromptInput, previous?: Prompt): Result<Prompt> => {
      const now = nowIso()
      const collectionExists =
        input.collectionId === null || get().collections.some((c) => c.id === input.collectionId)
      const candidate: Prompt = {
        id: previous?.id ?? newId(),
        title: input.title.trim(),
        description: input.description.trim(),
        body: input.body,
        tags: normalizeTags(input.tags),
        collectionId: collectionExists ? input.collectionId : null,
        favorite: previous?.favorite ?? false,
        useCount: previous?.useCount ?? 0,
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
        lastUsedAt: previous?.lastUsedAt ?? null,
      }
      const parsed = promptSchema.safeParse(candidate)
      return parsed.success ? { ok: true, value: parsed.data } : { ok: false, message: describeIssues(parsed.error) }
    }

    return {
      ...data,
      notice,

      addPrompt: (input) => {
        const built = buildPrompt(input)
        if (!built.ok) return built
        const current = snapshot()
        commit({ ...current, prompts: [built.value, ...current.prompts] })
        return { ok: true, value: built.value.id }
      },

      updatePrompt: (id, input) => {
        const current = snapshot()
        const previous = current.prompts.find((p) => p.id === id)
        if (!previous) return { ok: false, message: 'Prompt bulunamadı.' }
        const built = buildPrompt(input, previous)
        if (!built.ok) return built
        commit({ ...current, prompts: current.prompts.map((p) => (p.id === id ? built.value : p)) })
        return { ok: true }
      },

      deletePrompt: (id) => {
        const current = snapshot()
        commit({ ...current, prompts: current.prompts.filter((p) => p.id !== id) })
      },

      toggleFavorite: (id) => {
        const current = snapshot()
        commit({
          ...current,
          prompts: current.prompts.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)),
        })
      },

      recordUse: (id) => {
        const current = snapshot()
        const now = nowIso()
        commit({
          ...current,
          prompts: current.prompts.map((p) =>
            p.id === id ? { ...p, useCount: p.useCount + 1, lastUsedAt: now } : p,
          ),
        })
      },

      addCollection: (name, color) => {
        const current = snapshot()
        const trimmed = name.trim()
        if (current.collections.some((c) => c.name.toLocaleLowerCase('tr') === trimmed.toLocaleLowerCase('tr'))) {
          return { ok: false, message: 'Bu adda bir koleksiyon zaten var.' }
        }
        const parsed = collectionSchema.safeParse({ id: newId(), name: trimmed, color, createdAt: nowIso() })
        if (!parsed.success) return { ok: false, message: describeIssues(parsed.error) }
        commit({ ...current, collections: [...current.collections, parsed.data] })
        return { ok: true, value: parsed.data.id }
      },

      updateCollection: (id, name, color) => {
        const current = snapshot()
        const previous = current.collections.find((c) => c.id === id)
        if (!previous) return { ok: false, message: 'Koleksiyon bulunamadı.' }
        const trimmed = name.trim()
        if (
          current.collections.some(
            (c) => c.id !== id && c.name.toLocaleLowerCase('tr') === trimmed.toLocaleLowerCase('tr'),
          )
        ) {
          return { ok: false, message: 'Bu adda bir koleksiyon zaten var.' }
        }
        const parsed = collectionSchema.safeParse({ ...previous, name: trimmed, color })
        if (!parsed.success) return { ok: false, message: describeIssues(parsed.error) }
        commit({ ...current, collections: current.collections.map((c) => (c.id === id ? parsed.data : c)) })
        return { ok: true }
      },

      deleteCollection: (id) => {
        const current = snapshot()
        // Koleksiyon silinince içindeki promptlar silinmez, "koleksiyonsuz" olur.
        commit({
          collections: current.collections.filter((c) => c.id !== id),
          prompts: current.prompts.map((p) => (p.collectionId === id ? { ...p, collectionId: null } : p)),
        })
      },

      importLibrary: (incoming, mode) => {
        if (mode === 'replace') {
          commit(structuredClone(incoming))
          return { added: incoming.prompts.length, updated: 0 }
        }
        const current = snapshot()
        let added = 0
        let updated = 0
        const prompts = new Map(current.prompts.map((p) => [p.id, p]))
        for (const p of incoming.prompts) {
          const existing = prompts.get(p.id)
          if (!existing) {
            prompts.set(p.id, p)
            added++
          } else if (p.updatedAt > existing.updatedAt) {
            prompts.set(p.id, p)
            updated++
          }
        }
        const collections = new Map<string, Collection>(current.collections.map((c) => [c.id, c]))
        for (const c of incoming.collections) if (!collections.has(c.id)) collections.set(c.id, c)
        commit({ prompts: [...prompts.values()], collections: [...collections.values()] })
        return { added, updated }
      },

      loadSamples: () => get().importLibrary(structuredClone(SAMPLE_LIBRARY), 'merge').added,

      resetAll: () => commit(emptyLibrary()),

      reloadFromStorage: () => {
        const result = loadLibrary(storage)
        if (result.status === 'ok') set({ ...result.data })
        else if (result.status === 'empty') set(emptyLibrary())
      },

      setNotice: (n) => set({ notice: n }),
    }
  })
}

export const useLibrary = createLibraryStore()
