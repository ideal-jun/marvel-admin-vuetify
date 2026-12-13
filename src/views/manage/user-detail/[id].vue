<script setup lang="ts">
import LookForward from '@/components/custom/look-forward.vue';

defineOptions({ name: 'ManageUserDetail' });

interface Props {
  id: string;
}

defineProps<Props>();
</script>

<template>
  <LookForward />
</template>

<style scoped></style>
