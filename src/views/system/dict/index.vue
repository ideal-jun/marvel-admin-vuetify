<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import { ref } from 'vue';
import { useDictStore } from '@/store/modules/dict';
const dictionary = ref<{ name: string; type: string }>();
const dictStore = useDictStore();
</script>

<template>
  <Management resource="dict" @saved="dictStore.refresh()">
    <template #actions="{ row }">
      <VBtn
        size="small"
        variant="text"
        slim
        @click="dictionary = { name: String(row.dictName), type: String(row.dictType) }"
      >
        {{ $t('page.manage.system.data') }}
      </VBtn>
    </template>
    <template #overlay>
      <VDialog :model-value="!!dictionary" max-width="1180" @update:model-value="dictionary = undefined">
        <VCard v-if="dictionary" class="dict-dialog pa-4" height="75dvh">
          <header class="flex items-center justify-between gap-2">
            <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span class="flex items-center gap-2 text-sm text-on-surface/65">
                <VIcon icon="mdi-book-open-page-variant-outline" color="primary" size="20" />
                {{ $t('page.manage.system.data') }}
              </span>
              <VDivider vertical class="self-center h-4" />
              <h2 class="m-0 text-lg font-semibold break-all">{{ dictionary.name }}</h2>
              <code class="rounded bg-primary/10 px-2 py-1 text-xs text-primary break-all">{{ dictionary.type }}</code>
            </div>
            <VBtn
              icon="mdi-close"
              variant="text"
              size="small"
              :aria-label="$t('common.close')"
              @click="dictionary = undefined"
            />
          </header>
          <Management resource="data" :dict-type="dictionary.type" @saved="dictStore.refresh(dictionary?.type)" />
        </VCard>
      </VDialog>
    </template>
  </Management>
</template>

<style scoped>
.dict-dialog :deep(.marvel-grid) {
  --vxe-ui-table-fixed-left-scrolling-box-shadow: none;
  --vxe-ui-table-fixed-right-scrolling-box-shadow: none;
}
</style>
