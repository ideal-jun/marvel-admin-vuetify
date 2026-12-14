<script setup lang="ts">
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'GlobalSettings'
});

const themeStore = useThemeStore();
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.general.title') }}</SettingSectionTitle>

  <div class="flex-col-stretch gap-4">
    <SettingItem :label="$t('theme.general.multilingual.visible')">
      <VSwitch v-model="themeStore.header.multilingual.visible" hide-details />
    </SettingItem>

    <SettingItem :label="$t('theme.general.globalSearch.visible')">
      <VSwitch v-model="themeStore.header.globalSearch.visible" hide-details />
    </SettingItem>
  </div>
</template>

<style scoped></style>
