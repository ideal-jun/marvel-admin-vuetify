<script setup lang="ts">
import type { RouteKey } from '@elegant-router/types';

defineOptions({
  name: 'MenuList'
});

type MenuMode =
  /** 内联展开：竖排侧栏的展开态 */
  | 'inline'
  /** 浮层：rail 折叠态，一级项点开后在浮层里展示整棵子树 */
  | 'flyout'
  /** 平铺：浮层内部使用，把子树摊平并缩进 */
  | 'flat';

interface Props {
  menus: App.Global.Menu[];
  mode?: MenuMode;
}

const props = withDefaults(defineProps<Props>(), {
  mode: 'inline'
});

interface Emits {
  (e: 'select', routeKey: RouteKey): void;
}

const emit = defineEmits<Emits>();

interface FlatNode {
  menu: App.Global.Menu;
  depth: number;
}

/**
 * 把子树摊平
 *
 * spike 结论：在浮层里再嵌一层 VListGroup，首次点击只会折叠而不会选中，
 * 所以浮层内部一律平铺，用缩进表达层级。
 */
function flatten(menus: App.Global.Menu[], depth = 0, result: FlatNode[] = []) {
  for (const menu of menus) {
    result.push({ menu, depth });

    if (menu.children?.length) flatten(menu.children, depth + 1, result);
  }

  return result;
}

function handleSelect(routeKey: RouteKey) {
  emit('select', routeKey);
}
</script>

<template>
  <!-- 平铺模式：只渲染当前这一层子树 -->
  <template v-if="mode === 'flat'">
    <VListItem
      v-for="node in flatten(menus)"
      :key="node.menu.key"
      :title="node.menu.label"
      :style="{ paddingInlineStart: `${12 + node.depth * 16}px` }"
      @click="handleSelect(node.menu.routeKey)"
    >
      <template v-if="node.menu.icon" #prepend>
        <component :is="node.menu.icon" />
      </template>
    </VListItem>
  </template>

  <template v-else>
    <template v-for="menu in menus" :key="menu.key">
      <!-- rail 折叠态：含子级的一级项用浮层承载 -->
      <VMenu
        v-if="menu.children?.length && mode === 'flyout'"
        location="end top"
        :offset="8"
        :open-on-hover="false"
        open-on-click
        close-on-content-click
      >
        <template #activator="{ props: activatorProps }">
          <VListItem v-bind="activatorProps" :title="menu.label">
            <template v-if="menu.icon" #prepend>
              <component :is="menu.icon" />
            </template>
          </VListItem>
        </template>
        <VList density="compact" nav class="py-1">
          <MenuList :menus="menu.children" mode="flat" @select="handleSelect" />
        </VList>
      </VMenu>

      <!-- 展开态：内联递归展开 -->
      <VListGroup v-else-if="menu.children?.length" :value="menu.key">
        <template #activator="{ props: activatorProps }">
          <VListItem v-bind="activatorProps" :title="menu.label">
            <template v-if="menu.icon" #prepend>
              <component :is="menu.icon" />
            </template>
          </VListItem>
        </template>
        <MenuList :menus="menu.children" mode="inline" @select="handleSelect" />
      </VListGroup>

      <VListItem v-else :key="menu.key" :value="menu.routeKey" :title="menu.label" @click="handleSelect(menu.routeKey)">
        <template v-if="menu.icon" #prepend>
          <component :is="menu.icon" />
        </template>
      </VListItem>
    </template>
  </template>
</template>

<style scoped></style>
