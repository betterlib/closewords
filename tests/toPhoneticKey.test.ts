import { describe, expect, it } from 'vitest';
import { toPhoneticKey } from '../src/toPhoneticKey';

describe('toPhoneticKey', () => {
  it.each([
    [['とうきょう', 'トウキョウ', 'とーきょー', 'トーキョー', 'to-kyo-'], 'toukyou'],
    [['おおさか', 'おうさか', 'オーサカ', 'oosaka'], 'ousaka'],
    [['せんせい', 'せんせー', 'センセエ'], 'sensei'],
    [['サーバー', 'さあばあ'], 'saabaa'],
    [['はし', 'hasi', 'hashi'], 'hashi'],
    [['つづき', 'つずき'], 'tsuzuki'],
    [['きって'], 'kitte'],
  ])('同じ音の書き方をそろえる: %j', (readings, key) => {
    expect(readings.map(toPhoneticKey)).toEqual(readings.map(() => key));
  });

  it.each(['color', 'lion', 'night', 'e-mail', 'xyz'])('日本語のローマ字でない綴りは変えない: %s', (word) => {
    expect(toPhoneticKey(word)).toBe(word);
  });

  it('かなと英字が混ざる語では、かなだけを変換する', () => {
    expect(toPhoneticKey('tシャツ')).toBe('tshatsu');
  });
});
