<div align="center">

<img src="docs/logo.svg" width="76" alt="">

# Pencil and Brush

### Learn to sketch on real paper, live

A multimodal, full-duplex app that watches your page, listens and talks, all while you draw.<br>
Cut in with a question anytime, in any of 11 languages. Built entirely on Sarvam.

**[Try it](https://pencil-and-brush.vercel.app)** · **[Watch the film](https://drive.google.com/file/d/1c9Y4pQ-169dylKC6BhWvQ3roR6h8keAl/view?usp=sharing)** · [How it works](#how-the-live-lesson-works) · [Run it yourself](#run-it-yourself)

<img src="docs/demo.webp" width="860" alt="Three phones, each going through a drawing step by step: an eye, a shell and a hand. What to draw now is in blue, what is there already is in grey">

</div>

Pick up a pencil and draw on real paper. Your phone stands above the page, sees what you draw, hears you and talks you through it, one small step at a time.

- **It sees.** The camera follows your hand, and each time it rests, a vision model looks at the page.
- **It listens.** The microphone stays open, also while the app is speaking. Talk over it and it stops.
- **It speaks.** A few words at the right moment, in your language, and otherwise it leaves you to draw.

## Watch it

<a href="https://drive.google.com/file/d/1c9Y4pQ-169dylKC6BhWvQ3roR6h8keAl/view?usp=sharing"><img src="docs/film.jpg" width="100%" alt="The film: Pencil and Brush in 11 languages, on phones and laptops. Opens the video"></a>

<p align="center"><b><a href="https://drive.google.com/file/d/1c9Y4pQ-169dylKC6BhWvQ3roR6h8keAl/view?usp=sharing">The film</a></b>, two minutes, from the first line to a finished drawing you can share. Or follow one whole drawing in a short clip:</p>

<table><tr>
<td align="center" valign="top" width="20%"><a href="https://youtube.com/shorts/VjLY4DH1jPo"><img src="docs/shorts/eye.jpg" width="150" alt="Draw: eye, a short video"></a><br><b>Eye</b><br><sub>7 simple steps</sub></td>
<td align="center" valign="top" width="20%"><a href="https://youtube.com/shorts/gqlj3C33b1M"><img src="docs/shorts/shell.jpg" width="150" alt="Draw: shell, a short video"></a><br><b>Shell</b><br><sub>6 simple steps</sub></td>
<td align="center" valign="top" width="20%"><a href="https://youtube.com/shorts/lGe97x28eXs"><img src="docs/shorts/hand.jpg" width="150" alt="Draw: hand, a short video"></a><br><b>Hand</b><br><sub>5 simple steps</sub></td>
<td align="center" valign="top" width="20%"><a href="https://youtube.com/shorts/hu97wlZFsXY"><img src="docs/shorts/head.jpg" width="150" alt="Draw: head, a short video"></a><br><b>Head</b><br><sub>5 simple steps</sub></td>
<td align="center" valign="top" width="20%"><a href="https://youtube.com/shorts/e9incu6vV54"><img src="docs/shorts/body.jpg" width="150" alt="Draw: body, a short video"></a><br><b>Body</b><br><sub>5 simple steps, in Hindi</sub></td>
</tr></table>

What the app says and does in these is from real runs. The page under the camera is drawn by code there, and the voices are made with AI.

## Try it in two minutes

1. Open **[pencil-and-brush.vercel.app](https://pencil-and-brush.vercel.app)** on your phone. There is nothing to install and no sign-in.
2. Pick **Lines**, the easiest one, or any drawing you like. Allow the camera and the microphone.
3. Stand the phone above your paper, on a stand or a few books, so the whole page is in view.
4. Draw. When a step is done and your hand rests, it goes on by itself.

Things to say while you draw:

| Say | What happens |
| --- | --- |
| "How does this look?" | It looks at your page and tells you what it sees |
| "Give me a minute" | It waits |
| "Which finger is the longest?" | It answers, and the step stays where it is |
| "Speak Hindi", or any of the 11 languages | It switches, on the same step. The language button at the top does the same |
| Anything, while it is talking | It stops and listens |

![Three screens: the home page with every drawing by category, a step of the pear on a phone in Hindi, shown in English letters, and the shell on a wide screen. What to draw now is in blue, what is on the paper already is in grey, and a soft glow shows that the app is talking](docs/screens.png)

There are thirteen drawings: six short warm-ups called **Shading 101**, **People** (heads, a hand, a dancing body) and **Figures** (a pear, a feather, a shell and an eye). At the end you see your drawing, with what works and what to try next. You can say a caption, then save or share it. [How a drawing goes, in full](docs/a-lesson.md).

## The idea

For many people, learning art felt overwhelming, and without the right guidance, sketching seemed unapproachable and discouraging. With agents, we want to make that first step easier, because sketching, like any other skill, should feel approachable with the right support.

Books and videos show the steps, but they can't see your page, so they can't tell you which line to look at again.

Pencil and Brush can. Put your phone on a stand above your paper, or lean your laptop screen towards it, and draw a few lines at a time. It sees what you drew and points to what to look at again, while you can still change it. Your hands are busy, so you just talk. Ask something in the middle of its sentence and it stops to listen.

The longer version is in [docs/intent.md](docs/intent.md).

## What Sarvam does

Everything the app sees, hears, understands and says goes through Sarvam. There is no other AI service in it, and one key runs it all. It uses seven Sarvam products.

| Product | What it does |
| --- | --- |
| **Token Factory** (Gemma 4, an open model that Sarvam hosts, and Clef) | Gemma 4 looks at your paper next to the picture of the current step, and finds the one thing worth another look. Clef looks once more before a step counts as done |
| **Saaras** | Hears you, also while the app is speaking |
| **Prism** | Works out what you want: next, again, a look, an answer, or nothing because you were talking to someone else |
| **Sarvam 105B** | Answers your questions about the drawing in one or two short sentences |
| **Sarvam Translate** (Mayura) | Puts anything we have not written yet into your language, in its everyday spoken style. Live answers are generated in your language |
| **Bulbul** | Speaks it |
| **Dictate** | Writes down the caption you say for your finished drawing |

**Languages.** Choose Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu from the language button on the first page. While you draw, tap the same button or say “Speak Hindi”, or name any other of the 11, to switch without restarting the lesson. All 11 languages have prerecorded instructions.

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

Evidence as of 28 December 2026. The results below come from different kinds of tests.

| Evidence | What it establishes |
| --- | --- |
| Three heads with a real pencil, on an iPhone | Sixteen minutes, all five steps, and a picture saved to Photos at the end. At times it kept talking when spoken over, gave the same reply again, and once went back a step by itself. All three are [changed since](https://github.com/rishi222k/pencil-and-brush/pull/70), and not drawn again yet. |
| [One Pear with a real pencil](docs/path.md#what-the-camera-can-and-cant-see) | Twenty minutes on paper, with a phone as the camera. It heard everything, but moved on too early twice and left some questions unanswered. Both are changed since, and not drawn again yet. |
| [Whole lessons in our tests](tests/lesson-run.test.ts) | All 62 steps of the thirteen drawings can be finished with stand-ins for the camera, the voice and Sarvam. Lost connections, refused permissions, repeated commands, changing between English and Hindi and starting again are covered too. |
| [The real vision model on pretend pages](docs/path.md#what-the-camera-can-and-cant-see) | At two tilts of the page it accepted all 46 finished steps of the four figures, noticed 44 of 46 steps that weren't drawn yet, and 19 of 22 parts we left out. The two line-only warm-ups, Shapes and Perspective, got all 16, all 16 and all 18. Thin lines and the last layer of shading can fool it. |
| [The look at a finished drawing](docs/path.md#after-a-drawing) | On our own pictures at two tilts, it saw 203 of 206 things that were there, and held back praise for 115 of 122 that weren't yet. Not tried on a real page yet. |
| [Earlier voice trials](docs/lesson-trials.md) | Computer voices in 11 languages, on an earlier drawing. An answer was ready to play about 0.7 seconds after the question ended. |
| Still to check | Shading 101, the Feather, the Shell and the Eye on real paper, different light, people fluent in each language, and a beginner finishing without help. |

## Run it yourself

Use Node.js 24, as in CI.

```bash
git clone https://github.com/rishi222k/pencil-and-brush.git
cd pencil-and-brush
npm ci
```

| To | Do this |
| --- | --- |
| Follow the pictures, no key needed | `npm run dev`. Recorded instructions play in all 11 languages, and the camera stays on the device |
| Have the live conversation | Copy `.env.example` to `.env.local`, add your [Sarvam API key](https://dashboard.sarvam.ai), then `npm run live` and open [localhost:3000](http://localhost:3000). Live requests use credits |
| Check the code | `npm run check` runs lint, TypeScript, tests and a production build, without a key |

Keep `.env.local` private, and never put the key in client code. [More on running it](docs/run-it.md) covers phones, previews on Vercel, live test reports and the longer checks.

## Find your way around

- [The code, file by file](docs/code-map.md). Next.js, React, Tailwind and shadcn/ui, on Vercel
- [Why we made it](docs/intent.md) and [the drawings, and why they come in this order](docs/path.md)
- [What the drawing screen shows, and when](docs/drawing-screen.md)
- [How it helps while you draw](docs/while-you-draw.md) and [how the live help is timed](docs/continuous-coach.md)
- [What is sent, and what is kept](docs/privacy.md)
- [Browser tests, costs and the language checklist](docs/release-checks.md)

## Where the drawings come from

All thirteen are our own drawings, and nothing in them is traced or copied. Their steps roughly follow the order that drawing lessons share, such as Arthur Guptill's *Sketching and Rendering in Pencil* (1922): light shapes, the outline, one even grey for the shadow side, soft layers, then the darkest darks. The words are ours. [docs/path.md](docs/path.md) names every lesson we learnt from.

The first version of the app used drawings from E. G. Lutz, [*What to Draw and How to Draw It*](https://www.gutenberg.org/ebooks/74518) (1913), from Project Gutenberg, which is out of copyright in the US and in India. They are no longer in the app. Our tests still use them.

## Privacy

While you draw, selected photos of your page, and your voice when the mic is on, go to Sarvam through our server, so it can help. The app does not save them. The drawings you finished, their dates and your pencils stay in your browser. Our server's log counts what goes wrong, never photos, sound or anything anyone said. [The full list](docs/privacy.md).

## Team

**2B**, like the pencil: [Rishi Raghu](https://github.com/rishi222k) and [Prithvi Raghu](https://github.com/Prithvi8706).

Prithvi built the pass and the spending limits that keep our credits safe, and the limits on live talking extend that work. The voice that starts before the whole sentence is ready, the choice of phone camera, the straightened page photos, the live test report and the tests that draw whole lessons from start to finish are Prithvi's too, and so was our first version that watched and spoke up by itself. The corrections it now gives while you draw, in words about your own page and never more than two a step, are Prithvi's as well ([how they work](docs/while-you-draw.md)), with the technique tips, the mic controls and the [release checks](docs/release-checks.md).

Built for the Sarvam Year-End Hackathon, 25 to 29 December 2026, in the "Learn a New Skill" track.
