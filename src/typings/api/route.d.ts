declare namespace Api.Route {
  interface MenuRoute {
    name: string;
    path: string;
    component?: string;
    hidden?: boolean;
    query?: string;
    redirect?: string;
    alwaysShow?: boolean;
    meta?: {
      title: string;
      icon?: string;
      noCache?: boolean;
      link?: string;
      activeMenu?: string;
    } | null;
    children?: MenuRoute[];
  }
}
