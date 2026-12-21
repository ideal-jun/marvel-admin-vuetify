import type { TreeNode } from '@/components/advanced/tree-options';

interface ScopeNode extends TreeNode {
  included: boolean;
  children: ScopeNode[];
}

// 上级节点只用于定位。直接选中的公司及其全部下级才属于发布范围。
export function noticeScopeTree(nodes: TreeNode[], ids: string[]) {
  const selected = new Set(ids);
  const missing = new Set(ids);
  function visit(items: TreeNode[], inherited: boolean): ScopeNode[] {
    const result: ScopeNode[] = [];
    for (const node of items) {
      missing.delete(node.id);
      const included = inherited || selected.has(node.id);
      const children = visit(node.children ?? [], included);
      if (included || children.length) result.push({ ...node, included, children });
    }
    return result;
  }
  const items = visit(nodes, false);
  return { items, missing: missing.size };
}
