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
- A settled change can trigger a look even while the learner is talking. Reactions normally need 4.6 seconds between them, or 2.7 seconds near completion, during Intensive coaching or when the learner may need help. A confirmation can start 1.1 seconds after the previous capture. These are scheduling intervals. Network time, synthesis and playback come on top.
- Only one camera check is active at a time. Start at most one speculative check per five seconds. Discard an unfinished one after 2.5 seconds. A successful, clear photo can survive a longer sentence for up to eight seconds if the page stays still. Movement, a different intent, a new utterance, changing steps or a dropped connection cancels reuse.
- Reserve space for explicit checks by limiting automatic and speculative work to 14 requests per rolling minute across steps. The server still enforces its own rate and spend limits. Looking early can spend credits even if the learner changes their mind.
- A verified correction can retain one supporting photo in browser memory for up to a minute, cleared on step change or exit. A subsequent check of that same signed observation can send the earlier and current photos together, in order, to Sarvam. A change of orientation or grid, expiry or a large payload falls back to the current photo alone. The budget includes the extra image. The opt-in timing report contains counts and durations only.

## Choosing how much help to give

In setup or settings, **Feedback while I draw** applies for this visit. Quiet keeps instructions, camera warnings, step transitions and requested checks. Balanced is the default with up to two extra tips per step, normally 25 seconds apart. Intensive allows four, normally 14 seconds apart. A real interruption during a tip lengthens the gap by 12 seconds for 45 seconds. Two unsuccessful adjustments can shorten the gap by four seconds. Direct questions bypass the gap. A part that is still missing is no tip: it is mentioned once per part, also when the tips are used up, and Quiet gives one such reminder in a step.

- A 16-second pause without progress, two small clusters of lifted marks within 30 seconds or two distinct edits where a recheck confirms the same problem can prompt a closer look. Lighting and erasing can look alike. The coach only speaks from the drawing. An uncertain comparison never counts as a failed attempt.
- Gemma describes one part in the current step and the same part on the learner's sheet. Two looks at different parts cannot confirm each other. A single distinctive feature can justify reshaping advice. Naming a different subject still requires independent identification and agreement across photos.
- A ring on the camera view marks a correction when the comparison and the photo-only check locate the same mark within 9% of the image in normalised coordinates. For a question about a part, the point must fall inside or very close to the independently located outline. The ring clears on movement, a step change or after 6.5 seconds. It can be off-screen in the cropped view. Tap the camera to see the entire sheet.
- A spoken check can reuse a verified clear observation up to 2.5 seconds old on a still page. A tap requests a new photo. A part question takes priority over background work. If the page changes while that answer is pending, it gets one refresh, and so does a check of the whole step. After that the answer is given, because someone who draws on without a pause would never hear it. A sentence they can already hear is never cut off by a new mark. A general pencil question continues through a stroke.
- A slow check uses the visual indicator. The relay removes common English and Hinglish promises before synthesis. A reply consisting only of a promise triggers an actual check. Verified sentences can go to the voice separately. Once interrupted, old requests are aborted and late replies are ignored.
- At the end the model describes specific details in the final photo. The first strength and practice suggestion can use those words when they agree with the corresponding rubric verdict. Missing or unclear details keep the existing translated advice and measured box corrections take precedence. The score still comes from the rubric.

### Testing on paper

Try the first pear step with correctly overlapping circles and then a visible gap. Test both a steady stand and a handheld phone. Ask about one circle, change it while the answer is pending and interrupt with “ruko”. Check the mark on the small and enlarged camera views. Repeat in Quiet using the check button. At the end compare the feedback with the visible shading. The look back only uses sentences a person wrote. Test in English and Hindi, and include one covered view so silence or a camera instruction can be the right result.

## Moving on, and standing by what it said

From [what a first-time tester ran into](https://github.com/rishi222k/pencil-and-brush/issues/50) on 27 December:

- **A shaking phone isn't a hand.** The lesson waits for the hand to rest, but a phone held in the hand moves the whole picture, so the hand never seemed to. [Hands](../src/live/hands.ts) now lines up each frame with the one before and counts only what moved apart from the phone. It also compares with the page about a second ago, because a slow, careful line changes too little between two frames.
- **It goes on by itself, and never asks for "next".** After the kind word it waits until the hand has been still for about two and a half seconds. A hand on the page doesn't hold it back. If the hand never rests, the next step still comes after 8 seconds, or 12 on a shaded step, and at most twice that while new marks appear.
- **Done stays done.** Once it has said that a step is there, a later photo can't take that back, and it doesn't ask for the same thing again. What could still be better comes up in the look back at the end. A question about one part still gets an honest answer from the page, and so does a step they went back to.
- **The last step closes the drawing by itself**, after a rest of about three and a half seconds. It stays open for as long as new marks appear, and one tap on the last page goes back to it.

| Seen as moving | Before | Now |
| --- | ---: | ---: |
| Pretend phone in a relaxed hand, nobody drawing | 98% | 15 to 32% |
| The same, much shakier | 98% | 54 to 56% |
| Pretend phone in a hand, someone drawing | 99% | 99% |
| Film of someone drawing, shot by hand: nobody touches the page | 64% | 19% |
| The same film: the hand is on the page | 99% | 84% |

Comparing with a second ago is a trade. Without it, the four rows were 0%, 8 to 18%, 3% and 76%, but slow drawing looked like a resting hand. In the film, the longest "rest" while someone drew went from 2 seconds to 0.9, and each time the hand left, the 2.5 seconds of rest still came within 5 seconds. The wait needs tuning on a real phone.

`lab/shake.ts` makes the pretend pictures. The film is private and not in the project. It was shot from above by another phone, so a lesson with the phone in one hand still needs a try.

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
