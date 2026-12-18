import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import type { Category, Definition } from '../../src/service/api/workflow';
import type { Leave, WorkItem } from '../../src/service/api/workflow-runtime';
import type { Api } from './session';

type Menu = { menuId: string; parentId: string; component: string; perms: string };
type Cleanup = () => Promise<void>;

// 注册顺序与创建顺序一致，逆序回收。某项失败仍继续清理其他资源。
export async function withCleanup(run: (defer: (fn: Cleanup) => void) => Promise<void>) {
  const stack: Cleanup[] = [];
  const failures: unknown[] = [];
  try {
    await run(fn => stack.push(fn));
  } catch (error) {
    failures.push(error);
  }
  for (const fn of stack.reverse()) {
    try {
      await fn();
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length) throw new AggregateError(failures, '回归或清理失败，请按运行标识核对测试数据');
}

export function makeDefinition(code: string, category: string, approverId: string) {
  const ids = Array.from({ length: 5 }, () => randomUUID());
  const nodes = ['开始', '申请人', '组长', '部门主管', '结束'];
  return {
    flowCode: code,
    flowName: code,
    category,
    version: '1',
    modelValue: 'CLASSICS',
    formCustom: 'N',
    formPath: '/workflow/leaveEdit/index',
    nodeList: nodes.map((nodeName, i) => {
      const end = i === nodes.length - 1;
      const task = i > 0 && !end;
      const x = 200 + i * 180;
      return {
        nodeCode: ids[i],
        nodeName,
        nodeType: i === 0 ? 0 : end ? 2 : 1,
        nodeRatio: '0',
        formCustom: 'N',
        permissionFlag: task ? (i === 2 ? approverId : 'warmFlowInitiator') : undefined,
        ext: task ? JSON.stringify([{ code: 'ButtonPermissionEnum', value: 'back,termination,copy' }]) : '[]',
        coordinate: x + ',200|' + x + ',200',
        skipList: end
          ? undefined
          : [
              {
                skipType: 'PASS',
                nowNodeCode: ids[i],
                nextNodeCode: ids[i + 1],
                coordinate: x + 50 + ',200;' + (x + 130) + ',200'
              }
            ]
      };
    })
  };
}

export async function provision(api: Api, tag: string, defer: (fn: Cleanup) => void) {
  const menu = await api<Menu[]>('system/menu/list');
  const paths = ['workflow/task/taskWaiting', 'workflow/task/taskFinish', 'workflow/task/taskCopyList'];
  const permitted = menu.filter(
    m => paths.includes(m.component) || ['workflow:instance:query', 'workflow:leave:query'].includes(m.perms)
  );
  assert.ok(
    paths.every(path => permitted.some(m => m.component === path)),
    '缺少任务菜单'
  );
  const menuIds = [...new Set(permitted.flatMap(m => [m.menuId, m.parentId]))];
  const { user } = await api<{ user: { deptId: string } }>('system/user/getInfo');
  const tree = await api<Category[]>('workflow/category/categoryTree');
  let category = tree[0];
  while (category?.children?.length) category = category.children[0];
  assert.ok(category?.id, '需要可用流程分类');
  const role = async () =>
    (await api<{ roleId: string; roleKey: string }[]>('system/role/list', { params: { roleKey: tag } })).find(
      x => x.roleKey === tag
    )?.roleId;
  assert.equal(await role(), undefined);
  defer(async () => {
    const id = await role();
    if (id) await api('system/role/' + id, { method: 'DELETE' });
    assert.equal(await role(), undefined, '测试角色未清理');
  });
  await api('system/role', {
    method: 'POST',
    data: {
      roleName: tag,
      roleKey: tag,
      status: '0',
      roleSort: 2,
      menuIds,
      menuCheckStrictly: true,
      deptCheckStrictly: true,
      dataScope: '5'
    }
  });
  const roleId = await role();
  assert.ok(roleId);
  async function createUser(name: string) {
    const find = async () =>
      (await api<{ userId: string; userName: string }[]>('system/user/list', { params: { userName: name } })).find(
        x => x.userName === name
      )?.userId;
    assert.equal(await find(), undefined);
    defer(async () => {
      const id = await find();
      if (id) await api('system/user/' + id, { method: 'DELETE' });
      assert.equal(await find(), undefined, '测试用户未清理');
    });
    const password = randomBytes(10).toString('hex') + 'Ab7';
    await api('system/user', {
      method: 'POST',
      data: {
        userName: name,
        nickName: name,
        deptId: user.deptId,
        password,
        status: '0',
        roleIds: [roleId],
        postIds: [],
        sex: '2'
      }
    });
    const id = await find();
    assert.ok(id);
    return { name, password, id };
  }
  const approver = await createUser(tag + 'a');
  const recipient = await createUser(tag + 'b');
  const code = 'leave' + tag;
  const definition = makeDefinition(code, category.id, approver.id);
  const findDefinition = async (published: boolean) =>
    (
      await api<Definition[]>('workflow/definition/' + (published ? 'list' : 'unPublishList'), {
        params: { flowCode: code }
      })
    ).find(x => x.flowCode === code);
  assert.ok(!(await findDefinition(true)) && !(await findDefinition(false)));
  defer(async () => {
    const active = await findDefinition(true);
    if (active) await api('workflow/definition/unPublish/' + active.id, { method: 'PUT' });
    const draft = await findDefinition(false);
    if (draft) await api('workflow/definition/' + draft.id, { method: 'DELETE' });
    assert.ok(!(await findDefinition(true)) && !(await findDefinition(false)), '流程定义未清理');
  });
  await api('workflow/definition/importDef', {
    method: 'POST',
    multipart: {
      category: String(category.id),
      file: { name: 'leave.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(definition)) }
    }
  });
  const draft = await findDefinition(false);
  assert.ok(draft);
  await api('workflow/definition/publish/' + draft.id, { method: 'PUT' });

  const instance = async (running: boolean) =>
    (
      await api<WorkItem[]>('workflow/instance/' + (running ? 'pageByRunning' : 'pageByFinish'), {
        params: { flowCode: code }
      })
    ).find(x => x.flowCode === code);
  let leaveId: string | undefined;
  const findLeave = async () =>
    (await api<Leave[]>('workflow/leave/list', { params: { pageNum: 1, pageSize: 100 } })).find(
      x => x.remark === tag && (!leaveId || x.id === leaveId)
    );
  assert.equal(await findLeave(), undefined);
  defer(async () => {
    for (const running of [true, false]) {
      const item = await instance(running);
      if (item && leaveId) assert.equal(item.businessId, leaveId, '实例不属于本次申请');
      if (item)
        await api('workflow/instance/' + (running ? 'deleteByInstanceIds/' : 'deleteHisByInstanceIds/') + item.id, {
          method: 'DELETE'
        });
    }
    const record = await findLeave();
    if (record) await api('workflow/leave/' + record.id, { method: 'DELETE' });
    assert.ok(!(await findLeave()) && !(await instance(true)) && !(await instance(false)), '请假单或实例未清理');
  });
  const leave = await api<Leave>('workflow/leave', {
    method: 'POST',
    data: {
      leaveType: '事假',
      startDate: '2026-12-21 00:00:00',
      endDate: '2026-12-22 00:00:00',
      leaveDays: 2,
      remark: tag,
      flowCode: code
    }
  });
  leaveId = leave.id;
  assert.ok(leave.id && leave.status === 'draft', '草稿创建失败');
  return { approver, recipient, leave, code };
}
