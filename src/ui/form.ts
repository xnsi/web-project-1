import { isDraft, validateBookingForm } from '../domain/validation'
import { readDraft, removeDraft, saveDraft } from '../storage/draft'

export const form = document.querySelector<HTMLFormElement>('#booking-form')!
export const formStatus = document.getElementById('form-status')!
const draftStatus = document.getElementById('draft-status')!
const comment = form.querySelector('textarea')!
const fieldError = document.createElement('span')
fieldError.id = 'field-error'
fieldError.className = 'form__error'
fieldError.role = 'alert'

function updateCommentCount() {
  document.getElementById('comment-count')!.textContent = String(comment.value.length)
}

function clearError() {
  const field = form.querySelector('[aria-invalid]')
  field?.removeAttribute('aria-invalid')
  field?.removeAttribute('aria-describedby')
  fieldError.remove()
}

export function readBooking() {
  clearError()
  const result = validateBookingForm(new FormData(form))
  if (result.ok) return result.data

  const field = result.field && form.elements.namedItem(result.field)
  if (
    field instanceof HTMLTextAreaElement ||
    (field instanceof HTMLInputElement && field.type !== 'hidden')
  ) {
    fieldError.textContent = result.message
    field.after(fieldError)
    field.setAttribute('aria-invalid', 'true')
    field.setAttribute('aria-describedby', fieldError.id)
    field.focus()
  } else {
    formStatus.textContent = result.message
  }
}

function restoreDraft() {
  try {
    const draft = readDraft()
    if (!draft) return
    for (const [key, value] of Object.entries(draft)) {
      const field = form.elements.namedItem(key)
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        field.value = value
      }
    }
    draftStatus.textContent = 'Черновик восстановлен. Места ещё не забронированы.'
  } catch (error) {
    draftStatus.textContent =
      error instanceof SyntaxError
        ? 'Черновик повреждён. Заполните форму заново.'
        : 'Хранилище черновика недоступно.'
  }
}

function storeDraft() {
  const draft = Object.fromEntries(new FormData(form))
  if (!isDraft(draft)) return
  try {
    saveDraft(draft)
    draftStatus.textContent =
      'Черновик сохранён в браузере. После закрытия вкладки он останется, а фильтры сбросятся.'
  } catch {
    draftStatus.textContent = 'Не удалось сохранить черновик в браузере.'
  }
}

export function resetForm() {
  clearError()
  form.reset()
  updateCommentCount()
  try {
    removeDraft()
    draftStatus.textContent = ''
  } catch {
    draftStatus.textContent = 'Не удалось удалить черновик из браузера.'
  }
}

export function setupForm(clearSelection: () => void) {
  restoreDraft()
  updateCommentCount()
  comment.addEventListener('input', updateCommentCount)
  form.addEventListener('input', (event) => {
    if (event.target instanceof HTMLElement && event.target.hasAttribute('aria-invalid')) {
      clearError()
    }
    formStatus.textContent = ''
  })
  document.getElementById('save-draft')!.addEventListener('click', storeDraft)
  document.getElementById('clear-form')!.addEventListener('click', () => {
    resetForm()
    clearSelection()
    formStatus.textContent = 'Форма очищена.'
  })
}
