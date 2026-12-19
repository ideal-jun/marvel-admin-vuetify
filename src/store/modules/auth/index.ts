import { notification } from '@/utils/ui';
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { defineStore } from 'pinia';
import { useLoading } from '@marvel/hooks';
import { fetchGetUserInfo, fetchLogin, fetchLogout } from '@/service/api';
import { useRouterPush } from '@/hooks/common/router';
import { SetupStoreId } from '@/enum';
import { $t } from '@/locales';
import { useRouteStore } from '../route';
import { useDictStore } from '../dict';
import { useTabStore } from '../tab';
import { clearAuthStorage, getToken, isCurrentSession, saveAuthStorage } from './shared';

export const useAuthStore = defineStore(SetupStoreId.Auth, () => {
  const route = useRoute();
  const authStore = useAuthStore();
  const routeStore = useRouteStore();
  const tabStore = useTabStore();
  const { toLogin, redirectFromLogin } = useRouterPush(false);
  const { loading: loginLoading, startLoading, endLoading } = useLoading();

  const token = ref('');

  const userInfo: Api.Auth.UserInfo = reactive({
    profile: {},
    userId: '',
    userName: '',
    roles: [],
    buttons: []
  });

  /** Is login */
  const isLogin = computed(() => Boolean(token.value));

  /** Reset auth store */
  async function resetStore() {
    if (!isCurrentSession()) return;
    useDictStore().clear();
    clearAuthStorage();

    authStore.$reset();

    routeStore.resetStore();
    tabStore.resetTabs();
    if (route.name !== 'login') await toLogin();
  }

  /**
   * Login
   *
   * @param userName User name
   * @param password Password
   * @param [redirect=true] Whether to redirect after login. Default is `true`
   */
  async function login(userName: string, password: string, redirect = true, captcha?: { code: string; uuid: string }) {
    startLoading();

    try {
      const { data: loginToken, error } = await fetchLogin(userName, password, captcha);

      if (!error) {
        const pass = await loginByToken(loginToken);

        if (pass) {
          tabStore.resetTabs();
          await redirectFromLogin(redirect);
          if (!isLogin.value) return;

          notification.success({
            title: $t('page.login.common.loginSuccess'),
            content: $t('page.login.common.welcomeBack', { userName: userInfo.userName }),
            duration: 4500
          });
        }
      } else {
        resetStore();
      }
    } finally {
      endLoading();
    }
  }

  async function logout() {
    try {
      await fetchLogout();
    } finally {
      await resetStore();
    }
  }

  async function loginByToken(loginToken: Api.Auth.LoginToken) {
    if (!saveAuthStorage(loginToken)) return false;
    const pass = await getUserInfo();

    if (pass) {
      token.value = loginToken.token;

      return true;
    }

    clearAuthStorage();
    return false;
  }

  async function getUserInfo() {
    const expected = getToken();
    const { data: info, error } = await fetchGetUserInfo();

    if (!error && expected && getToken() === expected) {
      // update store
      Object.assign(userInfo, info);

      return true;
    }

    return false;
  }

  async function initUserInfo() {
    const maybeToken = getToken();

    // 401 由请求层统一退出。初始化遇到临时网络错误时，保留已有会话供重试。
    if (maybeToken && (await getUserInfo())) token.value = maybeToken;
  }

  return {
    token,
    userInfo,

    isLogin,
    loginLoading,
    logout,
    resetStore,
    login,
    initUserInfo
  };
});
