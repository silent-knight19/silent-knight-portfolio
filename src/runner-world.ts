// Draw the environment once at native pixel resolution. Layers scroll at independent speeds.
export const HEIGHT = 224
export const FLOOR = 184
type Brush = CanvasRenderingContext2D

export function tile(w: number, h = HEIGHT) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  return ctx
}

// Stable scenery across resizes and replays.
function randomSource(seed: number) {
  return (range: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor(seed * (range / 4294967296))
  }
}

function gradient(ctx: Brush, stops: [number, string][]) {
  const fill = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  for (const [y, color] of stops) fill.addColorStop(y / HEIGHT, color)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, ctx.canvas.width, HEIGHT)
}

function glow(ctx: Brush, x: number, y: number, r: number, color: string) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r)
  halo.addColorStop(0, color)
  halo.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = halo
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

function disk(ctx: Brush, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  for (let i = -r; i <= r; i++) {
    const edge = Math.round(Math.sqrt(r * r - i * i))
    ctx.fillRect(x - edge, y + i, edge * 2 + 1, 1)
  }
}

function sky(width: number) {
  const ctx = tile(width)
  const rnd = randomSource(12)
  gradient(ctx, [
    [0, '#0b1238'],
    [37, '#172262'],
    [66, '#5240a6'],
    [105, '#c35baa'],
    [130, '#ff887c'],
    [158, '#ffcf8d'],
  ])
  for (let i = 0; i < width * 0.75; i++) {
    ctx.fillStyle = ['#9a97f4', '#6d69c0', '#4d4b98', '#ffdbda'][rnd(4)]
    ctx.fillRect(rnd(width), rnd(94), 1, 1)
  }
  const x = Math.floor(width * 0.72)
  glow(ctx, x, 63, 95, '#ffa1a883')
  glow(ctx, x, 63, 47, '#ffd48acf')
  disk(ctx, x, 63, 23, '#ffe3b1')
  disk(ctx, x - 1, 62, 22, '#fff1d3')
  for (let i = 0; i < 30; i++) {
    const angle = rnd(628) / 100
    const distance = 8 + rnd(11)
    disk(
      ctx,
      x + Math.round(distance * Math.cos(angle)),
      63 + Math.round(distance * Math.sin(angle)),
      rnd(3),
      '#ffdca95c',
    )
  }
  return ctx.canvas
}

function clouds() {
  const ctx = tile(780)
  const rnd = randomSource(113)
  for (let i = 0; i < 22; i++) {
    const x = 60 + rnd(660)
    const y = 55 + rnd(67)
    const size = 7 + rnd(9)
    const palette =
      y > 84
        ? ['#ffb28e', '#ef869c', '#b95291', '#804596']
        : ['#d77fa8', '#9657ab', '#67409e', '#393487']
    for (let j = -3; j <= 3; j++) {
      const r = Math.round(size * (1 - Math.abs(j) / 5))
      const a = x + j * 8
      const b = y - rnd(4)
      disk(ctx, a, b, r, palette[0])
      disk(ctx, a, b - 1, r, palette[1])
      disk(ctx, a + 2, b - 2, r, palette[2])
      disk(ctx, a + 2, b - 4, r - 1, palette[3])
    }
    ctx.clearRect(x - 40, y + 4, 80, size)
    for (let j = 0; j < 12; j++) {
      ctx.fillStyle = palette[rnd(4)]
      ctx.fillRect(x - 58 + rnd(96), y - 3 + rnd(9), 5 + rnd(22), 1)
    }
  }
  return ctx.canvas
}

function pine(ctx: Brush, x: number, y: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y - h, 1, h)
  for (let i = 1; i < h * 0.9; i++) {
    const taper = i * (0.13 + ((i % Math.ceil(h / 7)) / Math.ceil(h / 7)) * 0.12)
    const left = Math.floor(taper + Math.sin(i * 3.7 + x))
    const right = Math.floor(taper + Math.sin(i * 2.6 - x))
    ctx.fillRect(x - left, y - h + i, left + right + 1, 1)
  }
}

