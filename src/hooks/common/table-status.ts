export type StatusTone = 'success' | 'info' | 'warning' | 'error' | 'muted';

export function taskTone(status: string): StatusTone {
  switch (status) {
    case 'SUCCESS':
      return 'success';
    case 'RUNNING':
      return 'info';
    case 'WAITING':
    case 'RETRY':
      return 'warning';
    case 'FAILED':
    case 'DEAD':
      return 'error';
    default:
      return 'muted';
  }
}

export function flowTone(status: string): StatusTone {
  switch (status) {
    case 'finish':
    case 'pass':
    case 'auto_pass':
      return 'success';
    case 'waiting':
      return 'info';
    case 'pending':
    case 'back':
      return 'warning';
    case 'reject':
    case 'invalid':
    case 'termination':
      return 'error';
    default:
      return 'muted';
  }
}
