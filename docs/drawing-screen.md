# The drawing screen

What shows, when, and why. The code that decides it is [`src/lib/moment.ts`](../src/lib/moment.ts), and nothing else on the screen makes that decision. If one changes, change the other.

The screen asks two questions and never mixes them:

- **Whose turn is it?** The glow answers.
- **What is going on?** The pictures and the large words answer.

## Colours

Each colour has one job.

| Colour | It means | Where it shows |
| --- | --- | --- |
| Blue | The app | The lines to draw now, the glow while it is the app's turn, the corners of the camera while it looks, and how far you are |
| Warm: rose, orange and amber | You | The glow while it is your turn, and your words in it |
| Graphite | What is on the paper already | Everything from earlier steps. New blue lines turn to graphite when the step is done |
| Coral | The camera | The dot beside "Live". The corners, when it can't see the page |
| White | Things to tap | Every button and the small pictures float above the page like cards, with the same soft shadow |
| Dark ink | Words and buttons | The instruction, the mic while it is on, and Next once the step looks done |

## Type

Two typefaces, and each one has one job, like the colours. A third one is for the scripts they don't have.

| Typeface | It means | Where it shows |
| --- | --- | --- |
| Bricolage Grotesque | The app is speaking | What to do now, and every title in the app |
| Google Sans Flex | You, and what you can tap | Your own words, buttons, names, short notes |
| Google Sans | The same two things, in Hindi, Tamil and the other scripts | Wherever a language is shown in its own letters |

The first two only have Latin letters. The browser loads Google Sans only when one of its scripts is on the page, and only that script. Until a typeface is here, the phone's own is used, so there is always something to read.

## Things to tap

- No sign stands loose on the page. A button on its own is round and white. The language and the three dots belong together, so they share one white island with a thin line between them, like the language and the settings on the home page.
- Back, the mic and Next stand on one line and are equally high. The mic is dark while it is on, and white with a line through it while it is off. Next turns dark once the step looks done.
- Everything to tap is at least 48 by 48 px, with at least 8 px to the next thing, on every phone and also with larger letters. The signs in the buttons are all equally large and have the same line.
- The buttons don't grow with the letters, and the large words grow only so far, because the drawing has to keep its place. A sentence that is still too long gets smaller letters and is never cut off.
- Nothing to tap moves or changes size between one moment and the next.

## The glow

The glow is one soft light along the bottom of the screen, printed in small dots. Its colour is whose turn it is. Its height is how loud the voice is.

| State | When | What you see | Why |
| --- | --- | --- | --- |
| Your turn | Your voice is heard | Rose, orange and amber, rising from the mic and flowing out | Warm is the human in the room. It starts at the mic because your voice goes in there, and it rises as you get louder, so you can see that you are heard |
| Thinking | You stopped, and it works out what you meant | Your warm light sinks and blue takes over. One slow wave goes from the mic to one side, across to the other, and back, every three seconds. A small "Thinking..." stands under your words | Your words are becoming an answer, and the turn passes from you to the app. A voice never moves like this wave, and a pause doesn't move at all, so it can't be taken for either. The word says it for anyone who isn't sure |
| Looking | You asked how it looks | Blue, low and still | It is busy for you, so it is the app's colour. It stays low because your page is what to watch now |
| The app's turn | The app talks | Blue, with some violet and a lighter blue moving through it, coming in from the sides, as high as its voice is loud | It is the blue of the lines it draws, so its voice and its drawing are one thing. It comes from the sides so it never seems to come from your mic |
| Either of you | Quiet, and it can hear you | A little of both, low and almost still | Either of you can talk next. It is faint because now is the time to draw |
| Nobody | The mic is off, or the connection is still being made | Grey, low and completely still | It can't hear you, so there is no colour and no movement. It is grey instead of empty, so you can see that the mic is off and nothing is broken |

- **You always come first.** If you talk over the app, it stops, and the blue gives way to your warm light.
- **The glow never says how well you are doing.** A change to make has the same blue as a kind word. It is not a warning, and there is no red and no green.
- With the mic off, the app can still look and talk, so blue can still appear. The warm light can't.
- When it can't see your page, the glow stays as it is, because that isn't about talking. The corners of the camera change instead.
- Talking comes in within half a second. Everything else settles more slowly, and thinking is the slowest.
- In other languages it is what people say there when they need a moment, such as "Ek min..." in Hindi. It isn't a translation.
- The word waits a third of a second, so a quick answer never makes it flash. With reduced motion there is no wave, and the word does the work.
- Where warm and blue meet, the glow is a rosy violet. An even mix would be grey, and grey is for the mic.
- The large words always stand on clean paper. Where your own words are, the dots step back, so they are easy to read.
- The same light is on the first visit, behind the suggestion on the home page and behind your finished drawing. Only one of them moves at a time, and it rests when you scroll it away.

