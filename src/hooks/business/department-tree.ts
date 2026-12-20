import { shallowRef, watch } from 'vue';
import { fetchDepartments } from '@/service/api/system/department';
import { fetchParentOptions } from '@/service/api/system/management';
import { useAuth } from './auth';

type Node = Api.SystemManage.DepartmentNode;

// 部门树接口可能只返回名称和 ID。只补全类型，不替换原树的节点、顺序和禁用状态。
export function useDepartmentCategories(items: () => Node[], source?: 'user' | 'post') {
  const { hasAuth } = useAuth();
  const categories = shallowRef(new Map<string, string>());
  watch(
    items,
    async (nodes, _, onCleanup) => {
      categories.value = new Map();
      if (!nodes.length || nodes.every(node => node.deptCategory !== undefined)) return;
      let active = true;
      onCleanup(() => {
        active = false;
      });
      const map = new Map<string, string>();
      if (hasAuth('system:dept:list')) {
        const { data } = await fetchParentOptions('/system/dept');
        for (const row of data ?? []) {
          const type = row.deptCategory || (String(row.parentId) === '0' ? 'company' : null);
          if (type) map.set(String(row.deptId), String(type));
        }
      } else {
        const scope = source ?? (hasAuth('system:user:list') ? 'user' : hasAuth('system:post:list') ? 'post' : null);
        if (!scope) return;
        // 无部门列表权限时，只使用当前用户有权访问的树接口。
        await Promise.all(
          ['company', 'dept'].map(async type => {
            const { data } = await fetchDepartments(scope, type);
            function collect(list: Node[]) {
              for (const node of list) {
                map.set(String(node.id), type);
                if (node.children) collect(node.children);
              }
            }
            collect(data ?? []);
          })
        );
      }
      if (active) categories.value = map;
    },
    { immediate: true }
  );
  return (node: Node) => node.deptCategory ?? categories.value.get(String(node.id));
}
