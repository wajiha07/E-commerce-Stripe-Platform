import { useCallback, useEffect, useState } from 'react';

const KEY = 'lunaire_recent';
const MAX = 8;

export type RecentProduct = {
  id: string;
  slug: string;
  name: string;
  basePrice: number | string;
  compareAt?: number | string | null;
  images: { url: string; alt?: string | null }[];
};

function read(): RecentProduct[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function useRecentlyViewed(excludeSlug?: string) {
  const [items, setItems] = useState<RecentProduct[]>(() => read());

  useEffect(() => setItems(read()), [excludeSlug]);

  const track = useCallback((p: RecentProduct) => {
    const slim: RecentProduct = {
      id: p.id,
      slug: p.slug,
      name: p.name,
      basePrice: p.basePrice,
      compareAt: p.compareAt,
      images: p.images.slice(0, 2).map((i) => ({ url: i.url, alt: i.alt })),
    };
    const next = [slim, ...read().filter((r) => r.slug !== p.slug)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  }, []);

  return { items: items.filter((i) => i.slug !== excludeSlug), track };
}
