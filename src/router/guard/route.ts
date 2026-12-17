import type { Router } from 'vue-router';
import { useRouteStore } from '@/store/modules/route';
import { useAuth } from '@/hooks/business/auth';
import { getToken } from '@/store/modules/auth/shared';
import { knownPagePath } from '../utils/component';

export function createRouteGuard(router: Router) {
  router.beforeEach(async (to, from) => {
    if (!getToken()) {
      if (to.meta.constant) return true;
      return { name: 'login', query: { redirect: to.fullPath } };
    }
    if (to.name === 'login') return { name: 'home' };
    if (to.meta.constant) return true;
    const store = useRouteStore();
    if (!store.isInitAuthRoute) {
      try {
        await store.initAuthRoute();
      } catch (error) {
        console.error(error);
      }
      if (!getToken()) return { name: 'login', query: { redirect: to.fullPath } };
      if (!store.isInitAuthRoute) return { name: '500' };
      return { path: to.path, query: to.query, hash: to.hash, replace: true };
    }
    if (to.name === 'not-found' && knownPagePath(to.path)) return { name: '403' };
    const required =
      to.meta.page === 'system/user/authRole'
        ? 'system:user:query'
        : to.meta.page === 'system/role/authUser'
          ? 'system:role:list'
          : undefined;
    if (required && !useAuth().hasAuth(required)) return { name: '403' };
    const defaults = to.meta.query?.filter(item => !(item.key in to.query));
    if (defaults?.length) {
      const query = Object.fromEntries(defaults.map(item => [item.key, item.value]));
      return { path: to.path, hash: to.hash, query: { ...query, ...to.query }, replace: true };
    }
    if (to.meta.href) {
      window.open(to.meta.href, '_blank', 'noopener,noreferrer');
      return from.name ? false : { name: 'home' };
    }
  });
}
