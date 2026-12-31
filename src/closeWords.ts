import { normalize } from './normalize';
import { loadReadingDict } from './readingDict';
import { hasKanji, readKanji } from './readKanji';
import { similarity } from './similarity';
import { toPhoneticKey } from './toPhoneticKey';
import type { Candidate, CloseWordsOptions, CloseWordsResult } from './types';

/** 読みだけが同じ語を、表記まで同じ語より下に置くための係数 */
const READING_WEIGHT = 0.95;

const PRONOUNCE = /^[\p{Script=Hiragana}\p{Script=Katakana}ーa-z-]+$/u;

const parseWord = (input: unknown, label: string) => {
  const { word, pronounce } = (typeof input === 'string' ? { word: input } : (input ?? {})) as Record<string, unknown>;
  if (typeof word !== 'string') {
    throw new TypeError(`${label} must be a string or an object with a string 'word'.`);
  }
  if (pronounce === undefined) return { word, surface: normalize(word) };

  const normalizedPronounce = typeof pronounce === 'string' ? normalize(pronounce) : '';
  if (!PRONOUNCE.test(normalizedPronounce)) {
    throw new TypeError(`${label}.pronounce must be written in kana or the Latin alphabet.`);
  }
  return { word, surface: normalize(word), pronounce: normalizedPronounce };
};

type ParsedWord = ReturnType<typeof parseWord>;

const parseOptions = (options: unknown) => {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError('options must be an object. The boolean `raw` argument was replaced by `{ scores: true }`.');
  }
  const { scores = false, threshold = 0, limit = Infinity } = options as CloseWordsOptions;
  if (typeof scores !== 'boolean') throw new TypeError('options.scores must be a boolean.');
  if (typeof threshold !== 'number' || !(threshold >= 0 && threshold <= 1)) {
    throw new TypeError('options.threshold must be a number from 0 to 1.');
  }
  if (limit !== Infinity && !(Number.isInteger(limit) && limit > 0)) {
    throw new TypeError('options.limit must be a positive integer.');
  }
  return { scores, threshold, limit };
};

const createPhoneticKeyReader = async (words: ParsedWord[]) => {
  const needsDict = words.some(({ surface, pronounce }) => pronounce === undefined && hasKanji(surface));
  const dict = needsDict ? await loadReadingDict() : undefined;
  return ({ surface, pronounce }: ParsedWord) =>
    toPhoneticKey(pronounce ?? (dict && hasKanji(surface) ? readKanji(surface, dict) : surface));
};

/**
 * Finds the words closest to `word` by spelling and by Japanese pronunciation.
 * Kanji are read with a bundled dictionary, which is loaded on first use.
 *
 * 表記と読みの両方から、`word` に最も近い単語を探します。
 * 漢字の読みには同梱の辞書を使い、必要になったときに一度だけ読み込みます。
 *
 * The score is `max(spelling, pronunciation * 0.95)`, where each similarity is `1 - edit distance / length of the longer text`.
 * Width and letter case are ignored.
 * So 1 means the same spelling and 0.95 means the same pronunciation.
 * When both words have the same spelling and an explicit `pronounce`, only the pronunciations are compared.
 *
 * スコアは `max(表記の類似度, 読みの類似度 * 0.95)` で、類似度はどちらも `1 - 編集距離 / 長いほうの文字数` です。
 * 全角と半角、大文字と小文字は区別しません。
 * 1 は表記が同じ、0.95 は読みが同じことを表します。
 * 表記が同じで、両方に `pronounce` があるときは読みだけを比べます。
 *
 * @param word - Word to compare against. / 基準になる単語
 * @param candidates - Words to search. / 候補の単語
 * @returns The closest words, including ties, or every candidate with its score if `scores` is true.
 * Empty if no candidate reaches `threshold`.
 * / 最も近い単語 (同点はすべて)。`scores` が true なら全候補とスコア。`threshold` に届く候補がなければ空配列
 * @throws {TypeError} If an argument is invalid. / 引数が不正なとき
 *
 * @example
 * await closeWords('東京', ['大阪', 'とうきょう']);
 * // => ['とうきょう']
 *
 * await closeWords('東京', ['大阪', 'とうきょう'], { scores: true, threshold: 0.6 });
 * // => [{ word: 'とうきょう', score: 0.95 }]
 */
export async function closeWords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options?: CloseWordsOptions & { scores?: false }
): Promise<string[]>;
export async function closeWords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options: CloseWordsOptions & { scores: true }
): Promise<CloseWordsResult[]>;
export async function closeWords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options?: CloseWordsOptions
): Promise<string[] | CloseWordsResult[]>;
export async function closeWords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options: CloseWordsOptions = {}
): Promise<string[] | CloseWordsResult[]> {
  const target = parseWord(word, 'word');
  if (!Array.isArray(candidates)) throw new TypeError('candidates must be an array.');
  const parsedCandidates = candidates.map((candidate, index) => parseWord(candidate, `candidates[${index}]`));
  const { scores, threshold, limit } = parseOptions(options);

  const phoneticKeyOf = await createPhoneticKeyReader([target, ...parsedCandidates]);
  const targetKey = phoneticKeyOf(target);

  const scoreOf = (candidate: ParsedWord) => {
    const hasSameSurface = candidate.surface === target.surface;
    const comparesPronounce = target.pronounce !== undefined && candidate.pronounce !== undefined;
    if (hasSameSurface && !comparesPronounce) return 1;

    const readingSimilarity = similarity(targetKey, phoneticKeyOf(candidate));
    if (hasSameSurface) return readingSimilarity === 1 ? 1 : readingSimilarity * READING_WEIGHT;
    return Math.max(similarity(target.surface, candidate.surface), readingSimilarity * READING_WEIGHT);
  };

  const results = parsedCandidates
    .map((candidate) => ({ word: candidate.word, score: scoreOf(candidate) }))
    .filter(({ score }) => score >= threshold)
    .sort((a, b) => b.score - a.score);

  if (scores) return results.slice(0, limit);
  return results
    .filter(({ score }) => score === results[0].score)
    .slice(0, limit)
    .map(({ word }) => word);
}
