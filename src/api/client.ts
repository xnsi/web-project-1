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

async function writeBooking(
  path: string,
  method: 'POST' | 'PATCH',
  body: BookingInput | { status: 'cancelled' },
) {
  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const error = isRecord(data) ? data.error : null
    const reason =
      isRecord(error) && typeof error.message === 'string'
        ? error.message
        : 'Не удалось сохранить изменения.'
    throw new Error(`Ошибка HTTP ${response.status}. ${reason}`)
  }
  if (response.status !== (method === 'POST' ? 201 : 200) || !isBooking(data)) {
    throw new Error('Сервер не подтвердил изменения. Обновите список заявок перед повтором.')
  }
  return data
}

export async function createBooking(input: BookingInput) {
  const booking = await writeBooking('/api/bookings', 'POST', input)
  if (booking.status !== 'active' || booking.itemId !== input.itemId) {
    throw new Error('Сервер не подтвердил запись. Обновите список заявок перед повтором.')
  }
  return booking
}

export async function cancelBooking(id: string) {
  const booking = await writeBooking('/api/bookings/' + encodeURIComponent(id), 'PATCH', {
    status: 'cancelled',
  })
  if (booking.id !== id || booking.status !== 'cancelled') {
    throw new Error('Сервер не подтвердил отмену. Обновите список заявок перед повтором.')
  }
  return booking
}
