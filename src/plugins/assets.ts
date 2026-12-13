// @ts-expect-error ignore type error of svg icons
import 'virtual:svg-icons-register';
import 'uno.css';
import '../styles/css/global.css';

// Roboto 字体：显式引入 latin 子集与实际用到的字重（400/500/600/700），
// 不再用 unplugin-fonts 的「全字重 × italic × 全语种子集」生成（产物里曾达 192 个字体文件）。
// 新增字重时在此追加对应 css 文件即可。
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-600.css';
import '@fontsource/roboto/latin-700.css';
import '@fontsource/roboto-mono/latin-400.css';
