const icons: Record<string, string> = {
  system: 'cog-outline',
  user: 'account-outline',
  peoples: 'account-group-outline',
  tree: 'file-tree-outline',
  'tree-table': 'table',
  post: 'badge-account-outline',
  dict: 'book-alphabet',
  edit: 'pencil-outline',
  message: 'message-outline',
  log: 'history',
  monitor: 'monitor-dashboard',
  online: 'account-check-outline',
  tool: 'tools',
  menu: 'view-list-outline',
  list: 'format-list-bulleted',
  build: 'hammer-wrench',
  server: 'server',
  redis: 'database-outline',
  code: 'code-tags',
  guide: 'compass-outline',
  job: 'clock-outline',
  upload: 'upload-outline'
};

const pageIcons = new Map([
  ['workflow', 'sitemap-outline'],
  ['task', 'clipboard-list-outline'],
  ['workflow/processMonitor', 'monitor-eye'],
  ['workflow/category', 'folder-outline'],
  ['workflow/spel', 'function-variant'],
  ['workflow/processDefinition', 'file-tree-outline'],
  ['workflow/processInstance', 'transit-connection-variant'],
  ['workflow/task/allTaskWaiting', 'clipboard-text-clock-outline'],
  ['workflow/timer', 'clock-outline'],
  ['workflow/task/myDocument', 'send-outline'],
  ['workflow/task/taskWaiting', 'clipboard-clock-outline'],
  ['workflow/task/taskFinish', 'clipboard-check-outline'],
  ['workflow/task/taskCopyList', 'email-multiple-outline'],
  ['monitor/task', 'progress-clock']
]);

export function menuIcon(icon?: string, page = '') {
  if (icon && /^mdi[:-][\w-]+$/.test(icon)) return icon.replace('mdi:', 'mdi-');
  if (icon && Object.hasOwn(icons, icon)) return 'mdi-' + icons[icon];
  const fallback = pageIcons.get(
    page
      .replace(/^\//, '')
      .replace(/\.vue$/, '')
      .replace(/\/index$/, '')
  );
  return fallback ? 'mdi-' + fallback : import.meta.env?.VITE_MENU_ICON || 'mdi-menu';
}
