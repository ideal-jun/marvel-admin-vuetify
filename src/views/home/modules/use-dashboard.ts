import { onActivated, onMounted, onBeforeUnmount, ref, shallowRef } from 'vue';

// 返回缓存的首页时刷新，避免首次挂载与激活重复请求。
export function useDashboard<T>(load: () => Promise<T>) {
  const data = shallowRef<T>();
  const loading = ref(false);
  const failed = ref(false);
  let requestId = 0;
  async function refresh() {
    const id = ++requestId;
    loading.value = true;
    failed.value = false;
    try {
      const result = await load();
      if (id === requestId) data.value = result;
    } catch {
      if (id === requestId) failed.value = true;
    } finally {
      if (id === requestId) loading.value = false;
    }
  }
  onMounted(refresh);
  let activated = false;
  onActivated(() => {
    if (activated) refresh();
    activated = true;
  });
  onBeforeUnmount(() => {
    requestId++;
  });
  return { data, loading, failed, refresh };
}
