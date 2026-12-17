import { request } from '../request';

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

export function uploadFile(file: File) {
  return request<UploadedFile>({ url: '/resource/oss/upload', method: 'post', data: fileBody(file) });
}

export function importUsers(file: File, updateSupport: boolean) {
  return request({ url: '/system/user/importData', method: 'post', data: fileBody(file), params: { updateSupport } });
}
