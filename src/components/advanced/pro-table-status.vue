<script setup lang="ts">
defineProps<{ active: boolean | null }>();
</script>

<template>
  <span class="pro-table-status">
    <span v-if="active !== null" class="dot" :class="{ inactive: !active }" aria-hidden="true" />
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
  background: rgb(var(--v-theme-success));
}
.inactive {
  background: rgba(var(--v-theme-on-surface), 0.45);
}
</style>
