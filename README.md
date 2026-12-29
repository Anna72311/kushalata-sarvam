# कुशलता · Kuśalatā

**A voice-first tutor that turns a life event into a skill, a first lesson in your own language, and a chant you can't forget.**

Built for the Sarvam Year-End Hackathon 2026 — Learn a New Skill track.

---

## What this starter does

One page, one prompt, four Sarvam products:

1. You type (or say) what's changing in 2026 — *"I'm moving to Pune in March for a new job."*
2. **Sarvam 105B** picks a skill, explains why, gives a fact, and writes a 3-sentence first lesson.
3. **Sarvam-Translate** puts the lesson into the learner's language.
4. **Bulbul** narrates it.
5. **Saaras** transcribes the learner's reply in "Say it back".

## Sarvam APIs used

| What | API | Endpoint | File |
| --- | --- | --- | --- |
| Skill + lesson + fact | Sarvam 105B (`sarvam-105b`) | `POST /v2/chat/completions` | `lib/sarvam.ts` → `chat()` |
| Translate the lesson | Sarvam-Translate (`sarvam-translate:v1`) | `POST /translate` | `lib/sarvam.ts` → `translate()` |
| Narration | Bulbul (`bulbul:v4-flash`) | `POST /text-to-speech` | `lib/sarvam.ts` → `textToSpeech()` |
| Voice answer | Saaras (`saaras:v4`) | `POST /speech-to-text` | `lib/sarvam.ts` → `speechToText()` |

All four use the `api-subscription-key` header and the `SARVAM_API_KEY` environment variable.

## Run it

```bash
# 1. get the code into your own public repo
git clone <this repo> kushalata && cd kushalata
npm install

# 2. add your key (create one on the Sarvam dashboard / Indus)
cp .env.example .env.local
#   then edit .env.local and paste SARVAM_API_KEY=...

# 3. check the key works (optional, no server needed)
npm run smoke

# 4. start the app
npm run dev
# open http://localhost:3000
```

## Project structure

```
app/
  page.tsx              the one screen (input, language picker, lesson, voice answer)
  api/skill/route.ts    105B → translate → Bulbul, in one call
  api/listen/route.ts   Saaras speech to text
  layout.tsx, globals.css
lib/sarvam.ts           the four API wrappers (copy these into the real app)
scripts/smoke.mjs       key check from the terminal
.env.example            SARVAM_API_KEY placeholder
```

## Hackathon "started" checklist

- [x] Public GitHub repo
- [x] Uses at least one Sarvam product — this starter uses four
- [ ] Commit the first working version today
- [ ] Push, then send the leaderboard update form with the repo link

## Next steps for the full app

- 5-day plan + "Make it a chant" (105B writes rhyming lines → Bulbul reads them over a beat)
- Chant player with a simple WebAudio beat
- `data/facts.json` with ~40 curated facts, so the "Did you know" line is never invented
- Classes near me (demo dataset, sentiment per review)
- Sarvam Vision: parse a course PDF into lesson text

## What's on the site

| Page | What it does |
| --- | --- |
| `/` | Home — one sentence in, a skill, a fact, "while you're there" local skills, and a **Download guidebook (.docx)** button (Sarvam 105B) |
| `/games` | Five interactive games: Listen and pick, Complete the sentence, Match the pairs, Build the sentence, Final challenge |
| `/trends` | Popular skills — tell us your field, get the top 3 skills to learn this year and fresh discoveries in it (Sarvam 105B) |
| `/plan` | Learning plan — give a skill and your schedule, get a five-step roadmap, a calendar of study days and an email reminder (Sarvam 105B; email via Resend, `RESEND_API_KEY`) |
| `/tutor` | Voice tutor — ask a question by voice; Saaras v4 hears it, Sarvam 105B answers, Bulbul v4 Flash speaks it (from the Sarvam cookbook tutor agent) |
| `/chant` | Chant — type a sentence you want to remember and get a short chant you can play (Sarvam 105B + Bulbul) |
| `/tour` | Audio tour — an eight-stop narrated guide to using the site, in English and 10 Indian languages (Mayura + Bulbul) |
| `/dashboard` | Your game scores with an accuracy bar chart and a donut chart of questions tried, plus what to revise next (Sarvam Prism) |

API routes: `/api/skill` (105B recommendation), `/api/guidebook` (105B pocket guidebook as a Word document), `/api/game/*`, `/api/tour` (translate + narrate a stop), `/api/say`, `/api/listen`, `/api/classify`, `/api/dictate`, `/api/document`, `/api/dashboard/next`.

Live: https://kushalata.vercel.app

## Website language

The language picker in the top bar switches the whole interface to any of the 10 Indian languages.
`components/LocaleProvider.tsx` walks the page text and translates each English string with
**Sarvam-Translate** (`POST /api/translate`), then caches it in `localStorage` (`kushalata_tr_<lang>`),
so every string is translated once per browser. Text the models already return in the learner's
language (Indic script) is left untouched.
