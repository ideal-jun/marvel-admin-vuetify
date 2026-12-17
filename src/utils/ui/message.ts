import { ref } from 'vue';
import type { FeedbackType, MessageOptions } from './types';

export interface ToastItem {
  onDismiss: () => void;
  text: string;
  color: FeedbackType;
  timeout: number;
}

/** 消息队列：直接作为 VSnackbarQueue 的 v-model */
export const toastQueue = ref<ToastItem[]>([]);

// VSnackbarQueue 展示消息时就会将它移出队列，关闭时才释放去重标记。
const pending = new Map<string, symbol>();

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
  const key = options.deduplicate ? `${type}:${text}` : undefined;
  if (key && pending.has(key)) return;
  const token = Symbol();
  if (key) pending.set(key, token);

  toastQueue.value.push({
    text,
    color: type,
    timeout: toTimeout(options.duration, 3000),
    onDismiss() {
      if (key && pending.get(key) === token) pending.delete(key);
      options.onLeave?.();
    }
  });
}

export const message = {
  success: (text: string, options?: MessageOptions) => push('success', text, options),
  info: (text: string, options?: MessageOptions) => push('info', text, options),
  warning: (text: string, options?: MessageOptions) => push('warning', text, options),
  error: (text: string, options?: MessageOptions) => push('error', text, options),
  clear: () => {
    toastQueue.value = [];
    pending.clear();
  }
};
