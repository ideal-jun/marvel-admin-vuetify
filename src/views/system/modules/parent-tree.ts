import { $t } from '@/locales/core';
import type { ListPage } from './list-page';
import { departmentCategory, type Row } from './resources';
import type { TreeNode } from '@/components/advanced/tree-options';

/** 按原列表顺序保留命中节点及其可见祖先，同名节点按 ID 区分。 */
export function treeSearchPaths(idField: string, rows: Row[], matches: Row[], parentField = 'parentId') {
  const byId = new Map(rows.map(row => [String(row[idField]), row]));
  const visible = new Set<string>();
  for (const match of matches) {
    let id = String(match[idField]);
    while (byId.has(id) && !visible.has(id)) {
      visible.add(id);
      id = String(byId.get(id)?.[parentField]);
    }
  }
  return rows.filter(row => visible.has(String(row[idField])));
}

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
      const node = { id, label: String(row[fields.label]), children: children(id) };
      return [resource === 'dept' ? { ...node, deptCategory: departmentCategory(row) } : node];
    });
  }
  const nodes = children(root);
  return typeof resource === 'string' ? nodes : [{ id: root, label: $t('page.manage.system.root'), children: nodes }];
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
