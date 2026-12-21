<script setup lang="ts">
import { onMounted } from 'vue';
import { $t } from '@/locales';
import { closeDialog, dialogQueue } from '@/utils/ui/dialog';
import { toastQueue } from '@/utils/ui/message';
import { closeNotice, noticeQueue } from '@/utils/ui/notification';

defineOptions({
  name: 'FeedbackHost'
});

// VSnackbarQueue 只监听长度变化，挂载后再交给它首屏导航期间产生的消息。
const initialToasts = toastQueue.value.splice(0);
onMounted(() => toastQueue.value.unshift(...initialToasts));
</script>

<template>
  <VSnackbarQueue v-model="toastQueue" location="top" variant="tonal" />

  <VSnackbar
    v-for="notice in noticeQueue"
    :key="notice.id"
    :model-value="true"
    :timeout="notice.duration"
    location="bottom end"
    @update:model-value="closeNotice(notice.id)"
  >
    <div class="flex-col gap-1">
      <div class="text-sm font-medium">{{ notice.title }}</div>
      <div class="text-sm">{{ notice.content }}</div>
    </div>
    <template v-if="notice.actions.length" #actions>
      <VBtn
        v-for="action in notice.actions"
        :key="action.label"
        variant="text"
        @click="
          closeNotice(notice.id);
          action.handler();
        "
      >
        {{ action.label }}
      </VBtn>
    </template>
  </VSnackbar>

  <VDialog
    v-for="item in dialogQueue"
    :key="item.id"
    :model-value="true"
    :persistent="item.maskClosable === false || item.closeOnEsc === false"
    max-width="480"
    @update:model-value="closeDialog(item.id, false)"
  >
    <VCard :title="item.title">
      <VCardText class="whitespace-pre-line">{{ item.content }}</VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn v-if="item.negativeText" variant="text" @click="closeDialog(item.id, false)">
          {{ item.negativeText }}
        </VBtn>
        <VBtn color="primary" variant="flat" @click="closeDialog(item.id, true)">
          {{ item.positiveText ?? $t('common.confirm') }}
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>

<style scoped></style>
