# 管理页示例

| 页面需求               | 可直接参考的实现                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| 普通增删改查           | [商品列表模板](product.vue)，含字典、日期范围、分页和编辑弹窗                                                  |
| 树表和新增下级         | [菜单管理](../../src/views/system/menu/index.vue) 和 [列表实现](../../src/views/system/modules/management.vue) |
| 左侧部门树、右侧列表   | [用户管理](../../src/views/system/user/index.vue)                                                              |
| 表单联动和独立校验     | [角色编辑](../../src/views/system/role/modules/role-editor.vue)                                                |
| 独立编辑器配合通用列表 | [通知公告](../../src/views/system/notice/index.vue)                                                            |

## 生成普通列表

在项目根目录运行以下命令。先预览源码，确认后去掉 `--dry-run`。模块名和资源名使用小驼峰。

```sh
pnpm gen:page sales/order 订单 --dry-run
pnpm gen:page sales/order 订单
```

命令以 [product.vue](product.vue) 为模板创建 `src/views/sales/order/index.vue` 并更新页面类型。已有页面和目录不会被覆盖。模板本身只参与类型检查，不进入管理菜单。命令只写前端代码，不创建后端接口和菜单。

1. 对照若依接口调整 `url`、字符串主键 `id` 和权限前缀 `permission`。示例请求 `GET /sales/order/list`（pageNum、pageSize），详情和删除使用 `/sales/order/{id}`，新增和编辑向 `/sales/order` 发 POST 和 PUT。批量删除用逗号分隔 ID。
2. 在 `fields` 声明字段，按编辑顺序排列。主键和 `readonly: true` 的字段不会提交。字典用 `dict` 指定，`choices` 用作后备选项。按接口修改默认的 orderName、status、remark 和 createTime。复杂表单用独立编辑器。
3. 从字段名选择 `search` 和 `columns`，第一列用于删除确认。接口不支持 `params[beginTime]`、`params[endTime]` 时移除 `dateLabel`。需要禁止勾选和删除时可设置 `protectedRow: row => row.builtIn === 'Y'`。
4. 在若依配置菜单组件路径 `sales/order/index`，分配对应的 list、query、add、edit、remove 权限，刷新后按[布局验收清单](../../docs/pro-table.md#布局验收清单)检查。

树形、左右分栏页面请参考上表中的业务实现。它们保留各自的联动和权限规则。

## 根据若依表配置生成

将若依代码生成服务 `GET /gen/{tableId}` 返回的 JSON 保存到本地。可以用完整响应，也可以只保存 `data` 下的 `info` 和 `rows`。仓库提供[订单配置示例](order.json)，只包含生成页面需要的字段。

```sh
pnpm gen:page --from examples/management/order.json --dry-run
pnpm gen:page --from examples/management/order.json
```

两种生成方式都写入 `src/views/<moduleName>/<businessName>/index.vue`，同一页面选一种即可。生成的 Vue 文件独立维护，运行时不读取配置文件。命令不会连接数据库或调用后端生成接口。

- 使用 `javaField` 作为字段名，按 `rows` 顺序读取 `isQuery`、`isList`、`isRequired`。主键保持字符串。主键和审计字段不进入提交数据。
- `isInsert` 和 `isEdit` 分别决定新增、编辑时显示和提交的字段。仅在一种模式可写时生成 `writeOn`。
- 支持文本、数字、文本域、字典选择。单选和开关使用已有的字典选择组件。请为 select、radio、switch 指定 `dictType`。
- 支持一个只用于查询的 datetime 范围。若依的 BETWEEN 条件按字段生成参数，例如 createTime 对应 `params[beginCreateTime]` 和 `params[endCreateTime]`。手写页面只设置 `dateLabel` 时仍使用 beginTime 和 endTime。
- 单表 CRUD 以外的模板、复合主键、多个日期范围和需要专用编辑控件的字段会提示错误。此时可使用普通列表模板并按业务接入独立编辑器。生成后请核对权限前缀、状态字典、保护行规则和接口路径。
