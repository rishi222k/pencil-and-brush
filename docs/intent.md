# What we are trying to do

*Written on day one, 25 December 2026. This is where we are heading, not a list of what is finished. The [README](../README.md#what-works-today) says what works today.*

**Pencil and Brush is an app for anyone who wants to pick up sketching.**

You progressively learn the techniques through real practice: as you sketch on paper, a full-duplex agent built with Sarvam's models sees your page, listens and talks with you, guiding you live, step by step, in your own language.

## Why we're making it

For many of us, learning art felt overwhelming: too much at once, no clear place to begin, and nobody to guide us through it. Sketching came to seem unapproachable and discouraging, so we decided we couldn't do it.

With agents, we want to find a way to make that first step easier, and every step after it. Sketching, like any other skill, should feel approachable with the right support.

## Who it's for

People who like art and think they can't make it. They don't need talent or a class. They need something beside them that can see the page.

## Why it has to be live

Drawing is learnt in the moment a line goes wrong. A book can't see that moment. A video keeps playing. An app that scores your photo afterwards is too late, because the line is already finished.

Someone drawing beside you would look, listen and talk all at once. That is what we mean by **full duplex**:

- **It sees** your paper the whole time, and speaks up while you can still change the line.
- **It listens** the whole time, so you can ask in the middle of its sentence.
- **It speaks** your language, briefly, and otherwise leaves you to draw.

## Two ways to get there

**With Sarvam alone.** Saaras, Prism, Sarvam 105B, Translate and Bulbul handle the conversation, and a vision model on Token Factory looks at the paper each time your hand pauses. You can already talk over it. Still to do: quicker replies, using Sarvam's live speech recognition and streaming speech, and looking more often.

**With GPT-Live as well.** GPT-Live watches the video without a break and decides when to say something. Sarvam still takes the careful look, translates and speaks.

We are trying Sarvam alone first. If it feels live enough, that is the version we will ship.

## How it grows

- **Pencil first, then brush.** Brush lessons use the same small steps: one press makes a petal, a few petals make a flower.
- **Small stretches.** Each drawing asks a little more than the one before. [The path](path.md) has four so far.
- **The world around you.** Draw the mug on your table, then your street.
- **A style you love.** Bring a picture, and learn how to draw in that direction.

## What we won't do

- Draw it for you.
- Invent steps. They follow real drawing lessons, so they are the same for everyone.
- Judge. It says what it sees and where to look again, one thing at a time. There is no score.
