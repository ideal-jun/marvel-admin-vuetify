<script setup lang="ts">
import { $t } from '@/locales';
import type { UploadedFile } from '@/service/api/files';
defineProps<{ disabled?: boolean }>();
const model = defineModel<UploadedFile | null>();
</script>

<template>
  <div class="flex items-center gap-2">
    <VImg v-if="model?.url" :src="model.url" :alt="model.fileName" width="64" height="64" max-width="64" />
    <FileUpload
      :label="$t('common.uploadImage')"
      accept="image/png,image/jpeg,image/webp,image/gif"
      :disabled="disabled"
      @uploaded="model = $event"
    />
    <VBtn v-if="model" variant="text" :disabled="disabled" @click="model = null">{{ $t('common.remove') }}</VBtn>
  </div>
</template>
