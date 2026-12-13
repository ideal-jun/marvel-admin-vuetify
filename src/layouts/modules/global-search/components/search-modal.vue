<script setup lang="ts">
import { computed } from 'vue';
import type { VNode } from 'vue';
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

/** 菜单图标是 VNode 工厂，按路由地址回查；palette 的条目类型是联合类型，这里用守卫取值 */
const iconMap = computed(() => {
  const map = new Map<string, () => VNode>();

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
    input-icon="ph:magnifying-glass"
    hotkey="ctrl+k/cmd+k"
    density="compact"
    @click:item="handleSelect($event)"
  >
    <template #item.prepend="{ item }">
      <component :is="getIcon(item)" v-if="getIcon(item)" class="text-icon text-medium-emphasis" />
    </template>

    <template #input.append-inner>
      <VKbd size="small" class="ml-2">Esc</VKbd>
    </template>
  </VCommandPalette>
</template>

<style scoped></style>
