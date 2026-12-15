import { cancelBooking, createBooking, getBookings, getItems } from '../api/client'
import { categories, ItemCard } from '../components/item-card'
import { isFilters } from '../domain/validation'
import type { Booking, BookingStatus, ItemWithRemaining } from '../models/types'
import { readFilters, saveFilters } from '../storage/filters'
import { form, formStatus, readBooking, resetForm, setupForm } from './form'

const catalog = document.getElementById('items')!
const search = document.querySelector<HTMLInputElement>('#search')!
const category = document.querySelector<HTMLSelectElement>('#category')!
const reset = document.querySelector<HTMLButtonElement>('#reset-filters')!
const reload = document.querySelector<HTMLButtonElement>('#reload')!
const selectedId = document.querySelector<HTMLInputElement>('[name="itemId"]')!
const details = document.getElementById('details')!
const fields = form.querySelector('fieldset')!
const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!
const filterStorage = document.getElementById('filter-storage')!
const formItem = document.getElementById('form-item')!
const catalogStatus = document.getElementById('catalog-status')!
const list = document.getElementById('booking-list')!
const bookingsStatus = document.getElementById('bookings-status')!
let items: ItemWithRemaining[] = []

function renderCatalog() {
  reset.disabled = !search.value && !category.value
  const query = search.value.trim().toLowerCase()
  const matches = items.filter(
    (item) =>
      (!category.value || item.category === category.value) &&
      (item.title.toLowerCase().includes(query) || item.description.toLowerCase().includes(query)),
  )
  document.getElementById('count')!.textContent = String(matches.length)
  document.getElementById('filter-status')!.textContent =
    items.length > 0 && matches.length === 0
      ? 'По этим фильтрам встреч нет. Измените запрос или сбросьте фильтры.'
      : ''
  catalog.replaceChildren(
    ...matches.map((item) => {
      const card = new ItemCard()
      card.item = item
      card.selected = item.id === selectedId.value
      return card
    }),
  )
}

function changeFilters() {
  renderCatalog()
  const filters = { search: search.value, category: category.value }
  if (!isFilters(filters)) return
  try {
    saveFilters(filters)
    filterStorage.textContent = ''
  } catch {
    filterStorage.textContent = 'Не удалось сохранить фильтры в этой вкладке.'
  }
}

function restoreFilters() {
  try {
    const filters = readFilters()
    if (!filters) return
    search.value = filters.search
    category.value = filters.category
    reset.disabled = false
  } catch (error) {
    filterStorage.textContent =
      error instanceof SyntaxError
        ? 'Сохранённые фильтры повреждены. Выберите их заново.'
        : 'Хранилище фильтров недоступно.'
  }
}

function showDetails(item: ItemWithRemaining) {
  selectedId.value = item.id
  formItem.textContent = 'Встреча: ' + item.title
  const title = document.createElement('h3')
  title.textContent = item.title
  const description = document.createElement('p')
  description.textContent = item.description
  const feature = document.createElement('p')
  feature.textContent = 'Тема разговора: ' + item.feature
  const seats = document.createElement('p')
  seats.textContent = `Свободно мест: ${item.remaining} из ${item.capacity}`
  details.replaceChildren(title, description, feature, seats)
}

function clearSelection(message: string) {
  selectedId.value = ''
  formItem.textContent = ''
  details.textContent = message
}

function refreshSelection() {
  if (!selectedId.value) return
  const current = items.find((item) => item.id === selectedId.value)
  if (current) {
    showDetails(current)
  } else {
    clearSelection('Выбранной встречи больше нет. Выберите другую встречу.')
  }
}

function loadError(error: unknown) {
  if (error instanceof TypeError) return 'Нет связи с сервером.'
  if (error instanceof SyntaxError) return 'Неверный ответ сервера.'
  return error instanceof Error ? error.message : 'Не удалось получить данные.'
}

async function loadCatalog() {
  catalogStatus.textContent = 'Загружаем встречи...'
  try {
    items = await getItems()
  } catch (error) {
    catalogStatus.textContent =
      `Не удалось загрузить каталог: ${loadError(error)} Повторите попытку.` +
      (items.length ? ' Показаны ранее загруженные встречи.' : '')
    return false
  }
  catalogStatus.textContent = items.length ? '' : 'В каталоге пока нет встреч.'
  refreshSelection()
  renderCatalog()
  return true
}

function statusLabel(status: BookingStatus): string {
  return status === 'active' ? 'Действует' : 'Отменена'
}

