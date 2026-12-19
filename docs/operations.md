# 启动、部署与升级

已有可用网关时，先用 `curl -fsS http://127.0.0.1:8080/auth/code` 检查响应中的 `code` 是否为 200，再从[启动前端](#启动前端)开始。下文后端路径相对于 Marvel-Cloud 仓库，前端路径相对于 Marvel Admin 仓库。

## 启动后端

### 准备服务和数据库

对接基线为 Marvel-Cloud，使用 JDK 21 和仓库内的 Maven Wrapper。以下检出命令用于新工作目录。

```sh
git clone https://github.com/ideal-jun/Marvel-Cloud.git
cd Marvel-Cloud
java -version
sh mvnw -v
```

先启动 MySQL 8、Redis 和 Nacos。文件上传需要配置可访问的对象存储，例如 MinIO。可参考后端 `script/docker/docker-compose.yml` 的版本和端口，先复制后端 `script/docker/.env.example` 为同目录的 `.env` 并填写环境参数，使用前检查宿主机网络模式、`/docker` 挂载目录、凭证及数据卷。使用外部 MySQL 保存 Nacos 配置时，为 Nacos 单独初始化对应版本的库。

请先创建空库 `marvel-cloud` 和 `marvel-workflow`，使用 utf8mb4。**仅在首次初始化空库时执行下面的导入**。已有数据库按[升级与回滚](#升级与回滚)处理。

```sh
mysql -u "$DB_USER" -p --database=marvel-cloud < script/sql/marvel-cloud.sql
mysql -u "$DB_USER" -p --database=marvel-workflow < script/sql/marvel-workflow.sql
```

### 配置中心

**仓库默认方式**。检查后端 `pom.xml` 中 dev 环境的 Nacos 地址和认证设置，默认地址为 `127.0.0.1:8848`。在 `public` 命名空间、`DEFAULT_GROUP` 分组发布 `script/config/nacos/` 下的配置，以完整文件名作为 Data ID。

| 配置                                                              | 需要核对的内容                                                              |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `application-common.yml`                                          | Redis、服务间通信、认证与接口加密配置                                       |
| `datasource.yml`                                                  | 系统和资源服务连接 marvel-cloud，工作流连接 marvel-workflow，核对账号与权限 |
| `marvel-gateway.yml`、`marvel-auth.yml`                           | 网关路由、验证码和登录配置                                                  |
| `marvel-system.yml`、`marvel-resource.yml`、`marvel-workflow.yml` | 按各服务的配置导入项发布，检查依赖地址和存储配置                            |

本地联调使用 Nacos 管理配置，各服务保留原生的 spring.config.import。使用环境变量 SPRING_CLOUD_NACOS_PASSWORD 传入本机密码。本地启动的 Java 进程需单独提供 Nacos 模板中引用的环境变量，或在受控环境中发布已填好连接参数的配置。每个服务只启动一个实例。

### 打包与验证

```sh
sh mvnw -Pdev -DskipTests -pl marvel-gateway,marvel-auth,marvel-modules/marvel-system,marvel-modules/marvel-resource,marvel-modules/marvel-workflow -am clean package
```

下表为默认配置方式的启动命令，每条在独立终端执行。先确认系统与认证服务已注册，再通过网关验证登录。

| 服务端口 | 启动命令                                                              | 网关路径                |
| -------- | --------------------------------------------------------------------- | ----------------------- |
| 9201     | `java -jar marvel-modules/marvel-system/target/marvel-system.jar`     | `/system/`、`/monitor/` |
| 9210     | `java -jar marvel-auth/target/marvel-auth.jar`                        | `/auth/`                |
| 9204     | `java -jar marvel-modules/marvel-resource/target/marvel-resource.jar` | `/resource/`            |
| 9205     | `java -jar marvel-modules/marvel-workflow/target/marvel-workflow.jar` | `/workflow/`            |
| 8080     | `java -jar marvel-gateway/target/marvel-gateway.jar`                  | 统一入口                |

检查服务日志与注册中心的健康实例。执行 `curl -fsS http://127.0.0.1:8080/auth/code`。验证码成功后还需登录并检查菜单和用户列表，这两步可以发现系统服务或数据源异常。

## 启动前端

使用 Node.js 24 和 pnpm 11.28.5。在前端根目录创建或编辑 `.env.test.local`，设置 `VITE_SERVICE_BASE_URL=http://127.0.0.1:8080`，保留开发代理 `VITE_HTTP_PROXY=Y`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [开发站点](http://127.0.0.1:9527)，在另一个终端执行 `curl -fsS http://127.0.0.1:9527/proxy-default/auth/code`。若网关直连正常但这里失败，检查开发代理、端口和环境文件。修改环境变量后重启开发服务。

- `VITE_MARVEL_CLIENT_ID` 对应启用密码登录的客户端。`VITE_MARVEL_PUBLIC_KEY` 使用与后端解密私钥配套的公钥。仅在后端关闭接口解密时设置 `VITE_MARVEL_ENCRYPT=N`。
- 同源部署多套应用时为每套应用配置独立的 `VITE_STORAGE_PREFIX`。所有 `VITE_` 变量都会对浏览器可见，勿写入密码、令牌和私钥。

## 生产部署

1. 为目标环境准备独立的数据库、Redis、注册配置和文件存储，替换默认凭证。核对后端 Maven 环境、实际加载的配置与服务发现分组。在内网部署对应版本的 jar，使用进程管理器管理启动、重启和日志。对外仅暴露 HTTPS 入口，限制管理端口访问。
2. 在前端 `.env.prod.local` 覆盖生产参数。以下示例将前端部署在域名根目录，网关由同一站点的 `/api/` 转发。

```dotenv
VITE_BASE_URL=/
VITE_ROUTER_HISTORY_MODE=history
VITE_SERVICE_BASE_URL=/api
VITE_HTTP_PROXY=N
```

3. 执行 `pnpm install --frozen-lockfile` 和 `pnpm build`。将 `dist/` 的内容复制到独立版本目录，令 `/srv/marvel/current` 指向该目录。环境变量在构建时生效。`pnpm preview` 只用于预览产物，联调仍需代理网关。
4. 在已有 HTTPS 的 Nginx `server` 内加入以下配置。`proxy_pass` 末尾的斜杠会移除 `/api/` 前缀。若使用子目录，需同步调整 `VITE_BASE_URL`、静态文件路径及 History 回退地址。

```nginx
root /srv/marvel/current;
location /api/ {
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

5. 执行 `nginx -t`，成功后重新加载。验证 `/api/auth/code` 返回 JSON，登录后刷新 `/system/user`，检查静态资源、部门筛选、受限角色、文件预览与消息流。首页 HTML 需要及时更新，应用通过它检测新版本。上传大小需同时满足 Nginx、网关和资源服务的限制。

## 升级与回滚

1. 记录前后端提交号、Node 和 JDK 版本、配置来源、数据库版本及当前发布目录。备份数据库、对象存储和实际生效的配置，保存旧 jar 与静态产物。在隔离环境验证恢复。
2. 对比后端版本间的配置、接口、权限和菜单变更。按版本顺序审查并执行 `script/sql/update/` 下适用的增量脚本，例如从 6.0.0 到 6.1.0 的 `update_6.0.0-6.1.0.sql`。确认脚本涉及的目标库和执行记录，避免重放。
3. 按新锁文件安装依赖，执行 [README 中的交付检查](../README.md#开发与交付)。核对 `pnpm gen:types` 的差异。按[回归指南](management-checks.md)准备本地截图基准和测试账号，再运行 `pnpm test:real:batch`。写入测试和直接访问数据库的恢复测试仅限隔离测试库。
4. 先在预发布环境验证新后端对旧页面的兼容性。若接口不兼容，安排维护窗口一起切换。切换静态目录时保留旧版本散列资源供已打开的标签页加载。复查登录、菜单、权限、工作流与错误日志。
5. 出现异常时暂停写入。若数据库兼容，切回旧静态目录、旧 jar 和匹配的配置。若数据库不兼容，先核对升级后的新增数据，按演练过的恢复方案回退或修复数据，再恢复应用。重复上线验收并记录结果。

## 故障排查

| 现象                          | 排查顺序                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| 验证码空白、502 或 503        | 依次请求网关和前端代理的验证码地址。检查网关进程、认证服务注册 IP、命名空间和 Redis。               |
| 改了 Nacos 配置仍未生效       | 查看启动参数和日志中的配置来源，检查外部文件覆盖顺序、Data ID、分组及环境。                         |
| 登录失败或反复 401            | 检查响应业务码与消息、客户端状态、公钥和接口加密开关。检查浏览器存储前缀、会话和 Redis。            |
| 菜单缺项、403 或页面找不到    | 查看 `getInfo`、`getRouters` 的实际返回，核对角色权限、组件路径大小写和生成的页面注册表。重新登录。 |
| 刷新子路由 404，接口返回 HTML | 检查 History 回退和 `/api/` 匹配顺序、代理末尾斜杠以及构建时的基础路径。                            |
| 升级后白屏或动态模块加载失败  | 查看失败的 JS 地址与响应类型，检查旧资源是否仍可读取、HTML 缓存和 CDN 版本。                        |
| 上传 413、预览失败            | 检查各层请求体限制、资源服务日志、对象存储地址及浏览器访问权限。                                    |
| 消息延迟或断流                | 在网络面板检查消息流连接，核对代理缓冲、空闲超时和登录状态。                                        |
| 流程页面单独报错              | 检查 workflow 实例与对应数据源，核对网关路由和增量 SQL。                                            |

记录故障时间、版本、页面路径、脱敏请求参数、响应业务码和对应服务日志。分享前移除 Cookie、令牌、验证码与个人信息。
