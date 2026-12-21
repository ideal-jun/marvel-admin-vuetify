<script setup lang="ts">
defineProps<{ icon: string; text: string }>();
</script>

<template>
  <div role="status" class="flex flex-col items-center justify-center gap-2 text-center text-sm text-medium-emphasis">
    <VAvatar color="primary" variant="tonal" size="44" :icon="icon" aria-hidden="true" />
    <span>{{ text }}</span>
  </div>
</template>
