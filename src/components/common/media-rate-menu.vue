<script setup lang="ts">
import { $t } from '@/locales';

const rate = defineModel<number>({ required: true });
</script>

<template>
  <VMenu>
    <template #activator="{ props }">
      <VBtn
        v-bind="props"
        variant="text"
        size="small"
        :title="$t('common.playbackRate')"
        :aria-label="$t('common.playbackRate')"
      >
        {{ rate }}×
      </VBtn>
    </template>
    <VList density="compact">
      <VListItem
        v-for="value in [0.5, 0.75, 1, 1.25, 1.5, 2]"
        :key="value"
        :active="rate === value"
        :title="value + '×'"
        @click="rate = value"
      />
    </VList>
  </VMenu>
</template>
