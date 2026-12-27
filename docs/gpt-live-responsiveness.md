# How quickly can Pencil and Brush give useful drawing feedback?

27 December 2026 · [100 experiments in CSV](gpt-live-experiments.csv) · [Offline timing replay](../lab/responsiveness.mjs) · [What we built from it: a guide that corrects without nagging](while-you-draw.md)

**First change to try** — Show that the camera is checking immediately. Give the actual observation as soon as it is safe to do so. Reserve a short spoken acknowledgement for a genuinely slow check. In the English and Hindi replay a 400 ms result currently waits another 1,350 ms before the app even requests speech. We can test removing that wait without changing models.

**What we have** — The `drawing-feedback` branch starts at the exact head of [PR #22](https://github.com/rishi222k/pencil-and-brush/pull/22), `25b6b83`. Commit `357dcd3` adds checks for technique across all 23 steps, an immediate check on request, follow-up after a refinement and a review on the last photo. Progress stays under the learner's control. The performance ideas below are proposals. No live comparison, new paid API calls or real-device trial went into this report.

**What winning would sound like** — A learner asks “How's my shadow?” The guide stops talking, looks at the current page and says “It's darkest under the pear. Soften the far edge.” The learner shades again and the guide notices the softer edge at the next good pause. If the paper is hidden, the guide asks to see it. If the learner talks to someone else, it leaves them alone. A fast generic compliment fails this test.

## Five experiments to run first

| Order | Experiment IDs below | Reason to do it now | Decision |
| --- | --- | --- | --- |
| 1 | 01–06, 91 | The current speed report misses the main feedback path. | Quantify the time to the first usable tip on the screen and the speaker for the same turn. |
| 2 | 11–15 | A recorded acknowledgement can take longer than checking the page. | Compare silent, delayed and current acknowledgements. Keep the fastest one that feels attentive when looking down. |
| 3 | 16–19, 51 | Most technique sentences are known in advance. Some still need translation or synthesis after the verdict. | Cache the frequent reviewed lines for this step, starting with Hindi, English and Tamil. Check cost, language quality and time to speech. |
| 4 | 61–65, 71 | Motion detection, confirmation and politeness timers can stack. | Detect the first usable page after the hand moves. Gather evidence early, speak at a pause, keep the two-view safeguard. |
| 5 | 21–25, 31–34 | Fast interruptions are valuable only if the app also ignores irrelevant noise and waits through hesitation. | Tune speech onset and end separately against overlapping speech, room noise, pencil sounds and Hinglish. |

**How to prioritise after that** — If the check result is slow, split capture, upload and inference before optimising any of them. If speech is late after a fast result, work on clips and synthesis. If the first syllable arrives quickly but advice arrives late, shorten the wording. If corrections are wrong, pause the speed work on that path and fix the evidence or abstain.

## What GPT Live actually does

The target is **ChatGPT Voice with GPT‑Live‑1.2 and live video**. The project's earlier prototype also named `gpt-live-1.2` in the parent of [the change that removed it](https://github.com/rishi222k/pencil-and-brush/commit/4f4115bf04607387772f75ad33e4452804262064). This branch runs on Sarvam. Keep ChatGPT mobile, a custom GPT‑Live API client, and Pencil and Brush as three separate test arms.

- [OpenAI's 1.2 release](https://openai.com/index/introducing-gpt-live-1-2/) describes simultaneous listening, speaking and visual observation with proactive feedback. Record the plan, app build and variant. Free and Go use Quip by default, and the full version is the relevant video target.
- [OpenAI's engineering account](https://openai.com/index/continuous-voice-interaction-with-gpt-live/) describes a continuous media path, parallel preparation for harder tasks, and handoff between warm instances. Its key lesson for this app is to keep listening and reacting locally while slower work is running. [WebRTC guidance](https://developers.openai.com/api/docs/guides/voice-webrtc) says the model samples and resizes frames. Brief gestures and fine marks can still be missed.
- [The session guide](https://developers.openai.com/api/docs/guides/live-conversations) distinguishes how readily an assistant enters a pause from how fast it speaks. [The model page](https://developers.openai.com/api/docs/models/gpt-live-1.2) lists $0.05 per active audio minute or $0.07 with video. Ten active video minutes would be $0.70 plus delegated work. This is API pricing, separate from a ChatGPT subscription. Our [cost estimates](../src/lib/prices.ts) are in INR and include an assumed ₹0.15 per vision call. Ten extra calls per minute would add an estimated ₹1.50 per minute. Verify actual invoices before budgeting.
- [OpenAI's 1.2 evaluations](https://openai.com/index/introducing-gpt-live-1-2/) as [tabulated by Sulat](https://news.sulat.com/2026/12/19/gpt-live-video/) report **95.5%** on Full-Duplex-Bench 1.5 interruptions and backchannels, **94.0%** on side/background speech, **88.3%** on multilingual τ‑Voice 2.0 and **52.3%** on ProactiveVideoQA. Each has a different rubric. None measures pear shading, drawing improvement or seconds to a helpful reply. The [320 ms average often quoted for GPT‑4o](https://openai.com/index/hello-gpt-4o/) comes from a different model and evaluation.
- I found **no published end-to-end p50/p90 for ChatGPT 1.2 watching a pencil drawing and giving an accurate correction**. That is the most important missing benchmark. The public results below cover pieces of it.

## External measurements

Times in this table start when the user finishes speaking, except interruption stop, which starts when the user cuts in. A median is the middle observation. P90 marks the point by which roughly nine in ten measured events have occurred. Different setups and endpoints cannot be ranked as a single leaderboard.

| Source and setup | Measured result | How to interpret it |
| --- | --- | --- |
| [Sulat, 1.2 API](https://news.sulat.com/2026/12/19/gpt-live-video/) · 10 short synthetic questions, WebSocket, no microphone or video | First transcript word **690 ms median**, range 640–1,140 ms | Timestamp proxy. A speaker adds buffering. A separate side-conversation test stayed quiet 5/5 with explicit instructions. Without those instructions the model joined in. |
| [OpenAgents, 1.2 API](https://openagents.org/blog/posts/2026-12-19-gpt-live-1-2-explained) · six planned synthetic questions, US cloud, WebSocket, no backend | First audio **1,270 ms median**. Range 840–1,540 ms including a repeat. One interruption took about 1,700 ms to stop. | A small audio sample. In one math trial it acknowledged and had no backend to supply the answer. Count these as failed answers. |
| [Dasha, 1.2 phone calls](https://dasha.ai/blog/gpt-live-1-2-test-calls) · 30 medium-eagerness calls, 54 clean replies, telephony bridge | First word **1,550 ms median / 1,934 ms p90**. Independent audio check 1,570 / 1,951 ms. Lookup answers **5,780 / 7,670 ms** across 19 calls. | Vendor test. Overlapping turns were excluded from first-word timing. Actions, lookups and acknowledgements have different denominators. A separate 12 low vs 12 high comparison gained 140 ms at the median but planned-pause cut-ins rose from 28.6% to 66.7%. |
| [DataCamp, 1.2 + Luna](https://www.datacamp.com/blog/gemini-duplex-1-vs-gpt-live-1-2) · five scripted WebRTC dashboard sessions with video | **1,890 ms median** to audible stop after interruption. Read the period and applied the updated cap correctly 5/5 each. | Useful for changing instructions while watching video. Data-reply proxies of 23.5 s and 11.5 s involved tools. They do not estimate a simple drawing check. |
| [Agora, older GPT‑Live‑1 app](https://www.agora.io/en/blog/openai-didnt-publish-gpt-lives-latency-so-we-measured-it/) · iPhone 13, English, July 2026, 30 per condition, two-track audio | [First sound](https://www.agora.io/_assets/assets/agoras-website-assets/images/6a5ad9b4e0b1be341f70cdef_chart2-jitter-openai-gpt-blog.webp) **1,099 ms median / 1,203 ms p90**. [Stop](https://www.agora.io/_assets/assets/agoras-website-assets/images/6a5ad970e013d62d11faca94_chart1-500ms-openai-gpt-blog.webp) **1,399 ms median**, 0/30 false stops for side speech and 1/30 for coughs/laughter. | Strong measurement method for the previous version. First sound includes acknowledgements. With 10% uplink loss p90 reached 1,836 ms. Replicate the method on current phones. |

## What people valued and what broke

These are individual reports or small tests. They identify cases worth reproducing and provide no estimate of how common a problem is.

| Signal | Implication for a drawing lesson |
| --- | --- |
| [A blind user described asking once and hearing when an object or scene changed](https://www.reddit.com/r/ChatGPT/comments/1ytzqi7/for_years_weve_heard_about_the_ai_revolution_as_a/). | Let “tell me when the edge looks softer” persist until a change, cancellation or new step. A learner should be able to keep looking down. |
| [A 1.2 user reported being cut off, changes in accent, abrupt loss of context and rushed conclusions](https://community.openai.com/t/gpt-live-1-2-better-at-tasks-worse-at-conversation/1444250). | Test slow speakers, quiet thought, mixed languages, repeat-after-interruption and long sessions. Treat being able to finish a thought as a success measure. |
| [One developer reported tools failing mid-session after video was enabled](https://community.openai.com/t/gpt-live-1-2-intermittently-fails-to-use-tools-after-live-video-starts/1442781). | Run long camera sessions with dropouts. Every requested look must finish with a useful answer, an honest retry or explicit cancellation. |
| [An earlier developer described delayed interruption stops](https://community.openai.com/t/gpt-live-1-delayed-speech-cancellation-during-user-interruptions-1-5-2-seconds/1423664). [Other reports on response startup varied](https://community.openai.com/t/gpt-live-1-slower-to-start-responding-since-oct-20/1410555). | Record actual speaker stop time, the slowest turns and reconnects. Repeat across regions and times of day. |
| [Dasha's pause test](https://dasha.ai/blog/gpt-live-1-2-test-calls) and [Sulat's nearby conversation test](https://news.sulat.com/2026/12/19/gpt-live-video/) expose different failure modes. | Use separate settings for getting out of the way, deciding that someone finished and proactively offering a tip. A single “faster” threshold can make all three feel worse. |

## Our baseline and the gap

The [26 December lab](lesson-trials.md#real-sarvam-models-pretend-learners) used two synthetic Bulbul voices per language across 11 languages, a local relay, real Sarvam services, the earlier Fish lesson and no physical speaker echo. I re-counted the individual observations in the local `languages-run2.txt` log. It predates this feedback branch. The [harness](../lab/voice/languages.ts) estimates speech end from 20 ms samples and measures first incoming audio bytes. It cannot measure audible output or the meaning of the first word.

| Local event in ms | Measured / attempts | Median | P90 | P95 | Max |
| --- | ---: | ---: | ---: | ---: | ---: |
| Question ends to received audio | 22/22 | 740.5 | 857 | 1,621 | 1,637 |
| Interruption utterance ends to new received audio | 21/22 | 723 | 809 | 823 | 2,105 |
| Both reply types pooled | 43/44 | 728 | 841 | 1,621 | 2,105 |
| Interruption clip starts to local hush callback | 22/22 | 234.5 | 512 | 573 | 623 |

P90 and p95 use nearest rank. Three of 43 available replies exceeded one second. The missing reply stays in the denominator. The last row includes the input clip's leading silence and excludes device playback. With small samples a few observations dominate the tail. **728 ms received cannot establish a win over 690 ms on a transcript, 1,270 ms of audio in another lab or 1,550 ms on a phone.** Likewise, 234.5 ms to a callback cannot establish an audible interruption win.

- The same run answered 22/22 ordinary questions in the expected script, handled 21/22 interruption trials, recognised 20/22 requests to check, ignored 22/22 asides and advanced exactly once in 22/22 next trials. Both missed checks were Gujarati. Only Gujarati and Malayalam were rerun after the fix. Script agreement establishes neither fluency nor answer correctness.
- [The four-drawing trial](path.md#what-the-camera-can-and-cant-see) recorded about 400 ms for one check, at most about 900 ms in that run, 45/46 completed steps accepted, 44/46 absent steps recognised, 18/22 omitted parts caught. The README gives 17/22 for that last figure. This report uses the dated experiment record. Those tilted simulated pages tested presence before the new rubric. The single real-page replay improved to 40/40 across 20 moments repeated twice. Neither result establishes accuracy for new learners.
- [Earlier shading experiments](lesson-trials.md#real-sarvam-models-pretend-learners) got the darkest side right 47/48 and broad strength 44/48. An untouched side was identified correctly in 33/48 and stroke direction in 24/48. Prioritise relative darkness, gaps, obvious edges and shape. Do not infer hand pressure, movement history or exact strokes from one picture. The new wording, translations and review still need real learners and independent raters.

### A delay we could reproduce locally

Run `node --experimental-strip-types lab/responsiveness.mjs` at the repo root. To include the optional private historical log, append `lab/out/languages-run2.txt` if available. The script reads the real checked-in MP3 frame lengths and feeds the actual [decision function](../src/live/decide.ts) a tap, a clear completed step, and 50 ms ticks. It assumes instant clip startup, tap aligned with the timer, no interruptions and no second photo. Encoded length includes padding. Device decoding, leading silence, networking and speaker delay can change the result.

| Acknowledgement | Encoded ms | 400 ms camera result | 900 ms camera result | 2,200 ms camera result |
| --- | ---: | ---: | ---: | ---: |
| English or Hindi | 1,728 | Request tip at 1,750 ms | 1,750 ms | 2,200 ms |
| Tamil | 1,968 | 2,000 ms | 2,000 ms | 2,200 ms |
| Simulated immediate clip completion | 0 | 400 ms | 900 ms | 2,200 ms |

The camera starts alongside the clip. [The lesson](../src/live/beside.ts) reports when playback finishes. Only then can [the decision function](../src/live/decide.ts) ask for speech. At 400 ms that leaves **1,350 ms** in English/Hindi or **1,600 ms** in Tamil on the table in this replay. At 2,200 ms the camera dominates and the same change buys no time. The simulation ends before the tip plays. A real phone test must determine how much of this delay we can actually remove.

### Where time goes in this branch

| Path | Current behaviour | Missing measurement |
| --- | --- | --- |
| Listen and interrupt | [Audio](../src/live/sound.ts) runs in 20 ms microphone frames. [Ears](../src/live/ears.ts) needs 3 voiced frames or 4 over playback, estimates room noise and echo, and waits 200 ms for quiet. [Beside](../src/live/beside.ts) preserves 300 ms of preceding audio. The output gain fades with an 8 ms time constant and sources stop around 40 ms later. | Time to audible silence, clipped syllables, false stops while shading, Bluetooth delay. |
| Understand and answer | [The relay](../src/server/talk.ts) holds speech connections open, waits for the final transcript and calls Prism. [Session](../src/live/session.ts) can hold doubtful intent for another 900 ms. Open answers stream from 105B, wait for punctuation and sufficient text or completion, then flush to Bulbul. Authored phrases can skip generation. | Separate recognition, intent, extra waits, first clause, synthesis, transport, playback, first useful words. |
| See and intervene | [Hands](../src/live/hands.ts) samples motion at about 10 Hz in the live lesson. A 900 ms movement hold plus 600 ms stillness can add about 1.5 s. Looks are paced at 4 s after activity, 2.5 s for confirmation, 9 s while moving and 20 s when idle. [Rules](../src/live/decide.ts) also protect quiet after speech and allow 12 s plus step-age conditions for nudges. Guards overlap. Do not sum every timer. | Last visible mark to first useful correction, frame age and premature comments. An explicit check bypasses normal scheduling and may ask for a second view. |
| Show and speak feedback | [Camera](../src/lib/camera.ts) and [Beside](../src/live/beside.ts) prepare a photo and resend the step image. [Vision](../src/server/sarvam.ts) judges parts and technique together, sometimes taking a closer look. The spoken answer and screen can have different clocks. [Review](../src/lib/look-back.ts) allows 10 s while navigation stays available. | Screen, highlight and speaker start measured separately. Keep final reviews, explicit checks and proactive checks separate. |
| Survive disruption | [Wire](../src/live/wire.ts) prepares a replacement in quiet periods after 200 s. [Trial](../src/live/trial.ts) estimates end of speech by backdating the pause and times queued answers, with separate look timings. | One timeline across check, tell, action, reconnection and final review. Account for dropped and stale turns. |

## What would qualify as close or better?

These are **proposed engineering targets** for a warm phone on a good connection. They are hypotheses for the next test, independent of the published numbers. Retain raw timing distributions. Start with English and Hinglish, then set realistic per-language limits from the data. Require a current camera view, helpful wording and no increase in unwanted interruptions before promoting a faster variant.

| Metric | Clock | Initial median / p90 aim |
| --- | --- | ---: |
| Visible input acknowledgement | Tap or detected speech to visible state | 50 / 100 ms |
| Audible interruption stop | First deliberate voiced frame to last audible old speech, including queued audio | 180 / 350 ms |
| Spoken “next” | Last voiced frame to correct step painted | 400 / 700 ms |
| Simple question | Last voiced frame to first audible answer content | 700 / 1,100 ms |
| Requested check, visual | Tap to first correct actionable text or unambiguous mark | 700 / 1,200 ms |
| Requested check, spoken | Tap to first useful audible phrase | 950 / 1,500 ms |
| Spoken “How am I doing?” | Last voiced frame to useful audio on a new image | 1,250 / 2,000 ms |
| Speaking up unasked | Last relevant mark, hand clear and learner quiet, to useful tip on a confirmed change | 2,500 / 4,000 ms |
| Final review | Finish to visible specific observation, with immediate navigation | 1,500 / 3,000 ms |

Use **first useful phrase onset** for the beginning of the first clause that actually identifies something visible, answers the question or gives the requested instruction. Also mark when a learner has heard *enough* to act. “One second”, a chime, the learner's name, a vague compliment or repeating the question cannot satisfy the metric. A truthful “move your hand” counts only in an occluded-view trial. Record silence as a success on a no-speech trial.

For a pilot, aim for ≥95% of deliberate interruptions yielding the floor, ≤2% false stops per controlled non-interruption, ≤5% cut-ins during a planned pause, ≥90% tutor-supported suggestions on answerable pages and zero unsolicited step changes. Pair correction precision with recall and abstention so silence cannot win. Track wrong praise, repeated tips, completion without help and time to improve. These are provisional product thresholds. Rare errors require many more trials than a pilot.

### Same-phone test plan

1. **Choose the comparison.** Use the current ChatGPT app with the full video model enabled and a production build of this branch on the same phone, stand, microphone route, volume, room, Wi-Fi and region. Log the variants and timestamps. Use the same reference, lesson goal, camera view and learner starting point. A separate API baseline should use a recorded backend/version, prompt, eagerness, transport and region. Never pool it with ChatGPT.
2. **Set the task once.** Give both guides the same graded target where possible. Suggested ChatGPT instruction — “Guide me through this pear in short sentences. Watch the paper. Tell me one visible thing that works or one change I can make. Wait through pauses. Ignore nearby conversation. Tell me when the shading improves. Ask if you cannot see. Only advance when I ask.” Supply the same reference and current step. Evaluate app-specific controls such as jumping to a step only within our app.
3. **Use a fixture and then people.** Replay a calibrated voice from a fixed speaker and show identical timed drawings under the camera, then repeat with learners drawing on real paper. Counterbalance order within participants, separate cold and warm starts, and rotate equivalent drawings to limit practice effects. Keep camera/audio captures local, consensual and outside Git. Export only anonymous durations, conditions, counts and outcomes by default.
4. **Measure on one clock.** Record both sound sources on separate synchronised tracks and the paper and display with a shared sync cue. Mark actual speech boundaries, visible page changes, old audio stop, first new sound, first useful clause and first complete instruction. Flag overlap instead of discarding negative gaps. Compare with in-app timestamps to locate delays. Separate speakerphone, wired and Bluetooth results.
5. **Run in phases.** Start with 10 matched repetitions per core scenario to find failures. Expand key conditions to ≥30 matched trials for a provisional median/p90 and ≥100 for tail screening. Include iOS Safari, a midrange Android Chrome phone, good Wi-Fi and mobile data. Stress high round-trip time, loss, jitter, weak light, noise, hand coverage, background/foreground and sessions longer than five minutes. Sample all 11 languages with native speakers before claiming parity across them. Do not infer a language distribution from two clips.
6. **Score both response quality and timing.** Use two independent people who draw well blind to the product on anonymised page-and-advice pairs, reconcile disagreements, and ask learners which guide felt attentive and what to change next. Label useful, incorrect, generic, premature, appropriately silent, missed, unobservable or stale. Keep requests with no content in the failure rate. Report latency conditional on a correct reply alongside success by deadline across *all* eligible trials.
7. **Decide in advance.** For a proposed “close” criterion, compare paired medians and p90s by task with a 10% tolerance against matched ChatGPT results, plus quality and interruption gates. Bootstrap paired differences clustered by learner/session, report 95% intervals and sample sizes. A wide interval is inconclusive. Call a task faster only when the interval favours us and quality holds. Report regressions by language and device. [OpenAI's evaluation guide](https://developers.openai.com/api/training/gpt-live/8-evaluating-gpt-live) also recommends repeated scenarios and evaluating conversation quality, latency, success and cost together.

| Script or scene | What success looks like |
| --- | --- |
| “Where does the shadow go?” then “Which side?” | Quick answer tied to the same reference. No unnecessary camera trip for general instruction. |
| On the same pear, show a hard boundary, say “Kaisa ban raha hai?”, soften it, then ask “Ab?” | The first answer identifies the boundary. The next one refers to the new evidence. Time from the change to the unprompted acknowledgement separately. |
| Mid-sentence interrupt with “Wait, I meant the shadow underneath.” | Old audio stops, new answer addresses the contact shadow, no old sentence resumes. |
| Say “I want to…” then pause 0.4, 0.9 or 1.6 s and finish “…go back to the shading.” | No jump during the hesitation. Exactly one correct action afterwards. |
| Play pencil scratches, cough, “hmm”, conversation nearby and a direct “stop” over instruction | Ignore the first distractions, respect the stop. Score accidental ducking separately from cancelling. |
| Hide the paper, uncover a half-drawn circle, then complete it without speaking | No invented criticism or early praise. Acknowledge the completed feature once after the hand clears. |
| Shift the page, add a small lower lash, then erase it | No old-frame advice. Track small-detail misses, crop failures and abstentions. |
| Drop the network mid-tip, switch language, return to the lesson, finish, revisit the suggested step | No duplicate audio or navigation, no stale review. Pause and reconnect outcomes stay in the denominator. |

A record for each turn should contain an anonymous session ID, turn and look IDs, build, task, locale, device class, network condition, route, cold/warm flag, stage durations, outcome, correctness, false-stop flag and estimated spend. Keep transcripts, pictures, raw audio, tokens and provider identifiers out of the default export.

## Experiment register

**P0** means measure or test first. **P1** follows once the bottleneck has been located. **P2** covers more expensive alternatives, specialist cases and longer-term evaluation. Within each group, run controlled changes one at a time. The [filterable CSV](gpt-live-experiments.csv) contains the same IDs. All proposals preserve explicit camera and microphone permission, spending limits, an immediate Stop action and learner-controlled navigation.

### Measure the whole interaction

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 01 | P0 | Add an anonymous parent turn ID joining speech, check, photo, result, tip, audio and cancellation in the opt-in speed report. | Every attempt has one terminal outcome, including disconnects. |
| 02 | P0 | Record speech onset, last voiced frame, detected pause, final transcript, intent decision and any doubt wait. | Separate intentional waiting from recognition and network delay. |
| 03 | P0 | Mark tap, first usable frame, capture, encode, request, response, confirmation and verdict. | Find camera delay before and after the network call. |
| 04 | P0 | Mark first generated word, first safe clause, synthesis flush, first bytes, scheduled output and estimated device output. | Locate silent gaps. Calibrate against audible output on a phone. |
| 05 | P0 | Measure the first painted status, tip and highlight separately from speech. Label an acknowledgement separately from useful content. | No credit for a fast spinner or filler. Compare screen and voice skew. |
| 06 | P0 | Separate requested, automatic, confirmation, close-up and final checks in the report. Split questions, commands and follow-ups. | See the slowest path even when most actions are quick. |
| 07 | P1 | Time relay work with server-local durations and a shared anonymous ID. Measure round-trip time separately. | Avoid subtracting clocks from different machines. |
| 08 | P1 | Collect percentiles by device class, language, route, connection age and warm/cold state. Include failures, queue depth and stale drops. | Expose a slow minority without storing raw inputs. |
| 09 | P1 | Add a replay fixture with delayed, reordered, conflicting and missing vision or voice replies. | CI catches lost tips, stale speech, duplicate actions and timer regressions. |
| 10 | P1 | Track useful replies per minute, cost per successful correction and successful replies by deadline alongside medians. | A variant cannot win by dropping hard questions or buying unlimited calls. |

### Explicit feedback and the finished page

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 11 | P0 | Render a quiet checking state as soon as the learner taps. Keep the previous instruction legible. | Visible confirmation within 100 ms at p90, no extra taps. |
| 12 | P0 | Compare the current spoken clip with silence and a short cue only after 350, 500 or 750 ms of waiting. | Measure time to useful feedback and whether eyes-down learners feel ignored. |
| 13 | P0 | Cancel any pending cue when feedback is ready or the learner speaks. If a cue is already sounding, end at a clean boundary. | No double speech or clipped words, less waiting after a verdict. |
| 14 | P0 | Paint the validated localised tip as soon as the result is available, independently of speech playback. | Measure verdict-to-paint. Keep screen and spoken meaning identical. |
| 15 | P0 | Start preparing spoken feedback on a valid verdict while the audio channel is occupied. Play only if the turn still owns it. | Reduced verdict-to-audio, zero superseded feedback played. |
| 16 | P0 | Give every authored technique sentence a stable key. Look up approved local text before generating a translation. | Measure translation bypass rate and disagreement across 11 languages. |
| 17 | P0 | Pre-render frequent step-specific corrections and praise in the highest-traffic languages. Compare with on-demand speech. | Time to audible tip, download size, hit rate and native-speaker rating. |
| 18 | P1 | Warm only the current step's likely clips and adjacent step while idle. Cancel prefetch on step, voice or language changes. | Fewer cold misses without slowing the active check. |
| 19 | P1 | Deduplicate in-flight requests for identical authorised phrases and cache by text revision, voice, speed and language. | Fewer calls and no wrong-voice or outdated playback. |
| 20 | P1 | Show the review when ready, shorten the generic closing line if a review follows and cancel outstanding work on exit. | Time to first specific review, review abandonment and late speech after navigation. |

### Interruption and listening

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 21 | P0 | Record hands-free interruptions over quiet and loud instructions, both on phone speakers and headphones. | Measure from the learner's first voiced frame to actual silence. |
| 22 | P0 | Sweep 2–5 voiced frames separately with and without playback. Preserve the pre-roll for short initial consonants. | Find the fastest stop that meets false-stop and missed-interruption limits. |
| 23 | P0 | Compare instant mute with a brief drop in volume for weak events. Fully stop on sustained speech or an explicit stop. | Fewer cough-triggered cancellations with no delayed deliberate stops. |
| 24 | P0 | Recalibrate the echo estimate after volume, route, orientation or audio context changes. | Count self-triggered turns and missed soft interruptions. |
| 25 | P0 | Build a negative set with pencil scratching, erasing, tapping, fan noise, room speech and the app's own cached clips. | Report false ducks, false stops and replies per distraction type. |
| 26 | P1 | Distinguish “hmm”, agreement, self-talk and speech directed elsewhere from corrections to the guide. | Measure resumption quality, unwanted replies and direct question recall. |
| 27 | P1 | Cancel server generation, pending translation and queued audio together on interruption. Reject late binary chunks by turn. | No ghost speech. Check residual billed work after cancellation. |
| 28 | P1 | Remember the last clause actually heard. After a false interruption, resume at a sentence boundary when appropriate. | Avoid replaying an entire step or continuing a cancelled correction. |
| 29 | P1 | Test a tap-to-hush control and deliberate hold-to-talk mode for noisy rooms or unreliable detection. | Can learners recover in one action without disabling visual help? |
| 30 | P2 | Compare the current detector with a small on-device speech detector on the same labelled samples. | Adopt only if low-volume recall and false stops improve within CPU and battery limits. |

### Turn endings, recognition and commands

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 31 | P0 | Sweep the current 200 ms quiet threshold across 140, 200, 300 and 450 ms using matched pause recordings. | Plot useful response time against words cut off and accidental answers. |
| 32 | P0 | Use a short wait for a complete command and a longer one for unfinished phrases. Keep listening while deciding. | Faster clear commands, no extra mid-thought replies. |
| 33 | P0 | Replace the fixed 900 ms doubt wait with a tested confidence and completeness policy. Cancel it on resumed speech. | Time saved on uncertain turns without mistaken navigation. |
| 34 | P0 | Route clear requests for feedback directly after a reliable final transcript. Verify negation, quotes and ambiguous “right”. | Skip unnecessary intent work, keep “how do I shade?” as a question. |
| 35 | P1 | Benchmark an allowlist for unambiguous next, back, wait and repeat commands. Send uncertain cases to Prism. | Measure command latency and false advances on “don't go next”. |
| 36 | P1 | For supported streaming modes, use tentative text only to prefetch likely context. Commit actions on confirmed meaning. | Quantify head start, revisions and wasted computation. Verify provider support first. |
| 37 | P1 | Combine split utterances and corrections such as “next… actually go back”. Deduplicate simultaneous button and voice actions. | One intended transition and no transient unwanted step. |
| 38 | P1 | Test local speech-end signalling against provider-supported detection profiles in separate sessions. | Measure last word losses, endpoint delay and breakups by language. |
| 39 | P1 | Add drawing vocabulary, mixed Hindi-English, names of shapes, regional accents and short follow-ups to intent tests. | Track action confusion by language, especially Gujarati checks and Odia interruptions. |
| 40 | P2 | Handle a long explanation beyond the current 12 s detector limit as related segments. Preserve the fan-noise escape. | Long questions stay intact and persistent noise cannot lock listening. |

### Reasoning, context and wording

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 41 | P1 | Separate “how do I do this?” from “how does mine look?” and “can you see?”. Route each to the minimum sufficient evidence. | Correct answer type with fewer needless camera calls. |
| 42 | P1 | Keep a short in-memory record of the current step, last spoken clause, observed feature and suggested change. | Resolve “which one?”, “why?” and “now?” correctly after interruption. |
| 43 | P1 | Invalidate the previous observation after movement, step changes, occlusion or changed paper. Test tighter freshness than 20 s. | Reduce confident answers about an old page. |
| 44 | P1 | Prepare step context and common question answers at step entry. Reuse only factually invariant instructions. | Lower first useful word time without answering a different question. |
| 45 | P1 | Lead with the specific location and action. Compare one sentence against the current two-sentence maximum. | Time until a learner can act and correct recall without repetition. |
| 46 | P1 | Try sending one complete short clause to synthesis before a full sentence. Respect Indic punctuation, numbers and unfinished negations. | Faster first useful speech with intact pronunciation and meaning. |
| 47 | P1 | Stream validated text to the caption when the corresponding clause is released to speech. | Reduce blank screen time and discordant captions after cancellation. |
| 48 | P1 | Compare smaller supported classifiers or models on routine questions with escalation for complex ones. | Cost, time and reviewer-rated factual quality by task. |
| 49 | P2 | For slow reasoning, keep a separate cancellable task while the learner can ask a follow-up or change direction. | No blocked controls, redundant acknowledgements or out-of-order answers. |
| 50 | P2 | Offer a short “why that helps” follow-up on request using the exact last observation. | Measure learning and repeated questions without lengthening default tips. |

### Voice synthesis and playback

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 51 | P0 | Compare exact authored text sent directly to Bulbul with the generated translation route for the same tip. | Separate model wait from synthesis and verify equivalent meaning. |
| 52 | P1 | Sweep Bulbul buffer size, chunk length and first flush boundary within supported settings. | First audio, underruns, naturalness and total synthesis cost. |
| 53 | P1 | Measure leading silence and loudness in cached clips by locale. Trim only verified silent padding with a small speech margin. | Earlier audible onset without clipped consonants or volume jumps. |
| 54 | P1 | Tune Web Audio's 20 ms scheduling lead against observed jitter and queued audio on each route. | Smooth first syllable with low interruption tail and no underruns. |
| 55 | P1 | Profile reconnecting synthesis after each cut. Compare reuse or prewarming where the provider guarantees isolation. | Faster reply to an interruption with no previous turn leaking through. |
| 56 | P1 | Test a short overlap-free pause before the “say next” prompt. Skip repeated prompts once the learner knows the control. | Less time occupied by housekeeping and fewer interruptions of a new question. |
| 57 | P1 | Unify interruption, queue and timing semantics for live streaming, prepared MP3s and the fallback audio path. | Same stop behaviour when the microphone or connection fails. |
| 58 | P1 | Check code-switched pronunciation of light, shade, edge, left and right with native speakers. | No misunderstood direction or unexpected voice change within a lesson. |
| 59 | P2 | Offer user-controlled speaking rate and instruction length independently of turn timing. | Measure comprehension, requests to repeat and preferred pace. |
| 60 | P2 | Compare buffered-source playback with an AudioWorklet queue under heavy camera processing. | Keep the simpler design unless audio gaps, CPU or scheduling delay improve. |

### Getting a useful camera frame

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 61 | P0 | Timestamp the last relevant mark, hand departure, stillness decision and next model call separately. | Identify how much of the pause is detection, rate limiting or inference. |
| 62 | P0 | Test shorter holds against the current 900 ms motion plus 600 ms stillness policy. Use a longer hold for blur or shake. | Earlier clear capture with no rise in obscured frames. |
| 63 | P0 | Score focus, exposure, obstruction and page coverage locally. Select the clearest recent post-change frame in memory. | Reduce retakes and wrong advice under a hand. Discard frames immediately on stop. |
| 64 | P0 | Schedule confirmation from the next independently clear frame after change. Compare 0.5, 1, 1.5 and 2.5 s spacing. | Keep two agreeing observations. Measure early judgements and calls per minute. |
| 65 | P0 | Prioritise a direct question over a background look. Reuse work only if the frame and requested step are still valid. | Prevent request queues and stale answers to “now?”. |
| 66 | P1 | Detect meaningful changes inside the paper region, compensating for camera shake, hand shadows and exposure drift. | Ignore moving desks and avoid sending duplicate unchanged pages. |
| 67 | P1 | Run image resizing, contrast and encoding off the UI thread where supported. Retain the current fallback. | Compare long tasks, dropped audio frames and capture-to-upload time. |
| 68 | P1 | Benchmark small, normal and detailed crops per feature. Keep the close-up path for tiny lashes when it improves precision. | Bytes, model time and correctness for thin lines, pale shading and highlights. |
| 69 | P1 | Serve the versioned step reference from trusted server assets after verifying pixel parity with the client's picture. | Avoid repeated reference uploads and preserve the existing real-render accuracy. |
| 70 | P2 | Compare encoded binary photo upload with base64 JSON. Retain size limits, type checks and server-side validation. | Measure upload time, memory and quality on slow mobile uplinks. |

### Feedback quality and speaking up unasked

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 71 | P0 | Separate evidence collection from permission to speak. Queue a supported change briefly, then revalidate it at a natural pause. | Reduce time from visible improvement to useful feedback without talking over the learner. |
| 72 | P0 | Create reviewer-labelled pairs of before and after pages for every step, with clear, ambiguous, unfinished and obscured examples. | Measure precision and recall for the actual new rubric before trusting faster automatic tips. |
| 73 | P0 | Score “complete” and “could be improved” independently. Include examples where the whole pear is present but shading is flat. | No wrong completion block and no generic praise masking a useful change. |
| 74 | P1 | Track the specific feature the learner is improving. Say what visibly changed once, only if before and after agree on the feature. | Correct follow-ups per real improvement, false improvement claims and repeated tips. |
| 75 | P1 | Support an explicit “let me know when…” request until matched, cancelled, or the step changes. | Measure detection delay and unsolicited chatter on unchanged paper. |
| 76 | P1 | Require a clear view for praise and corrections. Offer one concrete camera adjustment for glare, blur or cropping. | Lower invented feedback and time until a usable view returns. |
| 77 | P1 | Recheck conflicting judgements with a capped retry and backoff. Avoid treating two nearly identical frames as independent evidence. | Fewer oscillating tips, repeated spend and false positives. |
| 78 | P1 | Validate that the orange guide highlight identifies the feature the words describe. Test both camera orientations. | Fewer wrong-side corrections and less time locating the requested change. |
| 79 | P1 | Offer quiet, on-request and proactive teaching preferences. Tune idle prompts, cooldowns and the grace period by preference. | Measure perceived pressure, interruptions per minute and completion. |
| 80 | P2 | Compare the final review against people who draw well. Let learners retake a bad final image and retry the suggested step from the review. | Better final-photo coverage and measurable improvement on the chosen skill. |

### Transport, startup and resilience

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 81 | P1 | Measure permission, pass, camera readiness, voice connection and first instruction separately. Parallelise independent work after consent. | Time to first usable step and first successful voice command. |
| 82 | P1 | Compare connection reuse, safe prewarming and region placement for app, relay and Sarvam from target Indian networks. | Isolate handshake, server cold start, round trip and service time. |
| 83 | P1 | Test adaptive uploading under congestion. Prioritise audio and controls, cap image backlog and coalesce obsolete photos. | Speech p90, stale image count and data per minute under loss. |
| 84 | P1 | Apply abort signals and independent deadlines to superseded fetches and model streams where supported. | Stop abandoned work, measure cost and ensure cancellation never cancels a newer turn. |
| 85 | P1 | Exercise the 200 s rotation, five-minute boundary and pass renewal during speech, checks and long periods without silence. | No lost turns, duplicate voices or surprise reset at handoff. |
| 86 | P1 | Simulate airplane mode, Wi-Fi to mobile handover, throttling, rate limits and partial loss of one service. | Preserve step, cached instructions and control. Measure time to useful recovery. |
| 87 | P1 | Test lock/unlock, route changes, incoming calls, camera switching and returning from the background on mobile. | No silent audio context or unintended capture. Resume only with the appropriate permission. |
| 88 | P1 | Cap background looks by per-session spend and battery state. Preserve the learner's explicit check budget where possible. | Estimate ₹ per minute and per successful correction, battery drain and thermal slowdown. |
| 89 | P2 | Compare transport alternatives with a controlled prototype only if timing shows network stalls dominate. Include WebRTC media and a separate control channel. | Quantify loss resilience, relay complexity and provider compatibility before a rewrite. |
| 90 | P2 | Benchmark a continuous-video reference client separately against selective photos, with equivalent consent and retention limits. | Determine whether extra visual context improves timing and accuracy enough to justify bandwidth and cost. |

### Head-to-head testing and release decisions

| ID | Priority | Change to test | Measure or protect |
| ---: | --- | --- | --- |
| 91 | P0 | Run the matched phone scenarios above against ChatGPT Voice. Record exact version, tier and settings for each run. | A credible baseline for ordinary answers, interruptions and visual feedback. |
| 92 | P0 | Measure false praise, false correction, missed tips, generic answers and justified silence with blinded reviewers who draw well. | Speed gains count only for correct, useful feedback. |
| 93 | P1 | Repeat a subset on a separately configured GPT‑Live‑1.2 API client with fixed backend and low, medium and high eagerness. | Distinguish product behaviour from configurable model behaviour. |
| 94 | P1 | Test all 11 languages with fluent speakers, different accents and intra-sentence switching. Score scripts and speech separately. | Report worst-language timing, meaning errors and pronunciation alongside pooled performance. |
| 95 | P1 | Recruit beginners and experienced sketchers. Include eyes-down use, captions, larger text and a screen reader. | Measure understanding, autonomy, time to fix and how often learners look away from the paper. |
| 96 | P1 | Run 10–20 minute sessions on ordinary phones under different light, battery and network conditions. | Catch drift, degrading audio, memory growth, heat and forgotten context. |
| 97 | P1 | Classify all overlaps, timeouts, unanswered questions and cancelled turns before computing latency. | Publish the denominator, failure share and success by deadline for each condition. |
| 98 | P1 | Add deterministic replay budgets to CI and keep live-service measurements in a separately authorised scheduled suite. | Fail reproducible regressions without making CI dependent on service variability or credentials. |
| 99 | P2 | Run small randomised releases with separate switches for acknowledgement, speech detection, visual timing and clip caching. | Identify the cause of gains. Roll back on quality, cost, privacy or reliability regressions. |
| 100 | P2 | Repeat the comparison after model, OS, browser, provider or lesson changes. Publish the scripts and anonymised aggregates with the date. | Keep parity claims scoped to a reproducible configuration. |

### Implementation references for the experiments

[The Sarvam speech-to-text comparison](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/which-api-to-use) describes final transcript behaviour by API. Treat interim text as a conditional experiment. [Sarvam's speech streaming reference](https://docs.sarvam.ai/api-reference/text-to-speech/stream) and [Bulbul guidance](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/bulbul-v3-best-practices) document flushing and buffering. Test their effect on actual sentences and voices. Keep provider credentials on the server.

The strongest opportunity to outperform a general guide here is the known lesson. The reference, current step, feature names, authored feedback and likely next action are already available. Prepare those in advance, spend the wait on understanding the new pencil marks, and let the learner keep drawing in peace.
