<script setup lang="ts">
import { ref, watch } from 'vue';
import { $t } from '@/locales';
import { fetchFile } from '@/service/api/files';

const props = defineProps<{ url: string }>();
const preview = ref('');
watch(
  () => props.url,
  async (url, _, cleanup) => {
    let active = true;
    cleanup(() => {
      active = false;
      if (preview.value) URL.revokeObjectURL(preview.value);
      preview.value = '';
    });
    const result = await fetchFile(url);
    if (active && !result.error) preview.value = URL.createObjectURL(result.data);
  },
  { immediate: true }
);
</script>

<template>
  <img
    v-if="preview"
    :src="preview"
    :alt="$t('page.manage.system.preview')"
    style="max-width: 100%; max-height: 320px; object-fit: contain"
  />
</template>
