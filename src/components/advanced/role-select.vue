<script setup lang="ts">
defineProps<{ items: { roleId: string; roleName: string }[] }>();
const model = defineModel<string[]>();
</script>

<template>
  <VAutocomplete v-model="model" :items="items" item-title="roleName" item-value="roleId" multiple />
</template>
