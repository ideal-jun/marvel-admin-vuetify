<script setup lang="ts">
import type { TableColumnCheck } from '@sa/hooks';
import { $t } from '@/locales';

defineOptions({ name: 'TableHeaderOperation' });

interface Props {
  /** 始终显示的列 */
  requiredColumns?: string[];
  /** 新增按钮文案（默认 common.add） */
  addLabel?: string;
  /** 批量删除按钮禁用态 */
  disabledDelete?: boolean;
  /** 列表 loading 时刷新图标旋转 */
  loading?: boolean;
}

withDefaults(defineProps<Props>(), {
  requiredColumns: () => [],
  addLabel: undefined,
  disabledDelete: false,
  loading: false
});

interface Emits {
  (e: 'add'): void;
  (e: 'delete'): void;
  (e: 'refresh'): void;
}

const emit = defineEmits<Emits>();

const columns = defineModel<TableColumnCheck[]>('columns', { default: () => [] });
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <slot name="prefix" />
    <slot>
      <VBtn color="primary" slim density="comfortable" variant="outlined" prepend-icon="mdi-plus" @click="emit('add')">
        {{ addLabel ?? $t('common.add') }}
      </VBtn>
      <VBtn
        variant="outlined"
        color="error"
        slim
        density="comfortable"
        prepend-icon="mdi-delete-sweep-outline"
        :disabled="disabledDelete"
        @click="emit('delete')"
      >
        {{ $t('common.batchDelete') }}
      </VBtn>
    </slot>
    <VBtn variant="text" border slim density="comfortable" @click="emit('refresh')">
      <template #prepend>
        <VIcon icon="mdi-refresh" :class="{ 'animate-spin': loading }" />
      </template>
      {{ $t('common.refresh') }}
    </VBtn>
    <TableColumnSetting v-model:columns="columns" :required-columns="requiredColumns" />
    <slot name="suffix" />
  </div>
</template>
