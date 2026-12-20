import { useBroadcastChannel } from '@vueuse/core';
import { defineStore } from 'pinia';
import { computed, onScopeDispose, ref, watch } from 'vue';
import {
  clearMessages,
  fetchMessageSummary,
  type ClearTarget,
  type MessageCount,
  markMessage,
  markMessagesRead,
  type MessageCategory,
  type UnreadCounts
} from '@/service/api/message-box';
import { useAuthStore } from '../auth';

export const useInboxStore = defineStore('inbox', () => {
  const auth = useAuthStore();
  const revision = ref(0);
  const workflowRevision = ref(0);
  const summary = ref<MessageCount[]>([]);
  const unreadByCategory = computed(() => {
    const counts: UnreadCounts = { system: 0, notice: 0, workflow: 0 };
    for (const row of summary.value) counts[row.category] = Number(row.unread);
    return counts;
  });
  const unread = computed(() => Object.values(unreadByCategory.value).reduce((sum, count) => sum + count, 0));
  const bulkPending = ref(false);
  const pending = new Set<string>();
  let sequence = 0;
  let retry: ReturnType<typeof setTimeout> | undefined;
  // 同源窗口只交换刷新通知，各自使用当前登录凭证重新查询。
  type Update = { userId: string; workflow: boolean };
  const { data: update, post } = useBroadcastChannel<Update, Update>({ name: 'marvel-inbox' });
  watch(update, data => {
    if (auth.token && data?.userId === auth.userInfo.userId) refresh(data.workflow === true);
  });

  watch(
    () => auth.token,
    () => {
      sequence++;
      clearTimeout(retry);
      summary.value = [];
      pending.clear();
      bulkPending.value = false;
    },
    { flush: 'sync' }
  );
  onScopeDispose(() => {
    sequence++;
    clearTimeout(retry);
  });

  async function refreshCounts(attempt = 0): Promise<boolean> {
    clearTimeout(retry);
    const id = ++sequence;
    const session = auth.token;
    if (!session) return false;
    const { data, error } = await fetchMessageSummary();
    if (id !== sequence || session !== auth.token) return false;
    if (error) {
      if (attempt < 2) retry = setTimeout(() => refreshCounts(attempt + 1), 1500 * (attempt + 1));
      return false;
    }
    summary.value = data;
    return true;
  }

  function refresh(workflow = false) {
    revision.value++;
    if (workflow) workflowRevision.value++;
    return refreshCounts();
  }

  function notify(workflow = false) {
    post({ userId: auth.userInfo.userId, workflow });
    return refresh(workflow);
  }

  async function mark(id: string, hide = false) {
    const key = (hide ? 'hide:' : 'read:') + id;
    if (!id || pending.has(key)) return;
    const session = auth.token;
    pending.add(key);
    try {
      const { error } = await markMessage(id, hide);
      if (!error && session === auth.token) await notify();
    } finally {
      if (session === auth.token) pending.delete(key);
    }
  }

  async function clear(target: ClearTarget) {
    if (bulkPending.value || !target.total) return false;
    const session = auth.token;
    bulkPending.value = true;
    try {
      const { error } = await clearMessages(target);
      if (session !== auth.token) return false;
      if (error) {
        await refresh();
        return false;
      }
      await notify();
      return session === auth.token;
    } finally {
      if (session === auth.token) bulkPending.value = false;
    }
  }

  async function markAll(category?: MessageCategory) {
    if (bulkPending.value || !(category ? unreadByCategory.value[category] : unread.value)) return;
    const session = auth.token;
    bulkPending.value = true;
    try {
      const { error } = await markMessagesRead(category);
      if (!error && session === auth.token) await notify();
    } finally {
      if (session === auth.token) bulkPending.value = false;
    }
  }

  return {
    summary,
    clear,
    unread,
    unreadByCategory,
    revision,
    workflowRevision,
    refresh,
    refreshCounts,
    notify,
    mark,
    markAll,
    bulkPending
  };
});
