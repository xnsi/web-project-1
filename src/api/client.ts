import { isBooking, isItemWithRemaining, isList } from '../domain/validation'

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
