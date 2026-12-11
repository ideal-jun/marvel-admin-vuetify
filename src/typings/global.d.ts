export {};

declare global {
  export interface Window {
    /** NProgress instance */
    NProgress?: import('nprogress').NProgress;
    /** Loading bar instance（由 src/utils/ui 提供，底层是 nprogress） */
    $loadingBar?: {
      start: () => void;
      finish: () => void;
      error: () => void;
    };
    /** Dialog instance */
    $dialog?: (typeof import('@/utils/ui/dialog'))['dialog'];
    /** Message instance */
    $message?: (typeof import('@/utils/ui/message'))['message'];
    /** Notification instance */
    $notification?: (typeof import('@/utils/ui/notification'))['notification'];
  }

  /** Build time of the project */
  export const BUILD_TIME: string;
}
