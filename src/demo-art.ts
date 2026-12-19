// Original vector sprites, drawn on a pixel grid. Paths also guide the moving packet.
const sprites = {
  Client: `
    <path fill="#424873" d="M2 4h28v20H2zM0 25h32v3H0z"/>
    <path fill="#a3b1d5" d="M2 3h28v19H2zM0 24h32v2H0z"/>
    <path fill="#e2e5f7" d="M2 3h28v1H2zm0 1h1v16H2zM0 24h32v1H0z"/>
    <path fill="#14182f" d="M4 5h24v15H4zM12 24h8v1h-8z"/>
    <path fill="#323453" d="M4 5h24v2H4z"/>
    <path fill="#ffb184" d="M7 9h2v1h2v2h2v2h-2v2H9v1H7v-2h2v-1h2v-2H9v-1H7zm7 6h7v2h-7z"/>
  `,
  Switchyard: `
    <path fill="#8b403b" d="M3 2h26v2h2v24h-2v2H3v-2H1V4h2z"/>
    <path fill="#ff9465" d="M4 1h24v2h2v23h-2v2H4v-2H2V3h2z"/>
    <path fill="#ffc087" d="M4 1h24v2h1v21h-1v2H4v-2H3V3h1z"/>
    <path fill="#ffdea1" d="M4 1h24v2H5v2H3V3h1zM3 5h1v19H3z"/>
    <path fill="#29223c" d="M7 5h18v1h1v15h-1v1H7v-1H6V6h1z"/>
    <path fill="#ffbd85" d="M8 9h4v2h2v2h4v-2h2V9h2V7h2v5h-4v2h-2v2h2v1h4v4h-2v-2h-3v-2h-2v-2h-2v2h-2v2H8v-2h4v-2h2v-1h-2v-2H8z"/>
    <path fill="#fff3cd" d="M7 24h3v1H7zm5 0h3v1h-3z"/>
  `,
  Provider: `
    <path fill="#56578a" d="M3 4h26v26H3z"/>
    <path fill="#a4a1de" d="M4 1h24v2h2v6H2V3h2zM2 11h28v8H2zm0 10h28v8H2z"/>
    <path fill="#d4d1ff" d="M4 1h24v1H4zM2 11h28v1H2zm0 10h28v1H2z"/>
    <path fill="#38375c" d="M5 4h22v3H5zm0 10h22v3H5zm0 10h22v3H5z"/>
    <path class="dm-beacon" fill="#83f9ba" d="M22 4h3v3h-3zm0 10h3v3h-3zm0 10h3v3h-3z"/>
  `,
  Redis: `
    <path fill="#a03a54" d="M1 8h30v5h-4v2h4v5h-4v2h4v5h-4v1h-4v1h-4v1h-6v-1H9v-1H5v-1H1v-5h4v-2H1v-5h4v-2H1z"/>
    <path fill="#ef5865" d="M1 21h4v1h4v1h4v1h6v-1h4v-1h4v-1h4v2h-4v1h-4v1h-4v1h-6v-1H9v-1H5v-1H1zM1 14h4v1h4v1h4v1h6v-1h4v-1h4v-1h4v2h-4v1h-4v1h-4v1h-6v-1H9v-1H5v-1H1z"/>
    <path fill="#ff7680" d="M1 7h4V6h4V5h4V4h6v1h4v1h4v1h4v3h-4v1h-4v1h-4v1h-6v-1H9v-1H5v-1H1z"/>
    <path fill="#fff5e4" d="M8 8h4V7h4v1h-2v2h-4V9H8zm10 0h5v1h-5z"/>
  `,
  PostgreSQL: `
    <path fill="#39899f" d="M4 5h24v22h-3v2h-4v1H11v-1H7v-2H4z"/>
    <path fill="#60c1cf" d="M4 6h4v21H5v-2H4zm6 0h5v23h-5zm7 0h5v22h-5z"/>
    <path fill="#9ef0eb" d="M4 4h3V2h4V1h10v1h4v2h3v2h-3v2h-4v1H11V8H7V6H4z"/>
    <path fill="#163653" d="M4 11h3v2h4v1h10v-1h4v-2h3v2h-3v2h-4v1H11v-1H7v-2H4zM4 19h3v2h4v1h10v-1h4v-2h3v2h-3v2h-4v1H11v-1H7v-2H4z"/>
  `,
}

function node(name: keyof typeof sprites, x: number, y: number) {
  return `<g class="dm-node" data-node="${name}" transform="translate(${x} ${y})">
    <circle class="dm-core" r="38"/>
    <g class="dm-sprite" shape-rendering="crispEdges" transform="translate(-32 -32) scale(2)">${sprites[name]}</g>
    <text y="55" text-anchor="middle">${name}</text>
  </g>`
}

export function circuit() {
  const routes = {
    Client: 'M97 79H247',
    Provider: 'M313 79H463',
    Redis: 'M247 79H232Q224 79 218 85L175 128Q169 134 169 142V157',
    PostgreSQL: 'M313 79H328Q336 79 342 85L385 128Q391 134 391 142V157',
  }
  return `<svg viewBox="0 0 560 270" aria-hidden="true" class="dm-plot dm-network">
    ${Object.entries(routes)
      .map(
        ([name, path]) => `
      <path class="dm-track" d="${path}"/>
      <path class="dm-wire" data-wire="${name}" d="${path}"/>`,
      )
      .join('')}
    ${node('Client', 64, 79)}
    ${node('Switchyard', 280, 79)}
    ${node('Provider', 496, 79)}
    ${node('Redis', 169, 190)}
    ${node('PostgreSQL', 391, 190)}
    <g class="dm-packet">
      <circle r="11" fill="currentColor" opacity=".25"/>
      <rect x="-5" y="-5" width="10" height="10" fill="currentColor"/>
      <rect x="-2" y="-2" width="4" height="4" fill="#fff9eb"/>
    </g>
  </svg>`
}

// A continuous waveform with a long repeat period, split by the fixed dial.
function waveform() {
  return Array.from({ length: 74 }, (_, i) => {
    const n = (i / 74) * 2 * Math.PI
    const h = 5 + 88 * Math.abs(Math.sin(n * 2) * Math.cos(n * 4) * Math.sin(n * 13))
    return `<rect x="${8 * i}" y="${135 - h / 2}" height="${h}" rx="2" width="4"/>`
  }).join('')
}

export function dial() {
  const wave = waveform()
  return `<svg viewBox="0 0 560 270" aria-hidden="true" class="dm-plot dm-audio">
    <g class="dm-wave"><g>${wave}</g><g transform="translate(592 0)">${wave}</g></g>
    <g transform="translate(280 135)">
      <circle class="dm-dial" r="127"/>
      <circle class="dm-dial-frame" r="105"/>
      <circle class="dm-ring" r="105" transform="rotate(-90)" pathLength="1" stroke-dasharray="1"/>
      ${Array.from(
        { length: 60 },
        (_, i) =>
          `<path class="dm-tick" d="M0 -114V-${i % 5 ? 117 : 122}" transform="rotate(${i * 6})"/>`,
      ).join('')}
      <text class="dm-count" text-anchor="middle" y="17">00:20</text>
      <text class="dm-time-label" text-anchor="middle" y="-38">TIME LEFT</text>
      <text class="dm-delay" text-anchor="middle" y="52">0s waiting</text>
    </g>
  </svg>`
}
