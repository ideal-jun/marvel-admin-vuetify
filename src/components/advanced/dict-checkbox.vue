<script setup lang="ts">
import { useDict } from '@/store/modules/dict';
const props = defineProps<{ type: string; disabled?: boolean }>();
const model = defineModel<string[]>({ required: true });
const { items } = useDict(() => props.type);
</script>

<template>
  <div class="flex flex-wrap gap-2" role="group">
    <VCheckbox
      v-for="item in items"
      :key="item.value"
      v-model="model"
      :value="item.value"
      :label="item.title"
      :disabled="disabled"
    />
  </div>
</template>
