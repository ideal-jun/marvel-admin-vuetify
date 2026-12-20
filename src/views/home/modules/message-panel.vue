<script setup lang="ts">
import UnreadBadge from '@/components/business/unread-badge.vue';
import MessageDetailDialog from '@/components/business/message-detail-dialog.vue';
import { messageTitle } from '@/hooks/business/message';
import { ref } from 'vue';
import { fetchMessageBox, type InboxMessage, type MessageBox } from '@/service/api/message-box';
import { $t } from '@/locales';
import { useInboxStore } from '@/store/modules/inbox';

import { useDashboard } from './use-dashboard';
const store = useInboxStore();
const categories = { noticeList: 'notice', workflowList: 'workflow', systemList: 'system' } as const;
const active = ref<keyof MessageBox>('noticeList');
const selected = ref<InboxMessage>();
const { data, loading, failed, refresh } = useDashboard(async () => {
  const result = await fetchMessageBox();
  if (result.error) throw result.error;
  return result.data;
});
function openMessage(item: InboxMessage) {
  selected.value = item;
  if (!item.viewed) store.mark(item.messageId);
}

defineExpose({ refresh });
</script>

<template>
  <VCard class="shadow-sm flex flex-col" :loading="loading">
    <VCardItem class="shrink-0 pl-4 pr-2 pt-2 pb-0">
      <div class="flex items-center gap-2 text-section-title font-semibold">
        <VIcon color="primary" icon="mdi-bell-outline" size="20" />
        {{ $t('page.home.messages') }}
      </div>
      <template #append>
        <VBtn
          variant="text"
          size="small"
          density="comfortable"
          icon="mdi-refresh"
          :aria-label="$t('common.refresh')"
          :disabled="loading"
          @click="refresh"
        />
      </template>
    </VCardItem>
    <VTabs v-model="active" class="shrink-0 px-1" density="compact" color="primary">
      <VTab v-for="(key, category) in categories" :key="category" min-width="0" class="px-2" :value="category">
        {{ $t(`page.home.${category}`) }}
        <UnreadBadge :count="store.unreadByCategory[key]" />
      </VTab>
    </VTabs>
    <VDivider />
    <VCardText v-if="failed" class="text-center">
      <VBtn variant="text" @click="refresh">{{ $t('page.home.retry') }}</VBtn>
    </VCardText>
    <VList
      v-else-if="data?.[active]?.length"
      :key="active"
      class="min-h-0 flex-1 overflow-y-auto"
      lines="two"
      density="compact"
    >
      <VListItem
        v-for="item in data[active]"
        :key="item.messageId"
        :title="messageTitle(item)"
        :subtitle="item.createTime"
        append-icon="mdi-chevron-right"
        :prepend-icon="item.viewed ? undefined : 'mdi-email-outline'"
        @click="openMessage(item)"
      />
    </VList>
    <VCardText
      v-else-if="!loading"
      class="flex flex-col items-center justify-center gap-2 text-sm text-medium-emphasis"
    >
      <VAvatar color="primary" variant="tonal" size="52" icon="mdi-email-open-outline" />
      {{ $t('page.home.noMessages') }}
    </VCardText>
    <MessageDetailDialog v-model="selected" />
  </VCard>
</template>
