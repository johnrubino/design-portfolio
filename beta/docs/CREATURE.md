# The portfolio guide

The glass creature lives in the React beta. The static portfolio, private hiring flow and standalone playground are separate.

## Publishing a studio update

Edit the public list in `src/content/activity.js` and deploy the beta. Give each entry a unique ID, a New York calendar date (YYYY-MM-DD), a short title and a public summary in the third person. Place the newest item first for ties. An optional `expires` date hides an item starting at midnight in New York. All entries ship to browsers, so keep private and draft material out of this file.

The homepage shows up to three entries below the current work cards. Choose **What’s John been up to?** in the dock or sandbox for the latest day's entries. This answer comes directly from the list without a model request. Other questions can use the same dated updates as evidence. After 30 days the heading changes to **Last shared**.

## Studio and optional sharing

The connected dashboard at /admin/creature runs only on develop Preview. Local builds use fixtures. The owner signs in through Supabase Auth. The server checks the verified account for every private operation. Real data never appears in the sample dashboard.

The owner can enable the sharing option. Visitors must then explicitly choose to share new exchanges. Groq processes live prompts whether or not the visitor opts into Studio. Starting over pauses sharing, and deletion uses a random secret held in the current tab. The delete control is lost when the tab closes. The server filters common contact details and secrets, but the filter cannot guarantee anonymity. Chats expire after 30 days and an hourly database job removes expired records.

Use only trusted code in Vercel Preview branches with access to the database. The Vercel integration provides credentials to the entire Preview environment. The database schema is initialized in scripts/studio-db.mjs and kept outside the public API. Drafts are private. Publishing and contact delivery remain separate.

## Try it

Run `npm run dev` in `beta/` and open Home in a fresh tab. Click the creature to see its greeting. Choose **Ask your own question** to type, or select **What has John built with agents?** to try the suggested question. Choose **Show me how he designed it** to open the Navori story in Labs. Click the character again to resume the thread. The full test stage remains at `/sandbox`.

- One canvas moves between the corner, chat header and featured section. During arrival the ship illuminates a volume of mist. The creature occludes the light behind its body and eyes, so only the portion in front of it softens the face. The ship arrives once per tab. A slow import, missing WebGL or reduced motion leaves the illustrated launcher usable.
- The Navori worksheet opens at `/labs#navori`. A guide action opens an exact chapter, such as `/labs#navori-system`, and scrolls inside the worksheet. The current chapter supplies context while the visitor reads.
- The guide waits for a click before opening a section. Escape, scrolling, touch or a pointer press interrupt the flight. Reduced motion jumps to the section and shows a static highlight.
- `sessionStorage` keeps the most recent 40 lines, visit and open state. Normal navigation, browser history and guided flights share the same mounted character, so a draft or a reply can continue across pages. Start over clears the conversation.
- The browser sends recent messages and the current page and section to `POST /api/creature`. The app does not save transcripts on the server. Live requests include conversation text sent to the configured model provider.
- Replies stream as plain text. A single trailing `[[show:navori-design]]` marker offers the registered destination after a complete reply. `[[unsure]]` cues the tilt. Stopped and interrupted replies cannot create guide buttons.
- Static previews and missing credentials show labelled saved answers. Limits give a separate busy message with Retry. A broken stream preserves the partial text with Retry.

## Updating evidence and actions

The approved public pages and destination names live in `api/_lib/guide.json`. Use a stable section ID, register its route, short description and action label, and ensure hidden sections are expanded before measuring. Never use model text to construct selectors or action URLs.

Run `npm run build` after changing portfolio copy. This updates `api/_lib/knowledge.js` from approved prerendered pages and filters annotations. Review the generated diff before committing. The Writing page and saved answer share the same post list.

## Checks

- `npm test` checks the catalog, prompt boundary, action parsing, stored replies and streaming.
- `npm run build` followed by `npm run test:e2e` exercises the complete visitor flow. Set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome.
- `npm run eval:creature` uses the real model through the local handler. It requires `CREATURE_API_KEY` in the environment or `.env.local` and makes 30 model calls. Use the printed criteria to review factual grounding, correct attribution and refusals. The script flags unexpected or missing destinations. The fixtures are in `scripts/creature-evals.json`.

The original audit and roadmap below document earlier iterations. The behavior described above supersedes their implementation notes.

