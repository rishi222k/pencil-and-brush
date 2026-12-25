# Crease

Learn origami with a teacher who watches your hands and speaks your language.

You fold. The camera follows along, and a voice speaks up when a corner drifts, answers when you ask, and moves on when the fold is right. You never have to touch the screen.

Built during the Sarvam Year-End Hackathon, 25 to 29 December 2026, for the "Learn a New Skill" track.

## Try it

https://crease-pied.vercel.app

## How it works

Rest your phone on a stack of books so its camera hangs over the table, and put a square of paper underneath. On a laptop, tilt the screen down or hold the paper up.

| Job | What does it |
| --- | --- |
| Watching and listening, live | GPT-Live 1.2, over WebRTC |
| Deciding if a fold is right | Clef on Sarvam's Token Factory |
| Translating the lesson and coaching | Sarvam Translate |
| Speaking, in 11 languages | Sarvam Bulbul |
| Hearing the learner without GPT-Live | Sarvam Saaras |
| Working out what they meant | Sarvam Prism |
| Answering questions about a fold | Sarvam 105B |

**GPT-Live is the eyes and ears. Sarvam is the judge and the voice.** GPT-Live's own audio is switched off. Its words go through Sarvam and are spoken in the learner's language. If the live call drops, Sarvam takes over the whole lesson.

**Checking needs no training photos.** The app knows origami as geometry (`src/lib/origami.ts`). It draws the right result and the usual mistakes, then asks Clef which drawing the photo matches.

**The app owns the lesson.** Models look, listen and talk. Only the app moves to the next step.

## Run it

```bash
npm install
cp .env.example .env.local   # add your keys
npm run dev
```

Without keys you can still follow the folds on screen. Phones only allow the camera on HTTPS or localhost.

`npm run check` runs lint, types, tests and a production build. It needs no keys: the tests use stand-ins for Sarvam and OpenAI.

## Where things are

- `src/server/sarvam.ts`: every call to Sarvam
- `src/app/api/live/route.ts`, `src/lib/live.ts`: the GPT-Live call
- `src/lib/lesson.ts`: the lesson, and the three ways to teach it
- `src/lib/origami.ts`: folding geometry and the dog

## Honest status

Day one. The flow is tested against stand-ins for both services. It has not yet been tried with live models or judged on real paper.

## Privacy

During a lesson, camera and microphone data go to Sarvam and, in the live version, OpenAI. This app stores none of it.
