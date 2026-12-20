import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { fetchUnreadByCategory, markMessage, type UnreadCounts } from '@/service/api/message-box';
import { useAuthStore } from '../auth';

export const useInboxStore = defineStore('inbox', () => {
  const revision = ref(0);
  const workflowRevision = ref(0);
  const unreadByCategory = ref<UnreadCounts>({ system: 0, notice: 0, workflow: 0 });
  const unread = computed(() => Object.values(unreadByCategory.value).reduce((sum, count) => sum + count, 0));
  let currentSession = '';
  let sequence = 0;

  async function refresh(workflow = false) {
    revision.value++;
    if (workflow) workflowRevision.value++;
    const id = ++sequence;
    const auth = useAuthStore();
    const session = auth.token;
    if (currentSession !== session) {
      currentSession = session;
      unreadByCategory.value = { system: 0, notice: 0, workflow: 0 };
    }
    if (!session) return;
    const { data, error } = await fetchUnreadByCategory();
    if (id !== sequence || session !== auth.token || error) return;
    unreadByCategory.value = {
      system: Number(data.system),
      notice: Number(data.notice),
      workflow: Number(data.workflow)
    };
  }

  async function mark(id?: string, hide = false) {
    if (id === '') return;
    const session = useAuthStore().token;
    const { error } = await markMessage(id, hide);
    if (!error && session === useAuthStore().token) await refresh();
  }

  return { unread, unreadByCategory, revision, workflowRevision, refresh, mark };
});
