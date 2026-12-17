import type { CacheSnapshot } from '@/service/api/monitor/cache';
export function commandRows(stats: CacheSnapshot['commandStats']) {
  const commands = stats
    .map(({ name, value }) => ({ name, calls: Number(value) }))
    .filter(c => Number.isFinite(c.calls) && c.calls >= 0);
  const total = commands.reduce((sum, c) => sum + c.calls, 0);
  return commands.sort((a, b) => b.calls - a.calls).map(c => ({ ...c, percent: total ? (100 * c.calls) / total : 0 }));
}
export function hitRate(info: CacheSnapshot['info']) {
  const hits = Number(info.keyspace_hits),
    total = hits + Number(info.keyspace_misses);
  return total > 0 ? ((100 * hits) / total).toFixed(1) + '%' : '—';
}
