import { request } from '@/service/request';
export interface CacheSnapshot {
  info: Record<string, string>;
  dbSize: number | string;
  commandStats: { name: string; value: string | number }[];
}
export function fetchCache() {
  return request<CacheSnapshot>({ url: '/monitor/cache' });
}
