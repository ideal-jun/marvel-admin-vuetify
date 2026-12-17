<script setup lang="ts">
import { computed } from 'vue';
import TableColumnRows from './table-column-rows.vue';
import type { ProColumnCheck } from '@/hooks/common/pro-table';
import { leafChecks } from '@/hooks/common/pro-table';
import { $t } from '@/locales';

defineOptions({ name: 'TableColumnSetting' });

const props = defineProps<{ requiredColumns?: string[]; onReset?: () => void }>();
const columns = defineModel<ProColumnCheck[]>('columns', { required: true });

function canToggle(column: ProColumnCheck) {
  return !column.locked && column.visible && !props.requiredColumns?.includes(column.key);
}

const visibleStats = computed(() => {
  let total = 0;
  let checked = 0;

  leafChecks(columns.value).forEach(column => {
    if (!canToggle(column)) return;

    total += 1;
    if (column.checked) checked += 1;
  });

  return { total, checked };
});

const selectAllChecked = computed(() => {
  const { total, checked } = visibleStats.value;

  return total > 0 && checked === total;
});

const selectAllIndeterminate = computed(() => {
  const { total, checked } = visibleStats.value;

  return checked > 0 && checked < total;
});

function toggleSelectAll(checked: boolean | null) {
  leafChecks(columns.value).forEach(column => {
    if (!canToggle(column)) return;

    column.checked = Boolean(checked);
  });
}
</script>

<template>
  <VMenu location="bottom end" :close-on-content-click="false" :offset="6">
    <template #activator="{ props: activatorProps }">
      <VBtn v-bind="activatorProps" density="comfortable" slim variant="text" border prepend-icon="mdi-cog-outline">
        {{ $t('common.columnSetting') }}
      </VBtn>
    </template>

    <VCard min-width="240" max-height="360" class="overflow-hidden">
      <VList density="compact" class="py-0">
        <VListItem min-height="32" class="mt-0">
          <VCheckbox
            :model-value="selectAllChecked"
            :indeterminate="selectAllIndeterminate"
            :disabled="visibleStats.total === 0"
            :label="$t('common.selectAll')"
            density="compact"
            hide-details
            @update:model-value="toggleSelectAll"
          />
          <template v-if="onReset" #append>
            <VBtn size="small" variant="text" @click="onReset()">{{ $t('common.reset') }}</VBtn>
          </template>
        </VListItem>
        <VDivider />
      </VList>

      <VList nav density="compact" class="max-h-280px overflow-y-auto">
        <TableColumnRows v-model="columns" :required-columns="requiredColumns" />
      </VList>
    </VCard>
  </VMenu>
</template>
