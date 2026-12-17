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
