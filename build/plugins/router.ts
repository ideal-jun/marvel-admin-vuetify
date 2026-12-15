import type { RouteMeta } from 'vue-router';
import ElegantVueRouter from '@elegant-router/vue/vite';
import type { RouteKey } from '@elegant-router/types';

export function setupElegantRouter() {
  return ElegantVueRouter({
    layouts: {
      base: 'src/layouts/base-layout/index.vue',
      blank: 'src/layouts/blank-layout/index.vue'
    },
    routePathTransformer(routeName, routePath) {
      const key = routeName as RouteKey;

      if (key === 'login') {
        const modules: UnionKey.LoginModule[] = ['pwd-login', 'code-login', 'register', 'reset-pwd', 'bind-wechat'];

        const moduleReg = modules.join('|');

        return `/login/:module(${moduleReg})?`;
      }

      return routePath;
    },
    onRouteMetaGen(routeName) {
      const key = routeName as RouteKey;

      const constantRoutes: RouteKey[] = ['login', '403', '404', '500'];

      const meta: Partial<RouteMeta> = {
        title: key,
        i18nKey: `route.${key}` as App.I18n.I18nKey
      };

      if (constantRoutes.includes(key)) {
        meta.constant = true;
      }

      /** 系统管理相关路由的菜单元信息（图标统一 MDI） */
      const routeMetaMap: Record<string, Partial<RouteMeta>> = {
        manage: { icon: 'mdi-account-supervisor-circle-outline', order: 9 },
        manage_user: { icon: 'mdi-account-multiple-outline', order: 1, keepAlive: true },
        manage_role: { icon: 'mdi-account-key-outline', order: 2 },
        manage_menu: { icon: 'mdi-view-list-outline', order: 3, keepAlive: true },
        'manage_user-detail': { hideInMenu: true, activeMenu: 'manage_user' as RouteKey },
        'user-center': { hideInMenu: true }
      };

      return { ...meta, ...routeMetaMap[key] };
    }
  });
}
