# What we are trying to do

*Written on day one, 25 December 2026. This is where we are heading, not a list of what is finished. The [README](../README.md#what-works-today) says what works today.*

**We want anyone to be able to pick up drawing and painting, understand the basics, and keep going, with a live teacher in their own language.**

## Who it's for

People who like art and think they can't make it. They don't need talent or a class. They need someone beside them who can see the page.

## Why it has to be live

Drawing is learnt in the moment a line goes wrong. A book can't see that moment. A video keeps playing. An app that marks your photo afterwards is too late, because the line is already finished.

A good teacher watches, listens and speaks all at once. That is what we mean by **full duplex**:

- **It sees** your paper the whole time, and speaks up while you can still change the line.
- **It listens** the whole time, so you can ask in the middle of its sentence.
- **It speaks** your language, briefly, and otherwise leaves you to draw.

## Two ways to get there

**With Sarvam alone.** Saaras, Prism, Sarvam 105B, Translate and Bulbul handle the conversation, and a vision model on Token Factory looks at the paper each time your hand pauses. You can already talk over the teacher. Still to do: quicker replies, using Sarvam's live speech recognition and streaming speech, and looking more often.

**With GPT-Live as well.** GPT-Live watches the video without a break and decides when to say something. Sarvam still takes the careful look, translates and speaks.

We are trying Sarvam alone first. If it feels live enough, that is the version we will ship.

## How it grows

- **Pencil first, then brush.** Brush lessons use the same small steps: one press makes a petal, a few petals make a flower.
- **Levels.** Every drawing has a rating. The next one is always a small stretch.
- **The world around you.** Draw the mug on your table, then your street.
- **A style you love.** Bring a picture, and learn how to draw in that direction.

## What we won't do

- Draw it for you.
- Invent steps. Lessons come from real drawing books, so they are the same for everyone.
- Judge. The teacher names one thing to change, and finishing never costs points.
