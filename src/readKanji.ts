import type { ReadingDict } from './readingDict';

const KANJI = /[\p{Script=Han}々]/u;

export const hasKanji = (text: string) => KANJI.test(text);

// 1語ごとの加算が大きいほど、短い語の連続より長い1語を優先する
const WORD_COST = 6000;
const UNKNOWN_KANJI_COST = 30000;
const NON_KANJI_COST = 3000;

// 明日 (アス / アシタ) や市場 (シジョウ / イチバ) の両方が残り、大人 (ウシ) のような珍しい読みが外れる差
const MAX_COST_DIFFERENCE = 4000;
const MAX_READINGS = 5;

type CostByReading = Map<string, number>;

const pickLikelyReadings = (costs: CostByReading) => {
  const sorted = [...costs].sort(([, a], [, b]) => a - b);
  const [, lowestCost] = sorted[0];
  return sorted.filter(([, cost]) => cost <= lowestCost + MAX_COST_DIFFERENCE).slice(0, MAX_READINGS);
};

/**
 * 漢字を含む語を読みに置き換え、ありそうな順に返す。
 * 語への分割と語ごとの読みを組み合わせ、コストの合計が小さいものを選ぶ。
 * 辞書にない文字はそのまま残す。
 */
export const readKanji = (text: string, dict: ReadingDict) => {
  const chars = Array.from(text);
  const costsByEnd: CostByReading[] = Array.from({ length: chars.length + 1 }, () => new Map());
  costsByEnd[0].set('', 0);

  chars.forEach((char, start) => {
    const prefixes = pickLikelyReadings(costsByEnd[start]);
    const offer = (end: number, cost: number, reading: string) => {
      for (const [prefix, prefixCost] of prefixes) {
        const joined = prefix + reading;
        const total = prefixCost + cost;
        if (total < (costsByEnd[end].get(joined) ?? Infinity)) costsByEnd[end].set(joined, total);
      }
    };

    offer(start + 1, hasKanji(char) ? UNKNOWN_KANJI_COST : NON_KANJI_COST, char);
    for (const word of dict.wordsStartingAt(chars, start)) {
      offer(word.end, word.cost + WORD_COST, word.reading);
    }
  });

  return pickLikelyReadings(costsByEnd[chars.length]).map(([reading]) => reading);
};
