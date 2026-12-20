<script setup lang="ts">
import { computed, ref } from 'vue';
import { fetchMessageBox, type InboxMessage, type MessageBox } from '@/service/api/message-box';
import { useNavigation } from '@/hooks/common/navigation';
import { $t } from '@/locales';
import { messageContent, messagePage, messageTitle, type visibleQueues } from './dashboard';
import { useInboxStore } from '@/store/modules/inbox';
import { useDashboard } from './use-dashboard';

const store = useInboxStore();
const props = defineProps<{ queues: ReturnType<typeof visibleQueues> }>();
const { push } = useNavigation();
const categories = ['noticeList', 'workflowList', 'systemList'] as const;
const active = ref<keyof MessageBox>('noticeList');
const selected = ref<InboxMessage>();
const destination = computed(() => messagePage(selected.value?.path, props.queues));
const { data, loading, failed, refresh } = useDashboard(async () => {
  const result = await fetchMessageBox();
  if (result.error) throw result.error;
  return result.data;
});
function openMessage(item: InboxMessage) {
  selected.value = item;
  if (!item.viewed) store.mark(item.messageId);
}
function navigate() {
  if (!destination.value) return;
  push(destination.value);
  selected.value = undefined;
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
    <AppDialog
      :model-value="!!selected"
      :title="selected?.title || $t('page.home.messages')"
      @update:model-value="selected = undefined"
    >
      <template v-if="selected">
        <h3 v-if="selected.content || selected.data?.noticeContent" class="text-h6 break-words">
          {{ messageTitle(selected) }}
        </h3>
        <div class="text-body-2 text-medium-emphasis">{{ selected.createTime }}</div>
        <p class="mt-4 whitespace-pre-wrap break-words">{{ messageContent(selected) }}</p>
      </template>
      <template #footer>
        <VBtn @click="selected = undefined">{{ $t('common.close') }}</VBtn>
        <VBtn v-if="destination" color="primary" variant="flat" @click="navigate">{{ $t('page.home.openQueue') }}</VBtn>
      </template>
    </AppDialog>
  </VCard>
</template>
