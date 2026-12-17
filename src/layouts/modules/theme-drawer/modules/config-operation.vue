<script setup lang="ts">
import { message } from '@/utils/ui';
import { onMounted, onUnmounted, ref } from 'vue';
import Clipboard from 'clipboard';
import { themeSettings } from '@/theme/settings';
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';

defineOptions({
  name: 'ConfigOperation'
});

const themeStore = useThemeStore();

const domRef = ref<HTMLElement | null>(null);

function initClipboard() {
  if (!domRef.value) return;

  const clipboard = new Clipboard(domRef.value, { text: getClipboardText });

  onUnmounted(() => clipboard.destroy());

  clipboard.on('success', () => {
    message.success($t('theme.configOperation.copySuccessMsg'));
  });
}

function getClipboardText() {
  const reg = /"\w+":/g;

  const json = themeStore.settingsJson;

  return json.replace(reg, match => match.replace(/"/g, ''));
}

function handleReset() {
  themeStore.applySettings(themeSettings);

  setTimeout(() => {
    message.success($t('theme.configOperation.resetSuccessMsg'));
  }, 50);
}

onMounted(() => {
  initClipboard();
});
</script>

<template>
  <div class="w-full flex justify-between">
    <VBtn color="error" variant="outlined" @click="handleReset">
      {{ $t('theme.configOperation.resetConfig') }}
    </VBtn>
    <div ref="domRef">
      <VBtn color="primary" variant="flat">{{ $t('theme.configOperation.copyConfig') }}</VBtn>
    </div>
  </div>
</template>

<style scoped></style>
