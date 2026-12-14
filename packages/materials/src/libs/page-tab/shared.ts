import type { PageTabCssVars } from '../../types';

export const ACTIVE_COLOR = '#1890ff';

/** CSS 直接解析主题变量，避免每个页签在切换主题时重新计算颜色。 */
export function createTabCssVars(primaryColor: string): PageTabCssVars {
  return {
    '--soy-primary-color': primaryColor,
    '--soy-primary-color1': 'color-mix(in srgb, var(--soy-primary-color) 10%, white)',
    '--soy-primary-color2': 'color-mix(in srgb, var(--soy-primary-color) 30%, black)',
    '--soy-primary-color-opacity1': 'color-mix(in srgb, var(--soy-primary-color) 10%, transparent)',
    '--soy-primary-color-opacity2': 'color-mix(in srgb, var(--soy-primary-color) 15%, transparent)',
    '--soy-primary-color-opacity3': 'color-mix(in srgb, var(--soy-primary-color) 30%, transparent)'
  };
}
