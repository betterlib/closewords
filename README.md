# closewords

**English** | [日本語](README-ja.md)

Finds the closest word in a list by comparing both spelling and Japanese pronunciation, including kanji.

## Installation

```sh
npm install closewords
```

Requires Node.js 14.18 or later.

## Usage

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

`word` and each candidate are a string or `{ word, pronounce? }`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `scores` | `boolean` | `false` | Return every candidate with its score, in descending order. |
| `threshold` | `number` | `0` | Drop candidates scoring below this value (0 to 1). |
| `limit` | `number` | `Infinity` | Maximum number of results. |

By default it resolves to the closest words as `string[]`, including ties. With `scores: true` it resolves to `{ word: string; score: number }[]`. If no candidate reaches `threshold`, the array is empty. Invalid arguments reject with a `TypeError`.

## Score

The score is `max(spelling, pronunciation × 0.95)`. Each similarity is `1 - edit distance / length of the longer text`, and swapping two adjacent characters counts as one edit. Spellings are compared character by character, pronunciations as romaji.

| Compared with 東京 | Score | |
| --- | --- | --- |
| 東京 | 1 | Same spelling |
| とうきょう, とーきょー, とう京 | 0.95 | Same pronunciation |
| 東京都 | 0.74 | |
| 大阪 | 0.27 | |

Full-width and half-width forms, letter case, and ways of writing long vowels are treated as the same. Homophones such as 橋 and 箸 also score 0.95.

## Specifying the pronunciation

A word with several common readings, such as 明日 (あす, あした), is compared by whichever reading is closest. Rare readings are ignored, and a word missing from the dictionary may be misread. For example, 東きょう is read as ヒガシキョウ, and numbers in digits such as 3月 are not read. Pass `pronounce` in kana or romaji to use your own reading. Kana is more reliable, because romaji such as `tokyo` drops long vowels.

```ts
await closewords({ word: '東きょう', pronounce: 'とうきょう' }, ['東京', '東京都']);
// => ['東京']
```

If two words have the same spelling and both have `pronounce`, only the pronunciations are compared.

## Performance

The dictionary is loaded once, the first time a word containing kanji needs a reading. In our measurement this took about 0.4 seconds and brought the memory usage of the process to about 240 MB. Words without kanji do not load it.

Scoring runs on the calling thread. 10,000 candidates containing kanji took about 1 to 3 seconds, depending on how many readings they have, so run large lists in a worker if blocking is a problem.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT License](LICENSE). The bundled dictionary is generated from [SudachiDict](https://github.com/WorksApplications/SudachiDict) and is covered by the licenses in [licenses/sudachidict](licenses/sudachidict).
