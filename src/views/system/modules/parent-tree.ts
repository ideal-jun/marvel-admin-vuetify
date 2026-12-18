import { $t } from '@/locales/core';
import type { ListPage } from './list-page';
import type { Row } from './resources';
import type { TreeNode } from '@/components/advanced/tree-options';

/** 部门接口负责排除子树，菜单接口返回所有节点，前端同时排除按钮和正在编辑的子树。 */
export function parentTree(
  rows: Row[],
  resource: 'dept' | 'menu' | { id: string; parent: string; label: string },
  editingId?: string,
  root = '0'
): TreeNode[] {
  const fields =
    typeof resource === 'string' ? { id: resource + 'Id', parent: 'parentId', label: resource + 'Name' } : resource;
  const byParent = new Map<string, Row[]>();
  const ids = new Set(rows.map(row => String(row[fields.id])));
  for (const row of rows) {
    const parent = String(row[fields.parent]);
    const key = ids.has(parent) ? parent : root;
    const group = byParent.get(key) ?? [];
    group.push(row);
    byParent.set(key, group);
  }
  function children(parent: string): TreeNode[] {
    return (byParent.get(parent) ?? []).flatMap(row => {
      const id = String(row[fields.id]);
      if (id === root || id === editingId || (resource === 'menu' && row.menuType === 'F')) return [];
      return [{ id, label: String(row[fields.label]), children: children(id) }];
    });
  }
  return [{ id: root, label: $t('page.manage.system.root'), children: children(root) }];
}

/** 要求真实父节点时，只允许已有顶级记录保留虚拟根。 */
export function parentOptions(
  rows: Row[],
  id: string,
  hierarchy: NonNullable<ListPage['hierarchy']>,
  editingId?: string
) {
  const { parent, label, root, requireParent } = hierarchy;
  const tree = parentTree(rows, { id, label, parent }, editingId, root);
  if (!requireParent) return tree;
  if (editingId && rows.some(row => String(row[id]) === editingId && String(row[parent]) === root)) {
    return [{ id: root, label: $t('page.manage.system.root'), children: [] }];
  }
  return tree[0].children ?? [];
}
