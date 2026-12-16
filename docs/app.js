import { names, tasks, rewardIcons, cardSize, dateKey, getProfile, setProfile, load, choose, finish, cards, setReward } from './days.js'
import { icon, img, title, calendarMonth, weekdays, capitalize, celebrate } from './ui.js'
import { openSettings } from './settings.js'

const app = document.querySelector('#app')
const error = document.querySelector('#error')
const logo = `<div class="logo">${img('star')}Taakjes</div>`
const arrow = `<span class="arrow">${icon('arrow')}</span>`
const settings = `<button class="settings-button" data-go="settings" aria-label="Instellingen" title="Instellingen">${icon('settings')}</button>`

let name
let today = dateKey()
let month
let cardIndex
let screen
let midnight

function profiles() {
  return `<main class="welcome">
    ${logo}
    ${title('Wie ben jij?')}
    <div class="people">
      ${names.map(person => `
        <button data-go="profile" value="${person}" class="tile ${person.toLowerCase()}">
          <span class="art">${img(person.toLowerCase())}</span>
          <span class="label">${person}${arrow}</span>
        </button>`).join('')}
    </div>
    ${settings}
  </main>`
}

function header(count) {
  const section = ['gift', 'edit'].includes(screen) ? 'stickers' : screen === 'change' ? 'today' : screen
  const tab = id => `data-go="${id}" aria-pressed="${section === id}"`
  return `<header>
    ${logo}
    <nav aria-label="Taakjes">
      <button ${tab('today')}>${icon('today')}Vandaag</button>
      <button ${tab('calendar')}>${icon('calendar')}Kalender</button>
    </nav>
    <button class="album" ${tab('stickers')}>${img('gift')}Stickerkaart <span>${count}/${cardSize}</span></button>
    <button class="person ${name.toLowerCase()}" data-go="profiles" aria-label="${name}, wissel van profiel">
      ${img(name.toLowerCase())}${name}${icon('down')}
    </button>
    ${settings}
  </header>`
}

function dayScreen(day, count) {
  const date = new Date().toLocaleDateString('nl-NL', { weekday: 'long', month: 'long', day: 'numeric' })
  const stamp = `<p class="date">${capitalize(date)}</p>`
  if (day?.sticker) {
    return `<div class="task-badge">${img(day.task)} ${tasks[day.task]} ${icon('check')}</div>
      ${title(`Goed gedaan, ${name}!`)}
      <div class="medal ${name.toLowerCase()}">${img(day.sticker)}<span>${icon('check')}</span></div>
      <p class="subtitle">${count === cardSize ? 'Je kaart is vol!' : 'Je hebt een sticker verdiend!'}</p>
      <button class="primary" data-go="stickers">${icon('arrow')}Bekijk je stickerkaart</button>`
  }
  if (!day || screen === 'change') {
    return `${stamp}
      ${title(day ? 'Kies een ander taakje' : `Wat kies je, ${name}?`)}
      <div class="choices">
        ${Object.entries(tasks).map(([id, label]) => `
          <button data-go="pick" value="${id}" class="tile ${id}" aria-pressed="${id === day?.task}">
            <span class="art">${img(id)}</span>
            <span class="label">${label}${id === day?.task ? icon('check') : arrow}</span>
          </button>`).join('')}
      </div>`
  }
  return `${stamp}${title('Jouw taakje')}
    <section class="chosen panel">
      <div class="art ${day.task}">${img(day.task)}</div>
      <h2>${tasks[day.task]}</h2>
      <button data-go="finish" value="${day.task}" class="primary green">${icon('check')}Ik ben klaar!</button>
      <button data-go="change" class="secondary">${icon('switch')}Ander taakje kiezen</button>
    </section>`
}

