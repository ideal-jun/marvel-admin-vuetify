<script setup lang="ts">
import { ref } from 'vue';
import { uploadFile, type UploadedFile } from '@/service/api/files';
import { message } from '@/utils/ui';

defineProps<{ accept?: string; label?: string; disabled?: boolean }>();
const emit = defineEmits<{ uploaded: [file: UploadedFile] }>();
const input = ref<HTMLInputElement>();
const sending = ref(false);

async function send() {
  const file = input.value?.files?.[0];
  if (!input.value || !file || sending.value) return;
  input.value.value = '';
  sending.value = true;
  try {
    const { data, error } = await uploadFile(file);
    if (error) return;
    message.success('文件已上传');
    emit('uploaded', data);
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <input ref="input" type="file" hidden :accept="accept" :disabled="disabled || sending" @change="send" />
  <VBtn prepend-icon="mdi-upload" color="primary" :loading="sending" :disabled="disabled" @click="input?.click()">
    {{ label ?? '上传文件' }}
  </VBtn>
</template>
