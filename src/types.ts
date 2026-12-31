/**
 * A word with an optional pronunciation.
 * 読みを指定できる単語
 */
export interface Candidate {
  /** The word itself. / 単語 */
  word: string;
  /**
   * Pronunciation in kana or romaji, used instead of the dictionary reading.
   * かなまたはローマ字の読み。辞書の読みの代わりに使う
   */
  pronounce?: string;
}

/**
 * A candidate and its similarity score.
 * 候補とその類似度
 */
export interface CloseWordsResult {
  /** The candidate word as given. / 渡された候補の単語 */
  word: string;
  /**
   * Similarity from 0 to 1. See `closeWords` for the scale.
   * 0〜1 の類似度。基準は `closeWords` を参照
   */
  score: number;
}

export interface CloseWordsOptions {
  /**
   * Return every candidate with its score, in descending order, instead of only the closest words.
   * 最も近い単語だけでなく、全候補をスコア付きで降順に返す
   * @default false
   */
  scores?: boolean;
  /**
   * Drop candidates scoring below this value (0 to 1).
   * スコアがこの値 (0〜1) に届かない候補を除く
   * @default 0
   */
  threshold?: number;
  /**
   * Maximum number of results.
   * 結果の最大件数
   * @default Infinity
   */
  limit?: number;
}
