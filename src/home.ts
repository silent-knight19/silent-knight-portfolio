import { notify } from './main'
import { setupSky } from './sky'

const clock = document.querySelector('time')!
const format = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
})
function updateTime() {
  clock.textContent = format.format(new Date()) + ' IST'
}
updateTime()
setInterval(updateTime, 10000)

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const scene = document.querySelector<HTMLElement>('.scene')!
const scenes = [...document.querySelectorAll<HTMLButtonElement>('[data-scene]')]
let current = scene.querySelector('img')!
let pending = 0
// A stepped mask reveals the next illustration in bands of pixels. The previous scene
// stays visible until the next one has decoded, even on slow connections.
function reveal(previous: HTMLImageElement, next: HTMLImageElement) {
  if (reduce.matches) {
    previous.remove()
    return
  }
  const cols = 96,
    rows = 54
  const offsets = Array.from(
    { length: rows },
    (_, i) => 0.07 * Math.sin(i * 0.27) + Math.random() * 0.07,
  )
  const start = performance.now()
  function tick(t: number) {
    if (next !== current || reduce.matches || t - start > 800) {
      next.style.clipPath = ''
      previous.remove()
      return
    }
    const p = (t - start) / 800
    const ease = p * p * (3 - 2 * p)
    const edge = offsets.flatMap((offset, y) => {
      const x = (Math.round(Math.min(1, Math.max(0, 1.1 + offset - ease * 1.32)) * cols) * 100) / cols
      return [x + '% ' + (y * 100) / rows + '%', x + '% ' + ((y + 1) * 100) / rows + '%']
    })
    next.style.clipPath = 'polygon(100% 0,' + edge.join(',') + ',100% 100%)'
    requestAnimationFrame(tick)
  }
  tick(start)
}
async function choose(button: HTMLButtonElement, initial = false) {
  const id = ++pending
  const name = button.dataset.scene!
  if (document.body.dataset.world === name) return
  const image = new Image()
  image.src = '/art/' + (name === 'sunset' ? 'valley' : name) + '.webp'
  image.alt = ''
  button.setAttribute('aria-busy', 'true')
  try {
    await image.decode()
  } catch {
    if (id === pending) notify('Scene unavailable. Please try again.')
    return
  } finally {
    button.removeAttribute('aria-busy')
  }
  if (id !== pending) return
  const previous = current
  current = image
  previous.after(image)
  document.body.dataset.world = name
  scenes.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
  if (initial) previous.remove()
  else reveal(previous, image)
  try {
    sessionStorage.setItem('landscape', name)
  } catch {
    /* storage disabled */
  }
}
scenes.forEach((button) => (button.onclick = () => choose(button)))
try {
  const saved = scenes.find((b) => b.dataset.scene === sessionStorage.getItem('landscape'))
  if (saved) void choose(saved, true)
} catch {
  /* storage disabled */
}
setupSky(document.querySelector('.sky')!, reduce)

const launch = document.querySelector<HTMLButtonElement>('.trail-launch')!
const trail = document.querySelector<HTMLElement>('#hero-trail')!
let enterTrail: (() => void) | undefined
launch.addEventListener('click', async () => {
  if (launch.getAttribute('aria-busy')) return
  launch.setAttribute('aria-busy', 'true')
  try {
    enterTrail ??= (await import('./hero-trail')).setupTrail(trail, launch)
    enterTrail()
  } catch {
    notify('The trail is unavailable. Try again.')
  } finally {
    launch.removeAttribute('aria-busy')
  }
})

const embers = document.querySelector('.embers')!
for (let i = 0; i < 16; i++) {
  const ember = document.createElement('i')
  ember.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;animation-delay:-' +
    Math.random() * 5 +
    's;animation-duration:' +
    (2 + Math.random() * 3) +
    's;--drift:' +
    (Math.random() * 40 - 12) +
    'px'
  embers.append(ember)
}

// Keep the arcade scene off the homepage's initial download path.
const invitation = document.querySelector<HTMLElement>('.forge-invite')!
const loadPreview = new IntersectionObserver(
  ([entry], observer) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    void import('./forge-invite').then(({ setupInvitation }) => setupInvitation(invitation))
  },
  { rootMargin: '550px' },
)
loadPreview.observe(invitation)
