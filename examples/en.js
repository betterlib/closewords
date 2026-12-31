const { closewords } = require('closewords');

(async () => {
  const word = '東京';
  const candidates = ['東京', 'とっこう', '東きょう', 'とう京', 'とうきょう', 'とーきょー'];

  try {
    const result = await closewords(word, candidates);
    console.log('Result:', result);

    // scores: true
    const resultWithScores = await closewords(word, candidates, { scores: true });
    console.log('Result with score:', resultWithScores);
  } catch (error) {
    console.error('Error:', error);
  }
})();
