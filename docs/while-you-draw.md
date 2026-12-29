# A guide that corrects you while you draw, and doesn't nag

27 December 2026 · the [GPT-Live study](gpt-live-responsiveness.md), narrowed to one goal

**The goal, in the learner's words** — "Correct me while I am drawing, without me having to tell it to. And don't spam me."

**What was wrong** — The app picked one of two or three sentences written ahead for each step. It could notice that a part was missing. It couldn't say anything about *this* page, and on its own it mostly kept quiet about how the drawing looked. Very dark lines got the same praise as light ones.

**What it does now** — Sarvam's vision model compares the page with the picture and says in its own words what a friend beside them would notice. The app then decides on the phone whether that is worth saying, and when. In a real run with nobody asking or tapping:

| Seconds into the step | What happened |
| ---: | --- |
| 8 and 10 | Two photos in a row see that the bottom circle is flat. Nothing is said yet. |
| 15 | "The top circle is a very nice, round shape. Your bottom circle is a bit flat. Pull the top and bottom out to make it rounder." |
| 35 | The page is changed to one with a round circle. |
| 49 | "Your big circle is much rounder now." Then it waits. |

## When the drawing looks like something else

A visible sketch can match none of the expected parts. The app now takes a closer look even in that case. It asks what the main drawing resembles, which features support that reading and how to adapt one existing mark. Two clear photos must agree on the subject. Before the learner hears a correction, the model also identifies the paper and reference separately without being told what to expect. Simple construction shapes, an obstructed page or conflicting identifications cannot confirm a different subject.

To try it, open Pear and draw a house with a roof, windows and a door. Leave it visible and pause. Listen for one suggestion that relates what you drew to the pear. Then try a fresh lesson with just the construction circles. The app should leave those shapes unnamed. Tap the check button to see the visual status while the app looks. The live app no longer plays a waiting line.

## What we took from GPT-Live, and what we didn't

GPT-Live watches the video and decides by itself when to talk. That is why it feels alive. In the study it is also its weak spot: 52.3% on the test for speaking up at the right moment, and people reported being cut off. So we copied the watching and kept the deciding.

| From the study | What it became here |
| --- | --- |
| 71 · Keep evidence apart from permission to speak | The model only reports. [`decide.ts`](../src/live/decide.ts) alone chooses when to talk, and no model is in it. |
| 72 · Pages with and without a mistake | [`lab/notice.ts`](../lab/notice.ts): 14 pages with one thing wrong, 6 half-done ones and all 23 good steps. They are made by us, not checked by people who draw for a living. |
| 73 · "Finished" and "could be better" are two questions | A finished step can still get one suggestion. It never blocks Next. |
| 74 · Say once what got better | After a tip, each new photo is asked only whether that one thing has changed. Two photos have to agree. |
| 77 · Recheck when unsure | One quick second photo. If the two disagree, it stays quiet and doesn't keep retrying. |
| 45 · Say what and where, briefly | What it sees in theirs, then one small thing to do. |
| 75, 79 · "Tell me when…", and a quiet or chatty setting | Not built. "Give me a minute" already keeps it quiet for a minute, or for 20 seconds once you draw or speak again. |

## The rules against nagging

It corrects the page in its own words, unasked, only if **all** of these hold. The older written nudges ("now the smaller circle") are still there, and share the 25 seconds.

1. Two clear photos in a row show the same thing.
2. It is plainly visible. Wobbly lines and small slips are left alone.
3. It is a mistake, and not just unfinished work.
4. It is true of their page and not of the picture they follow. A separate look checks each of these.
5. It hasn't been mentioned in this step.
6. It is at most the second correction in this step, and at least 25 seconds after the last one.
7. They have had 8 seconds to begin.
8. Nobody is talking, and the hand rests for a moment. If the hand never stops, it waits until the thing has been there for 6 seconds.
9. They didn't ask for a moment.

It never repeats itself, and it doesn't praise a page while its last correction still stands. When asked, it answers straight away from a new photo, and may repeat a tip.

## How well it sees

Real Sarvam calls, 27 December, three photos of each page, one look each. The pages are drawn by a program and "photographed" by it too.

| Version | Saw the mistake | Left a good or half-done page alone |
| --- | ---: | ---: |
| One look, one guess, checked on the page | 32 of 42 | 86 of 87 |
| Two guesses, checked on the page | 35 of 42 | 81 of 87 |
| Two guesses, both pictures in one check | 3 of 42 | 85 of 87 |
| **Two guesses, page and picture checked apart (used)** | **29 of 42** | **86 of 87** |

