# johnrubino.design — portfolio beta

John Rubino's portfolio: five pages (Home, Labs, About, Writing, Resume, matching the live site's navigation), each a light sidebar and one content column, in a **simple modern skeuomorphic** system (after Cofounder): a warm neutral palette, objects set in recessed trays, icons in raised tiles, and depth that shows state. Each body of work (FoWA, FPL, PPR, Labs, Writing) keeps a short code and a small accent colour.

The v5 brief's transit-map identity (dark rail, line map, train) was retired at John's request; it's in git history before this change, and `../design/v5/` keeps its reference and map generator.

- **Spec:** `../design/v5/CLAUDE_CODE_HANDOFF.md`. Where the spec and the reference disagree, the spec wins.
- **Visual reference:** `../design/v5/reference/portfolio-home-BC-v5.html`, with renders in `../design/v5/renders/`.
- **Earlier direction:** `../design/DIRECTION-v2.md` and `../design/RTA-beta-brief.md` describe the previous beta (a ride-between-pages map). v5 replaces it; the old code is in git history before this change.

**All copy is placeholder.** John writes his own prose. Don't polish it or add facts.

Stack: Vite + React + TypeScript, plain CSS with one tokens file, no UI kit and no animation library. This app lives in `beta/`, separate from the static site at the repo root, so the live site, hiring links and board are never touched.

---

## Run it

