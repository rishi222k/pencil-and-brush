# Trying the lessons

The default demo is still Fish. These exercises and measurements let us test changes without changing the book order. Report simulated, replayed and physical sessions separately.

## One drawing, three stands

1. On the HTTPS preview, append `?speed`. Choose Fish and Sarvam only. Try the rear camera overhead, the rear camera from one side, then the front camera across the table. Keep the same light, phone and speaker volume.
2. Put a dot off centre. Check the ring against it, tilt the sheet, then cover a corner and move the paper. In a standard lesson a confident page detection now straightens the still before comparison. A poor edge falls back to the full picture. Live Fish uses its existing continuous tracker.
3. Draw, wait, then ask where the mouth goes while the instructions play. Say “next” once. Check for a single advance, speaker echo, long silences and whether it watches during the reply. Ask three different questions.
4. Finish and open **Live test results**. Save the JSON locally. The times are cumulative milliseconds from the end of your speech to recognition, intent and first queued audio. The median excludes unanswered turns. The report contains no pictures, voice or transcripts. Check actual speaker delay separately.
5. Repeat on a laptop. Record the browser, camera placement, report filename, echo, misplaced hints, any early advance and whether the learner needed help. Pick the position that works twice in a row.

For a local comparison, use `npm run live` with the team's private settings. Compare Sarvam alone and the paired mode on the same Fish. Finish the last step so the second watcher can open. Check the requested and final modes, watch duration and failures. A fallback or zero watch time cannot establish paired performance. Use the difference in the local spending ledger before and after the settled run for the GPT cost and check Sarvam usage separately. Keep GPT-Live off Vercel, as in #15.

## Practice lessons

Append `?practice` to the preview and finish onboarding. Choose a tile under **Practice techniques**. The exercises use the standard lesson camera, step comparison and speech path. Only Fish has continuous line tracking. Practice completions are saved, but the four new drawings do not unlock book levels.

- **Feather** teaches the direction of barbs. See [Emma Mitchell’s drawing lesson](https://www.countryfile.com/how-to/how-to-draw-feathers).
- **Leafy sprig** and **Five petals** use the side and tip of a brush. See Mary Farbrother’s [Brush Drawing](https://www.gutenberg.org/cache/epub/65635/pg65635-images.html). Try the existing [Lutz Owl](https://www.gutenberg.org/ebooks/74518) for a harder combination.
- **Kana** teaches one example name, カナ, with a felt-tip marker. Type Kana, use keyboard dictation or select the example. Check the two characters and stroke order against [UT Austin’s katakana materials](https://laits.utexas.edu/japanese/joshu/tables/table1.html) and [Tokyo University of Foreign Studies](https://www.coelang.tufs.ac.jp/mt/ja/basic/kata/). Other names are unsupported. Try the first character with the crossing stroke omitted and compare the hint with the intact version. A final photograph cannot establish the order in which strokes were written.

The diagrams and wording are original. Regenerate the four strips with `node scripts/practice.mjs`.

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

**Checking each step.** The app's own look ran on every step of all 20 drawings. It noticed a missing step 106 of 106 times and accepted a finished one 100 of 107 times. Heavily shaded steps are the weak spot: on Frog 5, Hen 6 and Feather 4 it accepted finished work only about half the time. New wording did not help, so the wording is unchanged. "Next" always moves on.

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