function bookingRow(booking: Booking) {
  const row = document.createElement('li')
  row.id = 'booking-' + booking.id
  row.tabIndex = -1
  const title = document.createElement('h3')
  title.textContent = items.find((item) => item.id === booking.itemId)?.title ?? booking.itemId
  const status = document.createElement('strong')
  status.className = 'bookings__status'
  status.textContent = statusLabel(booking.status)
  const info = document.createElement('p')
  info.textContent = `${booking.name}. Мест: ${booking.quantity}`
  row.append(status, title, info)

  if (booking.comment) {
    const comment = document.createElement('p')
    comment.className = 'bookings__comment'
    comment.textContent = booking.comment
    row.append(comment)
  }
  if (booking.status === 'active') {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = 'Отменить заявку'
    button.setAttribute('aria-label', `Отменить заявку: ${title.textContent}, ${info.textContent}`)
    button.addEventListener('click', () => cancel(booking.id, row))
    row.append(button)
  }
  return row
}

async function loadBookings() {
  bookingsStatus.textContent = 'Загружаем заявки...'
  try {
    const bookings = await getBookings()
    bookingsStatus.textContent = bookings.length ? '' : 'Заявок пока нет.'
    list.replaceChildren(...bookings.map(bookingRow))
    return true
  } catch (error) {
    bookingsStatus.textContent = 'Не удалось загрузить заявки. ' + loadError(error)
    return false
  }
}

function setBusy(busy: boolean) {
  reload.disabled = busy
  submit.disabled = busy
  for (const button of list.querySelectorAll('button')) button.disabled = busy
}

async function refresh() {
  if (reload.disabled) return false
  setBusy(true)
  try {
    const catalogLoaded = await loadCatalog()
    const bookingsLoaded = await loadBookings()
    const updated = catalogLoaded && bookingsLoaded
    reload.textContent = updated ? 'Обновить' : 'Повторить'
    return updated
  } finally {
    setBusy(false)
  }
}

function writeError(error: unknown) {
  return error instanceof TypeError
    ? 'Нет связи с сервером. Обновите список заявок перед повтором.'
    : loadError(error)
}

async function cancel(id: string, row: HTMLLIElement) {
  if (reload.disabled) return
  setBusy(true)
  bookingsStatus.textContent = 'Отменяем заявку...'
  try {
    const cancelled = await cancelBooking(id)
    row.replaceWith(bookingRow(cancelled))
  } catch (error) {
    bookingsStatus.textContent = writeError(error)
    return
  } finally {
    setBusy(false)
  }

  const updated = await refresh()
  bookingsStatus.textContent = updated
    ? 'Заявка отменена.'
    : 'Заявка отменена, но данные не обновились. Обновите список заявок.'
  document.getElementById(row.id)?.focus()
}

async function submitBooking(event: SubmitEvent) {
  event.preventDefault()
  if (fields.disabled || submit.disabled) return
  formStatus.textContent = ''
  const input = readBooking()
  if (!input) return
  if (!items.some((item) => item.id === input.itemId)) {
    formStatus.textContent = 'Обновите каталог и выберите встречу.'
    return
  }

  fields.disabled = true
  catalog.inert = true
  setBusy(true)
  formStatus.textContent = 'Отправляем заявку...'
  try {
    const created = await createBooking(input)
    list.prepend(bookingRow(created))
  } catch (error) {
    formStatus.textContent = writeError(error)
    return
  } finally {
    fields.disabled = false
    catalog.inert = false
    setBusy(false)
  }

  resetForm()
  selectedId.value = input.itemId
  formStatus.textContent = 'Заявка сохранена.'
  if (!(await refresh())) {
    formStatus.textContent = 'Заявка сохранена, но данные не обновились. Обновите список заявок.'
  }
}

export function start() {
  for (const [id, label] of Object.entries(categories)) {
    category.add(new Option(label, id))
  }
  restoreFilters()
  setupForm(() => {
    clearSelection('Выберите встречу в каталоге, чтобы увидеть подробности.')
    renderCatalog()
  })
  form.addEventListener('submit', submitBooking)
  catalog.addEventListener('defense-select', (event) => {
    if (fields.disabled) return
    if (!(event instanceof CustomEvent) || !(event.target instanceof ItemCard)) return
    const item = items.find((item) => item.id === event.detail?.id)
    if (!item) return
    for (const card of catalog.children) {
      if (card instanceof ItemCard) card.selected = card === event.target
    }
    formStatus.textContent = ''
    showDetails(item)
    document.getElementById('booking-title')!.focus()
  })
  search.addEventListener('input', changeFilters)
  category.addEventListener('change', changeFilters)

  reset.addEventListener('click', () => {
    search.value = ''
    category.value = ''
    changeFilters()
    search.focus()
  })
  reload.addEventListener('click', refresh)
  refresh()
}
