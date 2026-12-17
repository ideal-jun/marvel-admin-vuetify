export interface TreeNode {
  id: string;
  label: string;
  disabled?: boolean;
  children?: TreeNode[];
}

export function treeOptions(nodes: TreeNode[], showPath = false, indent = false) {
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
        title: showPath ? path : (indent ? '　'.repeat(parents.length) : '') + node.label,
        props: { disabled: Boolean(node.disabled) }
      });
      if (node.children?.length) visit(node.children, [...parents, value], path + ' / ');
    }
  }
  visit(nodes, [], '');
  return result;
}
