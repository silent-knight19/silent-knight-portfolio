import { circuit, dial } from './demo-art'
import './demos.css'

const glyphs = {
  play: '<path d="M6 4 20 12 6 20z" fill="currentColor"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/>',
  trace: '<path d="M4 4v9q0 5 5 5h10m-15-6h10q5 0 5-5V4m-4 10 4 4-4 4"/>',
  audio: '<path d="M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4"/>',
}
const icon = (name: keyof typeof glyphs) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${glyphs[name]}</svg>`

const gatewayPanel = `
  <fieldset class="dm-choice">
    <legend>Provider response</legend>
    <div>
      <button type="button" aria-pressed="true">On time</button>
      <button type="button" aria-pressed="false">Timeout</button>
    </div>
  </fieldset>
  <dl>
    <div><dt>Redis hold</dt><dd></dd></div>
    <div><dt>Actual cost</dt><dd></dd></div>
    <div><dt>Ledger</dt><dd></dd></div>
  </dl>`

const timeline = `
  <label class="dm-timeline">
    <input type="range" aria-label="Request timeline" min="0" max="100" step="1" value="0">
    <span aria-hidden="true"></span>
  </label>`

const clockPanel = `
  <label class="dm-slider">
    <span>First question delay <b>5s</b></span>
    <input type="range" min="0" max="10" step="1" value="5" aria-label="First question delay"/>
    <span aria-hidden="true"><span>0s</span><span>10s</span></span>
  </label>
  <fieldset class="dm-choice">
    <legend>Finalized answers</legend>
    <div>
      <button type="button" aria-pressed="true">One</button>
      <button type="button" aria-pressed="false">None</button>
    </div>
  </fieldset>`

// Selectors stay within one simulation, including when both appear on the same page.
function find<T extends Element = HTMLElement>(host: Element, selector: string): T {
  return host.querySelector<T>(selector)!
}

function update(el: Element, value: string) {
  if (el.textContent !== value) el.textContent = value
}

type Report = (state: string, message: string) => void

// A short, illustrative playback. These values aren't production timeout thresholds.
const traceSeconds = (timeout: boolean) => (timeout ? 5.7 : 4.9)
function setupTrace(host: HTMLElement, report: Report) {
  const [hold, actual, ledger] = host.querySelectorAll('dd')
  const packet = find<SVGGElement>(host, '.dm-packet')
  const playhead = find<HTMLInputElement>(host, '.dm-timeline input')
  const stamp = find(host, '.dm-timeline span')
  const wires = [...host.querySelectorAll<SVGPathElement>('[data-wire]')]
  const nodes = [...host.querySelectorAll<SVGGElement>('[data-node]')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const tracks = wires.map((wire) => ({ wire, length: wire.getTotalLength() }))

  function route(node: string, track?: string, position?: number) {
    for (const sprite of nodes) sprite.classList.toggle('dm-active', sprite.dataset.node === node)
    for (const wire of wires) wire.classList.toggle('dm-active', wire.dataset.wire === track)
    const rail = tracks.find(({ wire }) => wire.dataset.wire === track)
    if (!rail || position === undefined || reduced.matches) {
      packet.style.visibility = 'hidden'
      return
    }
    const point = rail.wire.getPointAtLength(rail.length * position)
    packet.style.visibility = 'visible'
    packet.setAttribute('transform', `translate(${point.x} ${point.y})`)
  }

  return (t: number, timeout: boolean) => {
    const writing = timeout ? 4.9 : 4.1
    const duration = traceSeconds(timeout)
    const settled = t >= duration
    const progress = Math.round(100 * Math.min(1, t / duration))
    if (Number(playhead.value) !== progress || t === 0) {
      playhead.value = String(progress)
      playhead.style.setProperty('--dm-fraction', progress + '%')
      update(stamp, progress + '%')
    }
    const held = t >= 1.3 && !settled
    update(hold, held ? '$0.018' : '$0.000')
    update(actual, settled ? (timeout ? 'Unknown' : '$0.011') : '—')
    update(ledger, settled ? (timeout ? '$0.018 est.' : '$0.011') : held ? 'Pending' : '—')
    host.classList.toggle('dm-offline', timeout && t >= 4)
    if (t === 0) {
      route('Client')
      report(
        'Ready',
        timeout
          ? 'See how the gateway accounts for a missing reply.'
          : 'Send a sample request with an estimated cost of $0.018.',
      )
    } else if (t < 0.7) {
      route('Switchyard', 'Client', t / 0.7)
      report('Receiving', 'The gateway estimates the cost of the attempt.')
    } else if (t < 1.8) {
      route('Redis', 'Redis', t < 1.3 ? (t - 0.7) / 0.6 : (1.8 - t) / 0.5)
      report('Reserving', 'Redis sets aside $0.018 from the monthly budget.')
    } else if (t < 2.5) {
      route('Provider', 'Provider', (t - 1.8) / 0.7)
      report('Sending', 'The gateway forwards the request to the model provider.')
    } else if (t < (timeout ? 4 : 3.4)) {
      route('Provider')
      report('Waiting', 'The reservation stays in place until the attempt settles.')
    } else if (t < writing && timeout) {
      route('Switchyard')
      report('Timed out', 'After a grace period, a worker checks for a pending result.')
    } else if (t < writing) {
      route('Switchyard', 'Provider', (writing - t) / 0.7)
      report('Received', 'The provider reports $0.011 in usage.')
    } else if (!settled) {
      route('PostgreSQL', 'PostgreSQL', (t - writing) / 0.8)
      report('Recording', 'The worker writes the attempt to the PostgreSQL ledger.')
    } else {
      route('PostgreSQL')
      if (timeout)
        report('Interrupted', 'The ledger keeps the $0.018 estimate. Actual usage is unknown.')
      else report('Confirmed', 'The ledger records $0.011 in usage and frees the unused $0.007.')
    }
    return settled
  }
}

function setupClock(host: HTMLElement, report: Report) {
  const slider = find<HTMLInputElement>(host, 'input')
  const ring = find<SVGCircleElement>(host, '.dm-ring')
  const clock = find(host, '.dm-count')
  const waiting = find(host, '.dm-delay')
  const delayLabel = find(host, '.dm-slider b')
  const wave = find<SVGGElement>(host, '.dm-wave')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const duration = 20
  return (elapsed: number, empty: boolean) => {
    const delay = Number(slider.value)
    const t = elapsed * 5
    const wait = Math.min(delay, t)
    const used = Math.min(duration, t - wait)
    if (!elapsed) {
      slider.style.setProperty('--dm-fraction', delay * 10 + '%')
      slider.setAttribute('aria-valuetext', delay + (delay === 1 ? ' second' : ' seconds'))
      update(delayLabel, delay + 's')
    }
    const display = Math.ceil(duration - used)
    update(clock, '00:' + String(display).padStart(2, '0'))
    update(waiting, Math.floor(wait) + 's ' + (used > 0 ? 'waited' : 'waiting'))
    ring.style.strokeDashoffset = String(used / duration)
    if (!reduced.matches) {
      const drift = Math.min(t, duration + delay) * 27
      wave.setAttribute('transform', `translate(${-(drift % 592)} 0)`)
    }
    host.classList.toggle('dm-speaking', used > 0 && used < duration)
    if (!elapsed)
      report('Ready', 'Try a 20-second interview with a simulated delay before question one.')
    else if (t < delay)
      report('Preparing', 'The server holds a slot. All 20 seconds are still available.')
    else if (used < duration)
      report('In progress', 'Question one is live. The countdown starts at publication.')
    else if (empty) report('Expired', 'No answers were finalized. The server releases the slot.')
    else report('Completed', 'One answer was finalized. The server releases the slot.')
    return used >= duration
  }
}

export function setupDemo(host: HTMLElement, key: 'switchyard' | 'roundset'): void {
  const gateway = key === 'switchyard'
  const action = gateway ? 'Send request' : 'Start interview'
  host.innerHTML = `
    <div class="sk-demo" data-demo="${key}">
      <div class="dm-instrument">
        <div class="dm-stage">
          <div class="dm-top">
            <span>${icon(gateway ? 'trace' : 'audio')}${gateway ? 'Request trace' : 'Interview clock'}</span>
            <span>Simulation${gateway ? '' : ' · 5×'}</span>
          </div>
          ${gateway ? circuit() : dial()}
          ${gateway ? timeline : ''}
          <div class="dm-status" role="status" aria-atomic="true"><strong></strong><span></span></div>
        </div>
        <div class="dm-control">
          ${gateway ? gatewayPanel : clockPanel}
          <div class="dm-buttons">
            <button type="button" class="dm-start"></button>
            <button type="button" class="dm-reset" aria-label="Reset simulation" title="Reset simulation">${icon('reset')}</button>
          </div>
        </div>
      </div>
    </div>`
  const status = find(host, '.dm-status strong')
  const message = find(host, '.dm-status span')
  const report: Report = (title, body) => {
    update(status, title)
    update(message, body)
  }
  const render = gateway ? setupTrace(host, report) : setupClock(host, report)
  const choices = host.querySelectorAll<HTMLButtonElement>('.dm-choice button')
  const primary = find<HTMLButtonElement>(host, '.dm-start')
  const reset = find<HTMLButtonElement>(host, '.dm-reset')

  let alternate = false
  let elapsed = 0
  let frame = 0
  let start = 0
  let done = false

  function controls() {
    const label = frame ? 'Pause' : done ? 'Replay' : elapsed ? 'Resume' : action
    primary.innerHTML = icon(frame ? 'pause' : done ? 'reset' : 'play') + label
    reset.disabled = !elapsed && !frame
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    controls()
  }

  function rewind() {
    elapsed = 0
    done = false
    stop()
    render(0, alternate)
  }

  function tick(now: number) {
    elapsed = Math.max(0, (now - start) / 1000)
    done = render(elapsed, alternate)
    if (done) stop()
    else frame = requestAnimationFrame(tick)
  }

  primary.onclick = () => {
    if (frame) return stop()
    if (done) rewind()
    start = performance.now() - elapsed * 1000
    frame = requestAnimationFrame(tick)
    controls()
  }
  reset.onclick = rewind
  choices.forEach((button, index) => {
    button.onclick = () => {
      if (alternate === Boolean(index)) return
      alternate = Boolean(index)
      choices.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === button)))
      rewind()
    }
  })
  const playhead = host.querySelector<HTMLInputElement>('.dm-timeline input')
  if (playhead)
    playhead.oninput = () => {
      elapsed = (Number(playhead.value) / 100) * traceSeconds(alternate)
      playhead.style.setProperty('--dm-fraction', playhead.value + '%')
      update(find(host, '.dm-timeline span'), playhead.value + '%')
      done = render(elapsed, alternate)
      stop()
    }
  const slider = host.querySelector<HTMLInputElement>('.dm-slider input')
  if (slider) slider.oninput = rewind
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame) stop()
  })
  rewind()
}
