<script setup lang="ts">
import { $t } from '@/locales';

defineOptions({
  name: 'GlobalLogo'
});
</script>

<template>
  <VList>
    <VListItem>
      <template #prepend>
        <SystemLogo class="size-32px" />
      </template>
      <VListItemTitle class="title">
        <RouterLink to="/" class="w-full flex-center nowrap-hidden">
          <h2 class="text-16px text-primary font-bold transition duration-300 ease-in-out">
            {{ $t('system.title') }}
          </h2>
        </RouterLink>
      </VListItemTitle>
    </VListItem>
  </VList>
</template>

<style scoped></style>
