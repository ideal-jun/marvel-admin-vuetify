<script setup lang="ts">
import MessageDetailDialog from '@/components/business/message-detail-dialog.vue';
import { messageTitle } from '@/hooks/business/message';
import { ref } from 'vue';
import { fetchMessageBox, type InboxMessage, type MessageBox } from '@/service/api/message-box';
import { $t } from '@/locales';
import { useInboxStore } from '@/store/modules/inbox';

import { useDashboard } from './use-dashboard';
const store = useInboxStore();
const categories = ['noticeList', 'workflowList', 'systemList'] as const;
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
  <VCard class="h-full shadow-sm" :loading="loading">
    <VCardItem :title="$t('page.home.messages')">
      <template #append>
        <VBtn
          variant="text"
          size="small"
          icon="mdi-refresh"
          :aria-label="$t('common.refresh')"
          :disabled="loading"
          @click="refresh"
        />
      </template>
    </VCardItem>
    <VTabs v-model="active" density="compact" color="primary" show-arrows>
      <VTab v-for="category in categories" :key="category" :value="category">{{ $t(`page.home.${category}`) }}</VTab>
    </VTabs>
    <VDivider />
    <VCardText v-if="failed" class="text-center">
      <VBtn variant="text" @click="refresh">{{ $t('page.home.retry') }}</VBtn>
    </VCardText>
    <VList v-else-if="data?.[active]?.length" :key="active" lines="two" density="compact" max-height="208">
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
    <VCardText v-else-if="!loading" class="text-center text-medium-emphasis">
      {{ $t('page.home.noMessages') }}
    </VCardText>
    <MessageDetailDialog v-model="selected" />
  </VCard>
</template>
