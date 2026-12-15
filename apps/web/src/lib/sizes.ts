const ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'ONESIZE'];

export function sizeRank(size: string) {
  const i = ORDER.indexOf(size.toUpperCase());
  if (i !== -1) return i;
  const n = Number(size);
  return Number.isFinite(n) ? 100 + n : 1000;
}

export function sortSizes<T>(list: T[], get: (t: T) => string) {
  return [...list].sort((a, b) => sizeRank(get(a)) - sizeRank(get(b)));
}

export function sizeLabel(size: string) {
  return size.toUpperCase() === 'ONESIZE' ? 'One size' : size;
}
