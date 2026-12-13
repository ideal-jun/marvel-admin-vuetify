<script setup lang="ts">
import { computed } from 'vue';

defineOptions({ name: 'SvgIcon', inheritAttrs: false });

/**
 * 图标组件（统一 MDI）
 *
 * - `icon`：MDI 类名，例如 `mdi-home`；旧的 `set:name` 写法会转成 `mdi-set-name`
 * - `localIcon`：`src/assets/svg-icon` 下的本地 svg（用于插画/异常页），优先于 icon
 */
interface Props {
  /** MDI icon name */
  icon?: string;
  /** Local svg icon name */
  localIcon?: string;
}

const props = defineProps<Props>();

const symbolId = computed(() => {
  const { VITE_ICON_LOCAL_PREFIX: prefix } = import.meta.env;

  return `#${prefix}-${props.localIcon || 'no-icon'}`;
});

const mdiClass = computed(() => {
  const icon = props.icon;

  if (!icon) return '';

  const name = icon.replace(':', '-');

  return name.startsWith('mdi-') ? name : `mdi-${name}`;
});

/** localIcon 优先；没有图标时也回落到本地 svg（保证总有一个根元素） */
const renderLocalIcon = computed(() => !!props.localIcon || !props.icon);
</script>

<template>
  <!--
    必须是单根元素：本组件会被 Vuetify 的 VOverlay / VMenu 等包在 <Transition> 里
    （例如 VColorInput 的色块按钮），多根或空渲染都会触发
    "<Transition> 要求插槽内容具有单一的元素根节点" 警告。
  -->
  <svg v-if="renderLocalIcon" aria-hidden="true" width="1em" height="1em" v-bind="$attrs">
    <use :xlink:href="symbolId" fill="currentColor" />
  </svg>
  <i v-else class="mdi" :class="mdiClass" aria-hidden="true" v-bind="$attrs" />
</template>

<style scoped></style>
