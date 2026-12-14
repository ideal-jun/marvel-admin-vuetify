<script setup lang="ts">
import ThemePreset from './modules/theme-preset.vue';

defineOptions({
  name: 'PresetSettings'
});
</script>

<template>
  <div class="flex-col-stretch gap-4">
    <ThemePreset />
  </div>
</template>

<style scoped></style>
