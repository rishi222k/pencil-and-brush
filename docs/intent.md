# What we are trying to do

*Written on day one, 25 December 2026. This is where we are heading, not a list of what is finished. The [README](../README.md#what-works-today) says what works today.*

**Pencil and Brush is an app designed to help anyone pick up drawing and painting, and get progressively better at it.**

It supports you while you draw on real paper, with live guidance from a full-duplex agent. It guides you step by step, so you learn the techniques of art by making real drawings, in your own language.

## Why we're making it

For many of us, learning to draw felt unapproachable and discouraging: too much at once, no clear place to begin, and nobody to guide us through it. So we decided we couldn't draw.

But drawing is simply a skill, and anyone can learn it with the right guidance and support. With agents, we want to find a way to make that first step feel approachable, and every step after it a little easier to take.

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
- **Levels.** Every drawing has a rating. The next one is always a small stretch.
- **The world around you.** Draw the mug on your table, then your street.
- **A style you love.** Bring a picture, and learn how to draw in that direction.

## What we won't do

- Draw it for you.
- Invent steps. They come from real drawing books, so they are the same for everyone.
- Judge. It says what it sees and where to look again, one thing at a time. Finishing never costs points.
