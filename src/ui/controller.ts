import { getBookings, getItems } from '../api/client'
import { categories, ItemCard } from '../components/item-card'
import type { ItemWithRemaining } from '../models/types'

const catalog = document.getElementById('items')!
const search = document.querySelector<HTMLInputElement>('#search')!
const category = document.querySelector<HTMLSelectElement>('#category')!
const reset = document.querySelector<HTMLButtonElement>('#reset-filters')!
const reload = document.querySelector<HTMLButtonElement>('#reload')!
const selectedId = document.querySelector<HTMLInputElement>('[name="itemId"]')!
const details = document.getElementById('details')!
const formItem = document.getElementById('form-item')!
const catalogStatus = document.getElementById('catalog-status')!
const bookingsStatus = document.getElementById('bookings-status')!
let items: ItemWithRemaining[] = []

function renderCatalog() {
  reset.disabled = !search.value && !category.value
  const query = search.value.trim().toLowerCase()
  const matches = items.filter(
    (item) =>
      (!category.value || item.category === category.value) &&
      item.title.toLowerCase().includes(query),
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

function refreshSelection() {
  if (!selectedId.value) return
  const current = items.find((item) => item.id === selectedId.value)
  if (current) {
    showDetails(current)
  } else {
    selectedId.value = ''
    formItem.textContent = ''
    details.textContent = 'Выбранной встречи больше нет. Выберите другую встречу.'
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
      loadError(error) + (items.length ? ' Показаны ранее загруженные встречи.' : '')
    return false
  }
  catalogStatus.textContent = items.length ? '' : 'В каталоге пока нет встреч.'
  refreshSelection()
  renderCatalog()
  return true
}

async function loadBookings() {
  bookingsStatus.textContent = 'Загружаем заявки...'
  try {
    const bookings = await getBookings()
    bookingsStatus.textContent = bookings.length ? '' : 'Заявок пока нет.'
    const list = document.getElementById('booking-list')!
    list.replaceChildren(
      ...bookings.map((booking) => {
        const row = document.createElement('li')
        const item = items.find((item) => item.id === booking.itemId)
        const status = booking.status === 'active' ? 'Активна' : 'Отменена'
        row.textContent = `${item?.title ?? booking.itemId}. Мест: ${booking.quantity}. ${status}`
        return row
      }),
    )
    return true
  } catch (error) {
    bookingsStatus.textContent = 'Не удалось загрузить заявки. ' + loadError(error)
    return false
  }
}

async function refresh() {
  if (reload.disabled) return
  reload.disabled = true
  try {
    const catalogLoaded = await loadCatalog()
    const bookingsLoaded = await loadBookings()
    reload.textContent = catalogLoaded && bookingsLoaded ? 'Обновить' : 'Повторить'
  } finally {
    reload.disabled = false
  }
}

export function start() {
  for (const [id, label] of Object.entries(categories)) {
    category.add(new Option(label, id))
  }
  catalog.addEventListener('item-select', (event) => {
    if (!(event instanceof CustomEvent) || !(event.target instanceof ItemCard)) return
    const item = items.find((item) => item.id === event.detail?.id)
    if (!item) return
    for (const card of catalog.children) {
      if (card instanceof ItemCard) card.selected = card === event.target
    }
    showDetails(item)
    document.getElementById('booking-title')!.focus()
  })
  search.addEventListener('input', renderCatalog)
  category.addEventListener('change', renderCatalog)

  reset.addEventListener('click', () => {
    search.value = ''
    category.value = ''
    renderCatalog()
    search.focus()
  })
  reload.addEventListener('click', refresh)
  refresh()
}
