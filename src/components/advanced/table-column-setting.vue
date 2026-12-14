<script setup lang="ts">
import { computed } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import type { TableColumnCheck } from '@sa/hooks';
import { $t } from '@/locales';

defineOptions({ name: 'TableColumnSetting' });

const columns = defineModel<TableColumnCheck[]>('columns', { required: true });

/** 提示文案描述「点击后的结果」，与 fixed 循环顺序 unFixed → left → right → unFixed 一致 */
const tooltipRecord: Record<TableColumnCheck['fixed'], App.I18n.I18nKey> = {
  left: 'datatable.fixed.right',
  right: 'datatable.fixed.unFixed',
  unFixed: 'datatable.fixed.left'
};

function handleFixed(column: TableColumnCheck) {
  const fixedOptions: TableColumnCheck['fixed'][] = ['left', 'right', 'unFixed'];
  const index = fixedOptions.findIndex(item => item === column.fixed);
  const nextIndex = index === -1 || index === fixedOptions.length - 1 ? 0 : index + 1;

  column.fixed = fixedOptions[nextIndex];
}

function getPinRotate(column: TableColumnCheck) {
  if (column.fixed === 'left') return '45';
  if (column.fixed === 'right') return '-45';

  return '';
}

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
      <VBtn
        v-bind="activatorProps"
        density="comfortable"
        base-color=""
        slim
        variant="outlined"
        color="primary"
        prepend-icon="mdi-cog-outline"
      >
        {{ $t('common.columnSetting') }}
      </VBtn>
    </template>

    <VCard min-width="260" max-height="380" class="overflow-hidden">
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
        </VListItem>
        <VDivider />
      </VList>

      <VList nav density="compact" class="max-h-280px overflow-y-auto">
        <VueDraggable v-model="columns" :animation="150" filter=".none_draggable">
          <VListItem
            v-for="column in columns"
            :key="column.key"
            class="mt-0"
            :class="{ hidden: !column.visible }"
            link
            :ripple="false"
          >
            <template #prepend>
              <VIcon icon="mdi-drag" class="cursor-move text-icon" />
              <VCheckboxBtn
                v-model="column.checked"
                :label="getColumnLabel(column)"
                density="compact"
                hide-details
                color="primary"
                class="none_draggable flex-1"
              />
            </template>
            <template #append>
              <VTooltip :text="$t(tooltipRecord[column.fixed])" location="top" :disabled="!column.checked">
                <template #activator="{ props: tooltipProps }">
                  <VIconBtn
                    v-bind="tooltipProps"
                    :disabled="!column.checked"
                    class="none_draggable"
                    variant="text"
                    size="small"
                    icon-size="21"
                    hide-overlay
                    :icon="column.fixed === 'unFixed' ? 'mdi-pin-off-outline' : 'mdi-pin-outline'"
                    :rotate="getPinRotate(column)"
                    @click="handleFixed(column)"
                  ></VIconBtn>
                </template>
              </VTooltip>
            </template>
          </VListItem>
        </VueDraggable>
      </VList>
    </VCard>
  </VMenu>
</template>
