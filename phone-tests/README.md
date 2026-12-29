# Phone tests of 29 December: what went wrong, why, and what changed

This branch only holds evidence. It is never merged. The code is on `dev`, and the pull request from `dev` to `main` links here.

Three lessons were done on a real iPhone, with a pen on paper, by the same person:

| Test | Lesson | When (IST) | What we have |
|---|---|---|---|
| 1 | Hand, in Hindi | about 18:20 | Screen recording, [transcript](transcripts/recording-1-hand.md), [photos](photos) |
| 2 | Eye, in a room with people talking | about 18:34 to 18:44 | Screen recording, [transcript](transcripts/recording-2-eye.md), [photos](photos), server note `0oqipm9i` |
| 3 | Hand, in English, 546 seconds | 18:44 to 18:58 | Server log only: [every request](logs/test-3-hand-18-44-to-19-01.jsonl), note `91wxuxwu`, and [the finished page](photos/last-page-photo.jpg) |

The recordings are not here, because this repo is public and they show private messages. Rishi has them: `RPReplay_Final1798548927.MP4` (test 1) and `RPReplay_Final1798550050.MP4` (test 2). Times in the transcripts are times in those files.

Everything below is marked as **measured**, **read from the code**, or **a guess**.

## The short version

1. **The app called steps done while a hand was still drawing them.** Nothing in the code told a photo with a hand over the drawing from a clear one when it came to "is it finished".
2. **It didn't see small drawings.** The whole photo went to the model, and a drawing that fills a tenth of it is a few pixels wide.
3. **It waited 25 to 45 seconds on finished steps.** Two photos already said "finished". A rule then waited for the phone itself to notice new marks, and the phone misses fine lines in a small drawing.
4. **It answered people in the room.** Any words led to an answer, a language change or a step back.
5. **The last page named faults that weren't there.** One model was asked, and it often misses pencil on paper.

## Every point of feedback

| # | What was reported | Where to see it | Cause | What changed | Checked with | Still open |
|---|---|---|---|---|---|---|
| 1 | Steps called done although they weren't | Test 1 at 0:52, 1:53, 3:56. `hand-054.5`, `hand-113.5`, `hand-239.4` | The model finishes the drawing in its head when a hand covers part of it. Measured: 4 of 4 such photos called done | A photo with a hand over the drawing never counts as finished. `there` stays, `hand` is added, and it takes another photo when the hand lets go | Those 4 photos: 4 of 4 right. `tests/hand-off.test.ts` | |
| 2 | A crooked finger was called fine | Test 1 at 2:00. `hand-131.5` | The question was "are there four fingers", and there were | A second model compares close-ups with a crooked and a missing finger, and says which one. Also for Body step 3 and Heads step 4 | `tests/close.test.ts`, and that photo | Tried on one real photo only |
| 3 | It kept asking for things that were drawn | Test 2 at 1:18 to 2:30. `eye-078`, `082`, `119`, `131` | The drawing was too small in the photo. Measured: the same photo gave "a third is there" whole and "done" close up, twice each | The photo is cropped to the drawing first. It stays whole when a hand is there, or when the crop isn't certain | Those 4 photos: 4 of 4 right. `tests/zoom.test.ts` | Very thin lines that are far away |
| 4 | It took too long to go on | All tests. [hand-before.log](lessons/hand-before.log), step 2: finished at 40.4 s, said so at 72.9 s | Read from the code: a step counted only when the phone had noticed new marks. If not, it waited 25 or 45 seconds | See "Going on" below | Full simulated lessons, before and after | Needs a real phone |
| 5 | It went a step ahead or back by itself | Test 2 at 2:52 | Back: words in the room. Ahead: number 1 | Words that aren't meant for the app can't move the lesson | `tests/talk.test.ts`, [27 sentences](checks/meant-for-the-app.txt) | Two sentences get through, see below |
| 6 | It talked about unrelated things and changed language | Test 2 at 0:28, 1:24, 2:52, 7:35 | Every sentence was taken as meant for the app | One more question to Prism: is this said to the app? Below 0.35 nothing happens. "Wait" and naming a language always work. A sound must last 120 ms | Same as above | "Haan bol" and "Haan. Mainne yahan par" still pass |
| 7 | "I have done it" was answered with "Okay, I'll wait" | Test 2 at 7:30 | "Not yet" and "done" were not told apart well | `missing()` in `src/live/back.ts`: "one more finger is left" and the like keep the step open, "done" goes on | `tests/talk.test.ts` | The words in most languages were not checked by speakers |
| 8 | "What to work on" was wrong, 80% | Test 3. [The page](photos/last-page-photo.jpg) | Measured: Gemma says "the palm is empty" about a shaded palm, on 6 of 6 tries | A second model compares the same photo with how each point looks when it's wrong. A fault is named only when both see it | [last-page.txt](checks/last-page.txt): no wrong fault, 90% | A real gap can go unmentioned. See the row "no shade yet" there |
| 9 | "Outline it darker" was called done with nothing outlined | Test 1. `hand-166`, `hand-217` | The model can't judge "darker than before" from one photo | Better wording for the second model's question. The step also needs something new on the page | Nothing outlined: 0.69 and 0.82, found. Outlined: 0.20 or less | One finger without an outline is still missed (0.16 and 0.23) |
| 10 | "I can't see your drawing" too often | Test 2 at 6:36 to 7:06. 22 times in that lesson, 22 in test 3 | A guess: a hand and a close camera cover the edges of the page | Nothing yet | | **Open** |

