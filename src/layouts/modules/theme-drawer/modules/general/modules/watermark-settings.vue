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

const isWatermarkTextVisible = computed(() => !themeStore.watermark.enableUserName && !themeStore.watermark.enableTime);
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.general.watermark.title') }}</SettingSectionTitle>

  <div>
    <SettingItem :label="$t('theme.general.watermark.visible')">
      <VSwitch v-model="themeStore.watermark.visible" hide-details />
    </SettingItem>
    <VExpandTransition>
      <div v-if="themeStore.watermark.visible">
        <div class="flex-col-stretch gap-4 pt-4">
          <SettingItem :label="$t('theme.general.watermark.enableUserName')">
            <VSwitch
              :model-value="themeStore.watermark.enableUserName"
              hide-details
              @update:model-value="themeStore.setWatermarkEnableUserName($event ?? false)"
            />
          </SettingItem>
          <SettingItem :label="$t('theme.general.watermark.enableTime')">
            <VSwitch
              :model-value="themeStore.watermark.enableTime"
              hide-details
              @update:model-value="themeStore.setWatermarkEnableTime($event ?? false)"
            />
          </SettingItem>
          <VSlideXTransition mode="out-in">
            <SettingItem v-if="themeStore.watermark.enableTime" :label="$t('theme.general.watermark.timeFormat')">
              <VSelect
                v-model="themeStore.watermark.timeFormat"
                :items="watermarkTimeFormatOptions"
                item-title="label"
                item-value="value"
                hide-details
                class="w-210px"
              />
            </SettingItem>
            <SettingItem v-else-if="isWatermarkTextVisible" :label="$t('theme.general.watermark.text')">
              <VTextField v-model="themeStore.watermark.text" hide-details placeholder="Marvel Admin" class="w-120px" />
            </SettingItem>
          </VSlideXTransition>
        </div>
      </div>
    </VExpandTransition>
  </div>
</template>
