/** 反馈语义：与四种消息/通知类型一一对应 */
export type FeedbackType = 'success' | 'info' | 'warning' | 'error';

export interface MessageOptions {
  /** 在上一条同类型同文案消息关闭前忽略重复请求 */
  deduplicate?: boolean;
  /** 展示时长（毫秒），默认 3000 */
  duration?: number;
  /** 消息离开后的回调 */
  onLeave?: () => void;
}

export interface DialogOptions {
  title?: string;
  content: string;
  positiveText?: string;
  negativeText?: string;
  /** 为 false 时点击遮罩不关闭 */
  maskClosable?: boolean;
  /** 为 false 时按 Esc 不关闭 */
  closeOnEsc?: boolean;
  onPositiveClick?: () => void;
  onNegativeClick?: () => void;
  /** 仅在取消/遮罩/关闭时触发，确认时不触发（避免与 onPositiveClick 双重副作用） */
  onClose?: () => void;
}

export interface NoticeAction {
  label: string;
  handler: () => void;
}

export interface NoticeOptions {
  title: string;
  content: string;
  /** 默认 4500；传 0 或负数表示常驻 */
  duration?: number;
  actions?: NoticeAction[];
  onClose?: () => void;
}
