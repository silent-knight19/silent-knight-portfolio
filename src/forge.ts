import { notify } from './main'
import { size, cells, bitmap, decode, encode, linkedSprite } from './pixels'
import { colors, stencils, stencil } from './stencils'
import { setupBackdrop } from './forge-scene'
import { setupCode } from './forge-preview'

const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const button = (id: string) => get<HTMLButtonElement>('#' + id)
const pad = get('.pad')
const mirror = button('mirror')
const undo = button('undo')
const redo = button('redo')
const clear = button('clear')
const play = get<HTMLAnchorElement>('#play-sprite')
const save = button('save-png')
const copy = button('copy-css')
const custom = get<HTMLInputElement>('#custom')
const tools = [...document.querySelectorAll<HTMLButtonElement>('[data-tool]')]
setupBackdrop(get<HTMLCanvasElement>('.stage canvas'))

const cacheKey = 'forge-drawing'
function initial() {
  const linked = linkedSprite()
  if (linked) {
    history.replaceState(null, '', location.pathname)
    return linked
  }
  try {
    const saved = decode(sessionStorage.getItem(cacheKey))
    if (saved) return saved
  } catch {
    /* Storage may be unavailable. */
  }
  return stencil(stencils.Potion)
}
let pixels = initial()
let ink: string = colors.r
let tool = 'pen'
let mirrored = false
let css = ''
let cursor = 0
let stroke: { id: number; last: number; before: string[]; color: string } | undefined
const past: string[][] = []
const future: string[][] = []
const starters = new Map<HTMLButtonElement, string[]>()
const swatches = new Map<HTMLButtonElement, string>()
const grid: HTMLElement[] = []

function makeButton(label: string) {
  const b = document.createElement('button')
  b.title = label
  b.setAttribute('aria-label', label)
  return b
}
function pressed(b: HTMLElement, value: boolean) {
  b.setAttribute('aria-pressed', String(value))
}
function selectTool(name: string) {
  tool = name
  for (const b of tools) pressed(b, b.dataset.tool === tool)
}
function chooseColor(color: string, fromPicker = false) {
  ink = color
  if (tool === 'erase') selectTool('pen')
  swatches.forEach((value, b) => pressed(b, !fromPicker && ink === value))
  custom.parentElement!.classList.toggle('active', fromPicker)
  custom.parentElement!.style.background = fromPicker ? color : ''
}
for (const [name, rows] of Object.entries(stencils)) {
  const b = makeButton('Load ' + name)
  const drawing = stencil(rows)
  b.append(bitmap(drawing))
  b.onclick = () => replace(drawing.slice())
  starters.set(b, drawing)
  get('.presets').append(b)
}
for (const [i, value] of Object.values(colors).entries()) {
  const name = [
    'Ink',
    'Indigo',
    'Lilac',
    'Blue',
    'Turquoise',
    'Ice',
    'White',
    'Gold',
    'Orange',
    'Coral',
    'Berry',
    'Mint',
  ][i]
  const b = makeButton(name + ' ' + value)
  b.style.setProperty('--ink', value)
  b.onclick = () => chooseColor(value)
  swatches.set(b, value)
  get('.inks').insertBefore(b, custom.parentElement!)
}
custom.oninput = () => chooseColor(custom.value, true)
custom.onclick = () => chooseColor(custom.value, true)
tools.forEach((b) => (b.onclick = () => selectTool(b.dataset.tool!)))
mirror.onclick = () => {
  mirrored = !mirrored
  pressed(mirror, mirrored)
  pad.classList.toggle('mirroring', mirrored)
}
chooseColor(ink)

for (let y = 0; y < size; y++) {
  const row = document.createElement('div')
  row.role = 'row'
  for (let x = 0; x < size; x++) {
    const cell = document.createElement('div')
    cell.role = 'gridcell'
    cell.tabIndex = grid.length === cursor ? 0 : -1
    grid.push(cell)
    row.append(cell)
  }
  pad.append(row)
}
const updateCode = setupCode(get('.source pre'))
function render(changed?: number) {
  pixels.forEach((color, i) => {
    const cell = grid[i]
    if (cell.dataset.color === color) return
    cell.dataset.color = color
    cell.style.setProperty('--pixel', color || 'transparent')
    cell.setAttribute(
      'aria-label',
      'Column ' + ((i % size) + 1) + ', row ' + (Math.floor(i / size) + 1) + ', ' + (color || 'empty'),
    )
  })
  const empty = !pixels.some(Boolean)
  get('.empty').hidden = !empty
  clear.disabled = copy.disabled = save.disabled = empty
  play.setAttribute('aria-disabled', String(empty))
  if (empty) play.removeAttribute('href')
  else play.href = '/arcade/?sprite=' + encode(pixels)
  css = updateCode(pixels, changed)
  starters.forEach((drawing, b) =>
    pressed(
      b,
      drawing.every((v, i) => v === pixels[i]),
    ),
  )
}
function syncHistory() {
  undo.disabled = !past.length
  redo.disabled = !future.length
  try {
    sessionStorage.setItem(cacheKey, encode(pixels))
  } catch {
    /* Keep the editor usable. */
  }
}
function commit(before: string[]) {
  if (before.every((v, i) => v === pixels[i])) return
  past.push(before)
  if (past.length > 60) past.shift()
  future.length = 0
  syncHistory()
}
function replace(next: string[]) {
  if (stroke) return
  const before = pixels
  pixels = next
  commit(before)
  render()
}
function step(from: string[][], to: string[][]) {
  if (!from.length || stroke) return
  to.push(pixels)
  pixels = from.pop()!
  render()
  syncHistory()
}
undo.onclick = () => step(past, future)
redo.onclick = () => step(future, past)
clear.onclick = () => replace(Array(cells).fill(''))