function range(seed: number, base: number, amplitude: number, dark: string, light: string, trees = 0) {
  const ctx = tile(720)
  const rnd = randomSource(seed)
  const heights: number[] = []
  // Periodic ridges plus several octaves of smaller facets.
  for (let x = 0; x < 720; x++) {
    const t = (x / 720) * Math.PI * 2
    const h =
      base +
      amplitude *
        (Math.sin(t * 3 + seed) * 0.55 +
          Math.sin(t * 7) * 0.26 +
          Math.sin(t * 17) * 0.12 +
          Math.sin(t * 59) * 0.05)
    heights.push(Math.floor(h) + rnd(3))
  }
  heights.forEach((h, x) => {
    ctx.fillStyle = dark
    ctx.fillRect(x, h, 1, HEIGHT - h)
    ctx.fillStyle = light
    const shade = Math.max(0, heights[(x + 713) % 720] - h)
    ctx.fillRect(x, h, 1, Math.round(shade * 1.3) + rnd(3))
    if (trees && rnd(4) === 0) pine(ctx, x, h + 3, 5 + rnd(trees), dark)
  })
  return ctx.canvas
}

function castle(width: number) {
  const ctx = tile(720)
  const rnd = randomSource(89)
  const center = Math.floor(width * 0.82)
  for (let x = 0; x < 720; x++) {
    const dist = Math.min(Math.abs(x - center), 720 - Math.abs(x - center))
    const y = Math.floor(127 + Math.max(0, dist - 32) * 0.32 + Math.sin(x / 9) * 3 + rnd(4))
    ctx.fillStyle = '#36286a'
    ctx.fillRect(x, y, 1, HEIGHT - y)
    if (rnd(4) === 0) pine(ctx, x, y, 4 + rnd(8), '#36286a')
    if (rnd(11) === 0) {
      ctx.fillStyle = '#594086'
      ctx.fillRect(x, y + rnd(8), rnd(3), rnd(20))
    }
  }
  function tower(x: number, y: number, w: number, h: number, flag = false) {
    ctx.fillStyle = '#2a235c'
    ctx.fillRect(x - w, y, w * 2 + 1, 138 - y)
    ctx.fillStyle = '#694084'
    ctx.fillRect(x - w, y, Math.max(2, w - 2), 138 - y)
    ctx.fillStyle = '#ae5788'
    ctx.fillRect(x - w, y, 1, 138 - y)
    ctx.fillStyle = '#201d52'
    ctx.fillRect(x - w - 1, y, 2 * w + 3, 2)
    for (let j = 1; j <= h; j++) {
      const dx = Math.floor(((w + 2) * j) / h)
      ctx.fillStyle = '#221d55'
      ctx.fillRect(x - dx, y - h + j, dx * 2 + 1, 1)
      ctx.fillStyle = '#87427a'
      ctx.fillRect(x - dx, y - h + j, Math.ceil(dx * 0.6), 1)
    }
    if (flag) {
      ctx.fillStyle = '#271e4f'
      ctx.fillRect(x, y - h - 9, 1, 10)
      ctx.fillStyle = '#ff6674'
      ctx.fillRect(x + 1, y - h - 8, 6, 3)
      ctx.fillRect(x + 6, y - h - 7, 5, 3)
    }
    for (let j = y + 4; j < 134; j += 6) {
      for (let i = x - w + 2; i < x + w; i += 3) {
        ctx.fillStyle = rnd(4) ? '#ffc887' : '#31225c'
        ctx.fillRect(i, j, 1, 2)
      }
    }
  }
  tower(center - 20, 109, 4, 12, true)
  tower(center + 9, 103, 5, 14)
  tower(center - 6, 93, 6, 21, true)
  tower(center - 13, 113, 5, 10)
  tower(center + 2, 117, 8, 13)
  tower(center + 19, 119, 4, 16, true)
  tower(center - 27, 121, 3, 8)
  return ctx.canvas
}

function evergreens() {
  const ctx = tile(660)
  const rnd = randomSource(120)
  for (const [origin, spread, height] of [
    [7, 86, 94],
    [188, 44, 40],
    [309, 54, 52],
    [513, 78, 87],
    [646, 50, 57],
  ]) {
    for (let n = 0; n < 70; n++) {
      const dx = rnd(spread * 2) - spread
      const h = Math.floor((height - Math.abs(dx) * 0.62) * (0.4 + rnd(60) / 100))
      const x = (origin + dx + 660) % 660
      for (const offset of [-660, 0, 660]) pine(ctx, x + offset, FLOOR + 1, h, '#11193f')
    }
  }
  return ctx.canvas
}

