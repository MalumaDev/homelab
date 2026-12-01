// Text made into the words the index holds (decision-4 point 2, decision-27 point 3): lower case and composed,
// each word stemmed in Italian and in English, then stripped of accents, which the stemmers read.
import EnglishStemmer from './snowball/english-stemmer.js'
import ItalianStemmer from './snowball/italian-stemmer.js'

const italian = new ItalianStemmer()
const english = new EnglishStemmer()

const plain = (word: string): string => word.normalize('NFD').replace(/\p{M}/gu, '')

// Text as the palette compares titles: lower case, without accents.
export const folded = (text: string): string => plain(text.toLowerCase())

// One word, lower case and composed, as each language's stem stripped of accents.
export type Stems = Readonly<{ it: string; en: string }>
// Each word's stems kept once worked out: every search stems its results' passages again (S10 step 1).
// ponytail: emptied whole when full; a least-recently-used order if a language's words ever outgrow it.
const stemmed = new Map<string, Stems>()
export const stemOf = (word: string): Stems => {
  const known = stemmed.get(word)
  if (known !== undefined) return known
  if (stemmed.size >= 100_000) stemmed.clear()
  const stems = stemFresh(word)
  stemmed.set(word, stems)
  return stems
}
const stemFresh = (word: string): Stems => {
  const composed = word
    .toLowerCase()
    .normalize('NFC')
    .replaceAll('’', "'")
    .replace(/^'+|'+$/g, '')
  return { it: plain(italian.stemWord(composed)), en: plain(english.stemWord(composed)) }
}

// Words are runs of letters and digits; an apostrophe inside one stays, for Italian's elisions (dell'archivio).
export const wordPattern = /[\p{L}\p{N}'’]+/gu

export const stemsOf = (text: string): Stems[] =>
  (text.match(wordPattern) ?? []).map(stemOf).filter((each) => each.it !== '')

// A text's words as the index holds them, each language's stems in order.
export const stems = (text: string): Stems => {
  const each = stemsOf(text)
  return { it: each.map((word) => word.it).join(' '), en: each.map((word) => word.en).join(' ') }
}
