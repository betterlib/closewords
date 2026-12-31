import { normalize } from './normalize';
import { loadReadingDict } from './readingDict';
import { hasKanji, readKanji } from './readKanji';
import { similarity } from './similarity';
import { toPhoneticKey } from './toPhoneticKey';
import type { Candidate, ClosewordsOptions, ClosewordsResult } from './types';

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
  const { scores = false, threshold = 0, limit = Infinity } = options as ClosewordsOptions;
  if (typeof scores !== 'boolean') throw new TypeError('options.scores must be a boolean.');
  if (typeof threshold !== 'number' || !(threshold >= 0 && threshold <= 1)) {
    throw new TypeError('options.threshold must be a number from 0 to 1.');
  }
  if (limit !== Infinity && !(Number.isInteger(limit) && limit > 0)) {
    throw new TypeError('options.limit must be a positive integer.');
  }
  return { scores, threshold, limit };
};

const createPhoneticKeysReader = async (words: ParsedWord[]) => {
  const needsDict = words.some(({ surface, pronounce }) => pronounce === undefined && hasKanji(surface));
  const dict = needsDict ? await loadReadingDict() : undefined;
  return ({ surface, pronounce }: ParsedWord) => {
    const usesDict = dict && pronounce === undefined && hasKanji(surface);
    const readings = usesDict ? readKanji(surface, dict) : [pronounce ?? surface];
    return readings.map((reading) => Array.from(toPhoneticKey(reading)));
  };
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
 * If a word has several likely readings, the closest pair is used.
 * So 1 means the same spelling and 0.95 means the same pronunciation.
 * When both words have the same spelling and an explicit `pronounce`, only the pronunciations are compared.
 *
 * スコアは `max(表記の類似度, 読みの類似度 * 0.95)` で、類似度はどちらも `1 - 編集距離 / 長いほうの文字数` です。
 * 全角と半角、大文字と小文字は区別しません。
 * ありそうな読みが複数ある単語では、最も近い組み合わせを使います。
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
 * await closewords('東京', ['大阪', 'とうきょう']);
 * // => ['とうきょう']
 *
 * await closewords('東京', ['大阪', 'とうきょう'], { scores: true, threshold: 0.6 });
 * // => [{ word: 'とうきょう', score: 0.95 }]
 */
export async function closewords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options?: ClosewordsOptions & { scores?: false }
): Promise<string[]>;
export async function closewords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options: ClosewordsOptions & { scores: true }
): Promise<ClosewordsResult[]>;
export async function closewords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options?: ClosewordsOptions
): Promise<string[] | ClosewordsResult[]>;
export async function closewords(
  word: string | Candidate,
  candidates: readonly (string | Candidate)[],
  options: ClosewordsOptions = {}
): Promise<string[] | ClosewordsResult[]> {
  const target = parseWord(word, 'word');
  if (!Array.isArray(candidates)) throw new TypeError('candidates must be an array.');
  const parsedCandidates = candidates.map((candidate, index) => parseWord(candidate, `candidates[${index}]`));
  const { scores, threshold, limit } = parseOptions(options);

  const phoneticKeysOf = await createPhoneticKeysReader([target, ...parsedCandidates]);
  const targetKeys = phoneticKeysOf(target);
  const targetChars = Array.from(target.surface);

  const scoreOf = (candidate: ParsedWord) => {
    const hasSameSurface = candidate.surface === target.surface;
    const comparesPronounce = target.pronounce !== undefined && candidate.pronounce !== undefined;
    if (hasSameSurface && !comparesPronounce) return 1;

    const readingSimilarity = Math.max(
      ...phoneticKeysOf(candidate).flatMap((key) => targetKeys.map((targetKey) => similarity(targetKey, key)))
    );
    if (hasSameSurface) return readingSimilarity === 1 ? 1 : readingSimilarity * READING_WEIGHT;
    return Math.max(similarity(targetChars, Array.from(candidate.surface)), readingSimilarity * READING_WEIGHT);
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
