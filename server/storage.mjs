import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, lstatSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { remainingSeats } from '../src/domain/availability.ts'
import { isBooking, isItem, isList } from '../src/domain/validation.ts'

const file = process.env.DATA_FILE || '.runtime/data.json'
const seed = new URL('../data/seed.json', import.meta.url)

export function readData(path = file) {
  const { items, bookings } = JSON.parse(readFileSync(path, 'utf8'))
  if (!isList(items, isItem) || !isList(bookings, isBooking)) {
    throw new Error('Неверный формат каталога или заявок.')
  }

  const itemIds = new Set(items.map((item) => item.id))
  if (
    bookings.some((booking) => !itemIds.has(booking.itemId)) ||
    items.some((item) => 'remaining' in item || remainingSeats(item, bookings) < 0)
  ) {
    throw new Error('Нарушена целостность данных клуба.')
  }
  return { items, bookings }
}

export function saveData(data) {
  const temp = file + '.' + randomUUID() + '.tmp'
  try {
    writeFileSync(temp, JSON.stringify(data, null, 2) + '\n')
    renameSync(temp, file)
  } catch (error) {
    rmSync(temp, { force: true })
    throw error
  }
}

export function initData(reset = false) {
  if (!reset && lstatSync(file, { throwIfNoEntry: false })) return
  mkdirSync(dirname(file), { recursive: true })
  saveData(readData(seed))
}
