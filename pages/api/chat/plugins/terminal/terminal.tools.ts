export type TerminalRisk = 'read' | 'write' | 'destructive';

export type TerminalToolCall = {
  tool:
    | 'filesystem.search'
    | 'filesystem.list'
    | 'filesystem.read'
    | 'project.inspect'
    | 'system.info';
  args: Record<string, string | number | boolean>;
  risk: TerminalRisk;
};

const SAFE_ROOTS = ['/home/kali', '/tmp'];

export const isSafePath = (value: string) =>
  SAFE_ROOTS.some((root) => value === root || value.startsWith(`${root}/`));

export const normalizeFilename = (value: string) =>
  value.trim().replace(/^["']|["']$/g, '').replace(/\?+$/, '').trim();

export const createReadTool = (
  tool: TerminalToolCall['tool'],
  args: Record<string, string | number | boolean>,
): TerminalToolCall => ({
  tool,
  args,
  risk: 'read',
});
