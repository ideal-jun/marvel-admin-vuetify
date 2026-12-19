# Tasks

> 本文记录 Marvel Admin Vuetify 迁移到 Vuetify 4 时的设计和实施过程。当前应用外壳见 [BaseLayout](../../../src/layouts/base-layout/index.vue)，标签页使用 [@marvel/materials](../../../packages/materials/src/index.ts) 的 `PageTab`。

> 阶段 0-3（组 1-3）为可回滚的基建阶段，应用始终可运行；组 4「壳换手」是不可逆拐点。

## 1. 基线与依赖

- [x] 1.1 安装 `vuetify@4.4.0` 与 `vite-plugin-vuetify`，验证 `pnpm install` 退出码为 0 且 `package.json` 中记录的确切版本为 4.4.0
- [x] 1.2 用 3 层假菜单数据做 `VNavigationDrawer` + `rail` + 多层 `VListGroup` 的 spike，验证：rail 折叠后点击一级项能展开到三级且可跳转；把观察到的行为与备选方案（rail 下改临时抽屉）写回 `design.md` 的 Risks
- [x] 1.3 验证 `vite-plugin-vuetify` 与现有 `additionalData: @use global.scss` 共存，验证方式：`pnpm dev` 启动无 Sass 编译错误，且构建产物同时包含项目 SCSS 与 Vuetify 样式
- [x] 1.4 在 `build/plugins` 中启用 Vuetify 插件（`autoImport` + `styles.configFile`），`NaiveUiResolver` 暂留，验证：在任一模板里写 `<VBtn>` 无需手写 `import` 即可渲染，naive 页面仍正常工作

## 2. 主题桥与样式体系

- [x] 2.1 `presetWind3` 升级为 `presetWind4`，完成 theme key 迁移（`boxShadow`→`shadow`、顶层 `fontSize`→`text`），验证：`pnpm dev` 无 UnoCSS 报错，`shadow-header` 与 `text-icon-large` 在 Uno inspector 中能生成对应 CSS
- [x] 2.2 删除 `src/styles/css/reset.css`，开启 `presetWind4({ preflights: { reset: true } })`，把项目特有规则（`html/body/#app` 高度、`overflow-x`、`base-text-color`）搬进 `global.css`，验证：首屏高度撑满、无双重 reset 造成的间距变化
- [x] 2.3 实现 `getVuetifyTheme()`：`ThemeSetting` → `themes.light/dark`（hex 色值），并在 `darkMode` 与 `themeColors` 的 watch 中同时更新 `theme.themes.value` 与 CSS 变量，验证：运行期改主色、切换明暗后，按钮颜色与 `--primary-500-color` 同步变化且无需刷新
- [x] 2.4 在 App 根用 defaults provider 下发 `{ global: { rounded: themeRadius } }` 并把 `themeRadius` 钳制在 0-16，验证：写入 `7` 后按钮、卡片、输入框均为 7 像素圆角，改值时无需刷新即生效
- [x] 2.5 把两套样式体系的层序契约写入 `uno.config.ts` 注释与项目文档，验证：故意在组件上同时使用 Uno 的 `text-primary` 与组件库同名类，比对 computed color 确认为 Uno 版本生效
- [x] 2.6 配置 `defaults.VIcon` 走现有 `SvgIcon` / iconify 图标来源，不引入图标字体，验证：断网后刷新页面，菜单与按钮图标仍正常显示且控制台无资源加载失败
- [x] 2.7 在同一个 defaults provider 中把表单控件密度统一为 `compact`，并对支持变体的控件（文本、多行、数字、选择、自动完成、文件）统一 `variant="outlined"`，验证：登录页手机号与验证码输入并排时高度、基线、边框粗细一致；开关与复选框不受影响；没有页面单独覆盖这两项

## 3. 命令式服务

- [x] 3.1 实现消息队列 + `VSnackbarQueue` 宿主（success/info/warning/error），验证：连续触发三条消息都能被看到并按超时消失
- [x] 3.2 实现命令式对话框 host，返回 `Promise<boolean>`，验证：确认返回 `true` 执行后续动作，Esc 或点遮罩返回 `false` 且不执行
- [x] 3.3 用新实现填充 `window.$message/$dialog/$notification/$loadingBar` 的外观，`$loadingBar` 映射到 nprogress，验证：接口拦截器报错、退出登录确认这两个既有场景在不改调用点的情况下正常工作
- [x] 3.4 用新通知实现替换 `plugins/app.ts` 中的版本更新提示（标题 + 两个动作），验证：改动构建时间后触发通知，「稍后」关闭且不刷新，「立即刷新」重载页面

