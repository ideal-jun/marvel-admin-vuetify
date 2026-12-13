<script setup lang="ts">
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'ThemeColor'
});

const themeStore = useThemeStore();

function handleUpdateColor(color: string, key: App.Theme.ThemeColorKey) {
  themeStore.updateThemeColors(key, color);
}

/** 推荐色板：VColorPicker 的 swatches 是二维数组（一行一数组） */
const swatches: string[][] = [
  ['#3b82f6', '#6366f1'],
  ['#8b5cf6', '#a855f7'],
  ['#d946ef', '#ec4899'],
  ['#f43f5e', '#ef4444'],
  ['#0ea5e9', '#06b6d4']
];
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.appearance.themeColor.title') }}</SettingSectionTitle>

  <div class="flex-col-stretch gap-3">
    <SettingItem key="recommend-color" :label="$t('theme.appearance.recommendColor')">
      <template #suffix>
        <IconTooltip>
          <p>
            <span class="pr-3">{{ $t('theme.appearance.recommendColorDesc') }}</span>
            <br />
            <a href="https://uicolors.app/create" target="_blank" rel="noopener noreferrer" class="text-primary">
              https://uicolors.app/create
            </a>
          </p>
        </IconTooltip>
      </template>
      <VSwitch v-model="themeStore.recommendColor" density="compact" hide-details color="primary" />
    </SettingItem>

    <SettingItem
      v-for="(_, key) in themeStore.themeColors"
      :key="key"
      :label="$t(`theme.appearance.themeColor.${key}`)"
    >
      <template v-if="key === 'info'" #suffix>
        <VCheckbox
          v-model="themeStore.isInfoFollowPrimary"
          density="compact"
          hide-details
          :label="$t('theme.appearance.themeColor.followPrimary')"
        />
      </template>

      <!-- VColorInput = 文本框 + 色块按钮 + 拾色面板，文本值就是 hex -->
      <VColorInput
        :model-value="themeStore.themeColors[key]"
        color-pip
        :base-color="themeStore.themeColors[key]"
        :color="themeStore.themeColors[key]"
        pip-location="prepend-inner"
        :picker-props="{ swatches, showSwatches: true }"
        density="compact"
        variant="outlined"
        hide-details
        hide-actions
        max-width="140"
        @update:model-value="handleUpdateColor($event as string, key)"
      />
    </SettingItem>
  </div>
</template>

<style scoped></style>
