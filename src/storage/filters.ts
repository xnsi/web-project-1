import { isFilters } from '../domain/validation'
import type { Filters } from '../models/types'

const key = 'club.filters'

export function readFilters(): Filters | null {
  const raw = sessionStorage.getItem(key)
  if (raw === null) return null
  const filters: unknown = JSON.parse(raw)
  if (!isFilters(filters)) throw new SyntaxError('Неверный формат фильтров.')
  return filters
}

export function saveFilters(filters: Filters) {
  if (filters.search || filters.category) {
    sessionStorage.setItem(key, JSON.stringify(filters))
  } else {
    sessionStorage.removeItem(key)
  }
}
