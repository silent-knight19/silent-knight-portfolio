import { projects } from './projects.ts'
import { catalog, github, hasStory, projectUrl, repository } from './catalog.ts'

// Called by the Vite HTML transform. All copy and links come from the local project files.
export function projectIndex() {
  return catalog
    .map((p, i) => {
      const story = hasStory(p.id)
      const url = story ? projectUrl(p.id) : repository(p)
      return `<div class="index-row">
      <span>${String(i + 1).padStart(2, '0')}</span>
      <div><h2>${p.name}</h2><p>${p.summary}</p></div>
      <div class="tech">${p.tech}</div>
      <a href="${url}" aria-label="${p.name} ${story ? 'case study' : 'on GitHub'}">
        ${story ? 'Case study' : 'GitHub'}<svg><use href="#${story ? 'right' : 'diagonal'}"/></svg>
      </a>
    </div>`
    })
    .join('')
}

export function caseStudy(key: keyof typeof projects) {
  const project = projects[key]
  const base = github + '/' + project.name + '/blob/' + project.revision + '/'
  const link = (url: string, label: string) =>
    `<a class="inline-link" href="${base + url}">${label}<svg><use href="#diagonal"/></svg></a>`

  const steps = project.steps
    .map(({ label, text, file, lines }, i) => {
      const range = lines.replaceAll('L', '').replace('-', '–')
      return `<div>
      <h3><span>0${i + 1}</span>${label}</h3><p>${text}</p>
      ${link(file + '#' + lines, file.split('/').pop() + ' · ' + range)}
    </div>`
    })
    .join('')

  const questions = project.notes
    .map(
      ({ title, body, code, test }, i) =>
        `<details${i === 0 ? ' open' : ''}>
      <summary>${title}</summary><p>${body}</p>
      <div>${link(code, 'Implementation')}${link(test, 'Test')}</div>
    </details>`,
    )
    .join('')

  return `<section class="walkthrough">
    <h2>Follow the code</h2>
    <div class="walk-steps">${steps}</div>
  </section>
  <section class="notes">
    <h2>Design decisions</h2>
    <div class="questions">${questions}</div>
  </section>`
}
