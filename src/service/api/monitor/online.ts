import { request } from '@/service/request';
import dayjs from 'dayjs';

export interface Session {
  tokenId: string;
  userName: string;
  deptName?: string;
  ipaddr: string;
  loginLocation?: string;
  deviceType?: string;
  clientKey?: string;
  browser?: string;
  os?: string;
  loginTime: string | number;
}

export function loginTime(value: Session['loginTime']) {
  const time = dayjs(Number(value));
  return value && time.isValid() ? time.format('YYYY-MM-DD HH:mm:ss') : '—';
}
export function fetchSessions(scope: 'self' | 'admin', params?: { userName?: string; ipaddr?: string }) {
  return request<{ rows: Session[] }>({ url: scope === 'admin' ? '/monitor/online/list' : '/monitor/online', params });
}
export function logoutSession(tokenId: string, scope: 'self' | 'admin') {
  const base = scope === 'self' ? '/monitor/online/myself/' : '/monitor/online/';
  return request({ url: base + encodeURIComponent(tokenId), method: 'delete' });
}
