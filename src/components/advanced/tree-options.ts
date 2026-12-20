export interface TreeNode {
  id: string;
  label: string;
  deptCategory?: string | null;
  disabled?: boolean;
  children?: TreeNode[];
}

export function treeOptions(nodes: TreeNode[], showPath = false) {
  const result: {
    value: string;
    title: string;
    label: string;
    path: string;
    ancestors: string[];
    branch: boolean;
    props: { disabled: boolean };
  }[] = [];
  function visit(list: TreeNode[], parents: string[], prefix: string) {
    for (const node of list) {
      const path = prefix + node.label;
      const value = String(node.id);
      result.push({
        value,
        label: node.label,
        path,
        ancestors: parents,
        branch: Boolean(node.children?.length),
        title: showPath ? path : node.label,
        props: { disabled: Boolean(node.disabled) }
      });
      if (node.children?.length) visit(node.children, [...parents, value], path + ' / ');
    }
  }
  visit(nodes, [], '');
  return result;
}

// 只渲染匹配路径，确保缩进线在最后一个可见节点结束。
export function filterTree(nodes: TreeNode[], search: string) {
  const query = search.trim().toLocaleLowerCase();
  if (!query) return nodes;
  function visit(list: TreeNode[], prefix: string): TreeNode[] {
    const result: TreeNode[] = [];
    for (const node of list) {
      const path = prefix + node.label;
      if (path.toLocaleLowerCase().includes(query)) result.push(node);
      else if (node.children?.length) {
        const children = visit(node.children, path + ' / ');
        if (children.length) result.push({ ...node, children });
      }
    }
    return result;
  }
  return visit(nodes, '');
}
