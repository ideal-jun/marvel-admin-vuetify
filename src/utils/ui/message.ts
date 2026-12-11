import { ref } from 'vue';
import type { FeedbackType, MessageOptions } from './types';

export interface ToastItem {
  id: number;
  text: string;
  color: FeedbackType;
  timeout: number;
}

/** 消息队列：直接作为 VSnackbarQueue 的 v-model */
export const toastQueue = ref<ToastItem[]>([]);

/** 记录每条消息的 onLeave 回调，由宿主在消息出队时触发 */
const onLeaveMap = new Map<number, () => void>();

let seed = 0;

/**
 * 0 或负数表示常驻
 *
 * Vuetify 的 timeout 传 0 会立即关闭，常驻必须用负数。
 */
function toTimeout(duration: number | undefined, fallback: number) {
  const value = duration ?? fallback;

  return value > 0 ? value : -1;
}

function push(type: FeedbackType, text: string, options: MessageOptions = {}) {
  const id = ++seed;

  if (options.onLeave) onLeaveMap.set(id, options.onLeave);

  toastQueue.value.push({ id, text, color: type, timeout: toTimeout(options.duration, 3000) });
}

export function takeOnLeave(id: number) {
  const callback = onLeaveMap.get(id);

  onLeaveMap.delete(id);

  return callback;
}

export const message = {
  success: (text: string, options?: MessageOptions) => push('success', text, options),
  info: (text: string, options?: MessageOptions) => push('info', text, options),
  warning: (text: string, options?: MessageOptions) => push('warning', text, options),
  error: (text: string, options?: MessageOptions) => push('error', text, options),
  clear: () => {
    toastQueue.value = [];
    onLeaveMap.clear();
  }
};
