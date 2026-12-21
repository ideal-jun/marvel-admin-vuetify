<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useRouteStore } from '@/store/modules/route';
import { $t } from '@/locales';

defineOptions({ name: 'SearchModal' });

const router = useRouter();
const routeStore = useRouteStore();

const keyword = ref('');
const composing = ref(false);
const searchReady = ref(false);

// 输入框即时回显，选词结束并停止输入后才把菜单交给 Vuetify 筛选。
watch([keyword, composing], ([value, isComposing], _, onCleanup) => {
  searchReady.value = false;
  if (isComposing || !value.trim()) return;

  const timer = setTimeout(() => {
    searchReady.value = true;
  }, 300);
  onCleanup(() => clearTimeout(timer));
});

const contentProps = {
  onCompositionstart() {
    composing.value = true;
  },
  onCompositionend() {
    composing.value = false;
  },
  onKeydownCapture(event: KeyboardEvent) {
    // 输入法使用方向键和回车选词时，不触发搜索结果导航。
    if (event.isComposing || composing.value) event.stopPropagation();
  }
};

function resetSearch() {
  keyword.value = '';
  composing.value = false;
}

/**
 * VCommandPalette 自带过滤（默认按 title / subtitle 匹配）与键盘导航，
 * 这里只把菜单树拍平成条目：title 用于展示与搜索，subtitle 同时作为路由地址。
 */
const items = computed(() =>
  routeStore.searchMenus.map(menu => ({
    title: menu.i18nKey ? $t(menu.i18nKey) : menu.label,
    subtitle: menu.routePath
  }))
);

/** 菜单图标按路由地址回查；palette 条目是联合类型，用守卫取值 */
const iconMap = computed(() => {
  const map = new Map<string, string>();

  routeStore.searchMenus.forEach(menu => {
    if (menu.icon) map.set(menu.routePath, menu.icon);
  });

  return map;
});

function getSubtitle(item: unknown): string | undefined {
  return item && typeof item === 'object' && 'subtitle' in item ? (item as { subtitle?: string }).subtitle : undefined;
}

function getIcon(item: unknown) {
  const subtitle = getSubtitle(item);

  return subtitle ? iconMap.value.get(subtitle) : undefined;
}

function hasIcon(item: unknown) {
  return Boolean(getIcon(item));
}

function handleSelect(item: unknown) {
  const routePath = getSubtitle(item);

  if (!routePath) return;

  router.push(routePath);
}
</script>

<template>
  <VCommandPalette
    v-model:search="keyword"
    :items="searchReady ? items : []"
    :content-props="contentProps"
    :placeholder="$t('common.keywordSearch')"
    input-icon="mdi-magnify"
    hotkey="ctrl+k"
    density="compact"
    :max-width="500"
    offset-top="10vh"
    :list-props="{
      class: 'search-results',
      nav: true,
      prependGap: 12
    }"
    @update:model-value="resetSearch"
    @click:item="handleSelect($event)"
  >
    <template #activator="{ props }">
      <VBtn
        v-tooltip="{
          text: $t('common.search'),
          location: 'bottom'
        }"
        v-bind="props"
        class="global-search-trigger"
        :aria-label="$t('common.search')"
        prepend-icon="mdi-magnify"
      >
        {{ $t('common.search') }}
        <template #append>
          <VHotkey keys="ctrl+k" platform="auto" variant="outlined" display-mode="icon"></VHotkey>
        </template>
      </VBtn>
    </template>
    <template #item.prepend="{ item }">
      <VIcon v-if="hasIcon(item)" :icon="getIcon(item)" />
      <VIcon v-else icon="mdi-file-outline" />
    </template>
    <template #item.append>
      <VIcon icon="$enter" />
    </template>
    <template #append>
      <VDivider />
      <div class="flex gap-4 p-2 text-body-medium">
        <VHotkey keys="enter" display-mode="icon" :label="$t('common.confirm')" inline></VHotkey>
        <span>
          <VHotkey keys="arrowup" display-mode="icon" inline></VHotkey>
          <VHotkey keys="arrowdown" display-mode="icon" :label="$t('common.switch')" inline></VHotkey>
        </span>
        <VHotkey keys="esc" display-mode="icon" :label="$t('common.close')" inline></VHotkey>
      </div>
    </template>

    <template #no-data>
      <AppEmptyState
        class="py-6"
        :icon="searchReady ? 'mdi-note-remove-outline' : 'mdi-text-box-search-outline'"
        :text="searchReady ? $t('common.noData') : $t('common.searchHint')"
      />
    </template>
  </VCommandPalette>
</template>

<style lang="scss">
@container app-header (max-width: 880px) {
  .global-search-trigger.v-btn {
    min-width: 40px;
    padding-inline: 0;

    .v-btn__prepend {
      margin: 0;
    }
    .v-btn__content,
    .v-btn__append {
      display: none;
    }
  }
}

@layer vuetify-overrides {
  // 弹窗挂载到 overlay 容器，只匹配本搜索列表。
  .search-results .v-list-item {
    padding: 8px 12px;
    border-radius: inherit;

    // 失焦时只淡出，避免过渡期间恢复 Vuetify 的默认描边。
    &::after {
      border: 1px solid rgb(var(--v-theme-primary));
      border-radius: inherit;
    }

    .v-list-item__overlay {
      background-color: rgb(var(--v-theme-primary));
      opacity: 0;
    }

    .v-list-item__append .v-icon {
      opacity: 0;
    }

    &:hover .v-list-item__overlay {
      opacity: 0.06;
    }

    &:is(:hover, :focus-visible, .v-list-item--focus-visible) .v-icon {
      color: rgb(var(--v-theme-primary));
      opacity: 1;
    }

    &:is(:focus-visible, .v-list-item--focus-visible) {
      .v-list-item__overlay {
        opacity: 0.14;
      }

      &::after {
        opacity: 0.35;
      }

      .v-list-item-title {
        color: color-mix(in srgb, rgb(var(--v-theme-primary)) 75%, rgb(var(--v-theme-on-surface)));
        font-weight: 600;
      }
    }

    @media (prefers-reduced-motion: no-preference) {
      .v-list-item__overlay,
      .v-list-item-title,
      .v-icon {
        transition:
          color 150ms ease,
          opacity 150ms ease;
      }

      &::after {
        transition: opacity 150ms ease;
      }
    }
  }
}
</style>
