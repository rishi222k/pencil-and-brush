# The drawing screen

What shows, when, and why. The code that decides it is [`src/lib/moment.ts`](../src/lib/moment.ts), and nothing else on the screen makes that decision. If one changes, change the other.

The screen asks two questions and never mixes them:

- **Whose voice is it?** The glow answers.
- **What is going on?** The pictures and the large words answer.

## Colours

Each colour has one job.

| Colour | It means | Where it shows |
| --- | --- | --- |
| Blue pencil | The app | The lines to draw now, its glow while it talks, the corners of the camera while it looks, and how far you are |
| Warm peach | You | The glow while your voice is heard, and your words in it |
| Graphite | What is on the paper already | Everything from earlier steps. New blue lines turn to graphite when the step is done |
| Coral | The camera | The dot beside "Live". The corners, when it can't see the page |
| Dark ink | Words and buttons | The instruction, the mic while it is on, and Next once the step looks done |

## The glow

| What is happening | Glow |
| --- | --- |
| You talk | Peach. It rises from the mic and flows out to the sides |
| The app talks | Blue. It comes in from the sides |
| Nobody talks, and the mic is on | Both, low, faint and almost still |
| Nobody talks, and the mic is off | None |

- The colour says whose voice it is, and the height says how loud.
- You always come first. If you talk over the app, it stops and the glow turns to peach.
- Two voices never show at once.
- With the mic off, the app can still talk, so blue can still appear. Peach can't.

## Moments

There is one moment at a time.

| Moment | In front | The large words | In the glow |
| --- | --- | --- | --- |
| The camera starts | Your page | Line up your page | |
| It says what to draw | The drawing | The step | |
| You draw | The drawing, drawing itself again and again | The step | Listening. Say next when you're done |
| You talk | Stays as it was | The step, faded | Your words |
| It thinks | Stays as it was | The step, faded | Your words |
| You asked, and it looks | Your page, with blue corners | Let me take a look | |
| It talks about your page. Whatever it says after a look is about your page | Your page | What it says | |
| It says what to change | Your page for 1.8 seconds, then the drawing, close up on that part | What to change | |
| You change it | The drawing, close up on that part | What to change | Listening. Say next when you're done |
| It answers anything else | The drawing | The answer, and then back to what you were doing | |

When two things happen at once, the first of these wins: the camera starts, you talk, it looks, it talks, it thinks, something to change, you draw.

## Rules that hold in every moment

- **When it is about your page, your page is in front. When it is about what to draw, the drawing is.**
- The large words are always the app's, and there is one instruction at a time. Yours are the small ones in the glow.
- The app also looks quietly while you draw. That never changes the screen. The screen changes only if it has something to say.
- Small pictures hold still, so only one thing on the screen draws itself.
- Tap a small picture to bring it to the front. It stays until the lesson needs something else there.
- What it says appears together with its voice, never before.
- Nothing changes size or jumps because of how long a sentence is.
- With reduced motion turned on, the drawing is shown complete, the glow holds still, and nothing slides.

## Where the pictures come from

Every lesson already holds its strokes, step by step and part by part, in `public/guides`. The order the lines appear in and the close-ups both come from those strokes, so a new lesson needs nothing extra.

The app knows which part it is talking about, but not where that part is on your photo. So the close-up is on the drawing, never on the photo.
