import { describe, expect, it } from 'vitest';
import { closewords } from '../src/index';
import type { Candidate } from '../src/index';

const scoreOf = async (word: string | Candidate, candidate: string | Candidate) => {
  const [result] = await closewords(word, [candidate], { scores: true });
  return result.score;
};

describe('スコア', () => {
  it.each([
    ['東京', '東京'],
    ['ｶﾀｶﾅ', 'カタカナ'],
    ['ABC', 'ａｂｃ'],
    ['', ''],
  ])('幅と大文字小文字を除いて表記が同じなら 1: %s / %s', async (word, candidate) => {
    expect(await scoreOf(word, candidate)).toBe(1);
  });

  it.each([
    ['東京', 'とうきょう'],
    ['東京', 'トウキョウ'],
    ['東京', 'とーきょー'],
    ['東京', 'とう京'],
    ['橋', '箸'],
    ['明日', 'あす'],
    ['明日', 'あした'],
    ['いちば', '市場'],
    ['すし', 'sushi'],
    ['引っ越し', '引越し'],
  ])('読みだけが同じなら 0.95: %s / %s', async (word, candidate) => {
    expect(await scoreOf(word, candidate)).toBe(0.95);
  });

  it.each([
    ['ABC', 'ABD', 2 / 3],
    ['color', 'colour', 5 / 6],
    ['abcdefghij', 'abcdefghji', 9 / 10],
    ['東京', '京東', 1 / 2],
    ['東京', '', 0],
    ['𠮷野家', '吉野', 1 / 3],
  ])('表記の近さは 1 - 編集距離 / 長いほうの文字数: %s / %s', async (word, candidate, expected) => {
    expect(await scoreOf({ word, pronounce: 'a' }, { word: candidate, pronounce: 'zzzzzzzz' })).toBeCloseTo(expected);
  });

  it('読みも表記も違う語は、近い順に並ぶ', async () => {
    const results = await closewords('東京', ['大阪', '東京', '京東', '東京都', 'とうきょう'], { scores: true });
    expect(results.map(({ word }) => word)).toEqual(['東京', 'とうきょう', '東京都', '京東', '大阪']);
  });

  it.each([
    ['東京都', ['東京府', '大阪府', '東京都'], '東京都'],
    ['cat', ['cut', 'dog', 'cat'], 'cat'],
    ['color', ['floor', 'colon', 'colour'], 'colour'],
  ])('似た語が最も近い語と同点にならない (#25): %s', async (word, candidates, closest) => {
    expect(await closewords(word, candidates)).toEqual([closest]);
  });

  it('1文字違いを満点にしない', async () => {
    expect(await scoreOf('カタカナ', 'カタカタ')).toBeLessThan(0.95);
  });

  it('入れ替えても同じスコアになる', async () => {
    expect(await scoreOf('東京都', '大阪')).toBe(await scoreOf('大阪', '東京都'));
  });
});

describe('pronounce', () => {
  it('辞書の読みより優先する', async () => {
    expect(await scoreOf({ word: '東きょう', pronounce: 'とうきょう' }, '東京')).toBe(0.95);
  });

  it.each(['toukyou', 'TOUKYOU', 'トウキョウ', 'to-kyo-'])('かなとローマ字を受け付ける: %s', async (pronounce) => {
    expect(await scoreOf({ word: '東京', pronounce }, 'とうきょう')).toBe(0.95);
  });

  it('表記が同じでも、両方に指定があれば読みを比べる', async () => {
    const tokyo = { word: '東京', pronounce: 'tokyo' };
    expect(await scoreOf(tokyo, { word: '東京', pronounce: 'osaka' })).toBeLessThan(0.5);
    expect(await scoreOf(tokyo, tokyo)).toBe(1);
    expect(await scoreOf(tokyo, '東京')).toBe(1);
  });
});

describe('結果の形', () => {
  it('既定では、最も近い単語を渡されたままの表記で返す', async () => {
    expect(await closewords('カタカナ', ['ひらがな', 'ｶﾀｶﾅ'])).toEqual(['ｶﾀｶﾅ']);
  });

  it('同点はすべて、渡された順に返す', async () => {
    expect(await closewords('はし', ['箸', '山', '橋'])).toEqual(['箸', '橋']);
  });

  it('候補がなければ空配列を返す', async () => {
    expect(await closewords('東京', [])).toEqual([]);
    expect(await closewords('東京', [], { scores: true })).toEqual([]);
  });

  it('threshold ちょうどは残し、届かない候補を除く', async () => {
    const candidates = ['とうきょう', '大阪'];
    expect(await closewords('東京', candidates, { threshold: 0.95, scores: true })).toEqual([
      { word: 'とうきょう', score: 0.95 },
    ]);
    expect(await closewords('東京', candidates, { threshold: 0.96 })).toEqual([]);
  });

  it('limit で件数を絞る', async () => {
    expect(await closewords('はし', ['山', '箸', '橋'], { limit: 1 })).toEqual(['箸']);
    expect(await closewords('はし', ['山', '箸', '橋'], { limit: 2, scores: true })).toHaveLength(2);
  });

  it('並行に呼んでも、それぞれの結果を返す', async () => {
    const results = await Promise.all([closewords('東京', ['とうきょう', '大阪']), closewords('大阪', ['東京', 'おおさか'])]);
    expect(results).toEqual([['とうきょう'], ['おおさか']]);
  });
});

describe('不正な引数', () => {
  it.each<[string, unknown[], string]>([
    ['word が数値', [123, ['a']], 'word must be'],
    ['word が null', [null, ['a']], 'word must be'],
    ['word.word がない', [{}, ['a']], 'word must be'],
    ['candidates が配列でない', ['a', 'b'], 'candidates must be an array'],
    ['候補が null', ['a', ['b', null]], 'candidates[1] must be'],
    ['pronounce が漢字', [{ word: '東京', pronounce: '東京' }, ['a']], 'word.pronounce'],
    ['候補の pronounce が空', ['a', [{ word: 'b', pronounce: '' }]], 'candidates[0].pronounce'],
    ['3.x の raw', ['a', ['b'], true], '{ scores: true }'],
    ['options が null', ['a', ['b'], null], 'options must be an object'],
    ['scores が文字列', ['a', ['b'], { scores: 'yes' }], 'options.scores'],
    ['threshold が範囲外', ['a', ['b'], { threshold: 1.1 }], 'options.threshold'],
    ['threshold が NaN', ['a', ['b'], { threshold: NaN }], 'options.threshold'],
    ['limit が 0', ['a', ['b'], { limit: 0 }], 'options.limit'],
    ['limit が小数', ['a', ['b'], { limit: 1.5 }], 'options.limit'],
  ])('%s なら TypeError', async (_name, args, message) => {
    const call = Reflect.apply(closewords, undefined, args);
    await expect(call).rejects.toThrow(TypeError);
    await expect(call).rejects.toThrow(message);
  });
});
