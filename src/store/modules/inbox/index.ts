import { defineStore } from 'pinia';
import { ref } from 'vue';
import { fetchUnread, markMessage } from '@/service/api/message-box';
import { useAuthStore } from '../auth';

export const useInboxStore = defineStore('inbox', () => {
  const revision = ref(0);
  const unread = ref(0);
  let sequence = 0;

  async function refresh() {
    const id = ++sequence;
    const auth = useAuthStore();
    const session = auth.token;
    if (!session) {
      unread.value = 0;
      return;
    }
    const { data, error } = await fetchUnread();
    if (id !== sequence || session !== auth.token || error) return;
    unread.value = Number(data);
    revision.value++;
  }

  async function mark(id?: string, hide = false) {
    if (id === '') return;
    const { error } = await markMessage(id, hide);
    if (!error) await refresh();
  }

  return { unread, revision, refresh, mark };
});
