import { describe, expect, it } from 'vitest';
import {
  indexTerms,
  jaccard,
  levenshtein,
  removeStopWords,
  stem,
  textSimilarity,
  textTerms,
  tokenize,
} from './similarity';

describe('tokenize', () => {
  it('lowercases and splits on punctuation and whitespace', () => {
    expect(tokenize('Black Folding-Umbrella, found!!')).toEqual([
      'black',
      'folding',
      'umbrella',
      'found',
    ]);
  });

  it('keeps alphanumeric tokens and drops single characters', () => {
    expect(tokenize('750ml bottle a b')).toEqual(['750ml', 'bottle']);
  });

  it('returns an empty list for empty or symbol-only input', () => {
    expect(tokenize('')).toEqual([]);
    expect(tokenize('!!! ---')).toEqual([]);
  });
});

describe('removeStopWords', () => {
  it('drops function words and keeps content words', () => {
    expect(removeStopWords(['the', 'black', 'umbrella', 'with', 'a', 'sticker'])).toEqual([
      'black',
      'umbrella',
      'sticker',
    ]);
  });
});

describe('stem', () => {
  it.each([
    ['folding', 'fold'],
    ['folded', 'fold'],
    ['folds', 'fold'],
    ['scratches', 'scratch'],
    ['boxes', 'box'],
    ['glasses', 'glass'],
    ['batteries', 'battery'],
    ['stickers', 'sticker'],
    ['ties', 'tie'],
    ['engraving', 'engrav'],
    ['engraved', 'engrav'],
  ])('stems %s to %s', (word, expected) => {
    expect(stem(word)).toBe(expected);
  });

  it.each([
    ['glass'], // -ss is not a plural
    ['campus'], // -us is not a plural
    ['iris'], // -is is not a plural
    ['bus'], // too short
    ['sing'], // would leave fewer than 3 letters
    ['need'], // would leave fewer than 3 letters
    ['sticker'],
  ])('leaves %s unchanged', (word) => {
    expect(stem(word)).toBe(word);
  });

  it('makes inflected forms comparable', () => {
    expect(stem('umbrellas')).toBe(stem('umbrella'));
  });
});

describe('indexTerms and textTerms', () => {
  it('keeps the first original word for each stem', () => {
    const terms = indexTerms(['folding', 'folded', 'black']);
    expect([...terms.entries()]).toEqual([
      ['fold', 'folding'],
      ['black', 'black'],
    ]);
  });

  it('removes stop words and stems text', () => {
    const terms = textTerms('The folding umbrellas near the desk');
    expect([...terms.keys()].sort()).toEqual(['desk', 'fold', 'umbrella']);
  });
});

describe('jaccard', () => {
  it('is 1 for identical sets', () => {
    expect(jaccard(['a', 'b'], ['b', 'a'])).toBe(1);
  });

  it('is 0 for disjoint sets', () => {
    expect(jaccard(['a'], ['b'])).toBe(0);
  });

  it('computes intersection over union', () => {
    expect(jaccard(['a', 'b', 'c'], ['b', 'c', 'd'])).toBeCloseTo(2 / 4, 10);
    expect(jaccard(['a', 'b', 'c'], ['a', 'b'])).toBeCloseTo(2 / 3, 10);
  });

  it('ignores duplicates', () => {
    expect(jaccard(['a', 'a', 'b'], ['a', 'b', 'b'])).toBe(1);
  });

  it('is 0 when both sets are empty, and when only one is empty', () => {
    expect(jaccard([], [])).toBe(0);
    expect(jaccard(['a'], [])).toBe(0);
    expect(jaccard([], ['a'])).toBe(0);
  });
});

describe('textSimilarity', () => {
  it('treats inflections and stop words as equivalent', () => {
    expect(textSimilarity('Folding umbrellas', 'folded umbrella')).toBe(1);
    expect(textSimilarity('the black umbrella', 'black umbrella')).toBe(1);
  });

  it('scores partial overlap', () => {
    expect(textSimilarity('blue notebook', 'blue notebook cover')).toBeCloseTo(2 / 3, 10);
  });

  it('scores unrelated texts as 0', () => {
    expect(textSimilarity('black umbrella', 'silver keys')).toBe(0);
  });

  it('scores two empty texts as 0', () => {
    expect(textSimilarity('', '')).toBe(0);
  });
});

describe('levenshtein', () => {
  it('is 0 for equal strings, including empty ones', () => {
    expect(levenshtein('cat', 'cat')).toBe(0);
    expect(levenshtein('', '')).toBe(0);
  });

  it('returns the other length when one side is empty', () => {
    expect(levenshtein('', 'abc')).toBe(3);
    expect(levenshtein('abcd', '')).toBe(4);
  });

  it('counts insertions, deletions and substitutions', () => {
    expect(levenshtein('cat', 'cats')).toBe(1);
    expect(levenshtein('cats', 'cat')).toBe(1);
    expect(levenshtein('cat', 'cut')).toBe(1);
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('flaw', 'lawn')).toBe(2);
  });

  it('is symmetric', () => {
    expect(levenshtein('saturday', 'sunday')).toBe(levenshtein('sunday', 'saturday'));
    expect(levenshtein('saturday', 'sunday')).toBe(3);
  });
});
