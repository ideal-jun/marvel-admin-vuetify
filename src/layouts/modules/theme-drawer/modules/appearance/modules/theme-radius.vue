<script setup lang="ts">
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'ThemeRadius'
});

const themeStore = useThemeStore();
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.appearance.themeRadius.title') }}</SettingSectionTitle>

  <SettingItem :label="$t('theme.appearance.themeRadius.title')">
    <VNumberInput
      v-model="themeStore.themeRadius"
      control-variant="stacked"
      :min="0"
      :max="16"
      :step="1"
      density="compact"
      hide-details
      max-width="140"
    />
  </SettingItem>
</template>
