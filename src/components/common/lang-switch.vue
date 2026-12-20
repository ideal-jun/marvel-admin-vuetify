<script setup lang="ts">
import { computed } from 'vue';
import { $t } from '@/locales';

defineOptions({
  name: 'LangSwitch'
});

interface Props {
  /** Current language */
  lang: App.I18n.LangType;
  /** Language options */
  langOptions: App.I18n.LangOption[];
  /** Show tooltip */
  showTooltip?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showTooltip: true
});

type Emits = {
  (e: 'changeLang', lang: App.I18n.LangType): void;
};

const emit = defineEmits<Emits>();

const tooltipContent = computed(() => (props.showTooltip ? $t('icon.lang') : ''));

function changeLang(lang: App.I18n.LangType) {
  emit('changeLang', lang);
}
</script>

<template>
  <VMenu location="bottom end" open-on-hover open-on-click :open-on-focus="false">
    <template #activator="{ props: activatorProps }">
      <ButtonIcon
        v-bind="activatorProps"
        :aria-label="$t('icon.lang')"
        :aria-description="langOptions.find(option => option.key === lang)?.label"
        :tooltip-content="tooltipContent"
        icon="mdi-translate"
        tooltip-placement="left"
      />
    </template>

    <VList density="compact" color="primary" nav class="pa-1">
      <VListItem
        v-for="option in langOptions"
        :key="option.key"
        :title="option.label"
        :active="option.key === lang"
        class="mt-0"
        min-height="32"
        @click="changeLang(option.key)"
      />
    </VList>
  </VMenu>
</template>

<style scoped></style>
