import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // 最初に漢字を読むテストは、辞書の読み込みを待つ
    testTimeout: 30_000,
  },
});
