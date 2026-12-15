import { useEffect } from 'react';

const BRAND = 'LUNAIRE';
const DEFAULT_DESCRIPTION =
  'LUNAIRE — contemporary fashion, quietly composed. Editorial essentials, outerwear and accessories.';

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Sets the tab title plus description / Open Graph tags for the current page. */
export function useDocumentTitle(title?: string, description?: string, image?: string) {
  useEffect(() => {
    const full = title ? `${title} — ${BRAND}` : `${BRAND} — Contemporary Fashion`;
    document.title = full;
    const desc = description || DEFAULT_DESCRIPTION;
    setMeta('description', desc);
    setMeta('og:title', full, 'property');
    setMeta('og:description', desc, 'property');
    if (image) setMeta('og:image', image, 'property');
  }, [title, description, image]);
}
