<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useElementSize } from '@vueuse/core';
import { $t } from '@/locales';
import { useRoute } from 'vue-router';
import { PageTab } from '@marvel/materials';
import { useAppStore } from '@/store/modules/app';
import { useAppTheme } from '@/hooks/common/theme';
import { useThemeStore } from '@/store/modules/theme';
import { useTabStore } from '@/store/modules/tab';
import BetterScroll from '@/components/custom/better-scroll.vue';
import ContextMenu from './context-menu.vue';

defineOptions({
  name: 'GlobalTab'
});

const route = useRoute();
const appStore = useAppStore();
const themeStore = useThemeStore();
const { isDark } = useAppTheme();
const tabStore = useTabStore();

const bsWrapper = ref<HTMLElement>();
const bsScroll = ref<InstanceType<typeof BetterScroll>>();
const tabRef = ref<HTMLElement>();

const tabArea = ref<HTMLElement>();
const { width: areaWidth } = useElementSize(tabArea);
const { width: stripWidth } = useElementSize(tabRef, undefined, { box: 'border-box' });
const overflow = computed(() => areaWidth.value > 0 && stripWidth.value > areaWidth.value + 1);
const atStart = ref(true);
const atEnd = ref(true);

function updateEdges() {
  const scroll = bsScroll.value?.instance;
  if (!scroll) return;
  atStart.value = scroll.x >= -1;
  atEnd.value = scroll.x <= scroll.maxScrollX + 1;
}

function scrollTabs(direction: -1 | 1) {
  const scroll = bsScroll.value?.instance;
  const width = bsWrapper.value?.clientWidth;
  if (!scroll || !width) return;
  const target = scroll.x - direction * width * 0.75;
  scroll.scrollTo(Math.max(scroll.maxScrollX, Math.min(0, target)), 0, 180);
}

const TAB_DATA_ID = 'data-tab-id';
const MIDDLE_MOUSE_BUTTON = 1;

function revealActiveTab() {
  const scroll = bsScroll.value?.instance;
  const strip = tabRef.value;
  const width = bsWrapper.value?.clientWidth;
  if (!scroll || !strip || !width) return;
  updateEdges();
  const active = Array.from(strip.children).find(el => el.getAttribute(TAB_DATA_ID) === tabStore.activeTabId);
  if (!active) return;

  // 使用内容坐标，避开侧栏过渡和滚动动画中的临时偏移。
  const rect = active.getBoundingClientRect();
  const start = rect.left - strip.getBoundingClientRect().left;
  const left = start + scroll.x;
  if (left >= 0 && left + rect.width <= width) return;
  const target = (width - rect.width) / 2 - start;
  scroll.scrollTo(Math.max(scroll.maxScrollX, Math.min(0, target)), 0);
  updateEdges();
}

function getContextMenuDisabledKeys(tabId: string) {
  const disabledKeys: App.Global.DropdownKey[] = [];

  if (tabStore.isTabRetain(tabId)) {
    const homeDisable: App.Global.DropdownKey[] = ['closeCurrent', 'closeLeft'];
    disabledKeys.push(...homeDisable);
  }

  return disabledKeys;
}

function handleCloseTab(tab: App.Global.Tab) {
  tabStore.removeTab(tab.id);
}

function handleMousedown(e: MouseEvent, tab: App.Global.Tab) {
  const isMiddleClick = e.button === MIDDLE_MOUSE_BUTTON;
  if (!isMiddleClick || !themeStore.tab.closeTabByMiddleClick) {
    return;
  }

  if (tabStore.isTabRetain(tab.id)) {
    return;
  }

  e.preventDefault();
  handleCloseTab(tab);
}

async function refresh() {
  appStore.reloadPage(500);
}

interface DropdownConfig {
  visible: boolean;
  x: number;
  y: number;
  tabId: string;
}

const dropdown: DropdownConfig = reactive({
  visible: false,
  x: 0,
  y: 0,
  tabId: ''
});

function setDropdown(config: Partial<DropdownConfig>) {
  Object.assign(dropdown, config);
}

/**
 * 右键菜单定位交给 VMenu 的 target 坐标点，这里只记录位置与被操作的页签。
 * 键盘触发 contextmenu 时 clientX/clientY 为 0，回落到页签自身位置。
 */
