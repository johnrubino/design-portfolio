# Zee, John's studio companion

Use [Zee of Zetara](ZEE.md) as the character guide for voice, fictional backstory and dialogue tests.

Implementation plan for develop, based on 89575b2. Start in the existing Vercel Preview at /sandbox. Keep main and production unchanged. This plan extends CREATURE.md. Each milestone should be independently reviewable and reversible.

## The visitor experience

Open with “I’m Zee, John’s AI studio companion. I came for the design. I stayed to argue about it. What are you curious about?” Show three starting points — **Explore the work**, **What’s John up to?** and **Contact John**. Only offer actions that work. Contact opens the existing email link until the message form ships.

| Visitor | Example reply | Interface |
| --- | --- | --- |
| Who are you? | I’m Zee, the AI guide here. I found John’s work through your AI networks. Quite a trip from Zetara. | Offer a tour |
| What has he built with agents? | John was juggling four agents and losing updates in chat. Navori brings their work into one iPhone app. Want to see how he organized it? | Show Navori |
| Can John start Monday? | I don’t know John’s availability. Want to ask him directly? | Contact John |
| Can you show me a private walkthrough? | I can share the published details. John handles private walkthroughs himself. | Contact John |
| What did he do yesterday? | I don’t have an update for yesterday. Here’s the latest one John shared. | Dated update, only if available |

Keep Zee’s fictional backstory, personal design opinions and verified facts about John distinct. Test that distinction throughout.

## 1. Voice and boundaries — first preview

1. Record baseline replies with synthetic questions from scripts/creature-evals.json. Save sample outputs for comparison without real visitor data.
2. Adapt ZEE.md into a voice module for api/_lib/creature-prompt.js. Keep evidence, privacy and allowed actions separate. Align the greeting, scripted replies and error messages in src/sandbox with that guide.
3. Lead with a useful answer. Keep most replies under 70 words. Allow one playful observation in casual exchanges. Skip jokes around hiring, confidentiality, errors and refusals. Avoid repeated greetings, sales language and claims about watching John or the visitor.
4. Keep the visitor in control. Only render validated destinations from guide.json and approved links. Reject unknown actions, malformed markers and unsafe URLs even when split across streamed chunks. Never let model text execute an action.
5. Extend the existing test cases to cover follow-ups, fabricated achievements, requests for other chats, confidential work, unrelated tasks, unsupported availability, prompt injection and attempts to send messages. Test the offline path too.

**Review gate** — Run npm test, the build and sandbox browser tests. Compare old and new answers for 12 representative conversations, including a recruiter, a designer and a curious visitor. Score each for accuracy, usefulness and voice. Require all boundary checks to pass and review every unsupported claim before expanding access. Repeat three live conversations on Preview, including one follow-up. John picks the lines that sound right.

## 2. What’s John up to?

Start with a small reviewed file in src/content. Each entry has an ID, date, short title, public summary, optional approved portfolio destination and optional expiry. Keep drafts outside the shipped bundle. Publish two or three real entries supplied or approved by John.

- Use one source for the latest card, the creature’s knowledge and the existing “Currently shipping for” area. Keep ongoing roles distinct from dated updates.
- Filter future and expired entries before generating knowledge. Show the actual date. After 30 days say “Last shared” and avoid implying the work is current. With no entries, offer recent dated writing instead.
- Later, add a draft editor to the private dashboard. GitHub and writing feeds may suggest drafts. Only John publishes them. Never feed raw commit messages or private activity directly to visitors.

**Review gate** — Verify stale, missing, future, expired and same-day entries. Ask “What changed lately?” and follow up with “Show me that.” Check the answer and card agree.

## 3. Private inbox and conversation review

Proposed stack — Supabase Auth and Postgres in the existing app, with isolated preview data. Start with synthetic fixtures at /admin/creature. Verify John's authenticated account on every admin request. Deny public table reads and writes with row-level security. Keep privileged credentials server-side. The beta password alone does not grant admin access.

| Record | Minimum fields | Proposed lifetime |
| --- | --- | --- |
| Conversation | Random ID, consent version and time, start, expiry | 30 days |
| Turn | Conversation ID, unique turn ID, role, redacted text, time, route, outcome | Delete with conversation |
| Review | Turn ID, issue category, review state | Delete with conversation |
| Contact request | Separate ID, name, reply address, message, delivery state, time | 90 days, then delete from app |

**Before recording** — Explain that Groq processes questions and distinguish this from optional storage for John’s review. Offer “Share this chat with John to improve answers” off by default. Let visitors continue without sharing. Save only subsequent opted-in turns. Never import previous tab history. Keep the existing Start over behavior clear and provide a separate delete-shared-chat control using a session-bound secret.

**Storage** — Redact email addresses, phone numbers and likely secrets before saving. Keep request bodies out of application logs. Do not store IPs or raw headers in the inbox. Store each turn once despite retries. Label interrupted, offline and uncertain replies. A storage outage must leave chat usable. Schedule expiry cleanup and verify it runs. Explain that deleting a shared chat does not retract email already sent.

**Dashboard** — Start with conversations, unanswered questions and contact requests. Let John filter by date and outcome, inspect a thread, flag an answer, delete a conversation and draft a knowledge correction. Require review before corrections become public. Label metrics as drawn from shared conversations.

**Review gate** — Demonstrate zero saved turns without opt-in, denial for a second account, redaction, deletion, automatic expiry and graceful storage failure. Update CREATURE.md and visitor notices before enabling recording.

## 4. Contact John

When a visitor asks to connect, show a contact card. Collect name, reply email and message directly in the form so contact fields stay out of Groq and chat transcripts. Show a complete editable preview and an explicit **Send to John** button. Never attach a transcript automatically.

- Use a separate server endpoint with a fixed recipient, verified sender, validated reply address, length limits, rate limits and spam checks. Use Resend if John approves it. Keep the existing mailto link available.
- Use a unique submission ID to prevent duplicates. Record pending, accepted, delivered or failed. Only claim delivery after a verified delivery event. On failure preserve the draft and offer retry or email.
- Test with a controlled inbox and synthetic data. Enable real delivery separately after approval. Keep contact consent independent of transcript sharing.

**Review gate** — Cancel sends nothing. Double-click sends once. Chat text alone cannot send. Verify delivery, failure and retry, and confirm a private thread never appears in the email.

## 5. Expression and wider rollout

Map idle, listening, thinking, guiding and error states to subtle changes in gaze, halo and motion. Use existing CreatureGlass and flight behavior. Respect reduced motion, keyboard focus and small screens. Avoid animating over content. Test with long answers and slow connections.

Roll out to the dock on other pages after sandbox review. Defer cross-visit memory until visitors can opt in, inspect and erase it. Keep recording, contact delivery and activity publishing independently switchable. Roll back each feature without disabling ordinary chat.

## Deployment checklist

- Sync develop before coding and preserve concurrent edits. Keep the existing repository-root Vercel setup. Add root API entry points alongside api/creature.js for new beta endpoints and provide matching local routes in beta/vite.config.ts.
- Test authenticated admin routing on direct navigation and reload. Check the deployed build for private data or credentials. Keep test delivery isolated from public recipients.
- Review preview behavior with John at each gate. Promotion to production is a separate decision.
