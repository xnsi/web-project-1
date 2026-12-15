import type { Category, ItemWithRemaining } from '../models/types'
import styles from './item-card.css?inline'

export const categories: Record<Category, string> = {
  prose: 'Проза',
  nonfiction: 'Нон-фикшн',
  poetry: 'Поэзия',
}

/**
 * item принимает встречу с остатком мест, selected отмечает текущий выбор.
 * При выборе событие defense-select передаёт идентификатор встречи в detail.id.
 */
export class ItemCard extends HTMLElement {
  private readonly root = this.attachShadow({ mode: 'open' })
  private readonly button = document.createElement('button')
  private itemId = ''

  constructor() {
    super()
    this.root.innerHTML = `
      <style>${styles}</style>
      <article class="card">
        <div class="card__meta">
          <span class="card__category"></span>
          <span class="card__seats">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
              <circle cx="9" cy="8" r="3.5"/>
              <path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6M18 14q4 1 4 6"/>
            </svg>
            <span></span>
          </span>
        </div>
        <h3 id="title"></h3>
        <p><span class="card__label">Тема разговора</span><span id="feature"></span></p>
      </article>`
    this.button.type = 'button'
    this.button.id = 'select'
    this.button.setAttribute('aria-labelledby', 'select title')
    this.button.disabled = true
    this.root.querySelector('article')!.append(this.button)
    this.selected = false
  }

  set item(item: ItemWithRemaining) {
    this.itemId = item.id
    const category = this.root.querySelector('.card__category')!
    category.textContent = categories[item.category]
    category.setAttribute('data-category', item.category)
    this.root.querySelector('.card__seats span')!.textContent =
      `Свободно: ${item.remaining} из ${item.capacity}`
    this.root.getElementById('title')!.textContent = item.title
    this.root.getElementById('feature')!.textContent = item.feature
    this.button.disabled = false
  }

  set selected(value: boolean) {
    this.button.setAttribute('aria-current', String(value))
    this.button.textContent = value ? 'Встреча выбрана' : 'Выбрать встречу'
  }

  private select = () => {
    this.button.dispatchEvent(
      new CustomEvent('defense-select', {
        detail: { id: this.itemId },
        bubbles: true,
        composed: true,
      }),
    )
  }

  connectedCallback() {
    this.button.addEventListener('click', this.select)
  }

  disconnectedCallback() {
    this.button.removeEventListener('click', this.select)
  }
}

customElements.define('item-card', ItemCard)
