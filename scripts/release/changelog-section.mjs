// 変更履歴から1つのバージョンの節を出力する。節がないか空ならエラーで終わる。
// Usage: node scripts/release/changelog-section.mjs <file> <version>

import { readFileSync } from 'node:fs';

const [file, version] = process.argv.slice(2);
const section = readFileSync(file, 'utf8')
  .split(/^## /m)
  .find((text) => text.startsWith(`[${version}]`));
const body = section?.slice(section.indexOf('\n')).trim();
if (!body) throw new Error(`${file} has no entry for ${version}`);
console.log(body);
