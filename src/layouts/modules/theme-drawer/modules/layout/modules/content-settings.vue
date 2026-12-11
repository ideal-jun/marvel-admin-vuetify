<script setup lang="ts">
import { computed } from 'vue';
import { themePageAnimationModeOptions } from '@/constants/app';
import { useThemeStore } from '@/store/modules/theme';
import { translateOptions } from '@/utils/common';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'ContentSettings'
});

const themeStore = useThemeStore();
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.layout.content.title') }}</SettingSectionTitle>
  <TransitionGroup tag="div" name="setting-list" class="flex-col-stretch gap-12px">
    <SettingItem key="1" :label="$t('theme.layout.content.page.animate')">
      <VSwitch v-model="themeStore.page.animate" density="compact" hide-details color="primary" />
    </SettingItem>
    <SettingItem v-if="themeStore.page.animate" key="2" :label="$t('theme.layout.content.page.mode.title')">
      <VSelect
        v-model="themeStore.page.animateMode"
        :items="translateOptions(themePageAnimationModeOptions)"
        item-title="label"
        item-value="value"
        density="compact"
        hide-details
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
