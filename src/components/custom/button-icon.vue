<script setup lang="ts">
import { computed } from 'vue';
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
  /** 保留以兼容既有调用；Vuetify 的 tooltip 没有 z-index 选项 */
  zIndex?: number;
}

const props = withDefaults(defineProps<Props>(), {
  class: '',
  icon: '',
  tooltipContent: '',
  tooltipPlacement: 'bottom',
  zIndex: 98
});

const DEFAULT_CLASS = 'h-[36px] min-w-0 text-icon';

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
  <VTooltip :location="location" :disabled="!tooltipContent">
    <template #activator="{ props: activatorProps }">
      <VBtn v-bind="{ ...activatorProps, ...$attrs }" variant="text" :class="twMerge(DEFAULT_CLASS, props.class)">
        <div class="flex-center gap-8px">
          <slot>
            <SvgIcon :icon="icon" />
          </slot>
        </div>
      </VBtn>
    </template>
    <span>{{ tooltipContent }}</span>
  </VTooltip>
</template>

<style scoped></style>
