export const uploadLimitMB = 500;

export function exceedsUploadLimit(file: Pick<File, 'size'>) {
  return file.size > uploadLimitMB * 1024 * 1024;
}

// 浏览器发送完请求体后，服务端还需要将文件写入存储。
export function uploadPercent(loaded: number, total?: number) {
  if (!total) return undefined;
  return Math.min(100, Math.floor((loaded / total) * 100));
}
