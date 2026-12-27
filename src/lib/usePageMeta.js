import { useEffect } from 'react';

const SITE_ORIGIN = 'https://aquienvoto.com.ar';

function upsertMeta(attr, key, value) {
  if (!value) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function upsertCanonical(href) {
  if (!href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Actualiza título, descripción, OpenGraph y canonical al navegar en la SPA.
 */
export function usePageMeta({ title, description, path = '/', image = '/avatars/editorial-duo.jpg' }) {
  useEffect(() => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${SITE_ORIGIN}${cleanPath}`;
    const absImage = image?.startsWith('http') ? image : `${SITE_ORIGIN}${image || '/avatars/editorial-duo.jpg'}`;

    if (title) {
      document.title = title;
      upsertMeta('property', 'og:title', title);
      upsertMeta('name', 'twitter:title', title);
    }
    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
      upsertMeta('name', 'twitter:description', description);
    }
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', absImage);
    upsertMeta('name', 'twitter:image', absImage);
    upsertCanonical(url);
  }, [title, description, path, image]);
}
