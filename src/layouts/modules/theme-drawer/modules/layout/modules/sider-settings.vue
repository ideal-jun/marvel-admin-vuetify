<script setup lang="ts">
import { computed } from 'vue';
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'SiderSettings'
});

const themeStore = useThemeStore();

const layoutMode = computed(() => themeStore.layout.mode);
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.layout.sider.title') }}</SettingSectionTitle>

  <TransitionGroup tag="div" name="setting-list" class="flex-col-stretch gap-3">
    <SettingItem v-if="layoutMode === 'vertical'" key="1" :label="$t('theme.layout.sider.width')">
      <VNumberInput
        v-model="themeStore.sider.width"
        control-variant="stacked"
        :step="1"
        density="compact"
        hide-details
        max-width="140"
      />
    </SettingItem>
    <SettingItem v-if="layoutMode === 'vertical'" key="2" :label="$t('theme.layout.sider.collapsedWidth')">
      <VNumberInput
        v-model="themeStore.sider.collapsedWidth"
        :step="1"
        control-variant="stacked"
        density="compact"
        hide-details
        max-width="140"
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