function reflect(i: number) {
  return i + size - 1 - 2 * (i % size)
}
function paint(i: number, color: string) {
  pixels[i] = color
  if (mirrored) pixels[reflect(i)] = color
}
function fill(i: number, color: string) {
  const target = pixels[i]
  const queue = [i]
  const visited = new Set<number>()
  while (queue.length) {
    const n = queue.pop()!
    if (pixels[n] !== target || visited.has(n)) continue
    visited.add(n)
    if (n % size) queue.push(n - 1)
    if (n % size !== size - 1) queue.push(n + 1)
    queue.push(n - size, n + size)
  }
  visited.forEach((n) => paint(n, color))
}
function mark(i: number, color: string) {
  if (tool === 'fill' && color) fill(i, color)
  else paint(i, color)
}
function moveFocus(i: number) {
  grid[cursor].tabIndex = -1
  cursor = i
  grid[i].tabIndex = 0
  grid[i].focus({ preventScroll: true })
}
function point(e: PointerEvent) {
  const box = pad.getBoundingClientRect()
  const x = Math.floor(((e.clientX - box.left) * size) / box.width)
  const y = Math.floor(((e.clientY - box.top) * size) / box.height)
  return x < 0 || x >= size || y < 0 || y >= size ? -1 : y * size + x
}
pad.onpointerdown = (e) => {
  if (stroke || !e.isPrimary || e.button !== 0) return
  const i = point(e)
  if (i < 0) return
  e.preventDefault()
  moveFocus(i)
  pad.setPointerCapture(e.pointerId)
  stroke = { id: e.pointerId, last: i, before: pixels.slice(), color: tool === 'erase' ? '' : ink }
  mark(i, stroke.color)
  render(i)
}
pad.onpointermove = (e) => {
  if (!stroke || e.pointerId !== stroke.id || tool === 'fill') return
  const i = point(e)
  const last = stroke.last
  if (i === last) return
  stroke.last = i
  if (i < 0) return
  // Interpolate between pointer samples so a fast swipe leaves a continuous line.
  const x = i % size,
    y = Math.floor(i / size)
  const dx = (last % size) - x,
    dy = Math.floor(last / size) - y
  const steps = last < 0 ? 1 : Math.max(Math.abs(dx), Math.abs(dy))
  for (let n = 0; n < steps; n++)
    paint(Math.round(x + (dx * n) / steps) + size * Math.round(y + (dy * n) / steps), stroke.color)
  render(i)
}
function finish(e: PointerEvent) {
  if (!stroke || stroke.id !== e.pointerId) return
  commit(stroke.before)
  stroke = undefined
}
pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = finish
pad.onkeydown = (e) => {
  if (stroke) return
  const x = cursor % size
  switch (e.key) {
    case 'ArrowLeft':
      if (x) moveFocus(cursor - 1)
      break
    case 'ArrowRight':
      if (x < size - 1) moveFocus(cursor + 1)
      break
    case 'ArrowUp':
      if (cursor >= size) moveFocus(cursor - size)
      break
    case 'ArrowDown':
      if (cursor < cells - size) moveFocus(cursor + size)
      break
    case 'Enter':
    case ' ':
    case 'Delete':
    case 'Backspace': {
      const before = pixels.slice()
      mark(cursor, tool === 'erase' || e.key === 'Delete' || e.key === 'Backspace' ? '' : ink)
      commit(before)
      render(cursor)
      break
    }
    default:
      return
  }
  e.preventDefault()
}
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]') || e.target === custom) return
  const key = e.key.toLowerCase()
  if (key === 'z' || key === 'y') {
    e.preventDefault()
    if (key === 'y' || e.shiftKey) redo.click()
    else undo.click()
  }
})
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(css)
    notify('CSS copied')
  } catch {
    const code = get('.source code')
    const selection = window.getSelection()
    selection?.selectAllChildren(code)
    notify('CSS selected. Use Copy to save it.')
  }
}
save.onclick = () => {
  const link = document.createElement('a')
  link.download = 'sprite.png'
  link.href = bitmap(pixels, 16).toDataURL('image/png')
  link.click()
}
render()
syncHistory()
