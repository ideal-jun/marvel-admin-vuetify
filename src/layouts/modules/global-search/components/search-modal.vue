<script lang="ts" setup>
import { computed, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { onKeyStroke, useDebounceFn } from '@vueuse/core';
import { useRouteStore } from '@/store/modules/route';
import { useAppStore } from '@/store/modules/app';
import { $t } from '@/locales';
import SearchResult from './search-result.vue';
import SearchFooter from './search-footer.vue';

defineOptions({ name: 'SearchModal' });

const router = useRouter();
const appStore = useAppStore();
const routeStore = useRouteStore();

const isMobile = computed(() => appStore.isMobile);

const keyword = ref('');
const activePath = ref('');
const resultOptions = shallowRef<App.Global.Menu[]>([]);

const handleSearch = useDebounceFn(search, 300);

const visible = defineModel<boolean>('show', { required: true });

function search() {
  resultOptions.value = routeStore.searchMenus.filter(menu => {
    const trimKeyword = keyword.value.toLocaleLowerCase().trim();
    const title = (menu.i18nKey ? $t(menu.i18nKey) : menu.label).toLocaleLowerCase();

    return trimKeyword && title.includes(trimKeyword);
  });

  activePath.value = resultOptions.value[0]?.routePath ?? '';
}

function handleClose() {
  // handle with setTimeout to prevent user from seeing some operations
  setTimeout(() => {
    visible.value = false;
    resultOptions.value = [];
    keyword.value = '';
  }, 200);
}

/** key up */
function handleUp() {
  const { length } = resultOptions.value;

  if (length === 0) return;

  const index = getActivePathIndex();

  if (index === -1) return;

  const activeIndex = index === 0 ? length - 1 : index - 1;

  activePath.value = resultOptions.value[activeIndex].routePath;
}

/** key down */
function handleDown() {
  const { length } = resultOptions.value;

  if (length === 0) return;

  const index = getActivePathIndex();

  if (index === -1) return;

  const activeIndex = index === length - 1 ? 0 : index + 1;

  activePath.value = resultOptions.value[activeIndex].routePath;
}

function getActivePathIndex() {
  return resultOptions.value.findIndex(item => item.routePath === activePath.value);
}

/** key enter */
function handleEnter() {
  if (!resultOptions.value?.length || activePath.value === '') return;

  handleClose();
  router.push(activePath.value);
}

function registerShortcut() {
  onKeyStroke('Escape', handleClose);
  onKeyStroke('Enter', handleEnter);
  onKeyStroke('ArrowUp', handleUp);
  onKeyStroke('ArrowDown', handleDown);
}

registerShortcut();
</script>

<template>
  <VDialog v-model="visible" :fullscreen="isMobile" :max-width="isMobile ? undefined : 630" @after-leave="handleClose">
    <VCard>
      <VCardText>
        <div class="flex items-center gap-2">
          <VTextField
            v-model="keyword"
            autofocus
            clearable
            density="comfortable"
            hide-details
            :placeholder="$t('common.keywordSearch')"
            prepend-inner-icon="ph:magnifying-glass"
            @update:model-value="handleSearch"
          />
          <VBtn v-if="isMobile" color="primary" variant="text" @click="handleClose">
            {{ $t('common.cancel') }}
          </VBtn>
        </div>

        <div class="mt-5">
          <VEmptyState v-if="resultOptions.length === 0" :title="$t('common.noData')" />
          <SearchResult v-else v-model:path="activePath" :options="resultOptions" @enter="handleEnter" />
        </div>
      </VCardText>

      <template v-if="!isMobile">
        <VDivider />
        <SearchFooter />
      </template>
    </VCard>
  </VDialog>
</template>

<style lang="scss" scoped></style>
