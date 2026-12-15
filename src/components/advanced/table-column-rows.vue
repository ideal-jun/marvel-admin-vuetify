<script setup lang="ts">
import { computed } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { $t } from '@/locales';
import type { ProColumnCheck } from '@/hooks/common/pro-table';
import { leafChecks } from '@/hooks/common/pro-table';

const props = defineProps<{ nested?: boolean; requiredColumns?: string[] }>();
const columns = defineModel<ProColumnCheck[]>({ required: true });
/** 提示文案描述「点击后的结果」，与 fixed 循环顺序 unFixed → left → right → unFixed 一致 */
const tooltipRecord: Record<ProColumnCheck['fixed'], App.I18n.I18nKey> = {
  left: 'datatable.fixed.right',
  right: 'datatable.fixed.unFixed',
  unFixed: 'datatable.fixed.left'
};

function handleFixed(column: ProColumnCheck) {
  const fixedOptions: ProColumnCheck['fixed'][] = ['left', 'right', 'unFixed'];
  const index = fixedOptions.findIndex(item => item === column.fixed);
  const nextIndex = index === -1 || index === fixedOptions.length - 1 ? 0 : index + 1;

  column.fixed = fixedOptions[nextIndex];
}

function getPinRotate(column: ProColumnCheck) {
  if (column.fixed === 'left') return '45';
  if (column.fixed === 'right') return '-45';

  return '';
}

function editable(column: ProColumnCheck) {
  return column.visible && !column.locked && !props.requiredColumns?.includes(column.key);
}

const states = computed(() =>
  columns.value.map(column => {
    const leaves = leafChecks([column]);
    const selected = leaves.filter(leaf => leaf.checked).length;
    return {
      checked: selected === leaves.length,
      partial: selected > 0 && selected < leaves.length,
      selected,
      disabled: !leaves.some(editable)
    };
  })
);

function toggle(column: ProColumnCheck, checked: boolean | null) {
  for (const leaf of leafChecks([column])) {
    if (editable(leaf)) leaf.checked = Boolean(checked);
  }
}
function getColumnLabel(column: ProColumnCheck) {
  return typeof column.title === 'string' ? column.title : column.key;
}
</script>

<template>
  <VueDraggable v-model="columns" :animation="150" filter=".none_draggable">
    <div v-for="(column, index) in columns" :key="column.key">
      <VListItem class="mt-0" :class="{ hidden: !column.visible }" link :ripple="false">
        <template #prepend>
          <VIcon icon="mdi-drag" class="cursor-move text-icon" />
          <VCheckboxBtn
            :model-value="states[index].checked"
            :indeterminate="states[index].partial"
            :disabled="states[index].disabled"
            :label="getColumnLabel(column)"
            density="compact"
            hide-details
            color="primary"
            class="none_draggable flex-1"
            @update:model-value="toggle(column, $event)"
          />
        </template>
        <template v-if="!nested" #append>
          <VTooltip :text="$t(tooltipRecord[column.fixed])" location="top" :disabled="!states[index].selected">
            <template #activator="{ props: tooltipProps }">
              <VIconBtn
                v-bind="tooltipProps"
                :disabled="!states[index].selected"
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
      <TableColumnRows
        v-if="column.children?.length"
        v-model="column.children"
        class="ps-5"
        nested
        :required-columns="requiredColumns"
      />
    </div>
  </VueDraggable>
</template>
