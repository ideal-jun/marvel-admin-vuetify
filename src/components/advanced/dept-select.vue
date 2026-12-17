<script setup lang="ts">
import { ref, watch } from 'vue';
import { fetchDepartments } from '@/service/api/system/department';

const props = defineProps<{ source: 'user' | 'post'; items?: Api.SystemManage.DepartmentNode[]; showPath?: boolean }>();
const options = ref<Api.SystemManage.DepartmentNode[]>([]);
watch(
  () => [props.source, props.items] as const,
  async ([source, items], _, onCleanup) => {
    if (items) return;
    let active = true;
    onCleanup(() => {
      active = false;
    });
    options.value = [];
    const { data, error } = await fetchDepartments(source);
    if (active && !error) options.value = data;
  },
  { immediate: true }
);
const model = defineModel<string | null>();
</script>

<template>
  <TreeSelect v-model="model" :items="items ?? options" :show-path="showPath" :indent="!showPath" />
</template>
