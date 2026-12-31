/** 隣り合う2文字の入れ替えも1回と数える編集距離 (optimal string alignment) */
const editDistance = (a: string[], b: string[]) => {
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);

  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      const isTransposed = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        substitution,
        isTransposed ? beforePrevious[j - 2] + 1 : Infinity
      );
    }
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length];
};

/** 1 が一致、0 が共通点なし。同じ文字列を何度も比べるため、文字の配列で受け取る */
export const similarity = (a: string[], b: string[]) => {
  const longerLength = Math.max(a.length, b.length);
  return longerLength === 0 ? 1 : 1 - editDistance(a, b) / longerLength;
};
