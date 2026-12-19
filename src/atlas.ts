import './main'
import { catalog, repository, projectUrl, hasStory } from './catalog'
const root = document.querySelector<HTMLElement>('.atlas')!
const [mapView, listView] = root.querySelectorAll<HTMLButtonElement>('.view-switch button')
const list = root.querySelector<HTMLElement>('#list')!
const map = root.querySelector<HTMLElement>('#explore')!
const pins = root.querySelector('.pins')!
const [prev, next] = root.querySelectorAll<HTMLButtonElement>('.travel-nav button')
const panel = root.querySelector<HTMLElement>('.destination')!
const story = root.querySelector<HTMLAnchorElement>('.primary')!
const repo = root.querySelector<HTMLAnchorElement>('.repo')!
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const pad = (i: number) => String(i).padStart(2, '0')
let current = 0

// Each sparkle follows the same arc, with the largest a few frames ahead.
const island = root.querySelector<HTMLElement>('.island')!
const sparks = Array.from({ length: 7 }, () => {
  const spark = document.createElement('div')
  spark.className = 'traveller'
  spark.setAttribute('aria-hidden', 'true')
  spark.innerHTML = '<svg><use href="#star"/></svg>'
  island.append(spark)
  return spark
})
function fly(from: number, to: number) {
  const [x, y] = catalog[from].at
  const [endX, endY] = catalog[to].at
  const w = island.clientWidth / 100
  const h = island.clientHeight / 100
  const distance = Math.hypot((endX - x) * w, (endY - y) * h)
  const lift = Math.min(distance * 0.27, h * 14)
  const path = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24
    const left = (x + (endX - x) * t) * w
    const top = (y + (endY - y) * t) * h + 18 - 4 * t * (1 - t) * lift
    return {
      transform: 'translate(' + left + 'px,' + top + 'px)',
      opacity: Math.min(1, 10 * t, 6 * (1 - t)),
    }
  })
  sparks.forEach((spark, i) => {
    spark.getAnimations().forEach((a) => a.cancel())
    spark.style.fontSize = 22 / (1 + i * 0.7) + 'px'
    spark.animate(path, { duration: 320 + distance * 0.42, delay: i * 18, easing: 'ease-in-out' })
  })
}

function display(i: number, animate = true) {
  const from = current
  current = (i + catalog.length) % catalog.length
  if (animate && !map.hidden && !reduce.matches && from !== current) fly(from, current)
  const project = catalog[current]
  root.querySelector('.position')!.textContent = pad(current + 1) + ' / ' + pad(catalog.length)
  pins
    .querySelectorAll('button')
    .forEach((pin, index) => pin.setAttribute('aria-pressed', String(current === index)))
  panel.querySelector('.place span')!.textContent = project.place
  panel.querySelector('h2')!.textContent = project.name
  panel.querySelector('p')!.textContent = project.description
  panel.querySelector('.tech')!.textContent = project.tech
  repo.href = repository(project)
  story.hidden = !hasStory(project.id)
  story.href = projectUrl(project.id)
  if (animate && !reduce.matches)
    panel.animate(
      [
        { opacity: 0.3, transform: 'translateY(9px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 320, easing: 'ease-out' },
    )
}
function view(useList: boolean) {
  mapView.setAttribute('aria-pressed', String(!useList))
  listView.setAttribute('aria-pressed', String(useList))
  list.hidden = !useList
  map.hidden = useList
}
function choose(i: number) {
  display(i)
  history.replaceState(null, '', '#' + catalog[current].id)
  view(false)
}
function restore() {
  const name = location.hash.slice(1)
  const i = catalog.findIndex((p) => p.id === name)
  display(Math.max(i, 0), false)
  view(name === 'list')
}
catalog.forEach((p, i) => {
  const pin = document.createElement('button')
  pin.className = 'pin'
  pin.style.left = p.at[0] + '%'
  pin.style.top = p.at[1] + '%'
  pin.title = p.name + ' · ' + p.place
  pin.setAttribute('aria-label', pad(i + 1) + ' ' + p.name)
  pin.innerHTML = '<span>' + p.name + '</span><b>' + pad(i + 1) + '</b>'
  pin.onclick = () => choose(i)
  pins.append(pin)
})
prev.onclick = () => choose(current - 1)
next.onclick = () => choose(current + 1)
listView.onclick = () => {
  view(true)
  history.replaceState(null, '', '#list')
}
mapView.onclick = () => choose(current)
window.addEventListener('hashchange', restore)
document.addEventListener('keydown', (e) => {
  if (
    map.hidden ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    (e.target !== document.body && !map.contains(e.target as Node))
  )
    return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    choose(current + (e.key === 'ArrowRight' ? 1 : -1))
    if (pins.contains(e.target as Node))
      (pins.children[current] as HTMLButtonElement).focus({ preventScroll: true })
  }
})
restore()
