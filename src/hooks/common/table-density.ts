import { computed, ref, watch, type InjectionKey, type Ref } from 'vue';
import { createSharedComposable } from '@vueuse/core';
import { useAuthStore } from '@/store/modules/auth';
import { localStg } from '@/utils/storage';
import { normalizeDensity, type TableDensity } from './pro-table';

export const tableDensityKey: InjectionKey<Readonly<Ref<TableDensity>>> = Symbol('tableDensity');

export const useTableDensity = createSharedComposable(() => {
  const auth = useAuthStore();
  const key = computed(() => (auth.userInfo.userId ? (`tableDensity:${auth.userInfo.userId}` as const) : undefined));
  const density = ref<TableDensity>('default');

  watch(
    key,
    value => {
      density.value = normalizeDensity(value && localStg.get(value));
    },
    { immediate: true }
  );

  function selectDensity(size: TableDensity) {
    density.value = size;
    if (key.value) localStg.set(key.value, size);
  }

  return { density, selectDensity };
});