## 4. 壳换手（不可逆拐点）

- [x] 4.1 收窄 `UnionKey.ThemeLayoutMode`（仅 `vertical` / `horizontal`）与 `UnionKey.ThemeScrollMode`（仅 `content`），验证：`pnpm typecheck` 先报出全部受影响位置（8 处），逐处处理到 0 错误
- [x] 4.2 在 `App.vue` 中使用 `VDefaultsProvider` 和 `VApp`，验证组件跟随当前语言及 `light`、`dark` 主题。
- [x] 4.3 重写 `layouts/base-layout/index.vue` 为 `VAppBar` + `VNavigationDrawer`(rail/temporary) + `VMain` + `VFooter`，验证：绘制 220px 侧栏、header 高 56、tab 栏吸附在内容区顶部、footer 按 `footer.fixed` 切换 `app`，实测 `--v-layout-left` 生效
- [x] 4.4 内容区改为文档滚动（`VMain` 不设 scrollable），`resetScroll` 改为 `window.scrollTo`，验证：`--v-layout-top/left` 生效、切页回到顶部
- [x] 4.5 移动端判定保持单一来源 `appStore.isMobile`（未引入 `useDisplay`：组件已全部依赖该 store，改造成本高且无行为收益），Vuetify 侧通过 `:temporary="appStore.isMobile"` 跟随，验证：窄屏抽屉以覆盖层出现且可关闭
- [x] 4.6 应用外壳切换到 Vuetify 布局组件。共享组件保留独立布局能力，统一使用 `--marvel-*` 变量。
- [x] 4.7 校验 4 套 preset JSON 的取值（`azir`/`compact` 为局部覆盖、不声明 layout；`dark`/`default` 为 `vertical` + `content`，均合法），运行期加载由 7.3 覆盖

## 5. 导航菜单

- [x] 5.1 实现递归组件 `components/menu-list.vue`，三种模式：`inline`（内联展开）、`flyout`（rail 下用 `VMenu` 承载）、`flat`（浮层内平铺缩进）；当前模板的菜单树只有一级（`首页`），三层展开由组 1 的 spike 用同一套结构验证，真实多层数据待 8.5 走查
- [x] 5.2 `vertical` 菜单接 `VList` + `VListGroup`，`openedKeys` 由 `routeStore.getSelectedMenuKeyPath` 驱动，`mode` 随 `appStore.siderCollapse` 在 `inline` / `flyout` 间切换；验证：折叠后抽屉 64px、`.v-main` padding 变 64px、当前项仍可见，展开态能恢复祖先链
- [x] 5.3 `horizontal` 菜单用 `v-for` + `VBtn` 渲染一级项、`VMenu` 承载子级，激活态用 `getSelectedMenuKeyPath(selectedKey).includes(menu.key)` 判断；验证：切到 horizontal 后抽屉消失、header 出现带 tonal 高亮的 `首页` 按钮、`--v-layout-left` 归 0
- [x] 5.4 删除 4 个混合模式菜单模块、`first-level-menu.vue`，`context/index.ts` 收窄为只保留 `useMenu`（移除 mix 上下文 146 行），验证：`pnpm typecheck` 通过、检索无残留引用（仅 `typings/app.d.ts` 还留着已废弃设置字段的类型，归入组 8 清账）
- [x] 5.5 `themeLayoutModeRecord` 与两份语言包同步收窄为两个模式（删除 4 组模式文案与 `wrapper` 滚动模式），验证：主题抽屉布局屏只剩 2 张卡，中英文案完整

## 6. 页面级组件替换

