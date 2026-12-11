<script setup lang="ts">
import { computed } from 'vue';
import { watermarkTimeFormatOptions } from '@/constants/app';
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'WatermarkSettings'
});

const themeStore = useThemeStore();

const isWatermarkTextVisible = computed(
  () => themeStore.watermark.visible && !themeStore.watermark.enableUserName && !themeStore.watermark.enableTime
);
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.general.watermark.title') }}</SettingSectionTitle>

  <TransitionGroup tag="div" name="setting-list" class="flex-col-stretch gap-3">
    <SettingItem key="1" :label="$t('theme.general.watermark.visible')">
      <VSwitch v-model="themeStore.watermark.visible" density="compact" hide-details color="primary" />
    </SettingItem>
    <SettingItem v-if="themeStore.watermark.visible" key="2" :label="$t('theme.general.watermark.enableUserName')">
      <VSwitch
        :model-value="themeStore.watermark.enableUserName"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="themeStore.setWatermarkEnableUserName($event ?? false)"
      />
    </SettingItem>
    <SettingItem v-if="themeStore.watermark.visible" key="3" :label="$t('theme.general.watermark.enableTime')">
      <VSwitch
        :model-value="themeStore.watermark.enableTime"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="themeStore.setWatermarkEnableTime($event ?? false)"
      />
    </SettingItem>
    <SettingItem
      v-if="themeStore.watermark.visible && themeStore.watermark.enableTime"
      key="4"
      :label="$t('theme.general.watermark.timeFormat')"
    >
      <VSelect
        v-model="themeStore.watermark.timeFormat"
        :items="watermarkTimeFormatOptions"
        item-title="label"
        item-value="value"
        density="compact"
        hide-details
        class="w-210px"
      />
    </SettingItem>
    <SettingItem v-if="isWatermarkTextVisible" key="5" :label="$t('theme.general.watermark.text')">
      <VTextField
        v-model="themeStore.watermark.text"
        density="compact"
        hide-details
        placeholder="SoybeanAdmin"
        class="w-120px"
      />
    </SettingItem>
  </TransitionGroup>
</template>

<style scoped>
.setting-list-move,
.setting-list-enter-active,
.setting-list-leave-active {
  --uno: transition-all-300;
}

.setting-list-enter-from,
.setting-list-leave-to {
  --uno: opacity-0 -translate-x-30px;
}

.setting-list-leave-active {
  --uno: absolute;
}
</style>
