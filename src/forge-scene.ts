import { paintWorld, FLOOR } from './runner-world'
import { drawKnight } from './runner-sprites'

export function setupBackdrop(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const world = paintWorld(canvas.width)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const x = canvas.width / 2
  let frame = 0,
    last = 0,
    visible = false

  function paint(time: number) {
    world(ctx, 0, time)
    drawKnight(ctx, 102, FLOOR, time, false, false)
    // Inlaid stone pedestal directly under the floating collectible.
    for (const [offset, halfWidth, color] of [
      [0, 47, '#171536'],
      [4, 40, '#49316f'],
      [8, 36, '#735395'],
      [12, 42, '#25234d'],
      [16, 41, '#82fff4'],
    ] as const) {
      ctx.fillStyle = color
      ctx.fillRect(x - halfWidth, FLOOR - offset - 3, halfWidth * 2, 4)
    }
    ctx.fillStyle = '#fafffc'
    ctx.fillRect(x - 39, FLOOR - 19, 78, 1)
    for (let i = 0; i < 15; i++) {
      const p = (time * 0.4 + i * 0.61) % 1
      ctx.fillStyle = i % 2 ? '#a0fffb' : '#fff7b9'
      ctx.globalAlpha = Math.sin(Math.PI * p)
      const dx = Math.cos(i * 3.2) * (20 + p * 25)
      ctx.fillRect(x + Math.round(dx), FLOOR - 18 - Math.round(75 * p), 2, 2)
    }
    ctx.globalAlpha = 1
  }
  function tick(now: number) {
    if (now - last >= 40) {
      paint(now / 1000)
      last = now
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick)
    else paint(0)
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(canvas)
  reduced.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  paint(0)
}
