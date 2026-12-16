import test from 'node:test'
import assert from 'node:assert/strict'
import { cards, choose, dateKey, finish, load, setReward } from './docs/days.js'

process.env.TZ = 'Europe/Amsterdam'
const store = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  },
})

test('een open scherm kan na lokale middernacht de vorige dag niet meer wijzigen of afvinken', t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-03-29T21:59:59Z') })
  const yesterday = dateKey()
  assert.equal(choose('Yara', yesterday, 'cook'), true)
  t.mock.timers.tick(1000)
  assert.equal(dateKey(), '2026-03-30')
  assert.equal(choose('Yara', yesterday, 'clear'), false)
  assert.equal(finish('Yara', yesterday, 'cook'), false)
  assert.deepEqual(load('Yara').days[yesterday], { task: 'cook', sticker: null })
})

test('alleen de laatste keuze telt en volle kaarten houden hun zeven stickers en beloning', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 1).getTime() })
  t.mock.method(Math, 'random', () => 0)
  const first = load('Mila').reward
  const next = { icon: 'movie', label: 'De film kiezen' }
  assert.deepEqual(cards(load('Mila')), [{ stickers: [], reward: first }])
  const stickers = []
  for (let i = 1; i <= 14; i++) {
    const today = dateKey()
    choose('Mila', today, 'wipe')
    choose('Mila', today, 'clear')
    assert.equal(finish('Mila', today, 'wipe'), false)
    assert.equal(finish('Mila', today, 'clear'), true)
    assert.equal(finish('Mila', today, 'clear'), false)
    assert.equal(choose('Mila', today, 'cook'), false)
    stickers.push(load('Mila').days[today].sticker)
    if (i === 7) {
      setReward('Mila', next)
      assert.deepEqual(cards(load('Mila')), [{ stickers, reward: first }])
    }
    t.mock.timers.tick(86400000)
  }
  const result = cards(load('Mila'))
  assert.deepEqual(result, [
    { stickers: stickers.slice(0, 7), reward: first },
    { stickers: stickers.slice(7), reward: next },
  ])
  for (const card of result) assert.equal(new Set(card.stickers).size, 7)
})

test('een beschadigd profiel wordt niet overschreven', () => {
  const raw = '{"days":{}}'
  localStorage.setItem('taakjes:Jonas', raw)
  assert.throws(() => choose('Jonas', dateKey(), 'dishes'))
  assert.equal(localStorage.getItem('taakjes:Jonas'), raw)
})
