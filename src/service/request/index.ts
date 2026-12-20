import type { AxiosResponse } from 'axios';
import { BACKEND_ERROR_CODE, createFlatRequest } from '@marvel/axios';
import { useAuthStore } from '@/store/modules/auth';
import { proxyPattern } from '@/utils/service';
import { getAuthorization } from './shared';
import { message } from '@/utils/ui';
import { $t } from '@/locales';
import { isServiceSuccess, requestErrorKey } from './errors';

const proxy = import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y';

export const serviceBaseURL = proxy ? proxyPattern : import.meta.env.VITE_SERVICE_BASE_URL;

export const request = createFlatRequest(
  {
    baseURL: serviceBaseURL
  },
  {
    transform(response: AxiosResponse<App.Service.Response>) {
      const body = response.data;
      return 'rows' in body ? body : body.data;
    },
    async onRequest(config) {
      config.headers.set('Authorization', getAuthorization());
      return config;
    },
    isBackendSuccess(response) {
      return isServiceSuccess(response.data, response.config.responseType === 'blob');
    },
    onError(error) {
      if (error.code === 'ERR_CANCELED') return;
      const { response } = error;
      const status = error.code === BACKEND_ERROR_CODE ? Number(response?.data?.code) : response?.status;
      const sentAuth = response?.config.headers.get('Authorization');
      if (status === 401 && sentAuth) {
        // 旧会话的迟到响应不应打断新会话，或重复提示退出。
        if (sentAuth !== getAuthorization()) return;
        useAuthStore().resetStore();
      }
      const msg = response?.data?.msg;
      const text = typeof msg === 'string' && msg.trim() ? msg : $t(requestErrorKey(error.code, status));
      const trace = response?.headers?.['x-trace-id'];
      const detail =
        status !== undefined && status >= 500 && status < 600 && trace && !text.includes(trace)
          ? `${text} [${trace}]`
          : text;
      message.error(detail, { deduplicate: true });
    }
  }
);
