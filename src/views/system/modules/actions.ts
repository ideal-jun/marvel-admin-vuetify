import { dialog, message } from '@/utils/ui';
import { request } from '@/service/request';
import type { Row } from './resources';
export async function confirmAction(content: string) {
  return dialog.warning({ title: '操作确认', content, positiveText: '确定', negativeText: '取消' });
}
export async function download(url: string, name: string, params?: Row) {
  const { data, error } = await request<Blob, 'blob'>({
    url,
    method: params ? 'post' : 'get',
    params,
    responseType: 'blob'
  });
  if (error) return;
  if (data.type.includes('json')) {
    message.error(JSON.parse(await data.text()).msg || '下载失败');
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function upload(file: File, user = false, updateSupport = false) {
  const body = new FormData();
  body.append('file', file);
  const res = await request({
    url: user ? '/system/user/importData' : '/resource/oss/upload',
    method: 'post',
    data: body,
    params: user ? { updateSupport } : undefined
  });
  if (!res.error) message.success(user ? '导入完成' : '文件已上传');
  return !res.error;
}
