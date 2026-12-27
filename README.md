# Pencil and Brush

**Anyone can begin.**

Pencil and Brush is an app for anyone who wants to pick up sketching. You progressively learn the techniques through real practice: as you sketch on paper, an agent built with Sarvam's models sees your page, listens and talks with you, guiding you live, step by step, in your own language.

The agent is designed to be full duplex: seeing, listening and speaking at the same time. [What works today](#what-works-today) says how far we are.

**Try it: https://pencil-and-brush.vercel.app**

![Four screens: the welcome page with a spiral shell, the home page with the path of four drawings, the first step of the pear, and the app speaking about someone's drawing of an eye](docs/screens.png)

Built for the Sarvam Year-End Hackathon, 25 to 29 December 2026, in the "Learn a New Skill" track.

## The idea

For many people, learning art felt overwhelming, and without the right guidance, sketching seemed unapproachable and discouraging. With agents, we want to make that first step easier, because sketching, like any other skill, should feel approachable with the right support.

Books and videos show the steps, but they can't see your page, so they can't tell you which line to look at again.

Pencil and Brush can. Rest your phone above your paper and draw a few lines at a time. It sees what you drew and points to what to look at again, while you can still change it. Your hands are busy, so you just talk. Ask something in the middle of its sentence and it stops to listen.

The longer version is in [docs/intent.md](docs/intent.md).

## How it goes

1. Pick your language.
2. Pick a drawing. There are four on the path: a pear, a feather, a spiral shell and an eye. Each adds one new thing, and you can start anywhere. [Why this order](docs/path.md).
3. Use the back camera above your paper, or choose **Front camera** and stand the phone across the table facing you. Any angle and any table will do, as long as the whole drawing is in view.
4. The drawing you follow fills the screen. When a step begins, its new lines draw themselves, so you can see how they go. Tap **Again** to watch that once more. Your paper stays live in a small picture, which you can tap to make bigger.
5. When your hand rests, it takes a look. If something is missing or off, it says one thing about it, and that part draws itself again on the drawing, in orange.
6. Say "next", "go back", "say that again", "is this right?", or ask anything. The lesson only moves when you say so.

There is no score. When you finish, you see your drawing next to the picture you followed, what it was for, and what comes next on the path.

## What Sarvam does

All of it runs on Sarvam. Each product has one job.

| Product | What it does |
| --- | --- |
| **Token Factory** (Gemma 4) | Looks at your paper next to the picture of the current step, and finds the one thing worth another look |
| **Saaras** | Hears you, also while the app is speaking |
| **Prism** | Works out what you want: next, again, a look, an answer, or nothing because you were talking to someone else |
| **Sarvam 105B** | Answers your questions about the drawing in one or two short sentences |
| **Sarvam Translate** | Puts every step and answer into your language |
| **Bulbul** | Speaks it |

Every call is in [`src/server/sarvam.ts`](src/server/sarvam.ts).

**Languages.** You choose one before your first drawing and can change it between drawings: Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu.

## What makes it work

- **The steps never change.** They follow the order real drawing lessons use, so everyone gets the same ones. Models look, listen and speak. They never invent a step, and none of them can move you on to the next. Only you do that.
- **You can talk over it.** The microphone stays on while it speaks. When you start talking, it stops. If you weren't talking to it, it picks up where it left off. If it hears its own voice, it ignores it.
- **It knows when to be quiet.** Drawing needs quiet, so it looks only when your hand pauses or when you ask.
- **The drawing comes first.** The step you are drawing has the screen, with what to do and what was said beside it. The camera is there for the app, so it stays small.
- **It shows you, on the drawing.** When it talks about a part, that part draws itself again. It never draws on your paper.
- **It never marks you.** It says what it sees on the page and where to look again.

## What works today

27 December.

| | |
| --- | --- |
| Works on the live site | All six Sarvam products, four drawings on one path, and a live picture of your paper. It speaks all 11 languages, and moves between English and Hindi when you do |
| Works, tested with recordings | Interrupting it in Hindi, with a question and with "next step" |
| Works, tested with computer voices | Live talking in all 11 languages, on an earlier drawing: a question, cutting in, "is this right?" and "next". Answers start about 0.7 seconds after you stop speaking. [What we measured](docs/lesson-trials.md) |
| Works, tested with pretend pages | Following all 23 steps of the four drawings: it accepted 45 of 46 finished steps and noticed 44 of 46 that weren't drawn yet. [How we checked](docs/path.md#what-the-camera-can-and-cant-see) |
| Works, tested with a real pencil | One whole Pear on paper, with a phone as the camera, 20 minutes. It heard everything, but moved on too early twice and left some questions unanswered. Both are changed since, and not drawn again yet |
| Not tested yet | The feather, the shell and the eye with a real pencil and paper |
| Built, not connected yet | GPT-Live as a second pair of eyes that watches without pausing |
| Next | More drawings, brush lessons, drawing from your own picture |

## Run it yourself

You need Node.js 22 or newer and a [Sarvam API key](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/rishi222k/pencil-and-brush.git
cd pencil-and-brush
npm install
cp .env.example .env.local   # then paste your key after SARVAM_API_KEY=
npm run dev
```

Open http://localhost:3000 and allow the camera and microphone. A laptop works: tilt the screen down until it sees your paper. To use a phone, open the live site or deploy your own copy, because phones allow the camera only on secure pages.

`OPENAI_API_KEY` is optional and adds GPT-Live. With no keys at all, you can still follow every step on screen.

`npm run live` runs the app with live talking: it keeps looking at your page while you draw, and you can talk to it at any time.

To time a live reply, open http://localhost:3000/?speed and ask a drawing question. The browser console shows when the app detected the pause, heard the question, understood it and queued the first audio. Check the actual speaker delay and echo on a phone too.

`npm run check` runs lint, types, tests and a production build. It needs no keys. One of the tests draws a whole fish, from first line to last, with a slip, a question and a lost connection. The fish is an earlier drawing that we keep only for testing, in `lab/book`. `npm run lab` is a longer check: 144 pretend drawings, and 41 deliberate mistakes in our own code that the tests must notice.

## Find your way around

| Path | What's there |
| --- | --- |
| `src/lib/lesson.ts` | What happens when, from the first line to the last |
| `src/components/lesson-screen.tsx` | The screen you draw with: the drawing, what to do, and what was said |
| `src/components/guide.tsx` | The drawing you follow, with the lines that draw themselves |
| `src/components/notch.tsx` | The live picture of your paper |
| `src/lib/lessons.ts` | Every drawing, and what is said at each step |
| `src/live/says.ts` | Every sentence of help, written by hand in English and Hindi |
| `src/lib/voice.ts` | Speaking and listening at the same time |
| `src/lib/path.ts` | Where each drawing sits on the path, and what is said about it at the end |
| `src/lib/progress.ts` | What you have drawn, and on which days |
| `src/server/sarvam.ts` | Every call to Sarvam |
| `src/lib/live.ts` | The optional GPT-Live call |
| `src/live/decide.ts` | The one place that decides when to speak, stop or stay quiet |
| `src/live/eyes.ts` | Following lines on paper, on the device, for drawings whose lines are traced. The four on the path are watched through photos instead |
| `src/server/talk.ts` | The live line to Sarvam |
| `src/server/spend.ts` | Stops GPT-Live before it goes over its spending limit, in total and in one day |
| `src/server/http.ts`, `pass.ts` | Prithvi's pass for each visitor, and limits on what a visitor, a network and the whole app may spend |
| `public/voices/` | The steps and the general lines, recorded with Sarvam, so they need no connection. `npm run voices` records them again |
| `public/lessons/` | The step pictures, drawn by the `scripts/draw_*.py` files |
| `public/guides/` | How the lines of each step run, for the drawing that draws itself. Made by `scripts/guides.py` |
| `docs/path.md` | The four levels, why they come in this order, and how to add a drawing |

Next.js, React, Tailwind and shadcn/ui, on Vercel.

## Where the drawings come from

All four are our own drawings, and nothing in them is traced or copied. Their steps roughly follow the order that drawing lessons share, such as Arthur Guptill's *Sketching and Rendering in Pencil* (1922): light shapes, the outline, one even grey for the shadow side, soft layers, then the darkest darks. The words are ours. [docs/path.md](docs/path.md) names every lesson we learnt from.

The first version of the app used drawings from E. G. Lutz, [*What to Draw and How to Draw It*](https://www.gutenberg.org/ebooks/74518) (1913), from Project Gutenberg, which is out of copyright in the US and in India. They are no longer in the app. Our tests still use them.

## Privacy

While you draw, camera pictures and your voice go to Sarvam, and to OpenAI if GPT-Live is on. This app stores none of it. When you run it yourself, you can add `?record` to the address to keep a drawing session on your own computer, in `lab/out/trial`. Your finished drawings stay in your own browser.

## Team

**2B**, like the pencil: [Rishi Raghu](https://github.com/rishi222k) and [Prithvi Raghu](https://github.com/Prithvi8706).

Prithvi built the pass and the spending limits that keep our credits safe, the voice that starts before the whole sentence is ready, and the way GPT-Live watches and decides in the step-by-step lessons. The limits on live talking extend that work.
