<script setup lang="ts">
import { $t } from '@/locales';

defineProps<{
  extraLabel?: string;
  deleteInMenu?: boolean;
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
    <VBtn v-if="onDelete && !deleteInMenu" class="danger" variant="text" size="small" slim @click="onDelete()">
      {{ $t('common.delete') }}
    </VBtn>
    <VMenu v-if="$slots.more || (deleteInMenu && onDelete)">
      <template #activator="{ props }">
        <VBtn
          v-bind="props"
          variant="text"
          size="small"
          icon="mdi-dots-horizontal"
          :aria-label="$t('common.moreActions')"
        />
      </template>
      <VList density="compact">
        <slot name="more" />
        <VListItem
          v-if="deleteInMenu && onDelete"
          class="text-error"
          :title="$t('common.delete')"
          @click="onDelete()"
        />
      </VList>
    </VMenu>
    <slot name="after" />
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
.pro-table-actions:empty::after {
  content: '—';
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.pro-table-actions :deep(.v-btn) {
  min-width: 0;
  padding-inline: 6px;
  font-size: var(--app-font-size-action);
  letter-spacing: 0;
}
.danger {
  color: var(--table-danger, rgb(var(--v-theme-error)));
}
</style>
