type Node = Api.SystemManage.DepartmentNode;

// Vuetify 的 classic 模式只返回叶节点，若依还需要选中路径上的父节点。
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
