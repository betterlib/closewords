import { describe, expect, it } from 'vitest';
import { loadReadingDict } from '../src/readingDict';
import { readKanji } from '../src/readKanji';

const read = async (text: string) => readKanji(text, await loadReadingDict());

describe('readKanji', () => {
  it.each([
    ['一般語', '携帯電話', 'ケイタイデンワ'],
    ['一般語', '一人暮らし', 'ヒトリグラシ'],
    ['一般語', '大人', 'オトナ'],
    ['一般語', '二十歳', 'ハタチ'],
    ['一般語', '時々', 'トキドキ'],
    ['活用形', '走った', 'ハシッた'],
    ['活用形', '食べました', 'タベました'],
    ['活用形', '美味しかった', 'オイシカッた'],
    ['複合語', '自動販売機', 'ジドウハンバイキ'],
    ['複合語', '取り扱い説明書', 'トリアツカイセツメイショ'],
    ['地名', '御茶ノ水', 'オチャノミズ'],
    ['地名', '青山一丁目', 'アオヤマイッチョウメ'],
    ['人名', '大谷翔平', 'オオタニショウヘイ'],
    ['人名', '渡邉', 'ワタナベ'],
    ['作品名', '鬼滅の刃', 'キメツノヤイバ'],
    ['新語', '令和', 'レイワ'],
  ])('%sの最もありそうな読みを先頭に返す: %s', async (_kind, text, reading) => {
    expect((await read(text))[0]).toBe(reading);
  });

  it.each([
    ['明日', ['アス', 'アシタ']],
    ['日本', ['ニホン', 'ニッポン']],
    ['市場', ['シジョウ', 'イチバ']],
    ['山崎', ['ヤマザキ', 'ヤマサキ']],
    ['日本市場', ['ニホンシジョウ', 'ニッポンシジョウ']],
  ])('ありそうな読みが複数あれば、どれも返す: %s', async (text, readings) => {
    expect(await read(text)).toEqual(expect.arrayContaining(readings));
  });

  it('めったに使わない読みは返さない', async () => {
    expect(await read('大人')).toEqual(['オトナ']);
  });

  it('辞書にない文字はそのまま残す', async () => {
    expect(await read('xyz東京😀𪚥')).toContain('xyzトウキョウ😀𪚥');
  });
});
