import type {
  Booking,
  BookingInput,
  Category,
  Draft,
  Filters,
  Item,
  ItemWithRemaining,
} from '../models/types'

type BookingResult =
  { ok: true; data: BookingInput } | { ok: false; field?: keyof BookingInput; message: string }

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isList<T extends { id: string }>(
  data: unknown,
  valid: (entry: unknown) => entry is T,
): data is T[] {
  return (
    Array.isArray(data) &&
    data.every(valid) &&
    new Set(data.map((entry) => entry.id)).size === data.length
  )
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isCategory(value: unknown): value is Category {
  return value === 'prose' || value === 'nonfiction' || value === 'poetry'
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function hasLength(value: unknown, min: number, max: number): value is string {
  return typeof value === 'string' && value.length >= min && value.length <= max
}

export function isValidQuantity(value: unknown, remaining = Infinity): value is number {
  return isIntegerInRange(value, 1, 5) && value <= remaining
}

const bookingFields = ['itemId', 'name', 'email', 'quantity', 'comment']

function invalid(field: keyof BookingInput, message: string): BookingResult {
  return { ok: false, field, message }
}

export function validateBookingInput(value: unknown, maxQuantity = 5): BookingResult {
  if (!isRecord(value) || Object.keys(value).some((key) => !bookingFields.includes(key))) {
    return { ok: false, message: 'Проверьте состав полей заявки.' }
  }

  const { itemId, quantity, comment = '' } = value
  const name = typeof value.name === 'string' ? value.name.trim() : ''
  const email = typeof value.email === 'string' ? value.email.trim() : ''

  if (!isId(itemId)) return invalid('itemId', 'Выберите встречу.')
  if (!hasLength(name, 2, 60)) return invalid('name', 'Введите имя длиной от 2 до 60 символов.')
  if (email.length > 120 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    return invalid('email', 'Введите адрес в формате name@example.ru до 120 символов.')
  }
  if (!isValidQuantity(quantity, maxQuantity)) {
    return invalid('quantity', `Введите целое число мест от 1 до ${maxQuantity}.`)
  }
  if (!hasLength(comment, 0, 200)) {
    return invalid('comment', 'Комментарий должен быть не длиннее 200 символов.')
  }
  return { ok: true, data: { itemId, name, email, quantity, comment } }
}

export function validateBookingForm(form: FormData): BookingResult {
  const input = Object.fromEntries(form)
  const raw = input.quantity
  const quantity =
    typeof raw === 'string' && /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : undefined
  return validateBookingInput({ ...input, quantity })
}

export function isCancellation(value: unknown): value is { status: 'cancelled' } {
  return isRecord(value) && Object.keys(value).length === 1 && value.status === 'cancelled'
}

export function isItem(value: unknown): value is Item {
  return (
    isRecord(value) &&
    isId(value.id) &&
    typeof value.title === 'string' &&
    hasLength(value.title.trim(), 3, 80) &&
    isCategory(value.category) &&
    hasLength(value.description, 40, 400) &&
    hasLength(value.feature, 1, 80) &&
    isIntegerInRange(value.capacity, 3, 20)
  )
}

export function isItemWithRemaining(value: unknown): value is ItemWithRemaining {
  return (
    isItem(value) && 'remaining' in value && isIntegerInRange(value.remaining, 0, value.capacity)
  )
}

export function isBooking(value: unknown): value is Booking {
  if (!isRecord(value)) return false
  const { id, status, createdAt, ...input } = value
  const result = validateBookingInput(input)
  return (
    result.ok &&
    input.name === result.data.name &&
    input.email === result.data.email &&
    typeof input.comment === 'string' &&
    isId(id) &&
    (status === 'active' || status === 'cancelled') &&
    typeof createdAt === 'string' &&
    Number.isFinite(Date.parse(createdAt)) &&
    new Date(createdAt).toISOString() === createdAt
  )
}

export function isDraft(value: unknown): value is Draft {
  return isRecord(value) && bookingFields.every((key) => typeof value[key] === 'string')
}

export function isFilters(value: unknown): value is Filters {
  return (
    isRecord(value) &&
    typeof value.search === 'string' &&
    (value.category === '' || isCategory(value.category))
  )
}
