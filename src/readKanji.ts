import type { ReadingDict } from './readingDict';

const KANJI = /[\p{Script=Han}々]/u;

export const hasKanji = (text: string) => KANJI.test(text);

// 1語ごとの加算が大きいほど、短い語の連続より長い1語を優先する
const WORD_COST = 6000;
const UNKNOWN_KANJI_COST = 30000;
const NON_KANJI_COST = 3000;

/**
 * 漢字を含む語を読みに置き換える。
 * コストの合計が最小になる分割を選び、辞書にない文字はそのまま残す。
 */
export const readKanji = (text: string, dict: ReadingDict) => {
  const chars = Array.from(text);
  const best: { cost: number; reading: string }[] = [{ cost: 0, reading: '' }];

  chars.forEach((char, start) => {
    const prefix = best[start];
    const offer = (end: number, cost: number, reading: string) => {
      const total = prefix.cost + cost;
      if (!best[end] || total < best[end].cost) {
        best[end] = { cost: total, reading: prefix.reading + reading };
      }
    };

    offer(start + 1, hasKanji(char) ? UNKNOWN_KANJI_COST : NON_KANJI_COST, char);
    for (const word of dict.wordsStartingAt(chars, start)) {
      offer(word.end, word.cost + WORD_COST, word.reading);
    }
  });

  return best[chars.length].reading;
};
