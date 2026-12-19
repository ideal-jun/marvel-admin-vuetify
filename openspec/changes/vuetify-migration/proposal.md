# Proposal

> 本文记录 Marvel Admin Vuetify 迁移到 Vuetify 4 时的设计和实施过程。当前应用外壳见 [BaseLayout](../../../src/layouts/base-layout/index.vue)，标签页使用 [@marvel/materials](../../../packages/materials/src/index.ts) 的 `PageTab`。

## Why

迁移前，项目的 UI 主要使用 naive-ui，而且耦合在三个层面：组件（185 处标签）、主题引擎（`GlobalThemeOverrides` + 4 套 preset JSON）、以及应用外壳（共享组件库的 `AdminLayout` 和布局变量）。团队希望改用 Vuetify 4 获得更完整、更贴近 Material Design 3 的组件与移动端体验，同时把 UnoCSS 升级到 presetWind4（Tailwind v4 语义）。

如果只替换组件标签而保留 naive 的主题引擎与外壳，结果会是两套主题引擎、两套 utility 体系、两套布局滚动容器并存；因此本次一并把外壳交给 Vuetify 布局原语，并用显式契约划定 UnoCSS 与 Vuetify 的职责边界。

## What Changes

- 组件层：约 40 种 naive 组件、185 处出现，全部替换为 Vuetify 4 等价件（`VBtn` / `VTextField` / `VSelect` / `VSwitch` / `VForm` / `VChip` 等）。
- 表单控件统一风格：密度一律 `compact`，支持变体属性的控件一律使用 `variant="outlined"`，与圆角一起由 defaults 集中下发。
- **BREAKING** 应用外壳改由 `VApp`、`VAppBar`、`VNavigationDrawer`、`VMain` 和 `VFooter` 组成。共享组件库仍导出 `AdminLayout`，布局与标签页组件使用 `--marvel-*` CSS 变量。
- **BREAKING** 布局模式：`ThemeLayoutMode` 由 6 值收窄为 `vertical` / `horizontal`；`vertical-mix`、`vertical-hybrid-header-first`、`top-hybrid-sidebar-first`、`top-hybrid-header-first` 移除，连带删除 4 套 preset JSON 中的对应值、2 份语言包中的模式文案、主题抽屉的 6 张布局卡。
- **BREAKING** 滚动模式：`ThemeScrollMode` 的 `wrapper` 移除，只保留 `content`（`VMain` 的语义）。
  主题精度保持不变：`themeRadius` 仍为 0-16px 的数值（组件库的 `rounded` 接受数值并转为像素），不降级为档位。
- 主题：`ThemeSetting` 仍是唯一真源；新增派生到 Vuetify `theme.themes` 的桥；`getNaiveTheme` 由 `getVuetifyTheme` 取代，`naiveThemeOverrides` / `NaiveUIThemeOverride` 移除；面向 UnoCSS 的 CSS 变量（`--primary-500-color` 等）保持不变。
- 命令式服务：保留 `window.$message` / `$dialog` / `$notification` / `$loadingBar` 的调用外观，引擎替换为 `VSnackbarQueue` + 自建 dialog host + nprogress；`$dialog` 的 `onPositiveClick` 回调式写法改为 `await` 式。
- 横向导航：一级项用 `v-for` 渲染 `VBtn`，子级用 `VMenu` + 与侧边栏共用的递归菜单组件；**不做溢出处理**（已知限制，后续再议）。
- UnoCSS：`presetWind3` 升级为 `presetWind4`；theme key 迁移（`boxShadow`→`shadow`、`borderRadius`→`radius`、顶层 `fontSize`→`text`）；删除手写 `reset.css` 改由 wind4 preflights 承担；层序契约写入文档与代码注释。
- 构建：引入 `vite-plugin-vuetify`（SASS 定制 + 按需引入）替代 `NaiveUiResolver`；清除 naive 相关依赖、`locales/naive.ts`、`typings/naive-ui.d.ts`、`components.d.ts` 中的 naive 条目。
- 删除无人使用的 naive 表格基础设施：`useNaiveTable`、`useNaivePaginatedTable`、`TableColumnSetting`、`TableHeaderOperation`；`useNaiveForm` 由 Vuetify `VForm` 的 `validate()` 取代。

## Capabilities

### New Capabilities

- `design-system`: 主题的单一真源与派生链、UnoCSS 与 Vuetify 的层序及职责边界、图标体系、构建产物不包含 naive-ui
- `app-shell`: 两种布局模式（vertical + rail / horizontal）、导航菜单渲染、header/tab/footer 结构、响应式断点统一
- `ui-feedback`: 命令式消息、对话框、加载条在组件外可用的语义与行为

### Modified Capabilities

无。本项目此前没有 `openspec/specs/` 下的既有能力。

## Impact

- 依赖：新增 `vuetify@4.4.0`、`vite-plugin-vuetify`（SASS 依赖待与现有 `sass@1.99` 共存验证）；移除 `naive-ui`。
- 代码：`src/layouts/**`（外壳与菜单）、`src/store/modules/theme/**`、`src/components/**`、`src/views/**`（登录与首页）、`src/styles/**`、`src/locales/**`、`src/typings/**`、`build/plugins/unplugin.ts`、`uno.config.ts`、`packages/uno-preset/**`。
- 影响面：12 个文件约 60 处布局模式引用；11 个文件直接 `import` naive-ui；20 处 `window.$*` 命令式调用。
- 不受影响：`@marvel/materials` 的 PageTab / SimpleScrollbar、`@marvel/hooks` 与 `@marvel/utils`、路由与 store 的数据结构、业务接口层。
- 风险：`vite-plugin-vuetify` 与 UnoCSS 的 SASS/层序共存、`VNavigationDrawer` 的 `rail` 下多层 `VListGroup` 行为，均需在实现前做 spike（见 design.md）。
