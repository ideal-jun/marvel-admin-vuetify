# 管理页示例与代码生成

## 选择模板

| 需求                       | 可复制的源码                                                      | 现有业务参考                                            |
| -------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------- |
| 增删改查、分页、字典和日期 | [商品列表](product.vue)                                           | [通知公告](../../src/views/system/notice/index.vue)     |
| 层级、上级选择和新增下级   | [分类树表](tree.vue)                                              | [流程分类](../../src/views/workflow/category/index.vue) |
| 左侧部门树与右侧分页       | [部门资产](split.vue)                                             | [用户管理](../../src/views/system/user/index.vue)       |
| 表单联动与权限校验         | [角色编辑器](../../src/views/system/role/modules/role-editor.vue) | [角色管理](../../src/views/system/role/index.vue)       |

示例是参与类型检查的 Vue 源码，放在 `examples/` 下，不注册到业务菜单。可以先运行开发服务器，打开 [ProTable 演示](http://127.0.0.1:9527/examples/pro-table/) 和 [VXE 树表演示](http://127.0.0.1:9527/examples/vxe/) 查看表格交互。生成的管理页面连接实际服务，仓库没有预置商品、分类或资产接口。

## 从模板生成

在前端根目录执行。先预览，确定路径和字段后去掉 `--dry-run`。普通列表可省略 `--template crud`。

```sh
pnpm gen:page sales/order 订单 --dry-run
pnpm gen:page catalog/category 分类 --template tree --dry-run
pnpm gen:page inventory/asset 资产 --template split --dry-run
```

模块名和资源名使用小驼峰。生成器只创建 `src/views/<模块>/<资源>/index.vue` 并刷新路由注册表，不覆盖已有页面或目录。要修改生成后的页面，直接编辑该文件。若依表结构已配置时可直接用下文的 `--from`，两种输入互斥。

### 普通增删改查

以订单为例，生成结果使用 `orderId`、`orderName`、`status`、`remark` 和 `createTime`。按接口字段调整 `fields`、`search`、`columns`。第一列用于删除确认，主键和 `readonly` 字段不参与编辑提交。

| 操作     | 接口                                                  | 权限                                      |
| -------- | ----------------------------------------------------- | ----------------------------------------- |
| 分页查询 | GET `/sales/order/list`，参数 `pageNum`、`pageSize`   | `sales:order:list`                        |
| 详情     | GET `/sales/order/{id}`                               | `sales:order:query`                       |
| 新增     | POST `/sales/order`                                   | `sales:order:add`                         |
| 编辑     | PUT `/sales/order`，包含主键                          | `sales:order:query` 和 `sales:order:edit` |
| 删除     | DELETE `/sales/order/{ids}`，多个字符串 ID 用逗号分隔 | `sales:order:remove`                      |

日期默认发送 `params[beginTime]` 和 `params[endTime]`。如接口要求 `beginCreateTime` 和 `endCreateTime`，同时设置 `dateField: 'createTime'`。不支持日期筛选时移除 `dateLabel`。有内置记录时可设置 `protectedRow: row => row.builtIn === 'Y'`，后端也要保护这些记录。

### 树形表格

分类示例从 `/catalog/category/list` 加载完整列表。每行返回字符串 `categoryId` 和 `parentId`，虚拟根为 `'0'`。第一列 `categoryName` 承载展开按钮。`hierarchy` 同时控制上级选项和新增下级的默认值，编辑时排除自身及子树。只允许选择实际父节点时设置 `requireParent: true`。模板默认关闭批量删除，启用前确认后端的子节点处理策略。

### 左右分栏

资产示例通过 `/system/user/deptTree` 获取部门，测试角色还需具备访问部门树的权限。列表请求为 `/inventory/asset/list`。选中部门后附带字符串 `deptId` 并回到第一页。搜索保留选择，重置同时清除树关键词和部门条件。新增时预填当前部门，编辑时从详情读取。字段用 `kind: 'department'`，展示用的 `deptName` 保持只读。桌面端可折叠左栏，宽度不超过 900px 时切换为上下布局。

### 接入菜单

为订单页配置组件路径 `sales/order/index`，分配菜单与按钮权限，再重新登录。按[布局验收清单](../../docs/pro-table.md#布局验收清单)核对。手工复制文件后执行 `pnpm gen:types` 和 `pnpm typecheck`，检查注册表差异并随页面提交。

## 在管理系统中生成

启动若依 `ruoyi-gen` 服务并确保网关能代理 `/tool/gen`。在「系统工具 → 代码生成」操作，列表对应 `tool/gen/index`，编辑页对应隐藏菜单 `tool/gen/editTable`，路径包含 `:tableId`。页面使用若依菜单和按钮权限。编辑需要 query 和 edit，预览需要 preview，生成 Vuetify 源码还需要 query，下载需要 code。

1. 选择「导入表」，按数据源、表名称和表描述筛选，勾选当前页需要导入的表。导入只创建生成配置。
2. 在「编辑」中填写基本信息、字段配置和生成配置。字段行可勾选必填、新增、编辑、列表和查询。单行编辑弹窗的确认只更新当前表单，点击页面的「保存」才写入后端。
3. 打开「预览」，文件列表里以 `src/views/` 开头的是本项目页面，以 `fm/` 开头的是若依服务端模板。单表可勾选「生成独立编辑表单」，同时生成 `modules/page.ts` 和 `modules/editor.vue`。树表使用带上级选择的公共编辑器，树编码使用主键，父编码可写，名称字段须在列表中显示。
4. 「下载 Vuetify 页面」导出前端 ZIP，保留源码目录。列表工具栏和行内更多菜单的「下载若依 ZIP」使用后端原始下载接口，包含后端代码、SQL 和若依原生前端模板。生成配置里的导出、状态、唯一性和排序选项由后端模板处理。请检查目标路径及接口权限后再合入项目，运行 `pnpm gen:types` 并配置若依菜单。
5. 数据库结构变更后可在更多菜单同步。同步可能移除已删除字段的配置。删除操作只删除生成配置。当前若依后端对表详情限制五秒内重复读取，预览和编辑会短暂复用读取结果。刚保存或同步后再次打开时，页面可能等待几秒再获取新配置。

## 根据若依表配置生成

将若依代码生成服务 `GET /tool/gen/{tableId}` 返回的 JSON 保存到本地。可以用完整响应，也可以只保存 `data` 下的 `info` 和 `rows`。仓库提供[订单配置示例](order.json)，只包含生成页面需要的字段。

```sh
pnpm gen:page --from examples/management/order.json --dry-run
pnpm gen:page --from examples/management/order.json
```

两种生成方式都写入 `src/views/<moduleName>/<businessName>/index.vue`，同一页面选一种即可。生成的 Vue 文件独立维护，运行时不读取配置文件。命令不会连接数据库或调用后端生成接口。

- 使用 `javaField` 作为字段名，按 `rows` 顺序读取 `isQuery`、`isList`、`isRequired`。主键保持字符串。主键和审计字段不进入提交数据。
- `isInsert` 和 `isEdit` 分别决定新增、编辑时显示和提交的字段。仅在一种模式可写时生成 `writeOn`。
- 支持文本、数字、文本域、字典选择。单选和开关使用已有的字典选择组件。请为 select、radio、switch 指定 `dictType`。
- 支持多个只用于查询的 datetime 范围，每个范围使用一个日期控件。若依的 BETWEEN 条件按字段生成参数，例如 createTime 对应 `params[beginCreateTime]` 和 `params[endCreateTime]`。手写页面只设置 `dateLabel` 时仍使用 beginTime 和 endTime。
- 单表和树表以外的模板、复合主键、富文本及文件上传等需要专用编辑控件的字段会提示错误。若依原始预览和下载仍然可用。此时可使用普通列表模板并按业务接入独立编辑器。生成后请核对权限前缀、状态字典、保护行规则和接口路径。
