import { FLOOR, HEIGHT, paintWorld } from './runner-world'
import { drawKnight, drawGem, drawSpikes } from './runner-sprites'

type Mode = 'ready' | 'running' | 'paused' | 'over'
type Target = { kind: 'gem' | 'spikes'; x: number; height: number; count: number }
type Dust = { x: number; y: number; dx: number; dy: number; color: string; life: number }

const bestKey = 'knight-run-best'
const STEP = 1 / 120
const reward = 50

export function setupArcade(host: HTMLElement, collectible?: HTMLCanvasElement): void {
  const el = <T extends HTMLElement>(s: string) => host.querySelector<T>(s)!
  const stage = el('.kr-stage')
  const canvas = el<HTMLCanvasElement>('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })!
  const action = el<HTMLButtonElement>('.kr-action')
  const jump = el<HTMLButtonElement>('.kr-jump')
  const pause = el<HTMLButtonElement>('.kr-pause')
  const meter = el('.kr-score b')
  const gems = el('.kr-gems b')
  const record = el('.kr-best b')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  let mode: Mode = 'ready'
  let width = 0,
    player = 0
  let drawWorld: ReturnType<typeof paintWorld>
  let best = 0,
    collected = 0,
    score = 0,
    distance = 0
  let altitude = 0,
    velocity = 0,
    jumps = 0,
    jumpBuffer = 0
  let elapsed = 0,
    scroll = 0,
    lastFrame = 0,
    dt = 0,
    request = 0
  let visible = false
  let nextSpike = 240
  const targets: Target[] = []
  const particles: Dust[] = []
  try {
    best = Number.parseInt(localStorage.getItem(bestKey) || '0', 10) || 0
  } catch {
    /* Private browsing */
  }
  record.textContent = String(best)

  let audio: AudioContext | undefined
  let sound = false
  window.addEventListener('portfolio-sound', (event) => {
    sound = Boolean((event as CustomEvent<boolean>).detail)
    if (!sound) void audio?.suspend()
  })
  function tone(frequency: number, end: number, duration: number) {
    if (!sound || !window.AudioContext) return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const start = audio.currentTime
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.type = 'triangle'
    oscillator.frequency.setValueAtTime(frequency, start)
    oscillator.frequency.exponentialRampToValueAtTime(end, start + duration)
    gain.gain.setValueAtTime(0.09, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start()
    oscillator.stop(start + duration)
  }

  function gem(x: number, h: number) {
    targets.push({ kind: 'gem', x, height: h, count: 1 })
  }
  function obstacle(x: number, count: number, high: boolean) {
    targets.push({ kind: 'spikes', x, height: 0, count })
    const top = high ? 94 : 57
    for (let i = -2; i <= 2; i++) gem(x + i * 22, top - i * i * 5)
  }
  function populate() {
    while (nextSpike < scroll + width + 70) {
      const difficulty = Math.min(1, distance / 8200)
      const wide = distance > 800 && Math.random() < 0.46
      const count = wide ? (difficulty > 0.6 && Math.random() < 0.5 ? 3 : 2) : 1
      const high = distance > 900 && Math.random() < 0.32
      obstacle(nextSpike, count, high)
      const gap = 232 + Math.random() * 74 - difficulty * 36 + (high ? 60 : 0)
      gem(nextSpike + gap * 0.5, 15)
      nextSpike += gap
    }
  }

  function burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++)
      particles.push({
        x,
        y,
        dx: Math.random() * 80 - 50,
        dy: -Math.random() * 66,
        color,
        life: Math.random() * 0.25 + 0.12,
      })
  }
  function leap() {
    if (jumps === 2) {
      jumpBuffer = 0.1
      return
    }
    velocity = jumps === 0 ? 286 : 251
    jumps++
    jumpBuffer = 0
    burst(player, FLOOR - altitude, 8, jumps === 1 ? '#ffeeae' : '#80fff8')
    tone(jumps === 1 ? 270 : 420, 930, 0.16)
  }

  function updateMode(next: Mode) {
    mode = next
    stage.dataset.state = next
    jump.hidden = pause.hidden = next !== 'running'
    el('.kr-message').hidden = next === 'running'
    if (next === 'over') {
      const high = score > best
      if (high) {
        best = score
        record.textContent = String(best)
        try {
          localStorage.setItem(bestKey, String(best))
        } catch {
          /* Memory-only score */
        }
      }
      el('.kr-title').textContent = (high ? 'New best! ' : 'Score ') + score
      el('.kr-action span').textContent = 'Run again'
    } else if (next === 'paused') {
      el('.kr-title').textContent = 'Paused'
      el('.kr-action span').textContent = 'Resume'
    }
    if (next === 'running') jump.focus({ preventScroll: true })
    else if (document.hasFocus()) action.focus({ preventScroll: true })
    tickIfNeeded()
  }

  function start() {
    if (mode === 'running') return
    if (mode !== 'paused') {
      jumps = altitude = velocity = jumpBuffer = distance = scroll = collected = score = 0
      meter.textContent = gems.textContent = '0'
      targets.length = particles.length = 0
      nextSpike = 245
      for (let i = 0; i < 3; i++) gem(90 + i * 23, 15)
      populate()
    }
    tone(390, 720, 0.18)
    updateMode('running')
  }
  function togglePause() {
    if (mode === 'running') updateMode('paused')
    else if (mode === 'paused') start()
  }

  function update() {
    elapsed += STEP
    if (mode === 'ready') return
    const speed = Math.min(144 + scroll / 94, 235, width * 0.73)
    scroll += speed * STEP
    distance = Math.floor(scroll / 5)
    if (jumps > 0) {
      velocity -= 720 * STEP
      altitude += velocity * STEP
      jumpBuffer -= STEP
      if (altitude <= 0) {
        altitude = jumps = velocity = 0
        burst(player, FLOOR, 5, '#7fe5ad')
        if (jumpBuffer > 0) leap()
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.x += (p.dx - speed * 0.4) * STEP
      p.y += p.dy * STEP
      p.dy += 140 * STEP
      p.life -= STEP
      if (p.life <= 0) particles.splice(i, 1)
    }
    populate()
    for (let i = targets.length - 1; i >= 0; i--) {
      const item = targets[i]
      const delta = item.x - scroll
      if (delta + player < -30) {
        targets.splice(i, 1)
      } else if (item.kind === 'spikes') {
        // Ease the hitbox along each sloping edge. The helmet and cape are decorative.
        const edge = Math.max(0, Math.abs(delta) - 7 * (item.count - 1) - 4)
        if (altitude < 13 - 2 * edge) {
          tone(250, 70, 0.33)
          updateMode('over')
          return
        }
      } else if (Math.abs(delta) < 12 && item.height > altitude - 4 && item.height < altitude + 31) {
        collected++
        gems.textContent = String(collected)
        burst(player + delta, FLOOR - item.height, 8, '#8ffff9')
        targets.splice(i, 1)
        tone(940, 1570, 0.16)
      }
    }
    const value = distance + collected * reward
    if (score !== value) {
      score = value
      meter.textContent = String(score)
    }
  }

  function render() {
    drawWorld(ctx, scroll, elapsed)
    for (const item of targets) {
      const x = Math.round(player + item.x - scroll)
      if (item.kind === 'spikes') drawSpikes(ctx, x, FLOOR, item.count)
      else drawGem(ctx, x, FLOOR - item.height, elapsed, collectible)
    }
    for (const p of particles) {
      ctx.fillStyle = p.color
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2)
    }
    ctx.fillStyle = '#191d4eb8'
    ctx.fillRect(player - 11, FLOOR, 23, 2)
    drawKnight(ctx, player, FLOOR - Math.round(altitude), elapsed, altitude > 0, mode !== 'ready')
  }
  function resize() {
    const w = Math.round((HEIGHT * stage.clientWidth) / Math.max(stage.clientHeight, 1))
    if (w === width || w <= 0) return
    canvas.width = width = w
    canvas.height = HEIGHT
    ctx.imageSmoothingEnabled = false
    player = Math.floor(width * 0.18)
    drawWorld = paintWorld(width)
    if (mode === 'ready') {
      targets.length = 0
      for (let i = 0; i < 3; i++) gem(Math.round(width * 0.15) + i * 21, 16)
      obstacle(Math.round(width * 0.56), 2, false)
    }
    render()
  }

  // A fixed timestep keeps the jump arc and collision checks stable on variable refresh screens.
  function tickIfNeeded() {
    if (visible && !request && (mode === 'running' || (mode === 'ready' && !reduced.matches))) {
      lastFrame = performance.now()
      request = requestAnimationFrame(frame)
    }
  }
  function frame(now: number) {
    if (!visible || (mode !== 'running' && (mode !== 'ready' || reduced.matches))) {
      request = 0
      return
    }
    dt += Math.max(0, Math.min(0.06, (now - lastFrame) / 1000))
    lastFrame = now
    while (dt >= STEP && (mode === 'running' || mode === 'ready')) {
      dt -= STEP
      update()
    }
    render()
    request = requestAnimationFrame(frame)
  }
  resize()
  new ResizeObserver(resize).observe(stage)
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.45
      if (!visible && mode === 'running') togglePause()
      tickIfNeeded()
    },
    { threshold: [0, 0.45] },
  ).observe(stage)
  reduced.addEventListener('change', tickIfNeeded)
  window.addEventListener('blur', () => {
    if (mode === 'running') togglePause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'running') togglePause()
  })
  action.disabled = false
  action.onclick = start
  pause.onclick = togglePause
  jump.onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0 && mode === 'running') leap()
  }
  jump.onclick = (e) => {
    if (e.detail === 0 && mode === 'running') leap()
  }
  document.addEventListener('keydown', (e) => {
    if (!visible || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
    const target = e.target as HTMLElement
    if (target !== document.body && !stage.contains(target)) return
    if (e.code === 'KeyP' || (e.code === 'Escape' && mode === 'running')) {
      if (!e.repeat) togglePause()
    } else if (e.code === 'Space' || e.code === 'ArrowUp') {
      if (target === pause && e.code === 'Space') return
      e.preventDefault()
      if (e.repeat) return
      if (mode === 'running') leap()
      else start()
    }
  })
}
