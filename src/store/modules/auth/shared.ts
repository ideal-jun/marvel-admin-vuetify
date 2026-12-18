import { localStg } from '@/utils/storage';

// 页内权限和路由只属于启动或本页登录时的会话。其他标签换号后，不借用新凭证发请求。
let tabToken = localStg.get('token') || '';

export function isCurrentSession() {
  return tabToken === (localStg.get('token') || '');
}

export function getToken() {
  return isCurrentSession() ? tabToken : '';
}

export function saveAuthStorage(session: Api.Auth.LoginToken) {
  if (!isCurrentSession()) return false;
  localStg.remove('globalTabs');
  localStg.set('refreshToken', session.refreshToken);
  localStg.set('token', session.token);
  tabToken = session.token;
  return true;
}

export function clearAuthStorage() {
  if (!isCurrentSession()) return;
  localStg.remove('refreshToken');
  localStg.remove('token');
  tabToken = '';
}

export function syncSessionTabs() {
  const tokenKey = (import.meta.env.VITE_STORAGE_PREFIX || '') + 'token';
  function sync() {
    // 按最新存储值判断，避免连续退出、登录时处理过期的 storage 事件。
    if (!isCurrentSession()) window.location.reload();
  }
  window.addEventListener('storage', event => {
    if (event.storageArea === localStorage && (event.key === null || event.key === tokenKey)) sync();
  });
  window.addEventListener('pageshow', sync);
  sync();
}
