import { request } from '../request';
import { encodePayload } from '../encryption';

export function fetchCaptcha() {
  return request<{ captchaEnabled: boolean; uuid?: string; img?: string }>({ url: '/auth/code' });
}

export function fetchLogout() {
  return request({ url: '/auth/logout', method: 'post' });
}

/**
 * Login
 *
 * @param userName User name
 * @param password Password
 */
export async function fetchLogin(userName: string, password: string, captcha?: { code: string; uuid: string }) {
  const body = await encodePayload({ username: userName, password, ...captcha });
  const result = await request<{ access_token: string; refresh_token?: string }>({
    url: '/auth/login',
    method: 'post',
    ...body
  });
  if (result.error) return result;
  if (!result.data?.access_token) throw new Error('登录响应缺少 access_token');
  return { error: null, data: { token: result.data.access_token, refreshToken: result.data.refresh_token || '' } };
}

/** Get user info */
export async function fetchGetUserInfo() {
  const result = await request<{
    user: Api.Auth.Profile & { userId: string | number; userName: string };
    roles: string[];
    permissions: string[];
  }>({ url: '/system/user/getInfo' });
  if (result.error) return result;
  const { user, roles, permissions } = result.data;
  const { nickName, gender, phoneNumber, email, avatarUrl, deptName } = user;
  return {
    error: null,
    data: {
      userId: String(user.userId),
      userName: user.userName,
      roles: roles ?? [],
      buttons: permissions ?? [],
      profile: { nickName, gender, phoneNumber, email, avatarUrl, deptName }
    }
  };
}

export function updateProfile(data: Pick<Api.Auth.Profile, 'nickName' | 'email' | 'phoneNumber' | 'gender'>) {
  return request({ url: '/system/user/profile', method: 'put', data });
}

export async function updatePassword(oldPassword: string, newPassword: string) {
  const body = await encodePayload({ oldPassword, newPassword });
  return request({ url: '/system/user/profile/updatePwd', method: 'put', ...body });
}

const shortcutsUrl = '/system/user/profile/shortcuts';

export function fetchShortcuts() {
  return request<string[] | null>({ url: shortcutsUrl });
}

export function saveShortcuts(keys: string[] | null) {
  return keys === null
    ? request<void>({ url: shortcutsUrl, method: 'delete' })
    : request<void>({ url: shortcutsUrl, method: 'put', data: keys });
}
