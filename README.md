# SilentKnight

Sachin Kumar Singh’s portfolio is a six-page static site built with TypeScript and Vite. All fonts, illustrations, scripts and sounds are local. The [desktop](previews/desktop.png), [mobile](previews/mobile.png), [map](previews/projects.png), [Pixel Forge](previews/forge.png) and [arcade](previews/arcade.png) previews show the default theme.

## Run and verify

Use Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Run `npm run build` to type-check the source and generate `dist/`. Run `npm run preview` to serve the build locally. Deploy the contents of `dist/` at the root of a domain with directory indexes enabled. Each route has its own HTML file. Once a public domain is chosen, use absolute URLs for the social preview images.

The browser tests use installed Google Chrome and Playwright’s WebKit. With Chrome installed, run the following commands.

```sh
npx playwright install webkit
npm test
```

The test command builds the site, starts a temporary preview on port 4189 and runs Playwright with axe checks. It covers navigation, responsive layouts, keyboard and touch controls, both outcomes of each simulation, drawing and exporting sprites, arcade state and reading the project pages with scripts disabled.

## Explore

- `/` starts under the aurora. Change the landscape to Sunset or Snowfall and the choice stays in this tab. Click the sky to launch a falling star. The site respects reduced motion. Sound is opt-in per page.
- `/projects/` offers eight projects as a map or a list. Move between landmarks with the arrow keys or use a direct link such as `/projects/#roundset`. Append `#list` for the index.
- `/projects/switchyard/` shows how a provider timeout changes a ledger entry. Drag the timeline or use its arrow keys to inspect a single step.
- `/projects/roundset/` lets you adjust the question delay and answer count. The interview runs at five times normal speed.
- `/forge/` is Pixel Forge, a 16 × 16 sprite editor. Draw with a pointer, touch, or the arrow keys and Space. Painting highlights the corresponding CSS shadow. Hover over a shadow to locate its pixel. Copy the CSS for `<div class="sprite"></div>`, save a transparent PNG or take the collectible into Knight Run. The latest drawing stays in the current tab’s session storage. Each custom game link carries a copy of its sprite in the URL.
- `/arcade/` runs Knight Run. Tap, press Space or press the up arrow to jump. Jump twice to clear taller obstacles. Press P to pause. The best score is saved in local storage.

Use `⌘ K`, `Ctrl K` or `/` on any page to search by name or technology, navigate or copy the contact address. Both simulations use illustrative timings and amounts. They run in the browser without product API keys or network calls to the projects.

## Editing

- `index.html` contains the introduction, featured projects, profile and contact links. `partials/` provides the shared navigation, sound control and footer.
- `src/catalog.ts` contains the project index, map coordinates and contact details used by search. `src/atlas.ts` controls map selection and movement.
- `src/projects.ts` holds the engineering walkthroughs and links to specific commits. Recheck the line ranges when changing revisions. The Vite plugin in `vite.config.mjs` uses `src/static-content.ts` to render the index and case studies into HTML.
- `src/forge.ts` handles drawing and history. `src/forge-preview.ts` generates the CSS shown in the live preview. `src/pixels.ts` validates and renders the same artwork in the game. `src/forge-scene.ts` draws the backdrop shared by the editor and the homepage preview.
- `src/demos.ts` and `src/demo-art.ts` implement the interactive diagrams. `src/arcade.ts`, `src/runner-world.ts` and `src/runner-sprites.ts` implement the Canvas game.
- `src/main.ts` and `src/style.css` provide shared interactions and layout. See `src/home.ts`, `src/sky.ts` and `src/home.css` for the landscape and `src/sound.ts` for synthesized audio.
- `public/art/` contains eight AI-generated WebP illustrations. The knight emblem in `public/knight.svg` uses SVG paths. Geist, Geist Mono and Jersey 10 are bundled via Fontsource.

## Research and editorial choices

The [profile README](https://github.com/silent-knight19/silent-knight19) emphasizes backend engineering, distributed systems and developer tooling. The [earlier public portfolio](https://github.com/silent-knight19/Portfolioa/tree/main/client/src/components) supplies the public contact address and college. The site uses public project information only.

The two featured projects make a useful pair. Both deal with delays in AI services, and the consequences differ for each user.

- **Switchyard** tracks the cost of a request even when the provider goes quiet. The walkthrough follows the [budget reservation](https://github.com/silent-knight19/Switchyard/blob/8ffe7aadf7d957d5653975c46a7e2bbf76a753a6/apps/gateway/src/services/admission-orchestrator.ts#L456-L465), [timeout worker](https://github.com/silent-knight19/Switchyard/blob/8ffe7aadf7d957d5653975c46a7e2bbf76a753a6/apps/gateway/src/worker/timeout-recovery.ts#L30-L68) and [ledger update](https://github.com/silent-knight19/Switchyard/blob/8ffe7aadf7d957d5653975c46a7e2bbf76a753a6/apps/gateway/src/worker/persistence-worker.ts#L152-L181). The [project README](https://github.com/silent-knight19/Switchyard) identifies open integration work.
- **Roundset** protects interview time during question generation. The [server clock](https://github.com/silent-knight19/Roundset/blob/4a4d6c6fc8adf8311f2799e22668dcb53402465a/apps/api/src/modules/interview/lifecycle.ts#L42-L82) defines the moment a session starts and how it ends. The [project status report](https://github.com/silent-knight19/Roundset/blob/main/docs/PROJECT_STATUS.md) separates implementation from release acceptance. Both walkthroughs describe code under development. They run entirely locally and make no requests to the products.
- The supporting projects cover [crash recovery in Antares](https://github.com/silent-knight19/Antares/blob/master/tests/chaos/crash_test.go), [compaction in Lattice](https://github.com/silent-knight19/Lattice/blob/main/internal/compaction/merge.go), [three-way merges in Itehaas](https://github.com/silent-knight19/Itehaas/blob/master/vcs/src/merge.rs) and [Hindi-first voice interaction in Ruko](https://github.com/silent-knight19/Ruko-V_1).

## Visual references

[Stefan Vitasović’s design notes](https://tympanus.net/codrops/2025/03/05/case-study-stefan-vitasovic-portfolio-2025/) informed the use of asymmetric negative space and large type. [Pixelated World](https://www.ilhampamn.com/work/pixelated-world) was a reference for carrying an illustrated setting across screen sizes. [George Zhang’s portfolio](https://georgezhang.ca/) prompted a practical decision to keep access to the projects independent of any visual effects.

The knight comes from the GitHub handle. The two featured scenes connect railway signals to routing requests and a microphone to practicing interviews. The project images are illustrative covers. The text links to the actual implementation.
