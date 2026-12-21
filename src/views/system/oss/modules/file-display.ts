export function fileName(value: unknown) {
  return (
    String(value ?? '')
      .split(/[\\/]/)
      .pop() || '—'
  );
}

export function fileType(name: string) {
  if (/\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(name))
    return { icon: 'mdi-file-image-outline', color: 'primary', image: true };
  if (/\.pdf$/i.test(name)) return { icon: 'mdi-file-pdf-box', color: 'error', pdf: true };
  if (/\.(xlsx?|csv|ods)$/i.test(name)) return { icon: 'mdi-file-excel-outline', color: 'success' };
  if (/\.(docx?|odt|rtf)$/i.test(name)) return { icon: 'mdi-file-word-outline', color: 'info' };
  if (/\.(pptx?|odp)$/i.test(name)) return { icon: 'mdi-file-powerpoint-outline', color: 'warning' };
  if (/\.(zip|rar|7z|tar|gz|bz2|xz)$/i.test(name)) return { icon: 'mdi-folder-zip-outline', color: 'warning' };
  if (/\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(name))
    return { icon: 'mdi-file-video-outline', color: 'primary', media: 'video' as const };
  if (/\.(mp3|wav|flac|m4a|ogg|aac)$/i.test(name))
    return { icon: 'mdi-file-music-outline', color: 'primary', media: 'audio' as const };
  if (/\.(txt|md|log)$/i.test(name)) return { icon: 'mdi-file-document-outline', color: 'info' };
  return { icon: 'mdi-file-outline', color: 'secondary' };
}

// 存储服务可能返回通用二进制类型。只将带 PDF 文件头的响应交给浏览器查看器。
export async function pdfBlob(file: Blob) {
  if ((await file.slice(0, 5).text()) !== '%PDF-') return null;
  return file.slice(0, file.size, 'application/pdf');
}
