// 后端以注释发送心跳，以独立的 message 事件通知连接被替换。
export async function readMessageStream(stream: ReadableStream<Uint8Array>, notify: (workflow: boolean) => void) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return 'closed';
      pending += decoder.decode(value, { stream: true });
      const events = pending.split(/\r?\n\r?\n/);
      pending = events.pop()!;
      for (const event of events) {
        const data = event.split(/\r?\n/).filter(line => line.startsWith('data:'));
        if (data.length === 1 && data[0].slice(5).trim() === 'kicked') return 'kicked';
        if (!data.length) continue;
        let workflow = false;
        try {
          const payload = JSON.parse(data.map(line => line.slice(5)).join('\n'));
          workflow = payload?.type === 'workflow' || payload?.source === 'workflow';
        } catch {
          // 旧版纯文本消息仅刷新收件箱。
        }
        notify(workflow);
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
