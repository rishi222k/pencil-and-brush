# Pencil and Brush

**Anyone can begin.**

Learn to sketch with a pencil, paper and a phone on a stand. Pencil and Brush uses Sarvam's models to look at the drawing in front of you and talk you through the next step in your language.

The app can check your page while it speaks. Interrupt it to ask a question or ask it to look again. [What works today](#what-works-today) explains what we have tested.

[Open the public app](https://pencil-and-brush.vercel.app) · [How it works](#how-the-live-lesson-works) · [Demo and submission guide](docs/submission.md)

This guide describes the four-drawing build. If the public app still shows the Fish, it is serving an earlier release. Run this branch locally to try the new path.

![Four screens: the welcome page with a spiral shell, the home page with the path of four drawings, the first step of the pear, and the app speaking about someone's drawing of an eye](docs/screens.png)

Built for the Sarvam Year-End Hackathon, 25 to 29 December 2026, in the "Learn a New Skill" track.

## The idea

Books and videos show the steps, but they can't see your page, so they can't tell you which line to look at again.

Pencil and Brush can. Rest your phone above your paper and draw a few lines at a time. It sees what you drew and points to what to look at again, while you can still change it. Your hands are busy, so you just talk. Ask something in the middle of its sentence and it stops to listen.

The longer version is in [docs/intent.md](docs/intent.md).

## How it goes

1. Choose **Start**, then pick a drawing. Pear teaches light and shadow, Feather teaches quick strokes, Shell teaches round forms and Eye brings them together. All four are open from the beginning. [Why this order](docs/path.md).
2. Pick your language and camera. Point the back camera down at the paper, or stand the phone across the table with the front camera facing you. Keep the whole sheet in view, then tap **Begin**.
3. Follow the picture. New outlines are orange and older lines are pale. The small camera window shows what the app sees.
4. Draw at your own pace. The app checks when your hand pauses, occasionally during longer stretches and when you ask. It waits for two agreeing automatic checks before advancing or suggesting a correction.
5. Try “Is this right?”, “Say that again” or “Where should the shadow go?” You can interrupt an answer. **Next** always lets you move on.

There is no score. When you finish, you see your drawing next to the picture you followed, what it was for, and what comes next on the path.

## What Sarvam does

The four live lessons use six Sarvam products.

| Product | What it does |
| --- | --- |
| **Token Factory** (Gemma 4) | Looks at your paper next to the picture of the current step, and finds the one thing worth another look |
| **Saaras** | Hears you, also while the app is speaking |
| **Prism** | Works out what you want: next, again, a look, an answer, or nothing because you were talking to someone else |
| **Sarvam 105B** | Answers your questions about the drawing in one or two short sentences |
| **Sarvam Translate** | Translates prepared lines when a recording is missing. Live answers are generated in your language |
| **Bulbul** | Speaks it |

**Languages.** Choose Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu in setup. During an English or Hindi conversation, try “Speak Hindi” or “Speak English” to switch without restarting the step. English, Hindi and Tamil have prerecorded instructions.

## How the live lesson works

```mermaid
flowchart TD
    P["Paper and pencil"] --> C["Camera and motion detection in the browser"]
    C -->|Selected still and step picture| V["Server /api/check · Gemma on Token Factory"]
    V -->|Visible parts and location| D["Lesson decisions in the browser"]
    M["Microphone and local speech detection"] -->|Interrupt immediately| D
    M -->|Speech over WebSocket| T["Live talk server · Saaras and Prism"]
    T -->|Words and intent| D
    D -->|Question and context| A["Sarvam 105B and Bulbul"]
    A -->|Streamed speech via talk server| S["Speaker and captions"]
    D -->|Fixed step or hint| R["Prepared lines or /api/say"]
    R --> S
    D -->|Finish| L["Completion dates on this device"]
```

[Room](src/lib/room.ts) selects the live lesson when a talk server is available. [Beside](src/live/beside.ts) connects the camera, sound and network to [Session](src/live/session.ts). [The decision rules](src/live/decide.ts) choose when to wait, help or advance. A camera reply can affect only the active request on the current step. If the voice connection drops, the app retries and keeps the step and buttons available.

The server holds the API keys. [HTTP routes](src/server/http.ts) and the [talk relay](src/server/talk.ts) apply limits. The in-memory limits on a deployed instance do not provide a shared budget across instances.

## What makes it work

- **The steps never change.** They follow the order real drawing lessons use, so everyone gets the same ones. Models look, listen and speak. They never invent a step, and only the app moves on to the next.
- **You can talk over it.** The microphone stays on while it speaks. When you start talking, it stops. If you weren't talking to it, it picks up where it left off. The browser filters likely speaker echo.
- **It knows when to be quiet.** It compares individual parts of a step and waits for a quiet moment before offering a hint.
- **It lives in the notch.** The step you are drawing has the screen. The camera stays small at the top, and opens only when there is something to see or say.
- **It never marks you.** It says what it sees on the page and where to look again.

## What works today

Evidence as of 27 December 2026. The results below come from different kinds of tests.

| Evidence | What it establishes |
| --- | --- |
| [Automated lesson runs](tests/lesson-run.test.ts) | All 23 steps across the four drawings can finish with simulated services. Tests also cover interrupted connections, denied permissions, repeated commands, English and Hindi switching, and restarting. |
| [Real vision model with simulated pages](docs/path.md#what-the-camera-can-and-cant-see) | Across two page angles the model accepted 44 of 46 finished steps, noticed 43 of 46 undrawn steps and caught 20 of 22 omissions. Fine lines and the last layer of shading can fool it. |
| [Earlier voice trials](docs/lesson-trials.md) | Computer voices exercised 11 languages on an earlier drawing. The median wait to queue a reply was about 0.7 seconds. Speaker delay and room echo need a phone test. |
| Still to verify | The four drawings on real paper, feedback in different lighting, fluent language review and a beginner finishing unaided. |

The optional GPT-Live watcher is inactive for all four drawings.

## Run it yourself

Use Node.js 24 as in CI. To try the live conversation, get a [Sarvam API key](https://dashboard.sarvam.ai). Live requests use credits.

If the four drawings are still under review, switch to `dev` after entering the folder and before installing dependencies.

```bash
git clone https://github.com/rishi222k/pencil-and-brush.git
cd pencil-and-brush
# git switch dev    # for the four-drawing build before release
npm ci
```

For live conversation, copy `.env.example` to `.env.local` and fill in `SARVAM_API_KEY` there. Keep that file private.

- **Live conversation on this computer** — run `npm run live`, open [localhost:3000](http://localhost:3000) and allow the camera and microphone. The local talk relay uses the next port. A phone needs a live-enabled HTTPS deployment because the local relay listens on this computer only.
- **Follow the pictures without a key** — run `npm run dev`. With no talk relay the app uses its step-by-step path. A keyless preview cannot exercise the live conversation.
- **Test a live lesson** — open [localhost:3000/?speed](http://localhost:3000/?speed) with the live server running. Finish, open **Live test results** and download the JSON. See [the phone test and report guide](docs/lesson-trials.md).
- **Check the code** — `npm run check` runs lint, TypeScript, tests and a production build without provider credentials. Run `npm test -- tests/lesson-run.test.ts` for just the four-lesson simulation. Older Fish tests remain as regression coverage.

## Find your way around

| Path | What's there |
| --- | --- |
| `src/lib/lesson.ts` | The step-by-step path without a live talk relay |
| `src/components/notch.tsx` | The live camera window in the notch |
| `src/lib/lessons.ts` | Every drawing, and what is said at each step |
| `src/live/says.ts` | Every sentence of help, written by hand in English and Hindi |
| `src/live/wire.ts`, `src/live/ears.ts` | Live speech connection, reconnection and local voice detection |
| `src/lib/path.ts` | Where each drawing sits on the path, and what is said about it at the end |
| `src/lib/progress.ts` | What you have drawn, and on which days |
| `src/server/sarvam.ts` | Page comparison, translation and speech requests over HTTP |
| `src/lib/live.ts` | The optional GPT-Live call |
| `src/live/decide.ts` | The one place that decides when to speak, stop or stay quiet |
| `src/live/eyes.ts` | Following lines on paper, on the device, for drawings whose lines are traced. The four on the path are watched through photos instead |
| `src/server/talk.ts` | The live line to Sarvam |
| `src/server/spend.ts` | Stops GPT-Live before it goes over its spending limit, in total and in one day |
| `src/server/http.ts`, `pass.ts` | Prithvi's pass for each visitor, and limits on what a visitor, a network and the whole app may spend |
| `public/voices/` | Prepared instructions fetched as audio files without a new synthesis call |
| `public/lessons/` | The step pictures, drawn by the `scripts/draw_*.py` files |
| `docs/path.md` | The four levels, why they come in this order, and how to add a drawing |

Next.js, React, Tailwind and shadcn/ui, on Vercel.

## Where the drawings come from

All four are our own drawings, and nothing in them is traced or copied. Their steps roughly follow the order that drawing lessons share, such as Arthur Guptill's *Sketching and Rendering in Pencil* (1922): light shapes, the outline, one even grey for the shadow side, soft layers, then the darkest darks. The words are ours. [docs/path.md](docs/path.md) names every lesson we learnt from.

The first version of the app used drawings from E. G. Lutz, [*What to Draw and How to Draw It*](https://www.gutenberg.org/ebooks/74518) (1913), from Project Gutenberg, which is out of copyright in the US and in India. They are no longer in the app. Our tests still use them.

## Privacy

During a live lesson the server sends selected images and speech to Sarvam. The app shows the final photo in memory. It saves completed drawing IDs and dates in this browser. The optional `?speed` download contains measurements and lesson settings only. It excludes images, audio, transcripts, device labels and credentials.

The separate local development option `?record` saves media and session notes to `lab/out/trial`. Use it only with permission from everyone involved. Keep recordings out of Git.

## Team

**2B**, like the pencil: [Rishi Raghu](https://github.com/rishi222k) and [Prithvi Raghu](https://github.com/Prithvi8706).

Prithvi built the pass and the spending limits that keep our credits safe, the voice that starts before the whole sentence is ready, and the way GPT-Live watches and decides in the step-by-step lessons. The limits on live talking extend that work.
