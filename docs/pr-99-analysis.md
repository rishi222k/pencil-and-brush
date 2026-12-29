# Lesson reliability after PR #99

This follow-up targets `dev` at `0149c2e`. It reviews [PR #99](https://github.com/rishi222k/pencil-and-brush/pull/99) against the [29 December phone evidence](https://github.com/rishi222k/pencil-and-brush/tree/966f457/phone-tests). The recordings were private. I used the published transcripts, photos and logs. I did not repeat the physical iPhone sessions.

## What matters for submission

The highest risk is premature praise. Two models looking at the same photo can agree on something that was already on the page. Another risk is a learner waiting indefinitely for a fine mark to be recognized. Keep the explicit Next control available. In particular, test Hand steps 3 and 4, Eye steps 2 and 7, and a conversation in the room on the actual device before relying on hands-free progression.

## Measurements

* A local replay of all 15 published photos made 16 successful requests through the check and final-review routes with the configured Sarvam service. The same thumb photo was also tested as the start of Hand 4. All three hand-over-paper frames became covered with completion withheld, all four Eye 2 circle photos passed, the missing fold failed and the drawn fold passed. The crooked third finger was named. Both incomplete Hand 4 examples stayed open. The finished hand received two supported compliments, no empty-palm criticism and a 90% estimate.
* A separate stress test rendered the current and previous stages of all 62 steps in 13 lessons with the lab photo generator, at 40% drawing scale and 960 pixels. Using the live parts check and second opinion, 59 of 62 completed steps passed and 60 of 62 previous stages were rejected. Both models accepted untouched Feather 4 and Shell 6. A 1280-pixel repeat of the five problematic pairs recovered Eye 7, which already uses that resolution on a fast connection. Heads 5 and Hand 3 still missed. Both false positives persisted. These are individual photo outcomes. The lesson also checks for progress before advancing.
* These samples differ from the original PR's. They cannot establish a change in overall accuracy, a device latency improvement or a guarantee against future model errors.

### What happened when the same answers were repeated

I replayed the recorded completion, hand, progress, need and confirmation fields through `begin` and `decide` for each step separately. Each run allowed 70 seconds, with 50 ms ticks, 1.8 seconds for speech and the recorded photo response time. The three scenarios held the previous page still, kept a hand over the drawing while reporting a confident completion, or simulated drawing from second 3 to second 10 followed by a settled change at 10.2 seconds. Eye 7 used the existing high-resolution capture. This isolates progression. It omits free-form coaching, real camera jitter, network contention and carry-over between steps.

The first replay exposed a separate bug. Untouched Ball 3 and Pear 4 each returned half done with a request for more shading. After one reminder, the lesson could treat silence as acceptance and move on. The regression test in [vision.test.ts](../tests/vision.test.ts) failed before the fix. On a later step the app now requires evidence of work before it can accept an incomplete result after advice.

On replay after the fix, **none of the 62 untouched steps or 62 covered steps received praise or advanced**. Of the 62 drawing runs, 60 advanced automatically. Heads 5 and Hand 3 offered Next and advanced when it was pressed. None advanced before the simulated drawing finished. These are state-machine results, not 186 independent live sessions.

## Findings and changes

| User experience | Finding and follow-up |
| --- | --- |
| Steps passed under a hand | Three real frames returned both hand present and complete. A stationary hand could previously count after six seconds. The route, live decision logic and manual check now withhold completion. A hand crossing the drawing no longer triggers a background page-loss warning. A direct request still gets an answer. |
| A crooked finger or missing part was ignored | An optional correction could coexist with a completed step. Required missing parts now block completion. Close-ups that fail or give a tie cannot unlock single-photo approval. Missing parts take precedence over refinements. |
| Small sketches were missed | A fixed contrast cutoff lost thin pencil and a relative size threshold dropped separated details. The crop now accounts for local noise and includes small groups of marks. A broad shadow, ruled paper or several sketches can still make a crop less useful. |
| Long pauses or jumping ahead | The original trace for Hand 2 had a 32.5 second gap between finishing and acknowledgement. Wait for a settled camera change or progress from a valid baseline. For Hand 4, Feather 4 and Shell 5–6, elapsed time alone cannot validate a step. Explicit Next still works. |
| Acknowledgements and room speech moved the lesson or switched language | Reject incidental speech before changing language and carry that decision through the client. Keep direct questions and brief agreement just after praise. Distinguish explicit completion from a request to wait and respect a learner saying work remains. |
| Unreliable final criticism | Disagreement could be turned into praise. A failed second opinion could restore an unsupported criticism. Omit uncertain points, keep supported observations and omit a score with too little evidence. |
| An outline was accepted before tracing | Flattening the photo can blur the distinction between light and retraced strokes. Use the original strokes and check the thumb separately in the same comparison request. |
| A third learner could run out of checks | Share the rolling minute among active visitors, reserve room for direct questions and respect the retry delay. This limit is local to one server process. Existing reservations cannot be reclaimed when somebody joins late. |
| Written advice vanished when speech failed | The production Chrome test reproduced this on Pear. A local trace saw the tip at 04.576 and step 2 at 04.921 of the same minute, about 345 ms apart. The automatic transition treated the absence of audio as the end of speech. Allow 2.5–8 seconds to read a fallback observation, depending on length. Next, a new question or leaving still interrupts it. |
