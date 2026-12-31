# closewords

[English](README.md) | **日本語**

表記と読みの両方を比べて、単語のリストから最も近い単語を探すライブラリです。漢字にも対応しています。

## インストール

```sh
npm install closewords
```

## 使い方

```ts
import { closeWords } from 'closewords';

const candidates = ['大阪', '東京都', 'とうきょう', 'とっこう'];

await closeWords('東京', candidates);
// => ['とうきょう']

await closeWords('東京', candidates, { scores: true, threshold: 0.7 });
// => [
//   { word: 'とうきょう', score: 0.95 },
//   { word: '東京都', score: 0.7388888888888888 }
// ]
```

### `closeWords(word, candidates, options?)`

`word` と各候補には、文字列か `{ word, pronounce? }` を渡します。

| オプション | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `scores` | `boolean` | `false` | 全候補をスコア付きで、スコアの高い順に返す |
| `threshold` | `number` | `0` | スコアがこの値 (0〜1) に届かない候補を除く |
| `limit` | `number` | `Infinity` | 結果の最大件数 |

デフォルトでは最も近い単語を `string[]` で返します。同点の単語はすべて含みます。`scores: true` を指定すると `{ word: string; score: number }[]` を返します。`threshold` に届く候補がなければ空配列です。引数が不正なときは `TypeError` で reject します。

## スコア

スコアは `max(表記の類似度, 読みの類似度 × 0.95)` です。類似度はどちらも `1 - 編集距離 / 長いほうの文字数` で、隣り合う2文字の入れ替えは1回の編集と数えます。表記は元の文字のまま、読みはローマ字にして比べます。

| 東京と比べる単語 | スコア | |
| --- | --- | --- |
| 東京 | 1 | 表記が同じ |
| とうきょう、とーきょー、とう京 | 0.95 | 読みが同じ |
| 東京都 | 0.74 | |
| 大阪 | 0.27 | |

全角と半角、大文字と小文字、長音の書き方の違いは区別しません。「橋」と「箸」のような同音異義語も 0.95 になります。

## 読みを指定する

読みが複数ある単語は、いつも同じ読み方になります。辞書にない単語は読みを間違えることもあり、たとえば「東きょう」は「ヒガシキョウ」と読まれます。別の読みを使うには、`pronounce` をかなかローマ字で指定してください。`tokyo` のようなローマ字では長音が省かれるため、かなのほうが確実です。

```ts
await closeWords({ word: '東きょう', pronounce: 'とうきょう' }, ['東京', '東京都']);
// => ['東京']
```

表記が同じ単語でも、両方に `pronounce` があれば読みだけを比べます。

## 性能

辞書は、漢字を含む単語の読みが初めて必要になったときに一度だけ読み込みます。手元の計測では約0.4秒かかり、プロセス全体のメモリ使用量は約 240MB になりました。漢字を含まない単語だけなら読み込みません。

スコアの計算は呼び出し元のスレッドで行います。漢字を含む1万件の候補では約1秒かかりました。その間スレッドが止まると困る場合は、Worker の中で呼び出してください。

## 変更履歴

[CHANGELOG-ja.md](CHANGELOG-ja.md) を参照してください。

## ライセンス

[MIT License](LICENSE) です。同梱の辞書は [SudachiDict](https://github.com/WorksApplications/SudachiDict) から生成したもので、[licenses/sudachidict](licenses/sudachidict) のライセンスが適用されます。
