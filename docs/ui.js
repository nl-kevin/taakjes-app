import { dateKey, effectFor } from './days.js'

const icons = {
  settings: 'M10 2 H14 L14.7 4.5 L16.5 5.3 L19 4.4 L21.5 8.4 L19.7 10.3 V13.7 L21.5 15.6 L19 19.6 L16.5 18.7 L14.7 19.5 L14 22 H10 L9.3 19.5 L7.5 18.7 L5 19.6 L2.5 15.6 L4.3 13.7 V10.3 L2.5 8.4 L5 4.4 L7.5 5.3 L9.3 4.5 Z M15.2 12 A3.2 3.2 0 1 1 8.8 12 A3.2 3.2 0 1 1 15.2 12',
  lock: 'M7 10 V7 A5 5 0 0 1 17 7 V10 M6 10 H18 Q20 10 20 12 V20 Q20 22 18 22 H6 Q4 22 4 20 V12 Q4 10 6 10 M12 15 V17',
  erase: 'M9 4 H20 Q22 4 22 6 V18 Q22 20 20 20 H9 L2 12 Z M11 9 L17 15 M17 9 L11 15',
  trash: 'M3 6 H21 M9 6 V3 H15 V6 M5 6 L6 21 H18 L19 6 M10 10 V17 M14 10 V17',
  undo: 'M3 4 V10 H9 M3 10 A9 9 0 1 1 5 18',
  refresh: 'M21 4 V10 H15 M21 10 A9 9 0 1 0 19 18',
  spark: 'M10 4 Q10 12 2 13 Q10 14 10 22 Q11 14 18 13 Q11 12 10 4 M19 2 V8 M16 5 H22',
  play: 'M6 4 L20 12 L6 20 Z',
  arrow: 'M3 12 H21 M13 4 L21 12 L13 20',
  right: 'M9 5 L16 12 L9 19',
  left: 'M15 5 L8 12 L15 19',
  down: 'M5 9 L12 16 L19 9',
  check: 'M3 13 L9 19 L21 5',
  switch: 'M3 7 H21 L16 2 M21 17 H3 L8 22',
  pen: 'M4 16 L16 4 Q19 1 22 5 L21 8 L9 20 L3 21 Z M14 6 L19 11',
  calendar: 'M7 2 V6 M17 2 V6 M3 10 H21 M7 4 H17 Q21 4 21 8 V18 Q21 22 17 22 H7 Q3 22 3 18 V8 Q3 4 7 4 M8 14 H8.3 M12 14 H12.3 M16 14 H16.3 M8 18 H8.3 M12 18 H12.3',
  today: 'M12 1 V3 M12 21 V23 M1 12 H3 M21 12 H23 M4.3 4.3 L5.6 5.6 M18.4 18.4 L19.7 19.7 M4.3 19.7 L5.6 18.4 M18.4 5.6 L19.7 4.3 M12 6.5 A5.5 5.5 0 1 1 11.99 6.5',
}
export function icon(id) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="${icons[id]}"/></svg>`
}
export const img = (id, alt = '') => `<img src="./art/${id}.png" alt="${alt}" draggable="false">`
export const title = text => `<h1 tabindex="-1">${text}</h1>`
export const capitalize = text => text[0].toUpperCase() + text.slice(1)

export const weekdays = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']
export function calendarMonth(month) {
  const label = capitalize(month.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' }))
  const first = (month.getDay() + 6) % 7
  const year = month.getFullYear()
  const m = month.getMonth()
  const count = new Date(year, m + 1, 0).getDate()
  const dates = Array.from({ length: count }, (_, i) => dateKey(new Date(year, m, i + 1)))
  return { label, first, dates, rows: Math.ceil((first + count) / 7) }
}

export function celebrate(task, container) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const effect = task === 'gift' ? 'confetti' : effectFor(task)
  const party = document.createElement('div')
  party.className = 'confetti ' + (effect === 'auto' ? task : effect)
  party.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 38; i++) {
    const piece = document.createElement('i')
    piece.style.left = Math.random() * 100 + '%'
    piece.style.animationDelay = Math.random() * 0.9 + 's'
    piece.style.animationDuration = 1.7 + Math.random() * 1.6 + 's'
    party.append(piece)
  }
  container.append(party)
  setTimeout(() => party.remove(), 4400)
}
