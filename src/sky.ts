// Keep the effects at the same low resolution as the illustration and cap idle work at 30 fps.
export function setupSky(canvas: HTMLCanvasElement, reduce: MediaQueryList) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const hero = canvas.closest('section')!
  const rand = Math.random
  const stars = Array.from({ length: 180 }, () => ({
    x: rand(),
    y: rand(),
    phase: rand() * 6.28,
    speed: 0.45 + rand(),
  }))
  const fireflies = stars.slice(0, 42)
  const tail: { x: number; y: number; life: number }[] = []
  let w = 0,
    h = 0,
    frame = 0,
    prev = 0,
    time = 0,
    visible = false
  let arrow = { x: 0.58, y: 0.22, born: -4 }
  let nextMeteor = 4
  const pixel = (x: number, y: number, d = 1) => ctx.fillRect(Math.round(x), Math.round(y), d, d)
  function resize() {
    const scale = Math.max(1.5, canvas.offsetWidth / 750)
    w = canvas.width = Math.round(canvas.offsetWidth / scale)
    h = canvas.height = Math.round(canvas.offsetHeight / scale)
  }
  function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }
  }
  hero.addEventListener('pointermove', (e) => {
    if (!frame || e.pointerType !== 'mouse' || (e.target as HTMLElement).closest('button,a')) return
    const p = point(e)
    if (p.y < 0 || (p.x < 0.46 && p.y > 0.25)) return
    const last = tail.at(-1)
    if (last && Math.hypot((p.x - last.x) * w, (p.y - last.y) * h) < 8) return
    tail.push({ ...p, life: 1 })
    if (tail.length > 20) tail.shift()
  })
  hero.addEventListener('pointerdown', (e) => {
    if (!frame || (e.target as HTMLElement).closest('button,a')) return
    const p = point(e)
    if (p.y > 0 && p.y < 0.65) arrow = { ...p, born: time }
  })
  function paint(t: number) {
    frame = requestAnimationFrame(paint)
    if (t - prev < 31) return
    const dt = Math.min(0.1, (t - prev) * 0.001)
    prev = t
    time += dt
    const world = document.body.dataset.world
    const winter = world === 'snow'
    ctx!.clearRect(0, 0, w, h)
    const narrow = w < h
    ctx!.fillStyle = '#e5f5ff'
    for (const [i, p] of stars.entries()) {
      const phase = time * p.speed + p.phase
      if (winter) {
        const x = p.x * w + Math.sin(phase * 0.7) * 10
        const y = (p.y * h + time * (6 + 12 * p.speed)) % h
        ctx!.globalAlpha = x < w * 0.45 && !narrow ? 0.25 : 0.64
        pixel(x, y, i % 9 === 0 ? 2 : 1)
      } else if (i < 96) {
        const light = (Math.sin(phase * 2) + 1) / 2
        ctx!.globalAlpha = light * 0.85
        const x = p.x * w,
          y = p.y * h * 0.3
        pixel(x, y)
        if (light > 0.9 && i % 9 === 0) {
          ctx!.globalAlpha = (light - 0.9) * 6
          pixel(x + 1, y)
          pixel(x - 1, y)
          pixel(x, y - 1)
          pixel(x, y + 1)
        }
      }
    }
    if (!winter) {
      ctx!.fillStyle = world === 'aurora' ? '#fff1b2' : '#ffd376'
      for (const p of fireflies) {
        const phase = time * p.speed + p.phase
        ctx!.globalAlpha = (0.5 + 0.5 * Math.sin(phase * 2)) * 0.9
        const x = (0.55 + p.x * 0.45) * w + Math.cos(phase * 0.9) * 10
        const y = (0.65 + p.y * 0.27) * h + Math.sin(phase) * 7
        pixel(x, y)
        ctx!.globalAlpha *= 0.18
        pixel(x - 1, y - 1, 3)
      }
      if (world === 'sunset') {
        const journey = (time % 23) / 16
        ctx!.fillStyle = '#201932'
        for (let i = 0; i < 6; i++) {
          const x = (0.96 - journey * 0.55) * w + (i % 3) * 10
          const y = (0.34 + 0.06 * Math.sin(journey * 4 + i * 0.1)) * h + Math.sin(time + i) + i * 3
          ctx!.globalAlpha = Math.max(0, Math.min(0.78, journey * 4, (1 - journey) * 5))
          const dy = Math.round(Math.sin(time * 7 + i))
          pixel(x, y)
          pixel(x - 1, y + dy)
          pixel(x + 1, y + dy)
          pixel(x + 2, y + dy * 2)
          pixel(x - 2, y + dy * 2)
        }
      }
    }
    if (time > nextMeteor) {
      nextMeteor = time + 7 + rand() * 9
      arrow = { x: 0.33 + rand() * 0.4, y: 0.16 + rand() * 0.12, born: time }
    }
    const age = time - arrow.born
    if (age < 1) {
      ctx!.fillStyle = '#fff7e8'
      for (let i = 0; i < 52; i++) {
        const x = arrow.x * w - age * 112 + i,
          y = arrow.y * h + (age * 112 - i) * 0.48
        ctx!.globalAlpha = Math.max(0, Math.min(1, age * 10, (1 - age) * 2.4)) * (1 - i / 52)
        pixel(x, y, i < 2 ? 2 : 1)
      }
    }
    ctx!.fillStyle = '#fffde5'
    for (let i = tail.length - 1; i >= 0; i--) {
      const p = tail[i]
      p.life -= dt * 1.7
      if (p.life <= 0) {
        tail.splice(i, 1)
        continue
      }
      ctx!.globalAlpha = p.life * 0.82
      const x = p.x * w,
        y = p.y * h + 6 * (1 - p.life)
      pixel(x, y)
      if (p.life > 0.7 && i % 3 === 0) {
        pixel(x - 1, y)
        pixel(x + 1, y)
        pixel(x, y - 1)
        pixel(x, y + 1)
      }
    }
  }
  function sync() {
    if (visible && !hero.classList.contains('exploring') && !document.hidden && !reduce.matches) {
      if (!frame) frame = requestAnimationFrame(paint)
    } else {
      cancelAnimationFrame(frame)
      frame = 0
      ctx!.clearRect(0, 0, w, h)
    }
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(canvas)
  reduce.addEventListener('change', sync)
  hero.addEventListener('trailchange', sync)
  document.addEventListener('visibilitychange', sync)
}
