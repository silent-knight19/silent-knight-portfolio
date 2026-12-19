import { FLOOR, HEIGHT, paintWorld, tile } from './runner-world'

export const trailLength = 1820
export const beacons = [
  { x: 235, y: FLOOR, place: 'Old Camp', color: '#ffc275' },
  { x: 906, y: FLOOR - 30, place: 'Signal Crossing', color: '#77fbd6' },
  { x: 1605, y: FLOOR - 51, place: 'Starwatch', color: '#c7aaff' },
]
export const platforms = [
  { x: 590, w: 104, y: FLOOR - 19 },
  { x: 813, w: 174, y: FLOOR - 30 },
  { x: 1172, w: 78, y: FLOOR - 21 },
  { x: 1350, w: 115, y: FLOOR - 26 },
  { x: 1500, w: 178, y: FLOOR - 51 },
]

function rectangle(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function cedar(ctx: CanvasRenderingContext2D, x: number, height: number, seed: number) {
  const top = FLOOR - height
  rectangle(ctx, '#0b1029', x - 2, top + 10, 4, height - 10)
  for (let y = 0; y < height - 9; y++) {
    const bough = Math.floor((y + 1) * (0.13 + ((y + seed) % 9) * 0.016))
    rectangle(ctx, '#0c132f', x - bough, top + y, bough * 2 + 1, 1)
    if ((y + seed) % 5 === 0) rectangle(ctx, '#203952', x - bough, top + y, Math.ceil(bough * 0.8), 1)
  }
}

function crossing(ctx: CanvasRenderingContext2D) {
  const { x, y } = beacons[1]
  rectangle(ctx, '#0d132b', x - 33, y - 37, 37, 37)
  rectangle(ctx, '#39436b', x - 31, y - 35, 17, 35)
  rectangle(ctx, '#687b9c', x - 32, y - 35, 2, 35)
  for (let i = 0; i < 15; i++) rectangle(ctx, '#191a37', x - 42 + i, y - 37 - i, 55 - i * 2, 2)
  rectangle(ctx, '#0c1a31', x - 25, y - 28, 12, 13)
  rectangle(ctx, '#76e6c1', x - 23, y - 25, 8, 6)
  rectangle(ctx, '#e0ffe1', x - 23, y - 25, 3, 6)
  rectangle(ctx, '#2c354e', x + 25, y - 20, 3, 20)
  rectangle(ctx, '#5a7a85', x + 24, y - 21, 12, 3)
}

function observatory(ctx: CanvasRenderingContext2D) {
  const { x, y } = beacons[2]
  rectangle(ctx, '#16162d', x - 42, y - 37, 53, 37)
  rectangle(ctx, '#353957', x - 42, y - 36, 20, 36)
  rectangle(ctx, '#6b7194', x - 42, y - 36, 3, 36)
  for (let row = 0; row < 16; row++) {
    const radius = Math.round(Math.sqrt(16 ** 2 - (16 - row) ** 2) * 1.62)
    rectangle(ctx, '#202440', x - 16 - radius, y - 55 + row, 2 * radius + 1, 1)
    rectangle(ctx, '#77719a', x - 16 - radius, y - 55 + row, radius, 1)
  }
  for (let i = 0; i < 31; i++) {
    rectangle(ctx, '#53577e', x - 25 + i, y - 52 - Math.round(i * 0.49), 2, 8)
    rectangle(ctx, '#ac9acf', x - 25 + i, y - 52 - Math.round(i * 0.49), 2, 2)
  }
  rectangle(ctx, '#bdbaf2', x + 5, y - 69, 5, 11)
  rectangle(ctx, '#272344', x - 28, y - 28, 21, 13)
  rectangle(ctx, '#c7aaff', x - 26, y - 25, 17, 7)
  rectangle(ctx, '#3b3a5a', x - 20, y - 25, 2, 7)
}

export function createTrailLandscape(width: number, height: number) {
  const backdrop = paintWorld(width)
  const skyHeight = height - HEIGHT
  const scenery = tile(trailLength, HEIGHT)
  const extraSky = tile(width, Math.max(skyHeight, 1))
  const fade = extraSky.createLinearGradient(0, 0, 0, Math.max(1, skyHeight))
  fade.addColorStop(0, '#060a22')
  fade.addColorStop(1, '#0b1238')
  rectangle(extraSky, '#0b1238', 0, 0, width, skyHeight)
  extraSky.fillStyle = fade
  extraSky.fillRect(0, 0, width, skyHeight)
  for (let i = 0; i < width * skyHeight / 480; i++) {
    rectangle(extraSky, i % 6 ? '#494487' : '#c7bfed', i * 97 % width, i * 43 % skyHeight, 1, 1)
  }

  for (const [x, h] of [[27, 68], [44, 46], [358, 87], [380, 54], [504, 53], [723, 61], [766, 82],
    [1035, 50], [1070, 73], [1274, 67], [1300, 44], [1730, 79], [1763, 53], [1803, 78]]) {
    cedar(scenery, x, h, x % 9)
  }
  // Players can climb through the underside and land on the deck from above.
  for (const platform of platforms) {
    const { x, y, w } = platform
    for (let i = x + 7; i < x + w; i += 36) {
      rectangle(scenery, '#1b1d34', i, y + 4, 5, FLOOR - y - 4)
      rectangle(scenery, '#3e3a51', i, y + 5, 2, FLOOR - y - 5)
      for(let j = 0; j < Math.min(21, FLOOR - y); j++) {
        rectangle(scenery, '#36354b', i + j, y + 6 + j, 3, 2)
      }
    }
    rectangle(scenery, '#1e2038', x, y, w, 8)
    rectangle(scenery, '#7679a1', x, y, w, 2)
    rectangle(scenery, '#464563', x, y + 2, w, 2)
    for (let i = x + 3; i < x + w - 1; i += 8) rectangle(scenery, '#a799b6', i, y + 1, 1, 3)
  }
  crossing(scenery)
  observatory(scenery)
  for(const { x, y } of beacons) {
    rectangle(scenery, '#201b33', x - 14, y - 4, 28, 4)
    rectangle(scenery, '#555571', x - 11, y - 7, 22, 3)
    rectangle(scenery, '#202b44', x - 6, y - 15, 12, 8)
    rectangle(scenery, '#666d92', x - 5, y - 14, 3, 7)
  }

  return (ctx: CanvasRenderingContext2D, camera: number, time: number, lit: Set<number>) => {
    const offset = Math.round(camera)
    if (skyHeight > 0) ctx.drawImage(extraSky.canvas, 0, 0)
    ctx.save()
    ctx.translate(0, skyHeight)
    backdrop(ctx, offset, time)
    if (offset < trailLength) {
      const available = Math.min(width, trailLength - offset)
      ctx.drawImage(scenery.canvas, offset, 0, available, HEIGHT, 0, 0, available, HEIGHT)
    }
    beacons.forEach(({ x, y, color }, i) => {
      const px = x - offset
      if (px < -60 || px > width + 60) return
      const flame = lit.has(i)
      const tip = y - 26 - Math.round(Math.sin(time * 9 + i) * 3)
      if (flame) {
        const glow = ctx.createRadialGradient(px, y - 22, 2, px, y - 22, 42)
        glow.addColorStop(0, color + '80')
        glow.addColorStop(1, color + '00')
        ctx.fillStyle = glow
        ctx.fillRect(px - 42, y - 64, 84, 83)
        rectangle(ctx, color, px - 5, tip + 5, 11, y - tip - 19)
        rectangle(ctx, '#fff5d8', px - 2, tip + 3, 4, y - tip - 17)
        for (let j = 0; j < 8; j++) {
          const rise = (time * (0.66 + j * 0.07) + j * 0.27) % 1
          ctx.globalAlpha = 1 - rise
          rectangle(ctx, color, px + Math.round(Math.sin(j + rise) * (3 + rise * 24)), y - 19 - Math.round(rise * 54), 2, 2)
        }
        ctx.globalAlpha = 1
      } else {
        const hover = Math.round(y - 27 + Math.sin(time * 4 + i) * 3)
        rectangle(ctx, '#252544', px - 4, hover, 9, 3)
        rectangle(ctx, color, px - 1, hover - 3, 3, 9)
        rectangle(ctx, color, px - 3, hover - 1, 7, 5)
        rectangle(ctx, '#fffadd', px, hover, 1, 2)
      }
    })
    ctx.restore()
    return skyHeight
  }
}
