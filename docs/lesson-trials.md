# Trying the lessons

Use a build that shows **Pear, Feather, Shell and Eye** and has a working Sarvam talk relay. A preview without a key is useful for the screens only. The [vision results for these four drawings](path.md#what-the-camera-can-and-cant-see) use simulated pages. Historical Fish and lettering trials below cover earlier experiments.

## One drawing, three stands

1. Open the live-enabled HTTPS site on a phone with `?speed` at the end of the URL. Choose Pear and allow the camera and microphone. Check that a spoken question gets an answer before starting the trial. Use a clean sheet with all four corners in view.
2. Keep the phone, lighting and speaker volume the same. Try the rear camera between you and the sheet, the front camera across the table facing you and the rear camera angled in from one side. Check that the paper appears upright, and that the part it talks about is the part that draws itself again on the screen. The live path sends a contrast-adjusted picture of the camera view.
3. Draw one circle and ask “Is this right?” Add the overlapping circle and ask again. Ask where the shadow goes, interrupt the reply, then say “next” once and “go back” once. The step should change only when you ask. Log any step that moves by itself, missed corrections, silence after a question, echo and any time you need the buttons.
4. Finish, expand **Live test results** and save the JSON locally before going home. Repeat the best position to make sure it works twice. Run the same lesson on a laptop. With `npm run live` on a laptop, open [the local test page](http://localhost:3000/?speed). Its loopback relay is not reachable from a separate phone.
5. Use the chosen setup for an unaided beginner run. Keep a private log of the build, device, browser, position, lighting, file name, observed speaker delay, echo, wrong hints and any help given. Open an issue for a reproducible failure with steps and expected behaviour. Leave out private media and credentials.

## Reading the report

The report is opt-in for live lessons and stays in memory until you save it. A normal visit has no download. Stopping early discards the run. Finish before leaving the page.

| JSON fields | Meaning |
| --- | --- |
| `vision.started` | Camera comparisons requested. Each ends in exactly one of the four groups below. |
| `vision.looks` | Times the vision model was asked. One for most checks, and three on the Eye's last step, which looks closer at the lower lashes. |
| `vision.successful`, `failed`, `timedOut`, `abandoned` | Valid reply, network or invalid response, expired by the lesson after about six seconds, or replaced by another check, Next or Finish. A covered page is a valid reply. Success says nothing about whether the judgement was correct. |
| `vision.averageMs`, `vision.slowestMs` | Time from request to valid reply, including the network. Empty samples give `null`. |
| `pagesDuringSpeech`, `pagesDuringListening` | Valid replies arriving while the app is speaking or the learner is speaking, respectively. These count checks, not video frames. |
| `replies` | For each live question sent for an answer, cumulative milliseconds from the learner's pause to speech recognition, intent and first queued audio. Do not add these times together. |
| `averageMs`, `medianMs`, `slowestMs`, `unanswered` | Only answers with queued audio contribute to timings. Missing audio counts as unanswered. Measure speaker delay separately. |
| `interruptions`, `drops`, `connectionFailures` | Speech detected over the app, an established voice connection lost, or an attempt that closed before it became ready. A bad network may cause several attempts. |
| `estimatedSarvamInr` | A rough estimate through Finish using [project rates](../src/lib/prices.ts). It counts checks, submitted audio, intent and answer requests, reply characters and new synthesis requests. Fetching a recording is free of synthesis charges. |

The estimate can count failed or interrupted requests and a generated reply for a prepared Hindi hint. Retries, partial speech and provider pricing can also change the actual amount. Verify spending in the provider dashboard.

The JSON excludes photos, audio, words, credentials and device identifiers. Keep it separate from any consented recording. The local development flag `?record` captures media and is unnecessary for timing.

## Automated checks for this build

Run `npm test -- tests/lesson-run.test.ts tests/trial.test.ts tests/wire.test.ts tests/voices.test.ts` without keys. Simulated devices and server replies drive the real lesson decisions. Each step in the four-drawing run gets two agreeing camera replies, and then someone says next. Other cases cover refused permissions, out-of-order replies, a lost connection, changing languages, a repeated command, stopping and saved progress.

For a browser check, complete all four drawings, reload and check that each is still marked drawn. Deny both permissions once, then permit the camera alone. Verify Next and Finish in both cases. Retry with a temporary network interruption, confirm the current step survives and inspect the resulting download. Repeat once without `?speed` to verify there is no report.

## Simulated evidence and its limits

Run these locally with Node 24. No keys are required.

```sh
npm run check
node lab/trace.mjs
node --no-warnings lab/parts.ts pages 36 72
node --no-warnings lab/parts.ts score
npm run lab:letters
```

On the 36 held-out simulated Fish pages, the device identified all six examples each of absent scales, a pale fin and a pale mouth. It flagged zero of 18 complete drawings. These are narrow comparisons to a known Fish. They do not establish general shading quality. Photograph strong and weak hatching in bright and dim light. Label the darkest area, untouched light side and stroke direction before comparing answers. Count wrong answers and abstentions separately.

The letter lab ran 224 pencil and 112 marker examples using its own stand-in shapes. Small marker characters were less predictable. It recovered the stroke order of 4 of 8 small marker examples deliberately written in another order. Keep stroke-order grading off until real katakana samples have been checked.

## Real Sarvam models, pretend learners

Run on 26 December with a real Sarvam key. The models, session and relay are the app's own. The voices came from Bulbul, the drawings and camera were simulated, and there was no speaker echo. No fluent speaker has checked the phrases.

**Talking (#7, #11, #13).** Two voices in each of the 11 languages asked a question, cut in, asked for a check, spoke to someone else and said "next".

| | Before | After the "next" change |
| --- | --- | --- |
| Question answered in the right script | 22 of 22 | 22 of 22 |
| Stopped and answered when cut off | 21 of 22 | 21 of 22 |
| "Is this right?" | 22 of 22 | 20 of 22, then fixed |
| Talking to someone else ignored | 22 of 22 | 22 of 22 |
| "Next" moved on once | 17 of 22 | 22 of 22 |

- The first sound came about 0.7 seconds after the speaker stopped (middle value). The slowest replies took about 2 seconds.
- The two missed checks were both Gujarati. After the fix, Gujarati and Malayalam were run again and passed 20 of 20. The other nine languages were not run again with the final rule.
- The remaining miss was an Odia clip that was misheard.

**A whole lesson in a browser.** Chrome finished Fish in Malayalam in 85 seconds under a pretend warm lamp: a slip was caught, a question and an interruption were answered, and "next" finished the last step. First sounds took 0.9 and 0.75 seconds.

**Lamp light (#2).** Seven light colours were tried. The page was never found under a lamp or an old bulb, because the paper itself looked coloured. Both now work, and daylight, shade and white LED light still do. Very orange light, like a candle, still fails.

**Shading (#4).** Gemma looked at 48 pretend pages with known answers, half of them dim.

| Asked | Right |
| --- | --- |
| Which side is darkest | 47 of 48 |
| Strong or weak shading | 44 of 48 |
| Was the light side left alone | 33 of 48. It called 15 bare sides shaded |
| Direction of the strokes | 24 of 48 |

A lesson can use the first two answers. It should not comment on stroke direction or on an untouched light side until real pencil photos do better. Dim pages did about as well as bright ones.

**Checking each step.** The app's own look ran on every step of the 20 drawings we had then. It noticed a missing step 106 of 106 times and accepted a finished one 100 of 107 times. Heavily shaded steps are the weak spot: on Frog 5, Hen 6 and Feather 4 (one of Prithvi's four practice lessons, no longer in the app) it accepted finished work only about half the time. New wording did not help, so the wording is unchanged. "Next" always moves on.

Run them again with Node 24 and `SARVAM_API_KEY` in `.env.local`. They cost money: each file says how much.

```sh
node --no-warnings --experimental-transform-types lab/voice/languages.ts gu-IN,ml-IN
node --no-warnings lab/judge.ts pages && node --no-warnings lab/judge.ts ask
node --no-warnings lab/judge.ts photos path/to/real/photos
node --no-warnings --experimental-transform-types --import ./lab/resolve.mjs lab/steps.ts ask frog-5
```

## Before release

Repeat the question, interruption and “next” test in Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. Ask fluent speakers about the answer, voice and captions. The automated tests supply transcripts and intents. They cannot judge recognition or pronunciation.

Once the first technique lesson and both layouts are ready, hand a new learner the phone and then a laptop. Give no hints. Record every intervention. With permission, film a successful unaided session showing the hand and screen together, an actual correction, an interruption and the finished page. Keep the original sound and waiting time. Store recordings and reports outside Git.
