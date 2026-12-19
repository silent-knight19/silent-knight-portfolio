import './main'
import { setupArcade } from './arcade'
import { bitmap, linkedSprite } from './pixels'

const pixels = linkedSprite()
const collectible = pixels && bitmap(pixels)
const runner = document.querySelector<HTMLElement>('#runner')!
if (collectible) {
  const edit = document.querySelector<HTMLAnchorElement>('#edit-sprite')!
  edit.href = '/forge/' + location.search
  edit.querySelector('span')!.textContent = 'Edit your sprite'
  document.querySelector<HTMLElement>('#use-gems')!.hidden = false
  runner.querySelector('.kr-sr')!.textContent = 'Collectibles'
  runner
    .querySelector('canvas')!
    .setAttribute('aria-label', 'Collect your custom sprites and jump over red spikes.')
  runner.querySelectorAll('use[href="#gem"]').forEach((node) => {
    const img = new Image()
    img.src = collectible.toDataURL()
    img.alt = ''
    node.parentElement!.replaceWith(img)
  })
}
setupArcade(runner, collectible)
