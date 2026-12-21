import type { RouteRecordRaw } from 'vue-router';
const BaseLayout = () => import('@/layouts/base-layout/index.vue');
const BlankLayout = () => import('@/layouts/blank-layout/index.vue');

export const home = {
  name: 'home',
  path: '/home',
  component: () => import('@/views/home/index.vue'),
  meta: { title: '首页', i18nKey: 'route.home', icon: 'mdi-monitor-dashboard', page: 'home/index' }
} as const satisfies RouteRecordRaw;

export const routes = [
  {
    name: 'root',
    path: '/',
    component: BaseLayout,
    redirect: home.path,
    children: [
      home,
      {
        name: 'user-center',
        path: '/user-center',
        component: () => import('@/views/user-center/index.vue'),
        meta: {
          title: '个人中心',
          i18nKey: 'route.user-center',
          icon: 'mdi-account-circle-outline',
          page: 'user-center/index',
          hideInMenu: true
        }
      }
    ]
  },
  {
    path: '/',
    component: BlankLayout,
    children: [
      {
        name: 'login',
        path: '/login',
        component: () => import('@/views/_builtin/login/index.vue'),
        meta: { title: '登录', i18nKey: 'route.login', constant: true }
      },
      {
        name: '403',
        path: '/403',
        component: () => import('@/views/_builtin/403/index.vue'),
        meta: { title: '403', constant: true }
      },
      {
        name: '404',
        path: '/404',
        component: () => import('@/views/_builtin/404/index.vue'),
        meta: { title: '404', constant: true }
      },
      {
        name: '500',
        path: '/500',
        component: () => import('@/views/_builtin/500/index.vue'),
        meta: { title: '500', constant: true }
      },
      {
        name: 'not-found',
        path: '/:pathMatch(.*)*',
        component: () => import('@/views/_builtin/404/index.vue'),
        meta: { title: '404' }
      }
    ]
  }
] as const satisfies RouteRecordRaw[];

export type FixedRoute = (typeof routes)[number]['children'][number];
export type RouteKey = FixedRoute['name'] | 'root' | `menu:${string}`;
