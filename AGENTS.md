# Marvel Admin Vuetify 项目约定

## 新增或修改管理页面

动手前先读 [管理页布局与示例](docs/pro-table.md) 和 [样式分层](docs/styling-layers.md)。对接接口时保留现有页面的布局、交互和视觉细节。用户有明确要求时按本次要求执行。

- 普通列表、树形表格参考 [系统管理列表](src/views/system/modules/management.vue)。左右分栏参考 [用户管理](src/views/system/user/index.vue)。先看实际实现，按业务需要复用公共组件。
- 页面使用 `ListPageLayout`。筛选放在 `#search`，使用 `ProSearchPanel` 和 `VCol`。日期使用 `VDateInput`，日期范围复用 [DateRange](src/components/advanced/date-range.vue)。弹层放在 `#overlay`，管理页新增和编辑复用基于 `AppDialog` 的 `EditorDialog`，复杂表单按业务独立编写。详见[编辑表单与接口](docs/pro-table.md#编辑表单与接口)。
- 默认插槽直接放 `ProTable`，用 `useProColumns` 管理列，服务端分页用 `useProPagination`。不另写 `VTable`、分页条、筛选卡片或同功能的按钮栏。
- 列表顶部使用 `ProTable.toolbar` 和 `v-model:column-checks`。额外信息、业务操作分别放入 `#toolbarInfo`、`#toolbarActions`。行内复用 `ProTableCell`、`ProTableStatus` 和 `ProTableActions`，保留可用的编辑、删除按钮，低频操作放入 `#more`。
- 表格设置 `height="100%"`，父级提供可收缩的剩余高度。用户管理桌面端左侧默认展开部门树，右侧保留搜索栏和表格，左右独立滚动。窄屏切换为上下布局。禁止用固定表格高度或写死的视口减值来适配页面。
- 直接使用后端接口和动态菜单，保留字符串 ID、权限判断、受保护行禁选和删除确认。页面类型由 `pnpm gen:types` 生成。详见 [菜单与页面类型](README.md#菜单与页面类型)。

## 交付前

- 按 [布局验收清单](docs/pro-table.md#布局验收清单) 实测。改存量页面时在相同窗口尺寸下对比改动前后，检查整页效果，不能只核对组件名称。
- 代码改动运行 `pnpm typecheck`、`pnpm exec tsx --test tests/*.test.ts` 和相关文件的静态检查。改动公共组件时验证实际引用页面并运行 `pnpm build`。说明未能验证的项目。
