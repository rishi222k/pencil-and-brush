# Pencil and Brush · Team 2B

**Track** — Learn a New Skill

**Team** — Rishi Raghu and Prithvi Raghu

**Project** — [Source](https://github.com/rishi222k/pencil-and-brush) · [Public app](https://pencil-and-brush.vercel.app)

## Short description for the judges

A beginner following a drawing video can see the teacher's paper. The teacher cannot see theirs. When the pear looks flat, the beginner has to guess which line or shadow to change.

Pencil and Brush turns a phone on a stand into a drawing tutor. Draw on paper, ask a question with your hands busy and interrupt the answer if you need to. The app can point to one part of your drawing and explain what to try next. Start with a pear for light and shadow, then try a feather, a shell or an eye. Every drawing is open from the start, and there is no score.

## How it works

We wrote the steps and drew the reference pictures. Each step names the parts to look for. The browser detects movement and sends selected stills alongside the reference to Gemma on Sarvam Token Factory. For automatic feedback, the app waits for two checks to agree. If the page is hidden, the learner can uncover it and ask again.

Speech uses a separate live connection. Local voice detection stops playback as soon as someone interrupts. Saaras transcribes speech and Prism identifies the request. Sarvam 105B answers drawing questions using the current step and recent observations. Bulbul can begin speaking before the whole reply is ready. Prepared instructions use recordings where available and Sarvam Translate for missing translations. The app decides when the step changes. The learner can always use Next.

See the [architecture diagram](../README.md#how-the-live-lesson-works), [lesson design and measured limitations](path.md#what-the-camera-can-and-cant-see) and [test procedure](lesson-trials.md).

## Suggested 90-second demo

Use a real beginner, pencil, blank paper and a phone on a stand. First let the learner finish **without coaching**. Use the outline below to choose footage from the session or plan a separate narrated take. Obtain consent before recording or sharing anyone's voice, hands or screen.

| Time | Show | Suggested words or action |
| --- | --- | --- |
| 0–10 s | Phone and paper together | “When I learn from a video, the teacher never sees my page. What if I could ask about the drawing in front of me?” |
| 10–23 s | Choose Pear and Begin. Keep both hands and the screen visible. | Let the tutor give the first instruction. Start with the large circle. |
| 23–40 s | Ask for feedback with the smaller circle still missing. | “Is this right?” Keep the actual response and wait in the video. Show the learner acting on the hint. |
| 40–57 s | Add the second circle and outline. Ask about the light source. | “Where should the shadow go?” Interrupt the answer with “हिंदी में बताइए” and let the tutor respond. |
| 57–72 s | Show the light and dark sides being shaded. | Ask for the next step once. Show a single advance. Label any cut that skips drawing time. |
| 72–90 s | Finish, hold up the page and return to the path. | “I drew this on paper. The app remembers what I finished, and the next drawing teaches a new skill.” |

**Recording plan.** Use a second camera to frame the hand, phone and paper together. Check that pencil marks are readable, notifications are hidden and the tutor and learner are audible. Keep the original audio and timing around questions, corrections and interruptions. Add subtitles for the language switch. If a correction fails, log it and retake the sequence live. Never pass off a simulation as a phone trial. Keep raw files and reports outside the public repository.

## Evidence to collect before release

- [ ] **Rishi · phone and laptop** — Follow the [three stand positions](lesson-trials.md#one-drawing-three-stands), pick the best repeatable position, test the laptop and note speaker echo and actual reply delays. Save the `?speed` reports privately. See #1, #7 and #13.
- [ ] **Rishi · real paper** — Compare strong and weak shading in bright and dim light. Label the darkest area, untouched highlight and stroke direction before asking. Count correct, wrong and uncertain responses separately. The Feather's fourth step, the Shell's last step and the thin rim of the Eye need particular care. See #4.
- [ ] **Team · beginner** — A new learner completes a whole drawing unaided. Record the device, lesson and any intervention. Film the demo with permission after the run works. See #9 and #12.
- [ ] **Team · languages** — For each of the 11 languages, record whether a fluent speaker can ask a question, interrupt, say “next” once and follow the captions. Flag unverified languages in the submission. See #11.
- [ ] **Prithvi · verification** — Run `npm run check` on the candidate commit. Compare the report with the behaviour on screen and file reproducible problems. Keep simulation, recorded speech and live phone results separate.

## Submit by 28 December, 8 pm IST

The team target leaves 29 December as a buffer. The [official hackathon FAQ](https://www.sarvam.ai/year-end-hackathon/faq) gives the cutoff as **midnight between 29 and 30 December 2026, IST**. Check the organisers' Discord for the final submission instructions. The progress form is for leaderboard updates only.

- [ ] Rishi reviews the changes, chooses the release commit and confirms its checks pass.
- [ ] Open the public URL in a signed-out browser. Confirm it shows all four drawings, allows the camera and answers a spoken question. A protected preview or the earlier Fish build is unsuitable for the demo.
- [ ] Check the available credits and server settings privately. Keep provider keys, local recordings and reports out of the submission.
- [ ] Verify that the public repository, README, screenshots and demo video open without a login. Watch the video once with sound and check the captions.
- [ ] Confirm the form's current requirements, team name **2B**, both teammates, track and problem statement. Include the source, live URL and consented video links. Describe only results supported by the evidence above.
- [ ] Submit through the organisers' final channel and save the confirmation privately. Use the buffer for a final link check and any permitted corrections.
