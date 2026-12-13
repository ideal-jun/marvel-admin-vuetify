import type { PluginOption } from 'vite';

/**
 * 把 @mdi/font 的 @font-face 收敛成单一 woff2 源。
 *
 * 官方 CSS 同时声明 eot / woff2 / woff / ttf，Vite 会照着 url() 把四种字体全部 copy 进产物（约 3.4MB）。
 * 现代浏览器只会请求 woff2，其余格式是纯体积负担，因此在 CSS 转换阶段改写这一段。
 */
export function setupMdiWoff2Only(): PluginOption {
  return {
    name: 'mdi-font-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('@mdi/font') || !/\.css(\?|$)/.test(id)) return null;

      const woff2 = code.match(/url\(["']?([^"')]*materialdesignicons-webfont\.woff2[^"')]*)["']?\)/)?.[1];

      if (!woff2) return null;

      const next = code.replace(
        /@font-face\s*\{[\s\S]*?\}/,
        [
          '@font-face {',
          '  font-family: "Material Design Icons";',
          `  src: url("${woff2}") format("woff2");`,
          '  font-style: normal;',
          '  font-weight: normal;',
          '  font-display: block;',
          '}'
        ].join('\n')
      );

      return { code: next, map: null };
    }
  };
}
