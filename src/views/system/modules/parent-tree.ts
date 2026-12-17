import type { Row } from './resources';
import type { TreeNode } from '@/components/advanced/tree-options';

/** 部门接口负责排除子树，菜单接口返回所有节点，前端同时排除按钮和正在编辑的子树。 */
export function parentTree(rows: Row[], resource: 'dept' | 'menu', editingId?: string): TreeNode[] {
  const byParent = new Map<string, Row[]>();
  const ids = new Set(rows.map(row => String(row[resource + 'Id'])));
  for (const row of rows) {
    const parent = String(row.parentId);
    const key = ids.has(parent) ? parent : '0';
    const group = byParent.get(key) ?? [];
    group.push(row);
    byParent.set(key, group);
  }
  function children(parent: string): TreeNode[] {
    return (byParent.get(parent) ?? []).flatMap(row => {
      const id = String(row[resource + 'Id']);
      if (id === '0' || id === editingId || row.menuType === 'F') return [];
      return [{ id, label: String(row[resource + 'Name']), children: children(id) }];
    });
  }
  return [{ id: '0', label: '顶级', children: children('0') }];
}
