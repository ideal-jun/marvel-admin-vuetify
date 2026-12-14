<script setup lang="ts">
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'ThemeColor'
});

const themeStore = useThemeStore();

function updateColor(key: App.Theme.ThemeColorKey, value: unknown) {
  // 文本输入期间不要把未完成的颜色写入全局主题。
  if (typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) {
    themeStore.colors[key] = value;
  }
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
        :disabled="key === 'info' && themeStore.isInfoFollowPrimary"
        :base-color="themeStore.themeColors[key]"
        :color="themeStore.themeColors[key]"
        pip-location="prepend-inner"
        :picker-props="{ swatches, showSwatches: true }"
        density="compact"
        variant="outlined"
        hide-details
        hide-actions
        max-width="140"
        @update:model-value="updateColor(key, $event)"
      />
    </SettingItem>
  </div>
</template>

<style scoped></style>
