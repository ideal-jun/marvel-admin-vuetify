<script setup lang="ts">
defineProps<{ label: string; clickable: boolean }>();
defineEmits<{ open: [] }>();
</script>

<template>
  <span v-if="!clickable">{{ label }}</span>
  <button
    v-else
    type="button"
    aria-haspopup="dialog"
    class="cursor-pointer border-none bg-transparent p-0 text-primary"
    @click.stop="$emit('open')"
  >
    {{ label }}
  </button>
</template>
