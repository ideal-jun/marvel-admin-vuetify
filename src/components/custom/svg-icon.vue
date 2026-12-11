<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { Icon } from '@iconify/vue';

defineOptions({ name: 'SvgIcon', inheritAttrs: false });

/**
 * Props
 *
 * - Support iconify and local svg icon
 * - If icon and localIcon are passed at the same time, localIcon will be rendered first
 */
interface Props {
  /** Iconify icon name */
  icon?: string;
  /** Local svg icon name */
  localIcon?: string;
}

const props = defineProps<Props>();

const attrs = useAttrs();

const bindAttrs = computed<{ class: string; style: string }>(() => ({
  class: (attrs.class as string) || '',
  style: (attrs.style as string) || ''
}));

const symbolId = computed(() => {
  const { VITE_ICON_LOCAL_PREFIX: prefix } = import.meta.env;

  const defaultLocalIcon = 'no-icon';

  const icon = props.localIcon || defaultLocalIcon;

  return `#${prefix}-${icon}`;
});

/** localIcon 优先；没有 iconify 图标时也回落到本地 svg（保证总有一个根元素） */
const renderLocalIcon = computed(() => !!props.localIcon || !props.icon);
</script>

<template>
  <!--
    必须是单根元素：本组件会被 Vuetify 的 VOverlay / VMenu 等包在 <Transition> 里
    （例如 VColorInput 的色块按钮），多根或空渲染都会触发
    "<Transition> 要求插槽内容具有单一的元素根节点" 警告。
  -->
  <svg v-if="renderLocalIcon" aria-hidden="true" width="1em" height="1em" v-bind="bindAttrs">
    <use :xlink:href="symbolId" fill="currentColor" />
  </svg>
  <Icon v-else :icon="icon as string" v-bind="bindAttrs" />
</template>

<style scoped></style>
