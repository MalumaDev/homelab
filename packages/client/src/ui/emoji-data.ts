// Emoji in text, and where Twemoji draws each (FR-C-15, decision-20): values, not words of the interface.

// Every emoji of Unicode's recommended set, skin tones, flags and joined sequences included.
export const emojiPattern = /\p{RGI_Emoji}/gv

// Twemoji names a drawing by its code points in hexadecimal, joined by "-", leaving out U+FE0F unless the
// sequence is joined with U+200D, as Twemoji's own parser does.
export const emojiFile = (emoji: string): string => {
  const kept = emoji.includes('\u200d') ? emoji : emoji.replaceAll('\ufe0f', '')
  // Code points, not UTF-16 units: an emoji is one code point or more.
  const points: string[] = []
  for (const char of kept) points.push((char.codePointAt(0) ?? 0).toString(16))
  return `/emoji/${points.join('-')}.svg`
}

// The drawing behind an emoji whose own glyph is made transparent, so it still selects, copies and is read
// aloud as itself.
export const emojiStyle = (emoji: string): Readonly<Record<string, string>> => ({
  backgroundImage: `url(${emojiFile(emoji)})`,
})

// Text cut into plain runs and emoji, in order.
export const emojiRuns = (
  text: string,
): readonly { readonly emoji: boolean; readonly text: string }[] => {
  const runs: { emoji: boolean; text: string }[] = []
  let at = 0
  for (const found of text.matchAll(emojiPattern)) {
    if (found.index > at) runs.push({ emoji: false, text: text.slice(at, found.index) })
    runs.push({ emoji: true, text: found[0] })
    at = found.index + found[0].length
  }
  if (at < text.length) runs.push({ emoji: false, text: text.slice(at) })
  return runs
}
