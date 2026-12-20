<script setup lang="ts">
import { computed, mergeProps } from 'vue';
import { twMerge } from 'tailwind-merge';

defineOptions({
  name: 'ButtonIcon',
  inheritAttrs: false
});

/** Vuetify 的浮层定位用空格分隔，例如 `bottom start` */
type TooltipPlacement = 'top' | 'bottom' | 'start' | 'end' | 'top-start' | 'bottom-start' | 'left' | 'right';

interface Props {
  /** Button class */
  class?: string;
  /** MDI icon name, e.g. mdi-magnify */
  icon?: string;
  /** Tooltip content */
  tooltipContent?: string;
  /** Tooltip placement */
  tooltipPlacement?: TooltipPlacement;
  /** 提示层的层级，未指定时沿用 Vuetify 默认值 */
  zIndex?: number;
}

const props = withDefaults(defineProps<Props>(), {
  class: '',
  icon: '',
  tooltipContent: '',
  tooltipPlacement: 'bottom',
  zIndex: undefined
});

const DEFAULT_CLASS = '';

/** 把带连字符的写法映射到 Vuetify 的 Anchor 字面量，保证类型可收窄 */
const LOCATIONS = {
  top: 'top',
  bottom: 'bottom',
  start: 'start',
  end: 'end',
  'top-start': 'top start',
  'bottom-start': 'bottom start',
  left: 'start',
  right: 'end'
} as const;

const location = computed(() => LOCATIONS[props.tooltipPlacement]);
</script>

<template>
  <VTooltip :location="location" :z-index="props.zIndex" :disabled="!tooltipContent">
    <template #activator="{ props: activatorProps }">
      <VIconBtn
        v-bind="
          mergeProps(
            activatorProps,
            { 'aria-label': tooltipContent || undefined, 'aria-describedby': undefined },
            $attrs
          )
        "
        :icon="icon"
        icon-size="20"
        variant="text"
        rounded="lg"
        :class="twMerge(DEFAULT_CLASS, props.class)"
      ></VIconBtn>
    </template>
    <span>{{ tooltipContent }}</span>
  </VTooltip>
</template>

<style scoped></style>
