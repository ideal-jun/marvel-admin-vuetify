<script setup lang="ts">
import { computed } from 'vue';
import { getPaletteColorByNumber, mixColor } from '@marvel/color';
import { useAppTheme } from '@/hooks/common/theme';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import PwdLogin from './modules/pwd-login.vue';

const appStore = useAppStore();
const themeStore = useThemeStore();
const { isDark } = useAppTheme();

const darkBackground = computed(() => {
  if (!isDark.value) return undefined;
  const { primary } = themeStore.themeColors;
  const wave = getPaletteColorByNumber(primary, 600);
  return {
    backgroundColor: mixColor('#ffffff', primary, 0.5),
    '--wave-dark': wave,
    '--wave-light': getPaletteColorByNumber(wave, 200)
  };
});
</script>

<template>
  <div class="login-page relative size-full flex-center overflow-hidden" :style="darkBackground">
    <WaveBg />
    <VCard flat class="relative z-4 w-auto p-6">
      <div class="w-360px lt-sm:w-300px">
        <header class="flex items-center justify-between gap-3">
          <SystemLogo class="size-64px shrink-0 lt-sm:size-40px" />
          <h3 class="min-w-0 truncate text-24px text-primary font-500 lt-sm:text-18px">
            {{ $t('system.title') }}
          </h3>
          <div class="flex-col shrink-0 items-center">
            <ThemeSchemaSwitch :show-tooltip="false" class="text-20px lt-sm:text-18px" />
            <LangSwitch
              v-if="themeStore.header.multilingual.visible"
              :lang="appStore.locale"
              :lang-options="appStore.localeOptions"
              :show-tooltip="false"
              @change-lang="appStore.changeLocale"
            />
          </div>
        </header>
        <main class="pt-4">
          <h3 class="text-section-title opacity-100 font-medium m-0">{{ $t('page.login.pwdLogin.title') }}</h3>
          <div class="pt-4">
            <PwdLogin />
          </div>
        </main>
      </div>
    </VCard>
  </div>
</template>

<style scoped>
.login-page {
  background-color: color-mix(in srgb, rgb(var(--v-theme-primary)) 20%, rgb(var(--v-theme-background)));
}
</style>
