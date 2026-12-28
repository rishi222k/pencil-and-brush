# Pencil and Brush

**Anyone can begin.** A multimodal, full-duplex drawing companion, built entirely on Sarvam.

![A hand draws a shell on paper. A phone on a stand lies flat above the page and shows the same drawing](docs/idea.png)

Pick up a pencil and draw on real paper. Pencil and Brush leans in, sees the page, hears you and talks you through it, step by step, in 11 languages.

- **It sees.** The camera follows your hand, and each time it rests, a vision model looks at the page.
- **It listens.** The microphone stays open, also while the app is speaking. Talk over it and it stops.
- **It speaks.** A few words at the right moment, in your language, and otherwise it leaves you to draw.

All three run at once, and every model behind them runs on Sarvam. [What works today](#what-works-today) says how far we have tested it.

**Try it: https://pencil-and-brush.vercel.app** · [How it works](#how-the-live-lesson-works)

![Three screens: the home page with every drawing by category, a step of the pear on a phone in Hindi, shown in English letters, and the shell on a wide screen. What to draw now is in blue, what is on the paper already is in grey, and a soft glow shows that the app is talking](docs/screens.png)

Built for the Sarvam Year-End Hackathon, 25 to 29 December 2026, in the "Learn a New Skill" track.

## The idea

For many people, learning art felt overwhelming, and without the right guidance, sketching seemed unapproachable and discouraging. With agents, we want to make that first step easier, because sketching, like any other skill, should feel approachable with the right support.

Books and videos show the steps, but they can't see your page, so they can't tell you which line to look at again.

Pencil and Brush can. Put your phone on a stand above your paper, or lean your laptop screen towards it, and draw a few lines at a time. It sees what you drew and points to what to look at again, while you can still change it. Your hands are busy, so you just talk. Ask something in the middle of its sentence and it stops to listen.

The longer version is in [docs/intent.md](docs/intent.md).

## How it goes

The first visit opens with three short screens: what it does, a hello out loud in any of the 11 languages, and how it sees your page. Then you are on the page with every drawing, and you choose. On a phone the three screens are a sheet you can swipe away. **How it works**, under the catalog, opens them again.

1. Pick any drawing. They are all on one page, by category, and each says if it is easy, medium or hard. **Shading 101** is six short warm-ups: lines, solid shapes and perspective, all with lines only, then shades, a box and a ball. **People** is heads from three angles, a hand and a dancing body. **Figures** are a pear, a feather, a shell and an eye. You can start anywhere. [Why this order](docs/path.md).
2. Pick your language and camera, and tick the pencils you have, so the tips are about those. One HB is enough. Other languages show in English letters at first, like "halke haath se", and one tap brings back their own script.
3. Use the back camera above your paper, or choose **Front camera** and stand the phone across the table facing you. Any angle and any table will do, as long as the whole drawing is in view.
4. The drawing you follow is the main thing on the screen. What to draw now is in blue and draws itself again and again, so you can see how it goes. Your paper stays live in a small picture. When you ask how it looks, your paper comes to the front. If something could change, that part of the drawing comes closer. A soft glow shows who is talking: warm for you, blue for the app. [The drawing screen](docs/drawing-screen.md) explains what shows when.
5. When your hand rests, it takes a look. If two looks agree that something is missing or off, it says one thing about it, and that part of the drawing comes closer and draws itself again. It brings up at most two things a step by itself, and tells you when one got better.
6. Say "next", "go back", "say that again", "is this right?", or ask anything. When a step is done and your hand has come to rest, it goes on by itself.

Ask "How am I doing?" for a fresh look at any time. Even when every part is there, it can point out what works, or suggest one change, such as softening a hard edge in the shading.

When you finish, you see your drawing next to the picture you followed, with what works in yours, what to work on, and what could come next. If it can tell, it also gives a rough guess at how close the two are. That is one photo's opinion, not a mark. **Stop** keeps it quiet, and **Replay** says it again.

## What Sarvam does

Everything the app sees, hears, understands and says goes through Sarvam. There is no other AI service in it, and one key runs it all. The live lessons use six Sarvam products.

| Product | What it does |
| --- | --- |
| **Token Factory** (Gemma 4, an open model that Sarvam hosts) | Looks at your paper next to the picture of the current step, and finds the one thing worth another look |
| **Saaras** | Hears you, also while the app is speaking |
| **Prism** | Works out what you want: next, again, a look, an answer, or nothing because you were talking to someone else |
| **Sarvam 105B** | Answers your questions about the drawing in one or two short sentences |
| **Sarvam Translate** (Mayura) | Puts anything we have not written yet into your language, in its everyday spoken style. Live answers are generated in your language |
| **Bulbul** | Speaks it |

**Languages.** Choose Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu in setup. During an English or Hindi conversation, try “Speak Hindi” or “Speak English” to switch without restarting the step. All 11 languages have prerecorded instructions.

## How the live lesson works

```mermaid
flowchart TD
    P["Paper and pencil"] --> C["Motion and settled page changes in the browser"]
    C -->|New marks or erasures| D
    C -->|Selected still and step picture| V["Server /api/check · Gemma on Token Factory"]
    V -->|Which parts are there| D["Lesson decisions in the browser"]
    M["Microphone and local speech detection"] -->|Interrupt immediately| D
    M -->|Speech over WebSocket| T["Live talk server · Saaras and Prism"]
    T -->|Possible visual question| C
    T -->|Words and intent| D
    D -->|Question and context| A["Sarvam 105B and Bulbul"]
    A -->|Streamed speech via talk server| S["Speaker and captions"]
    D -->|Fixed step or hint| R["Prepared lines or /api/say"]
    R --> S
    D -->|Finish| L["Completion dates on this device"]
```

[Room](src/lib/room.ts) selects the live lesson when a talk server is available. [Beside](src/live/beside.ts) connects the camera, sound and network to [Session](src/live/session.ts). [The decision rules](src/live/decide.ts) choose when to wait and when to help. The lesson can advance after a confirmed step and a pause. A tentative speech cue alone can never move it on. A camera reply can affect only the active request on the current step. If the voice connection drops, the app retries and keeps the step and buttons available.

The [guide to continuous help](docs/continuous-coach.md) explains how the phone tracks strokes, how a partial transcript can start a silent comparison and how to replay the timing experiment. The microphone can interrupt speech while a camera request is running.

The server holds the API key. [HTTP routes](src/server/http.ts) and the [talk relay](src/server/talk.ts) apply limits. The in-memory limits on a deployed instance do not provide a shared budget across instances.

## What makes it work

- **The steps never change.** They follow the order real drawing lessons use, so everyone gets the same ones. Models look, listen and speak. They never invent a step, and none of them can move you on by itself. Our own code does that, once two looks agree that the step is there, and you can always go on or back yourself.
- **You can talk over it.** The microphone stays on while it speaks. When you start talking, it stops. If you weren't talking to it, it picks up where it left off. It ignores its own voice coming back from the speaker.
- **It knows when to be quiet.** Drawing needs quiet, so it looks when your hand rests or when you ask, and two looks have to agree before it says anything by itself.
- **The drawing comes first.** The step you are drawing has the screen, with what to do and what was said beside it. Your page stays small beside it, and comes to the front when the app looks at it.
- **It shows you, on the drawing.** When it talks about a part, that part draws itself again. It never draws on your paper.
- **It never marks you.** It says what it sees on the page and where to look again. At the end it says what works before what to try, and only about the drawing, never about you. We wrote each of those sentences. The model only says which of them are true.

## What works today

Evidence as of 27 December 2026. The results below come from different kinds of tests.

| Evidence | What it establishes |
| --- | --- |
| [One Pear with a real pencil](docs/path.md#what-the-camera-can-and-cant-see) | Twenty minutes on paper, with a phone as the camera. It heard everything, but moved on too early twice and left some questions unanswered. Both are changed since, and not drawn again yet. |
| [Whole lessons in our tests](tests/lesson-run.test.ts) | All 62 steps of the thirteen drawings can be finished with stand-ins for the camera, the voice and Sarvam. Lost connections, refused permissions, repeated commands, changing between English and Hindi and starting again are covered too. |
| [The real vision model on pretend pages](docs/path.md#what-the-camera-can-and-cant-see) | At two tilts of the page it accepted all 46 finished steps of the four figures, noticed 44 of 46 steps that weren't drawn yet, and 19 of 22 parts we left out. The two line-only warm-ups, Shapes and Perspective, got all 16, all 16 and all 18. Thin lines and the last layer of shading can fool it. |
| [The look at a finished drawing](docs/path.md#after-a-drawing) | On our own pictures at two tilts, it saw 203 of 206 things that were there, and held back praise for 115 of 122 that weren't yet. Not tried on a real page yet. |
| [Earlier voice trials](docs/lesson-trials.md) | Computer voices in 11 languages, on an earlier drawing. An answer was ready to play about 0.7 seconds after the question ended. |
| Still to check | Shading 101, the Feather, the Shell and the Eye on real paper, different light, people fluent in each language, and a beginner finishing without help. |

## Run it yourself

Use Node.js 24 as in CI. To try the live conversation, get a [Sarvam API key](https://dashboard.sarvam.ai). Live requests use credits.

```bash
git clone https://github.com/rishi222k/pencil-and-brush.git
cd pencil-and-brush
npm ci
```

For live conversation, copy `.env.example` to `.env.local` and fill in `SARVAM_API_KEY` there. Keep that file private. On Vercel, the same server-side variable must be available to the deployment you test. For a branch preview, check the Preview environment and branch scope, then redeploy. Never put this key in client code.

On the setup screen, and in the settings behind the language name, **Test voice** plays a sample. **Test mic** checks input locally and stops as soon as it detects sound or after five seconds of listening. To talk during a lesson, leave **Let it hear me while I draw** ticked, or tap the mic later. If access was blocked, allow the microphone in your browser's site settings and try again. **Replay** also resumes audio after a browser pause.

- **Live conversation on this computer**: run `npm run live`, open [localhost:3000](http://localhost:3000) and allow the camera and microphone. The local talk relay uses the next port. A phone needs a live-enabled HTTPS deployment because the local relay listens on this computer only.
- **Follow the pictures without a key**: run `npm run dev`. Recorded instructions play in all 11 languages. The camera stays on the device, and live conversation and page feedback are unavailable.
- **Test a live lesson**: open [localhost:3000/?speed](http://localhost:3000/?speed) with the live server running. Finish, open **Live test results** and download the JSON. See [the phone test and report guide](docs/lesson-trials.md).
- **Check the code**: `npm run check` runs lint, TypeScript, tests and a production build without provider credentials. `npm test -- tests/lesson-run.test.ts` runs just the thirteen whole lessons. An earlier drawing, a fish, stays in the tests only. `npm run lab` is a longer check: 144 pretend drawings, and 36 deliberate mistakes in our own code that the tests must notice.

For a release, see [browser tests, cost estimates and the language checklist](docs/release-checks.md).

## Find your way around

| Path | What's there |
| --- | --- |
| `src/components/first-time.tsx` | The three screens of a first visit. Its hellos are in `src/lib/hello.ts`, recorded with Bulbul by `lab/hello.ts` |
| `src/lib/letters.ts` | Writes any of the ten Indian languages in English letters, on the device. That is how the words appear at first, and one tap brings back the language's own script |
| `src/lib/lesson.ts` | The step-by-step lesson, for when live talking isn't available |
| `src/lib/moment.ts` | What the drawing screen shows, and when. The only place that decides it ([explained here](docs/drawing-screen.md)) |
| `src/components/lesson-screen.tsx` | The screen you draw with: the drawing, your paper, what to do, and what was said |
| `src/components/guide.tsx` | The drawing you follow, with the lines that draw themselves |
| `src/components/glow.tsx` | The glow that shows whose voice it is, and how loud |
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

Next.js, React, Tailwind and shadcn/ui, on Vercel.

## Where the drawings come from

All thirteen are our own drawings, and nothing in them is traced or copied. Their steps roughly follow the order that drawing lessons share, such as Arthur Guptill's *Sketching and Rendering in Pencil* (1922): light shapes, the outline, one even grey for the shadow side, soft layers, then the darkest darks. The words are ours. [docs/path.md](docs/path.md) names every lesson we learnt from.

The first version of the app used drawings from E. G. Lutz, [*What to Draw and How to Draw It*](https://www.gutenberg.org/ebooks/74518) (1913), from Project Gutenberg, which is out of copyright in the US and in India. They are no longer in the app. Our tests still use them.

## Privacy

During a live lesson the server sends selected images and speech to Sarvam, and one picture of the finished page. For up to a minute on the current step the browser can hold one photo behind a verified suggestion and send it alongside a newer one to check progress. When you say something of three words or more, the browser also sends one photo of the page to our own server, so an answer never has to wait for it. The server passes it to Sarvam only if you ask about something on your page. It keeps the photo in memory until an answer, the next photo or the end of the connection, and never saves it. The last few lines of the talk, and things you told the app about yourself, such as "I'm left-handed", go to Sarvam with a question. They are kept on your device for that lesson only. The app shows the final photo in memory. It saves completed drawing IDs and dates, and your pencils in this browser. The optional `?speed` download contains measurements and lesson settings only. It excludes images, audio, transcripts, device labels and credentials.

While a lesson runs, the app counts what goes wrong, such as a look that took too long, a lamp shining on the page or a question that got no answer. It sends those counts to our own server's log so we can fix them. A note has the drawing, the step, the language, how long things took, and the kind of phone and browser, such as "iPhone, Safari". It never has photos, sound or anything anyone said, and nothing in it says who drew. The server only keeps names from [its own list](src/server/note.ts) and numbers, whatever a browser sends.

The separate local development option `?record` saves media and session notes to `lab/out/trial`. Use it only with permission from everyone involved. Keep recordings out of Git.

## Team

**2B**, like the pencil: [Rishi Raghu](https://github.com/rishi222k) and [Prithvi Raghu](https://github.com/Prithvi8706).

Prithvi built the pass and the spending limits that keep our credits safe, and the limits on live talking extend that work. The voice that starts before the whole sentence is ready, the choice of phone camera, the straightened page photos, the live test report and the tests that draw whole lessons from start to finish are Prithvi's too, and so was our first version that watched and spoke up by itself. The corrections it now gives while you draw, in words about your own page and never more than two a step, are Prithvi's as well ([how they work](docs/while-you-draw.md)), with the technique tips, the mic controls and the [release checks](docs/release-checks.md).
