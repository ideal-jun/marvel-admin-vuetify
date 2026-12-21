<script setup lang="ts">
import type { StatusTone } from '@/hooks/common/table-status';
defineProps<{
  active?: boolean | null;
  tone?: StatusTone;
}>();
</script>

<template>
  <span class="pro-table-status">
    <span
      v-if="tone || active !== null"
      class="dot"
      :class="tone ?? (active ? 'success' : 'muted')"
      aria-hidden="true"
    />
    <slot />
  </span>
</template>

<style scoped>
.pro-table-status {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
  gap: 6px;
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}
.success {
  background: rgb(var(--v-theme-success));
}
.info {
  background: rgb(var(--v-theme-info));
}
.warning {
  background: rgb(var(--v-theme-warning));
}
.error {
  background: rgb(var(--v-theme-error));
}
.muted {
  background: rgba(var(--v-theme-on-surface), 0.45);
}
</style>
