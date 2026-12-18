import type { AxiosHeaderValue, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

export function getContentType(config: InternalAxiosRequestConfig) {
  const contentType: AxiosHeaderValue = config.headers?.['Content-Type'] || 'application/json';

  return contentType;
}

/**
 * check if http status is success
 *
 * @param status
 */
export function isHttpSuccess(status: number) {
  const isSuccessCode = status >= 200 && status < 300;
  return isSuccessCode || status === 304;
}

/**
 * is response json
 *
 * @param response axios response
 */
export function isResponseJson(response: AxiosResponse) {
  const { responseType } = response.config;

  return responseType === 'json' || responseType === undefined;
}

export async function readBinaryJson(response: AxiosResponse) {
  const type = response.config.responseType;
  if (type !== 'blob' && type !== 'arraybuffer') return;
  const contentType = String(response.headers['content-type'] || response.data?.type || '');
  if (!/[/+]json(?:;|$)/i.test(contentType)) return;
  if (isHttpSuccess(response.status) && /^attachment/i.test(String(response.headers['content-disposition']))) return;

  try {
    const data = response.data;
    if (typeof data === 'string') return JSON.parse(data);
    if (data instanceof ArrayBuffer) return JSON.parse(new TextDecoder().decode(data));
    if (typeof Blob !== 'undefined' && data instanceof Blob) return JSON.parse(await data.text());
  } catch {
    // 文件内容可能与服务端声明的 MIME 类型不一致，保留原始响应。
    return;
  }
}
