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

  <div class="flex-col-stretch gap-3">
    <SettingItem :label="$t('theme.general.multilingual.visible')">
      <VSwitch v-model="themeStore.header.multilingual.visible" density="compact" hide-details color="primary" />
    </SettingItem>

    <SettingItem :label="$t('theme.general.globalSearch.visible')">
      <VSwitch v-model="themeStore.header.globalSearch.visible" density="compact" hide-details color="primary" />
    </SettingItem>
  </div>
</template>

<style scoped></style>
