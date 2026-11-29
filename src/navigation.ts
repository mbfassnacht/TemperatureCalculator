import { useSyncExternalStore } from 'react';

export const HOME = '/';

export function navigate(path: string): void {
  location.hash = `#${path}`;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

/** The route in the URL hash, e.g. "/coffee" for "#/coffee". */
export function useHashPath(): string {
  return useSyncExternalStore(subscribe, () => location.hash.slice(1) || HOME);
}
