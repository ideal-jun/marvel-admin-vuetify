import { execCommand } from '../shared';

export async function updatePkg(args: string[] = ['--deep', '-u']) {
  await execCommand('ncu', args, { stdio: 'inherit', preferLocal: true, localDir: import.meta.dirname });
}
