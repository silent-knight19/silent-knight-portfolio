import { setupSound } from './sound'
import { catalog, email, github, linkedin, hasStory, projectUrl } from './catalog'

const page = document.body.dataset.page
const header = document.querySelector('header')!
const menu = document.querySelector<HTMLButtonElement>('.menu')!
const nav = [...document.querySelectorAll<HTMLAnchorElement>('[data-nav]')]
const sound = document.querySelector<HTMLButtonElement>('#sound')!
const dialog = document.querySelector<HTMLDialogElement>('.palette')!
const search = dialog.querySelector('input')!
const results = dialog.querySelector<HTMLElement>('#results')!
const openSearch = document.querySelector<HTMLButtonElement>('.jump')!
const toast = document.querySelector<HTMLElement>('.toast')!
setupSound(sound)

function setOpen(open: boolean) {
  header.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
}
menu.onclick = () => setOpen(!header.classList.contains('open'))
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target as Node)) setOpen(false)
})
header.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget as Node)) setOpen(false)
})
matchMedia('(max-width: 760px)').addEventListener('change', () => setOpen(false))

const sections = page === 'home' ? [...document.querySelectorAll<HTMLElement>('main > section')] : []
let active: string | undefined
function updatePosition() {
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4
  let current = page
  for (const el of sections) {
    if (end || el.getBoundingClientRect().top <= innerHeight * 0.35) current = el.id
  }
  if (current !== active) {
    active = current
    nav.forEach((link) => {
      if (link.dataset.nav === current)
        link.setAttribute('aria-current', page === 'home' ? 'location' : 'page')
      else link.removeAttribute('aria-current')
    })
  }
  header.classList.toggle('scrolled', scrollY > 30)
}
window.addEventListener('scroll', updatePosition, { passive: true })
window.addEventListener('resize', updatePosition)
updatePosition()

let toastTimer: number
export function notify(message: string) {
  toast.textContent = message
  toast.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2800)
}
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(email)
    notify('Email address copied')
  } catch {
    const link = document.querySelector<HTMLElement>('.email a')
    if (link) {
      link.scrollIntoView({ block: 'center' })
      window.getSelection()?.selectAllChildren(link)
      notify('Email selected. Use Copy to save it.')
    } else window.prompt('Copy email address', email)
  }
}
document.querySelector('#copy')?.addEventListener('click', copyEmail)

type Command = { name: string; hint: string; icon: string; run: () => void; keywords?: string }
const go = (href: string) => () => location.assign(href)
function commands(): Command[] {
  return [
    { name: 'Project map', hint: 'Explore', icon: 'map', run: go('/projects/') },
    ...catalog
      .filter((p) => hasStory(p.id))
      .map((p) => ({
        name: p.name,
        hint: 'Case study',
        icon: 'star',
        keywords: p.summary + ' ' + p.tech,
        run: go(projectUrl(p.id)),
      })),
    {
      name: 'Pixel Forge',
      hint: 'Playground',
      icon: 'code',
      keywords: 'css pixel art code draw editor playground sprite',
      run: go('/forge/'),
    },
    { name: 'Knight Run', hint: 'Arcade', icon: 'gamepad', keywords: 'game play', run: go('/arcade/') },
    { name: 'Home', hint: 'Page', icon: 'right', run: go('/#home') },
    { name: 'About Sachin', hint: 'Page', icon: 'right', run: go('/#about') },
    { name: 'Get in touch', hint: 'Contact', icon: 'right', run: go('/#contact') },
    { name: 'Copy email address', hint: 'Action', icon: 'right', run: copyEmail },
    {
      name: sound.getAttribute('aria-pressed') === 'true' ? 'Mute sound' : 'Enable sound',
      hint: 'Audio',
      icon: 'right',
      run: () => sound.click(),
    },
    ...[...document.querySelectorAll<HTMLButtonElement>('[data-scene]')].map((button) => ({
      name: button.title,
      hint: 'Landscape',
      icon: button.dataset.scene!,
      keywords: 'weather scene theme',
      run: () => {
        button.click()
        location.hash = 'home'
      },
    })),
    ...catalog
      .filter((p) => !hasStory(p.id))
      .map((p) => ({
        name: p.name,
        hint: 'Project',
        icon: 'map',
        keywords: p.summary + ' ' + p.tech,
        run: go('/projects/#' + p.id),
      })),
    { name: 'GitHub', hint: 'Profile', icon: 'github', run: go(github) },
    { name: 'LinkedIn', hint: 'Profile', icon: 'linkedin', run: go(linkedin) },
  ]
}
let matches: Command[] = []
let selected = -1
function select(i: number, scroll = true) {
  if (!matches.length) return
  results.children[selected]?.setAttribute('aria-selected', 'false')
  selected = (i + matches.length) % matches.length
  const row = results.children[selected]
  row.setAttribute('aria-selected', 'true')
  search.setAttribute('aria-activedescendant', row.id)
  if (scroll) row.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}
