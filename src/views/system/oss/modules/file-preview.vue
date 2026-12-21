<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { fileType } from './file-display';
import { fetchFile } from '@/service/api/files';

const props = defineProps<{ name: string; url?: string; thumbnail?: boolean }>();
const type = computed(() => fileType(props.name));
const visible = ref(!props.thumbnail);
const preview = ref('');

function clearPreview() {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = '';
}

watch(
  () => visible.value && type.value.image && props.url,
  async (url, _, cleanup) => {
    if (!url) return;
    let active = true;
    cleanup(() => {
      active = false;
      clearPreview();
    });
    const result = await fetchFile(url);
    if (active && !result.error) preview.value = URL.createObjectURL(result.data);
  },
  { immediate: true }
);
</script>

<template>
  <VLazy v-if="thumbnail" v-model="visible" width="34" height="34" class="mx-auto" :transition="false">
    <ImagePreview
      v-if="preview"
      :src="preview"
      :alt="name"
      :download-name="name"
      :width="34"
      :height="34"
      fit="cover"
      class="rounded-6px"
      @error="clearPreview"
    />
    <VAvatar v-else size="34" class="rounded-6px" variant="tonal" :color="type.color">
      <VIcon :icon="type.icon" size="22" />
    </VAvatar>
  </VLazy>
  <ImagePreview
    v-else-if="preview"
    :src="preview"
    :alt="name"
    :download-name="name"
    class="max-h-320px"
    @error="clearPreview"
  />
</template>