```bash
cd beta
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server. |
| `npm run build` | Typechecks, builds to `dist/`, then writes the finished page into `dist/index.html`. |
| `npm run preview` | Serves the production build on port 4173. |
| `npm test` | Content data tests (Vitest). |
| `npm run test:e2e` | Browser acceptance tests (Playwright) against the production build. Run `npm run build` first. The first time, also run `npx playwright install chromium`. |
| `npm run build:artifact` | Same build with relative asset paths, into `dist-artifact/`, for previews served from a sub-path. |

### How the page is delivered

`npm run build` renders the React page to HTML ahead of time (`scripts/prerender.mjs`), so visitors see the whole page before any JavaScript arrives. React then loads and attaches to that HTML (`src/entry-client.tsx`) to run the interactions. The stylesheet is placed inline in the page and the four first-screen fonts are preloaded.

**Departure from the spec, approved by John:** §2 and §11 ask for no client framework and under 15 kB of JavaScript. John chose React in the browser so later features aren't limited. The script is about 70 kB gzipped, loads at low priority, and the page doesn't depend on it to be read.

---

## Edit content

All copy lives in typed files in `src/content/`. You don't need to touch components.

| File | What's in it |
|---|---|
| `site.ts` | Name, footer line, Substack and About links, the latest essay |
| `lines.ts` | The five bodies of work: code, accent colour, name, icon |
| `home.ts` | Intro paragraphs and their expanding words, Work, Currently shipping for, How I AI |
| `cases.ts` | Case studies: the facts table and preview for each project, as on the hiring link |

**Case studies.** Each project follows its case study on the hiring link (the old `hiring.html`): the same sections, headings and side nav. The public page shows a preview, a few passages of each section word for word; the full study opens in its place with the case-study password. The full study is never in the page or its scripts: it lives in `api/_lib/deep/<slug>.json` with its images in `api/_lib/deep/<slug>/`, and `api/case.js` sends it only after the password. To build one: `python3 scripts/extract-case.py <slug> "<first section title>" "<next case title>"` copies the full study from `hiring.html`, then `python3 scripts/build-teaser.py <slug>` writes the preview (`src/content/teasers/<slug>.json`) from the passages chosen in that script. Then add a route in `src/routes.ts`, the case in `src/content/cases.ts`, and its full study to `DEEP` in `api/case.js`.

Open items are marked `TODO(john)`. Find them all with:

```bash
grep -rn "TODO(john)" src index.html
```

**Expanding words.** In `home.ts`, a paragraph is a list of pieces: plain text, `{ word, text, line? }` for a pill, or `{ href, text }` for a link. Each `word` opens the expansion with the same `id`. An expansion with `parent` set belongs to a word inside another expansion (Wove sits inside "product designer") and folds with it.

**Two slots stay exactly as written** until John fills them: `[Project name · link · John to confirm]` and `[daily stack · John to confirm]`.

---

## Pages

| Page | Path | Content |
|---|---|---|
| Home | `/` | Intro, Currently shipping for, How I AI (`src/content/home.ts`) |
| Labs | `/labs` | Three projects and a six-section Navori worksheet with a desktop stepper and mobile chapter picker |
| About | `/about` | John's about page (replaces the link out to the old site) |
| Writing | `/writing` | The latest Design Thinker posts |
| Resume | `/resume` | Experience and a PDF download (`public/john-rubino-resume.pdf`) |

Routes live in `src/routes.ts`. `npm run build` prerenders each page to its own file (`index.html`, `labs.html`, …); Vercel serves them at clean paths (`cleanUrls` in `vercel.json`). Direct links and new tabs still work from prerendered HTML. Once hydrated, `src/useNavigation.ts` handles internal links and browser history, replacing the content while the site bar and creature stay mounted.

**Copy is John's, verbatim.** About, Labs (including the Navori story), Writing and Resume copy were extracted from the live johnrubino.design pages into `src/content/pages/*.json` by `scripts/extract-live-pages.py` and `scripts/extract-navori.py`. Edit the JSON directly, or re-run the scripts after changing the live pages (see the notes at the top of each script).

**Writing posts:** `npm run build` first runs `scripts/fetch-posts.mjs`, which writes the latest 12 posts from `johnrubino.substack.com/feed` to `src/content/posts.generated.json` (git-ignored). If the feed can't be reached, the page lists the essays already linked on Home (`src/content/posts.ts`).

## The creature (AI guide)

`/sandbox` holds the glass creature, and a dock in the bottom-right corner brings him to every other page. He answers from the site's public pages using the open-weight **gpt-oss-20b** through `api/creature.js`. Set `CREATURE_API_KEY` in Vercel (or `beta/.env.local` for `npm run dev` and `npm run preview`). Without it, he uses the scripted replies in `src/sandbox/reply.ts`. The audit, model choice, setup and roadmap are in [`docs/CREATURE.md`](docs/CREATURE.md).

## The site bar

`src/components/SiteBar.tsx` is the sticky navigation for Home, Labs, About, Writing, Mind board and Resume. A single glass indicator slides between tabs. The bar scrolls horizontally on small screens.


## The depth system

All depth lives in `src/styles/tokens.css`:

| Token | Use |
|---|---|
| `--bg`, `--tray`, `--sheet`, `--white` | Page, recessed trays, raised paper, icon tiles |
| `--tray-in` | The inset edge of a tray |
| `--raise-1` / `--raise-2` / `--raise-3` | Resting, hover, floating |
| `--press` | Pressed-in state |
| `--focus`, `--focus-glow` | Keyboard focus: a crisp ring with a soft glow |

Shared building blocks in `base.css`: `.tray` (a recessed area), `.tile` (an icon in a raised square) and `.dot` (an accent dot). Rules of thumb: light on edges, not surfaces; short shadows (1–2px); the current page and anything you can press is raised; colour only in content (icons, pills, dots). Tests check that trays are inset.

## Type, colour and fonts

- `src/styles/tokens.css` is the only place raw values live (the five accent colours are also in `src/content/lines.ts`).
- Only five type sizes exist: 12, 16 and 22px, with the Home intro at 22px (`--t-lead`), then 32px for section headers (`--t-section`: Work, How I AI), and 48px for page titles (`--t-page`). They live in `src/styles/tokens.css`, and the tests read the allowed sizes from there (`tests/typeScale.ts`), so changing the scale means changing that one block. No italics anywhere. Both are tested.
- One typeface, self-hosted in `src/assets/fonts/` (OFL-1.1): **Google Sans** 400–600 for headings (600), text (400/500) and labels, codes and tags. Rebuild it with `python3 scripts/subset-fonts.py` (see the notes in that file) if you need a character it doesn't have. Chosen by John in place of the v5 brief's Bricolage Grotesque, Public Sans and JetBrains Mono.
- Quiet text is slightly darker than the reference (68% ink instead of 56% and 40%), because the spec asks for WCAG AA contrast and the reference values fail it at 12px.

**3D icons** (at John's request, in place of the line icons): 3dicons by Vijay Verma (realvjy), https://3dicons.co, CC0 1.0, "Color" style (multi-colour), dynamic angle. They sit in raised tiles in the sidebar, "Currently shipping for", Labs and Writing. Small arrows stay as line glyphs. Source PNGs are in `../design/v5/assets/3d-icons/source-color/`, and `icons3d.py` there writes the WebP files in `src/assets/3d/` (`pip install pillow numpy`). To add one, download its Color PNG from 3dicons.co into `source-color/`, add a line to `JOBS`, rerun it, and map it in `src/components/Icon3D.tsx`.

---

## Deploy (Vercel preview, private)

The beta is its **own Vercel project**, so production isn't affected.

1. In Vercel: **Add New → Project**, import `johnrubino/design-portfolio`.
2. Set **Root Directory** to `beta`. The framework (Vite), build command and output come from `beta/vercel.json`.
3. Under **Settings → Environment Variables**, add `BETA_PASSWORD` (required; without it every request gets 503) and `CASE_STUDY_PASSWORD` (the password for the full case studies; without it they stay locked). Changing `CASE_STUDY_PASSWORD` signs out everyone who entered the old one.
4. Deploy the branch. Visitors get a browser password prompt; any username works.

**Private beta protections**, all to be removed when the site goes live:

- `<meta name="robots" content="noindex, nofollow">` in `index.html`
- `public/robots.txt` disallows all crawlers
- An `X-Robots-Tag: noindex, nofollow, noarchive` header on every response (`vercel.json` and `middleware.js`)
- A Basic-auth password gate in `middleware.js`

The repo-root `.vercelignore` keeps `beta/` and `design/` out of the main site's deployment.

---

## Layout

| Width | Behaviour |
|---|---|
| ≥ 761px | Sidebar (252px, sticky, full height) beside the content column. On short windows the sidebar's sheet scrolls inside itself. |
| ≤ 760px | The sidebar becomes a sticky bar: John's photo and a sideways-scrolling strip of chips. Content is one column with 20px padding. |

Reduced motion turns off the lifts and presses, the blur, the pill flood, the scroll reveal and the portrait spring.
