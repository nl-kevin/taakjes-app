export const names = ['Mila', 'Jonas', 'Yara']

export const tasks = {
  clear: 'Tafel afruimen',
  wipe: 'Tafel poetsen',
  dishes: 'Vaatwasser inruimen',
  cook: 'Helpen met eten koken',
}

export const rewardIcons = {
  ice: 'IJsje', candy: 'Snoep', movie: 'Film', slide: 'Speeltuin',
  pad: 'Spelletje', book: 'Verhaal', gift: 'Cadeautje',
}

const defaults = {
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
  if (!validReward(data.reward) || !Array.isArray(data.earned) || !data.earned.every(validReward)) return false

  let completed = 0
  for (const [date, day] of Object.entries(days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !validTask(day?.task)) return false
    if (day.sticker === null) continue
    if (!pools[name].includes(day.sticker)) return false
    completed++
  }
  return data.earned.length === Math.floor(completed / cardSize)
}

export function load(name) {
  if (!names.includes(name)) throw new Error('Onbekend profiel')
  const raw = localStorage.getItem(`taakjes:${name}`)
  if (raw === null) return { days: {}, reward: { ...defaults[name] }, earned: [] }

  const data = JSON.parse(raw)
  if (!validData(name, data)) throw new Error(`De opgeslagen taakjes van ${name} zijn beschadigd.`)
  return data
}

function save(name, data) {
  localStorage.setItem(`taakjes:${name}`, JSON.stringify(data))
}

export function setReward(name, reward) {
  if (!validReward(reward)) throw new Error('Kies een plaatje en vul een beloning in.')
  const data = load(name)
  data.reward = { icon: reward.icon, label: reward.label.trim() }
  save(name, data)
}

export function cards(data) {
  const stickers = Object.keys(data.days).sort().map(key => data.days[key].sticker).filter(Boolean)
  const count = Math.max(1, Math.ceil(stickers.length / cardSize))
  return Array.from({ length: count }, (_, i) => ({
    stickers: stickers.slice(i * cardSize, (i + 1) * cardSize),
    reward: data.earned[i] ?? data.reward,
  }))
}

export function choose(name, dateString, taskId) {
  if (dateString !== dateKey() || !names.includes(name) || !validTask(taskId)) return false
  const data = load(name)
  if (data.days[dateString]?.sticker) return false
  data.days[dateString] = { task: taskId, sticker: null }
  save(name, data)
  return true
}

export function finish(name, dateString, taskId) {
  if (dateString !== dateKey() || !names.includes(name)) return false
  const data = load(name)
  const day = data.days[dateString]
  if (!day || day.sticker || day.task !== taskId) return false

  const { stickers } = cards(data).at(-1)
  const available = stickers.length === cardSize ? pools[name] : pools[name].filter(id => !stickers.includes(id))
  day.sticker = available[Math.floor(Math.random() * available.length)]
  if (stickers.length === cardSize - 1) data.earned.push(data.reward)
  save(name, data)
  return true
}