## Going on (number 4)

**What was wrong.** `drawn()` in `src/live/decide.ts` asks "is there anything new on the page since this step began?" It protects against a model that calls an untouched page finished, and that does happen: 3 of 62 untouched steps, see [the check](checks/all-drawings-untouched-steps.txt). But only the phone's own comparison of tiny pictures could answer it, and that misses fine lines. After that came a wait of 25 or 45 seconds.

**It isn't new.** The build of 28 December gives the same times in the same simulated lesson.

**What changed**, all in the shared lesson code, so it holds for all 13 drawings:

1. A step begins with one photo of the page as it is. If a later clear photo shows more of the step, something was drawn (`best`, `rises`, `unseen`).
2. A photo is taken 150 ms after the hand stops, not at the next turn of a clock.
3. When the first model says "finished", the second one looks at the same photo right away. If it finds nothing wrong, one photo is enough (`sure`). Before, it took two.
4. It no longer waits for the slow question "is there anything to mention?" (2 to 3 seconds) when the step is finished.
5. Photos per minute: fewer while someone draws, some kept for when the hand stops. The most is under the 24 a minute that our server allows one person. `tests/pace.test.ts` checks that.

**Seconds from pencil down to the next step.** This includes the kind sentence in between, which takes 2 to 6 seconds. Simulated lessons in Chrome against the real models, with the drawing small on a dark table and a hand moving over it. The logs are in [lessons](lessons).

| Lesson | Step 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Hand, 28 December | 13.1 | 33.9 | 43.3 | 6.7 | before the pencil stopped | | |
| Hand, before | 13.3 | 35.3 | 43.8 | 4.9 | 29 | | |
| **Hand, now** | 3.9 | 4.5 | 7.5 | 6.1 | 8.1 | | |
| Eye, before | 18.6 | 48.3 | 46.1 | 13.4 | 12.4 | 11.1 | 46.1 |
| **Eye, now** | 11.2 | 9.6 | 9.5 | 9.3 | 10.3 | 8.3 | stopped by our limit |
| **Body, now** | 5.1 | 4.3 | 4.5 | 5.8 | 6.8 | | |
| **Shapes, now** | 7.5 | 7.4 | 6.7 | 6.1 | | | |
| **Box, now** | 4.8 | 4.1 | 5.8 | 6.9 | | | |
| **Ball, now** | 6.1 | 6.5 | 5.7 | 6.7 | | | |
| **Feather, now** | 8.6 | 5.2 | 9.2 | 4.6 | 8.3 | | |
| **Shell, now** | never | never | 6.5 | 7 | 7.9 | 5.1 | |
| **Heads, now** | 3 | never | 14.9 | still running when this was written | | | |

