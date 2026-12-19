import { size } from './pixels'

export function setupCode(pre: HTMLElement) {
  const sheet = document.createElement('style')
  document.head.append(sheet)
  const code = pre.querySelector('code')!
  const unit = 4
  const width = size * unit
  const px = (n: number) => (n ? n * unit + 'px' : '0')
  const board = document.querySelectorAll<HTMLElement>('.pad [role=gridcell]')
  let marked: HTMLElement | undefined
  function inspect(cell?: HTMLElement) {
    marked?.classList.remove('marked')
    marked = cell
    marked?.classList.add('marked')
  }
  code.addEventListener('pointerover', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-cell]')
    inspect(row ? board[Number(row.dataset.cell)] : undefined)
  })
  code.addEventListener('pointerleave', () => inspect())
  return (pixels: string[], changed?: number) => {
    inspect()
    const visible = pixels.flatMap((color, i) => (color ? [i] : []))
    const shadows = visible.map((i) => px(i % size) + ' ' + px(Math.floor(i / size)) + ' ' + pixels[i])
    const lines = [
      '.sprite { width: ' + width + 'px; height: ' + width + 'px; }',
      '.sprite::before {',
      '  content: ""; display: block;',
      '  width: ' + unit + 'px; height: ' + unit + 'px;',
      shadows.length ? '  box-shadow:' : '  box-shadow: none;',
      ...shadows.map((s, i) => '    ' + s + (i === shadows.length - 1 ? ';' : ',')),
      '}',
    ]
    sheet.textContent = lines.join('\n')
    // Only replace changed lines so the code panel retains the reader's scroll position.
    while (code.childElementCount > lines.length) code.lastElementChild!.remove()
    lines.forEach((line, i) => {
      let row = code.children[i]
      if (!row) row = code.appendChild(document.createElement('span'))
      if (row.textContent === line) return
      const cell = visible[i - 5]
      if (cell !== undefined) {
        row.setAttribute('data-cell', String(cell))
        ;(row as HTMLElement).style.setProperty('--ink', pixels[cell])
      } else row.removeAttribute('data-cell')
      row.replaceChildren()
      for (const token of line.split(/(\.sprite(?:::before)?|#[a-f0-9]{6}|[0-9]+px|[a-z-]+(?=:))/g)) {
        if (!token) continue
        if (/^[.#a-z0-9]/.test(token.trimStart()) && !token.startsWith(' ')) {
          const part = document.createElement(
            token.startsWith('.') ? 'b' : token.startsWith('#') || token.endsWith('px') ? 'em' : 'i',
          )
          part.textContent = token
          row.append(part)
        } else row.append(token)
      }
    })
    if (changed !== undefined) {
      const line = code.querySelector<HTMLElement>('[data-cell="' + changed + '"]')
      if (line) {
        inspect(line)
        const y = line.getBoundingClientRect().top - pre.getBoundingClientRect().top
        if (y < 0 || y + line.offsetHeight > pre.clientHeight) pre.scrollTop += y - pre.clientHeight / 2
      }
    }
    return sheet.textContent
  }
}
