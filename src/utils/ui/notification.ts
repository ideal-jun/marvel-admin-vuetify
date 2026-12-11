import { ref } from 'vue';
import type { FeedbackType, NoticeAction, NoticeOptions } from './types';

export interface NoticeItem extends NoticeOptions {
  id: number;
  type: FeedbackType;
  actions: NoticeAction[];
  duration: number;
}

export const noticeQueue = ref<NoticeItem[]>([]);

let seed = 0;

/** 0 或负数表示常驻（Vuetify 的 timeout 0 会立即关闭） */
function toTimeout(duration: number | undefined, fallback: number) {
  const value = duration ?? fallback;

  return value > 0 ? value : -1;
}

function push(type: FeedbackType, options: NoticeOptions) {
  const id = ++seed;

  noticeQueue.value.push({
    ...options,
    id,
    type,
    actions: options.actions ?? [],
    duration: toTimeout(options.duration, 4500)
  });

  return id;
}

export function closeNotice(id: number) {
  const item = noticeQueue.value.find(notice => notice.id === id);

  if (!item) return;

  noticeQueue.value = noticeQueue.value.filter(notice => notice.id !== id);

  item.onClose?.();
}

export const notification = {
  success: (options: NoticeOptions) => push('success', options),
  info: (options: NoticeOptions) => push('info', options),
  warning: (options: NoticeOptions) => push('warning', options),
  error: (options: NoticeOptions) => push('error', options)
};
