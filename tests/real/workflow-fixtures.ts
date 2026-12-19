import type { Cleanup } from './cleanup';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Definition } from '../../src/service/api/workflow';
import type { WorkItem } from '../../src/service/api/workflow-runtime';
import type { Api } from './session';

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
    formPath: '',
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

export async function publish(api: Api, definition: ReturnType<typeof makeDefinition>, defer: (fn: Cleanup) => void) {
  const code = definition.flowCode;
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
      category: String(definition.category),
      file: { name: 'flow.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(definition)) }
    }
  });
  const draft = await findDefinition(false);
  assert.ok(draft);
  await api('workflow/definition/publish/' + draft.id, { method: 'PUT' });

  return draft.id;
}
export function instanceLookup(api: Api, code: string) {
  const instance = async (running: boolean) =>
    (
      await api<WorkItem[]>('workflow/instance/' + (running ? 'pageByRunning' : 'pageByFinish'), {
        params: { flowCode: code }
      })
    ).find(x => x.flowCode === code);
  return instance;
}