function calendar(days) {
  const { label, first, dates, rows } = calendarMonth(month)
  const cells = dates.map((key, i) => {
    const entry = days[key]
    const tag = key === today ? 'button' : 'div'
    const content = entry ? img(entry.task, tasks[entry.task]) : key === today ? '<small>Vandaag</small>' : ''
    return `<${tag} class="day ${entry?.sticker ? 'done' : ''}" ${key === today ? 'aria-current="date" data-go="today"' : ''}>
      <time datetime="${key}">${i + 1}</time>${content}
      ${entry?.sticker ? `<span aria-label="Afgerond">${icon('check')}</span>` : ''}
    </${tag}>`
  })
  return `<div class="month-nav">
      <button data-go="month" value="-1" aria-label="Vorige maand">${icon('left')}</button>
      ${title(label)}
      <button data-go="month" value="1" aria-label="Volgende maand">${icon('right')}</button>
    </div>
    <section class="month-grid panel" style="--first: ${first + 1}; --rows: ${rows}">
      ${weekdays.map(d => `<b>${d}</b>`).join('')}
      ${cells.join('')}
    </section>`
}

function prize({ stickers, reward, canOpen }) {
  if (!reward) {
    return `<button class="prize" data-go="edit">
      ${img('star')}<span>Kies een doel voor je volle kaart</span>${arrow}
    </button>`
  }
  if (canOpen) {
    return `<button class="prize" data-go="gift">
      ${img('gift')}<span>Pak je cadeau uit!<small>Tik om je beloning te zien.</small></span>${arrow}
    </button>`
  }
  const left = cardSize - stickers.length
  return `<div class="prize">
    ${img(reward.icon)}
    <div><h2>Nog ${left} sticker${left === 1 ? '' : 's'}!</h2><p class="reward-text"></p></div>
    <button data-go="edit" aria-label="Doel aanpassen">${icon('pen')}</button>
  </div>`
}

function album(allCards) {
  const card = allCards[cardIndex]
  const { stickers } = card
  const last = cardIndex === allCards.length - 1
  const pages = allCards.length > 1 ? `<div class="page-nav">
    <button data-go="card" value="-1" aria-label="Vorige kaart" ${!cardIndex ? 'disabled' : ''}>${icon('left')}</button>
    Kaart ${cardIndex + 1} van ${allCards.length}
    <button data-go="card" value="1" aria-label="Volgende kaart" ${last ? 'disabled' : ''}>${icon('right')}</button>
  </div>` : ''
  const slots = Array.from({ length: cardSize }, (_, i) =>
    stickers[i] ? `<li>${img(stickers[i], `Sticker ${i + 1}`)}</li>` : `<li class="empty">${i + 1}</li>`
  )
  return `${title(stickers.length === cardSize ? 'Je kaart is vol!' : 'Mijn stickerkaart')}
    ${pages}
    <section class="book panel">
      <ol aria-label="${stickers.length} van de ${cardSize} stickers">${slots.join('')}</ol>
      ${prize(card)}
    </section>
    ${last && card.canOpen
      ? `<button data-go="edit" class="secondary">${icon('pen')}Doel voor de volgende kaart</button>`
      : `<button data-go="today" class="primary">${icon('today')}Naar vandaag</button>`}`
}

function present(reward) {
  return `${title(`Hoera, ${name}!`)}
    <div class="ticket panel">
      ${img(reward.icon)}
      <h2>Jouw beloning</h2>
      <p class="reward-text"></p>
    </div>
    <button class="primary" data-go="back">${icon('left')}Mijn stickerkaart</button>`
}

function editor(reward, index) {
  return `${title(`Doel voor ${name}`)}
    <form class="editor panel" data-card="${index}">
      <fieldset>
        <legend>Kies een plaatje</legend>
        <div class="icons">
          ${Object.entries(rewardIcons).map(([id, label]) => `<label>
            <input type="radio" name="icon" value="${id}" required ${id === reward?.icon ? 'checked' : ''}>
            ${img(id, label)}${icon('check')}
          </label>`).join('')}
        </div>
      </fieldset>
      <label for="label">${index > cardIndex ? 'Doel voor de volgende kaart' : `Wat verdient ${name} bij een volle kaart?`}</label>
      <input id="label" name="label" placeholder="Vul een doel in" maxlength="70" required autocomplete="off">
      <div class="buttons">
        <button type="button" class="secondary" data-go="back">Annuleren</button>
        <button class="primary">${icon('check')}Opslaan</button>
      </div>
    </form>`
}

