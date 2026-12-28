# The path

Shading 101, then People, then four figures, from the first loose line to a realistic eye. This page says why they come in this order, what we read and watched to decide, and which drawings could come next.

Everything is on one page, in three categories. **Shading 101** is six short warm-ups, and every other drawing is built from these. The first three use only lines, and the other three add shading. All are easy except the ball, which is medium.

| Warm-up | What it is for |
| --- | --- |
| **Lines**, 4 steps | Slants, S curves, circles and ovals, to loosen the hand |
| **Shapes**, 4 steps | A box, a cylinder, a cone and a pyramid, with lines only |
| **Perspective**, 4 steps | One line and one dot, and three flat squares turn into boxes. Lines only |
| **Shades**, 4 steps | Four greys from white to dark, then one slow change |
| **Box**, 4 steps | Three clear shades, and a flat shape turns solid |
| **Ball**, 4 steps | The same light on something round, with a soft change and a shadow |

**People** is what most beginners want to draw and think they can't. Each one is built from the shapes in Shading 101, mostly with short straight strokes, so it is quick and looks sharp, with a few dark strokes at the end.

| Drawing | The one new thing | What it uses again |
| --- | --- | --- |
| Medium: **Heads**, 5 steps | One simple head from three angles, cut into flat planes like a helmet | Circles, and the box |
| Medium: **Hand**, 5 steps | A box, four tubes and a wedge, before any outline | Box and cylinder |
| Hard: **Body**, 5 steps | One long curve that the whole body follows | S curves, ovals and cylinders |

**Figures** are real things, drawn with the same light and shadow.

| Figure | The one new thing | What it uses again |
| --- | --- | --- |
| Medium: **Pear**, 5 steps | One light and one dark side, on something real | The ball |
| Medium: **Feather**, 5 steps | A stroke that presses, sweeps and lifts off | The S curves, and two layers |
| Hard: **Shell**, 6 steps | Lines that bend around a shape, and soft layers | One dark side and a shadow on the table |
| Hard: **Eye**, 7 steps | Soft skin, sharp light and the darkest darks | The feather's stroke draws the lashes. The shell's soft layers draw the skin |

**You pick a drawing, not a level.** Easy, medium or hard is only a mark on each one, so you know what you are picking. A level is something you have to earn, and choosing a difficulty first hides most of the page. The card at the top suggests one: the first warm-up to begin with, then the one after what you drew last. Nothing is locked. A tick means you have drawn it. It never says how well.

**What learning apps do.** We looked at how Uxcel, Skillshare, Brilliant, Babbel, Noom and Coursera lay out their lessons. Most group them by what you will learn, and the difficulty is one quiet line on each card. Apps that ask for a level first, such as Speak, teach one subject in a fixed order. Ours isn't that.

**A new category** is one line in `CATEGORIES` in `src/lib/lessons.ts`.

**Pencils.** HB, 2B and 4B cover everything here, and one HB is enough to start. You can tick the ones you have, and the tips name those. An H stays pale however hard you press, so it can draw the light lines but not the darks. A mechanical pencil works too. It shades with many thin lines in layers, and that takes longer.

## Why this order

**Inside every drawing, the steps go roughly the same way:** light guide lines, the big shapes, the real outline, one even grey, soft layers, the darkest parts and the small details last. The lessons we compared share most of this order: Harold Speed, Arthur Guptill, RapidFireArt, Proko, York University and City Tech. The feather uses strokes instead of an even grey, and the eye's dark centre comes before the skin.

