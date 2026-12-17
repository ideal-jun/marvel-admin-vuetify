<script setup lang="ts">
import { computed } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import { useRouteStore } from '@/store/modules/route';
import { useTabStore } from '@/store/modules/tab';

defineOptions({
  name: 'GlobalContent'
});

withDefaults(defineProps<{ showPadding?: boolean }>(), { showPadding: true });

const appStore = useAppStore();
const themeStore = useThemeStore();
const routeStore = useRouteStore();
const tabStore = useTabStore();

const transitionName = computed(() => (themeStore.page.animate ? themeStore.page.animateMode : ''));

/** 页面由文档滚动承担，切页后回到顶部 */
function resetScroll() {
  window.scrollTo({ left: 0, top: 0 });

  // 内容区由 VContainer 内部滚动（VMain 高度固定，避免页面撑高整页）
  document.querySelector('.v-main .v-container')?.scrollTo({ left: 0, top: 0 });
  document.querySelector('.v-main')?.scrollTo({ left: 0, top: 0 });
}
</script>

<template>
  <VContainer
    fluid
    :class="{ 'no-padding': !showPadding }"
    class="flex flex-col grow min-h-0 overflow-x-hidden overflow-y-auto"
  >
    <RouterView v-slot="{ Component, route }">
      <Transition :name="transitionName" mode="out-in" @after-leave="resetScroll">
        <KeepAlive :include="routeStore.cacheRoutes" :exclude="routeStore.excludeCacheRoutes">
          <component
            :is="Component"
            v-if="appStore.reloadFlag"
            :key="tabStore.getTabIdByRoute(route)"
            class="transition-300"
          />
        </KeepAlive>
      </Transition>
    </RouterView>
  </VContainer>
</template>

<style scoped>
.no-padding {
  padding: 0;
}
</style>
