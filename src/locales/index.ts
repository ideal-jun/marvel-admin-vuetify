import type { App } from 'vue';
import { watch } from 'vue';
import { localStg } from '@/utils/storage';
import { setDayjsLocale } from './dayjs';
import { getLocale, i18n, setLocale } from './core';
export { $t, getLocale, i18n, setLocale } from './core';

setLocale(localStg.get('lang') ?? 'zh-CN');

/**
 * Setup plugin i18n
 *
 * @param app
 */
export function setupI18n(app: App) {
  app.use(i18n);

  const stop = watch(
    getLocale,
    (lang, previous) => {
      document.documentElement.lang = lang;
      setDayjsLocale(lang);
      if (previous) localStg.set('lang', lang);
    },
    { immediate: true }
  );
  app.onUnmount(stop);
}
