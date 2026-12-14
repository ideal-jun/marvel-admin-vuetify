<script setup lang="ts">
import { $t } from '@/locales';

defineOptions({
  name: 'GlobalLogo'
});
</script>

<template>
  <VList density="compact">
    <VListItem>
      <template #prepend>
        <SystemLogo class="size-32px" />
      </template>
      <VListItemTitle>
        <RouterLink to="/" class="w-full flex-center nowrap-hidden">
          <span class="text-16px text-primary font-bold transition duration-300 ease-in-out">
            {{ $t('system.title') }}
          </span>
        </RouterLink>
      </VListItemTitle>
    </VListItem>
  </VList>
</template>

<style scoped></style>
