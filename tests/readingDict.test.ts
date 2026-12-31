import { describe, expect, it } from 'vitest';
import { createReadingDict } from '../src/readingDict';

const dict = createReadingDict(Buffer.from('京\tキョウ\t5\n京\tミヤコ\t9\n東\tヒガシ\t4\n東京\tトウキョウ\t3\n東京都庁\tトウキョウトチョウ\t2\n𠮷\tヨシ\t1\n'));
const surfacesIn = (text: string, start: number) => {
  const chars = Array.from(text);
  return Array.from(dict.wordsStartingAt(chars, start), ({ end }) => chars.slice(start, end).join(''));
};

describe('wordsStartingAt', () => {
  it('間の長さが未収録でも、より長い語まで見つける', () => {
    expect(surfacesIn('東京都庁前', 0)).toEqual(['東', '東京', '東京都庁']);
  });

  it('先頭と末尾の行を引ける', () => {
    expect(surfacesIn('京都', 0)).toEqual(['京', '京']);
    expect(surfacesIn('a𠮷', 1)).toEqual(['𠮷']);
  });

  it('読みが複数あれば、すべてコスト付きで返す', () => {
    expect([...dict.wordsStartingAt(['京'], 0)]).toEqual([
      { end: 1, reading: 'キョウ', cost: 5 },
      { end: 1, reading: 'ミヤコ', cost: 9 },
    ]);
  });

  it.each(['', 'a', '南', '😀', '東\t'])('収録されていない語では何も返さない: %j', (text) => {
    expect(surfacesIn(text, 0).filter((surface) => surface !== '東')).toEqual([]);
  });
});
