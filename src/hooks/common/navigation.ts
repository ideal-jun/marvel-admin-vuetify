import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { PageKey } from '@/typings/generated/pages';

type Args<K extends PageKey> = K extends keyof App.PageParams ? [params: App.PageParams[K]] : [];

export function useNavigation() {
  const router = useRouter();

  function push<K extends PageKey>(page: K, ...args: Args<K>) {
    const matches = router.getRoutes().filter(route => route.meta.page === page);
    if (!matches.length) return router.push({ name: '403' });
    if (matches.length > 1) throw new Error('该页面对应多个菜单，请通过菜单名称跳转');
    const [route] = matches;
    const params: Record<string, string> = {};
    const query: Record<string, string> = {};
    for (const [key, value] of Object.entries(args[0] || {})) {
      if (value === undefined || value === null) continue;
      if (route.path.match(/:\w+/g)?.includes(':' + key)) params[key] = String(value);
      else query[key] = String(value);
    }
    return router.push({ name: route.name, params, query });
  }

  function hasPage(page: PageKey) {
    return router.getRoutes().some(route => route.meta.page === page);
  }

  return { push, hasPage };
}

/** URLs can also come from outside the application. Validate before exposing typed values. */
export function usePageParams<K extends PageKey & keyof App.PageParams>(
  page: K,
  parse: (raw: Record<string, unknown>) => App.PageParams[K] | null
) {
  const route = useRoute();
  return computed(() => (route.meta.page === page ? parse({ ...route.query, ...route.params }) : null));
}
