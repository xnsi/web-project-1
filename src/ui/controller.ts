import { getBookings, getItems } from '../api/client'
import { categories, ItemCard } from '../components/item-card'
import type { ItemWithRemaining } from '../models/types'

const catalog = document.getElementById('items')!
const search = document.querySelector<HTMLInputElement>('#search')!
const category = document.querySelector<HTMLSelectElement>('#category')!
const selectedId = document.querySelector<HTMLInputElement>('[name="itemId"]')!
const catalogStatus = document.getElementById('catalog-status')!
const bookingsStatus = document.getElementById('bookings-status')!
let items: ItemWithRemaining[] = []

function renderCatalog() {
  const query = search.value.trim().toLowerCase()
  const matches = items.filter(
    (item) =>
      (!category.value || item.category === category.value) &&
      item.title.toLowerCase().includes(query),
  )
  document.getElementById('count')!.textContent = String(matches.length)
  catalogStatus.textContent = matches.length ? '' : 'Встречи не найдены.'
  catalog.replaceChildren(
    ...matches.map((item) => {
      const card = new ItemCard()
      card.item = item
      card.selected = item.id === selectedId.value
      return card
    }),
  )
}

function selectItem(item: ItemWithRemaining, selected: ItemCard) {
  for (const card of catalog.children) {
    if (card instanceof ItemCard) card.selected = card === selected
  }
  selectedId.value = item.id
  const title = document.createElement('h3')
  title.textContent = item.title
  const description = document.createElement('p')
  description.textContent = item.description
  const feature = document.createElement('p')
  feature.textContent = 'Тема разговора: ' + item.feature
  const seats = document.createElement('p')
  seats.textContent = `Свободно мест: ${item.remaining} из ${item.capacity}`
  document.getElementById('details')!.replaceChildren(title, description, feature, seats)
  document.getElementById('booking-title')!.focus()
}

async function loadBookings() {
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
  } catch {
    bookingsStatus.textContent = 'Не удалось загрузить заявки.'
  }
}

export async function start() {
  for (const [id, label] of Object.entries(categories)) {
    category.add(new Option(label, id))
  }
  catalog.addEventListener('item-select', (event) => {
    if (!(event instanceof CustomEvent) || !(event.target instanceof ItemCard)) return
    const item = items.find((item) => item.id === event.detail?.id)
    if (item) selectItem(item, event.target)
  })
  search.addEventListener('input', renderCatalog)
  category.addEventListener('change', renderCatalog)

  catalogStatus.textContent = 'Загружаем встречи...'
  try {
    items = await getItems()
    renderCatalog()
  } catch {
    catalogStatus.textContent = 'Не удалось загрузить встречи.'
  }
  await loadBookings()
}
