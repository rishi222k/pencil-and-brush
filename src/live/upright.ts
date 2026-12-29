/**
 * People turn their paper to draw, and the camera may stand at any side of it. The models judge a drawing by its place and its slant,
 * so a photo is turned upright before they see it. The edges of the paper give the angle, and the drawing says which side is up.
 * Pure, so it can be tested. As long as nobody is sure, the photo stays the way it always was. A page that has never been on the slant is left alone.
 */
export const TURNING = { /** A page this close to straight counts as straight, and its photo stays exactly as it was. */ straight: 14, /** Degrees the paper may move before we look again. */ moved: 8, /** And before we ask again which side is up. */ other: 28, /** Questions for one step that lead nowhere. */ tries: 3 };
const round = (deg: number) => ((deg % 360) + 360) % 360, apart = (a: number, b: number) => Math.abs(round(a - b + 180) - 180);
export class Upright {
  /** Degrees to turn the photo clockwise. */
  turn: number; /** The drawing itself has told which side is up. */ sure = false;
  private first: number; private lean: number | null = null; private step = -1; private tries = 0; private maybe: number | null = null; private odd = 0;
  /** Photos in a row that show the page on the slant. One alone may be a hand or a shadow across the edge. */ private slanted = 0;
  /** `lies`: the way the camera is expected to stand, in quarter turns. */
  constructor(lies: number) { this.first = this.turn = round(-lies * 90); }
  /** In quarter turns the other way, as the photo wants it. A whole number for a page that lies straight. */
  get lies() { return this.turn % 90 ? 4 - this.turn / 90 : (4 - this.turn / 90) % 4; }
  /** The page lies the way it always has, as far as its edges tell. */
  get straight() { return this.ways()[0] === this.first; }
  /** What the edges of the paper say in this photo, from 0 to 90 degrees, or null when there are none to see. Returns true while the page is on the slant and nobody knows which side is up. */
  see(lean: number | null, step: number) {
    if (step !== this.step) { this.step = step; this.tries = 0; }
    if (!this.sure) this.lean = lean;
    else if (lean !== null) {
      const was = this.lean; this.lean = lean; const near = this.ways().reduce((a, b) => (apart(b, this.turn) < apart(a, this.turn) ? b : a)), off = apart(near, this.turn);
      if (off <= TURNING.other) { this.odd = 0; if (off > TURNING.moved) this.turn = near; }
      else if (++this.odd < 2) this.lean = was; // one odd photo may be a hand across the edge
      else { this.sure = false; this.tries = this.odd = 0; this.maybe = null; this.turn = this.first; }
    }
    if (this.slanted < 2) this.slanted = this.straight ? 0 : this.slanted + 1;
    return !this.sure && this.slanted > 1 && this.tries < TURNING.tries;
  }
  /** The four ways round this photo could be, for the question. The likeliest comes first. */
  ways() { const lean = this.lean ?? 0, from = round(lean + 90 * Math.round((this.first - lean) / 90)), all = [0, 90, 180, 270].map((q) => round(from + q)); if (this.lean === null || apart(from, this.first) <= TURNING.straight) all[0] = this.first; return all; }
  /** The answer: which of `ways`, or null when it could not tell. A page that seems to lie straight is only turned once two photos in a row agree. */
  told(way: number | null) {
    this.tries++; if (way === null) { this.maybe = null; return; }
    if (this.straight && way !== this.first && (this.maybe === null || apart(this.maybe, way) > TURNING.other)) { this.maybe = way; if (this.tries >= TURNING.tries) this.tries--; return; }
    this.turn = way; this.sure = true; this.maybe = null; this.odd = 0;
  }
}
