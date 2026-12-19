import type { BrowserCheck } from './session';
import { withSession } from './session';

export const run: BrowserCheck = (browser, report) =>
  withSession(browser, report, async ({ api }) => {
    await api('workflow/category/categoryTree');
    for (const endpoint of [
      'definition/unPublishList',
      'task/pageByTaskWait',
      'task/pageByTaskFinish',
      'task/pageByTaskCopy',
      'instance/pageByCurrent'
    ]) {
      await api('workflow/' + endpoint, { params: { pageNum: 1, pageSize: 10 } });
    }
    report.pass('流程分类、定义、待办、已办、抄送及我的申请查询');
  });