- In the Eye lesson the drawing takes one second, so the app is still giving the instruction when it is finished. That is about 3 of the 9 seconds.
- Eye step 7 and the Lines lesson were cut short by our own limit, because several lessons ran at once from one computer.
- "Never" means that it did not go on within 50 seconds. In Shell steps 1 and 2 and Heads step 2, the page filled a quarter of the photo and the new lines were about one pixel wide. It kept asking for a line that was there. The same Shell page as a still photo is seen as finished. This is number 3 again, in a harder case, and **it is still open**.
- Heads step 3 lost 8 seconds because Sarvam didn't answer in time.

## What the models get right, before and after

| Check | Live version | Now |
|---|---|---|
| 24 questions about real phone photos from tests 1 and 2 ([live](checks/real-photos-live-version.txt), [now](checks/real-photos-new.txt)) | 14 right | 21 right |
| 62 finished steps of all 13 drawings, seen as finished ([list](checks/all-drawings-finished-steps.txt)) | not measured | 61 |
| 62 untouched steps of all 13 drawings, seen as not finished ([list](checks/all-drawings-untouched-steps.txt)) | not measured | 59 |

- The three wrong ones on real photos are all Hand step 4, the outline. The table is about the first model only. The second model then finds two of the four outline photos we have.
- The first line is from one run. An earlier run of the same code gave 22, because the model doesn't always answer the same.
- The last two lines use pages made from our own pictures, not real ones.

## Questions for the review

Start with `src/live/decide.ts` (`due`, `drawn`, and the fact `looked`), then `src/app/api/check/route.ts`, `src/server/zoom.ts`, `src/server/second.ts`, `src/server/talk.ts` and `src/live/after.ts`.

1. **Is one photo enough** when both models agree? It is the biggest gain in speed, and the biggest risk of going on too early. Can you find a page where both are wrong?
2. **Is `drawn()` still the right idea?** Another way is to compare the photo at the start of the step with the one now, on the server, and measure the new lines instead of asking a model.
3. **The outline step.** Would measuring how dark the pencil is around the edge be better than asking? It is the weakest step we know of.
4. **The crop.** When does `boxOf` cut off part of a drawing, for example two drawings on one page, a ruled page, or a shadow?
5. **Words in the room.** Is 0.35 the right limit? Short words such as "haan" are the hard case. Would it be better to ignore short words unless the app has just asked something?
6. **"Page not in view"**, number 10. What makes it so frequent, and should the app stay quiet about it while a hand is on the page?
7. **The last page** now says nothing when the models disagree. Is that the right choice?
8. **Too many people at once.** One lesson can use up to 21 photo checks a minute, and Sarvam allows our account 50. What happens to the third person?

## Not proven yet

- No real phone has used this version. The tests above are simulated, or use photos from the old one.
- Close-ups of fingers were tried on one real photo of a crooked finger.
- Nobody who speaks the language has checked the new words in most languages.
- `TURN_PAGES`, which tilted the photo, is off unless it is switched on. It was not the cause of any of this. Test 3 ran on the live version, and its results were as bad.

## Run it yourself

```bash
npm ci
npm run check
```

738 tests, types, lint and the build. No key needed.

The scripts in [checks/scripts](checks/scripts) call the real models. They need `SARVAM_API_KEY` in `.env.local`, the photos from this branch, and `REPO` and `WORK` changed to your folders. Please run one at a time: everyone who uses the app shares the same limit.

## What is in here

| Folder | What |
|---|---|
| [photos](photos) | The pages as the app saw them, cut from the recordings. The name says the second and the step |
| [transcripts](transcripts) | What the app said and heard, with times |
| [logs](logs) | Real server logs, with ids of the hosting removed. [lesson-notes.md](logs/lesson-notes.md) has one line per lesson. Lessons on a Mac are tests and demo recordings, not people |
| [lessons](lessons) | Simulated lessons, before and after, with every photo check and its answer |
| [checks](checks) | What the models said about each photo, and the scripts that asked |
