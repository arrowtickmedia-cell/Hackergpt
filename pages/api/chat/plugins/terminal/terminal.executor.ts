import { execFile } from 'child_process';
import type { TerminalToolCall } from './terminal.tools';

type ExecutionResult = {
  ok: boolean;
  tool: string;
  stdout?: string;
  stderr?: string;
  error?: string;
};

const COMMANDS: Record<string, string> = {
  'filesystem.search': 'find',
  'filesystem.list': 'ls',
  'system.info': 'uname',
};

const buildArgs = (plan: TerminalToolCall): string[] => {
  switch (plan.tool) {
    case 'filesystem.search':
      return [
        String(plan.args.root || '/home/kali'),
        '-type',
        'f',
        '-name',
        String(plan.args.name || ''),
        '-not',
        '-path',
        '*/node_modules/*',
        '-not',
        '-path',
        '*/.git/*',
        '-not',
        '-path',
        '*/.next/*',
      ];

    case 'filesystem.list': {
      const path = String(plan.args.path || '.');

      if (path === '/tmp') return ['/tmp'];

      return [path];
    }

    case 'system.info':
      return ['-a'];

    default:
      throw new Error(`Unsupported tool: ${plan.tool}`);
  }
};

export const executeReadOnlyTool = (
  plan: TerminalToolCall,
): Promise<ExecutionResult> => {
  if (plan.risk !== 'read') {
    return Promise.resolve({
      ok: false,
      tool: plan.tool,
      error: 'Only read-only tools can use this executor.',
    });
  }

  const executable = COMMANDS[plan.tool];

  if (!executable) {
    return Promise.resolve({
      ok: false,
      tool: plan.tool,
      error: `No executable registered for ${plan.tool}`,
    });
  }

  const args = buildArgs(plan);

  return new Promise((resolve) => {
    execFile(
      executable,
      args,
      {
        cwd: process.cwd(),
        timeout: 15000,
        maxBuffer: 1024 * 1024,
      },
      (error, stdout, stderr) => {
        if (error) {
          resolve({
            ok: false,
            tool: plan.tool,
            stdout,
            stderr,
            error: error.message,
          });
          return;
        }

        resolve({
          ok: true,
          tool: plan.tool,
          stdout,
          stderr,
        });
      },
    );
  });
};
