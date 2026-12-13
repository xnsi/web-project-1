import { afterEach, expect, test, vi } from 'vitest'
import { createBooking, getBookings } from '../src/api/client'
import { remainingSeats } from '../src/domain/availability'
import {
  isBooking,
  isValidQuantity,
  validateBookingForm,
  validateBookingInput,
} from '../src/domain/validation'
import type { Booking, Item } from '../src/models/types'

const item: Item = {
  id: 'item-a',
  title: 'Письма из соседней комнаты',
  category: 'prose',
  description: 'Обсуждаем переписку двух сестёр, живущих в одной квартире.',
  feature: 'О чём сёстры умалчивают в записках?',
  capacity: 5,
}

const input = { itemId: item.id, name: 'Оля', email: 'o@example.org', quantity: 2, comment: '' }
const booking: Booking = {
  ...input,
  id: 'a1',
  status: 'active',
  createdAt: '2026-01-01T10:00:00.000Z',
}

test('U1: без заявок доступна вся ёмкость', () => {
  expect(remainingSeats(item, [])).toBe(5)
})

test('U1: учитываются только активные заявки этой встречи, исходные данные сохранены', () => {
  const bookings: Booking[] = [
    booking,
    { ...booking, id: 'a2', quantity: 1 },
    { ...booking, id: 'a3', status: 'cancelled' },
    { ...booking, id: 'b1', itemId: 'item-b' },
  ]
  const before = structuredClone(bookings)
  expect(remainingSeats(item, bookings)).toBe(2)
  expect(bookings).toEqual(before)
})

test.each([
  [1, 8, true],
  [5, 8, true],
  [0, 8, false],
  [2.5, 8, false],
  [6, 8, false],
  [2, 2, true],
  [3, 2, false],
  [1, 0, false],
])('U2: запрос %s при остатке %s', (quantity, remaining, allowed) => {
  expect(isValidQuantity(quantity, remaining)).toBe(allowed)
})

test('U3: форма отличает пустое количество от числа с пробелами', () => {
  const form = new FormData()
  for (const [key, value] of Object.entries(input)) form.set(key, String(value))
  form.set('quantity', '  ')
  expect(validateBookingForm(form)).toMatchObject({ ok: false, field: 'quantity' })
  form.set('quantity', ' 2 ')
  expect(validateBookingForm(form)).toEqual({ ok: true, data: input })
})

test('U3: API отклоняет строковое количество и неизвестный статус', () => {
  expect(validateBookingInput({ ...input, quantity: '2' }).ok).toBe(false)
  expect(isBooking({ ...booking, status: 'pending' })).toBe(false)
})

afterEach(() => vi.unstubAllGlobals())

test('U4: клиент разбирает список заявок', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([booking])))
  await expect(getBookings()).resolves.toEqual([booking])
})

test('U4: отказ HTTP 409 сохраняет причину и не повторяет POST', async () => {
  const error = { code: 'CAPACITY_EXCEEDED', message: 'Недостаточно мест.' }
  const transport = vi.fn().mockResolvedValue(Response.json({ error }, { status: 409 }))
  vi.stubGlobal('fetch', transport)
  await expect(createBooking(input)).rejects.toThrow('Ошибка HTTP 409. Недостаточно мест.')
  expect(transport).toHaveBeenCalledTimes(1)
})

test('U4: клиент сообщает об отказе сети', async () => {
  const error = new TypeError('Нет связи')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error))
  await expect(getBookings()).rejects.toBe(error)
})
