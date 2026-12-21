import { shallowRef, watch, type Ref } from 'vue';

// 选中记录同时控制弹窗开关时，保留展示内容直到离场结束。
export function useDialogContent<T>(selection: Ref<T | undefined>) {
  const content = shallowRef<T | undefined>(selection.value);
  watch(selection, value => {
    if (value !== undefined) content.value = value;
  });

  function afterLeave() {
    if (selection.value === undefined) content.value = undefined;
  }

  return { content, afterLeave };
}
