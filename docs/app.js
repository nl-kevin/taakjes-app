import { names, tasks, rewardIcons, cardSize, dateKey, getProfile, setProfile, load, choose, finish, cards, setReward } from './days.js'

const app = document.querySelector('#app')
const error = document.querySelector('#error')
const icons = {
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
function icon(id) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="${icons[id]}"/></svg>`
}
const img = (id, alt = '') => `<img src="./art/${id}.png" alt="${alt}" draggable="false">`
const logo = `<div class="logo">${img('star')}Taakjes</div>`
const arrow = `<span class="arrow">${icon('arrow')}</span>`
const title = text => `<h1 tabindex="-1">${text}</h1>`
const capitalize = text => text[0].toUpperCase() + text.slice(1)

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
  const label = month.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })
  const first = (month.getDay() + 6) % 7
  const year = month.getFullYear()
  const m = month.getMonth()
  const count = new Date(year, m + 1, 0).getDate()
  const cells = Array.from({ length: count }, (_, i) => {
    const key = dateKey(new Date(year, m, i + 1))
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
      ${title(capitalize(label))}
      <button data-go="month" value="1" aria-label="Volgende maand">${icon('right')}</button>
    </div>
    <section class="month-grid panel" style="--first: ${first + 1}; --rows: ${Math.ceil((first + count) / 7)}">
      ${['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(d => `<b>${d}</b>`).join('')}
      ${cells.join('')}
    </section>`
}

function album(allCards) {
  const { stickers, reward } = allCards[cardIndex]
  const left = cardSize - stickers.length
  const last = cardIndex === allCards.length - 1
  const pages = allCards.length > 1 ? `<div class="page-nav">
    <button data-go="card" value="-1" aria-label="Vorige kaart" ${!cardIndex ? 'disabled' : ''}>${icon('left')}</button>
    Kaart ${cardIndex + 1} van ${allCards.length}
    <button data-go="card" value="1" aria-label="Volgende kaart" ${last ? 'disabled' : ''}>${icon('right')}</button>
  </div>` : ''
  const slots = Array.from({ length: cardSize }, (_, i) =>
    stickers[i] ? `<li>${img(stickers[i], `Sticker ${i + 1}`)}</li>` : `<li class="empty">${i + 1}</li>`
  )
  return `${title(left ? 'Mijn stickerkaart' : 'Je kaart is vol!')}
    ${pages}
    <section class="book panel">
      <ol aria-label="${stickers.length} van de ${cardSize} stickers">${slots.join('')}</ol>
      ${left ? `<div class="prize">
        ${img(reward.icon)}
        <div><h2>Nog ${left} sticker${left === 1 ? '' : 's'}!</h2><p class="reward-text"></p></div>
        <button data-go="edit" aria-label="Beloning aanpassen">${icon('pen')}</button>
      </div>` : `<button class="prize" data-go="gift">
        ${img('gift')}<span>Pak je cadeau uit!<small>Tik om je beloning te zien.</small></span>${arrow}
      </button>`}
    </section>
    ${last && !left
      ? `<button data-go="edit" class="secondary">${icon('pen')}Beloning voor de volgende kaart</button>`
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

function editor(reward, nextCard) {
  return `${title(`Beloning voor ${name}`)}
    <form class="editor panel">
      <fieldset>
        <legend>Kies een plaatje</legend>
        <div class="icons">
          ${Object.entries(rewardIcons).map(([id, label]) => `<label>
            <input type="radio" name="icon" value="${id}" ${id === reward.icon ? 'checked' : ''}>
            ${img(id, label)}${icon('check')}
          </label>`).join('')}
        </div>
      </fieldset>
      <label for="label">${nextCard ? 'Beloning voor de volgende kaart' : `Wat verdient ${name}?`}</label>
      <input id="label" name="label" placeholder="Vul een beloning in" maxlength="70" required autocomplete="off">
      <div class="buttons">
        <button type="button" class="secondary" data-go="back">Annuleren</button>
        <button class="primary">${icon('check')}Opslaan</button>
      </div>
    </form>`
}

function celebrate(task) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const party = document.createElement('div')
  party.className = 'confetti ' + task
  party.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 38; i++) {
    const piece = document.createElement('i')
    piece.style.left = Math.random() * 100 + '%'
    piece.style.animationDelay = Math.random() * 0.9 + 's'
    piece.style.animationDuration = 1.7 + Math.random() * 1.6 + 's'
    party.append(piece)
  }
  app.append(party)
  setTimeout(() => party.remove(), 4400)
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
    let body
    switch (screen) {
      case 'calendar': body = calendar(data.days); break
      case 'stickers': body = album(all); break
      case 'gift': body = present(all[cardIndex].reward); break
      case 'edit': body = editor(data.reward, count === cardSize); break
      default: body = dayScreen(data.days[today], count)
    }
    app.innerHTML = `${header(count)}<main class="${screen}">${body}</main>`
    const reward = app.querySelector('.reward-text')
    if (reward) reward.textContent = all[cardIndex].reward.label
    if (screen === 'edit') app.querySelector('#label').value = data.reward.label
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
        if (earned) celebrate(value)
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
        return celebrate('gift')
      default: render(go)
    }
  } catch (err) { handleError(err) }
})

app.addEventListener('submit', event => {
  event.preventDefault()
  const form = event.target
  const input = form.elements.label
  if (!input.value.trim()) {
    input.setCustomValidity('Vul een beloning in.')
    input.oninput = () => input.setCustomValidity('')
    input.reportValidity()
    return
  }
  try {
    setReward(name, { icon: form.elements.icon.value, label: input.value })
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
