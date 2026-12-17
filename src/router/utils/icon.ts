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

export function menuIcon(icon?: string) {
  if (!icon) return import.meta.env?.VITE_MENU_ICON || 'mdi-menu';
  if (/^mdi[:-][\w-]+$/.test(icon)) return icon.replace('mdi:', 'mdi-');
  return Object.hasOwn(icons, icon) ? 'mdi-' + icons[icon] : import.meta.env?.VITE_MENU_ICON || 'mdi-menu';
}
