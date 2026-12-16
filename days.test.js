import test from 'node:test'
import assert from 'node:assert/strict'
import { cards, choose, dateKey, finish, load, plan, setReward, undo } from './docs/days.js'

process.env.TZ = 'Europe/Amsterdam'
const store = new Map()
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  },
})

test.beforeEach(() => store.clear())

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

test('plannen en wissen in bulk laten eerdere dagen en afgeronde taken intact', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 1).getTime() })
  const dates = ['2026-12-01', '2026-12-02', '2026-12-03']
  plan('Jonas', dates, 'toys')
  t.mock.timers.tick(86400000)
  assert.equal(finish('Jonas', dateKey(), 'toys'), true)
  const before = load('Jonas').days
  assert.equal(plan('Jonas', new Set(dates), 'room'), true)
  assert.deepEqual(load('Jonas').days, { ...before, '2026-12-03': { task: 'room', sticker: null } })
  assert.equal(plan('Jonas', dates, null), true)
  delete before['2026-12-03']
  assert.deepEqual(load('Jonas').days, before)
})

test('alleen de laatste keuze telt en terugdraaien behoudt doelen en unieke stickers per kaart', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 1).getTime() })
  t.mock.method(Math, 'random', () => 0)
  const first = { icon: 'candy', label: 'Een snoepje uitkiezen' }
  const next = { icon: 'movie', label: 'De film kiezen' }
  assert.equal(cards(load('Mila'))[0].reward, null)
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
      assert.equal(cards(load('Mila'))[0].canOpen, false)
      setReward('Mila', 0, first)
      assert.equal(cards(load('Mila'))[0].canOpen, true)
    }
    if (i === 8) {
      assert.equal(cards(load('Mila'))[1].reward, null)
      setReward('Mila', 1, next)
      assert.equal(cards(load('Mila'))[1].canOpen, false)
    }
    t.mock.timers.tick(86400000)
  }
  const result = cards(load('Mila'))
  assert.deepEqual(result, [
    { stickers: stickers.slice(0, 7), reward: first, canOpen: true },
    { stickers: stickers.slice(7), reward: next, canOpen: true },
  ])
  for (const card of result) assert.equal(new Set(card.stickers).size, 7)

  const third = { icon: 'ice', label: 'Een ijsje halen' }
  assert.equal(setReward('Mila', 2, third), true)
  assert.equal(undo('Mila', '2026-12-02'), true)
  const data = load('Mila')
  assert.deepEqual(data.days['2026-12-02'], { task: 'clear', sticker: null })
  assert.deepEqual(data.goals, [first, next, third])
  const [full, open] = cards(data)
  assert.equal(new Set(full.stickers).size, 7)
  assert.equal(open.stickers.length, 6)
  assert.equal(open.canOpen, false)
})

test('bestaande kaarten behouden eigen doelen zonder voorbeeld of automatische herhaling', () => {
  const day = { task: 'cook', sticker: 'star' }
  const old = { days: { '2026-12-01': day }, earned: [] }
  const custom = { icon: 'slide', label: 'Samen naar het park' }
  for (const [label, expected] of [['Samen naar de speeltuin', null], [custom.label, custom]]) {
    localStorage.setItem('taakjes:Jonas', JSON.stringify({ ...old, reward: { icon: 'slide', label } }))
    assert.deepEqual(cards(load('Jonas'))[0], { stickers: ['star'], reward: expected, canOpen: false })
  }
  const days = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`2026-12-0${i + 1}`, day]))
  localStorage.setItem('taakjes:Jonas', JSON.stringify({ days, earned: [custom], reward: custom }))
  assert.deepEqual(cards(load('Jonas')).map(card => card.reward), [custom, null])
})

test('een beschadigd profiel wordt niet overschreven', () => {
  const raw = '{"days":{}}'
  localStorage.setItem('taakjes:Jonas', raw)
  assert.throws(() => choose('Jonas', dateKey(), 'dishes'))
  assert.equal(localStorage.getItem('taakjes:Jonas'), raw)
})
