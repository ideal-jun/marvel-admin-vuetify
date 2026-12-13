<script setup lang="ts">
import { $t } from '@/locales';

defineOptions({
  name: 'FullScreen'
});

interface Props {
  full?: boolean;
}

defineProps<Props>();
</script>

<template>
  <ButtonIcon :key="String(full)" :tooltip-content="full ? $t('icon.fullscreenExit') : $t('icon.fullscreen')">
    <SvgIcon v-if="full" icon="mdi-fullscreen-exit" />
    <SvgIcon v-else icon="mdi-fullscreen" />
  </ButtonIcon>
</template>

<style scoped></style>
