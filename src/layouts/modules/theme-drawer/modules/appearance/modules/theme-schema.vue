<script setup lang="ts">
import { computed } from 'vue';
import { themeSchemaRecord } from '@/constants/app';
import { useThemeStore } from '@/store/modules/theme';
import { $t } from '@/locales';
import SettingItem from '../../../components/setting-item.vue';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'ThemeSchema'
});

const themeStore = useThemeStore();

const icons: Record<UnionKey.ThemeScheme, string> = {
  light: 'material-symbols:sunny',
  dark: 'material-symbols:nightlight-rounded',
  auto: 'material-symbols:hdr-auto'
};

function handleSegmentChange(value: unknown) {
  if (!value) return;

  themeStore.setThemeScheme(value as UnionKey.ThemeScheme);
}

const showSiderInverted = computed(() => !themeStore.darkMode && themeStore.layout.mode.includes('vertical'));
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.appearance.themeSchema.title') }}</SettingSectionTitle>

  <div class="flex-col-stretch gap-4">
    <div class="i-flex-center">
      <!-- 三段式切换用 VTabs 的 inset 模式（比 VBtnToggle 更贴近 MD3 的分段控件） -->
      <VTabs
        :model-value="themeStore.themeScheme"
        inset
        density="compact"
        grow
        show-arrows="false"
        class="w-full"
        @update:model-value="handleSegmentChange"
      >
        <VTab v-for="(_, key) in themeSchemaRecord" :key="key" :value="key">
          <SvgIcon :icon="icons[key]" class="text-icon-small" />
        </VTab>
      </VTabs>
    </div>

    <Transition name="sider-inverted">
      <SettingItem v-if="showSiderInverted" :label="$t('theme.layout.sider.inverted')">
        <VSwitch v-model="themeStore.sider.inverted" density="compact" hide-details color="primary" />
      </SettingItem>
    </Transition>

    <SettingItem :label="$t('theme.appearance.grayscale')">
      <VSwitch
        :model-value="themeStore.grayscale"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="themeStore.setGrayscale($event ?? false)"
      />
    </SettingItem>

    <SettingItem :label="$t('theme.appearance.colourWeakness')">
      <VSwitch
        :model-value="themeStore.colourWeakness"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="themeStore.setColourWeakness($event ?? false)"
      />
    </SettingItem>
  </div>
</template>

<style scoped>
.sider-inverted-enter-active,
.sider-inverted-leave-active {
  --uno: transition-all-300;
}

.sider-inverted-enter-from,
.sider-inverted-leave-to {
  --uno: opacity-0 -translate-x-30px;
}

.sider-inverted-leave-active {
  --uno: absolute;
}
</style>
