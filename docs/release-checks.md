# Checking a release

Record the commit, browser, device, drawing and language for each run. Keep reports and raw notes on your computer. Separate simulated results from real paper and real speech.

## Run the automated checks

Use Node 24 from the repository root. Run `npm ci` once after cloning, then `npm run check`. That builds the production app and runs the tests, including [report analysis](../tests/report.test.ts) and [network recovery](../tests/network.test.ts).

To run the optional Chromium checks, install the browser driver separately in the ignored lab folder. The first two commands are one-time setup.

```sh
npm install --prefix lab/out/browser --no-save --package-lock=false --ignore-scripts --no-audit --no-fund playwright-core@1.58.2
node lab/out/browser/node_modules/playwright-core/cli.js install chromium
node --no-warnings --test --test-timeout=90000 lab/browser.mjs
```

Rebuild after application changes. The [runner](../lab/browser.mjs) starts and stops its own production server on 127.0.0.1, port 46321. Set `QA_PORT` to another free port if needed, and `QA_CHANNEL=chrome` to use the Chrome you already have. It substitutes browser devices and server replies, so no keys or paid requests are needed.

- Both 360 × 740 and 1366 × 768 exercise all thirteen drawings, the menu, Replay, the final look, Back, Next, Finish, download and refresh.
- The first visit, the last page and their buttons are checked at 360 × 640 too. The first visit and the drawing screen are also checked with the phone turned sideways, and with the screen turned by its own button.
- Separate runs cover a failed check followed by a retry, a late check after moving on, a voice disconnect, Hindi script switching, denied permissions and a normal visit without a report.
- Browser automation checks whether the guide draws and the controls work. Judge drawing accuracy, spoken language, actual delay and speaker echo in person.

## Compare phone reports

Follow the [three stand positions](lesson-trials.md#one-drawing-three-stands). Save the downloads under different names in a private folder. Compare the same drawing, device, language, speaker volume and lighting. Keep the order of inputs in your notes.

```sh
node --no-warnings lab/report.ts lab/out/front.json lab/out/side.json lab/out/overhead.json
```

Substitute the actual file paths. [The analyser](../lab/report.ts) reads local JSON and prints numbered trials followed by a combined total. It excludes filenames and free text. An invalid file stops the comparison and identifies its input number. Supply each run once.

1. Look for unanswered questions, failed connections, drops and interrupted speech. Verify each interruption was intentional. A quiet session with no questions cannot demonstrate a fast reply.
2. Compare `replyMedianMs` and `replyMaxMs`. The median pools individual answers across runs. Timing ends when audio is queued. Record how long it actually takes to hear it.
3. Compare valid, failed, timed-out and abandoned checks. A valid response can still be wrong. A check abandoned after pressing Next is expected. The camera mean weights each run's rounded average by valid check count. Missing measurements are `null`.
4. Prefer the setup that produces correct hints and works twice in a row. Keep examples of wrong hints and missing replies for follow-up. For definitions see [the report fields](lesson-trials.md#reading-the-report).

### Estimate credit use

`estimatedInr` sums the estimates saved by the app. `estimatedInrPerMinute` divides by the total time in minutes. `cameraAtCurrentRatesInr` prices the camera looks again using [the current project rates](../src/lib/prices.ts). Most checks are one look, and the Eye's last step makes three. Downloads from before looks were counted are priced at one look for each check. The camera estimate is already part of the session total. Adding it again would double count it.

For example, with the current assumptions, a five-minute lesson might use the following. These are illustrative inputs.

| Activity | Estimated INR |
| --- | ---: |
| 30 camera comparisons at ₹0.03 | 0.90 |
| 60 seconds of submitted speech at ₹30 per hour | 0.50 |
| 8 intent requests at ₹0.01 | 0.08 |
| 4 generated answers at ₹0.02 | 0.08 |
| 200 generated speech characters at ₹0.002 | 0.40 |
| **Total** | **1.96** |

At that usage, three rehearsals would cost about ₹5.90. Recorded clips need no new synthesis. Missing translations, failed requests, partial replies and provider rates can change the actual charge. The camera price is measured and rounded up ([how](while-you-draw.md#what-it-costs)), and remarks about the page add to it. Check the provider dashboard before and after an isolated live trial before budgeting more runs. Server limits can apply separately on each instance.

## Check all 11 languages with fluent speakers

Copy this table into private notes. Use **pass**, **fail** or **untested** in each cell. Start with Pear in the chosen language. Ask the speaker to use natural phrasing.

1. Ask where the shadow goes. Check whether the answer is relevant, understandable and in the selected language.
2. Interrupt the answer with a new question. Confirm playback stops and the new question gets an answer. Listen for the app answering its own speaker.
3. Say “next” once and “go back” once. Each command should move one step. A question or camera check should leave the step alone.
4. Compare the instructions and spoken words. For each non-English language, switch from English letters to its own script and back. Check readability and clipping on a small phone. Buttons stay in English by design.

| Language | Answer and voice | Interrupt | Next and back | Captions and script | Notes |
| --- | --- | --- | --- | --- | --- |
| Bengali | | | | | |
| English | | | | | |
| Gujarati | | | | | |
| Hindi | | | | | |
| Kannada | | | | | |
| Malayalam | | | | | |
| Marathi | | | | | |
| Odia | | | | | |
| Punjabi | | | | | |
| Tamil | | | | | |
| Telugu | | | | | |

Also switch between English and Hindi by voice mid-step. Check the next spoken line and caption together. A script toggle should change only the writing.

## Check real paper and rehearse the demo

- Leave one circle of the Pear half drawn and ask for a check. The lesson must not go on. Finish it and rest your hand: it must go on by itself within a few seconds, also with a hand over the page. Try Feather, Shell and Eye on real paper too.
- Compare strong and weak shading in bright and dim light. Label the darkest area, untouched highlight and stroke direction first. Count correct, wrong and uncertain answers separately. [Known limitations](path.md#what-the-camera-can-and-cant-see) include fine lines and the last shading layer.
- Give a first-time learner the phone and a blank sheet. Let them choose a drawing and finish unaided. Note every intervention. For a reproducible problem, record the step, exact actions, expected behaviour, observed behaviour and whether retrying helped.
- For a separate demo take, get permission to record and share. Keep the hand, pencil, paper and screen together. Show a real correction, an interruption, a language switch and the finished drawing. Preserve the original wait around questions and label cuts that skip drawing time. Keep raw recordings outside Git.