## Moments

There is one moment at a time.

| Moment | In front | The large words | In the glow |
| --- | --- | --- | --- |
| The camera starts | Your page | Line up your page | |
| It says what to draw | The drawing | The step | |
| You draw | The drawing, drawing itself again and again | The step | Listening. I'll move on when it's done |
| You talk | Stays as it was | The step, faded | Your words |
| It thinks | Stays as it was | The step, faded | Your words, and Thinking under them |
| You asked, and it looks | Your page, with blue corners | Let me take a look | |
| It talks about your page. Whatever it says after a look is about your page | Your page | What it says | |
| It says what to change | Your page for 1.8 seconds, then the drawing, close up on that part | What to change | |
| You change it | The drawing, close up on that part | What to change | Listening. I'll move on when it's done |
| It answers anything else | The drawing | The answer, and then back to what you were doing | |

On a slow line the first step waits four seconds for its pictures and its voice. Then the step is on the screen without them, and Next works. The voice joins in once it is here.

When the mic is on and it still isn't connected after four seconds, the glow says "Still connecting" instead of "Listening". If the connection is lost for two seconds, it says "Connection lost. Reconnecting. Keep drawing." It never promises to move on by itself then.

When two things happen at once, the first of these wins: the camera starts, you talk, it looks, it talks, it thinks, something to change, you draw.

## Rules that hold in every moment

- **When it is about your page, your page is in front. When it is about what to draw, the drawing is.**
- The large words are always the app's, and there is one instruction at a time. Yours are the small ones in the glow.
- The app also looks quietly while you draw. That never changes the screen. The screen changes only if it has something to say.
- Small pictures hold still, so only one thing on the screen draws itself.
- Tap a small picture to bring it to the front. It stays until the lesson needs something else there.
- What it says appears together with its voice, never before. Only a step doesn't wait longer than four seconds for it.
- Nothing changes size or jumps because of how long a sentence is.
- With reduced motion turned on, the drawing is shown complete, the glow holds still, and nothing slides.

## On its side

Many people put the phone on a stand sideways, because the camera then sees more of the page. The drawing screen works both ways, and nothing on it is missing either way.

- **Upright**, the drawing is in the middle, the small pictures are above it and the words are below it. **Sideways**, the small pictures are at the left edge, the drawing is beside them, and the words and buttons are on the right.
- When the phone turns, everything glides from where it was to its new place, all at once and in the same time. The words are not said again, the camera keeps going and the step stays the same.
- An iPhone with its rotation lock on never tells the page that it was turned. So on an upright phone there is a small button at the lower right of the drawing, and a row in the three-dots menu, that turns the whole screen by itself: once for the top of the phone to the left, again for the other side, and again to go back. The menus that open from it are turned too. The next drawing starts the same way.
- The button is gone when the phone really is sideways, and on a computer, because it isn't needed there.
- The camera doesn't know about that button. With the lock on, its picture stays upright to the phone, so a page that is straight to you lies on its side in it. The photo on the last page is turned back.
- The screen measures itself by its own frame and not by the phone's, so a screen that was turned by hand is the same as one on a phone that turned. The code is in [`turning.tsx`](../src/components/turning.tsx) and [`places.ts`](../src/components/places.ts).

## Which letters

In every language but English a small switch, "Abc" and one letter of the language's own script, changes the letters of everything on the screen. It stands between the two small pictures, below them on a phone turned sideways, and beside the language button on a computer. Nothing else ever uses that place, so it can come and go with the language without moving anything, and the first line of the instruction stays where it is.

## The last page

After the last step you see your drawing, then what the app sees in it, then the next drawing.

- The voice says that the drawing is done. That sentence isn't written under the picture, because you have just heard it. A screen reader still gets it.
- One card says roughly how close the drawing is to the picture, what works, and what to work on. While the app looks, that same card is there with empty lines, so nothing moves when the words arrive.
- The next drawing is a card to tap, with its picture and level. It waits until the app has looked, because it would move otherwise.
- Without a photo the finished picture of the lesson stands there instead, and without anything to say the next drawing comes straight after it.
- Sideways and on a computer your drawing and the buttons stay in place while the rest scrolls beside them.

## Where the pictures come from

Every lesson already holds its strokes, step by step and part by part, in `public/guides`. The order the lines appear in and the close-ups both come from those strokes, so a new lesson needs nothing extra.

The app knows which part it is talking about, but not where that part is on your photo. So the close-up is on the drawing, never on the photo.
