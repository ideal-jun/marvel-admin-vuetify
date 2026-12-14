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
  <VMenu location="bottom end" :open-on-hover="true">
    <template #activator="{ props: activatorProps }">
      <div v-bind="activatorProps">
        <ButtonIcon :tooltip-content="tooltipContent" icon="mdi-translate" tooltip-placement="left"></ButtonIcon>
      </div>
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
