<script setup lang="ts">
import { $t } from '@/locales';
import { computed } from 'vue';

defineOptions({
  name: 'FullScreen'
});

interface Props {
  full?: boolean;
  contentOnly?: boolean;
}

const props = defineProps<Props>();
const label = computed(() => {
  if (props.contentOnly) return props.full ? $t('icon.exitContentFullscreen') : $t('icon.contentFullscreen');
  return props.full ? $t('icon.exitBrowserFullscreen') : $t('icon.browserFullscreen');
});
</script>

<template>
  <ButtonIcon :tooltip-content="label" :icon="full ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"></ButtonIcon>
</template>

<style scoped></style>
