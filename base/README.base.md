# closewords

:::kiritan{locale=en}
Finds the closest word in a list by comparing both spelling and Japanese pronunciation, including kanji.
:::

:::kiritan{locale=ja}
表記と読みの両方を比べて、単語のリストから最も近い単語を探すライブラリです。漢字にも対応しています。
:::

:::kiritan{locale=en}
## Installation
:::

:::kiritan{locale=ja}
## インストール
:::

```sh
npm install closewords
```

:::kiritan{locale=en}
Requires Node.js 14.18 or later.
:::

:::kiritan{locale=ja}
Node.js 14.18 以上が必要です。
:::

:::kiritan{locale=en}
## Usage
:::

:::kiritan{locale=ja}
## 使い方
:::

```ts
import { closewords } from 'closewords';

const candidates = ['大阪', '東京都', 'とうきょう', 'とっこう'];

await closewords('東京', candidates);
// => ['とうきょう']

await closewords('東京', candidates, { scores: true, threshold: 0.7 });
// => [
//   { word: 'とうきょう', score: 0.95 },
//   { word: '東京都', score: 0.7388888888888888 }
// ]
```

### `closewords(word, candidates, options?)`

:::kiritan{locale=en}
`word` and each candidate are a string or `{ word, pronounce? }`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `scores` | `boolean` | `false` | Return every candidate with its score, in descending order. |
| `threshold` | `number` | `0` | Drop candidates scoring below this value (0 to 1). |
| `limit` | `number` | `Infinity` | Maximum number of results. |

By default it resolves to the closest words as `string[]`, including ties. With `scores: true` it resolves to `{ word: string; score: number }[]`. If no candidate reaches `threshold`, the array is empty. Invalid arguments reject with a `TypeError`.
:::

:::kiritan{locale=ja}
`word` と各候補には、文字列か `{ word, pronounce? }` を渡します。

| オプション | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `scores` | `boolean` | `false` | 全候補をスコア付きで、スコアの高い順に返す |
| `threshold` | `number` | `0` | スコアがこの値 (0〜1) に届かない候補を除く |
| `limit` | `number` | `Infinity` | 結果の最大件数 |

デフォルトでは最も近い単語を `string[]` で返します。同点の単語はすべて含みます。`scores: true` を指定すると `{ word: string; score: number }[]` を返します。`threshold` に届く候補がなければ空配列です。引数が不正なときは `TypeError` で reject します。
:::

:::kiritan{locale=en}
## Score

The score is `max(spelling, pronunciation × 0.95)`. Each similarity is `1 - edit distance / length of the longer text`, and swapping two adjacent characters counts as one edit. Spellings are compared character by character, pronunciations as romaji.

| Compared with 東京 | Score | |
| --- | --- | --- |
| 東京 | 1 | Same spelling |
| とうきょう, とーきょー, とう京 | 0.95 | Same pronunciation |
| 東京都 | 0.74 | |
| 大阪 | 0.27 | |

Full-width and half-width forms, letter case, and ways of writing long vowels are treated as the same. Homophones such as 橋 and 箸 also score 0.95.
:::

:::kiritan{locale=ja}
## スコア

スコアは `max(表記の類似度, 読みの類似度 × 0.95)` です。類似度はどちらも `1 - 編集距離 / 長いほうの文字数` で、隣り合う2文字の入れ替えは1回の編集と数えます。表記は元の文字のまま、読みはローマ字にして比べます。

| 東京と比べる単語 | スコア | |
| --- | --- | --- |
| 東京 | 1 | 表記が同じ |
| とうきょう、とーきょー、とう京 | 0.95 | 読みが同じ |
| 東京都 | 0.74 | |
| 大阪 | 0.27 | |

全角と半角、大文字と小文字、長音の書き方の違いは区別しません。「橋」と「箸」のような同音異義語も 0.95 になります。
:::

:::kiritan{locale=en}
## Specifying the pronunciation

A word with several common readings, such as 明日 (あす, あした), is compared by whichever reading is closest. Rare readings are ignored, and a word missing from the dictionary may be misread. For example, 東きょう is read as ヒガシキョウ, and numbers in digits such as 3月 are not read. Pass `pronounce` in kana or romaji to use your own reading. Kana is more reliable, because romaji such as `tokyo` drops long vowels.
:::

:::kiritan{locale=ja}
## 読みを指定する

「明日」(あす、あした) のように、よく使う読みが複数ある単語では、最も近い読みで比べます。めったに使わない読みは対象になりません。辞書にない単語は読みを間違えることもあり、たとえば「東きょう」は「ヒガシキョウ」と読まれます。「3月」のような算用数字も読めません。別の読みを使うには、`pronounce` をかなかローマ字で指定してください。`tokyo` のようなローマ字では長音が省かれるため、かなのほうが確実です。
:::

```ts
await closewords({ word: '東きょう', pronounce: 'とうきょう' }, ['東京', '東京都']);
// => ['東京']
```

:::kiritan{locale=en}
If two words have the same spelling and both have `pronounce`, only the pronunciations are compared.
:::

:::kiritan{locale=ja}
表記が同じ単語でも、両方に `pronounce` があれば読みだけを比べます。
:::

:::kiritan{locale=en}
## Performance

The dictionary is loaded once, the first time a word containing kanji needs a reading. In our measurement this took about 0.4 seconds and brought the memory usage of the process to about 240 MB. Words without kanji do not load it.

Scoring runs on the calling thread. 10,000 candidates containing kanji took about 1 to 3 seconds, depending on how many readings they have, so run large lists in a worker if blocking is a problem.
:::

:::kiritan{locale=ja}
## 性能

辞書は、漢字を含む単語の読みが初めて必要になったときに一度だけ読み込みます。手元の計測では約0.4秒かかり、プロセス全体のメモリ使用量は約 240MB になりました。漢字を含まない単語だけなら読み込みません。

スコアの計算は呼び出し元のスレッドで行います。漢字を含む1万件の候補では、読みの数によって約1〜3秒かかりました。その間スレッドが止まると困る場合は、Worker の中で呼び出してください。
:::

:::kiritan{locale=en}
## Changelog

See [CHANGELOG.md](CHANGELOG.md).
:::

:::kiritan{locale=ja}
## 変更履歴

[CHANGELOG-ja.md](CHANGELOG-ja.md) を参照してください。
:::

:::kiritan{locale=en}
## License

[MIT License](LICENSE). The bundled dictionary is generated from [SudachiDict](https://github.com/WorksApplications/SudachiDict) and is covered by the licenses in [licenses/sudachidict](licenses/sudachidict).
:::

:::kiritan{locale=ja}
## ライセンス

[MIT License](LICENSE) です。同梱の辞書は [SudachiDict](https://github.com/WorksApplications/SudachiDict) から生成したもので、[licenses/sudachidict](licenses/sudachidict) のライセンスが適用されます。
:::
