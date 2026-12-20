<script setup lang="ts">
import { computed } from 'vue';
import { useAppTheme } from '@/hooks/common/theme';
import { themeSchemeIcons } from '@/constants/app';
import { $t } from '@/locales';

type TooltipPlacement = 'top' | 'bottom' | 'start' | 'end' | 'bottom-start' | 'top-start';

defineOptions({ name: 'ThemeSchemaSwitch' });

interface Props {
  /** Show tooltip */
  showTooltip?: boolean;
  /** Tooltip placement */
  tooltipPlacement?: TooltipPlacement;
}

const props = withDefaults(defineProps<Props>(), {
  showTooltip: true,
  tooltipPlacement: 'bottom'
});

const { themeScheme, toggleTheme } = useAppTheme();

const tooltipContent = computed(() => {
  if (!props.showTooltip) return '';

  return $t('icon.themeSchema');
});
</script>

<template>
  <ButtonIcon
    :icon="themeSchemeIcons[themeScheme]"
    :aria-label="$t('icon.themeSchema')"
    :aria-description="$t(`theme.appearance.themeSchema.${themeScheme}`)"
    :tooltip-content="tooltipContent"
    :tooltip-placement="tooltipPlacement"
    @click="toggleTheme"
  />
</template>

<style scoped></style>
