<script setup lang="ts">
import { useFullscreen } from '@vueuse/core';
import { $t } from '@/locales';
import { message } from '@/utils/ui';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import InboxButton from './inbox-button.vue';
import GlobalLogo from '../global-logo/index.vue';
import GlobalBreadcrumb from '../global-breadcrumb/index.vue';
import HorizontalMenu from '../global-menu/modules/horizontal-menu.vue';
import GlobalSearch from '../global-search/index.vue';
import ThemeButton from './components/theme-button.vue';
import UserAvatar from './components/user-avatar.vue';

defineOptions({
  name: 'GlobalHeader'
});

interface Props {
  /** Whether to show the logo */
  showLogo?: App.Global.HeaderProps['showLogo'];
  /** Whether to show the menu toggler */
  showMenuToggler?: App.Global.HeaderProps['showMenuToggler'];
  /** Whether to show the menu */
  showMenu?: App.Global.HeaderProps['showMenu'];
}

defineProps<Props>();

const appStore = useAppStore();
const themeStore = useThemeStore();
const { isFullscreen, isSupported, toggle } = useFullscreen();

async function toggleBrowserFullscreen() {
  try {
    await toggle();
  } catch {
    message.warning($t('icon.browserFullscreenFailed'));
  }
}
</script>

<template>
  <div class="global-header h-full w-full flex-y-center px-3">
    <GlobalLogo v-if="showLogo" class="h-full" :style="{ width: themeStore.sider.width + 'px' }" />
    <MenuToggler v-if="showMenuToggler" :collapsed="appStore.siderCollapse" @click="appStore.toggleSiderCollapse" />
    <div v-if="showMenu" class="h-full flex-y-center flex-1-hidden">
      <HorizontalMenu />
    </div>
    <div v-else class="breadcrumb-area h-full flex-y-center flex-1-hidden">
      <GlobalBreadcrumb v-if="!appStore.isMobile" class="ml-12px" />
    </div>
    <div class="h-full flex-y-center justify-end" :class="{ 'gap-2': !appStore.isMobile }">
      <GlobalSearch v-if="themeStore.header.globalSearch.visible" />
      <InboxButton />
      <FullScreen v-if="!appStore.isMobile && isSupported" :full="isFullscreen" @click="toggleBrowserFullscreen" />
      <LangSwitch
        v-if="themeStore.header.multilingual.visible && !appStore.isMobile"
        :lang="appStore.locale"
        :lang-options="appStore.localeOptions"
        @change-lang="appStore.changeLocale"
      />
      <ThemeSchemaSwitch />
      <ThemeButton />
      <UserAvatar />
    </div>
  </div>
</template>

<style scoped>
.global-header {
  container: app-header / inline-size;
}
.breadcrumb-area {
  container: breadcrumb-area / inline-size;
}
</style>
