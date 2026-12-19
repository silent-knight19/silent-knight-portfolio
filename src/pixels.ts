// A transparent cell is the empty string. Each other cell is an opaque RGB hex color.
export const size = 16
export const cells = size * size

export function bitmap(pixels: string[], scale = 1) {
  const image = document.createElement('canvas')
  image.width = image.height = size * scale
  const ctx = image.getContext('2d')!
  pixels.forEach((color, i) => {
    if (!color) return
    ctx.fillStyle = color
    ctx.fillRect((i % size) * scale, Math.floor(i / size) * scale, scale, scale)
  })
  return image
}

// A link carries the actual collectible, even in browsers with storage disabled.
export function encode(pixels: string[]) {
  return pixels.map((color) => (color ? color.slice(1) : '-')).join('')
}

export function decode(data: string | null) {
  if (!data || data.length > cells * 6 || !/^(?:-|[0-9a-f]{6}){256}$/.test(data)) return
  return data.match(/-|[0-9a-f]{6}/g)!.map((value) => (value === '-' ? '' : '#' + value))
}

export function linkedSprite() {
  const pixels = decode(new URLSearchParams(location.search).get('sprite'))
  return pixels?.some(Boolean) ? pixels : undefined
}
