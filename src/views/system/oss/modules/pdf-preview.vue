<script setup lang="ts">
import { ref, watch } from 'vue';
import { useDialogContent } from '@/hooks/common/dialog-content';
import { $t } from '@/locales';
import { fetchFile } from '@/service/api/files';
import { download } from '../../modules/actions';
import { pdfBlob } from './file-display';

const selection = defineModel<{ name: string; url: string }>();
const { content, afterLeave } = useDialogContent(selection);
const loading = ref(false);
const src = ref('');

watch(content, async (file, _, cleanup) => {
  if (!file || navigator.pdfViewerEnabled === false) return;
  let active = true;
  cleanup(() => {
    active = false;
    if (src.value) URL.revokeObjectURL(src.value);
    src.value = '';
    loading.value = false;
  });
  loading.value = true;
  try {
    const { data, error } = await fetchFile(file.url);
    if (error || !active) return;
    const pdf = await pdfBlob(data);
    if (active && pdf) src.value = URL.createObjectURL(pdf);
  } finally {
    if (active) loading.value = false;
  }
});
</script>

<template>
  <AppDialog
    :model-value="!!selection"
    :title="content?.name ?? ''"
    :max-width="1080"
    :show-footer="false"
    :resizable="false"
    @update:model-value="selection = undefined"
    @after-leave="afterLeave"
  >
    <template #headerActions>
      <VBtn
        v-if="src"
        :href="src"
        :download="content?.name"
        icon="mdi-download-outline"
        variant="text"
        size="small"
        :aria-label="$t('common.download')"
        :title="$t('common.download')"
      />
    </template>
    <div v-if="loading" class="pdf-frame flex-center"><VProgressCircular indeterminate color="primary" /></div>
    <iframe v-else-if="src" class="pdf-frame block" :src="src + '#navpanes=0&view=FitH'" :title="content?.name" />
    <div v-else-if="content" class="flex-center flex-col gap-4 py-8">
      <span>{{ $t('page.manage.system.pdfUnavailable') }}</span>
      <VBtn prepend-icon="mdi-download-outline" @click="download(content.url, content.name)">
        {{ $t('common.download') }}
      </VBtn>
    </div>
  </AppDialog>
</template>

<style scoped>
.pdf-frame {
  border: 0;
  width: 100%;
  height: 72dvh;
}

.v-dialog--fullscreen .pdf-frame {
  height: 100%;
}
</style>
