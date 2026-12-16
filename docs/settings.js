import { names, tasks, load, dateKey, plan, undo, effects, effectFor, setEffect } from './days.js'
import { icon, img, title, celebrate, calendarMonth, weekdays } from './ui.js'

// De code wordt alleen lokaal gecontroleerd. De openbare app bevat geen leesbare pincode.
async function correctCode(code) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(code), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', iterations: 200000,
    salt: encoder.encode('c4117ab4b37b46d53984abb5eb062daa'),
  }, key, 256)
  const hash = Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('')
  return hash === '5a95c84db1d014dfece34e8841d0adf66f6ba483eb2e2a2dd2863dd41af4bf73'
}

export function openSettings(profile, refresh) {
  const dialog = document.createElement('dialog')
  dialog.className = 'pin'
  dialog.setAttribute('aria-label', 'Instellingen')
  dialog.innerHTML = `<div class="lock-badge">${icon('lock')}</div>
    <h2>Instellingen</h2>
    <p role="status">Voer de viercijferige code in</p>
    <div class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="keypad">
      ${Array.from('123456789', n => `<button value="${n}">${n}</button>`).join('')}
      <button value="cancel" class="cancel">Terug</button>
      <button value="0">0</button>
      <button value="erase" aria-label="Wis laatste cijfer">${icon('erase')}</button>
    </div>`
  document.body.append(dialog)
  let code = ''
  const hint = dialog.querySelector('p')
  const dots = dialog.querySelectorAll('.dots i')
  function displayCode() {
    dots.forEach((dot, i) => dot.classList.toggle('filled', i < code.length))
  }

  async function press(value) {
    if (value === 'cancel') return dialog.close()
    if (code.length === 4) return
    hint.textContent = 'Voer de viercijferige code in'
    hint.className = ''
    code = value === 'erase' ? code.slice(0, -1) : code + value
    displayCode()
    if (code.length < 4) return
    try {
      const valid = await correctCode(code)
      if (!dialog.open) return
      if (valid) {
        dialog.onkeydown = null
        dialog.onclick = null
        dialog.className = 'preferences'
        showSettings(dialog, profile ?? names[0])
      } else {
        hint.textContent = 'Code klopt niet. Probeer opnieuw.'
        hint.className = 'incorrect'
      }
    } catch (err) {
      console.error(err)
      hint.textContent = 'Instellingen openen lukt niet.'
    } finally {
      code = ''
      displayCode()
    }
  }

  dialog.onclick = event => {
    const key = event.target.closest('button')
    if (key) press(key.value)
  }
  dialog.onkeydown = event => {
    if (/^\d$/.test(event.key) || event.key === 'Backspace') {
      event.preventDefault()
      if (!event.repeat) press(event.key === 'Backspace' ? 'erase' : event.key)
    }
  }
  // Elke nieuwe toegang begint vergrendeld, ook na het wisselen van app op de iPad.
  const close = () => {
    dialog.querySelector('dialog[open]')?.close()
    dialog.close()
  }
  const hide = () => { if (document.hidden) close() }
  document.addEventListener('visibilitychange', hide)
  window.addEventListener('pagehide', close)
  dialog.onclose = () => {
    document.removeEventListener('visibilitychange', hide)
    window.removeEventListener('pagehide', close)
    dialog.remove()
    if (dialog.className === 'preferences') refresh()
  }
  dialog.showModal()
}

async function refreshApp() {
  const registration = await navigator.serviceWorker?.getRegistration()
  if (registration) {
    if (!registration.installing && !registration.waiting) await registration.update()
    // Herlaad pas als de nieuwe versie alle offlinebestanden heeft opgeslagen.
    const worker = registration.installing ?? registration.waiting ?? registration.active
    while (worker && worker.state !== 'activated') {
      if (worker.state === 'redundant') throw new Error('Installatie mislukt')
      if (worker.state === 'installed') worker.postMessage('SKIP_WAITING')
      await new Promise(resolve => worker.addEventListener('statechange', resolve, { once: true }))
    }
  }
  location.reload()
}

const tabs = { planning: ['calendar', 'Planning'], completed: ['check', 'Afgevinkt'], effects: ['spark', 'Animaties'] }
const dayCount = n => n === 1 ? '1 dag' : `${n} dagen`
const taskCount = n => n === 1 ? '1 taakje' : `${n} taakjes`

