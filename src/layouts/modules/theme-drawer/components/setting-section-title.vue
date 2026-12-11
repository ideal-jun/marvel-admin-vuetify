<script setup lang="ts">
defineOptions({
  name: 'SettingSectionTitle'
});
</script>

<template>
  <div class="my-1 flex-y-center gap-2">
    <span class="whitespace-nowrap text-body-medium text-medium-emphasis"><slot /></span>
    <VDivider class="flex-1" />
  </div>
</template>

<style scoped></style>
