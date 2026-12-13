import { createApp } from 'vue';
import './plugins/assets';
import { setupVueRootValidator } from 'vite-plugin-vue-transition-root-validator/client';
import { setupAppVersionNotification, setupDayjs, setupLoading, setupNProgress } from './plugins';
import { setupFeedback } from './utils/ui';
import { setupStore } from './store';
import { setupRouter } from './router';
import { getLocale, setupI18n } from './locales';
import { vuetify } from './plugins/vuetify';
import { setupVuetifyThemeSync } from './plugins/vuetify-theme';
import App from './App.vue';

import 'unfonts.css';
import 'virtual:uno.css';
import './styles/main.scss';

async function setupApp() {
  setupLoading();

  setupNProgress();

  setupFeedback();

  setupDayjs();

  const app = createApp(App);

  app.use(vuetify);

  setupStore(app);

  await setupRouter(app);

  setupI18n(app);

  setupVuetifyThemeSync();

  setupAppVersionNotification();

  setupVueRootValidator(app, {
    lang: getLocale() === 'zh-CN' ? 'zh' : 'en'
  });

  app.mount('#app');
}

setupApp();
