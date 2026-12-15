<script setup lang="ts">
defineProps<{
  chip?: boolean;
  tone?: 'accent' | 'danger' | 'muted' | 'strong';
  icon?: string;
}>();
</script>

<template>
  <VChip v-if="chip" size="small" variant="tonal" :class="tone">
    <slot />
  </VChip>
  <span v-else :class="[tone, { 'with-icon': icon }]">
    <VIcon v-if="icon" :icon="icon" size="16" />
    <slot />
  </span>
</template>

<style scoped>
.accent {
  color: var(--table-accent, rgb(var(--v-theme-primary)));
}
.danger {
  color: var(--table-danger, rgb(var(--v-theme-error)));
}
.muted {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.strong {
  font-weight: 500;
}
.with-icon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  vertical-align: middle;
}
</style>
