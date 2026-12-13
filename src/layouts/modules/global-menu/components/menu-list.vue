<script setup lang="ts">
import type { RouteKey } from '@elegant-router/types';

defineOptions({ name: 'MenuList' });

type MenuMode =
  /** 内联展开：竖排侧栏的展开态 */
  | 'inline'
  /** 浮层：rail 折叠态，一级项点开后展示整棵子树 */
  | 'flyout';

interface Props {
  menus: App.Global.Menu[];
  mode?: MenuMode;
  selected?: string;
  /** 侧栏 rail 折叠态：只保留图标 */
  rail?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  mode: 'inline',
  selected: '',
  rail: false
});

interface Emits {
  (e: 'select', routeKey: RouteKey): void;
}

const emit = defineEmits<Emits>();

/** 当前路由是否落在该菜单子树内（rail 态的父级高亮用） */
function hasSelected(menu: App.Global.Menu): boolean {
  if (menu.routeKey === props.selected) return true;

  return (menu.children ?? []).some(hasSelected);
}
</script>

<template>
  <template v-for="menu in menus" :key="menu.key">
    <!-- rail 折叠态：含子级的一级项用 VMenu 承载整棵子树 -->
    <VMenu
      v-if="menu.children?.length && mode === 'flyout'"
      location="end top"
      offset="8"
      open-on-hover
      close-on-content-click
    >
      <template #activator="{ props: activatorProps }">
        <VListItem v-bind="activatorProps" :active="hasSelected(menu)">
          <template v-if="menu.icon || menu.localIcon" #prepend>
            <SvgIcon :icon="menu.icon" :local-icon="menu.localIcon" class="text-icon" />
          </template>
        </VListItem>
      </template>

      <VList :selected="selected" nav density="compact">
        <MenuList :menus="menu.children" :selected="selected" @select="emit('select', $event)" />
      </VList>
    </VMenu>

    <!-- 展开态：Vuetify 原生的 VListGroup，缩进与展开箭头由组件处理 -->
    <VListGroup v-else-if="menu.children?.length" :value="menu.key">
      <template #activator="{ props: activatorProps }">
        <VListItem v-bind="activatorProps" :title="rail ? undefined : menu.label">
          <template v-if="menu.icon || menu.localIcon" #prepend>
            <SvgIcon :icon="menu.icon" :local-icon="menu.localIcon" class="text-icon" />
          </template>
        </VListItem>
      </template>

      <MenuList :menus="menu.children" :selected="selected" @select="emit('select', $event)" />
    </VListGroup>

    <VTooltip v-else :disabled="!rail" :text="menu.label" location="end">
      <template #activator="{ props: tooltipProps }">
        <VListItem
          v-bind="tooltipProps"
          :value="menu.routeKey"
          :active="menu.routeKey === selected"
          :title="rail ? undefined : menu.label"
          @click="emit('select', menu.routeKey)"
        >
          <template v-if="menu.icon || menu.localIcon" #prepend>
            <SvgIcon :icon="menu.icon" :local-icon="menu.localIcon" class="text-icon" />
          </template>
        </VListItem>
      </template>
    </VTooltip>
  </template>
</template>
