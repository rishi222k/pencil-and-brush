# Lesson reliability after PR #99

This follow-up targets `dev` at `0149c2e`. It reviews [PR #99](https://github.com/rishi222k/pencil-and-brush/pull/99) against the [29 December phone evidence](https://github.com/rishi222k/pencil-and-brush/tree/966f457/phone-tests). The recordings were private. I used the published transcripts, photos and logs. I did not repeat the physical iPhone sessions.

## What matters most

The highest risk is premature praise. Two models looking at the same photo can agree on something that was already on the page. Another risk is a learner waiting indefinitely for a fine mark to be recognized. Keep the explicit Next control available. In particular, test Hand steps 3 and 4, Eye steps 2 and 7, and a conversation in the room on the actual device before relying on hands-free progression.

## Measurements

* A local replay of all 15 published photos made 16 successful requests through the check and final-review routes with the configured Sarvam service. The same thumb photo was also tested as the start of Hand 4. All three hand-over-paper frames became covered with completion withheld, all four Eye 2 circle photos passed, the missing fold failed and the drawn fold passed. The crooked third finger was named. Both incomplete Hand 4 examples stayed open. The finished hand received two supported compliments, no empty-palm criticism and a 90% estimate.
* A separate stress test rendered the current and previous stages of all 62 steps in 13 lessons with the lab photo generator, at 40% drawing scale and 960 pixels. Using the live parts check and second opinion, 59 of 62 completed steps passed and 60 of 62 previous stages were rejected. Both models accepted untouched Feather 4 and Shell 6. A 1280-pixel repeat of the five problematic pairs recovered Eye 7, which already uses that resolution on a fast connection. Heads 5 and Hand 3 still missed. Both false positives persisted. These are individual photo outcomes. The lesson also checks for progress before advancing.
* These samples differ from the original PR's. They cannot establish a change in overall accuracy, a device latency improvement or a guarantee against future model errors.

### What happened when the same answers were repeated

I replayed the recorded completion, hand, progress, need and confirmation fields through `begin` and `decide` for each step separately. Each run allowed 70 seconds, with 50 ms ticks, 1.8 seconds for speech and the recorded photo response time. The three scenarios held the previous page still, kept a hand over the drawing while reporting a confident completion, or simulated drawing from second 3 to second 10 followed by a settled change at 10.2 seconds. Eye 7 used the existing high-resolution capture. This isolates progression. It omits free-form coaching, real camera jitter, network contention and carry-over between steps.

The first replay exposed a separate bug. Untouched Ball 3 and Pear 4 each returned half done with a request for more shading. After one reminder, the lesson could treat silence as acceptance and move on. The regression test in [vision.test.ts](../tests/vision.test.ts) failed before the fix. On a later step the app now requires evidence of work before it can accept an incomplete result after advice.

On replay after the fix, **none of the 62 untouched steps or 62 covered steps received praise or advanced**. Of the 62 drawing runs, 60 advanced automatically. Heads 5 and Hand 3 offered Next and advanced when it was pressed. None advanced before the simulated drawing finished. These 186 cases reuse model answers and measure the decision logic only.

## Findings and changes

| User experience | Finding and follow-up |
| --- | --- |
| Steps passed under a hand | Three real frames returned both hand present and complete. A stationary hand could previously count after six seconds. The route, live decision logic and manual check now withhold completion. A hand crossing the drawing no longer triggers a background page-loss warning. A direct request still gets an answer. |
| A crooked finger or missing part was ignored | An optional correction could coexist with a completed step. A missing finger now keeps the step open. Other missing parts are mentioned. Close-ups that fail or give a tie cannot unlock single-photo approval. Missing parts take precedence over refinements. |
| Small sketches were missed | A fixed contrast cutoff lost thin pencil and a relative size threshold dropped separated details. The crop now accounts for local noise and includes small groups of marks. A broad shadow, ruled paper or several sketches can still make a crop less useful. |
| Long pauses or jumping ahead | The original trace for Hand 2 had a 32.5 second gap between finishing and acknowledgement. Wait for a settled camera change or progress from a valid baseline. For Hand 4, Feather 4 and Shell 5–6, elapsed time alone cannot validate a step. Explicit Next still works. |
| Acknowledgements and room speech moved the lesson or switched language | Reject incidental speech before changing language and carry that decision through the client. Keep direct questions and brief agreement just after praise. Distinguish explicit completion from a request to wait and respect a learner saying work remains. |
| Unreliable final criticism | Disagreement could be turned into praise. A failed second opinion could restore an unsupported criticism. Omit uncertain points, keep supported observations and omit a score with too little evidence. |
| An outline was accepted before tracing | The first version of this follow-up compared the original strokes and held the step open. On photos of a real page it gave a finished outline 0.84 to 0.91 for "not traced", as much as the light sketch before it (0.88 to 0.92), so it would have kept that person on the step. The earlier comparison on the flattened page separates the two (0.77 before, 0.07 to 0.23 after) and stays. The thumb is now looked at on its own, and is only mentioned. |
| A third learner could run out of checks | Not solved here. Sharing the rolling minute among active visitors was tried. With a second visitor, one person's app then stopped looking for 11 seconds after they had finished (17.6 seconds to move on, against 6.7). It is held back for a follow-up. |
| Written advice vanished when speech failed | The production Chrome test reproduced this on Pear. The tip was visible for about 345 ms in a local trace. The automatic transition treated the absence of audio as the end of speech. Allow 2.5–8 seconds to read a fallback observation, depending on length. Next, a new question or leaving still interrupts it. |

## Added on top: the hand is measured, and each part is looked at on its own

**A hand at the drawing.** In a real lesson the app counted four fingers while the fourth was still being drawn. The model had not reported the hand, and filled in what it hid. So [the photo itself is measured](../src/server/touch.ts) as well: next to paper in the same light, skin is always much warmer in colour, and pencil and shadow are not. When the model and the measurement both see a hand, there is no verdict until it lifts. When only one of them does, the step waits until nothing has moved for six seconds, so a wooden pencil on the page leaves nobody stuck. This holds for every step of every drawing. On 21 photos from two earlier lessons all five with a hand were found, with no false alarm on the other 16, and none on 62 generated pages, on a wooden table. On frames from a third lesson it missed some hands beside the drawing, which is why two photos are needed whenever a hand is near. All of these show one person's hand. The tests add four skin tones and warm light, on generated pages.

**Small misses.** "Shade the right side" is one instruction, and a look at the whole page says yes as soon as most of it is done. A thumb without any grey was called finished that way. In the last step of the hand, [every part is now held next to the same part of the picture](../src/server/spots.ts). On that page the thumb gave 0.94 for "still white" and the shaded parts at most 0.80, and the limit is 0.88. On an earlier page the first finger gave 0.98, and it was white. A third page, with a little shading everywhere, stays at 0.79 and nothing is said. It is mentioned once and never holds the step open. The final page says it too.

The same check for the heads, the body and the eye worked on generated pages, but nobody has tried it on real ones, so it is held back. So is the outline of the thumb in step 4, which rests on one photo.

## Decisions behind the fixes

**When is one photo enough?** In [the progression rules](../src/live/decide.ts), an ordinary step can take the fast path on a current, well-lit, clear photo when the second check supports it. A tie or a missing close-up does not supply that confirmation. Hand 4, Feather 4 and Shell 5–6 take the more conservative path on automatic checks. We kept the local change detector because it can reject an unchanged page without another upload. It can still mistake camera movement for work. Measuring darkness alone is also sensitive to exposure and angle. The Hand 4 samples do not validate every possible gap in an outline.

**How much of the wait is recoverable?** The original [simulated Hand trace](https://github.com/rishi222k/pencil-and-brush/blob/966f457/phone-tests/lessons/hand-before.log) shows why capture time and response time matter. A 150 ms trigger can photograph a page before the local detector, which needs 180 ms and samples every 100 ms, reports a settled change. We allow 250 ms before the early look. A covered frame never sets the baseline. The first clear reading establishes it, and later improvement can count even when the small local image misses pencil. A user saying the step is unfinished clears previous progress. Manual Next bypasses the wait.

**What about tiny marks and camera warnings?** The [crop tests](../tests/zoom.test.ts) exercise one-pixel pencil, two separated groups, a speck, ruled paper, a shadow and hands. Shell 1–2 and Heads 2 passed the small still-image replay. That leaves the original moving-phone stalls unverified. The original reports counted 22 page-loss events in each of two lessons. They do not tell us which frames involved a hand. The app now records these separately. Background page-loss warnings require two consecutive non-hand misses. A direct check still gives feedback immediately.

**Why keep the speech threshold?** The [published utterances](https://github.com/rishi222k/pencil-and-brush/blob/966f457/phone-tests/checks/meant-for-the-app.txt) are too few to calibrate a new cutoff across speakers and languages. Keep 0.35 and handle the observed fragments, including “Haan bol” and “Haan. Mainne yahan par”, before a language change or lesson action. The [voice tests](../tests/talk.test.ts) cover intentional requests alongside room speech. They cannot establish real microphone accuracy. A clear command spoken by someone nearby may still be mistaken for the learner.

**How reliable is the final estimate?** The original Hand frame yielded two positive findings, one partial and one negative. The second model contradicted both concerns. The old conversion promoted both to positives. The [review logic](../src/live/after.ts) now excludes uncertain points and hides the estimate if fewer than half the points can be scored. The 90% result is the product's capped estimate from two supported points, not a measured accuracy rate. A real flaw may be omitted. Older callers that omit the reference image still use the single-model path.

**What happens with three learners?** Two can draw at the same time. A third may have to wait for the closer checks, as before. The shared budget needs more work before it is an improvement for everybody.

## To try on a real phone

1. Place the phone on a stable support. On Hand 2, stop with a finger covered for ten seconds, then uncover a missing finger. Expect no automatic praise while covered. Say “one finger is left” and check that the step stays open.
2. On Hand 4 leave the thumb untraced, ask for a check, then trace it. Try Eye 2 small, and Shell 1–2 on a tilted page. If the guide keeps missing a completed mark, bring the page closer or use Next.
3. Have a nearby person speak the two recorded fragments. Then ask a direct question and request a language switch. Verify that only the intended request changes language.
4. Finish a shaded hand. Check that the review avoids an empty-palm claim. On a slow connection, verify the fallback words remain readable and manual Next still responds.
