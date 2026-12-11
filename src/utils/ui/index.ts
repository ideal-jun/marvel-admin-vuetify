import { message } from './message';
import { dialog } from './dialog';
import { notification } from './notification';

/**
 * 把命令式反馈挂到 window 上
 *
 * 保留 `window.$message` / `$dialog` / `$notification` / `$loadingBar` 这套外观，
 * 迁移期不需要改动 20 处调用点（design.md D4）。
 */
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
