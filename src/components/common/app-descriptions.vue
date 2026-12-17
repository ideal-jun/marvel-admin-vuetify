<script setup lang="ts">
import { provide, toRef } from 'vue';
const props = defineProps<{ rows?: boolean }>();
provide('app-description-rows', toRef(props, 'rows'));
</script>

<template>
  <dl :class="rows ? 'description-rows' : 'description-grid'"><slot /></dl>
</template>

<style scoped>
dl {
  overflow-wrap: anywhere;
}
.description-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
  gap: 20px;
  padding-top: 20px;
}
</style>
