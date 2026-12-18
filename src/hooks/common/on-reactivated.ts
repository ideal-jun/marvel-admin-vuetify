import { onActivated } from 'vue';

/** KeepAlive 初次挂载也会触发激活，只在后续返回页面时刷新。 */
export function onReactivated(refresh: () => void) {
  let mounted = false;
  onActivated(() => {
    if (mounted) return refresh();
    mounted = true;
  });
}