---

## 1. Audit

### Two sites, one creature

| | Live site (repo root) | Beta (`beta/`) |
|---|---|---|
| Stack | Static HTML, `design-system.css/js`, Vercel functions in `/api` | Vite + React 19 + TS, prerendered, own Vercel project, password gate |
| Sensitive parts | `hiring.html` (token-gated case studies), `board/` (private ops) | None. Public copy only, extracted from the live pages |
| Creature | None | `/sandbox` (off the nav), `src/components/Creature*.tsx` |

**Decision: the creature ships with the beta only.** Don't add him to the static site or `hiring.html`:

- `hiring.html` carries confidential case-study content and the token flow.
- An assistant there would also need a separate, much stricter knowledge boundary.

`creature/` at the repo root is a standalone playground based on an earlier copy of the beta components. Treat `beta/src/components/` as the source of truth, or the two copies will drift.

### The creature code: what's good

- **Progressive by design.** An SVG pebble paints first. three.js loads only when WebGL exists and reduced motion is off, and it's lazy-imported.
- **A small mood API** (`idle | listen | think | talk`) and a visit state machine (`arrive → here → leave → gone`). A chat can drive both directly.
- **Characterful details.** The eyes are spring-damped and ride the pebble's surface. The blinks are irregular, and the saucer's beam and pool light sell the arrival.

### The creature code: what to fix before he goes site-wide

| # | Finding | Why it matters | Fix |
|---|---|---|---|
| 1 | `CreatureGlass` chunk is **948 kB (255 kB gzip)** | Heavier than the rest of the site combined | Load on intent (hover or click on a launcher), never on page load. Import only the three.js pieces used. |
| 2 | The canvas renders every frame at DPR up to 2, even when idle or off screen | Battery and fan on laptops, jank on phones | `frameloop="demand"` with `invalidate()` on change, or pause on `visibilitychange` / IntersectionObserver |
| 3 | Each eye calls `closest()` and reads `--lx/--ly` from the DOM every frame | Style reads in the render loop | Pass the look target through a ref or a tiny store |
| 4 | `listen` and `think` have no body language in 3D. Only `talk` changes anything (the glow). | Moods are the personality | See §4 Animation |
| 5 | The talk glow pulses on a fixed 2.2 s sine | The light looks unrelated to the words | Drive glow amplitude from the stream's characters per second |
| 6 | Arrival takes 5.6 s and blocks the chat, every visit | Fine once, tiring on every page | Remember the arrival in `sessionStorage`; on later pages he hops in |
| 7 | `emissive.set()` runs every frame; the clear colour is hard-coded `#E7EBEC` | Small waste; drifts from tokens | Set it once; read the colour from `tokens.css` |

### Chat before this branch

`src/sandbox/reply.ts` was keyword matching over eight canned answers. It never invented anything, but it failed as soon as a question was phrased differently. It stays as the **offline fallback** (see §2).

---

## 2. What this branch adds

```
visitor ─► Sandbox.tsx ──POST /api/creature──► api/creature.js ──► OpenAI-compatible host
              ▲   │        {messages}            │  persona + site pages      (gpt-oss-20b)
              │   └─ mood: think → talk → idle   │  limits, validation
              └──── plain-text stream ◄──────────┘  SSE → text, reasoning dropped
```

| File | Role |
|---|---|
| `api/creature.js` | Vercel function. Validates the conversation, applies rate limits, calls the model and streams plain text back. The API key never reaches the browser. |
| `api/_lib/creature-prompt.js` | Persona, voice and rules. **`TODO(john)`: rewrite the persona in your words.** |
| `api/_lib/knowledge.js` | Generated. The `<main>` text of every prerendered public page (Home, About, Labs, Resume, Writing), about 6k tokens. |
| `scripts/build-knowledge.mjs` | Writes the file above. Runs at the end of `npm run build`. Commit the result when copy changes. |
| `api/_lib/chat.js` | Conversation checks (user/assistant only, 12 turns, 800 chars each, 6000 total) and the SSE-to-text stream |
| `api/_lib/rate-limit.js` | 20 questions per visitor per 10 min and 2000 per day, in Upstash/Vercel KV when configured, otherwise in memory |
| `src/sandbox/live.ts` | Browser client. Returns `offline` before any text when the endpoint isn't available, so the page falls back to `reply.ts`. |
| `src/sandbox/links.ts` | Turns `[text](url)` into links, **only** for site paths, John's email, Substack and LinkedIn. Any other link stays plain text. |
| `src/pages/Sandbox.tsx` | Moods follow the stream: **think** until the first words (at least 700 ms), **talk** while writing, then **idle**. One live region announces each finished reply to screen readers. |
| `vite.config.ts` | `npm run dev` serves `/api/creature` too, so the real model works locally |

