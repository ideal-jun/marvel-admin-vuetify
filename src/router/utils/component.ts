import { pages, type PageKey } from '@/typings/generated/pages';

export function isPage(key: string): key is PageKey {
  return Object.hasOwn(pages, key);
}

export function knownPagePath(path: string) {
  const key = path.replace(/^\//, '').replace(/\/$/, '');
  return isPage(key) || isPage(key + '/index');
}

export function resolvePage(key: PageKey | undefined, name: string) {
  if (!key) return () => import('@/components/custom/look-forward.vue');
  // KeepAlive matches component names. Separate menu entries may reuse the same view.
  return async () => ({ ...(await pages[key]()).default, name });
}
