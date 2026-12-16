const scope = self.registration.scope
const prefix = `taakjes:${scope}:`
// Verhoog de versie bij elke release, ook als alleen een plaatje verandert.
const version = prefix + 'v6'
const art = [
  'mila', 'jonas', 'yara', 'clear', 'wipe', 'dishes', 'cook', 'toys', 'room',
  'ice', 'candy', 'movie', 'slide', 'pad', 'book', 'gift',
  'fox', 'bunny', 'dino', 'star', 'rainbow', 'planet',
  'bear', 'bee', 'panda', 'truck', 'wheel', 'pup', 'rocket', 'moon', 'comet',
]
const files = [
  'index.html', 'style.css', 'settings.css', 'app.js', 'days.js', 'ui.js', 'settings.js', 'fredoka.woff2',
  'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  ...art.map(name => `art/${name}.png`),
].map(path => new URL(path, scope).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(files.map(url => new Request(url, { cache: 'reload' })))
  ))
})

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key))
  )))
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (event.request.mode === 'navigate') url.search = ''
  const file = url.href === scope ? new URL('index.html', scope).href : url.href
  if (!files.includes(file)) return
  event.respondWith(caches.match(file, { cacheName: version }).then(hit => hit || fetch(event.request)))
})
