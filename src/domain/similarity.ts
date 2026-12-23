/**
 * Text similarity primitives: tokenizing, stop-word removal, coarse stemming,
 * Jaccard similarity and Levenshtein edit distance. Pure functions only.
 */

/** Common English function words that carry no matching signal. */
export const STOP_WORDS: ReadonlySet<string> = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'but',
  'of',
  'in',
  'on',
  'at',
  'to',
  'for',
  'with',
  'near',
  'by',
  'from',
  'into',
  'over',
  'under',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'it',
  'its',
  'this',
  'that',
  'these',
  'those',
  'my',
  'your',
  'our',
  'their',
  'i',
  'we',
  'you',
  'he',
  'she',
  'they',
  'me',
  'has',
  'have',
  'had',
  'not',
  'no',
  'as',
  'about',
  'some',
  'very',
]);

/** Lowercase and split into alphanumeric tokens of at least 2 characters. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
}

export function removeStopWords(tokens: readonly string[]): string[] {
  return tokens.filter((token) => !STOP_WORDS.has(token));
}

const MIN_STEM_LENGTH = 3;

/**
 * Coarse suffix stripping: -ies, -es (after ch/sh/x/ss), -ing, -ed, -s.
 * Deliberately simple; it only needs to be consistent on both sides of a comparison.
 */
export function stem(word: string): string {
  if (word.length <= MIN_STEM_LENGTH) return word;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (/(ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('ing') && word.length - 3 >= MIN_STEM_LENGTH) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length - 2 >= MIN_STEM_LENGTH) return word.slice(0, -2);
  if (word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

/** Index words by stem. The value is the first original word seen for that stem. */
export function indexTerms(words: Iterable<string>): Map<string, string> {
  const terms = new Map<string, string>();
  for (const word of words) {
    const key = stem(word);
    if (!terms.has(key)) terms.set(key, word);
  }
  return terms;
}

/** Tokenize, drop stop words and stem. Keys are stems, values are display words. */
export function textTerms(text: string): Map<string, string> {
  return indexTerms(removeStopWords(tokenize(text)));
}

/** Jaccard similarity of two collections treated as sets. Two empty sets score 0. */
export function jaccard<T>(a: Iterable<T>, b: Iterable<T>): number {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  return intersection / (setA.size + setB.size - intersection);
}

/** Jaccard similarity of the normalized (stop-word-free, stemmed) terms of two texts. */
export function textSimilarity(a: string, b: string): number {
  return jaccard(textTerms(a).keys(), textTerms(b).keys());
}

/** Levenshtein edit distance (insert, delete, substitute; each cost 1). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + substitutionCost,
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}
