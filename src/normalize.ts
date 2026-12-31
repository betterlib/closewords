// scripts/build-dict.mjs の表記にも同じ正規化をかけている。変えるときは両方をそろえる
export const normalize = (text: string) => text.normalize('NFKC').toLowerCase();
