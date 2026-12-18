import type { AxiosResponse } from 'axios';
import { createFlatRequest } from '@sa/axios';
import { useAuthStore } from '@/store/modules/auth';
import { proxyPattern } from '@/utils/service';
import { clientId } from '../encryption';
import { getAuthorization } from './shared';
import { message } from '@/utils/ui';

const proxy = import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y';

export const serviceBaseURL = proxy ? proxyPattern : import.meta.env.VITE_SERVICE_BASE_URL;

export const request = createFlatRequest(
  {
    baseURL: serviceBaseURL,
    headers: { clientid: clientId }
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
      return Number(response.data?.code) === 200;
    },
    onError(error) {
      const response = error.response;
      const auth = getAuthorization();
      if (
        auth &&
        response?.config.headers.get('Authorization') === auth &&
        (response.status === 401 || Number(response.data?.code) === 401)
      ) {
        useAuthStore().resetStore();
      }
      message.error(response?.data?.msg || error.message, { deduplicate: true });
    }
  }
);