function showSettings(dialog, person) {
  let tab = 'planning'
  let selectedTask
  const month = new Date()
  month.setDate(1)
  const selected = new Set()

  function planning(days) {
    const { label, dates, first, rows } = calendarMonth(month)
    const today = dateKey()
    const canSelect = key => key >= today && !days[key]?.sticker
    const columns = weekdays.map((_, col) =>
      dates.filter((key, index) => (index + first) % 7 === col && canSelect(key)))
    const deletable = [...selected].some(key => days[key] && canSelect(key))
    return `<section class="schedule panel">
      <div class="schedule-nav">
        <button data-action="month" value="-1" aria-label="Vorige maand" ${dates[0] <= today ? 'disabled' : ''}>${icon('left')}</button>
        <h2>${label}</h2>
        <button data-action="month" value="1" aria-label="Volgende maand">${icon('right')}</button>
      </div>
      <p>Tik op losse datums of kies een hele weekdag.</p>
      <div class="date-picker" style="--rows: ${rows}">
        ${weekdays.map((day, i) => `<button class="weekday" data-action="select" value="${columns[i].join(',')}"
          aria-pressed="${!!columns[i].length && columns[i].every(key => selected.has(key))}"
          ${columns[i].length ? '' : 'disabled'}>${day}</button>`).join('')}
        ${dates.map((key, i) => {
          const entry = days[key]
          return `<button class="date-option ${entry?.task ?? ''}" data-action="select" value="${key}"
            ${i === 0 ? `style="grid-column: ${first + 1}"` : ''}
            aria-pressed="${selected.has(key)}" ${canSelect(key) ? '' : 'disabled'}
            ${key === today ? 'aria-current="date"' : ''}>
            <span>${i + 1}</span>${entry ? img(entry.task, tasks[entry.task]) : ''}
            ${entry?.sticker || selected.has(key) ? icon('check') : ''}
          </button>`
        }).join('')}
      </div>
      <div class="selection-summary">
        <span>${dayCount(selected.size)} gekozen</span>
        <button data-action="clear" ${selected.size ? '' : 'disabled'}>Selectie wissen</button>
      </div>
    </section>
    <section class="plan-tasks panel">
      <h2>Kies een taakje</h2>
      <div class="task-picker">
        ${Object.entries(tasks).map(([id, label]) => `<button class="${id}" data-action="task" value="${id}" aria-pressed="${id === selectedTask}">
          ${img(id)}${label}${id === selectedTask ? icon('check') : ''}
        </button>`).join('')}
      </div>
      <button data-action="plan" class="primary" ${selectedTask && selected.size ? '' : 'disabled'}>
        ${icon('check')}${selected.size ? dayCount(selected.size) + ' inplannen' : 'Inplannen'}
      </button>
      <button data-action="delete" class="remove" ${deletable ? '' : 'disabled'}>${icon('trash')}Taakjes verwijderen</button>
    </section>`
  }

  function completed(days) {
    const done = Object.keys(days).filter(key => days[key].sticker).sort().reverse()
    return `<section class="settings-list panel">
      <h2>Afgevinkt door ${person}</h2>
      <p>${done.length ? 'Een vinkje weghalen verwijdert ook de bijbehorende sticker.' : 'Er is nog niets afgevinkt.'}</p>
      ${done.map(key => {
        const { task } = days[key]
        const date = new Date(key + 'T12:00:00').toLocaleDateString('nl-NL', { dateStyle: 'long' })
        return `<div class="setting-row ${task}">
          ${img(task)}<div>${tasks[task]}<small>${date}</small></div>
          <button data-action="undo" value="${key}" class="secondary">${icon('undo')}Ongedaan maken</button>
        </div>`
      }).join('')}
    </section>`
  }

  function animations() {
    return `<section class="settings-list panel">
      <h2>Een feestje per taakje</h2>
      <p>Deze animaties gelden voor iedereen op deze iPad.</p>
      ${Object.entries(tasks).map(([id, label]) => {
        const current = effectFor(id)
        return `<div class="setting-row ${id}">
          ${img(id)}<label for="animation-${id}">${label}</label>
          <select id="animation-${id}" data-effect="${id}">
            ${Object.entries(effects).map(([value, name]) =>
              `<option value="${value}" ${value === current ? 'selected' : ''}>${name}</option>`).join('')}
          </select>
          <button class="play" data-action="preview" value="${id}" aria-label="Voorbeeld van ${label}">${icon('play')}</button>
        </div>`
      }).join('')}
    </section>`
  }

  function render() {
    const id = person.toLowerCase()
    const content = tab === 'effects' ? animations() :
      tab === 'completed' ? completed(load(person).days) : planning(load(person).days)
    dialog.innerHTML = `<div class="settings-content">
      <div class="settings-bar">
        <div class="settings-tools">
          <button data-action="exit" aria-label="Terug">${icon('left')}<span>Terug</span></button>
          <button data-action="refresh" aria-label="App verversen" title="App verversen">${icon('refresh')}<span>Verversen</span></button>
        </div>
        ${title('Instellingen')}
        ${tab === 'effects' ? '' : `<label class="profile-picker ${id}">
          ${img(id)}${person}${icon('down')}
          <select aria-label="Profiel kiezen">${names.map(n =>
            `<option ${n === person ? 'selected' : ''}>${n}</option>`).join('')}</select>
        </label>`}
      </div>
      <nav aria-label="Instellingen">
        ${Object.entries(tabs).map(([key, [symbol, text]]) =>
          `<button data-action="tab" value="${key}" aria-pressed="${key === tab}">${icon(symbol)}${text}</button>`).join('')}
      </nav>
      <div class="settings-body ${tab}">${content}</div>
      <p class="notice" role="status"></p>
    </div>`
  }

  function notify(message) {
    const notice = dialog.querySelector('.notice')
    notice.textContent = message
    setTimeout(() => { notice.textContent = '' }, 2700)
  }

  function confirmChange(question, detail, action) {
    const confirm = document.createElement('dialog')
    confirm.className = 'confirm'
    confirm.setAttribute('aria-label', question)
    confirm.innerHTML = `<h2>${question}</h2><p>${detail}</p>
      <form method="dialog">
        <button class="secondary" value="cancel" autofocus>Annuleren</button>
        <button class="primary" value="ok">${action}</button>
      </form>`
    dialog.append(confirm)
    confirm.showModal()
    return new Promise(resolve => {
      confirm.onclose = () => {
        confirm.remove()
        resolve(dialog.open && confirm.returnValue === 'ok')
      }
    })
  }

  dialog.onclick = async event => {
    const button = event.target.closest('button[data-action]')
    if (!button) return
    const { value, dataset: { action } } = button
    let message
    try {
      switch (action) {
        case 'exit': return dialog.close()
        case 'refresh':
          button.disabled = true
          button.setAttribute('aria-busy', 'true')
          notify('App verversen…')
          await refreshApp()
          return
        case 'tab':
          tab = value
          dialog.scrollTop = 0
          break
        case 'month':
          month.setMonth(month.getMonth() + Number(value))
          selected.clear()
          break
        case 'clear':
          selected.clear()
          break
        case 'select': {
          const keys = value.split(',')
          const remove = keys.every(key => selected.has(key))
          for (const key of keys) {
            if (remove) selected.delete(key)
            else selected.add(key)
          }
          break
        }
        case 'task':
          selectedTask = value
          break
        case 'delete':
        case 'plan': {
          const deleting = action === 'delete'
          const next = deleting ? null : selectedTask
          const days = load(person).days
          const existing = [...selected].filter(key => days[key] && !days[key].sticker && days[key].task !== next)
          if (existing.length) {
            const verb = deleting ? 'Verwijderen' : 'Vervangen'
            const detail = deleting ? 'Afgevinkte taakjes en stickers blijven staan.' : `Je plant ‘${tasks[next]}’ voor ${person} in.`
            if (!await confirmChange(`${taskCount(existing.length)} ${verb.toLowerCase()}?`, detail, verb)) return
          }
          if (plan(person, selected, next)) {
            message = deleting ? `${taskCount(existing.length)} verwijderd.` : `${dayCount(selected.size)} ingepland voor ${person}.`
          } else message = 'Er is niets veranderd.'
          selected.clear()
          break
        }
        case 'undo': {
          if (!await confirmChange('Vinkje weghalen?', 'Ook de sticker verdwijnt van de kaart.', 'Weghalen')) return
          if (undo(person, value)) message = 'Vinkje en sticker weggehaald.'
          break
        }
        case 'preview':
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) return notify('Beweging verminderen staat aan.')
          dialog.querySelector('.confetti')?.remove()
          return celebrate(value, dialog)
      }
      render()
      if (message) notify(message)
    } catch (err) {
      console.error(err)
      if (action === 'refresh') {
        button.disabled = false
        button.removeAttribute('aria-busy')
        return notify('Verversen lukt niet. Controleer je verbinding en probeer opnieuw.')
      }
      notify('Aanpassen lukt niet. Controleer de opslag van je browser.')
    }
  }

  dialog.onchange = event => {
    const { value, dataset: { effect } } = event.target
    try {
      if (effect) {
        setEffect(effect, value)
        notify('Animatie opgeslagen voor iedereen.')
      } else {
        person = value
        selected.clear()
        selectedTask = undefined
        render()
      }
    } catch (err) {
      console.error(err)
      notify('Aanpassen lukt niet. Controleer de opslag van je browser.')
    }
  }

  render()
  dialog.querySelector('h1').focus()
}
