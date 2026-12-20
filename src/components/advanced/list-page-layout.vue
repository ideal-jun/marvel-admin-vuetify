<script setup lang="ts">
defineProps<{ plain?: boolean }>();

defineSlots<{
  search?: () => unknown;
  default: () => unknown;
  overlay?: () => unknown;
}>();
</script>

<template>
  <div class="list-page flex flex-col grow min-w-0 min-h-0 gap-4">
    <slot name="search" />
    <slot v-if="plain" />
    <VCard v-else class="flex flex-col grow shrink-0 min-w-0 shadow-sm px-4 pb-4">
      <slot />
    </VCard>
    <slot name="overlay" />
  </div>
</template>

<style scoped>
/* 工具栏和分页按实际行数占位。空间不足时由页面滚动，避免卡片裁切表格。 */
.list-page > :deep(.v-expansion-panels) {
  flex-shrink: 0;
}
:slotted(.pro-table) {
  flex: 1 0 auto;
}
.list-page :deep(.pro-table__body) {
  /* 默认密度下至少容纳表头和两行数据，剩余空间交给表格。 */
  flex: 1 0 156px;
}
</style>
