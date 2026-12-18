<script setup lang="ts">
import { $t } from '@/locales/core';
import WorkList from '../modules/work-list.vue';
</script>

<template>
  <WorkList source="waiting" :title="$t('page.workflow.waiting')" />
</template>
