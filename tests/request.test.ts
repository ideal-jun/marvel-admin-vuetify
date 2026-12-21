import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxiosError, type AxiosAdapter } from 'axios';
import { createRequire } from 'node:module';
import { isServiceSuccess, requestErrorKey } from '../src/service/request/errors';

const { BACKEND_ERROR_CODE, createFlatRequest, createRequest } = createRequire(import.meta.url)(
  '@marvel/axios'
) as typeof import('@marvel/axios');

test('默认请求保留文件表单，普通对象仍按 JSON 发送', async () => {
  const sent: unknown[] = [];
  const request = createFlatRequest({
    adapter: async config => {
      sent.push(config.data);
      return { data: {}, status: 200, statusText: 'OK', config, headers: {} };
    }
  });
  const form = new FormData();
  form.append('file', new Blob(['test']), 'test.txt');
  await request({ url: '/upload', method: 'post', data: form });
  await request({ url: '/save', method: 'post', data: { name: 'test' } });
  assert.equal(sent[0], form);
  assert.equal(sent[1], JSON.stringify({ name: 'test' }));
});

test('批量取消只中止仍在进行的请求，保留调用方的控制权', async () => {
  const signals = new Map<string, AbortSignal>();
  let release!: () => void;
  const slow = new Promise<void>(resolve => {
    release = resolve;
  });
  const request = createFlatRequest({
    adapter: async config => {
      signals.set(config.url!, config.signal as AbortSignal);
      if (config.url === 'fail') throw new AxiosError('failure', 'ERR_NETWORK', config);
      if (config.url === 'pending') await slow;
      return { data: {}, status: 200, statusText: 'OK', config, headers: {} };
    }
  });
  const pending = request({ url: 'pending' });
  const external = new AbortController();
  await request({ url: 'external', signal: external.signal });
  await request({ url: 'success' });
  await request({ url: 'fail' });
  request.cancelAllRequest();
  release();
  assert.equal((await pending).error?.code, 'ERR_CANCELED');
  assert.equal(signals.get('pending')?.aborted, true);
  assert.equal(external.signal.aborted, false);
  assert.equal(signals.get('success')?.aborted, false);
  assert.equal(signals.get('fail')?.aborted, false);
});

function downloadAdapter(data: Blob, status = 200): AxiosAdapter {
  return async config => {
    const response = { data, status, statusText: '', config, headers: { 'content-type': data.type } };
    if (status >= 400) throw new AxiosError('HTTP error', 'ERR_BAD_REQUEST', config, undefined, response);
    return response;
  };
}

test('下载返回业务错误或 HTTP 错误时，统一传递服务端消息且只提示一次', async () => {
  for (const status of [200, 403]) {
    const body = { code: 403, msg: '没有导出权限' };
    const errors: string[] = [];
    const blob = new Blob([JSON.stringify(body)], { type: 'application/json;charset=UTF-8' });
    const request = createFlatRequest<typeof body, unknown, Record<string, never>>(
      { adapter: downloadAdapter(blob, status) },
      {
        isBackendSuccess: response => isServiceSuccess(response.data, true),
        onError(error) {
          errors.push(error.response!.data.msg);
        }
      }
    );
    const result = await request<Blob, 'blob'>({ url: '/export', responseType: 'blob' });
    assert.equal(result.data, null);
    assert.equal(result.error?.code, status === 200 ? BACKEND_ERROR_CODE : 'ERR_BAD_REQUEST');
    assert.deepEqual(errors, [body.msg]);
  }
});

test('普通文件和合法 JSON 附件保持原始 Blob', async () => {
  for (const file of [new Blob(['xlsx']), new Blob(['{"flowCode":"order"}'], { type: 'application/json' })]) {
    const request = createRequest(
      { adapter: downloadAdapter(file) },
      { isBackendSuccess: response => isServiceSuccess(response.data, true) }
    );
    assert.equal(await request<Blob, 'blob'>({ url: '/download', responseType: 'blob' }), file);
  }
});

test('业务错误保留状态，网络异常和超时选择对应的翻译键', () => {
  assert.equal(isServiceSuccess({ code: '200', rows: [] }, false), true);
  assert.equal(isServiceSuccess({ code: '401', msg: '失效' }, true), false);
  assert.equal(isServiceSuccess({ flowCode: 'order' }, false), false);
  assert.equal(requestErrorKey('ERR_NETWORK'), 'request.network');
  assert.equal(requestErrorKey('ECONNABORTED'), 'request.timeout');
  assert.equal(requestErrorKey(undefined, 403), 'request.forbidden');
  assert.equal(requestErrorKey(undefined, 413), 'request.payloadTooLarge');
  assert.equal(requestErrorKey(undefined, 503), 'request.unavailable');
});

test('请求拦截器抛错时也释放控制器', async () => {
  let signal: AbortSignal | undefined;
  const request = createFlatRequest(
    {},
    {
      onRequest(config) {
        signal = config.signal as AbortSignal;
        throw new Error('准备请求失败');
      }
    }
  );
  const result = await request({ url: '/unused' });
  assert.equal(result.error?.message, '准备请求失败');
  request.cancelAllRequest();
  assert.equal(signal?.aborted, false);
});

test('服务端明确标记为附件时，不解析文件中的同名业务字段', async () => {
  const file = new Blob(['{"code":500,"msg":"附件内容"}'], { type: 'application/json' });
  const adapter = downloadAdapter(file);
  const request = createFlatRequest(
    {
      adapter: async config => {
        const response = await adapter(config);
        response.headers['content-disposition'] = 'attachment; filename="file.json"';
        return response;
      }
    },
    { isBackendSuccess: response => isServiceSuccess(response.data, true) }
  );
  const result = await request<Blob, 'blob'>({ url: '/download', responseType: 'blob' });
  assert.equal(result.data, file);
});
