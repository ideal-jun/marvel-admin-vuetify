import { ResizableNodeView } from '@tiptap/core';
import { Image } from '@tiptap/extension-image';

export function noticeImage(resolveImages: (images: HTMLImageElement[]) => Promise<void>, fallback: string) {
  return Image.extend({
    addAttributes() {
      return {
        // Tiptap 默认会将数值字符串转为数字，长 ID 会丢失精度。
        'data-oss-id': { default: null, parseHTML: element => element.getAttribute('data-oss-id') },
        alt: { default: '' },
        width: {
          default: null,
          parseHTML: element => {
            const value = element.getAttribute('width') || '';
            return /^[1-9]\d{0,4}$/.test(value) ? Number(value) : null;
          }
        }
      };
    },
    parseHTML() {
      return [{ tag: 'img[data-oss-id]' }];
    },
    addNodeView() {
      return ({ node, getPos, editor }) => {
        const image = document.createElement('img');
        image.draggable = false;
        image.dataset.ossId = node.attrs['data-oss-id'];
        image.alt = node.attrs.alt || fallback;
        void resolveImages([image]);

        // 只保存宽度，窄屏按容器宽度等比缩小，签名地址不进入正文。
        return new ResizableNodeView({
          element: image,
          node,
          editor,
          getPos,
          options: {
            directions: ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'left', 'right'],
            preserveAspectRatio: true,
            min: { width: 32, height: 12 }
          },
          onResize: () => {
            image.style.height = 'auto';
          },
          onCommit(width) {
            const pos = getPos();
            if (pos === undefined || !width) return;
            editor.chain().setNodeSelection(pos).updateAttributes('image', { width }).run();
          },
          onUpdate(next) {
            if (next.attrs['data-oss-id'] !== image.dataset.ossId) return false;
            image.style.width = next.attrs.width ? `${next.attrs.width}px` : '';
            image.alt = next.attrs.alt || fallback;
            return true;
          }
        });
      };
    }
  });
}
