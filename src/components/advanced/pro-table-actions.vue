<script setup lang="ts">
import { $t } from '@/locales';

defineProps<{
  extraLabel?: string;
  onExtra?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}>();
</script>

<template>
  <div class="pro-table-actions">
    <slot />
    <VBtn v-if="extraLabel && onExtra" variant="text" size="small" slim @click="onExtra()">{{ extraLabel }}</VBtn>
    <VBtn v-if="onEdit" variant="text" size="small" slim @click="onEdit()">{{ $t('common.edit') }}</VBtn>
    <VBtn v-if="onDelete" class="danger" variant="text" size="small" slim @click="onDelete()">
      {{ $t('common.delete') }}
    </VBtn>
    <slot name="more" />
  </div>
</template>

<style scoped>
.pro-table-actions {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  vertical-align: middle;
  width: 100%;
  gap: 2px;
  color: var(--table-accent, rgb(var(--v-theme-primary)));
}
.pro-table-actions :deep(.v-btn) {
  min-width: 0;
  padding-inline: 10px;
  font-size: 13px;
  letter-spacing: 0;
}
.danger {
  color: var(--table-danger, rgb(var(--v-theme-error)));
}
</style>
