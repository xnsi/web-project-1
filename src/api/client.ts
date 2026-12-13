import { isBooking, isItemWithRemaining, isList, isRecord } from '../domain/validation'
import type { BookingInput } from '../models/types'

async function getList<T extends { id: string }>(
  path: string,
  isEntry: (value: unknown) => value is T,
): Promise<T[]> {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`Ошибка HTTP ${response.status}.`)

  const data: unknown = await response.json()
  if (!isList(data, isEntry)) throw new Error('Неверные данные сервера.')
  return data
}

export function getItems() {
  return getList('/api/items', isItemWithRemaining)
}

export function getBookings() {
  return getList('/api/bookings', isBooking)
}

export async function createBooking(input: BookingInput) {
  const response = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const error = isRecord(data) ? data.error : null
    const reason =
      isRecord(error) && typeof error.message === 'string'
        ? error.message
        : 'Не удалось создать заявку.'
    throw new Error(`Ошибка HTTP ${response.status}. ${reason}`)
  }
  if (
    response.status !== 201 ||
    !isBooking(data) ||
    data.status !== 'active' ||
    data.itemId !== input.itemId
  ) {
    throw new Error('Сервер не подтвердил запись. Обновите список заявок перед повтором.')
  }
  return data
}
