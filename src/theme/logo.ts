import { colord } from 'colord';
import logo from '../../public/favicon.svg?raw';

// 原稿基于 #646cff。旋转各色标的色相，保留折面的明暗差。
const original = colord('#646cff').toHsl();

export function getLogoUrl(primary: string) {
  const color = colord(primary);
  if (!color.isValid() || color.toHex() === '#646cff') return `${import.meta.env.BASE_URL}favicon.svg`;

  const theme = color.toHsl();
  const svg = logo.replace(/#[\da-f]{6}/gi, hex => {
    const stop = colord(hex).toHsl();
    return colord({
      h: theme.h + (stop.h - original.h) * 0.65,
      s: (stop.s * theme.s) / 100,
      l: stop.l + (theme.l - original.l) * 0.35
    }).toHex();
  });
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
