# 样式层序与职责边界

本项目同时使用 Vuetify 4 与 UnoCSS（presetWind4）。集成方式对照 Vuetify 官方脚手架
（`pnpm create vuetify --css=unocss-wind4`）的实现，核心是「显式声明层序 + 把 Uno 输出放进自己的层」。

## 层序（public/layers.css）

`index.html` 里最先加载 `public/layers.css`，在任何样式之前固定层顺序：

```css
@layer uno-base; /* Uno reset：最早的归一化 */
@layer uno-theme; /* Uno theme 变量 */
@layer vuetify-core; /* Vuetify reset */
@layer vuetify-components; /* Vuetify 组件样式 */
@layer uno-icons; /* 图标 */
@layer vuetify-overrides;
@layer vuetify-utilities;
@layer uno-shortcuts; /* 项目 shortcuts（flex-center 等） */
@layer uno-default; /* 其余 Uno 工具类：最强 */
@layer vuetify-final;
```

Uno 的输出通过 `uno.config.ts` 的 `outputToCssLayers` 包进 `uno-*` 层（`properties` 层除外，保持不包裹）。

由此得到两条结论：

1. **Uno 的 reset 可以保留**（`presetWind4` 默认开启）：它落在 `uno-base`，层序上低于 `vuetify-core` /
   `vuetify-components`，不会再把 `.v-main` 的 padding 或输入框描边压掉；
2. 业务层工具类（`uno-default`）排在 `vuetify-utilities` 之后，所以同名类冲突时**项目样式生效**。

## 字体（官方方案）

Vuetify 的默认字体是 Roboto，但框架不带字体文件。按官方安装文档采用推荐方案：

- 依赖：`@fontsource/roboto`（dependencies）+ `unplugin-fonts`（devDependencies）；
- `build/plugins/fonts.ts` 里配置 `ViteFonts({ fontsource: { families: [{ name: 'Roboto', weights: [100,300,400,500,700,900], styles: ['normal','italic'] }] } })`；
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

## settings.scss 的两处取值

- `$color-pack: false`：颜色工具类交给 UnoCSS；
- `$utilities` 保持默认开启。官方模板会写 `$utilities: false` 把工具类全交给 Uno，但本项目大量使用 Vuetify
  排版类（`text-body-medium`、`text-title-small` 等），实测关掉后这些类会一起消失（构建产物里计数为 0），
  因此只关颜色、不关 utilities。

## 构建工具

Sass 实现从 `sass` 换成 `sass-embedded`（官方模板的选择，编译更快）。

## 实践建议

- 组件外观优先改 `defaults`（密度、变体、圆角），不要在样式表里改组件内部选择器；
- `themeRadius` 会被组件转成内联 `border-radius`，普通 CSS 覆盖不了它，统一走 defaults；
- 布局不要再依赖「Uno 未分层所以最强」这条旧结论，按 `public/layers.css` 的层序理解优先级。
