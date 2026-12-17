<script setup lang="ts">
import { computed } from 'vue';
import { useDict } from '@/store/modules/dict';

const props = defineProps<{ type: string; fallback?: Record<string, string>; searchable?: boolean }>();
const model = defineModel<string | string[] | null>();
const { items } = useDict(() => props.type);
const options = computed(() =>
  items.value.length ? items.value : Object.entries(props.fallback ?? {}).map(([value, title]) => ({ value, title }))
);
</script>

<template>
  <VAutocomplete v-if="searchable" v-model="model" :items="options" />
  <VSelect v-else v-model="model" :items="options" />
</template>
