import { ref } from 'vue';
import type { DialogOptions } from './types';

export interface DialogItem extends DialogOptions {
  id: number;
  resolve: (confirmed: boolean) => void;
}

export const dialogQueue = ref<DialogItem[]>([]);

let seed = 0;

/** 打开一个对话框，返回用户是否确认 */
export function openDialog(options: DialogOptions) {
  return new Promise<boolean>(resolve => {
    dialogQueue.value.push({ ...options, id: ++seed, resolve });
  });
}

export function closeDialog(id: number, confirmed: boolean) {
  const item = dialogQueue.value.find(dialog => dialog.id === id);

  if (!item) return;

  dialogQueue.value = dialogQueue.value.filter(dialog => dialog.id !== id);

  item.resolve(confirmed);

  if (confirmed) {
    item.onPositiveClick?.();
  } else {
    item.onNegativeClick?.();
    item.onClose?.();
  }
}

export const dialog = {
  info: (options: DialogOptions) => openDialog(options),
  success: (options: DialogOptions) => openDialog(options),
  warning: (options: DialogOptions) => openDialog(options),
  error: (options: DialogOptions) => openDialog(options)
};
