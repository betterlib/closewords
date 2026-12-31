import { isKana, isRomaji, toHiragana, toRomaji } from 'wanakana';

const kanaToKey = (text: string) =>
  toRomaji(toHiragana(text, { passRomaji: true }))
    .replace(/([aiu])-/g, '$1$1')
    .replace(/o[-o]/g, 'ou')
    .replace(/e[-e]/g, 'ei');

/**
 * 読みを、音の近さを比べるためのローマ字にする。
 * 長音の書き方 (おお / おう / おー) とローマ字の綴り (si / shi) の違いはここでなくなる。
 */
export const toPhoneticKey = (reading: string) => {
  if (!isRomaji(reading)) return kanaToKey(reading);

  // wanakana は l や x を小書きの仮名として読むため、color が koor になってしまう
  const kana = /[lx]/.test(reading) ? '' : toHiragana(reading);
  return isKana(kana) ? kanaToKey(kana) : reading;
};
