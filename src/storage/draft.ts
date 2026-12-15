import { isDraft } from '../domain/validation'
import type { Draft } from '../models/types'

const key = 'club.draft:defense'

export function readDraft(): Draft | null {
  const raw = localStorage.getItem(key)
  if (raw === null) return null
  const draft: unknown = JSON.parse(raw)
  if (!isDraft(draft)) throw new SyntaxError('Неверный формат черновика.')
  return draft
}

export function saveDraft(draft: Draft) {
  localStorage.setItem(key, JSON.stringify(draft))
}

export function removeDraft() {
  localStorage.removeItem(key)
}
