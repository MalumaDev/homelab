// Text made into the words the index holds (decision-4 point 2, decision-27 point 3): lower case and composed,
// each word stemmed in Italian and in English, then stripped of accents, which the stemmers read.
import EnglishStemmer from './snowball/english-stemmer.js'
import ItalianStemmer from './snowball/italian-stemmer.js'

const italian = new ItalianStemmer()
const english = new EnglishStemmer()

const plain = (word: string): string => word.normalize('NFD').replace(/\p{M}/gu, '')

// Words are runs of letters and digits; an apostrophe inside one stays, for Italian's elisions (dell'archivio).
const words = (text: string): string[] =>
  text
    .toLowerCase()
    .normalize('NFC')
    .replaceAll('’', "'")
    .split(/[^\p{L}\p{N}']+/u)
    .map((word) => word.replace(/^'+|'+$/g, ''))
    .filter((word) => word !== '')

export type Stems = Readonly<{ it: string; en: string }>

export const stems = (text: string): Stems => {
  const each = words(text)
  return {
    it: each.map((word) => plain(italian.stemWord(word))).join(' '),
    en: each.map((word) => plain(english.stemWord(word))).join(' '),
  }
}
