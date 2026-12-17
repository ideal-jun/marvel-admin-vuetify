<script setup lang="ts">
import { computed } from 'vue';
import { useDict } from '@/store/modules/dict';

const props = defineProps<{ type: string; value?: string | number | null; plain?: boolean; fallback?: string }>();
const { items } = useDict(() => props.type);
const item = computed(() => items.value.find(option => option.value === String(props.value)));
const label = computed(() => item.value?.title ?? props.fallback ?? props.value ?? '—');
</script>

<template>
  <span v-if="plain || !item" :title="String(label)">{{ label }}</span>
  <VChip v-else :color="item.color" size="small" variant="tonal">{{ label }}</VChip>
</template>
