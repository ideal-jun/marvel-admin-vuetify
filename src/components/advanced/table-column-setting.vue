<script setup lang="ts">
import { computed } from 'vue';
import type { TableColumnCheck } from '@sa/hooks';
import { $t } from '@/locales';

defineOptions({ name: 'TableColumnSetting' });

const columns = defineModel<TableColumnCheck[]>('columns', { required: true });

const visibleStats = computed(() => {
  let total = 0;
  let checked = 0;

  columns.value.forEach(column => {
    if (!column.visible) return;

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
  columns.value.forEach(column => {
    if (!column.visible) return;

    column.checked = Boolean(checked);
  });
}

function getColumnLabel(column: TableColumnCheck) {
  return typeof column.title === 'string' ? column.title : column.key;
}
</script>

<template>
  <VMenu location="bottom end" :close-on-content-click="false" :offset="6">
    <template #activator="{ props: activatorProps }">
      <VBtn v-bind="activatorProps" variant="tonal" color="primary" prepend-icon="mdi-view-column-outline">
        {{ $t('common.columnSetting') }}
      </VBtn>
    </template>

    <VCard min-width="220" max-height="340" class="overflow-y-auto">
      <VList density="compact">
        <VListItem>
          <VCheckbox
            :model-value="selectAllChecked"
            :indeterminate="selectAllIndeterminate"
            :disabled="visibleStats.total === 0"
            :label="$t('common.selectAll')"
            density="compact"
            hide-details
            @update:model-value="toggleSelectAll"
          />
        </VListItem>
        <VDivider />
        <template v-for="column in columns" :key="column.key">
          <VListItem v-if="column.visible">
            <VCheckbox v-model="column.checked" :label="getColumnLabel(column)" density="compact" hide-details />
          </VListItem>
        </template>
      </VList>
    </VCard>
  </VMenu>
</template>
