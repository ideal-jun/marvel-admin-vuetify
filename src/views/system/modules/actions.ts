import { $t } from '@/locales/core';
import { dialog, message } from '@/utils/ui';
import { fetchFile } from '@/service/api/files';
import type { Row } from './resources';
export async function confirmAction(content: string) {
  return dialog.warning({
    title: $t('common.confirmAction'),
    content,
    positiveText: $t('common.ok'),
    negativeText: $t('common.cancel')
  });
}
const pendingDownloads = new Set<string>();

export async function download(url: string, name: string, params?: Row) {
  const key = JSON.stringify([url, params]);
  if (pendingDownloads.has(key)) return;
  pendingDownloads.add(key);
  try {
    const { data, error } = await fetchFile(url, params);
    if (error) return;
    // 网关有时以 200 返回登录页。只校验生成的表格，允许下载原始 HTML、JSON 附件。
    if (params && (!data.size || /^(text\/html|application\/(?:[\w.+-]+\+)?json)\b/i.test(data.type))) {
      message.error($t('request.failed'), { deduplicate: true });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } finally {
    pendingDownloads.delete(key);
  }
}
