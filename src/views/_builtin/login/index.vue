<script setup lang="ts">
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import PwdLogin from './modules/pwd-login.vue';

const appStore = useAppStore();
const themeStore = useThemeStore();
</script>

<template>
  <div class="login-page relative size-full flex-center overflow-hidden">
    <WaveBg />
    <VCard flat class="relative z-4 w-auto p-4">
      <div class="w-400px lt-sm:w-300px">
        <header class="flex items-center justify-between gap-3">
          <SystemLogo class="size-64px shrink-0 lt-sm:size-40px" />
          <h3 class="min-w-0 truncate text-24px text-primary font-500 lt-sm:text-18px">
            {{ $t('system.title') }}
          </h3>
          <div class="flex shrink-0 items-center gap-1">
            <ThemeSchemaSwitch :show-tooltip="false" class="text-20px lt-sm:text-18px" />
            <LangSwitch
              v-if="themeStore.header.multilingual.visible && !appStore.isMobile"
              :lang="appStore.locale"
              :lang-options="appStore.localeOptions"
              :show-tooltip="false"
              @change-lang="appStore.changeLocale"
            />
          </div>
        </header>
        <main class="pt-4">
          <h3 class="text-16px opacity-100 font-medium">{{ $t('page.login.pwdLogin.title') }}</h3>
          <div class="pt-4">
            <Transition :name="themeStore.page.animateMode" mode="out-in" appear>
              <PwdLogin />
            </Transition>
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
