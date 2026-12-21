# 启动、部署与升级

前端对接 Marvel-Plus 模块化单体。已启动后端时，检查 `http://127.0.0.1:8080/auth/code` 的业务码为 200 后，直接[启动前端](#启动前端)。

## 启动后端

1. 在 Marvel-Plus 仓库使用 JDK 21，准备 MySQL、Redis 和文件存储。系统管理、资源和工作流共用 `marvel-plus` 数据库。
2. 仅在新建的空库中依次导入 `script/sql/marvel_plus.sql` 和 `script/sql/marvel_workflow.sql`。已有业务数据的库禁止重复初始化。
3. 根据后端 README 和 `marvel-admin/src/main/resources/application-dev.yml` 配置数据源和 Redis，使用环境变量注入凭据。通过后台的文件配置连接独立的 MinIO 桶。
4. 在后端根目录构建并启动唯一的应用。Windows 下用 `mvnw.cmd` 替换 `sh mvnw`。

```sh
sh mvnw -Pdev -DskipTests=false clean verify
java -jar marvel-admin/target/marvel-admin.jar --spring.profiles.active=dev
```

首次从 Cloud 切换时，先停止占用 8080 的旧后端。前端使用 `MARVEL_PLUS_` 隔离浏览器存储，切换后重新登录。

## 启动前端

使用 Node.js 24 和 pnpm 11.28.5。在前端根目录创建或编辑 `.env.test.local`，设置 `VITE_SERVICE_BASE_URL=http://127.0.0.1:8080`，保留开发代理 `VITE_HTTP_PROXY=Y`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [开发站点](http://127.0.0.1:9527)，在另一个终端执行 `curl -fsS http://127.0.0.1:9527/proxy-default/auth/code`。若后端直连正常但这里失败，检查开发代理、端口和环境文件。修改环境变量后重启开发服务。

- `VITE_MARVEL_PUBLIC_KEY` 使用与后端解密私钥配套的公钥（必填，使用对应环境的 MARVEL_API_PUBLIC_KEY）。仅在后端关闭接口解密时设置 `VITE_MARVEL_ENCRYPT=N`。
- 同源部署多套应用时为每套应用配置独立的 `VITE_STORAGE_PREFIX`。所有 `VITE_` 变量都会对浏览器可见，勿写入密码、令牌和私钥。

## 生产部署

1. 为目标环境准备独立的数据库、Redis和文件存储，替换默认凭证。核对后端 Maven 环境、实际加载的配置。在内网部署对应版本的 jar，使用进程管理器管理启动、重启和日志。对外仅暴露 HTTPS 入口，限制管理端口访问。
2. 在前端 `.env.prod.local` 覆盖生产参数。以下示例将前端部署在域名根目录，后端由同一站点的 `/api/` 转发。

```dotenv
VITE_BASE_URL=/
VITE_ROUTER_HISTORY_MODE=history
VITE_SERVICE_BASE_URL=/api
VITE_HTTP_PROXY=N
```

3. 执行 `pnpm install --frozen-lockfile` 和 `pnpm build`。将 `dist/` 的内容复制到独立版本目录，令 `/srv/marvel/current` 指向该目录。环境变量在构建时生效。`pnpm preview` 只用于预览产物，联调仍需代理后端。
4. 文件上传默认单文件 500 MB，单次请求 512 MB，上传超时 10 分钟。调整上限时同步核对 `src/utils/upload.ts`、后端 `spring.servlet.multipart` 和各层代理的请求体限制。请求上限需为 multipart 表单留出额外空间。
5. 在已有 HTTPS 的 Nginx `server` 内加入以下配置。`proxy_pass` 末尾的斜杠会移除 `/api/` 前缀。若使用子目录，需同步调整 `VITE_BASE_URL`、静态文件路径及 History 回退地址。

```nginx
root /srv/marvel/current;
location /api/ {
    client_max_body_size 512m;
    proxy_pass http://127.0.0.1:8080/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 3600s;
}
location = /index.html {
    add_header Cache-Control "no-cache";
}
location /assets/ {
    try_files $uri =404;
    add_header Cache-Control "public, max-age=31536000, immutable";
}
location / {
    try_files $uri $uri/ /index.html;
}
```

6. 执行 `nginx -t`，成功后重新加载。验证 `/api/auth/code` 返回 JSON，登录后刷新 `/system/user`，检查静态资源、部门筛选、受限角色、文件预览与消息流。首页 HTML 需要及时更新，应用通过它检测新版本。上传大小需同时满足 Nginx、后端的限制。

## 升级与回滚

1. 记录前后端提交号、Node 和 JDK 版本、配置来源、数据库版本及当前发布目录。备份数据库、对象存储和实际生效的配置，保存旧 jar 与静态产物。在隔离环境验证恢复。
2. 对比后端版本间的配置、接口、权限和菜单变更。仅执行当前版本需要的增量 SQL，核对目标库和执行记录，避免重放。
3. 按新锁文件安装依赖，执行 [README 中的交付检查](../README.md#开发与交付)。核对 `pnpm gen:types` 的差异。按[回归指南](management-checks.md)准备本地截图基准和测试账号，再运行 `pnpm test:real:batch`。写入测试和直接访问数据库的恢复测试仅限隔离测试库。
4. 先在预发布环境验证新后端对旧页面的兼容性。若接口不兼容，安排维护窗口一起切换。切换静态目录时保留旧版本散列资源供已打开的标签页加载。复查登录、菜单、权限、工作流与错误日志。
5. 出现异常时暂停写入。若数据库兼容，切回旧静态目录、旧 jar 和匹配的配置。若数据库不兼容，先核对升级后的新增数据，按演练过的恢复方案回退或修复数据，再恢复应用。重复上线验收并记录结果。

## 故障排查

| 现象                          | 排查顺序                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| 验证码空白、502 或 503        | 依次请求后端和前端代理的验证码地址。检查单体进程、监听端口和 Redis。                                |
| 改了应用配置仍未生效          | 查看启动参数和日志中的配置来源，检查外部文件覆盖顺序、环境变量及激活的 profile。                    |
| 登录失败或反复 401            | 检查响应业务码与消息、公钥和接口加密开关。检查浏览器存储前缀、会话和 Redis。                        |
| 菜单缺项、403 或页面找不到    | 查看 `getInfo`、`getRouters` 的实际返回，核对角色权限、组件路径大小写和生成的页面注册表。重新登录。 |
| 刷新子路由 404，接口返回 HTML | 检查 History 回退和 `/api/` 匹配顺序、代理末尾斜杠以及构建时的基础路径。                            |
| 升级后白屏或动态模块加载失败  | 查看失败的 JS 地址与响应类型，检查旧资源是否仍可读取、HTML 缓存和 CDN 版本。                        |
| 上传 413、预览失败            | 检查各层请求体限制、资源服务日志、对象存储地址及浏览器访问权限。                                    |
| 消息延迟或断流                | 在网络面板检查消息流连接，核对代理缓冲、空闲超时和登录状态。                                        |
| 流程页面单独报错              | 检查单体工作流模块的日志、流程表和增量 SQL。                                                        |

记录故障时间、版本、页面路径、脱敏请求参数、响应业务码和对应服务日志。分享前移除 Cookie、令牌、验证码与个人信息。
