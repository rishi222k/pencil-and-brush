# Pencil and Brush

**Anyone can begin.** Learn to draw, clearly shown step by step, with a teacher that watches your paper and speaks your language.

In 1921 E. G. Lutz put a promise on the title page of *Drawing Made Easy*: "The way to begin and finish your sketches, clearly shown step by step." Books like that took anyone from a few plain lines to a finished picture. The one thing a book can't do is look at your page. This app does.

Pencil lessons work today. Brush lessons come next, built the same way: one press of the brush makes a petal, and a few petals make a flower.

Pick a drawing. Each step adds a few lines to the last, and the teacher looks at your paper before you move on. If something is off, it says so while you can still change the line. Finish three drawings and the next level opens.

Built during the Sarvam Year-End Hackathon, 25 to 29 December 2026, for the "Learn a New Skill" track.

## Try it

https://pencil-and-brush.vercel.app

You need a pencil, paper, and a stack of books to rest your phone on. The camera hangs over the table and looks down at your paper. A laptop works too: tilt the screen down until it sees the page.

## How it works

| Job | What does it |
| --- | --- |
| Watching and listening, live | GPT-Live 1.2, over WebRTC |
| Comparing your paper with the current step | Gemma 4 on Sarvam's Token Factory |
| Translating the lesson and coaching | Sarvam Translate |
| Speaking, in 11 languages | Sarvam Bulbul |
| Hearing the learner without GPT-Live | Sarvam Saaras |
| Working out what they want | Sarvam Prism |
| Answering questions | Sarvam 105B |

**The steps are fixed.** They come from a real drawing book, so everyone gets the same lesson. Models never invent a step. They only compare your paper with the picture of the step you are on.

**You grow like a puzzle player.** Every drawing has a rating, and so do you. The next one is always a small stretch. Finishing never costs points, and a clean first try earns the most.

**Unfinished drawings show only their first lines.** You find out what they become by drawing them.

**You can also draw from life.** Put a mug on your table and show the phone what you see. That view becomes the thing to match.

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

- `src/lib/lessons.ts`: every drawing and what the teacher says at each step
- `public/lessons/`, `scripts/cut_lessons.py`: the step pictures, and how they were cut from the book
- `src/lib/progress.ts`: ratings, levels and streaks
- `src/server/sarvam.ts`: every call to Sarvam
- `src/app/api/live/route.ts`, `src/lib/live.ts`: the GPT-Live call
- `src/server/live-prompt.ts`: how the teacher should watch, and when to stay quiet
- `src/lib/lesson.ts`: what happens when, and the three ways to teach it

## Honest status

Day one. All six Sarvam products run on the live site: a lesson in Hindi works from the first instruction to the check and on to the next step, and the voice works in all 11 languages. That was tested with pictures of drawings, not yet with a real pencil, paper and phone. GPT-Live is built but not connected yet, so Sarvam teaches the whole lesson for now. The first spoken instruction takes several seconds, which is next to fix.

## Where the drawings come from

E. G. Lutz, [What to Draw and How to Draw It](https://www.gutenberg.org/ebooks/74518) (1913), from Project Gutenberg. The book is out of copyright in the US and in India. We cleaned up the plates, split them into steps, and wrote our own words for each one.

## Privacy

During a lesson, camera and microphone data go to Sarvam and, in the live version, OpenAI. This app stores none of it. Your rating and finished drawings are remembered only in your own browser.
