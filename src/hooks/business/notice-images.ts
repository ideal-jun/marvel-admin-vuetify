import { useAuth } from './auth';
import { fetchUploadedFiles } from '@/service/api/files';

export function useNoticeImages() {
  const { hasAuth } = useAuth();
  const urls = new Map<string, string>();

  async function resolveImages(images: HTMLImageElement[]) {
    const ids = [
      ...new Set(images.map(image => image.dataset.ossId || '').filter(id => /^\d{1,20}$/.test(id) && !urls.has(id)))
    ];
    if (ids.length && hasAuth('system:oss:query')) {
      for (let i = 0; i < ids.length; i += 30) {
        const { data } = await fetchUploadedFiles(ids.slice(i, i + 30));
        for (const file of data ?? []) urls.set(String(file.ossId), file.url);
      }
    }
    for (const image of images) {
      const url = urls.get(image.dataset.ossId || '');
      if (url && URL.canParse(url, location.href) && /^https?:$/.test(new URL(url, location.href).protocol)) {
        image.src = url;
      }
    }
  }
  return { urls, resolveImages };
}
