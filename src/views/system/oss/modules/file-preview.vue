<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { $t } from '@/locales';
import VideoCover from './video-cover.vue';
import { fileType } from './file-display';
import { fetchFile } from '@/service/api/files';

const props = defineProps<{ id?: string; name: string; url?: string; thumbnail?: boolean; loading?: boolean }>();
const emit = defineEmits<{
  previewMedia: [type: 'audio' | 'video'];
  previewPdf: [file: { name: string; url: string }];
}>();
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
  <VBtn
    v-if="(type.pdf || type.media) && url"
    v-tooltip:top="$t('common.preview')"
    :loading="loading"
    :icon="thumbnail"
    :prepend-icon="thumbnail ? undefined : type.icon"
    :size="thumbnail ? 34 : 'small'"
    :class="thumbnail ? 'rounded-6px' : 'mb-3'"
    variant="tonal"
    :color="type.color"
    :aria-label="`${$t('common.preview')} ${name}`"
    @click.stop="type.media ? emit('previewMedia', type.media) : emit('previewPdf', { name, url })"
  >
    <VLazy
      v-if="thumbnail && type.media === 'video' && id"
      width="34"
      height="34"
      class="flex-center"
      :transition="false"
    >
      <VideoCover :id="id">
        <VIcon :icon="type.icon" size="22" />
      </VideoCover>
    </VLazy>
    <VIcon v-else-if="thumbnail" :icon="type.icon" size="22" />
    <template v-else>{{ $t('common.preview') }} {{ type.pdf ? 'PDF' : '' }}</template>
  </VBtn>
  <VLazy v-else-if="thumbnail" v-model="visible" width="34" height="34" class="mx-auto" :transition="false">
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
