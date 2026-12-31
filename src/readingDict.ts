import { readFile } from 'fs/promises';
import path from 'path';
import { promisify } from 'util';
import { gunzip } from 'zlib';

const TAB = 0x09;
const NEWLINE = 0x0a;

/**
 * 「表記\t読み\tコスト」の行を UTF-8 のバイト順に並べた TSV を引く。
 * Map に展開するとメモリを数倍使うため、Buffer のまま二分探索する。
 */
export const createReadingDict = (tsv: Buffer) => {
  const findFirstLineFrom = (key: Buffer, searchStart: number) => {
    let low = searchStart;
    let high = tsv.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      // lastIndexOf の負の位置は末尾からの指定になるため、0 は渡さない
      const lineStart = middle === 0 ? 0 : tsv.lastIndexOf(NEWLINE, middle - 1) + 1;
      if (tsv.compare(key, 0, key.length, lineStart, Math.min(lineStart + key.length, tsv.length)) < 0) {
        low = tsv.indexOf(NEWLINE, middle) + 1;
      } else {
        high = lineStart;
      }
    }
    return low;
  };

  /** chars の start 文字目から始まる収録語を、短い順にすべて返す */
  function* wordsStartingAt(chars: string[], start: number) {
    let searchStart = 0;
    for (let end = start + 1; end <= chars.length; end++) {
      const key = Buffer.from(chars.slice(start, end).join(''));
      const line = findFirstLineFrom(key, searchStart);
      const keyEnd = line + key.length;
      if (!tsv.subarray(line, keyEnd).equals(key)) return;

      if (tsv[keyEnd] === TAB) {
        const [reading, cost] = tsv.toString('utf8', keyEnd + 1, tsv.indexOf(NEWLINE, keyEnd)).split('\t');
        yield { end, reading, cost: Number(cost) };
      }
      searchStart = line;
    }
  }

  return { wordsStartingAt };
};

export type ReadingDict = ReturnType<typeof createReadingDict>;

// src と dist のどちらから見ても、1つ上がパッケージのルートになる
const DICT_PATH = path.join(__dirname, '../dict/readings.tsv.gz');

const readDictFile = async () => createReadingDict(await promisify(gunzip)(await readFile(DICT_PATH)));

let loading: Promise<ReadingDict> | undefined;

export const loadReadingDict = () => {
  loading ??= readDictFile().catch((error: unknown) => {
    // 失敗した Promise を残すと、一時的な I/O エラーのあとも読み込めなくなる
    loading = undefined;
    throw error;
  });
  return loading;
};
