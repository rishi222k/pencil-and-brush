/** One question to the vision model, in rupees, counted from the tokens Sarvam reports and its price for Gemma 4, and rounded up by about half. Measured with lab/cost.ts. `step`: is this step there. `notice`: what stands out on the page. `sure`: is that really so. */
export const CALL = { step: 0.03, notice: 0.06, sure: 0.025 };
/** What things cost, in rupees, from Sarvam's price list of December 2026. `look` is one photo compared with one step. A letter is Bulbul v4 Flash, and Odia, on v3, costs half as much again. */
export const PRICE = { letter: 0.002, translatedLetter: 0.004, clip: 0.25, secondHeard: 30 / 3600, meaning: 0.01, look: CALL.step, answer: 0.02 };
