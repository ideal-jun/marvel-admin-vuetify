# 样式层序与职责边界

本项目同时使用 Vuetify 4 与 UnoCSS（presetWind4）。集成方式对照 Vuetify 官方脚手架
（`pnpm create vuetify --css=unocss-wind4`）的实现，核心是「显式声明层序 + 把 Uno 输出放进自己的层」。

## 层序（public/layers.css）

`index.html` 里最先加载 `public/layers.css`，在任何样式之前固定层顺序：

```css
@layer uno-base; /* Uno 基础层，已关闭 reset */
@layer uno-theme; /* Uno theme 变量 */
@layer vuetify-core; /* Vuetify reset */
@layer vuetify-components; /* Vuetify 组件样式 */
@layer uno-icons; /* 图标 */
@layer vuetify-overrides;
@layer vuetify-utilities;
@layer uno-shortcuts; /* 项目 shortcuts（flex-center 等） */
@layer uno-default; /* 其余 Uno 工具类 */
@layer vuetify-final;
```

Uno 的输出通过 `uno.config.ts` 的 `outputToCssLayers` 包进 `uno-*` 层，其中 `properties` 与 `vuetify-overrides` 保持原名。

项目使用 [Vuetify 的 presetWind4 集成方案](https://vuetifyjs.com/en/features/css-utilities/unocss-tailwind-preset/)。在 `presetWind4` 中设置 `preflights.reset: false`，由 Vuetify 提供基础样式。明暗变体使用 `.v-theme--light` 和 `.v-theme--dark`，断点来自 `src/theme/breakpoints.ts`。

## 主题颜色

- `src/styles/settings.scss` 关闭 Sass 的 `$color-pack` 和 `$utilities`。`src/plugins/vuetify.ts` 关闭运行时的 `theme.utilities`。Vuetify 仍负责计算主题色、色阶及对应的前景色。
- `uno.config.ts` 在 `theme.colors` 中引用 `rgb(var(--v-theme-…))`。组件通过 `color` 属性动态生成的背景、文本和边框类列入 `safelist`。透明度、悬停和响应式变体按模板中出现的完整类名生成。
- `uno.config.ts` 通过 `preflights` 在 `vuetify-overrides` 层为实色背景应用对应的 `on-*` 前景色与悬停遮罩系数。显式的 `text-*` 可覆盖默认前景色。透明背景如 `bg-primary/10` 不会自动修改文字颜色。
- Wind4 的渐变引用 `--colors-*`。在局部主题边界重新绑定这些变量，让深色侧栏等区域的 `from-surface` 跟随自身背景。
- 如果新增主题颜色角色，在 Vuetify 定义色值后，只需在 `uno.config.ts` 的 `themeRoles` 中加入名称，前景色、局部主题变量和动态类会一起生成。
- `build/config/uno.ts` 从 `unocss-preset-vuetify` 读取 MD3 排版、圆角和阴影配置并生成 UnoCSS 规则。圆角和阴影的动态类也列入 `safelist`。

## 页面、卡片与表单

- 页面用 `flex flex-col gap-4` 管理区块间距。用一个 `VRow` 容纳可换行的多组 `VCol`。默认 `comfortable` 密度提供 16px 间距，相邻 `VRow` 自带外边距，避免与父级 `gap` 叠加。
- 页面卡片使用 `VCard` 的原生阴影与主题圆角。标题放在 `VCardItem` 或 `VCardTitle`，正文使用 `VCardText` 的 16px 内边距。图表的画布放在正文内，数据表格可以直接放在卡片里以便横向滚动。小控件之间用 `gap-2`。
- 表单的密度、颜色和提示信息显示方式在 `src/plugins/vuetify.ts` 统一配置。默认 `hideDetails: 'auto'` 在有校验消息时显示详情，空白状态不占位。
- 管理页的局部默认值见 [form-defaults.ts](../src/theme/form-defaults.ts)。ProSearchPanel 内的文本、选择和自动补全默认可清空。编辑表单用 `<VDefaultsProvider :defaults="editDefaults">` 包裹 VForm，VRow 采用 comfortable 密度，字段间距为 16px，表单按需显示校验提示，必填字段通过 required 标识。特殊字段可单独覆盖。
- 侧栏和筛选面板使用 Vuetify Display 的 `md` 分界，宽度小于 960px 时采用移动布局。修改断点时保持 `src/theme/breakpoints.ts` 和 `src/styles/settings.scss` 的 Sass 断点一致。

## 字体（官方方案）

Vuetify 的默认字体是 Roboto，但框架不带字体文件。按官方安装文档采用推荐方案：

- 依赖：`@fontsource/roboto`（dependencies）+ `unplugin-fonts`（devDependencies）；
- `build/plugins/vuetify.ts` 里配置 `Fonts({ fontsource: { families: [{ name: 'Roboto', weights: [100,300,400,500,700,900], styles: ['normal','italic'] }] } })`；
- `src/main.ts` 里 `import 'unfonts.css'`。

字体族本身由 UnoCSS 的 `theme.font` 生成 CSS 变量（`--font-body` / `--font-heading` / `--font-mono`），
再由 `src/styles/settings.scss` 交给 Vuetify：

```scss
@use 'vuetify/settings' with (
  $heading-font-family: var(--font-heading),
  $body-font-family: var(--font-body)
);
```

`--font-*` 是按需生成的（`preflights.theme: 'on-demand'`），而 SCSS 只是字符串引用，Uno 看不到依赖关系，
所以 `uno.config.ts` 的 `safelist` 里必须保留 `font-heading` / `font-body` / `font-mono`。

## 构建工具

Sass 实现从 `sass` 换成 `sass-embedded`（官方模板的选择，编译更快）。

## 实践建议

- 组件外观优先改 `defaults`（密度、变体、圆角），不要在样式表里改组件内部选择器；
- `themeRadius` 会被组件转成内联 `border-radius`，普通 CSS 覆盖不了它，统一走 defaults；
- 布局不要再依赖「Uno 未分层所以最强」这条旧结论，按 `public/layers.css` 的层序理解优先级。
