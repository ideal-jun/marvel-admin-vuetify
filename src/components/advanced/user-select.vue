<script setup lang="ts">
defineProps<{ items: { userId: string; nickName: string; userName?: string }[] }>();
const model = defineModel<string | null>();
</script>

<template>
  <VAutocomplete
    v-model="model"
    :items="items"
    :item-title="user => user.nickName || user.userName"
    item-value="userId"
  />
</template>
