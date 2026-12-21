import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { setupVitePlugins } from './build/plugins';
import { createViteProxy, getBuildTime } from './build/config';

export default defineConfig(configEnv => {
  const viteEnv = loadEnv(configEnv.mode, process.cwd()) as unknown as Env.ImportMeta;

  const buildTime = getBuildTime();

  const enableProxy = configEnv.command === 'serve' && !configEnv.isPreview;

  return {
    base: viteEnv.VITE_BASE_URL,
    resolve: {
      alias: {
        '~': fileURLToPath(new URL('./', import.meta.url)),
        '@': fileURLToPath(new URL('./src', import.meta.url))
      },
      extensions: ['.js', '.json', '.jsx', '.mjs', '.ts', '.tsx', '.vue']
    },
    plugins: setupVitePlugins(viteEnv, buildTime),
    // 提前预构建自动导入的 Vuetify 模块和扫描遗漏的依赖，避免首次进入懒加载路由时整页刷新。
    optimizeDeps: {
      include: [
        'vuetify/components',
        'vuetify/components/*',
        'vuetify/directives',
        'tailwind-merge',
        '@tiptap/pm/tables',
        '@tiptap/pm/history',
        '@tiptap/extension-table'
      ]
    },
    define: {
      BUILD_TIME: JSON.stringify(buildTime)
    },
    server: {
      host: '0.0.0.0',
      port: 9527,
      open: true,
      proxy: createViteProxy(viteEnv, enableProxy),
      watch: {
        // 编辑器/工具有时会写临时文件再原子替换，watch 盯到它们会 EBUSY；忽略掉
        ignored: ['**/*.tmpdir', '**/*.tmp']
      }
    },
    preview: {
      port: 9725
    },
    build: {
      reportCompressedSize: false,
      sourcemap: viteEnv.VITE_SOURCE_MAP === 'Y',
      commonjsOptions: {
        ignoreTryCatch: false
      }
    }
  };
});