- Later the same day the first look became lighter: it only says what stands out, and a second photo makes sure of it (see [What it costs](#what-it-costs)). Run the way the app does it, once a page, that saw 11 of 14 mistakes and left 52 of 53 good or half-done pages alone. One of the three misses was Sarvam taking too long.
- Ten answers in the last row never came, because Sarvam took too long: 5 count as misses and 5 as quiet. The first row had one such miss, and its photos weren't yet sharpened the way the app does it. So the first and last rows are close to equal, and we can't say the last one sees less or more. It is the only one that also asks whether the picture has the same.
- It chose silence over being right more often. A missed tip costs little. A false one makes people stop listening.
- It missed the same two pages every time: shell ovals of equal size, and an eye so wide open that the whole circle shows.
- In the running app, lines pressed very hard were seen once, not confirmed, and then praised for their shape.
- A look with its checks took about 1 second (median), and up to 6. The app waits 3.5 seconds and then goes on without it, using the written sentences.
- It doesn't comment on the direction of strokes, or on how dark a shaded area should be. The study showed a photo can't tell.

## A grid

People who draw often lay a grid over the picture and the same one on their paper, to get sizes and places right. The Grid button does the first half, and the app says how to do the second. While it is on, the model is told that the lines on the paper aren't part of the drawing.

[`lab/grid.ts`](../lab/grid.ts) drew a light grid over 14 pretend pages, one look each:

| | Told about the grid | Not told |
| --- | ---: | ---: |
| Right about whether the step is there | 12 of 12 | 12 of 12 |
| Nothing to say about a good page | 10 of 12 | 11 of 12 |
| Saw the planted mistake | 2 of 2 | 0 of 2 |

That is few pages, and these are first looks. The app needs a second one to agree before it says anything. Nobody has tried it with a real pencil grid yet.

## What it costs

Counted on 27 December from the tokens Sarvam reports and [its price for Gemma 4](https://docs.sarvam.ai) (₹35 per million in, ₹10 for input it has just seen, ₹90 out). [`lab/cost.ts`](../lab/cost.ts) measures it, over 28 calls on six pages.

| Question to the vision model | Measured | What our limits count |
| --- | ---: | ---: |
| Is this step there? | ₹0.020 | ₹0.030 |
| What stands out on this page? | ₹0.037 | ₹0.060 |
| Is that really so? | ₹0.017 | ₹0.025 |

We used to count ₹0.15 for each. That was a guess, and five to nine times too much.

[`lab/minutes.ts`](../lab/minutes.ts) runs the app's own decisions through ten minutes of pretend drawing, five steps with one thing to mention in each:

| | Questions | Measured price | As our limits count it |
| --- | ---: | ---: | ---: |
| Without remarks | 82 | ₹1.70 | ₹2.50 |
| With remarks, as first built | 233 | ₹5.20 | ₹7.90 |
| **With remarks now** | **169** | **₹4.00** | **₹6.00** |

This is a simulation of the looking alone, not an invoice. Voice and listening come on top. The remarks are the same, at the same moments. What went is only what nobody could have heard:

- No closer look at an empty page, or while a new correction couldn't be said yet anyway.
- The first closer look only says what stands out. Making sure of it waits for the second, just before it is said.
- "Is it better now?" is asked every 8 seconds, not with every photo.
- Once a step is done and praised, one photo every 15 seconds is enough, unless they ask.

The limits are unchanged: ₹100 an hour for one person and ₹500 a day for the whole app. They now stop people far later, because each question counts for what it costs. When ₹50 or less is left of a limit, the remarks stop and the normal lesson carries on.

**The tighter limit is speed.** Sarvam's published limit for this model on the pay-as-you-go plan is 50 questions a minute, for everyone using our key together. One lesson can ask 26 in its busiest minute. So past 42 in a minute the remarks wait, and the lesson itself carries on. When two people draw at once, each gets half, and what one look didn't need is free again at once. The app is told when there will be room for a closer look, and until then it doesn't spend questions on a page that hasn't changed. This is counted on each server, so with several servers running it is only a rough guard.

In a simulation with the app's own rules (29 December, no real people or photos), grey on the wrong side was mentioned within 10 seconds in 77% of cases for one person (53% before), in 57% with two people at once (18% before) and in 28% with three (14% before). Three or more need a plan with a higher limit.

## Still unproven

- Nobody has learned to draw with this yet. The next test is three to five people, a real pencil and a phone on a stand. Count tips that helped, tips that were wrong, and times they wished it had kept quiet.
- We have one photo of a real page. On it, it stayed quiet and praised the light lines.
- English tips are spoken as written. In other languages Sarvam rewords them, and no native speaker has checked those.
- There is no side-by-side run against GPT-Live, so we can't claim to be as good or better.
