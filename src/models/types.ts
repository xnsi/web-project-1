export type Category = 'prose' | 'nonfiction' | 'poetry'

export interface Item {
  id: string
  title: string
  category: Category
  description: string
  feature: string
  capacity: number
}

export interface ItemWithRemaining extends Item {
  remaining: number
}

export interface BookingInput {
  itemId: string
  name: string
  email: string
  quantity: number
  comment: string
}

export type BookingStatus = 'active' | 'cancelled'

export interface Booking extends BookingInput {
  id: string
  status: BookingStatus
  createdAt: string
}

// Record сохраняет каждое поле заявки в виде строки, включая ещё не введённое количество.
export type Draft = Record<keyof BookingInput, string>

export interface Filters {
  search: string
  category: Category | ''
}
