# Marvel Admin Vuetify

[English](README.en_US.md) · [启动与运维](docs/operations.md) · [公共组件](docs/components.md) · [页面生成](examples/management/README.md) · [回归验收](docs/management-checks.md)

Marvel Admin 是面向 Marvel-Plus 的后台管理前端，使用 Vue 3、Vuetify 4、TypeScript、Pinia、Vue Router、Vite 8 和 UnoCSS。菜单与按钮权限来自后端，列表通过 ProTable 使用 VXE Table。登录、业务查询和审批均需要真实后端。

| 业务     | 已接入的页面或功能                                           |
| -------- | ------------------------------------------------------------ |
| 系统管理 | 用户与部门、岗位、角色授权、菜单、字典、公告、参数和文件存储 |
| 系统监控 | 在线用户、登录日志、操作日志、缓存                           |
| 工作流   | 流程分类与定义、实例、审批与抄送、定时任务                   |
| 工作台   | 首页消息、个人中心                                           |

## 快速启动

登录加密使用环境对应的公钥。在前端根目录的 `.env.local` 配置 `VITE_MARVEL_PUBLIC_KEY`，值为后端 `MARVEL_API_PUBLIC_KEY` 对应的 Base64 公钥。部署时按环境分别设置，变更后重新构建。私钥仅由后端保管。

支持 Node.js 22.22.2+（22.x）、24.15.0+（24.x）或 26.0.0 及以上版本，npm 10+，建议与 CI 一致使用 Node.js 24 和 pnpm 11.28.5。后端对接基线为 Marvel-Plus。没有现成后端时先按[后端启动步骤](docs/operations.md#启动后端)准备数据库、配置和服务。

```sh
git clone https://github.com/ideal-jun/marvel-admin-vuetify.git
cd marvel-admin-vuetify
pnpm install --frozen-lockfile
curl -fsS http://127.0.0.1:8080/auth/code
pnpm dev
```

验证码接口应返回业务码 200。打开 [本地管理系统](http://127.0.0.1:9527)，使用测试环境分配的账号登录。后端地址不同可在 `.env.test.local` 覆盖 `VITE_SERVICE_BASE_URL` 并重启 Vite。请勿提交凭证或私钥。

## 新增管理页

先选择与业务结构一致的模板。下面的命令仅输出源码，去掉 `--dry-run` 后会创建页面并更新页面注册表。

```sh
pnpm gen:page sales/order 订单 --dry-run
pnpm gen:page catalog/category 分类 --template tree --dry-run
pnpm gen:page inventory/asset 资产 --template split --dry-run
pnpm gen:page --from examples/management/order.json --dry-run
```

默认模板用于服务端分页，树表使用父子 ID，分栏模板将左侧部门选择同步到查询和新增表单。业务字段、权限字符和接口需与后端核对。详见[三种模板和生成步骤](examples/management/README.md)。

## 菜单与页面类型

1. 登录或刷新时，应用通过 `/system/user/getInfo` 和 `/system/menu/getRouters` 获取用户、权限和菜单。首页、个人中心、登录和错误页由前端保留。
2. 例如文件 `src/views/sales/order/index.vue` 对应菜单组件 `sales/order/index`。目录使用 `Layout` 或 `ParentView`。浏览器地址由菜单树决定。为测试角色分配菜单和按钮权限，重新登录验证。后端仍需校验每个接口。
3. Vite 监听页面增删。需要手动刷新时执行 `pnpm gen:types`，将[生成的注册表](src/typings/generated/pages.ts)与页面一起提交。`_builtin`、`components`、`modules`、`hooks`、`utils` 目录不会注册成业务页面。
4. 带参数页面可参考 [route.d.ts](src/views/system/user/route.d.ts) 扩展 `App.PageParams`。通过 `useNavigation().push('system/user/detail', { id: '123' })` 导航，路径以外的参数进入查询字符串。使用 `usePageParams` 校验外部输入。多个菜单共用页面时用具体的 `routeKey` 消除歧义。

## 开发与交付

| 要做的事         | 入口                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| 了解目录和约定   | [项目约定](AGENTS.md)、[样式分层](docs/styling-layers.md)                                           |
| 编写页面         | [公共组件使用手册](docs/components.md)、[列表布局与验收](docs/pro-table.md)                         |
| 查找接口与权限   | [业务接口](src/service/api)、[请求处理](src/service/request)、[路由守卫](src/router/guard/route.ts) |
| 检查真实环境     | [管理页、文件、工作流与会话回归](docs/management-checks.md)                                         |
| 部署、升级和回滚 | [运行手册](docs/operations.md)、[常见故障](docs/operations.md#故障排查)                             |

```sh
pnpm typecheck
pnpm exec tsx --test tests/*.test.ts
pnpm exec oxlint
pnpm exec eslint . --max-warnings 0
pnpm build
```

生产产物在 `dist/`。默认同源接口前缀为 `/api`，静态服务器需要配置后端代理和 History 回退。真实后端回归单独执行，`pnpm test:real:batch` 需要本机截图基准。只有在隔离测试环境使用 `--write`。

## 许可

Marvel Admin Vuetify 采用 [MIT 许可](LICENSE)。分发时请保留许可证中的全部版权声明和[表格组件的第三方声明](public/vxe-notices.txt)。
