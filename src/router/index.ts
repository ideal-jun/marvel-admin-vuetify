import type { App } from 'vue';
import {
  type RouterHistory,
  NavigationFailureType,
  isNavigationFailure,
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory
} from 'vue-router';
import { routes } from './routes/constant';
import { createRouterGuard } from './guard';

const { VITE_ROUTER_HISTORY_MODE = 'history', VITE_BASE_URL } = import.meta.env;

const historyCreatorMap: Record<Env.RouterHistoryMode, (base?: string) => RouterHistory> = {
  hash: createWebHashHistory,
  history: createWebHistory,
  memory: createMemoryHistory
};

export const router = createRouter({
  history: historyCreatorMap[VITE_ROUTER_HISTORY_MODE](VITE_BASE_URL),
  routes
});

/** Setup Vue Router */
export async function setupRouter(app: App) {
  createRouterGuard(router);
  app.use(router);
  try {
    await router.isReady();
  } catch (error) {
    // 首次恢复会话失败时没有已挂载的页面，允许应用显示登录表单。
    if (!isNavigationFailure(error, NavigationFailureType.aborted)) throw error;
  }
}
