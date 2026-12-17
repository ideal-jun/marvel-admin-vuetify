import { request } from '../request';

export function fetchGetUserRoutes() {
  return request<Api.Route.MenuRoute[]>({ url: '/system/menu/getRouters' });
}
