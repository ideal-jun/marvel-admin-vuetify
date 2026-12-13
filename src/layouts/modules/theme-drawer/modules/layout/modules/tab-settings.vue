<script setup lang="ts">
import { computed } from 'vue';
import { themeTabModeOptions } from '@/constants/app';
import { useThemeStore } from '@/store/modules/theme';
import { translateOptions } from '@/utils/common';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'TabSettings'
});

const themeStore = useThemeStore();

const tabModeOptions = computed(() => translateOptions(themeTabModeOptions));
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.layout.tab.title') }}</SettingSectionTitle>

  <TransitionGroup tag="div" name="setting-list" class="flex-col-stretch gap-3">
    <SettingItem key="1" :label="$t('theme.layout.tab.visible')">
      <VSwitch v-model="themeStore.tab.visible" density="compact" hide-details color="primary" />
    </SettingItem>
    <SettingItem v-if="themeStore.tab.visible" key="2" :label="$t('theme.layout.tab.cache')">
      <template #suffix>
        <IconTooltip :desc="$t('theme.layout.tab.cacheTip')" />
      </template>
      <VSwitch v-model="themeStore.tab.cache" density="compact" hide-details color="primary" />
    </SettingItem>
    <SettingItem v-if="themeStore.tab.visible" key="3" :label="$t('theme.layout.tab.height')">
      <VNumberInput
        v-model="themeStore.tab.height"
        control-variant="stacked"
        :step="1"
        density="compact"
        hide-details
        max-width="140"
      />
    </SettingItem>
    <SettingItem v-if="themeStore.tab.visible" key="4" :label="$t('theme.layout.tab.mode.title')">
      <VSelect
        v-model="themeStore.tab.mode"
        :items="tabModeOptions"
        item-title="label"
        item-value="value"
        density="compact"
        hide-details
        max-width="140"
      />
    </SettingItem>
    <SettingItem v-if="themeStore.tab.visible" key="5" :label="$t('theme.layout.tab.closeByMiddleClick')">
      <template #suffix>
        <IconTooltip :desc="$t('theme.layout.tab.closeByMiddleClickTip')" />
      </template>
      <VSwitch v-model="themeStore.tab.closeTabByMiddleClick" density="compact" hide-details color="primary" />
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
