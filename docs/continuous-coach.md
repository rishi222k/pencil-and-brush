# How the Sarvam coach follows a drawing

The coach should notice a stroke or a spoken request while the learner is still drawing. A slow vision call must leave the microphone, speaker and lesson controls responsive.

## What we took from GPT Live

OpenAI describes [continuous audio and video input](https://openai.com/index/introducing-gpt-live-1-2/) and [a separate path for slower work](https://openai.com/index/continuous-voice-interaction-with-gpt-live/). In GPT Live, a full-duplex model controls the conversation. Here, the browser coordinates several Sarvam services. [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming) streams partial and final transcripts. [Gemma 4 on Sarvam](https://docs.sarvam.ai/api/token-factory/models/gemma-4-31b) accepts images and text. Continuous motion analysis runs on the phone. Only selected stills go to Gemma, so it can miss a short-lived detail or a faint mark. No OpenAI account or new service is required.

## One lesson, three things happening at once

1. **Follow the page.** [Beside](../src/live/beside.ts) samples new camera frames up to ten times a second. [Hands and PageChanges](../src/live/hands.ts) use a 96 × 96 greyscale image. They check for movement and compare the page before and after the hand passes. A change must persist across frames. The comparison tolerates exposure changes. It lines the two frames up first, so a phone that slides by up to 6% of the picture or turns by a degree or two isn't taken for a new mark. A shadow or moving the sheet further can still prompt a check, and a thin mark right beside an old line can wait for the next periodic one. Only the model can recommend a correction.
2. **Listen during playback.** The microphone detector can interrupt speech locally. The [talk relay](../src/server/talk.ts) sends a single cue when a partial transcript sounds like a request to inspect the page. The partial words stay out of the lesson transcript. The browser can begin a silent comparison while Saaras finishes transcribing and Prism resolves intent. An early cue cannot speak, move a step or mark it complete. English and Hindi have early cues. Other phrasing and languages retain the final-intent path.
3. **Decide what to say.** The [decision function](../src/live/decide.ts) owns the current step, outstanding request, recent observation, user speech and correction history. It can use a matching early photo when the final request is a check. A tap always requests a fresh one. A changed page asks for a new photo soon. What earlier photos agreed on stays until later ones overrule it, so a finished step still moves on. A suggestion needs one more photo before it is said. The coach waits for quiet and corroboration before volunteering advice. Sarvam 105B answers follow-ups with recent evidence, and Bulbul streams the reply. The lesson can continue during a slow request.

## Why these limits exist

- Normal movement settles after 300 ms. A candidate page must persist for at least 180 ms. The 100 ms sampling interval adds scheduling delay. The ordinary periodic checks remain available if local detection misses a stroke.
- A settled change can trigger a look even while the learner is talking. Space these reactions by 4.6 seconds and allow a second photo from 1.1 seconds after the first capture when a tip or fix needs confirmation. The existing quiet periods, two unsolicited corrections per step and 25-second spacing still apply.
- Only one camera check is active at a time. Start at most one speculative check per five seconds. Discard an unfinished one after 2.5 seconds. A successful, clear photo can survive a longer sentence for up to eight seconds if the page stays still. Movement, a different intent, a new utterance, changing steps or a dropped connection cancels reuse.
- Reserve space for explicit checks by limiting automatic and speculative work to 14 requests per rolling minute across steps. The server still enforces its own rate and spend limits. Looking early can spend credits even if the learner changes their mind.
- A verified correction can retain one supporting photo in browser memory for up to a minute, cleared on step change or exit. A subsequent check of that same signed observation can send the earlier and current photos together, in order, to Sarvam. A change of orientation or grid, expiry or a large payload falls back to the current photo alone. The budget includes the extra image. The opt-in timing report contains counts and durations only.

## Reproduce the timing experiment

Run `node --experimental-strip-types lab/continuous.mjs`. The replay feeds the same controller simulated speech, frames and answers with early signals disabled and enabled. It measures time **to requesting speech**, starting at the detected pause or the end of the stroke. It excludes speech synthesis, speaker buffering and device latency. The simulated visual question starts 800 ms before the detected pause and final intent arrives 500 ms after it.

| Scenario with a simulated 900 ms vision response | Early signals off | Early signals on |
| --- | ---: | ---: |
| Spoken check | 1,400 ms | 500 ms |
| Correction on a visible drawing | 4,900 ms | 2,500 ms |
| First marks after the camera saw blank paper | 24,900 ms | 2,500 ms |

The blank-page case deliberately includes a long idle period to illustrate a missed opportunity to look again. The script also checks 400 ms and 1,800 ms responses. Phone latency and parity with GPT Live require separate measurements.

Two separate smoke tests used the real Sarvam services with synthetic inputs. In one, Bulbul read a two-part question aloud and the live relay emitted a camera cue while the audio was still streaming to Saaras. In the other, Gemma compared an oval with three later pages. It acknowledged a rounder circle and withheld praise for an unchanged oval and an empty page. These small checks establish that the paths work, but they cannot estimate accuracy for real learners.

## Phone test

Open a live-enabled HTTPS preview with `?speed=1` and allow the camera and microphone. Choose Pear. Hold the phone steady over the whole sheet.

1. Start with blank paper. Draw a wide, flat bottom circle. Lift your hand and wait for a specific suggestion. Round out the circle. Listen for an acknowledgement of what actually changed.
2. Ask “How does my drawing look so far?” while holding the page still. Try again while moving the page and then interrupt the reply. The old observation should not be repeated over the interruption.
3. Start a question, change it to “wait”, and try changing steps during a check. No partial transcript should navigate or produce an answer by itself.
4. Finish the lesson. Inspect the timing report for page changes, comparisons, early checks used, abandoned requests and interruption counts. Record end-of-stroke to first useful audible words separately when evaluating a physical phone.
