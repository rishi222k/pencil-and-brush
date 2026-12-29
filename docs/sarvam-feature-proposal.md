# Five ways to improve the drawing coach

**Proposal for review · 28 December 2026** · [Release audit](pencil-and-brush-sarvam-audit.md) · [Model catalog and rates](sarvam-token-factory-2026-12-28.csv)

**Start with “Tell me when…” on the first step of Pear.** It lets the learner decide what deserves an interruption. We can test it with the current models and one sheet of paper. The other four ideas extend what happens before and after a lesson.

The full proposal uses **12 distinct model IDs across the product**. Seven already have runtime paths and five are candidates. Each feature should earn its place separately. A learner drawing a pear would still be able to skip uploads, saved history and journaling.

## Five decisions for review

### 1. Tell me when…

> Tell me when the top circle is about half as wide as the bottom one.

Prism would recognize the request and select a supported check for this step. Show the active request with a **Cancel** button. When the hand rests, use Gemma to locate both circles and compare their proportions against the [Pear reference](../src/live/books.ts#L85). The coach should speak once when two clear views agree.

The [existing size check](../src/live/size.ts) detects large errors. A watch needs an explicit target range. Silence from the error check alone cannot confirm success. A covered circle or an uncertain measurement should leave the request waiting. Cancel on step change. The [lesson rules](../src/live/decide.ts) still control progression.

**Test on paper.** Try an oversized circle, hide it, correct it and then leave it unchanged. Expect one useful cue after the correction, no repeats and no advance caused by the watch. Repeat with a cancellation. Measure extra photo calls and delay.

**Review question** — Would you start with this proportion check or the simpler request “Tell me when both circles are on the page”?

### 2. Bring your own art homework

> My teacher asked me to shade three faces of a box with light from the upper left.

Let a learner crop a worksheet to the directions. [Document AI Extract](https://docs.sarvam.ai/doc-ai/extract/overview) would pull out the subject, materials and instructions, with the source text available for correction. Standard 105B would match the confirmed task to existing lessons such as Shapes → Box. Sarvam Translate could provide a written version in the requested language. The learner chooses whether to start.

**Test.** Try a clear worksheet, a faint handwritten note and an unsupported watercolor assignment. Check that the app preserves the light direction, asks about unclear text and admits when no lesson matches. Keep the authored drawing sequence intact.

**Review question** — Should the first version accept a cropped photo, typed instructions or both?

### 3. A personal art teacher that remembers

> Last time the shading jumped from light to dark. Want to practise a smooth strip before we draw the ball?

Today [progress](../src/lib/progress.ts) records completed drawings and [conversation memory](../src/live/memory.ts) ends with the lesson. Offer to remember a specific skill on this device. Standard 105B could use confirmed observations, selected pencils and approved goals to recommend one existing drill and explain why. Let the learner skip it or forget the saved skill.

**Test.** Compare the suggestion with the current next-drawing rule. Verify that a doubtful photo never becomes a lasting judgment, an HB-only learner can follow the tip, and deleting a goal removes it from later prompts.

**Review question** — Should a learner confirm every skill before it carries into the next visit?

### 4. A multilingual sketchbook journal

> I pressed too hard on the shadow today. Next time I want to build it up in layers.

After Finish, a separate **Record a reflection** action could capture up to 30 seconds for [Dictate](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview). Show the editable reflection and next goal before saving. Offer typing too. Translate a written practice sheet only if requested. Sharing a goal with the mentor should be a separate choice.

**Test.** Try a mixed Hindi–English reflection with “HB” and “2B”. Check that the pencil grades and meaning survive. Cancel must leave no saved entry. Saying “go back” in a reflection must never move the lesson.

**Review question** — Would a one-line goal be enough, or would learners revisit a dated sketchbook?

### 5. A searchable art knowledge library

> Why does my ball look flat even though I shaded it?

Index reviewed teaching notes with EmbeddingGemma 2. Retrieve the relevant passage on gradual changes in tone, then let 105B Conversations explain it briefly and link to the Shades drill. Use the active lesson as context. Keep the camera check separate when the learner asks about their own drawing.

**Test.** Compare retrieval with direct lesson lookup on the same questions in English, Hindi and Tamil. Include unfamiliar phrasing and topics outside the collection. Keep direct lookup if it is equally useful. If there is no good source, say so.

**Review question** — Which real learner questions have we failed to answer with the current lesson notes?

## All 12 model IDs

“Current” means the app already calls that ID. Per-lesson vocabulary, watch requests and retrieval are proposed extensions.

| # | Model ID | ID status | Job in Pencil and Brush |
| ---: | --- | --- | --- |
| 1 | [Saaras v4](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras) · `saaras:v4` | Current | Hear live speech and interruptions. Add vocabulary for the active lesson. |
| 2 | [Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) · `sarvam-prism` | Current | Route commands and questions. Recognize a request to watch one part. |
| 3 | [105B Conversations](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b#conversational-variant) · `sarvam-105b-conversations` | Current | Answer aloud in short turns, using a retrieved teaching note when helpful. |
| 4 | [Gemma 4](https://docs.sarvam.ai/api/token-factory/models/gemma-4-31b) · `gemma4` | Current | Compare a reference and a drawing, locate parts and supply evidence for a requested check. |
| 5 | [Bulbul v4 Flash](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) · `bulbul:v4-flash` | Current | Speak in ten languages. English, Hindi and Tamil also have prepared lesson packs. |
| 6 | [Bulbul v3](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) · `bulbul:v3` | Current | Speak Odia with the existing voice. Compare with Flash before retiring it. |
| 7 | [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura) · `mayura:v1` | Current | Translate missing conversational lines in a natural spoken style. |
| 8 | [Standard 105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) · `sarvam-105b` | Proposed | Match homework and plan practice from approved drills outside the live conversation. |
| 9 | [Sarvam Vision](https://docs.sarvam.ai/api/getting-started/models) · `sarvam-vision-v1` | Proposed | Read teacher instructions from a worksheet for learner confirmation. |
| 10 | [Sarvam Translate](https://docs.sarvam.ai/api/api-guides-tutorials/models/sarvam-translate) · `sarvam-translate:v1` | Proposed | Translate written assignments and structured practice sheets. |
| 11 | [Dictate](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/pin-model-version) · `dictate-v1-2026-11-05` | Proposed | Turn an optional reflection into an editable journal entry. Count one dated snapshot. |
| 12 | [EmbeddingGemma 2](https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2) · `embeddinggemma-2` | Proposed | Find reviewed technique explanations by meaning as the library grows. |

**How the count works.** The [current server calls](../src/server/talk.ts), [HTTP services](../src/server/sarvam.ts), [voices](../src/server/voice.ts) and [translation settings](../src/server/lines.ts) account for the first seven. All inference would stay on Sarvam. Google developed Gemma 4 and EmbeddingGemma 2, which run through [Sarvam Token Factory](https://www.sarvam.ai/token-factory/models).

The [11 featured cards](https://www.sarvam.ai/models) and [API IDs](https://docs.sarvam.ai/api/getting-started/models) count different things. The two 105B IDs share a checkpoint. Vision and Vision 2.1 have one documented Parse/Extract ID. [Saaras v3 is legacy](https://docs.sarvam.ai/api/getting-started/deprecations). Retiring Bulbul v3 after a successful [Odia Flash trial](https://docs.sarvam.ai/changelog/2026/12/23) would reduce this plan to 11 IDs.

## Boundaries for a pilot

- Keep the current lesson usable if an optional service is unavailable. Give live drawing checks priority over retrieval and planning. Track delay, false advice and cost per completed task.
- Explain what goes to Sarvam before accepting a worksheet or recording. Keep raw uploads and audio out of app storage and diagnostic logs. Save only text the learner approves locally, with edit and delete controls. Verify provider retention settings separately.
- Start with the [real-paper retest and existing voice improvements](pencil-and-brush-sarvam-audit.md#5-what-i-would-change-in-order). Pick one feature to test next. The other four can wait for evidence that learners need them.
