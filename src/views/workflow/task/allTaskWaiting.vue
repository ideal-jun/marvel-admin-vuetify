<script setup lang="ts">
import { $t } from '@/locales/core';
import WorkList from '../modules/work-list.vue';
</script>

<template>
  <WorkList source="all" :title="$t('page.workflow.monitor')" />
</template>
