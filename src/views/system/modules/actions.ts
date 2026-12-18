import { $t } from '@/locales/core';
import { dialog } from '@/utils/ui';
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
export async function download(url: string, name: string, params?: Row) {
  const { data, error } = await fetchFile(url, params);
  if (error) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
