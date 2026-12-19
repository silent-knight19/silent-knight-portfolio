// A slow pad and a sparse pentatonic melody, scheduled on the audio clock.
export function setupSound(button: HTMLButtonElement) {
  let context: AudioContext | undefined
  let master: GainNode
  let playing = false
  let timer: number
  let nextBar = 0
  let bar = 0
  const harmony = [
    [38, 45, 54, 61],
    [35, 42, 50, 57],
    [31, 38, 47, 54],
    [33, 40, 50, 59],
  ]
  const melody = [69, 73, 74, 76, 78, 81]

  function note(key: number, start: number, length: number, level: number, attack: number) {
    const ctx = context!
    const voice = ctx.createOscillator()
    const gain = ctx.createGain()
    voice.frequency.value = 440 * 2 ** ((key - 69) / 12)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    voice.connect(gain).connect(master)
    voice.start(start)
    voice.stop(start + length)
  }

  function schedule() {
    const now = context!.currentTime
    if (nextBar > now + 1) return
    nextBar = Math.max(now + 0.04, nextBar)
    harmony[bar % harmony.length].forEach((pitch, i) => {
      note(pitch, nextBar + i * 0.14, 11, 0.065, 2.6)
      note(pitch + 0.055, nextBar + i * 0.14, 10, 0.037, 2.8)
    })
    for (const offset of [0, 1.6, 2.4, 4.8]) {
      if (offset && Math.random() < 0.33) continue
      const pitch = melody[Math.floor(Math.random() * melody.length)]
      note(pitch, nextBar + offset, 4.5, 0.036, 0.07)
      note(pitch, nextBar + offset + 0.55, 3.8, 0.01, 0.12)
    }
    nextBar += 6.4
    bar++
  }
  function update() {
    const ctx = context!
    clearInterval(timer)
    if (playing && !document.hidden) {
      void ctx.resume()
      master.gain.setTargetAtTime(0.65, ctx.currentTime, 0.18)
      schedule()
      timer = window.setInterval(schedule, 500)
    } else {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.045)
      timer = window.setTimeout(() => void ctx.suspend(), 300)
    }
  }
  button.onclick = () => {
    if (!context) {
      context = new AudioContext()
      master = context.createGain()
      master.gain.value = 0
      master.connect(context.destination)
    }
    playing = !playing
    window.dispatchEvent(new CustomEvent('portfolio-sound', { detail: playing }))
    button.setAttribute('aria-pressed', String(playing))
    button.title = button.querySelector('.sound-label')!.textContent = playing
      ? 'Sound on'
      : 'Sound off'
    update()
  }
  document.addEventListener('visibilitychange', () => {
    if (playing) update()
  })
}