function choose() {
  if (!matches[selected]) return
  dialog.close()
  matches[selected].run()
}
function filter() {
  const parts = search.value.trim().toLowerCase().split(/\s+/)
  matches = commands().filter((c) =>
    parts.every((p) => [c.name, c.hint, c.keywords].join(' ').toLowerCase().includes(p)),
  )
  selected = -1
  results.replaceChildren(
    ...matches.map((c, i) => {
      const row = document.createElement('div')
      row.role = 'option'
      row.id = 'option-' + i
      row.innerHTML =
        '<svg aria-hidden="true"><use href="#' + c.icon + '"/></svg><span></span><small></small>'
      row.querySelector('span')!.textContent = c.name
      row.querySelector('small')!.textContent = c.hint
      row.onpointermove = () => select(i, false)
      row.onmousedown = (e) => e.preventDefault()
      row.onclick = () => {
        select(i, false)
        choose()
      }
      return row
    }),
  )
  if (matches.length) select(0)
  else {
    search.removeAttribute('aria-activedescendant')
    results.innerHTML =
      '<div class="no-results" role="option" aria-disabled="true">No results. Try “Go” or “Arcade”.</div>'
  }
}
function showSearch() {
  setOpen(false)
  document.querySelector<HTMLButtonElement>('[data-state="running"] .kr-pause')?.click()
  search.value = ''
  dialog.showModal()
  search.focus()
  filter()
}
openSearch.onclick = showSearch
if (!/Mac|iPhone|iPad/.test(navigator.platform)) openSearch.querySelector('kbd')!.textContent = 'Ctrl K'
openSearch.setAttribute(
  'aria-label',
  'Search pages and commands, ' + openSearch.querySelector('kbd')!.textContent,
)
openSearch.setAttribute('aria-keyshortcuts', 'Meta+k Control+k /')
dialog.querySelector<HTMLButtonElement>('.dismiss')!.onclick = () => dialog.close()
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close()
})
search.oninput = filter
document.addEventListener('keydown', (event) => {
  if (event.isComposing) return
  if (
    ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') ||
    (event.key === '/' && !dialog.open && !(event.target instanceof HTMLInputElement))
  ) {
    event.preventDefault()
    if (dialog.open) dialog.close()
    else showSearch()
  } else if (dialog.open && event.target === search) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      select(selected + (event.key === 'ArrowDown' ? 1 : -1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose()
    }
  } else if (event.key === 'Escape' && header.classList.contains('open')) {
    setOpen(false)
    menu.focus()
  }
})

const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('arrive')
      reveal.unobserve(entry.target)
    }
  },
  { threshold: 0.04 },
)
document
  .querySelectorAll('.featured article,.more a,#about > div,#contact .wrap,.notes details')
  .forEach((el) => reveal.observe(el))
