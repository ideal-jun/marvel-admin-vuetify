<script setup lang="ts">
import { useDialogContent } from '@/hooks/common/dialog-content';
import NoticeMarkdown from './notice-markdown.vue';
import { computed } from 'vue';
import type { InboxMessage } from '@/service/api/message-box';
import { $t } from '@/locales';
import { messageContent, messageTitle, messagePage, visibleQueues } from '@/hooks/business/message';
import { useNavigation } from '@/hooks/common/navigation';
import { useAuth } from '@/hooks/business/auth';

const selection = defineModel<InboxMessage>();
const { content: selected, afterLeave } = useDialogContent(selection);
const emit = defineEmits<{ navigate: [] }>();
const { push, hasPage } = useNavigation();
const { hasAuth } = useAuth();
const destination = computed(() =>
  messagePage(selected.value?.path, visibleQueues(hasPage, hasAuth('workflow:instance:currentList')))
);

function navigate() {
  if (!destination.value) return;
  push(destination.value);
  selection.value = undefined;
  emit('navigate');
}
</script>

<template>
  <AppDialog
    :model-value="!!selection"
    :title="selected?.title || $t('page.home.messages')"
    @update:model-value="selection = undefined"
    @after-leave="afterLeave"
  >
    <template v-if="selected">
      <h3 v-if="selected.content || selected.data?.noticeContent" class="text-section-title break-words">
        {{ messageTitle(selected) }}
      </h3>
      <div class="text-body-medium text-medium-emphasis">{{ selected.createTime }}</div>
      <NoticeMarkdown
        v-if="selected.data?.noticeContent || selected.category === 'notice'"
        class="mt-4"
        :content="selected.data?.noticeContent || messageContent(selected)"
      />
      <p v-else class="mt-4 whitespace-pre-wrap break-words">{{ messageContent(selected) }}</p>
    </template>
    <template #footer>
      <VBtn @click="selection = undefined">{{ $t('common.close') }}</VBtn>
      <VBtn v-if="destination" color="primary" variant="flat" @click="navigate">{{ $t('page.home.openQueue') }}</VBtn>
    </template>
  </AppDialog>
</template>