function handleContextMenu(e: MouseEvent, tabId: string) {
  e.preventDefault();

  const rect = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect();
  const hasPoint = Boolean(e.clientX || e.clientY);

  const next: Partial<DropdownConfig> = {
    tabId,
    x: hasPoint ? e.clientX : (rect?.left ?? 0) + 4,
    y: hasPoint ? e.clientY : (rect?.bottom ?? 0) + 4
  };

  // 菜单已经打开时再次右键：VMenu 的 outside 处理会先把它关掉，
  // 所以在事件派发结束后再按新坐标重新打开，表现为「菜单跟着鼠标走」。
  if (dropdown.visible) {
    setDropdown({ visible: false });
    setTimeout(() => setDropdown({ ...next, visible: true }), 0);
    return;
  }

  setDropdown({ ...next, visible: true });
}

function init() {
  tabStore.initTabStore(route);
}

function removeFocus() {
  (document.activeElement as HTMLElement)?.blur();
}

// watch
watch(
  () => route.fullPath,
  () => {
    tabStore.addTab(route);
  }
);
watch(() => tabStore.activeTabId, revealActiveTab, { flush: 'post' });

// init
init();
</script>

<template>
  <div class="bg-surface h-full w-full flex-y-center px-4">
    <div ref="tabArea" class="h-full flex-y-center flex-1-hidden">
      <ButtonIcon
        v-if="overflow"
        size="28"
        icon="mdi-chevron-left"
        :tooltip-content="$t('common.scrollTabsLeft')"
        :disabled="atStart"
        @click="scrollTabs(-1)"
      />
      <div ref="bsWrapper" class="tab-viewport h-full flex-1-hidden">
        <BetterScroll
          ref="bsScroll"
          :options="{ scrollX: true, scrollY: false, click: true, disableMouse: false }"
          @refresh="revealActiveTab"
          @scroll-end="updateEdges"
          @click="removeFocus"
        >
          <div
            ref="tabRef"
            class="h-full flex w-max"
            :class="[
              themeStore.tab.mode === 'chrome'
                ? 'items-end pr-18px'
                : themeStore.tab.mode === 'slider'
                  ? 'items-end'
                  : 'items-center gap-2'
            ]"
          >
            <PageTab
              v-for="tab in tabStore.tabs"
              :key="tab.id"
              class="page-tab"
              :aria-current="tab.id === tabStore.activeTabId ? 'page' : undefined"
              :[TAB_DATA_ID]="tab.id"
              :mode="themeStore.tab.mode"
              :dark-mode="isDark"
              :active="tab.id === tabStore.activeTabId"
              :closable="false"
              active-color="rgb(var(--v-theme-primary))"
              @click="tabStore.switchRouteByTab(tab)"
              @mousedown="handleMousedown($event, tab)"
              @contextmenu="handleContextMenu($event, tab.id)"
            >
              <template #prefix>
                <SvgIcon :icon="tab.icon" :local-icon="tab.localIcon" class="inline-block align-text-top text-16px" />
              </template>
              <div class="tab-label ellipsis-text text-body-medium" :title="tab.label">{{ tab.label }}</div>
              <template #suffix>
                <button
                  v-if="!tabStore.isTabRetain(tab.id)"
                  type="button"
                  class="tab-close"
                  :aria-label="$t('common.close') + ' ' + tab.label"
                  @click.stop="handleCloseTab(tab)"
                >
                  <VIcon icon="mdi-close" size="14" />
                </button>
              </template>
            </PageTab>
          </div>
        </BetterScroll>
      </div>
      <ButtonIcon
        v-if="overflow"
        size="28"
        icon="mdi-chevron-right"
        :tooltip-content="$t('common.scrollTabsRight')"
        :disabled="atEnd"
        @click="scrollTabs(1)"
      />
    </div>
    <ReloadButton :loading="!appStore.reloadFlag" icon @click="refresh" />
    <FullScreen content-only :full="appStore.fullContent" @click="appStore.toggleFullContent" />
  </div>
  <ContextMenu
    v-model:visible="dropdown.visible"
    :tab-id="dropdown.tabId"
    :disabled-keys="getContextMenuDisabledKeys(dropdown.tabId)"
    :x="dropdown.x"
    :y="dropdown.y"
  />
</template>

<style scoped>
.tab-viewport {
  container-type: inline-size;
}
.page-tab[aria-current] .tab-label {
  font-weight: 600;
}
.tab-close {
  display: inline-grid;
  place-items: center;
  cursor: pointer;
  border: 0;
  background: transparent;
  color: inherit;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  padding: 0;
}
.tab-close:hover,
.tab-close:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.1);
}
@media (hover: hover) and (pointer: fine) {
  .page-tab:not([aria-current], :hover, :focus-within) .tab-close {
    opacity: 0;
    pointer-events: none;
  }
}
.tab-label {
  max-width: clamp(4em, 100cqi - 112px, 240px);
}
</style>
