<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useAuthStore } from '@/store/modules/auth';
import { useInboxStore } from '@/store/modules/inbox';
import { useLiveDashboard } from '@/views/home/modules/use-live-dashboard';
import { fetchInbox, type InboxMessage } from '@/service/api/message-box';
import { messageContent, messageTitle, messagePage, visibleQueues } from '@/views/home/modules/dashboard';
import { useNavigation } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';

const auth = useAuthStore();
const store = useInboxStore();
const open = ref(false);
const selected = ref<InboxMessage>();
const rows = ref<InboxMessage[]>([]);
const total = ref(0);
const filter = ref('all');
const page = ref(1);
const loading = ref(false);
const choices = { all: '全部', unread: '未读', read: '已读', notice: '公告', system: '系统', workflow: '工作流' };
const { push, hasPage } = useNavigation();
const { hasAuth } = useAuth();
const destination = computed(() =>
  messagePage(selected.value?.path, visibleQueues(hasPage, hasAuth('workflow:instance:currentList')))
);

useLiveDashboard(() => auth.token, store.refresh);
watch(
  () => auth.token,
  () => {
    rows.value = [];
    selected.value = undefined;
    open.value = false;
    store.unread = 0;
    store.refresh();
  },
  { immediate: true }
);
watch(filter, () => {
  page.value = 1;
});
watch([open, filter, page, () => store.revision], async (_, __, cleanup) => {
  if (!open.value) return;
  let current = true;
  cleanup(() => {
    current = false;
  });
  loading.value = true;
  const { data, error } = await fetchInbox(filter.value, page.value);
  if (!current) return;
  loading.value = false;
  rows.value = error ? [] : data.rows;
  total.value = error ? 0 : Number(data.total);
  page.value = Math.min(page.value, Math.max(1, Math.ceil(total.value / 10)));
});
function show(item: InboxMessage) {
  selected.value = item;
  if (!item.viewed) store.mark(item.messageId);
}
function navigate() {
  if (!destination.value) return;
  push(destination.value);
  selected.value = undefined;
  open.value = false;
}
</script>

<template>
  <VBtn icon variant="text" aria-label="消息中心" @click="open = true">
    <VBadge :model-value="store.unread > 0" :content="store.unread" :max="99" color="error">
      <VIcon icon="mdi-bell-outline" />
    </VBadge>
  </VBtn>
  <AppDialog v-model="open" title="消息中心">
    <VTabs v-model="filter" show-arrows density="compact">
      <VTab v-for="(title, key) in choices" :key="key" :value="key">{{ title }}</VTab>
    </VTabs>
    <VProgressLinear v-if="loading" indeterminate />
    <VList max-height="400" lines="two">
      <VListItem
        v-for="item in rows"
        :key="item.messageId"
        :title="messageTitle(item)"
        :subtitle="item.createTime"
        :prepend-icon="item.viewed ? 'mdi-email-open-outline' : 'mdi-email-outline'"
        @click="show(item)"
      >
        <template #append>
          <VBtn
            icon="mdi-eye-off-outline"
            size="small"
            aria-label="隐藏此消息"
            variant="text"
            @click.stop="store.mark(item.messageId, true)"
          />
        </template>
      </VListItem>
      <VListItem v-if="!rows.length && !loading" title="近 30 天暂无消息" />
    </VList>
    <VPagination v-if="total > 10" v-model="page" :length="Math.ceil(total / 10)" :total-visible="4" />
    <template #footer>
      <VBtn :disabled="!store.unread" @click="store.mark()">全部已读</VBtn>
      <VBtn @click="open = false">关闭</VBtn>
    </template>
  </AppDialog>
  <AppDialog
    :model-value="!!selected"
    :title="selected ? messageTitle(selected) : ''"
    @update:model-value="selected = undefined"
  >
    <p v-if="selected" class="whitespace-pre-wrap break-words">{{ messageContent(selected) }}</p>
    <template #footer>
      <VBtn v-if="destination" @click="navigate">查看任务</VBtn>
      <VBtn @click="selected = undefined">关闭</VBtn>
    </template>
  </AppDialog>
</template>
