// npm pack した tarball を空のプロジェクトに入れ、利用者と同じように ESM と CJS から読み込む。
// dist を直接読むテストでは、package.json の files や exports の誤りに気づけない。

import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const consumer = mkdtempSync(join(tmpdir(), 'closewords-package-'));
const run = (command, cwd = consumer) => execSync(command, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const assertion = `closeWords('東京', ['大阪', 'とうきょう']).then((words) => {
  if (words.join() !== 'とうきょう') throw new Error('unexpected result: ' + words);
  console.log('ok');
});`;

try {
  const [{ filename }] = Object.values(JSON.parse(run(`npm pack --json --pack-destination "${consumer}"`, process.cwd())));
  writeFileSync(join(consumer, 'package.json'), '{ "private": true }');
  writeFileSync(join(consumer, 'esm.mjs'), `import { closeWords } from 'closewords';\n${assertion}`);
  writeFileSync(join(consumer, 'cjs.cjs'), `const { closeWords } = require('closewords');\n${assertion}`);
  run(`npm install --no-audit --no-fund "./${filename}"`);

  for (const script of ['esm.mjs', 'cjs.cjs']) {
    // 結果を返す前にプロセスが終わっても終了コードは 0 になりうるため、出力で確かめる
    const output = run(`node ${script}`).trim();
    if (output !== 'ok') throw new Error(`${script} printed ${JSON.stringify(output)}`);
    console.log(`${script}: ok`);
  }
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
