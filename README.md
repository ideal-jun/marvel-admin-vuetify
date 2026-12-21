# Marvel Admin Vuetify

**v1.0.0** · [English](README.en_US.md) · [Marvel-Plus 后端](https://github.com/ideal-jun/Marvel-plus) · [组件手册](docs/components.md) · [版本下载](https://github.com/ideal-jun/marvel-admin-vuetify/releases)

Marvel Admin Vuetify 是配套 [Marvel-Plus](https://github.com/ideal-jun/Marvel-plus) 的后台管理前端。登录后，应用根据当前账号的菜单和权限生成导航、页签与操作入口。管理页使用 Vue 3、TypeScript 和 Vuetify 4，表格基于 VXE Table 封装。

| 业务场景     | 可用功能                                             |
| ------------ | ---------------------------------------------------- |
| 组织与授权   | 部门树、用户导入导出、岗位、角色分配、菜单与按钮授权 |
| 系统管理     | 字典、参数、通知公告、文件与对象存储配置             |
| 工作流       | 流程分类与定义、待办和已办、抄送、申请记录、定时任务 |
| 工作台与监控 | 消息盒子、个人中心、在线用户、登录与操作日志、缓存   |

## 快速启动

登录和业务页面需要真实后端。首次搭建可按 [Marvel-Plus 本地启动指南](https://github.com/ideal-jun/Marvel-plus/blob/v1.0.0/README.md#本地启动) 同时启动两个仓库。该脚本会向 Vite 传入公钥，无需再启动一次前端。

### 连接已有后端

推荐使用 Node.js 24.15+（24.x）和 pnpm 11.28.5。其他可用版本见 [package.json](package.json) 的 `engines`。

```sh
git clone --branch v1.0.0 https://github.com/ideal-jun/marvel-admin-vuetify.git
cd marvel-admin-vuetify
pnpm install --frozen-lockfile
```

在项目根目录创建 `.env.test.local`。将第二行替换为后端环境的 `MARVEL_API_PUBLIC_KEY` 公钥。所有 `VITE_` 变量对浏览器可见，请勿填写私钥、密码或令牌。

```dotenv
VITE_SERVICE_BASE_URL=http://127.0.0.1:8080
VITE_MARVEL_PUBLIC_KEY=<后端提供的 Base64 公钥>
```

```sh
curl -fsS http://127.0.0.1:8080/auth/code
pnpm dev
```

验证码接口返回 `code: 200` 后，打开 [本地管理系统](http://127.0.0.1:9527)，用测试账号和图片验证码登录。修改环境变量后需要重启 Vite。代理或登录失败时请查阅[故障排查](docs/operations.md#故障排查)。

## 新增管理页

从业务结构选择模板。普通列表支持服务端分页，树表按父子 ID 展示层级，分栏页面可以把左侧部门选择同步到查询和新增表单。

```sh
pnpm gen:page sales/order 订单 --dry-run
pnpm gen:page catalog/category 分类 --template tree --dry-run
pnpm gen:page inventory/asset 资产 --template split --dry-run
pnpm gen:page --from examples/management/order.json --dry-run
```

先用 `--dry-run` 预览，确认字段和权限后去掉该参数，生成页面并更新注册表。详见[模板示例](examples/management/README.md)。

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

真实后端回归使用 `pnpm test:real:batch`，运行前请按[回归验收说明](docs/management-checks.md)建立本机截图基准。仅在隔离测试环境使用 `--write`。

## 生产部署

构建前通过生产环境变量或 `.env.prod.local` 配置目标后端的公钥。`pnpm build` 生成 `dist/`。静态服务器需要将前端路由回退到 `index.html`，将 `/api/` 请求去掉前缀后转发至后端。SSE 消息连接需要关闭代理缓冲。公钥变更后重新构建。

## 许可

Marvel Admin Vuetify 采用 [MIT 许可](LICENSE)。分发时请保留许可证中的全部版权声明和[表格组件的第三方声明](public/vxe-notices.txt)。
