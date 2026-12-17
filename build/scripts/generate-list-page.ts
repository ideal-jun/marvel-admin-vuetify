import { generatePages } from '../plugins/router';
import { scaffoldPage } from './list-page';

const [path, title, option, ...extra] = process.argv.slice(2);
try {
  if (!path || !title || (option && option !== '--dry-run') || extra.length) {
    throw new Error('用法：pnpm gen:page catalog/product 商品 [--dry-run]');
  }
  const source = scaffoldPage('src/views', path, title, option === '--dry-run');
  if (option) {
    console.log(source);
  } else {
    generatePages();
    console.log('已生成 src/views/' + path + '/index.vue，若依菜单组件路径为 ' + path + '/index');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
