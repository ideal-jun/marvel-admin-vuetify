<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useRouteStore } from '@/store/modules/route';
import { $t } from '@/locales';

defineOptions({ name: 'SearchModal' });

const visible = defineModel<boolean>('show', { required: true });

const router = useRouter();
const routeStore = useRouteStore();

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
  const map = new Map<string, { icon?: string; localIcon?: string }>();

  routeStore.searchMenus.forEach(menu => {
    if (menu.icon || menu.localIcon) {
      map.set(menu.routePath, { icon: menu.icon, localIcon: menu.localIcon });
    }
  });

  return map;
});

function getSubtitle(item: unknown): string | undefined {
  return item && typeof item === 'object' && 'subtitle' in item ? (item as { subtitle?: string }).subtitle : undefined;
}

function getMenuIcon(item: unknown) {
  const subtitle = getSubtitle(item);

  return subtitle ? iconMap.value.get(subtitle) : undefined;
}

function hasIcon(item: unknown) {
  const entry = getMenuIcon(item);

  return Boolean(entry?.icon || entry?.localIcon);
}

function getIcon(item: unknown) {
  return getMenuIcon(item)?.icon;
}

function getLocalIcon(item: unknown) {
  return getMenuIcon(item)?.localIcon;
}

function handleSelect(item: unknown) {
  const routePath = getSubtitle(item);

  if (!routePath) return;

  visible.value = false;
  router.push(routePath);
}
</script>

<template>
  <VCommandPalette
    v-model="visible"
    :items="items"
    :placeholder="$t('common.keywordSearch')"
    :no-data-text="$t('common.noData')"
    input-icon="mdi-magnify"
    hotkey="ctrl+k/cmd+k"
    density="compact"
    :max-width="560"
    offset-top="10vh"
    class="search-palette"
    @click:item="handleSelect($event)"
  >
    <template #item.prepend="{ item }">
      <div class="palette-icon">
        <SvgIcon v-if="hasIcon(item)" :icon="getIcon(item)" :local-icon="getLocalIcon(item)" />
        <SvgIcon v-else icon="mdi-file-outline" class="opacity-40" />
      </div>
    </template>

    <template #item.append>
      <SvgIcon icon="mdi-arrow-right" class="palette-open-hint" />
    </template>

    <template #append>
      <div class="palette-footer">
        <span class="palette-footer__item">
          <VKbd size="small">↵</VKbd>
          <span>{{ $t('common.confirm') }}</span>
        </span>
        <span class="palette-footer__item">
          <VKbd size="small">↑</VKbd>
          <VKbd size="small">↓</VKbd>
          <span>{{ $t('common.switch') }}</span>
        </span>
        <span class="palette-footer__item">
          <VKbd size="small">Esc</VKbd>
          <span>{{ $t('common.close') }}</span>
        </span>
      </div>
    </template>

    <template #no-data>
      <div class="palette-empty">
        <SvgIcon icon="mdi-file-search-outline" />
        <span>{{ $t('common.noData') }}</span>
      </div>
    </template>
  </VCommandPalette>
</template>

<style>
/* palette 的 DOM 由 Vuetify 内部组件渲染，且通过 Teleport 挂到 overlay 容器，
   scoped 选择器拿不到 data-v，所以这里用全局样式并以 .search-palette 前缀收窄作用域 */
.search-palette {
  overflow: hidden;
  border: 1px solid rgba(var(--v-border-color), 0.08);
  border-radius: 14px !important;
  background: rgb(var(--v-theme-surface));
  box-shadow:
    0 24px 64px -24px rgba(15, 23, 42, 0.45),
    0 8px 24px -12px rgba(15, 23, 42, 0.18) !important;
}

.search-palette .v-command-palette__input-container {
  padding: 12px 14px 10px;
}

.search-palette .v-command-palette__input-container .v-field {
  min-height: 44px;
  border-radius: 12px;
}

.search-palette .v-command-palette__input-container .v-field__input {
  font-size: 15px;
}

.search-palette .v-command-palette__input-container .v-icon {
  color: rgb(var(--primary-500-color));
}

.search-palette .v-command-palette__content {
  border-top: 1px solid rgba(var(--v-border-color), 0.08);
}

.search-palette .v-command-palette__list {
  max-height: 46vh;
  padding: 8px 0;
  overflow-y: auto;
  background: transparent;
  scrollbar-width: thin;
  scrollbar-color: rgba(var(--v-border-color), 0.3) transparent;
}

.search-palette .v-command-palette__list::-webkit-scrollbar {
  width: 6px;
}

.search-palette .v-command-palette__list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(var(--v-border-color), 0.25);
}

.search-palette .v-list-item {
  min-height: 56px;
  margin: 2px 6px;
  border-radius: 12px;
  padding-inline: 12px;
  transition: background-color 0.15s ease;
}

/* 图标块与标题之间留出结论性的呼吸位；Vuetify 默认只给图标元素 margin */
.search-palette .v-list-item__prepend {
  margin-inline-end: 12px;
}

.search-palette .v-list-item[aria-selected='true'] {
  background: rgb(var(--primary-500-color) / 10%);
}

.search-palette .v-list-item-title {
  font-size: 14px;
  font-weight: 500;
}

.search-palette .v-list-item-subtitle {
  font-size: 12px;
  opacity: 0.6;
}

.search-palette .v-list-item[aria-selected='true'] .v-list-item-title {
  color: rgb(var(--primary-600-color));
}

.search-palette .v-list-item[aria-selected='true'] .v-list-item-subtitle {
  color: rgb(var(--primary-600-color));
  opacity: 0.7;
}

.search-palette .palette-icon {
  display: flex;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  background: rgb(var(--primary-500-color) / 10%);
  color: rgb(var(--primary-600-color));
  font-size: 18px;
  transition: all 0.15s ease;
}

.search-palette .v-list-item[aria-selected='true'] .palette-icon {
  background: rgb(var(--primary-500-color));
  color: #fff;
}

.search-palette .palette-open-hint {
  font-size: 16px;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.search-palette .v-list-item:hover .palette-open-hint,
.search-palette .v-list-item[aria-selected='true'] .palette-open-hint {
  opacity: 0.5;
}

.search-palette .palette-footer {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 8px 14px 10px;
  border-top: 1px solid rgba(var(--v-border-color), 0.08);
  color: rgb(var(--v-theme-on-surface));
  font-size: 12px;
  opacity: 0.55;
}

.search-palette .palette-footer__item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.search-palette .palette-footer .v-kbd {
  border: 1px solid rgba(var(--v-border-color), 0.16);
  border-radius: 5px;
  background: transparent;
  padding: 1px 5px;
  font-size: 11px;
  box-shadow: none;
}

.search-palette .palette-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 18px 16px 20px;
  color: rgb(var(--v-theme-on-surface));
  opacity: 0.5;
}

.search-palette .palette-empty svg {
  font-size: 28px;
}

@media (max-width: 600px) {
  .search-palette .palette-footer {
    display: none;
  }

  .search-palette .v-command-palette__list {
    max-height: 60vh;
  }

  /* iOS 聚焦时输入框字号小于 16px 会触发页面缩放 */
  .search-palette .v-command-palette__input-container .v-field__input {
    font-size: 16px;
  }
}
</style>
