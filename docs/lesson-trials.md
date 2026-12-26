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

## Before release

Repeat the question, interruption and “next” test in Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. Ask fluent speakers about the answer, voice and captions. The automated tests supply transcripts and intents. They cannot judge recognition or pronunciation.

Once the first technique lesson and both layouts are ready, hand a new learner the phone and then a laptop. Give no hints. Record every intervention. With permission, film a successful unaided session showing the hand and screen together, an actual correction, an interruption and the finished page. Keep the original sound and waiting time. Store recordings and reports outside Git.