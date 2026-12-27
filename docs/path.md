# The path

Four drawings, from the first light circle to a realistic eye. Each one adds one new thing and uses everything before it. This page says why they come in this order, what we read and watched to decide, and which drawings could come next.

| Level | Drawing | The one new thing | What it uses again |
| --- | --- | --- | --- |
| 1. Light and shadow | **Pear**, 5 steps | One light, one dark side, and a flat shape turns solid | |
| 2. Quick strokes | **Feather**, 5 steps | A stroke that presses, sweeps and lifts off | Light first lines, and two layers |
| 3. Round forms | **Shell**, 6 steps | Lines that bend around a shape, and soft layers | One dark side and a shadow on the table |
| 4. All of it together | **Eye**, 7 steps | Soft skin, sharp light and the darkest darks | The feather's stroke draws the lashes. The shell's soft layers draw the skin |

Nothing is locked. The app suggests the first drawing you haven't done, and you can start anywhere. A tick means you have drawn it. It never says how well.

## Why this order

**Inside every drawing, the steps go roughly the same way:** light guide lines, the big shapes, the real outline, one even grey, soft layers, the darkest parts and the small details last. The lessons we compared share most of this order: Harold Speed, Arthur Guptill, RapidFireArt, Proko, York University and City Tech. The feather uses strokes instead of an even grey, and the eye's dark centre comes before the skin.

**They disagree on two things.** Ruskin starts with tone, and Speed and Guptill start with outline. We start with outline, because a camera can see a line before it can judge a grey. RapidFireArt puts the darkest parts in early. Guptill says teachers differ. Apart from the eye's dark centre we put them last, because a dark that is too early is hard to take back.

**One technique at a time, and its name.** Chamberlain and others (2015) argue for teaching one technique by name in one drawing. So each level has one, and the app says it on the home screen and again when you finish.

**The picture stays beside you.** Most mistakes in copying come from seeing the subject wrongly, not from the hand (Cohen and Bennett). People who draw accurately look back and forth more often (Cohen, 2005). So the step is always on the screen, and the finished drawing sits in the corner.

**Plain sentences, not scores.** A small study of ArtKrit points this way, and it is also how we want the app to feel.

**What we did not find.** Good evidence on why people give up drawing, or a fair comparison of copying a picture with drawing from life. In one study, art students improved over a course of five months. Four drawings are a beginning, and we should not promise more.

## What the camera can and can't see

`lab/path.ts` shows the vision model every step of all four drawings, finished and not drawn yet, and 11 pages with one part left out. The pages are our own pictures, bent a little, drawn lighter, tilted, on a wooden table in uneven light. That is easier than a real page, so real ones will do worse.

Run on 27 December, on two different tilts of the page, with the step pictures exactly as the app draws them:

| | Right |
| --- | --- |
| A finished step is accepted | 45 of 46 |
| A step that isn't drawn yet is noticed | 44 of 46 |
| One part left out is noticed | 18 of 22 |
| Time for one look | about 0.4 seconds, 0.9 at most |

- **Test what the app really sends.** Our first run used step pictures made outside the browser, and nearly everything passed. With the app's own pictures only 38 of 46 finished steps were accepted. The two looked the same to us, and thin pencil lines were the ones missed. Two changes brought it to 44, and the next point to 45: the photo is made a little clearer before it is sent, and a step that is only lines is done as soon as every line is found.
- **Half a line is not a line.** On a real page the model said "it is there" about circles that were only half drawn, and the app moved on too early. It can now also answer "started". On 20 moments from that page, each asked twice, it went from 30 right answers out of 40 to 40, and never once called a step done too early. On the pretend pages it now misses a left-out part a little more often, 4 times in 22, where it was 2.
- The last layer of shading is the hardest to judge. If someone asks before adding it, the app may already say it's there. That happened on the shell's last step and the feather's fourth.
- **Look closer before saying something isn't there.** The lashes under the eye are a few pixels tall in a photo of the whole page, and the model gave nearly the same answer with or without them: 11 right out of 16. A larger photo, one cut to the page, and clearer words did not help. Now it first points to the eye, and then looks at the lower lid from close by, cut from everything the camera has. That was right 32 times out of 32, also with a small eye drawn to one side. It takes about half a second in all, only on that step, and if the closer look fails the first answer stands.
- Very thin parts are the weak spot. The rim under the eye was missed on finished pages, so the app asks for it and never judges it.
- "The fold of the lid" was often not found. "An arched line over the whole eye, like a low eyebrow" was found every time it was there. How a part is described matters as much as how it is drawn.
- Whether you were gentle enough, and which way your strokes run, are not judged at all. [The measurements](lesson-trials.md) say why.
- Because a look can be mistaken, it never moves the lesson. It can say something kind too early, and that is all. Only "next" moves on, and "go back" always goes back.

**Tested with a real pencil:** the Pear, once, before the last two changes. **Not tested yet:** the other three.

## What we learnt from

We learnt the method and the order of the steps. The pictures and the words are ours, and nothing is traced or copied.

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
2. Add the steps to `src/lib/lessons.ts`, with the level, the pencil and the hand.
3. Add where things are and what each step adds to `src/live/books.ts`, and the sentences, in English and Hindi, to `src/live/says.ts`. Write the Hindi the way friends talk: "tum", short, with the English words people really use. Then run `lab/lines.ts` and `lab/lines-check.ts` for the other nine languages. The tests say what is missing.
4. Add its lines and shading, part by part, to `scripts/guides.py` and run it, so that each part can draw itself on the screen.
5. Run `npm run voices` to record the steps.
6. Run `lab/path.ts` on it. Reword or drop any part that finished pages keep failing.
7. Draw it yourself, with a pencil.
