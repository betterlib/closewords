// SudachiDict の語彙表から、漢字を含む表記の読み表 dict/readings.tsv.gz を生成する。
// 各行は「表記\t読み\tコスト」で、実行時に二分探索できるよう UTF-8 のバイト順に並べる。

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import AdmZip from 'adm-zip';

const SUDACHI_VERSION = '20261015';
const LEXICON_SHA256 = {
  small_lex: 'e14eb78decd7b059218735738a626c618388da3f1faedb62e5509a1ca1657041',
  core_lex: '32c1dc51db66218fdd68975ec3ecbd806628bc1f027ba4834baabd548fae2bae',
  notcore_lex: 'b9e980a75a7d6500782bddd5ed661c389ed9ac165c582fb16d1b0bafcae0d53b',
};
// 収録基準や行の形式を変えたら上げる。生成済みの辞書を作り直す目印になる
const FORMAT_VERSION = 1;

const MAX_SURFACE_LENGTH = 64;
const HAS_KANJI = /[\p{Script=Han}々]/u;
const KATAKANA_READING = /^[ァ-ヺー]+$/;

const dictDir = new URL('../dict/', import.meta.url);
const readingsFile = new URL('readings.tsv.gz', dictDir);
const versionFile = new URL('VERSION', dictDir);
const version = `SudachiDict ${SUDACHI_VERSION} / format ${FORMAT_VERSION}\n`;

const downloadLexicon = async ([name, sha256]) => {
  const url = `https://sudachi.s3-ap-northeast-1.amazonaws.com/sudachidict-raw/${SUDACHI_VERSION}/${name}.zip`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
  const zip = Buffer.from(await response.arrayBuffer());
  const actual = createHash('sha256').update(zip).digest('hex');
  if (actual !== sha256) throw new Error(`SHA-256 mismatch for ${url}: ${actual}`);
  return new AdmZip(zip).readFile(`${name}.csv`);
};

function* linesOf(buffer) {
  for (let start = 0; start < buffer.length; ) {
    const newline = buffer.indexOf(0x0a, start);
    const end = newline === -1 ? buffer.length : newline;
    yield buffer.toString('utf8', start, end);
    start = end + 1;
  }
}

const collectReadings = (lexicons) => {
  const readings = new Map();
  for (const lexicon of lexicons) {
    for (const line of linesOf(lexicon)) {
      // カンマを含む表記は引用符で囲まれて列がずれるが、読みの検査で除外される
      const fields = line.split(',');
      const [rawSurface, leftId, , rawCost] = fields;
      const reading = fields[11];
      // 左文脈 ID が -1 の行は分割情報から参照されるだけで、単独では出現しない
      if (leftId === '-1' || !KATAKANA_READING.test(reading ?? '')) continue;

      // src/normalize.ts と同じ正規化
      const surface = rawSurface.normalize('NFKC').toLowerCase();
      if (!HAS_KANJI.test(surface) || surface.length > MAX_SURFACE_LENGTH) continue;

      const cost = Math.max(0, Number(rawCost));
      const known = readings.get(surface);
      if (!known || cost < known.cost) readings.set(surface, { reading, cost });
    }
  }
  return readings;
};

if (existsSync(readingsFile) && existsSync(versionFile) && readFileSync(versionFile, 'utf8') === version) {
  console.log(`dict is up to date: ${version.trim()}`);
} else {
  const readings = collectReadings(await Promise.all(Object.entries(LEXICON_SHA256).map(downloadLexicon)));
  const lines = [...readings]
    .map(([surface, { reading, cost }]) => Buffer.from(`${surface}\t${reading}\t${cost}\n`))
    .sort(Buffer.compare);
  mkdirSync(dictDir, { recursive: true });
  writeFileSync(readingsFile, gzipSync(Buffer.concat(lines), { level: 9 }));
  writeFileSync(versionFile, version);
  console.log(`wrote ${fileURLToPath(readingsFile)}: ${readings.size} entries`);
}
