import { uploadPercent } from '@/utils/upload';
import { request, serviceBaseURL } from '../request';

export interface UploadedFile {
  ossId: string;
  url: string;
  fileName: string;
}

function fileBody(file: File) {
  const body = new FormData();
  body.append('file', file);
  return body;
}

export function uploadFile(file: File, onProgress?: (percent: number | undefined) => void) {
  return request<UploadedFile>({
    url: '/resource/oss/upload',
    method: 'post',
    data: fileBody(file),
    timeout: 10 * 60 * 1000,
    onUploadProgress: ({ loaded, total }) => onProgress?.(uploadPercent(loaded, total))
  });
}

export function importUsers(file: File, updateSupport: boolean) {
  return request({ url: '/system/user/importData', method: 'post', data: fileBody(file), params: { updateSupport } });
}

export function fetchFile(url: string, params?: object) {
  return request<Blob, 'blob'>({ url, method: params ? 'post' : 'get', params, responseType: 'blob' });
}

export function fetchUploadedFiles(ids: string[]) {
  return request<UploadedFile[]>({ url: `/resource/oss/listByIds/${ids.join(',')}` });
}

export async function prepareMediaStream(id: string, signal?: AbortSignal) {
  const base = `/resource/oss/media/${encodeURIComponent(id)}`;
  const { error } = await request<void>({ url: `${base}/session`, method: 'post', signal });
  return error ? undefined : `${serviceBaseURL}${base}/stream`;
}
