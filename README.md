# Plainsight

Draw what you see. A teacher watches while you sketch, and speaks your language.

Most people who say they can't draw are drawing what they know, not what is in front of them. This teacher trains your eye. You show it a mug from where you sit, then draw. It compares your paper with your own view, and speaks up while you can still change the line.

Built during the Sarvam Year-End Hackathon, 25 to 29 December 2026, for the "Learn a New Skill" track.

## Try it

https://plainsight-app.vercel.app

You need a pencil, paper, a mug, and a stack of books to rest your phone on. The camera hangs over the table and looks down at your paper. A laptop works too: tilt the screen down until it sees the page.

## How it works

| Job | What does it |
| --- | --- |
| Watching and listening, live | GPT-Live 1.2, over WebRTC |
| Comparing your drawing with your view | Gemma 4 on Sarvam's Token Factory |
| Translating the lesson and coaching | Sarvam Translate |
| Speaking, in 11 languages | Sarvam Bulbul |
| Hearing the learner without GPT-Live | Sarvam Saaras |
| Working out what they want | Sarvam Prism |
| Answering questions | Sarvam 105B |

**Your view is the only answer key.** There is no model drawing to copy. The first photo, taken from your eye level, is what every later look is compared with.

**It stays quiet while you draw.** Your phone notices when your hand pauses, and only then asks for a careful look. If the drawing is going well, it says nothing. If something is off, it names one thing and rings the spot.

**GPT-Live watches. Sarvam looks closely and speaks.** GPT-Live's own audio is switched off. Its words go through Sarvam and are spoken in the learner's language. If the live call drops, Sarvam takes over the whole lesson.

**The app owns the lesson.** Models look, listen and talk. The learner decides when to move on.

## Run it

```bash
npm install
cp .env.example .env.local   # add your keys
npm run dev
```

Without keys you can still follow the lesson on screen. Phones only allow the camera on HTTPS or localhost.

`npm run check` runs lint, types, tests and a production build. It needs no keys: the tests use stand-ins for Sarvam and OpenAI.

## Where things are

- `src/lib/drawing.ts`: the lesson, one short part at a time
- `src/server/sarvam.ts`: every call to Sarvam
- `src/app/api/live/route.ts`, `src/lib/live.ts`: the GPT-Live call
- `src/server/live-prompt.ts`: how the teacher should watch, and when to stay quiet
- `src/lib/lesson.ts`: what happens when, and the three ways to teach it

## Honest status

Day one. The flow is tested against stand-ins for both services. It has not yet been tried with live models or judged on a real drawing.

## Privacy

During a lesson, camera and microphone data go to Sarvam and, in the live version, OpenAI. This app stores none of it.
