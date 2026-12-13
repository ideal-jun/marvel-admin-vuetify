<script setup lang="ts">
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'HeaderSettings'
});

const themeStore = useThemeStore();
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.layout.header.title') }}</SettingSectionTitle>

  <TransitionGroup tag="div" name="setting-list" class="flex-col-stretch gap-3">
    <SettingItem key="1" :label="$t('theme.layout.header.height')">
      <VNumberInput
        v-model="themeStore.header.height"
        control-variant="stacked"
        :step="1"
        density="compact"
        hide-details
        max-width="140"
      />
    </SettingItem>
    <SettingItem key="2" :label="$t('theme.layout.header.breadcrumb.visible')">
      <VSwitch v-model="themeStore.header.breadcrumb.visible" density="compact" hide-details color="primary" />
    </SettingItem>
    <SettingItem
      v-if="themeStore.header.breadcrumb.visible"
      key="3"
      :label="$t('theme.layout.header.breadcrumb.showIcon')"
    >
      <VSwitch v-model="themeStore.header.breadcrumb.showIcon" density="compact" hide-details color="primary" />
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
