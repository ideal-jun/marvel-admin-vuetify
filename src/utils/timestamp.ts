import dayjs from 'dayjs';

export function formatTimestamp(value: string | number) {
  const time = dayjs(Number(value));
  return value && time.isValid() ? time.format('YYYY-MM-DD HH:mm:ss') : '—';
}
