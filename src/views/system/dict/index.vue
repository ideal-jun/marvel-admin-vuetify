<script setup lang="ts">
import Management from '@/views/system/modules/management.vue';
import { $t } from '@/locales';
import { ref } from 'vue';
import { useDictStore } from '@/store/modules/dict';
const dictionary = ref<string>();
const dictStore = useDictStore();
</script>

<template>
  <Management resource="dict" @saved="dictStore.refresh()">
    <template #actions="{ row }">
      <VBtn size="small" variant="text" slim @click="dictionary = String(row.dictType)">
        {{ $t('page.manage.system.data') }}
      </VBtn>
    </template>
    <template #overlay>
      <VDialog :model-value="!!dictionary" max-width="1180" @update:model-value="dictionary = undefined">
        <VCard v-if="dictionary" class="pa-3">
          <div class="text-end">
            <VBtn variant="text" @click="dictionary = undefined">{{ $t('common.close') }}</VBtn>
          </div>
          <Management resource="data" :dict-type="dictionary" @saved="dictStore.refresh(dictionary)" />
        </VCard>
      </VDialog>
    </template>
  </Management>
</template>
