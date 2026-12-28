/** The most a caption can hold. In English that is about 140 letters, and in the Indian scripts, where one letter is often written with two or three signs, about 80. The poster always has room for it. */
export const LONGEST = 140;
/** A caption is one piece of text. Where its lines break is up to the poster. */
export const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
