export const email = 'sachinsinghtomar7749@gmail.com'
export const github = 'https://github.com/silent-knight19'
export const linkedin = 'https://www.linkedin.com/in/sachinsinghdev/'

export const catalog = [
  {
    id: 'switchyard',
    name: 'Switchyard',
    place: 'Rail station',
    at: [27, 45],
    summary: 'Multi-tenant AI gateway',
    tech: 'TypeScript · Fastify · PostgreSQL · Redis',
    description:
      'A gateway that reserves budget before calling a model and records each provider attempt. Follow a request through a timeout to see how the ledger handles missing usage data.',
  },
  {
    id: 'roundset',
    name: 'Roundset',
    place: 'Lighthouse',
    at: [78, 80],
    summary: 'AI interview practice',
    tech: 'TypeScript · React · Express · MongoDB',
    description:
      'An interview platform for practicing technical questions. Try delaying the first question and see how the session clock protects a candidate’s time.',
  },
  {
    id: 'antares',
    name: 'Antares',
    place: 'Observatory',
    at: [21, 17],
    summary: 'Redis-compatible server',
    tech: 'Go · RESP2 · TCP',
    description:
      'A server that speaks the Redis protocol and supports 71 commands. A crash test kills the process and checks whether every acknowledged write survives a restart.',
  },
  {
    id: 'lattice',
    name: 'Lattice',
    place: 'Mountain keep',
    at: [56, 18],
    summary: 'Distributed key-value store',
    tech: 'Go · LSM trees · Raft',
    description:
      'A storage engine with a write-ahead log, a skip list in memory and immutable tables on disk. Raft coordinates writes across a cluster.',
  },
  {
    id: 'itehaas',
    name: 'Itehaas',
    place: 'Great library',
    at: [56, 48],
    summary: 'Version control and hosting',
    tech: 'Rust · Fastify · PostgreSQL · Next.js',
    description:
      'A version control system built from the object store up. It handles branches, three-way merges and remote synchronization, with a web interface for browsing repositories.',
  },
  {
    id: 'ruko',
    name: 'Ruko',
    repo: 'Ruko-V_1',
    place: 'Signal tower',
    at: [83, 20],
    summary: 'Hindi voice assistant',
    tech: 'TypeScript · Browser speech recognition',
    description:
      'A Hindi-first interface for describing suspicious conversations by voice. It checks for common pressure tactics and suggests next steps. Built for Wispr Flow × Scaler.',
  },
  {
    id: 'quota',
    name: 'Quota',
    place: 'Harbor market',
    at: [21, 76],
    summary: 'AI token and cost tracker',
    tech: 'TypeScript · SQLite · VS Code',
    description:
      'An editor extension that estimates the cost of AI usage locally. The status bar can show one chat, a workspace or the complete history.',
  },
  {
    id: 'focuslabs',
    name: 'FocusLabs',
    place: 'Windmill',
    at: [86, 42],
    summary: 'Habit and time tracker',
    tech: 'React · Firebase · Recharts',
    description:
      'A stopwatch and calendar for tracking time across habits. The calendar distinguishes a deliberate day off from an unrecorded day, then visualizes patterns over time.',
  },
]
export const projectUrl = (id: string) => '/projects/' + id + '/'
export const hasStory = (id: string) => id === 'switchyard' || id === 'roundset'
export const repository = (p: (typeof catalog)[number]) => github + '/' + (p.repo ?? p.name)
