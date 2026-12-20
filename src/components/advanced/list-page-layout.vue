<script setup lang="ts">
defineProps<{ plain?: boolean }>();

defineSlots<{
  search?: () => unknown;
  default: () => unknown;
  overlay?: () => unknown;
}>();
</script>

<template>
  <div class="flex flex-col grow min-w-0 min-h-0 gap-4">
    <slot name="search" />
    <slot v-if="plain" />
    <VCard v-else class="flex flex-col grow min-w-0 min-h-0 shadow-sm px-4 pb-4">
      <slot />
    </VCard>
    <slot name="overlay" />
  </div>
</template>

<style scoped>
:slotted(.pro-table) {
  flex-grow: 1;
}
</style>