**Every drawing has its own helper lines.** Before the real outline, a few very light lines set the size and the place of everything. Guptill first marks how far the subject reaches at the top, the bottom and the sides, and [RapidFireArt](https://rapidfireart.com/2017/05/17/lesson-4-how-to-draw-with-accurate-proportions/) uses upright and level lines to see what lines up. Ours are part of step one, they are drawn paler in the picture, and they get rubbed out or covered later:

| Drawing | Helper lines | What they set |
| --- | --- | --- |
| Ball | A plus, as tall as it is wide | The circle goes through its four ends, so it comes out round |
| Box | A plus, half as tall as it is wide | Its four ends are the corners of the top |
| Perspective | One long line and a dot | Where every edge heads |
| Heads | A ball, with a line across and a line down | Where the brows go, and where the head looks |
| Hand | A box, four tubes and a wedge | The length of each finger, and where the thumb starts |
| Body | One long curve, and two blocks | Which way the whole body moves |
| Pear | Two overlapping circles | How big the bottom and the top are |
| Feather | One curve and a leaf shape | How far it bends and how wide it gets |
| Shell | An oval, a cone and a smaller oval, with a line through the tip | The body, the tip and the opening |
| Eye | A plus | The middle, and how wide the eye is |

Lines, Shapes and Shades don't need any. Someone who leaves the Ball's or the Box's plus out isn't corrected for it. For anyone who wants more, a Grid button in the lesson lays a grid over the picture. It is off until you tap it.

**They disagree on two things.** Ruskin starts with tone, and Speed and Guptill start with outline. We start with outline, because a camera can see a line before it can judge a grey. RapidFireArt puts the darkest parts in early. Guptill says teachers differ. Apart from the eye's dark centre we put them last, because a dark that is too early is hard to take back.

**One technique at a time, and its name.** Chamberlain and others (2015) argue for teaching one technique by name in one drawing. So each drawing has one, and the app says it on the home screen.

**Lines and simple shapes first.** Mmmmonexx's beginner series opens with a page of rows: slants, S curves, circles, ovals, then light to dark. After that come plain solids, and only then faces. It also splits a shape into a few clear shades before softening them. Shading 101 follows that idea with our own pictures and words. Shapes and Perspective come before any shading, because a shape has to look solid in lines before a grey can help it. Perspective shows the same box from three sides, and the edges that go away from you all head for one dot. A warm-up is also short, so it is a good first try and a good demo.

**The picture stays beside you.** Most mistakes in copying come from seeing the subject wrongly, not from the hand (Cohen and Bennett). People who draw accurately look back and forth more often (Cohen, 2005). So the step is always on the screen, and the finished drawing sits in the corner.

**Plain sentences, not scores.** A small study of ArtKrit points this way, and it is also how we want the app to feel.

**What we did not find.** Good evidence on why people give up drawing, or a fair comparison of copying a picture with drawing from life. In one study, art students improved over a course of five months. Thirteen drawings are a beginning, and we should not promise more.

## What the camera can and can't see

`lab/path.ts` shows the vision model every step of the four figures, finished and not drawn yet, and 11 pages with one part left out. The pages are our own pictures, bent a little, drawn lighter, tilted, on a wooden table in uneven light. That is easier than a real page, so real ones will do worse.

Run on 27 December, on two different tilts of the page, with the step pictures exactly as the app draws them:

| | Right |
| --- | --- |
| A finished step is accepted | 46 of 46 |
| A step that isn't drawn yet is noticed | 44 of 46 |
| One part left out is noticed | 19 of 22 |
| Time for one look | about 0.5 seconds, 1.1 at most |

Heads, Hand and Body were measured on 28 December, on one tilt: all 15 finished steps were accepted, and all 15 that weren't drawn yet were noticed. Two parts of Heads had to be reworded first. In the look back at the end, nothing was praised that wasn't on the page.

The warm-ups were measured later the same day. For Lines, Shades, Box and Ball, on one tilt, all 16 finished steps were accepted, and all 16 that weren't drawn yet were noticed. For Shapes and Perspective, on two tilts:

| | Shapes | Perspective |
| --- | --- | --- |
| A finished step is accepted | 8 of 8 | 8 of 8 |
| A step that isn't drawn yet is noticed | 8 of 8 | 8 of 8 |
| One part left out is noticed, and named | 8 of 8 | 10 of 10 |

- **Build a step around something big.** Perspective first had all the light lines in one step and the short lines that close the boxes in the next. The model couldn't judge those short lines. With one description it sent finished pages back, and with another it called the step done before anything was drawn, 4 times out of 4. Better words didn't fix it, and neither did a closer look. So now each step adds long lines as well. The app asks for the short ones and shows them, and doesn't check them.

- **Test what the app really sends.** Our first run used step pictures made outside the browser, and nearly everything passed. With the app's own pictures only 38 of 46 finished steps were accepted. The two looked the same to us, and thin pencil lines were the ones missed. Two changes brought it to 44, and the next point to 45: the photo is made a little clearer before it is sent, and a step that is only lines is done as soon as every line is found. The last one came from redrawing the pictures in clean single lines.
- **Half a line is not a line.** On a real page the model said "it is there" about circles that were only half drawn, and the app moved on too early. It can now also answer "started". On 20 moments from that page, each asked twice, it went from 30 right answers out of 40 to 40, and never once called a step done too early. On the pretend pages it now misses a left-out part a little more often, 4 times in 22, where it was 2.
- The last layer of shading is the hardest to judge. If someone asks before adding it, the app may already say it's there. That happened on the shell's last step and the feather's fourth.
- **Look closer before saying something isn't there.** The lashes under the eye are a few pixels tall in a photo of the whole page, and the model gave nearly the same answer with or without them: 11 right out of 16. A larger photo, one cut to the page, and clearer words did not help. Now it first points to the eye, and then looks at the lower lid from close by, cut from everything the camera has. That was right 32 times out of 32, also with a small eye drawn to one side. It takes about half a second in all, only on that step, and if the closer look fails the first answer stands.
- Very thin parts are the weak spot. The rim under the eye was missed on finished pages, so the app asks for it and never judges it.
- "The fold of the lid" was often not found. "An arched line over the whole eye, like a low eyebrow" was found every time it was there. How a part is described matters as much as how it is drawn.
- Whether you were gentle enough, and which way your strokes run, are not judged at all. [The measurements](lesson-trials.md) say why.
- Because a look can be mistaken, one is never enough. Two have to agree that a step is there. Then the app says so, and goes on by itself when the hand has come to rest. "Go back" always goes back, and then it waits until something has changed.

**Tested with a real pencil:** the Pear, once, before the last two changes. **Not tested yet:** everything else.

## After a drawing

When you finish, the app takes one more look at the whole page. It says what works in your drawing, then what to work on.

- **Our words, the model's eyes.** Each drawing has four or five points, such as "the shadow touches the box". For each one we wrote a sentence for when it is there and one for next time. The model only answers yes, partly or no. Our code picks the sentences (`src/live/after.ts`).
- **What works comes first, and it has to be true.** Nothing is praised that the model didn't see. If nothing on the list is there yet, it says something true about having begun.
- **What to work on, never what went wrong.** When everything is there, it is a small step further.
- **About the drawing, never the person.** The guess at how close it is comes from one photo and says so. No "good" or "bad", no "you should have".
- **If the page can't be seen, it says nothing.** Finishing never ends on an error.

`lab/after.ts` shows the model finished and half-finished pages of every drawing, at two tilts, made the same way as the pages above:

| | Right |
| --- | --- |
| Something that is there is seen | 203 of 206 |
| Something that isn't there yet is not praised | 115 of 122 |
| Time for the look | about 0.3 seconds, 0.8 at most |

The first eight drawings gave 161 of 164 and 93 of 100, and Shapes and Perspective 42 of 42 and 22 of 22. We dropped two questions about Perspective, the back of the top box and whether the squares are the same size, because finished pages kept failing them.

These are our own pictures. A real page will be harder, and nobody has tried this with a pencil yet.

## What we learnt from

We learnt the method and the order of the steps. The pictures and the words are ours, and nothing is traced or copied.

- **Shading 101:** [Mmmmonexx](https://www.youtube.com/channel/UCHRFV8yXPF2PYCcPuc9qmIg), for starting with line practice and simple shapes, and for [splitting a shape into clear shades](https://youtu.be/YDxxHRzMPH8) first
- **Shapes:** [Mmmmonexx, step 2](https://youtu.be/OTVoO1kaigk), for drawing plain solids in thin lines before any shading
- **Perspective:** [The Art Coach](https://www.youtube.com/shorts/0ITQAl8ouqA), for looking at the same box from different sides. The line and the dot are the usual one-point perspective
- **People:** Mmmmonexx again: [head shapes at different angles](https://youtu.be/ZXKZXBk2G6U), [how to draw hands](https://youtu.be/lzC06Mxjm-o) and [the whole beginner series](https://www.youtube.com/watch?v=lAUhfn7EEJ0), for building a head from a ball and a jaw, a hand from a box and cylinders, and a body from simple solids. That way of working is much older, and most figure drawing lessons share it. The poses and every picture are our own
- **Eye:** [LethalChris Drawing](https://www.youtube.com/watch?v=yJBcr83tRig), and RapidFireArt's [written lesson](https://rapidfireart.com/2013/05/08/how-to-draw-eyes)
- **Feather:** [LethalChris Drawing](https://www.youtube.com/watch?v=Kbjcz6qwJtI), [Lino Neto](https://www.youtube.com/watch?v=j560A49jBr4)
- **Pear:** [a pear in graphite](https://www.youtube.com/watch?v=mSA112DbmD4), [Artchive for beginners](https://www.artchive.com/art-tutorials/graphite-pencil/beginners/)
- **Light and shading:** RapidFireArt, [for beginners](https://rapidfireart.com/how-to-draw-for-beginners/) and [lesson 9](https://rapidfireart.com/2017/09/30/lesson-9-learn-how-to-shade/), [Proko's drawing basics](https://www.proko.com/course/drawing-basics/overview)
- **Drawing courses:** [York University](https://www.yorku.ca/colleges/ccsc/drawing-essentials-series/), [City Tech](https://openlab.citytech.cuny.edu/antallaracomd1123d038fa2023/page/3)
- **Books, all out of copyright:** [Ruskin, *The Elements of Drawing*](https://www.gutenberg.org/files/30325/30325-h/30325-h.htm), [Speed, *The Practice and Science of Drawing*](https://gutenberg.org/files/14264/14264-h/14264-h.htm), [Guptill, *Sketching and Rendering in Pencil*](https://chestofbooks.com/arts/drawing/Sketching-Pencil/index.html)
- **Research:** [Chamberlain 2015](https://repository.uwtsd.ac.uk/id/eprint/755) and [2021](https://research.gold.ac.uk/id/eprint/25885), [a summary of Cohen 2005](https://artplantae.com/2013/09/13/what-do-those-who-draw-accurately-do-differently-than-those-who-do-not), [ArtKrit](https://arxiv.org/html/2509.17268v1)

## What could come next

In the order we would add them. "Camera" is our guess at how well the app could follow the steps.

| Drawing | New thing | Fits in 25 minutes | Camera | Learn from |
| --- | --- | --- | --- | --- |
| **Leaf** | The same soft fade, repeated between the veins | Yes, with few veins | Good | [Vlada Repina](https://www.youtube.com/watch?v=xi0eABFd7IU), [Lizzie Harper](https://lizzieharper.co.uk/2018/03/step-by-step-pencil-illustration-of-a-bean-leaf/) |
| **Mug** | Ovals that sit flat | Just | Good | [Damla Art](https://www.youtube.com/watch?v=Jybq-eJz7Ms), only for the cup. Most of that drawing is cloth |
| **Rose** | Folds in front of folds. The most beautiful of these | No, about an hour and a half | Fair, the petals overlap | [LethalChris Drawing](https://www.youtube.com/watch?v=Eq_27aaQeA0) |
| **Glass of water** | Reflections | No | Poor, the shapes have no names | [Peonypaint](https://www.youtube.com/watch?v=dAOMNYBYEwg) |

**Old drawings worth learning from.** William Trost Richards, [*Leaves*](https://www.metmuseum.org/art/collection/search/11898) (1855), which the Met marks as public domain, and Ingres, [*Study of Hands*](https://clevelandart.org/art/2003.37) (1842), which Cleveland offers under CC0. *Leaves* fits the path best. Check the museum's terms again before either goes into the app.

## Adding a drawing

1. Write a `scripts/draw_<name>.py` with `scripts/pencil.py`. It makes the step pictures and the close-ups.
2. Add the steps to `src/lib/lessons.ts`, with its category, how hard it is, what it is for, the pencil and the hand. Say one action in a sentence, with the verb first and nothing to work out: "Draw a light plus. Now draw a big circle that touches all four ends." Give every shaded step its greys, from 1 to 4.
3. Add where things are and what each step adds to `src/live/books.ts`, what can be said at the end to `src/live/after.ts`, and the sentences, in English and Hindi, to `src/live/says.ts`. Write the Hindi the way friends talk: "tum", short, with the English words people really use. Then run `lab/lines.ts` and `lab/lines-check.ts` for the other nine languages. The pencil tips work the same way: write the Hindi ones in `src/lib/lesson-text.ts`, then run both scripts again with `TIPS=1` in front. The tests say what is missing.
4. Add its lines and shading, part by part, to `scripts/guides.py` and run it, so that each part can draw itself on the screen.
5. Run `npm run voices` to record the steps.
6. Run `lab/path.ts` and `lab/after.ts` on it. Reword or drop any part that finished pages keep failing.
7. Draw it yourself, with a pencil.
