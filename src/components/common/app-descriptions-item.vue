<script setup lang="ts">
import { inject, type Ref } from 'vue';
const rows = inject<Ref<boolean>>('app-description-rows');
defineProps<{ label: string; full?: boolean }>();
</script>

<template>
  <div :class="{ full, rows }">
    <dt :class="rows ? 'font-bold' : 'text-body-medium text-medium-emphasis'">{{ label }}</dt>
    <dd :class="{ 'mt-1': !rows }"><slot /></dd>
  </div>
</template>

<style scoped>
.rows {
  display: grid;
  grid-template-columns: 118px 1fr;
  white-space: pre-wrap;
  padding: 9px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.12);
}
.full {
  grid-column: 1/-1;
  white-space: pre-wrap;
}
</style>
