import { FLOOR, HEIGHT } from './runner-world'
import { drawKnight } from './runner-sprites'
import { beacons, platforms, trailLength, createTrailLandscape } from './trail-landscape'
import './hero-trail.css'

const step = 1 / 120
const runSpeed = 168
const moveLeft = ['ArrowLeft', 'KeyA']
const moveRight = ['ArrowRight', 'KeyD']
const jumpKeys = ['Space', 'ArrowUp', 'KeyW']
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string }

export function setupTrail(trail: HTMLElement, launch: HTMLButtonElement) {
  const hero = trail.closest('section')!
  const canvas = trail.querySelector('canvas')!
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Canvas unavailable')

  const exit = trail.querySelector<HTMLButtonElement>('.trail-exit')!
  const finish = trail.querySelector<HTMLElement>('.trail-finish')!
  const replay = trail.querySelector<HTMLButtonElement>('.trail-replay')!
  const touch = trail.querySelector<HTMLElement>('.trail-touch')!
  const intro = hero.querySelector<HTMLElement>('.intro')!
  const controls = hero.querySelector<HTMLElement>('.scene-controls')!
  const note = trail.querySelector<HTMLElement>('.trail-announcement')!
  const goal = trail.querySelector('.trail-objective div span')!
  const score = trail.querySelector('.trail-score')!
  const map = trail.querySelector<HTMLElement>('.trail-map')!
  const nodes = [...map.querySelectorAll('b')]
  const area = trail.querySelector('h2')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const palette = document.querySelector<HTMLDialogElement>('.palette')!
  const keys = new Set<string>()
  const held = new Map<number, number>()
  const lit = new Set<number>()
  const sparks: Spark[] = []
  beacons.forEach(({ x }, index) => (nodes[index].style.left = (x / trailLength) * 100 + '%'))

  let active = false
  let visible = true
  let frame = 0
  let last = 0
  let elapsed = 0
  let accumulator = 0
  let playerX = 77
  let playerY = FLOOR
  let previousX = playerX
  let previousY = playerY
  let camera = 0
  let vx = 0
  let vy = 0
  let direction = 1
  let grounded = true
  let jumps = 0
  let bufferedJump = 0
  let coyote = 0
  let tapDirection = 0
  let tapUntil = 0
  let drawLandscape: ReturnType<typeof createTrailLandscape> | undefined

  function announce(message: string) {
    note.textContent = message
  }

  function burst(x: number, y: number, color: string, count: number, speed: number) {
    if (reduced.matches) return
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI - Math.PI
      const velocity = speed * (0.4 + Math.random() * 0.6)
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 0.3 + Math.random() * 0.45,
        color,
      })
    }
  }

  function updateProgress() {
    score.textContent = lit.size + ' / ' + beacons.length
    nodes.forEach((node, i) => node.classList.toggle('lit', lit.has(i)))
    const complete = lit.size === beacons.length
    goal.textContent = complete ? 'Beacons lit' : 'Light the beacons'
    finish.hidden = !complete
  }

  function jump() {
    bufferedJump = 0.14
    wake()
  }

  function update(dt: number) {
    previousX = playerX
    previousY = playerY
    let input = Number(moveRight.some((key) => keys.has(key))) - Number(moveLeft.some((key) => keys.has(key)))
    for (const value of held.values()) input += value
    if (!input && elapsed < tapUntil) input = tapDirection
    input = Math.sign(input)
    vx += (input * runSpeed - vx) * (1 - Math.exp(-(input ? 20 : 29) * dt))
    if (input) direction = input
    if (Math.abs(vx) < 0.15) vx = 0
    playerX = clamp(playerX + vx * dt, 21, trailLength - 23)

    if (bufferedJump > 0 && jumps < 2) {
      // Walking off a ledge leaves a short grace period for the first jump.
      if (grounded || coyote > 0) jumps = 0
      else jumps = Math.max(jumps, 1)
      vy = jumps++ ? -211 : -241
      bufferedJump = 0
      grounded = false
      coyote = 0
      burst(playerX, playerY, '#c7d4ff', 7, 35)
    }
    bufferedJump = Math.max(0, bufferedJump - dt)
    coyote = Math.max(0, coyote - dt)

    vy += 650 * dt
    const next = playerY + vy * dt
    let floor = FLOOR
    if (vy >= 0) {
      for (const { x, w, y } of platforms) {
        if (playerX + 5 > x && playerX - 5 < x + w && playerY <= y && next >= y)
          floor = Math.min(floor, y)
      }
    }
    if (next >= floor && vy >= 0) {
      if (!grounded) burst(playerX, floor, '#a7c7e7', 9, 46)
      playerY = floor
      vy = 0
      grounded = true
      coyote = 0.09
      jumps = 0
    } else {
      playerY = next
      grounded = false
    }

    beacons.forEach(({ x, y, place, color }, i) => {
      if (lit.has(i) || Math.abs(playerX - x) > 20 || Math.abs(playerY - y) > 21) return
      lit.add(i)
      burst(x, y - 24, color, 38, 104)
      updateProgress()
      announce(lit.size === beacons.length ? 'All three beacons are lit.' : place + ' beacon lit.')
    })
    for (let i = sparks.length - 1; i >= 0; i--) {
      const particle = sparks[i]
      particle.life -= dt
      if (particle.life <= 0) sparks.splice(i, 1)
      else {
        particle.x += particle.vx * dt
        particle.y += particle.vy * dt
        particle.vy += 96 * dt
      }
    }
  }

  function draw(dt: number) {
    if (!ctx || !drawLandscape) return
    const fraction = accumulator / step
    const x = previousX + (playerX - previousX) * fraction
    const y = previousY + (playerY - previousY) * fraction
    const target = clamp(x - canvas.width * 0.43, 0, trailLength - canvas.width)
    camera = dt && !reduced.matches ? camera + (target - camera) * (1 - Math.exp(-dt * 8)) : target
    const time = reduced.matches ? 0 : elapsed
    const top = drawLandscape(ctx, camera, time, lit)
    const screenX = Math.round(x - Math.round(camera))
    const screenY = Math.round(y) + top
    ctx.save()
    ctx.translate(screenX, screenY)
    ctx.scale(direction, 1)
    drawKnight(ctx, 0, 0, time, !grounded, grounded && Math.abs(vx) > 15)
    ctx.restore()

    for (const particle of sparks) {
      ctx.globalAlpha = Math.min(1, particle.life * 2)
      ctx.fillStyle = particle.color
      ctx.fillRect(Math.round(particle.x - camera), Math.round(particle.y + top), 2, 2)
    }
    ctx.globalAlpha = 1
    map.style.setProperty('--position', (x / trailLength) * 100 + '%')
    const region = x < 535 ? 0 : x < 1230 ? 1 : 2
    const name = beacons[region].place
    if (area.textContent !== name) area.textContent = name
  }

  function resize() {
    if (!active) return
    const rect = canvas.getBoundingClientRect()
    const shortSide = Math.max(1, rect.height)
    const scale = Math.min(shortSide / HEIGHT, Math.max(1, rect.width / 221))
    const width = Math.min(trailLength, Math.round(rect.width / scale))
    const height = Math.max(HEIGHT, Math.round(rect.height / scale))
    if (width === canvas.width && height === canvas.height && drawLandscape) return
    canvas.width = width
    canvas.height = height
    drawLandscape = createTrailLandscape(width, height)
    draw(0)
  }

  function tick(now: number) {
    frame = 0
    if (!active || !visible || document.hidden || !document.hasFocus() || palette.open) {
      last = 0
      return
    }
    const dt = last ? Math.min((now - last) / 1000, 0.05) : step
    last = now
    elapsed += dt
    accumulator += dt
    while (accumulator >= step) {
      update(step)
      accumulator -= step
    }
    draw(dt)
    const moving = keys.size || held.size || elapsed < tapUntil || bufferedJump || vx || !grounded
    if (!reduced.matches || moving) wake()
    else last = 0
  }

  function wake() {
    if (active && visible && !frame) frame = requestAnimationFrame(tick)
  }

  function releaseInputs() {
    keys.clear()
    held.clear()
    tapUntil = 0
    bufferedJump = 0
    vx = 0
    touch.querySelectorAll('.held').forEach((button) => button.classList.remove('held'))
  }

  function close(restoreFocus = true) {
    if (!active) return
    active = false
    releaseInputs()
    cancelAnimationFrame(frame)
    frame = last = 0
    trail.hidden = false // Clear focus before hiding the game surface.
    hero.classList.remove('exploring')
    launch.setAttribute('aria-expanded', 'false')
    intro.inert = controls.inert = false
    if (restoreFocus) launch.focus({ preventScroll: true })
    trail.hidden = true
    hero.dispatchEvent(new Event('trailchange'))
  }

  function reset() {
    releaseInputs()
    previousX = playerX = 77
    previousY = playerY = FLOOR
    vy = 0
    grounded = true
    direction = 1
    camera = 0
    jumps = coyote = accumulator = 0
    sparks.length = 0
    lit.clear()
    updateProgress()
    canvas.focus({ preventScroll: true })
    draw(0)
    wake()
  }

  exit.onclick = () => close()
  replay.onclick = reset
  finish.querySelector('a')!.addEventListener('click', () => {
    close(false)
    const projects = document.querySelector<HTMLElement>('#projects')!
    projects.tabIndex = -1
    projects.focus({ preventScroll: true })
  })
  hero.querySelectorAll('a[href="#projects"]').forEach((a) => {
    if (!finish.contains(a)) a.addEventListener('click', () => close(false))
  })
  canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }))

  const observer = new ResizeObserver(resize)
  observer.observe(trail)
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      if (!visible) releaseInputs()
      else wake()
    },
    { threshold: 0.25 },
  ).observe(hero)
  window.addEventListener('blur', releaseInputs)
  window.addEventListener('focus', wake)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseInputs()
    else wake()
  })
  reduced.addEventListener('change', () => {
    if (reduced.matches) sparks.length = 0
    wake()
  })
  new MutationObserver(() => {
    if (palette.open) releaseInputs()
    else wake()
  }).observe(palette, { attributes: true, attributeFilter: ['open'] })

  document.addEventListener('keydown', (event) => {
    if (!active || palette.open || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.code === 'Escape' && !document.querySelector('header.open')) {
      close()
      return
    }
    if (!(document.activeElement === canvas || touch.contains(document.activeElement))) return
    const code = event.code
    if (moveLeft.includes(code) || moveRight.includes(code)) {
      event.preventDefault()
      keys.add(code)
      wake()
    } else if (jumpKeys.includes(code) && (document.activeElement === canvas || code !== 'Space')) {
      event.preventDefault()
      if (!event.repeat) jump()
    }
  })
  document.addEventListener('keyup', (event) => keys.delete(event.code))
  trail.addEventListener('focusout', (event) => {
    if (!trail.contains(event.relatedTarget as Node | null)) releaseInputs()
  })

  touch.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((button) => {
    const dir = Number(button.dataset.move)
    function nudge() {
      tapDirection = dir
      tapUntil = elapsed + 0.125
      wake()
    }
    button.onpointerdown = (event) => {
      if (event.button !== 0) return
      button.setPointerCapture(event.pointerId)
      held.set(event.pointerId, dir)
      button.classList.add('held')
      nudge()
    }
    button.onlostpointercapture = (event) => {
      held.delete(event.pointerId)
      button.classList.remove('held')
    }
    button.onclick = (event) => {
      if (!event.detail) nudge()
    }
  })
  touch.querySelector<HTMLButtonElement>('[data-jump]')!.onclick = jump

  updateProgress()
  return function open() {
    active = true
    launch.setAttribute('aria-expanded', 'true')
    hero.classList.add('exploring')
    trail.hidden = false
    intro.inert = controls.inert = true
    hero.scrollIntoView({ block: 'start', behavior: 'instant' })
    canvas.focus({ preventScroll: true })
    hero.dispatchEvent(new Event('trailchange'))
    resize()
    announce('Moonlit Trail. Move right to find the first beacon.')
    wake()
  }
}