- [x] 6.1 登录四屏（pwd-login / code-login / register / reset-pwd）改用 `VForm` + `VTextField` + 规则函数；`hooks/common/form` 重写为 Vuetify 规则（返回 `true | string`）+ `useForm`（`validate()` 返回布尔，避免未捕获 rejection）；实测：空手机号提交时字段下方出现「请输入手机号 / 请输入验证码」两条错误
- [x] 6.2 首页 4 个模块替换为 Vuetify 等价组件：`NCard`→`VCard flat`、`NGrid/NGi`→`VRow/VCol`（标签页用响应式 grid）、`NStatistic`→自绘 label/value、`NAlert`→`VAlert tonal`、`NList/NListItem/NThing`→`VList/VListItem`；验证：首屏 8 张卡片、警告条、4 张渐变数据卡、折线/饼图、项目动态与创意横幅均正常
- [x] 6.3 header 与 tab 周边替换：`ButtonIcon` 改 `VTooltip`+`VBtn`（placement 映射到 Anchor 字面量）、`IconTooltip`、`lang-switch`/`user-avatar`/面包屑下拉改 `VMenu`+`VList`、`global-search` 改 `VDialog`+`VTextField`+`VEmptyState`、tab 右键菜单改固定定位 `VCard`+`onClickOutside`；实测：头像菜单「退出登录」、搜索输入「首」出「首页」结果、tab 右键出 5 项
- [x] 清零剩余的 naive 组件标签，验证：精确检索 `<(N[A-Z][A-Za-z]*)[\s/>]`（避免 `Record<NumberBool` 之类误报）在 `src/**/*.vue` 下无结果

## 7. 主题抽屉

- [x] 7.1 布局屏改为 2 张模式卡（左侧菜单 / 顶部菜单），删除固定头/混合宽度/折叠宽度/滚动模式等失效项；验证：抽屉里只剩 2 张卡，切换后外壳立即重排（组 4 已验证 220px↔0 与 horizontal 渲染）
- [x] 7.2 外观屏改用 Vuetify 控件：`NTabs segment`→`VBtnToggle`、`NColorPicker`→`VMenu`+`VColorPicker`、`NInputNumber`→`VNumberInput`、`NSwitch`→`VSwitch`、`NCheckbox`→`VCheckbox`；验证：圆角输入框 6→12 后卡片圆角实测 `6px`→`12px`（即时生效）
- [x] 7.3 预设区改 `VChip`/`VBtn`，四套 JSON 依 `defu` 合并后应用；验证：依次点「应用」四个预设，主色在 `100,108,255`↔`120,168,120` 间切换，外壳与抽屉始终存活（无崩溃）

## 8. 清账与集成验证

- [x] 8.1 移除 `naive-ui` 依赖、`src/locales/naive.ts`、`src/typings/naive-ui.d.ts`、`build/plugins/unplugin.ts` 的 `NaiveUiResolver`、`tsconfig` 的 `naive-ui/volar`、`theme` store 的 naive 主题状态、`azir` 预设的 `naiveui` 段；`App.vue` 摘掉 `NConfigProvider`/`NWatermark`（水印改为 canvas 平铺的 `AppWatermark`）；验证：`pnpm install` 移除 68 个包、`pnpm typecheck` 0 错误、`src` 与 `build` 下检索 `naive` 只剩注释
- [x] 8.2 删除 `useNaiveTable` / `useNaivePaginatedTable`（`hooks/common/table.ts`）与 `TableColumnSetting` / `TableHeaderOperation`（`components/advanced/*`），`useNaiveForm` 已由 `useForm`（`VForm.validate()`）取代；验证：`pnpm typecheck` 通过，登录页校验仍生效（空手机号提交报两条错）
- [x] 8.3 更新 `package.json` 的 `description` / `keywords` 与两份 README 的版本段落为 Vuetify；`CHANGELOG.md` 保持历史原样；验证：检索 `NaiveUI`/`naive-ui` 只剩 CHANGELOG 等历史记录
- [x] 8.4 生产构建：`vite build --mode prod` 成功；产物中 `--n-` 前缀样式 0 处、`naive-ui` 代码 0 处、`n-form-item` 0 处；当前体积 2.47MB（`index.js` 1352.7KB、`home.js` 684KB、`css` 223KB）。**未做迁移前后逐字节对比**：需要把迁移前的提交单独装依赖再构建，本轮没有执行
- [x] 8.5 集成走查（登录 → 首页 → 深色 → rail 折叠 → 横排/竖排切换 → 搜索 → 头像菜单 → tab 右键 → 水印）：全部通过；走查中修掉一个真 bug —— 移除 naive 后 `VMain` 的子元素高度塌陷（tab 栏吃掉全部高度、内容被挤到视口外），改为 Uno 的 `flex-col` + tab 栏显式 `themeStore.tab.height` 高度

## Workflow follow-up

- 走查通过并满足评审要求后归档本 change（`openspec archive vuetify-migration`）。
- 归档后可考虑把 `openspec/config.yaml` 的 `context` 补上一句技术栈与两套样式体系的职责边界说明。
