/** JSON 文件也可作为正常附件下载，只把后端结果对象当作业务响应。 */
export function isServiceSuccess(body: unknown, download: boolean) {
  if (!body || typeof body !== 'object' || !('code' in body)) return download;
  if (download && !('msg' in body)) return true;
  return Number(body.code) === 200;
}

export function requestErrorKey(code?: string, status?: number) {
  if (code === 'ECONNABORTED' || code === 'ETIMEDOUT' || status === 408 || status === 504) return 'request.timeout';
  if (code === 'ERR_NETWORK') return 'request.network';
  if (status === 401) return 'request.unauthorized';
  if (status === 403) return 'request.forbidden';
  if (status === 413) return 'request.payloadTooLarge';
  if (status === 429) return 'request.tooMany';
  if (status && status >= 500) return 'request.unavailable';
  return 'request.failed';
}
