<script setup lang="ts">
import { $t } from '@/locales';
import { ref } from 'vue';
import { uploadFile, type UploadedFile } from '@/service/api/files';
import { exceedsUploadLimit, uploadLimitMB } from '@/utils/upload';
import { message } from '@/utils/ui';

defineProps<{ accept?: string; label?: string; disabled?: boolean }>();
const emit = defineEmits<{ uploaded: [file: UploadedFile] }>();
const input = ref<HTMLInputElement>();
const progress = ref<number>();
const sending = ref(false);

async function send() {
  const file = input.value?.files?.[0];
  if (!input.value || !file || sending.value) return;
  input.value.value = '';
  if (exceedsUploadLimit(file)) {
    message.error($t('common.uploadTooLarge', { limit: uploadLimitMB }));
    return;
  }
  sending.value = true;
  try {
    progress.value = 0;
    const { data, error } = await uploadFile(file, value => {
      progress.value = value;
    });
    if (error) return;
    if (!data?.ossId || !data.url) {
      message.error($t('request.failed'));
      return;
    }
    message.success($t('common.uploaded'));
    emit('uploaded', data);
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <input ref="input" type="file" hidden :accept="accept" :disabled="disabled || sending" @change="send" />
  <VBtn
    variant="flat"
    prepend-icon="mdi-upload"
    color="primary"
    :loading="sending"
    :disabled="disabled"
    @click="input?.click()"
  >
    <template #loader>
      <VProgressCircular
        :size="16"
        :width="2"
        :indeterminate="progress === undefined || progress === 100"
        :model-value="progress"
        :aria-label="label ?? $t('common.uploadFile')"
      />
      <span v-if="progress !== undefined" class="ms-2 tabular-nums">
        {{ progress === 100 ? $t('common.uploadProcessing') : progress + '%' }}
      </span>
    </template>
    {{ label ?? $t('common.uploadFile') }}
  </VBtn>
</template>
