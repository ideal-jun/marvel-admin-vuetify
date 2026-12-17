import type { AxiosResponse } from 'axios';
import { createFlatRequest } from '@sa/axios';
import { useAuthStore } from '@/store/modules/auth';
import { proxyPattern } from '@/utils/service';
import { clientId } from '../encryption';
import { getAuthorization, showErrorMsg } from './shared';
import type { RequestInstanceState } from './type';

const proxy = import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y';

export const request = createFlatRequest(
  {
    baseURL: proxy ? proxyPattern : import.meta.env.VITE_SERVICE_BASE_URL,
    headers: { clientid: clientId }
  },
  {
    defaultState: { errMsgStack: [] } as RequestInstanceState,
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
      showErrorMsg(request.state, response?.data?.msg || error.message);
    }
  }
);
