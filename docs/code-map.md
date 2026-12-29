# Find your way around the code

| Path | What's there |
| --- | --- |
| `src/components/first-time.tsx` | The three screens of a first visit. Its hellos are in `src/lib/hello.ts`, recorded with Bulbul by `lab/hello.ts` |
| `src/lib/letters.ts` | Writes any of the ten Indian languages in English letters, on the device. That is how the words appear at first, and one tap brings back the language's own script |
| `src/lib/lesson.ts` | The step-by-step lesson, for when live talking isn't available |
| `src/lib/moment.ts` | What the drawing screen shows, and when. The only place that decides it ([explained here](drawing-screen.md)) |
| `src/components/lesson-screen.tsx` | The screen you draw with: the drawing, your paper, what to do, and what was said |
| `src/components/guide.tsx` | The drawing you follow, with the lines that draw themselves |
| `src/components/glow.tsx` | The soft light, drawn in dots, that shows whose voice it is, and how loud |
| `src/components/logo.tsx` | The logo: two voices, yours and the app's, one facing the other. The app icons and the picture you share use the same shape |
| `src/components/rows.tsx` | The parts every screen is built from: the bar at the top, rows in a white card, and the small pills |
| `src/lib/lessons.ts` | Every drawing, and what is said at each step |
| `src/live/after.ts` | What can be said about a finished drawing, and how our code picks from it |
| `src/lib/pencils.ts` | The pencils someone can have, and which one a step's tip should name |
| `src/live/says.ts` | Every sentence of help, written by hand in English and Hindi, the way friends talk |
| `src/server/lines/` | The same sentences in nine more languages, written by Sarvam 105B in that tone (`lab/lines.ts`) and read again by a second model (`lab/lines-check.ts`) |
| `src/lib/tips/` | The pencil tips in those nine languages, written and read the same way. A page loads only the file for its own language |
| `src/live/wire.ts`, `src/live/ears.ts` | Live speech connection, reconnection and local voice detection |
| `src/lib/path.ts` | What comes next, said at the end of a drawing |
| `src/lib/progress.ts` | What you have drawn and when, what to offer next, and your pencils |
| `src/server/sarvam.ts` | Page comparison, translation and speech requests over HTTP |
| `src/live/decide.ts` | The one place that decides when to speak, stop or stay quiet |
| `src/live/eyes.ts` | Following lines on paper, on the device, for drawings whose lines are traced. The ones in the app are watched through photos instead |
| `src/server/talk.ts` | The live line to Sarvam |
| `src/server/http.ts`, `pass.ts` | Prithvi's pass for each visitor, and limits on what a visitor, a network and the whole app may spend |
| `public/voices/` | Prepared instructions in all 11 languages, fetched as audio files without a new synthesis call. English, Hindi and Tamil also have the lines about a finished drawing |
| `public/lessons/` | The step pictures, drawn by the `scripts/draw_*.py` files |
| `public/guides/` | How the lines of each step run, for the drawing that draws itself. Made by `scripts/guides.py` |
| `docs/path.md` | The catalog, why the drawings come in this order, and how to add a drawing |
| `src/components/share.tsx`, `src/lib/poster.ts` | The finished drawing as a picture to save or share, made on the device. Sarvam hears its caption only if you say it out loud |

Next.js, React, Tailwind and shadcn/ui, on Vercel.
