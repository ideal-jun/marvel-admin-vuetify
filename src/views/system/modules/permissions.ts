import type { ManagementKey } from './resources';

type Node = Api.SystemManage.DepartmentNode;

// Vuetify 的 classic 模式只返回叶节点，后端还需要选中路径上的父节点。
export function permissionIds(nodes: Node[], selected: string[], linked: boolean) {
  if (!linked) return selected;
  const ids = new Set(selected.map(String));
  function visit(node: Node) {
    const children = node.children?.map(visit);
    if (children?.includes(true)) ids.add(String(node.id));
    return ids.has(String(node.id));
  }
  nodes.forEach(visit);
  return [...ids];
}

export function canAssignUser(userId: unknown, currentUserId: string) {
  return Boolean(userId) && String(userId) !== '1761100000000000001' && String(userId) !== currentUserId;
}

/** 区分编辑器打开前依赖的查询和不需要读取详情的独立操作。 */
export function managementAccess(key: ManagementKey, prefix: string, has: (permission: string) => boolean) {
  const can = (action: string) => has(prefix + action);
  const view = can(key === 'ossConfig' ? 'list' : 'query');
  const menuTree = key === 'role' && has('system:menu:query');
  return {
    can,
    view,
    add: can('add') && (key !== 'user' || view) && (key !== 'role' || menuTree),
    edit: can('edit') && view,
    scope: menuTree && can('edit') && view && can('list'),
    assignUsers: key === 'role' && can('edit') && can('list')
  };
}
