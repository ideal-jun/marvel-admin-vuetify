<script setup lang="ts">
import { $t } from '@/locales';
import { formatCell, type Row } from './resources';
import type { useDefinition } from './dictionaries';

defineProps<{ spec: ReturnType<typeof useDefinition> }>();
const detail = defineModel<Row>();
</script>

<template>
  <VDialog :model-value="!!detail" max-width="720" scrollable @update:model-value="detail = undefined">
    <VCard v-if="detail" :title="$t('page.manage.system.detail', { name: spec.title })">
      <VCardText>
        <slot :row="detail" />
        <AppDescriptions rows>
          <AppDescriptionsItem
            v-for="f in [...spec.fields, ...spec.display.filter(d => !spec.fields.some(x => x.key === d.key))]"
            :key="f.key"
            :label="f.label"
          >
            <span>{{ f.kind === 'secret' ? '••••••' : formatCell(f, detail) }}</span>
          </AppDescriptionsItem>
        </AppDescriptions>
      </VCardText>
      <VCardActions>
        <VSpacer />
        <VBtn @click="detail = undefined">{{ $t('common.close') }}</VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>
