# Changelog

日本語の変更履歴は [CHANGELOG-ja.md](CHANGELOG-ja.md) を参照してください。

## [4.0.0]

### Breaking changes

- Renamed `closeWords` to `closewords`, and the type `CloseWordsResult` to `ClosewordsResult`.
- Replaced the third argument `raw` with an options object. Change `closeWords(word, candidates, true)` to `closewords(word, candidates, { scores: true })`. Passing a boolean now rejects with a `TypeError`.
- Replaced the score formula, so scores differ from 3.x. Review any threshold you apply to them. Now 1 means the same spelling and 0.95 means the same pronunciation. See the README for the formula.
- The license changed from ISC to MIT.
- Removed the `AlphabeticString` type. `pronounce` is now a `string`.

### Added

- `threshold` and `limit` options.
- `pronounce` accepts kana as well as romaji.

### Changed

- `engines.node` now states the supported versions, Node.js 14.18 or later.
- Replaced kuromoji and its IPADIC dictionary with readings generated from SudachiDict, which covers newer words and proper nouns such as 令和.
- A word with several common readings, such as 明日 (あす, あした), is compared by whichever reading is closest.
- The dictionary is loaded only when a word containing kanji needs a reading.
- Width, letter case, and ways of writing long vowels no longer lower the score.

### Fixed

- Comparing different words from ESM threw `levenshtein.get is not a function`.
- Scripts with nothing else to do exited before `closeWords` returned a result.
- Different words could score 1 and tie with an exact match.
- `pronounce` was altered before the comparison, for example from `color` to `koor`.

## [3.1.2]

Updated dependencies to fix known vulnerabilities.

## [3.1.1]

Fix dependencies.

## [3.1.0]

Support ESM import. Added dual CJS/ESM build output via `tsdown`.
Switched to `@types/jaro-winkler` and removed the internal type declaration.

## [3.0.0]

Rewrote in TypeScript. Introduced `tsdown` for bundling.
Moved source files to `src/`. Separated README into English / Japanese.

## [2.3.0]

Improved Hepburn-style completion. Format code.

## [2.2.0]

`word.pronounce` and `pronounce` in `candidates[]` are completed Hepburn-style.

## [2.1.4]

Fixed bugs.

## [2.1.3]

Fixed score calculation.

## [2.1.2]

Fixed score calculation.

## [2.1.1]

Fixed `README`. Fixed the issue that only a string could be specified in `word`. Fixed the issue that `word.pronounce` was ignored. Fixed the issue that non-alphabet could be specified for `word.pronounce` and `pronounce` in `candidates[]`. `word.pronounce` and `pronounce` in `candidates[]` are now optional. Fixed a few other bugs.

## [2.1.0]

Added a way to specify the pronunciation of words.

## [2.0.0]

Introduced `fast-levenshtein` and fixed score calculation. The similarity of the original strings is also evaluated.

## [1.0.2]

Introduced `jaro-winkler` and optimized.

## [1.0.1]

Fixed score calculation.

## [1.0.0]

Package released! Introducing morphological analysis.
