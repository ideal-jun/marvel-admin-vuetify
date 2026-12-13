<script lang="ts" setup>
import { computed, useSlots } from 'vue';

defineOptions({ name: 'IconTooltip' });

interface Props {
  icon?: string;
  localIcon?: string;
  desc?: string;
  placement?: 'top' | 'bottom' | 'start' | 'end' | 'top-start' | 'bottom-start';
}

const props = withDefaults(defineProps<Props>(), {
  icon: 'mdi-help-circle-outline',
  localIcon: '',
  desc: '',
  placement: 'top'
});

const slots = useSlots();
const hasCustomTrigger = computed(() => Boolean(slots.trigger));

if (!hasCustomTrigger.value && !props.icon && !props.localIcon) {
  throw new Error('icon or localIcon is required when no custom trigger slot is provided');
}

const LOCATIONS = {
  top: 'top',
  bottom: 'bottom',
  start: 'start',
  end: 'end',
  'top-start': 'top start',
  'bottom-start': 'bottom start'
} as const;

const location = computed(() => LOCATIONS[props.placement]);
</script>

<template>
  <VTooltip :location="location">
    <template #activator="{ props: activatorProps }">
      <div v-bind="activatorProps" class="inline-flex cursor-pointer">
        <slot name="trigger">
          <SvgIcon :icon="icon" :local-icon="localIcon" />
        </slot>
      </div>
    </template>
    <slot>
      <span>{{ desc }}</span>
    </slot>
  </VTooltip>
</template>
