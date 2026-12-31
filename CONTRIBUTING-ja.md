[English](CONTRIBUTING.md) | **日本語**

# コントリビュートガイド

closewords の改善にご協力いただき、ありがとうございます。Issue と Pull Request は日本語でも英語でも受け付けています。

## 問題を報告する

[Issue](https://github.com/betterlib/closewords/issues) に、closewords のバージョン、Node.js のバージョン、実行したコード、期待した結果を書いてください。

スコアがおかしいと感じたときは、比べた2つの単語とそれぞれの読みも書いてください。漢字の読みを間違えているだけのことがあります。`pronounce` を指定してスコアが直るなら、原因は辞書の読みです。

## 開発環境の準備

開発には Node.js 22.18 以上か 24.11 以上が必要です。公開しているパッケージ自体は Node.js 14.18 以上に対応しています。

```sh
git clone https://github.com/betterlib/closewords.git
cd closewords
npm ci
npm test
```

初回の `npm test` か `npm run build` で、SudachiDict から約 70MB をダウンロードして `dict/` を生成します。2回目以降は生成済みのものを使います。`dict/` はコミットしません。

| コマンド | 内容 |
| --- | --- |
| `npm test` | ビルドしてから vitest でテストを実行する |
| `npm run typecheck` | 型を検査する |
| `npm run test:package` | npm に公開する形に固めて空のプロジェクトにインストールし、ESM と CJS から読み込む |
| `npm run test:release` | リリースのワークフローがバージョンを決める処理をテストする |
| `npm run docs:build` | `base/` からドキュメントを生成する |
| `npm run docs:check` | 生成したドキュメントが `base/` の内容と違えば失敗する |

## コードの構成

| ファイル | 役割 |
| --- | --- |
| `src/closewords.ts` | 引数を検証してスコアを計算する |
| `src/readKanji.ts` | 漢字を含む単語を分割し、ありそうな読みを並べる |
| `src/readingDict.ts` | 辞書を読み込んで検索する |
| `src/toPhoneticKey.ts` | 読みをローマ字に変換し、書き方の違いをなくす |
| `src/similarity.ts` | 編集距離から類似度を計算する |
| `scripts/build-dict.mjs` | SudachiDict から辞書を生成する |

## 開発の方針

- スコアは README の計算式で説明できる状態を保ちます。特定の単語だけの加点はしません。計算式や `src/readKanji.ts` の定数を変えると全利用者の結果が変わるため、Pull Request に変更前後のスコアを載せてください。
- 単語の読みの間違いは、できるだけ [SudachiDict](https://github.com/WorksApplications/SudachiDict) 側で直します。このリポジトリに例外は追加しません。
- 実行時の依存はなるべく増やしません。現在は `wanakana` だけです。
- `engines.node` に書いたすべてのバージョンで動く状態を保ちます。CI では最も古いバージョンでも実行します。
- 動作を変えるときはテストを追加します。バグの修正では、修正前に失敗するテストを追加してください。

## ドキュメント

`README.md` と `CONTRIBUTING.md`、それぞれの `-ja.md` は [Kiritan](https://github.com/otnc/kiritan) で生成しています。`base/` のファイルを日英とも編集し、`npm run docs:build` を実行して、生成結果もコミットしてください。

`CHANGELOG.md` と `CHANGELOG-ja.md` は手で書きます。利用者に影響する変更は、`## [4.1.0]` のような次のバージョンの見出しの下に、両方とも追記してください。

## Pull Request

1つの Pull Request で扱う話題は1つに絞り、変更が必要な理由を書いてください。コミットメッセージは `fix: ...` のような [Conventional Commits](https://www.conventionalcommits.org) の形式で、英語で書きます。Pull Request を作る前に、次のコマンドを実行してください。

```sh
npm run typecheck && npm run docs:check && npm test && npm run test:package
```

コントリビュートした内容は [MIT License](LICENSE) で公開されることに同意したものとみなします。

## 辞書を更新する (メンテナー向け)

`scripts/build-dict.mjs` の `SUDACHI_VERSION` を [SudachiDict のリリース](https://github.com/WorksApplications/SudachiDict/releases)に合わせて変え、`LEXICON_SHA256` にある3つの SHA-256 も更新します。収録する単語や行の形式を変えたときは `FORMAT_VERSION` も上げます。続けて `npm test` を実行すると、辞書が作り直されます。`licenses/sudachidict` のファイルがそのリリースの内容と同じかも確認してください。

## リリースする (メンテナー向け)

1. `CHANGELOG.md` と `CHANGELOG-ja.md` の両方に新しいバージョンの内容を書き、`main` にマージします。`package.json` のバージョンは変えません。
2. Actions タブから、`main` で `release` ワークフロー (`publish.yml`) を実行します。`version` には `patch`、`minor`、`major`、`prerelease` のどれかか、`4.1.0` のようなバージョンを入力します。プレリリースでは `preid` に `beta` のような識別子を入力します。

ワークフローは検査を実行し、バージョンのコミットとタグを push して npm に公開し、`CHANGELOG.md` の内容で GitHub Release を作ります。どちらかの変更履歴にそのバージョンの記載がなければ、公開の前に止まります。

途中で失敗したときは、`4.1.0` のように同じバージョンを入力して、もう一度ワークフローを実行してください。済んでいる処理は飛ばします。`patch` などを入力すると次のバージョンが選ばれることがあるため、やり直しには使わないでください。

npm への公開には [trusted publishing](https://docs.npmjs.com/trusted-publishers/) を使うため、npm のトークンは不要です。この設定は `publish.yml` というファイル名に結び付いているので、ファイル名は変えないでください。
