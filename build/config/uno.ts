import type { StaticRule } from 'unocss';
import { defaultBorderRadii, elevationPresets, typographyPresets } from 'unocss-preset-vuetify';

// 只引入 Vuetify 的设计值，布局、间距和响应式工具类统一由 Wind4 生成。
export const elevations = Object.entries(elevationPresets.md3).map(
  ([level, css]) => [`elevation-${level}`, css] satisfies StaticRule
);
const fontSizes: Record<string, string> = {
  'title-medium': 'var(--app-font-size-title)',
  'body-medium': 'var(--app-font-size-body)',
  'body-small': 'var(--app-font-size-caption)'
};

export const typography = Object.entries(typographyPresets.md3).map(
  ([name, style]) =>
    [
      `text-${name}`,
      {
        'font-family': String(style.fontFamily).replace('--v-font-', '--font-'),
        'font-size': fontSizes[name] ?? style.fontSize,
        'font-weight': style.fontWeight,
        'line-height': style.lineHeight,
        'letter-spacing': style.letterSpacing,
        'text-transform': 'none'
      }
    ] satisfies StaticRule
);

const corners = { t: ['tl', 'tr'], b: ['bl', 'br'], s: ['ss', 'es'], e: ['se', 'ee'] };
export const rounded = Object.fromEntries(
  Object.entries(defaultBorderRadii).flatMap(([name, radius]) => {
    const suffix = name ? `-${name}` : '';
    const value = radius === '0' ? 'none' : `[${radius.replaceAll(' ', '_')}]`;
    const sides =
      name === 'shaped' || name === 'circle'
        ? []
        : Object.entries(corners).map(([side, pair]) => [
            `rounded-${side}${suffix}`,
            pair.map(corner => `rounded-${corner}-${value}`).join(' ')
          ]);
    return [[`rounded${suffix}`, `rounded-${value}`], ...sides];
  })
);
