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

/** 推荐色板：VColorPicker 的 swatches 是二维数组 */
const swatches: string[][] = [
  ['#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#0ea5e9', '#06b6d4', '#f43f5e', '#ef4444'],
  ['#ec4899', '#d946ef', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981']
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

      <VMenu :close-on-content-click="false" location="bottom end">
        <template #activator="{ props: activatorProps }">
          <VBtn
            v-bind="activatorProps"
            variant="outlined"
            density="compact"
            class="w-104px justify-start px-2"
            :disabled="key === 'info' && themeStore.isInfoFollowPrimary"
          >
            <span class="size-16px rd-2px" :style="{ backgroundColor: themeStore.themeColors[key] }" />
            <span class="ml-2 text-12px">{{ themeStore.themeColors[key] }}</span>
          </VBtn>
        </template>

        <VColorPicker
          :model-value="themeStore.themeColors[key]"
          mode="hex"
          :swatches="swatches"
          :modes="['hex']"
          @update:model-value="handleUpdateColor($event as string, key)"
        />
      </VMenu>
    </SettingItem>
  </div>
</template>

<style scoped></style>
