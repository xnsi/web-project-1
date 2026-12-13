import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { json } from 'node:stream/consumers'
import { remainingSeats } from '../src/domain/availability.ts'
import { isCancellation, isValidQuantity, validateBookingInput } from '../src/domain/validation.ts'
import { initData, readData, saveData } from './storage.mjs'

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data))
}

function fail(res, status, code, message) {
  send(res, status, { error: { code, message } })
}

function getData(res, resource, id) {
  const { items, bookings } = readData()
  if (resource === 'bookings') {
    bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return send(res, 200, bookings)
  }

  const withRemaining = (item) => ({ ...item, remaining: remainingSeats(item, bookings) })
  if (!id) return send(res, 200, items.map(withRemaining))
  const item = items.find((item) => item.id === id)
  if (!item) return fail(res, 404, 'NOT_FOUND', 'Встреча не найдена.')
  send(res, 200, withRemaining(item))
}

function createBooking(res, body) {
  const result = validateBookingInput(body)
  if (!result.ok) return fail(res, 400, 'VALIDATION_ERROR', result.message)

  const data = readData()
  const item = data.items.find((item) => item.id === result.data.itemId)
  if (!item) return fail(res, 404, 'NOT_FOUND', 'Встреча не найдена.')
  const remaining = remainingSeats(item, data.bookings)
  if (!isValidQuantity(result.data.quantity, remaining)) {
    return fail(res, 409, 'CAPACITY_EXCEEDED', 'Недостаточно мест. Осталось: ' + remaining)
  }

  const booking = {
    ...result.data,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: 'active',
  }
  data.bookings.unshift(booking)
  saveData(data)
  send(res, 201, booking)
}

function cancelBooking(res, id, body) {
  if (!isCancellation(body)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Для отмены передайте только статус cancelled.')
  }
  const data = readData()
  const booking = data.bookings.find((booking) => booking.id === id)
  if (!booking) return fail(res, 404, 'NOT_FOUND', 'Заявка не найдена.')
  if (booking.status === 'active') {
    booking.status = 'cancelled'
    saveData(data)
  }
  send(res, 200, booking)
}

async function handleApi(req, res) {
  const path = req.url.split('?')[0]
  const match = /^\/api\/(items|bookings)(?:\/([^/]+))?$/.exec(path)
  if (!match) return fail(res, 404, 'NOT_FOUND', 'Маршрут не найден.')
  const [, resource, id] = match
  const allowed = resource === 'items' ? ['GET'] : id ? ['PATCH'] : ['GET', 'POST']
  if (!allowed.includes(req.method)) {
    res.setHeader('Allow', allowed.join(', '))
    return fail(res, 405, 'METHOD_NOT_ALLOWED', 'Метод не поддерживается.')
  }

  if (req.method === 'GET') return getData(res, resource, id)
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase()
  if (type !== 'application/json') {
    return fail(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Ожидается application/json.')
  }
  let body
  try {
    body = await json(req)
  } catch {
    return fail(res, 400, 'INVALID_JSON', 'Не удалось прочитать JSON.')
  }

  if (req.method === 'POST') return createBooking(res, body)
  cancelBooking(res, id, body)
}

const reset = process.argv[2] === '--seed'
try {
  initData(reset)
} catch (error) {
  console.error('Ошибка инициализации данных клуба.', error)
  process.exitCode = 1
}

if (!reset) {
  const port = Number(process.env.PORT || 3000)
  const server = createServer(async (req, res) => {
    try {
      await handleApi(req, res)
    } catch (error) {
      console.error(error)
      fail(res, 500, 'STORAGE_ERROR', 'Не удалось прочитать или сохранить данные клуба.')
    }
  })
  server.on('error', (error) => {
    console.error('Ошибка сервера.', error)
    process.exitCode = 1
  })
  server.listen(port, '127.0.0.1', () =>
    console.log('Сервер запущен на порту ' + server.address().port),
  )
}
