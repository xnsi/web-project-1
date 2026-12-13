import type { Booking, Item } from '../models/types'

export function remainingSeats(item: Item, bookings: readonly Booking[]): number {
  let remaining = item.capacity
  for (const booking of bookings) {
    if (booking.itemId === item.id && booking.status === 'active') {
      remaining -= booking.quantity
    }
  }
  return remaining
}
