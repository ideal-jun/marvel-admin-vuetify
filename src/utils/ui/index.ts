import { message } from './message';
import { dialog } from './dialog';
import { notification } from './notification';

/** 兼容旧的全局入口，应用代码直接导入反馈方法。 */
export function setupFeedback() {
  window.$message = message;
  window.$dialog = dialog;
  window.$notification = notification;

  window.$loadingBar = {
    start: () => window.NProgress?.start(),
    finish: () => window.NProgress?.done(),
    error: () => window.NProgress?.done()
  };
}

export { message, dialog, notification };
export type { MessageOptions, DialogOptions, NoticeOptions, NoticeAction, FeedbackType } from './types';
