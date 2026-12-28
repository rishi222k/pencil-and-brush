# Asking about your own drawing

"Why does my ear look weird?" can only be answered by someone who looks at the ear. Before this, such a question was answered from short notes of the last look at the whole step, which may not mention the ear at all. Now the photo and the question go to the model together.

## What happens

1. They stop talking. [Beside](../src/live/beside.ts) sends the words to be understood and, at the same moment, one photo of the page to our server. The lesson's picture goes along once for each step.
2. Prism says what they want, as before, and now also whether it is about one part of their page (`part`) or a lasting fact about themselves (`about`). These are two more questions in the same call.
3. If it is about their page, [the decider](../src/live/decide.ts) asks for an answer from the photo. A follow-up such as "How do I fix that?" (`follow`) counts too, up to 45 seconds after they last named a part. Follow-ups don't extend that, and any other question is answered without the photo. "How am I doing?" still gets the full check of the step, and a question about pencils goes to 105B.
4. [The talk server](../src/server/talk.ts) gives Gemma 4 the lesson's picture, the photo, the question and the talk so far. Gemma describes that part in both, says whether they differ, and writes one or two sentences. At the same time it measures that part ([size.ts](../src/live/size.ts)). Only the answer is spoken.

First of all, Gemma says whether that part is in plain sight. If a hand, glare or the edge of the photo is in front of it, they hear the usual line about moving the hand, and nothing is measured or pointed at. Asked last, or not at all, it called a hidden circle fine or gave it a wrong size. Asked first, it noticed all 18 covered pages we tried, in English, Hindi and Tamil, and raised no false alarm on 33 open ones. "Not drawn" has to be a choice of its own: without it, an empty page was called hidden too.

When putting a measured answer into their language fails, they still hear something in their language: what the look said if it agrees, or a ready line ([lines.ts](../src/server/lines.ts)).

Sarvam answers 50 questions about photos a minute for all of us together. [photos.ts](../src/server/photos.ts) counts these looks along with the lesson's own checks, and keeps the last 15 for the lesson. Each server counts for itself.

If there is no usable photo, the coach answers without one and is told that it can't tell how the page looks.

## What it remembers

[memory.ts](../src/live/memory.ts) sends the last 8 lines of the talk, up to 6 facts they told us and 4 earlier things we said. Words meant for someone else in the room are left out. All of it stays on the device and ends with the lesson. The facts stand right before the question: further up in the prompt, the advice for the step won, and someone with only an HB pencil was told to use a 2B.

## Why it compares two pictures

Asked "why is it weird?", a model that sees finds something weird, also in a good drawing. We tried three ways on the same pages:

| Way | Fine parts left alone | Real flaws found | Time to the answer |
| --- | ---: | ---: | ---: |
| Answer directly | 3 of 24 | 21 of 24 | not compared |
| Answer, then doubt it in a second call | 32 of 36 | 14 of 24 | 503 ms |
| Describe the part in both pictures first (what we use) | 36 of 36 | 17 of 24 | 337 ms |

We chose the way that left every good line alone in this comparison. The price is that it misses some real flaws.

## Why it measures the size

Asked by eye, Gemma called a circle of half the right size "close to the picture" every time. But it can point: it draws a tight box around a part to within a few percent. So two more calls run beside the look. One boxes the part they ask about in both pictures, the other boxes a second shape to compare it with. Our code does the sum: how big is this part next to that shape, on their page and in the lesson?

- Under 0.62 or over 1.33 times the right size, the answer is about the size: "Compared with the big circle, your small circle should be about twice as big."
- If the look calls it too big or too small and the measurement says it is right, the measurement wins.
- Width and height have to agree. A circle that is only too flat has the wrong shape, not the wrong size.
- Measuring never holds up an answer for more than 0.4 seconds, and the answer comes without it if it fails.

Sarvam takes about 40 calls in a burst and then refuses for about a second. An answer now takes three calls and not one, so the look goes first, and is tried once more after a second if it was refused.

## How well it does

`lab/ask.ts` asks through our own talk server with the real Sarvam models. Each question was asked 3 times, on 28 December 2026.

| | Judged by eye | Also measured |
| --- | ---: | ---: |
| A part of the wrong size, and it says so | 23 of 69 | 66 of 69 |
| A part of the right size, and it says nothing about size | 44 of 54 | 50 of 54 |
| The 25 other questions | 66 of 75 | 71 of 75 |
| Finished words to first sound, in the middle | 0.54 s | 0.62 s |

Nine in ten answers start within 0.7 seconds, and the slowest took 2.3. That leaves out the phone, its network and speech recognition.

What it still gets wrong:

- A pupil drawn nearly as big as the iris around it. Gemma boxes the wrong ring.
- Now and then it calls a part of the right size too big or too small: 4 times in 54.

The limits were set on 20 of the 41 size questions. The other 21 were written afterwards, and the rule that a measurement overrules the look was added after seeing them. The answers are checked by looking for words in them, so take the totals as a guide. The pages are our own pictures in pretend pencil, bent and tilted like a photo. Real learners and real phones have not been measured yet.

```
node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/ask.ts 3
```

## Try it on a phone

Choose Pear and draw the bottom circle much too flat.

1. Ask "Why does my bottom circle look weird?" It should say it is too flat.
2. Ask "How do I fix that?" It should stay with the same circle.
3. Draw it well and ask the first question again. It should not invent a fault.
4. Draw the top circle half as big as in the picture and ask "Is my top circle okay?" It should say to make it bigger.
5. Say "I only have an HB pencil". Two steps later, ask which pencil to use.
