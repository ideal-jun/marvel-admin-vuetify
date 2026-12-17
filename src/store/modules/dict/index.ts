import { computed, onActivated, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { defineStore } from 'pinia';
import { request } from '@/service/request';
import { createDictCache, type DictRow } from './cache';

export const useDictStore = defineStore('dict-store', () =>
  createDictCache(async type => {
    const { data, error } = await request<DictRow[]>({ url: '/system/dict/data/type/' + encodeURIComponent(type) });
    return error ? null : data;
  })
);

export function useDict(type: MaybeRefOrGetter<string>) {
  const store = useDictStore();
  const key = computed(() => toValue(type));
  const load = () => store.load(key.value);
  watch(key, load, { immediate: true });
  onActivated(load);
  const items = computed(() => store.entries.get(key.value) ?? []);
  const labels = computed(() => Object.fromEntries(items.value.map(item => [item.value, item.title])));
  return { items, labels, refresh: () => store.refresh(key.value) };
}
