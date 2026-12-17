import { useAuthStore } from '@/store/modules/auth';
import { localStg } from '@/utils/storage';
import type { ColumnStorage } from './pro-table';

/** 绑定打开页面时的账号，退出时不把旧页面的偏好写给新账号。 */
export function useColumnStorage(tableKey: string): ColumnStorage | undefined {
  const { userId } = useAuthStore().userInfo;
  if (!userId) return undefined;
  const key = `columns:v1:${userId}:${tableKey}` as const;
  return {
    read: () => localStg.get(key),
    write: value => (value ? localStg.set(key, value) : localStg.remove(key))
  };
}
