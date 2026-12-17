<script setup lang="ts">
import LookForward from '@/components/custom/look-forward.vue';
import { usePageParams } from '@/hooks/common/navigation';

const params = usePageParams('system/user/detail', value => {
  if (typeof value.id !== 'string' || !value.id.trim()) return null;
  return { id: value.id };
});
</script>

<template>
  <LookForward v-if="params" />
  <ExceptionBase v-else type="404" />
</template>

<style scoped></style>