function turf() {
  const ctx = tile(680)
  const rnd = randomSource(500)
  ctx.fillStyle = '#080c24'
  ctx.fillRect(0, FLOOR, 680, HEIGHT - FLOOR)
  for (let i = 0; i < 1100; i++) {
    const x = rnd(680)
    const y = FLOOR + 4 + rnd(36)
    ctx.fillStyle = ['#131637', '#12132f', '#171b3e', '#202449'][rnd(4)]
    ctx.fillRect(x, y, rnd(9) + 2, rnd(4) + 1)
  }
  for (let x = 0; x < 680; x++) {
    if (!rnd(9)) {
      const y = FLOOR - 4 - rnd(4)
      ctx.fillStyle = '#226976'
      ctx.fillRect(x, y, 1, FLOOR - y)
      ctx.fillStyle = ['#ffe193', '#ff977b', '#83cab0', '#ffa6db'][rnd(4)]
      ctx.fillRect(x - 1, y, 3, 2)
    }
    ctx.fillStyle = '#133358'
    ctx.fillRect(x, FLOOR, 1, 8 + rnd(7))
    ctx.fillStyle = '#20626a'
    ctx.fillRect(x, FLOOR, 1, 4 + rnd(5))
    ctx.fillStyle = '#40b694'
    ctx.fillRect(x, FLOOR, 1, 2 + rnd(4))
    ctx.fillStyle = '#93e5ac'
    ctx.fillRect(x, FLOOR - 1 - rnd(3), 1, 3)
    ctx.fillStyle = '#ffefaa'
    ctx.fillRect(x, FLOOR, 1, 1)
  }
  return ctx.canvas
}

export function paintWorld(width: number) {
  const backdrop = sky(width)
  const mist = clouds()
  const far = range(4, 121, 30, '#70428b', '#cb6895')
  const middle = range(76, 132, 27, '#4b3481', '#8a5799')
  const fortress = castle(width)
  const near = range(5, 153, 13, '#202155', '#322869', 6)
  const pines = evergreens()
  const grass = turf()
  const lake = tile(width)
  gradient(lake, [
    [157, '#c069a6'],
    [171, '#604599'],
    [184, '#27235c'],
  ])
  const rnd = randomSource(74)
  const stars = Array.from({ length: 40 }, () => [rnd(width), rnd(79), rnd(100)])
  const ripples = Array.from({ length: 130 }, () => [rnd(width), 158 + rnd(26), 2 + rnd(18), rnd(100)])
  const fireflies = Array.from({ length: 30 }, () => [rnd(width), FLOOR - rnd(31), rnd(100)])

  return function draw(ctx: Brush, scroll: number, t: number) {
    function layer(sprite: HTMLCanvasElement, offset: number) {
      for (let x = -Math.floor(offset % sprite.width); x < width; x += sprite.width)
        ctx.drawImage(sprite, x, 0)
    }
    ctx.drawImage(backdrop, 0, 0)
    for (const [x, y, phase] of stars) {
      const pulse = Math.sin(t * 1.8 + phase)
      ctx.fillStyle = pulse > 0.75 ? '#fff8e5' : '#a49bff'
      ctx.fillRect(x, y, 1, 1)
      if (pulse > 0.91) {
        ctx.fillStyle = '#d2c9ff96'
        ctx.fillRect(x - 2, y, 5, 1)
        ctx.fillRect(x, y - 2, 1, 5)
      }
    }
    layer(mist, scroll * 0.025 + t * 2.1)
    layer(far, scroll * 0.05)
    layer(middle, scroll * 0.09)
    layer(fortress, scroll * 0.13)
    layer(near, scroll * 0.23)
    ctx.drawImage(lake.canvas, 0, 157, width, HEIGHT - 157, 0, 157, width, HEIGHT - 157)
    for (const [x, y, len, phase] of ripples) {
      ctx.fillStyle = Math.abs(x - width * 0.72) < 25 ? '#ffc49fba' : '#472f8180'
      ctx.fillRect(x + Math.round(Math.sin(t * 1.7 + phase) * 4), y, len, 1)
    }
    layer(pines, scroll * 0.5)
    layer(grass, scroll)
    for (const [a, y, phase] of fireflies) {
      const x = Math.floor((a + width - ((scroll * 0.8) % width)) % width)
      const pulse = Math.sin(t * 2 + phase)
      if (pulse > 0.1) {
        ctx.fillStyle = pulse > 0.7 ? '#fff0ad' : '#ffa86c'
        ctx.fillRect(x, y + Math.floor(pulse * 4), 1, 1)
      }
    }
  }
}
