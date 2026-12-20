<script setup lang="ts">
import { message } from '@/utils/ui';
import { defu } from 'defu';
import { useAppTheme } from '@/hooks/common/theme';
import { useThemeStore } from '@/store/modules/theme';
import { themeSettings } from '@/theme/settings';
import { $t } from '@/locales';
import SettingSectionTitle from '../../../components/setting-section-title.vue';

defineOptions({
  name: 'ThemePreset'
});

interface ThemePreset {
  id: string;
  name: string;
  desc: string;
  i18nkey?: string;
  version: string;
  settings: App.Theme.ThemeSetting;
}

const themeStore = useThemeStore();
const { setTransitionOrigin } = useAppTheme();

const presetModules = import.meta.glob<Omit<ThemePreset, 'id' | 'settings'> & Partial<App.Theme.ThemeSetting>>(
  '@/theme/preset/*.json',
  { eager: true, import: 'default' }
);

const presets: ThemePreset[] = Object.entries(presetModules)
  .map(([id, { name, desc, i18nkey, version, ...settings }]) => ({
    id,
    name,
    desc,
    i18nkey,
    version,
    settings: defu(settings, themeSettings)
  }))
  .sort((a, b) => Number(b.name === 'default') - Number(a.name === 'default') || a.name.localeCompare(b.name));

const getPresetName = (preset: ThemePreset): string => {
  if (!preset.i18nkey) return preset.name;
  try {
    const key = `${preset.i18nkey}.name` as App.I18n.I18nKey;
    const translated = $t(key);
    return translated !== key ? translated : preset.name;
  } catch {
    return preset.name;
  }
};

const getPresetDesc = (preset: ThemePreset): string => {
  if (!preset.i18nkey) return preset.desc;
  try {
    const key = `${preset.i18nkey}.desc` as App.I18n.I18nKey;
    const translated = $t(key);
    return translated !== key ? translated : preset.desc;
  } catch {
    return preset.desc;
  }
};

const applyPreset = (preset: ThemePreset, event: MouseEvent): void => {
  if (preset.settings.themeScheme !== themeStore.themeScheme) setTransitionOrigin(event);
  themeStore.applySettings(preset.settings);
  message.success($t('theme.appearance.preset.applySuccess'));
};
</script>

<template>
  <SettingSectionTitle>{{ $t('theme.appearance.preset.title') }}</SettingSectionTitle>

  <div class="flex flex-col gap-3">
    <div
      v-for="preset in presets"
      :key="preset.id"
      class="border border-solid border-primary/10 rounded-lg bg-surface p-3 backdrop-blur-10 transition-all duration-300 hover:(shadow-md -translate-y-0.5)"
    >
      <div class="mb-2 flex items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
          <h5 class="m-0 truncate text-sm text-primary font-600">
            {{ getPresetName(preset) }}
          </h5>
          <VChip size="x-small" color="info" variant="tonal" class="shrink-0 opacity-80">v{{ preset.version }}</VChip>
        </div>
        <span class="shrink-0 text-body-small opacity-60">
          {{ $t(`theme.appearance.themeSchema.${preset.settings.themeScheme}`) }}
        </span>
      </div>

      <p class="line-clamp-2 mb-3 text-xs text-medium-emphasis leading-4">{{ getPresetDesc(preset) }}</p>

      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1">
          <div
            v-for="(color, key) in preset.settings.colors"
            :key="key"
            class="h-3 w-3 border rounded-full transition-transform hover:scale-110"
            :style="{ backgroundColor: color }"
            :class="{ 'ring-1 ring-primary/50': key === 'primary' }"
            :title="key"
          />
        </div>
        <VBtn
          size="x-small"
          color="primary"
          variant="tonal"
          rounded="pill"
          class="shrink-0"
          @click="applyPreset(preset, $event)"
        >
          {{ $t('theme.appearance.preset.apply') }}
        </VBtn>
      </div>
    </div>
  </div>
</template>