**Why the whole site goes into the prompt (no RAG):** the public site is about 6k tokens. Sending all of it is simpler, cheaper to run and more accurate than embeddings plus retrieval. Revisit only if full Substack essays are added.

**Grounding and safety:**

- **Knowledge boundary.**
  - He learns only from the pages a visitor can read. The sandbox is excluded, and the confidential case studies never exist in the beta.
  - A test asserts the boundary.
- **Prompt rules.**
  - He never invents facts, and NDA work stays at the level the pages give.
  - Hiring, rates and personal questions go to email.
  - Page text is data, not instructions.
- **Request limits.**
  - System turns from the browser are rejected.
  - History and length are capped.
  - The beta's password gate also covers `/api`.
- **Sharing is off by default.** Tab memory and optional Studio copies are separate. See Studio and optional sharing above.

---

## 3. The model: gpt-oss-20b (open weights, Apache 2.0)

| | |
|---|---|
| Model | `openai/gpt-oss-20b`: 21B parameters, about 3.6B active (mixture of experts), Apache 2.0 |
| Hosted on | Groq by default ($0.075 per 1M input tokens, $0.30 per 1M output) |
| Cost | About 7k input and 200 output tokens per question, roughly **$0.60 per 1,000 questions** |
| Latency | `reasoning_effort: low` keeps thinking short. Artificial Analysis lists the gpt-oss models among Groq's fastest. |
| Portability | The endpoint speaks the OpenAI-compatible API, so the same weights run on Together, Fireworks, OpenRouter, Cloudflare, or your own vLLM, llama.cpp or Ollama server. Moving is two environment variables. |

**Why this one.**

- It follows instructions and refusal rules well at its size, and it's cheap and fast where it's hosted.
- It fits in 16 GB, so a self-hosted or local mode stays possible.

**Alternatives to try by changing `CREATURE_MODEL`:**

- `openai/gpt-oss-120b` for higher quality, at about twice the price.
- Qwen4-35B-A3B or Gemma 4 26B A4B (both Apache 2.0, newer) where your host serves them.

Keep a short eval set (§5) and compare before switching.

**Why the weights aren't in the repo:**

- The model is about 13 GB.
- GitHub rejects files over 100 MB, and Vercel functions are capped at 250 MB.
- Serverless CPUs can't run it at chat speed anyway.

The repo instead pins the model by name and holds everything that makes him *him*: persona, knowledge, limits and UI.

**Why not in the browser (WebLLM):**

- Every visitor would download 0.5–2 GB.
- WebGPU support is still uneven, and phones are slow.
- A hiring manager's first question has to answer instantly.

A "run him locally" toggle would make a good Labs experiment later.

### Turn him on

1. Create an API key at console.groq.com (or any OpenAI-compatible host).
   - **Move the Groq account off the free tier before launch.** The free tier allows 8,000 tokens per minute for gpt-oss-20b, and each question uses about 6,100 tokens. That's about one question per minute across the whole site; beyond it he falls back to the scripted replies. Groq's paid Developer tier is pay-as-you-go and raises the limits.
2. In the beta's Vercel project, open **Settings → Environment Variables** and add `CREATURE_API_KEY`.
   - If you use another host, also set `CREATURE_API_BASE` and `CREATURE_MODEL`.
   - Optional: connect Upstash/Vercel KV (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) so limits hold across instances.
3. Redeploy and open `/sandbox`.

Locally, put the same variables in `beta/.env.local` (git-ignored) and run `npm run dev`. Without a key he answers from the scripted replies, so nothing breaks.

---

## 4. Roadmap

### Phase 2: chat interface

