<script setup lang="ts">
import { $t } from '@/locales';

defineOptions({
  name: 'ReloadButton'
});

interface Props {
  loading?: boolean;
  icon?: boolean;
  size?: string | number;
}

withDefaults(defineProps<Props>(), {
  loading: false,
  icon: false,
  size: 'small'
});
</script>

<template>
  <VBtn
    v-tooltip="{
      text: $t('icon.reload'),
      location: 'bottom'
    }"
    :icon="icon"
    :aria-label="icon ? $t('icon.reload') : undefined"
    :aria-busy="loading"
    :size="size"
    variant="text"
  >
    <template #default>
      <template v-if="icon">
        <SvgIcon icon="mdi-reload" :class="{ 'animate-spin animate-duration-750': loading }" />
      </template>
      <template v-else>{{ $t('common.refresh') }}</template>
    </template>
    <template v-if="!icon" #append>
      <SvgIcon icon="mdi-reload" :class="{ 'animate-spin animate-duration-750': loading }" />
    </template>
  </VBtn>
</template>

<style scoped></style>
