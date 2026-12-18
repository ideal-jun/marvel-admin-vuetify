import { getToken } from '@/store/modules/auth/shared';

export function getAuthorization() {
  const token = getToken();
  return token ? `Bearer ${token}` : null;
}
