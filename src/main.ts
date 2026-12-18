import { createApp } from 'vue';
import './plugins/assets';
import { setupVueRootValidator } from 'vite-plugin-vue-transition-root-validator/client';
import { setupAppVersionNotification, setupDayjs, finishLoading, setupNProgress, updateLoading } from './plugins';
import { setupFeedback } from './utils/ui';
import { syncSessionTabs } from './store/modules/auth/shared';
import { setupStore } from './store';
import { setupRouter } from './router';
import { $t, getLocale, setupI18n } from './locales';
import { vuetify } from './plugins/vuetify';
import App from './App.vue';

import 'unfonts.css';
import 'virtual:uno.css';
import './styles/main.scss';

async function setupApp() {
  updateLoading($t('system.initializing'));
  setupNProgress();

  setupFeedback();

  setupDayjs();

  const app = createApp(App);

  setupI18n(app);
  app.use(vuetify);

  syncSessionTabs();
  setupStore(app);

  await setupRouter(app);

  setupAppVersionNotification();

  setupVueRootValidator(app, {
    lang: getLocale() === 'zh-CN' ? 'zh' : 'en'
  });

  app.mount('#app');
  finishLoading();
}

setupApp();
