import { setupBackdrop } from './forge-scene'
import { bitmap, encode } from './pixels'
import { stencil, stencils } from './stencils'

export function setupInvitation(host: HTMLElement) {
  setupBackdrop(host.querySelector('canvas')!)
  const prize = host.querySelector('.prize')!
  const choices = host.querySelector('.choices')!
  const link = host.querySelector('a')!
  for (const [name, rows] of Object.entries(stencils)) {
    const pixels = stencil(rows)
    const button = document.createElement('button')
    button.title = name
    button.setAttribute('aria-label', name)
    button.setAttribute('aria-pressed', 'false')
    button.append(bitmap(pixels))
    choices.append(button)
    button.onclick = () => {
      choices.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false')
      button.setAttribute('aria-pressed', 'true')
      prize.replaceChildren(bitmap(pixels))
      link.href = '/forge/?sprite=' + encode(pixels)
    }
    if (!prize.firstChild) button.click()
  }
}