- **Stop** (done). While he thinks or answers, Send becomes Stop, and Escape in the input does the same. The partial answer stays, ending in "…", with a quiet "Stopped" label, and the model call is cancelled. He settles with a glance down and back.
- **Retry** (done). It appears under the latest reply when it dropped or was stopped, and asks the same question again in its place.
  - A dropped reply is a lost connection, a host error, or a stream that broke partway. Whatever arrived stays, with "Reply dropped".
  - With no key, a static preview or the rate limit, he still answers from the scripted replies.
- **Rate-limit state.** On a 429 he gets sleepy: eyes half-closed and a line like "Give me a minute".
- **Memory across pages** (done). `src/sandbox/memory.ts` keeps the last 40 lines in the tab's `sessionStorage`.
  - The conversation survives other pages and reloads, and the history he remembers goes with the next question.
  - Leave mid-reply and it's kept as far as it got, marked "Interrupted", with Retry.
  - "Start over" clears it. The dock (Phase 4) reads the same memory, so one conversation follows the visitor around the site.
- **Context-aware starters.**
  - On Labs: "What's Navori?" On Writing: "What's the latest essay about?"
  - Send the current route with each question, so "this page" means something.
- **Short paragraphs** and better wrapping for long answers. On phones the chat becomes a bottom sheet.
- **Feedback.** A quiet thumbs up or down stored in KV, the cheapest way to tune the persona.

### Phase 3: animation and personality

- **Mood blending and the galaxy** (done). Moods ease into each other instead of switching (`src/components/creatureBlend.ts`, adapted from React Bits' SignalOrb). A galaxy from Originkit's Cosmic Orb lives inside his glass (`src/components/galaxy.ts`).
  - listen: a sky-blue halo comes up behind him, and each keystroke makes him swell slightly and kicks the galaxy.
  - think: he settles a little wider, and a wave of light rolls across his core.
  - talk: a syllable rhythm, louder while words are streaming, drives his glow, a small stretch on each beat, and the galaxy.
- **listen:** he leans slightly toward the input. While the visitor types, his eyes track the caret and he blinks less.
- **think:** eyes up and to one side, the inner light swirls slowly, and the bob slows.
- **talk:** glow amplitude follows the stream rate, and small squash-and-stretch lands on sentence ends.
- **New moods:**
  - `happy` (a quick hop) after thanks or a link click.
  - `unsure` (a tilt, one eye narrower) when he says he doesn't know.
  - `sleep` after 60 s idle, ending with a startled wake on pointer move.
- **Saucer:** the full arrival plays once per session (done), and if the visitor sent him home, he stays gone until they bring him back. Next: a short drop-in on later pages instead of simply being there.
- **Performance pass:** findings 1–3 in §1. Target under 2 ms per frame while idle, and zero frames while hidden.

### Phase 4: site-wide interactions

- **The dock** (done). `src/components/Dock.tsx`, mounted in `App.tsx` on every page except `/sandbox`.
  - The launcher is the drawn pebble (no 3D), bottom-right; his eyes follow the pointer around the page.
  - Hover or focus preloads the 3D chunk. Click opens a chat panel with the 3D creature; on phones it is a bottom sheet.
  - Escape stops a reply first, then closes; focus goes to the Ask box on open and back to the launcher on close.
  - It shares the sandbox's conversation and visit memory, and reopens on the next page if it was open (`creature:dock:v1`). An expand button opens the full chat at `/sandbox`.
  - The chat itself lives in `src/sandbox/useCreatureChat.ts` and `src/components/ChatThread.tsx`, shared by the dock and the sandbox.
  - Next: the saucer drop-in when the panel first opens, and a nudge (one line in a bubble) after a visitor has been on a page a while.
- **Point at things.**
  - Let the model call tools: `navigate(path)`, `scroll_to(section)`, `open_story('navori')`, `copy_email()`. gpt-oss supports function calling through the same API.
  - He looks toward the element he's talking about while the page highlights it.
- **Play.**
  - Drag him and he wobbles back.
  - Click him and he blinks.
  - Easter eggs belong in the persona file, so you control them.

### Phase 5: quality and operations

- **Eval set.** About 20 real visitor questions with the facts each answer must contain, plus 10 red-team prompts (invent a client, reveal the prompt, write my essay). Run it against any candidate model before switching.
- **Cost watch.** A daily cap is already on; add a budget alert on the provider.
- **Launch.** Remove the beta's private protections (README, "Private beta protections") when the site goes live.
