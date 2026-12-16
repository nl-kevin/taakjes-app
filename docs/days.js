export const names = ['Mila', 'Jonas', 'Yara']

export const tasks = {
  clear: 'Tafel afruimen',
  wipe: 'Tafel poetsen',
  dishes: 'Vaatwasser inruimen',
  cook: 'Helpen met eten koken',
  toys: 'Speelgoed opruimen',
  room: 'Kamer opruimen',
}

export const rewardIcons = {
  ice: 'IJsje', candy: 'Snoep', movie: 'Film', slide: 'Speeltuin',
  pad: 'Spelletje', book: 'Verhaal', gift: 'Cadeautje',
}

export const effects = {
  auto: 'Standaard', confetti: 'Confetti', stars: 'Sterren',
  bubbles: 'Bubbels', hearts: 'Hartjes', rainbow: 'Regenboog',
}

const oldDefaults = {
  Mila: { icon: 'candy', label: 'Een snoepje uitkiezen' },
  Jonas: { icon: 'slide', label: 'Samen naar de speeltuin' },
  Yara: { icon: 'book', label: 'Een extra verhaaltje voor het slapengaan' },
}

const shared = ['fox', 'bunny', 'dino', 'star', 'rainbow', 'planet']
const pools = {
  Mila: [...shared, 'mila', 'bear', 'bee', 'panda'],
  Jonas: [...shared, 'jonas', 'truck', 'wheel', 'pup'],
  Yara: [...shared, 'yara', 'rocket', 'moon', 'comet'],
}

export const cardSize = 7

export function dateKey(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getProfile() {
  const name = localStorage.getItem('taakjes:profile')
  return names.includes(name) ? name : null
}

export function setProfile(name) {
  if (names.includes(name)) localStorage.setItem('taakjes:profile', name)
}

function validReward(reward) {
  return typeof reward?.icon === 'string' && Object.hasOwn(rewardIcons, reward.icon)
    && typeof reward.label === 'string' && reward.label.trim() !== ''
}

function validTask(id) {
  return typeof id === 'string' && Object.hasOwn(tasks, id)
}

function validData(name, data) {
  const days = data?.days
  if (!days || typeof days !== 'object' || Array.isArray(days)) return false
  // Een volgende kaart kan al een doel hebben als een eerdere sticker wordt teruggedraaid.
  if (!Array.isArray(data.goals) || !data.goals.every(goal => goal === null || validReward(goal))) return false

  for (const [date, day] of Object.entries(days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !validTask(day?.task)) return false
    if (day.sticker !== null && !pools[name].includes(day.sticker)) return false
  }
  return true
}

export function load(name) {
  if (!names.includes(name)) throw new Error('Onbekend profiel')
  const raw = localStorage.getItem(`taakjes:${name}`)
  if (raw === null) return { days: {}, goals: [] }

  let data = JSON.parse(raw)
  // De eerste versie vulde een voorbeeld in en herhaalde het doel na een volle kaart.
  if (!data?.goals && Array.isArray(data?.earned) && validReward(data.reward)) {
    const example = oldDefaults[name]
    const same = (a, b) => a?.icon === b.icon && a.label === b.label
    const goals = data.earned.map(goal => same(goal, example) ? null : goal)
    if (!same(data.reward, example) && !same(data.earned.at(-1), data.reward)) goals.push(data.reward)
    data = { days: data.days, goals }
  }
  if (!validData(name, data)) throw new Error(`De opgeslagen taakjes van ${name} zijn beschadigd.`)
  return data
}

function save(name, data) {
  localStorage.setItem(`taakjes:${name}`, JSON.stringify(data))
}

export function setReward(name, index, reward) {
  if (!validReward(reward)) throw new Error('Kies een plaatje en vul een doel in.')
  const data = load(name)
  const all = cards(data)
  if (!Number.isInteger(index) || index < 0 || index > all.length || all[index]?.canOpen) return false
  if (index === all.length && !all.at(-1).canOpen) return false
  data.goals[index] = { icon: reward.icon, label: reward.label.trim() }
  save(name, data)
  return true
}

export function effectFor(taskId) {
  const effect = localStorage.getItem(`taakjes:effect:${taskId}`)
  return Object.hasOwn(effects, effect) ? effect : 'auto'
}

export function setEffect(taskId, effect) {
  if (!validTask(taskId) || typeof effect !== 'string' || !Object.hasOwn(effects, effect)) return false
  localStorage.setItem(`taakjes:effect:${taskId}`, effect)
  return true
}

function completedDays(days) {
  return Object.keys(days).sort().map(key => days[key]).filter(day => day.sticker)
}

export function cards(data) {
  const stickers = completedDays(data.days).map(day => day.sticker)
  const count = Math.max(1, Math.ceil(stickers.length / cardSize))
  return Array.from({ length: count }, (_, i) => {
    const items = stickers.slice(i * cardSize, (i + 1) * cardSize)
    const reward = data.goals[i] ?? null
    return { stickers: items, reward, canOpen: items.length === cardSize && !!reward }
  })
}

export function choose(name, dateString, taskId) {
  return dateString === dateKey() && taskId !== null && plan(name, [dateString], taskId)
}

export function plan(name, dates, taskId) {
  if (!names.includes(name) || (taskId !== null && !validTask(taskId))) return false
  if (!Array.isArray(dates) && !(dates instanceof Set)) return false
  const data = load(name)
  const today = dateKey()
  let changed = false
  for (const key of dates) {
    if (typeof key !== 'string' || key < today || dateKey(new Date(`${key}T12:00:00`)) !== key) continue
    const day = data.days[key]
    if (day?.sticker || (day?.task ?? null) === taskId) continue
    if (taskId === null) delete data.days[key]
    else data.days[key] = { task: taskId, sticker: null }
    changed = true
  }
  if (changed) save(name, data)
  return changed
}

function pickSticker(name, stickers) {
  const available = stickers.length === cardSize ? pools[name] : pools[name].filter(id => !stickers.includes(id))
  return available[Math.floor(Math.random() * available.length)]
}

export function finish(name, dateString, taskId) {
  if (dateString !== dateKey() || !names.includes(name)) return false
  const data = load(name)
  const day = data.days[dateString]
  if (!day || day.sticker || day.task !== taskId) return false

  day.sticker = pickSticker(name, cards(data).at(-1).stickers)
  save(name, data)
  return true
}

export function undo(name, key) {
  if (!names.includes(name)) return false
  const data = load(name)
  if (!data.days[key]?.sticker) return false
  data.days[key].sticker = null

  // Alleen een doorgeschoven sticker die nu dubbel voorkomt krijgt een ander plaatje.
  const stickers = []
  for (const day of completedDays(data.days)) {
    if (stickers.includes(day.sticker)) day.sticker = pickSticker(name, stickers)
    stickers.push(day.sticker)
    if (stickers.length === cardSize) stickers.length = 0
  }
  save(name, data)
  return true
}