function render(view) {
  screen = view
  error.textContent = ''
  document.body.classList.toggle('start', screen === 'profiles')
  if (screen === 'profiles') {
    app.innerHTML = profiles()
  } else {
    const data = load(name)
    const all = cards(data)
    const count = all.at(-1).stickers.length
    cardIndex = Math.max(0, Math.min(cardIndex ?? all.length - 1, all.length - 1))
    const card = all[cardIndex]
    if (screen === 'gift' && !card.canOpen) screen = 'stickers'
    const goalIndex = card.canOpen ? cardIndex + 1 : cardIndex
    let body
    switch (screen) {
      case 'calendar': body = calendar(data.days); break
      case 'stickers': body = album(all); break
      case 'gift': body = present(card.reward); break
      case 'edit': body = editor(data.goals[goalIndex], goalIndex); break
      default: body = dayScreen(data.days[today], count)
    }
    app.innerHTML = `${header(count)}<main class="${screen}">${body}</main>`
    const reward = app.querySelector('.reward-text')
    if (reward) reward.textContent = card.reward.label
    if (screen === 'edit') app.querySelector('#label').value = data.goals[goalIndex]?.label ?? ''
  }
  app.querySelector('h1').focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

function handleError(err) {
  console.error(err)
  if (!app.firstElementChild) render('profiles')
  error.textContent = 'Je taakjes konden niet worden gelezen of bewaard. Controleer de opslag van je browser.'
}

function refreshDay() {
  clearTimeout(midnight)
  const now = new Date()
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  midnight = setTimeout(refreshDay, tomorrow - now + 50)
  if (today === dateKey(now)) return false
  today = dateKey(now)
  month = new Date(now.getFullYear(), now.getMonth(), 1)
  if (screen !== 'profiles' && screen !== 'edit') {
    try { render(screen === 'calendar' ? 'calendar' : 'today') }
    catch (err) { handleError(err) }
  }
  return true
}

app.addEventListener('click', event => {
  const button = event.target.closest('button[data-go]')
  if (!button || refreshDay()) return
  const { value, dataset: { go } } = button
  try {
    switch (go) {
      case 'settings':
        return openSettings(name, () => {
          if (screen !== 'profiles' && screen !== 'edit') render(screen)
        })
      case 'profile':
        name = value
        setProfile(name)
        return render('today')
      case 'pick':
        choose(name, today, value)
        return render('today')
      case 'finish': {
        const earned = finish(name, today, value)
        render('today')
        if (earned) celebrate(value, app)
        return
      }
      case 'calendar':
        month = new Date()
        month.setDate(1)
        return render('calendar')
      case 'month':
        month.setMonth(month.getMonth() + Number(value))
        return render('calendar')
      case 'stickers':
        cardIndex = undefined
        return render('stickers')
      case 'card':
        cardIndex += Number(value)
        return render('stickers')
      case 'back': return render('stickers')
      case 'gift':
        render('gift')
        if (screen === 'gift') celebrate('gift', app)
        return
      default: render(go)
    }
  } catch (err) { handleError(err) }
})

app.addEventListener('submit', event => {
  event.preventDefault()
  const form = event.target
  const input = form.elements.label
  if (!input.value.trim()) {
    input.setCustomValidity('Vul een doel in.')
    input.oninput = () => input.setCustomValidity('')
    input.reportValidity()
    return
  }
  try {
    setReward(name, Number(form.dataset.card), { icon: form.elements.icon.value, label: input.value })
    render('stickers')
  } catch (err) { handleError(err) }
})

window.addEventListener('pageshow', refreshDay)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDay()
})
window.addEventListener('storage', event => {
  if (event.key === `taakjes:${name}` && screen !== 'edit' && screen !== 'profiles') {
    try { render(screen) } catch (err) { handleError(err) }
  }
})

try {
  name = getProfile()
  render(name ? 'today' : 'profiles')
} catch (err) { handleError(err) }

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Offline opslaan mislukt', err))
}
