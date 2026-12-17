<script setup lang="ts">
import { useDict } from '@/store/modules/dict';
const props = defineProps<{ type: string }>();
const model = defineModel<string | null>();
const { items } = useDict(() => props.type);
</script>

<template>
  <VRadioGroup v-model="model" inline>
    <VRadio v-for="item in items" :key="item.value" :value="item.value" :label="item.title" />
  </VRadioGroup>
</template>
