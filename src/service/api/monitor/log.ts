import { request } from '@/service/request';

export function clearLogs(url: string) {
  return request({ url: url + '/clean', method: 'delete' });
}
export function unlockLogin(userName: string) {
  return request({ url: '/monitor/loginInfo/unlock/' + encodeURIComponent(userName) });
}
