import type { RouteMeta, RouteRecordRaw } from 'vue-router';
import { isPage, resolvePage } from '../utils/component';
import { menuIcon } from '../utils/icon';
import { routes, type RouteKey } from './constant';

export interface MenuNode {
  name: RouteKey;
  path: string;
  meta: RouteMeta;
  children?: MenuNode[];
}

function parseQuery(value?: string) {
  if (!value) return [];
  try {
    const query = JSON.parse(value);
    if (!query || typeof query !== 'object' || Array.isArray(query)) return [];
    return Object.entries(query).map(([key, item]) => ({ key, value: String(item) }));
  } catch {
    return [];
  }
}

function isHttp(value?: string): value is string {
  return Boolean(value && /^https?:\/\//i.test(value));
}

export interface MenuDiagnostic {
  name: string;
  path: string;
  component: string;
  reason:
    | '路径无效'
    | '固定路由冲突'
    | '菜单名称重复'
    | '菜单路径重复'
    | '缺少组件路径'
    | '未找到页面'
    | '内嵌地址无效';
  suggestion?: string;
}

export function transformRoutes(tree: Api.Route.MenuRoute[]) {
  const diagnostics: MenuDiagnostic[] = [];
  const records: RouteRecordRaw[] = [];
  const byPath = new Map<string, RouteKey>();
  const reserved = new Set<string>(routes.flatMap(route => route.children.map(child => child.path)));
  const names = new Set<string>();

  function walk(nodes: Api.Route.MenuRoute[], parent = ''): MenuNode[] {
    const menus: MenuNode[] = [];
    for (const node of nodes) {
      if (typeof node?.path !== 'string') {
        diagnostics.push({ name: node?.name || '', path: '', component: '', reason: '路径无效' });
        continue;
      }
      const { meta, children, hidden, component } = node;
      // Top-level single pages are wrapped by a synthetic "/" directory.
      if (node.path === '/' && Array.isArray(children) && children.length) {
        menus.push(
          ...walk(
            children.map(item => ({ ...item, hidden: hidden || item.hidden })),
            parent
          )
        );
        continue;
      }
      const name: RouteKey = `menu:${node.name || node.path}`;
      const href = isHttp(node.path) ? node.path : undefined;
      const path = href
        ? '/external/' + encodeURIComponent(name)
        : (node.path.startsWith('/') ? node.path : parent + '/' + node.path).replace(/\/+/g, '/').replace(/\/$/, '');
      function report(reason: MenuDiagnostic['reason'], suggestion?: string) {
        diagnostics.push({ name: node.name, path, component: component || '', reason, suggestion });
      }
      const conflict =
        !path || /[?#*]/.test(path)
          ? '路径无效'
          : reserved.has(path.toLowerCase())
            ? '固定路由冲突'
            : names.has(name)
              ? '菜单名称重复'
              : byPath.has(path)
                ? '菜单路径重复'
                : undefined;
      if (conflict) {
        report(conflict);
        continue;
      }
      names.add(name);
      byPath.set(path, name);
      const menu: MenuNode = {
        name,
        path,
        meta: {
          title: meta?.title || node.name,
          icon: menuIcon(meta?.icon, children?.length ? path : component),
          hideInMenu: hidden,
          activeMenu: meta?.activeMenu,
          query: parseQuery(node.query),
          href
        }
      };
      if (Array.isArray(children) && children.length) {
        menu.children = walk(children, path);
        const first =
          menu.children.find(child => !child.meta.hideInMenu && !child.meta.href) ??
          menu.children.find(child => !child.meta.hideInMenu);
        if (!menu.children.some(child => !child.meta.hideInMenu)) menu.meta.hideInMenu = true;
        if (first) records.push({ name, path, redirect: first.path, meta: menu.meta });
      } else {
        if (!href && (component === 'Layout' || component === 'ParentView')) continue;
        const key = component?.replace(/^\//, '').replace(/\.vue$/, '') || '';
        const page = isPage(key) ? key : undefined;
        const frame = component === 'InnerLink' && isHttp(meta?.link) ? meta.link : undefined;
        if (!href && !frame && !page) {
          if (component === 'InnerLink') report('内嵌地址无效');
          else if (!key) report('缺少组件路径');
          else report('未找到页面', isPage(key + '/index') ? key + '/index' : undefined);
        }
        menu.meta.page = page;
        menu.meta.keepAlive = Boolean(page && !meta?.noCache);
        records.push({
          name,
          path,
          meta: menu.meta,
          component: frame ? () => import('@/views/_builtin/iframe-page/index.vue') : resolvePage(page, name),
          props: frame ? { url: frame } : true
        });
      }
      menus.push(menu);
    }
    return menus;
  }

  const menus = walk(tree);
  for (const { meta } of records) {
    if (meta?.activeMenu) meta.activeMenu = byPath.get(meta.activeMenu) || meta.activeMenu;
  }
  return { menus, records, diagnostics };
}
