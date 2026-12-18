<script setup lang="ts">
import { $t } from '@/locales/core';
import { ref, computed, shallowRef } from 'vue';
import { useAuth } from '@/hooks/business/auth';
import { fetchGenTable, previewGenTable, type GenTable } from '@/service/api/gen';
import { pageFiles } from './page-files';
import { strToU8, zipSync } from 'fflate';

const { hasAuth } = useAuth();
const visible = ref(false);
const loading = ref(false);
const title = ref('');
const nativeFiles = ref<Record<string, string>>({});
const generated = ref<Record<string, string>>({});
const files = computed(() => ({ ...generated.value, ...nativeFiles.value }));
const detailData = shallowRef<unknown>();
const standalone = ref(false);
const allowStandalone = ref(false);
const selected = ref('');
function render(own: boolean) {
  standalone.value = own;
  generated.value = pageFiles(detailData.value, own);
  selected.value = Object.keys(generated.value)[0];
}
const warning = ref('');
async function open(row: GenTable) {
  if (loading.value) return;
  visible.value = true;
  loading.value = true;
  title.value = row.tableName;
  nativeFiles.value = {};
  generated.value = {};
  detailData.value = undefined;
  allowStandalone.value = false;
  standalone.value = false;
  selected.value = '';

  warning.value = '';
  try {
    const [preview, detail] = await Promise.all([
      previewGenTable(row.tableId),
      hasAuth('tool:gen:query') ? fetchGenTable(row.tableId) : null
    ]);
    if (!preview.error) nativeFiles.value = preview.data;
    if (detail && !detail.error) {
      try {
        detailData.value = detail.data;
        render(false);
        allowStandalone.value = detail.data.info.tplCategory === 'crud';
      } catch (e) {
        warning.value = e instanceof Error ? e.message : $t('page.generator.error');
      }
    }
    selected.value = Object.keys(files.value)[0] ?? '';
  } finally {
    loading.value = false;
  }
}
function savePage() {
  const link = document.createElement('a');
  const zip = zipSync(
    Object.fromEntries(Object.entries(generated.value).map(([key, source]) => [key, strToU8(source)]))
  );
  link.href = URL.createObjectURL(new Blob([new Uint8Array(zip)], { type: 'application/zip' }));
  link.download = title.value + '-vuetify.zip';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
defineExpose({ open });
</script>

<template>
  <AppDialog v-model="visible" :title="$t('page.generator.code') + ' · ' + title" :max-width="1120" :loading="loading">
    <VProgressLinear v-if="loading" indeterminate />
    <div v-else class="flex flex-col gap-4">
      <VAlert v-if="warning" type="warning" variant="tonal">
        {{ $t('page.generator.reason', { reason: warning }) }}
      </VAlert>
      <VCheckbox
        v-if="allowStandalone"
        :label="$t('page.generator.standalone')"
        hide-details
        :model-value="standalone"
        @update:model-value="render(Boolean($event))"
      />
      <VSelect v-model="selected" :items="Object.keys(files)" :label="$t('page.manage.system.file')" hide-details />
      <pre
        class="bg-surface-variant/10 rounded-lg pa-4 overflow-auto max-h-55vh text-sm"
      ><code>{{ files[selected] }}</code></pre>
    </div>
    <template #footer="{ cancel }">
      <VBtn variant="text" @click="cancel">{{ $t('common.close') }}</VBtn>
      <VBtn
        v-if="Object.keys(generated).length && hasAuth('tool:gen:code')"
        color="primary"
        variant="flat"
        prepend-icon="mdi-download"
        @click="savePage"
      >
        {{ $t('page.generator.download') }}
      </VBtn>
    </template>
  </AppDialog>
</template>
