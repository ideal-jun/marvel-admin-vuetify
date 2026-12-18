import { onActivated, onDeactivated, ref, watch } from 'vue';
import { useDocumentVisibility } from '@vueuse/core';
import { listenForMessages } from '@/service/api/message-box';

export function useLiveDashboard(token: () => string, refresh: () => void) {
  const visible = useDocumentVisibility();
  const active = ref(true);
  let paused = false;
  onActivated(() => {
    active.value = true;
  });
  onDeactivated(() => {
    active.value = false;
  });

  watch(
    [active, visible, token],
    ([current, state, session], _, cleanup) => {
      if (!current || state !== 'visible' || !session) {
        // 从其他路由返回时，卡片自身的 onActivated 已经刷新。
        paused = current && state !== 'visible';
        return;
      }
      if (paused) refresh();
      paused = false;
      const controller = new AbortController();
      const { signal } = controller;
      let retry: ReturnType<typeof setTimeout>;
      let update: ReturnType<typeof setTimeout>;
      let delay = 2000;
      function notify() {
        if (signal.aborted) return;
        delay = 2000;
        clearTimeout(update);
        update = setTimeout(refresh, 400);
      }
      async function connect() {
        const result = await listenForMessages(signal, notify).catch(() => 'closed');
        if (signal.aborted || result !== 'closed') return;
        retry = setTimeout(() => {
          refresh();
          connect();
        }, delay);
        delay = Math.min(delay * 2, 60000);
      }
      cleanup(() => {
        controller.abort();
        clearTimeout(retry);
        clearTimeout(update);
      });
      connect();
    },
    { immediate: true }
  );
}
