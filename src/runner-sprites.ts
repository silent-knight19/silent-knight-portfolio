import { tile } from './runner-world'

type Brush = CanvasRenderingContext2D
const palette: Record<string, string> = {
  '#': '#090d25',
  '.': '',
  w: '#fffaf1',
  s: '#d6e1ff',
  l: '#9db3e7',
  m: '#6980b5',
  d: '#3e5086',
  b: '#273057',
  r: '#ff4749',
  h: '#ff8874',
  p: '#c32248',
  v: '#7c1e42',
  g: '#ffa04f',
  y: '#ffea8a',
  a: '#95fffc',
  t: '#20dcea',
  u: '#028cd7',
  c: '#1c56ac',
}
function sprite(...lines: string[]) {
  const ctx = tile(Math.max(...lines.map((s) => s.length)), lines.length)
  lines.forEach((line, y) =>
    Array.from(line).forEach((symbol, x) => {
      if (symbol === '.') {
        return
      }
      ctx.fillStyle = palette[symbol]
      ctx.fillRect(x, y, 1, 1)
    }),
  )
  return ctx.canvas
}

const casque = sprite(
  '.......#####......',
  '.....##wwwss##....',
  '...##lsswwwwws#...',
  '..#mlsswwwwwwws#..',
  '..#mlswwwwwwwwss#.',
  '.#dmlsswwwwssssss#',
  '.#dmlls###########',
  '.#ddmls##########.',
  '.#d####s###yy##y#.',
  '.#d#gy#ls#########',
  '..#####mlsssssssw#',
  '..#bdmmmlslslsls#.',
  '...#bbdmmldldlds#.',
  '....##bbmldldls#..',
  '......##bmmlls#...',
  '........######....',
)
const torso = sprite(
  '....#########....',
  '...#rrhhrrprr#...',
  '..#prrrprrrrrp#..',
  '...#vppppppvv#...',
  '...#bmlswwsl#....',
  '...#bdmllssm#....',
  '...#dmmllssm#....',
  '..##bbbbggybb#...',
  '..#mdlmmllssm#...',
  '..#dmmlm#mdml#...',
  '...##########....',
)
const gauntlet = sprite('.####..', '#sswl#.', '#mllsm#', '#dmmlm#', '.#bbd#.', '.#mll#.', '..###..')
const boot = sprite('.####..', '#mlls#.', '#ddml#.', '#mmmll#', '#bdmmm#', '#######')
const spike = sprite(
  '.......##.......',
  '......#hw#......',
  '......#wr#......',
  '.....#whrp#.....',
  '.....#whrp#.....',
  '....#whrrpv#....',
  '....#whrrpv#....',
  '...#whrrppvv#...',
  '...#whrrppvv#...',
  '..#whrrppvvvb#..',
  '..#whrrppvvvb#..',
  '.#whrrppvvvbb#..',
  '.#hrrpppvvvbb#..',
  '#hrrpppvvvvbbb#.',
  '################',
)
const crystal = sprite(
  '....###....',
  '...#wwa#...',
  '..#wwwta#..',
  '.#watattu#.',
  '#watttttuc#',
  '#aattuutuc#',
  '.#attutuc#.',
  '..#tttuc#..',
  '...#tuc#...',
  '....#c#....',
  '.....#.....',
)

export function drawGem(ctx: Brush, x: number, y: number, t: number, item = crystal) {
  const beat = Math.sin(t * 4 + x * 0.034)
  const offset = Math.round(y + beat * 1.6)
  ctx.drawImage(item, x - Math.floor(item.width / 2), offset - Math.floor(item.height / 2))
  if (beat > 0.6) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(x - 6, offset - 4, 5, 1)
    ctx.fillRect(x - 4, offset - 6, 1, 5)
  }
}

export function drawSpikes(ctx: Brush, x: number, y: number, count: number) {
  for (let i = 0; i < count; i++) ctx.drawImage(spike, x + 14 * i - 7 * count, y - 15)
}

export function drawKnight(
  ctx: Brush,
  x: number,
  y: number,
  frame: number,
  airborne: boolean,
  running: boolean,
) {
  const stride = running ? Math.sin(frame * 13) : 0
  const bodyY = y - (airborne ? 1 : Math.floor(Math.abs(stride) * 2))
  const headY = bodyY - 28 + (running ? 0 : Math.round(Math.sin(frame * 3) * 0.7))
  const lean = running ? 2 : 0

  // Cape and crest stream backwards in two overlapping waves.
  for (let i = 0; i < 19; i++) {
    const left = x - 3 - i
    const top =
      bodyY - 13 + Math.round(Math.sin(i * 0.4 - frame * 8) * i * 0.11 + i * (running ? 0.09 : 0.27))
    const h = 1 + Math.round((19 - i) * 0.42)
    ctx.fillStyle = palette['#']
    ctx.fillRect(left, top - 1, 1, h + 2)
    ctx.fillStyle = palette.v
    ctx.fillRect(left, top, 1, h)
    ctx.fillStyle = palette.p
    ctx.fillRect(left, top, 1, Math.round(h * 0.75))
    ctx.fillStyle = palette.r
    ctx.fillRect(left, top, 1, Math.round(h * 0.38))
  }
  for (let i = 0; i < 16; i++) {
    const left = x + lean - i
    const top = headY - 4 + Math.round(Math.cos(i * 0.4) * 2 + Math.sin(i * 0.4 - frame * 7) * i * 0.07)
    ctx.fillStyle = palette['#']
    ctx.fillRect(left, top - 1, 1, 6)
    ctx.fillStyle = palette.p
    ctx.fillRect(left, top, 1, 4)
    ctx.fillStyle = palette.r
    ctx.fillRect(left, top, 1, 2)
    ctx.fillStyle = palette.h
    ctx.fillRect(left, top, 1, 1)
  }
  for (const side of [1, -1]) {
    const step = airborne ? side * 4 : Math.round(side * (running ? stride * 5 : 4))
    const lift = airborne
      ? side === 1
        ? 3
        : 0
      : running
        ? Math.round(Math.max(0, Math.cos(frame * 13) * side * 3))
        : 0
    ctx.drawImage(boot, x - 3 + step, y - 6 - lift)
  }
  const swing = airborne ? 2 : Math.round(stride * 3)
  ctx.drawImage(gauntlet, x + 4 + swing, bodyY - 12 - swing)
  ctx.drawImage(torso, x - 8, bodyY - 15)
  ctx.drawImage(gauntlet, x - 8 - swing, bodyY - 12 + swing)
  ctx.drawImage(casque, x - 8 + lean, headY)
}
