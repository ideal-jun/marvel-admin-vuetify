import MarkdownIt from 'markdown-it';
import DOMPurify from 'dompurify';

const legacy = new MarkdownIt({ html: false, breaks: true }).disable('image');

export function renderNotice(content: string) {
  if (!/^\s*<(?:p|h[1-6]|ul|ol|blockquote|pre|table|hr|img|div)(?:\s|>)/i.test(content)) return legacy.render(content);
  // 只允许编辑器支持的标签。图片地址由文件服务按当前用户权限提供。
  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'b',
      'i',
      'em',
      's',
      'u',
      'del',
      'blockquote',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'hr',
      'ul',
      'ol',
      'li',
      'pre',
      'code',
      'a',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'img',
      'div'
    ],
    ALLOWED_ATTR: ['href', 'alt', 'width', 'height', 'colwidth', 'data-oss-id', 'colspan', 'rowspan', 'start'],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false
  });
}
