export type CapabilityRisk = 'read' | 'write' | 'destructive';

export type TerminalCapability = {
  id: string;
  description: string;
  risk: CapabilityRisk;
  keywords: string[];
};

export const TERMINAL_CAPABILITIES: TerminalCapability[] = [
  {
    id: 'filesystem.search',
    description: 'Search for files and directories',
    risk: 'read',
    keywords: ['find', 'search', 'locate', 'where is', 'path of'],
  },
  {
    id: 'filesystem.list',
    description: 'List files and directories',
    risk: 'read',
    keywords: ['list files', 'show files', 'list folders', 'show folders'],
  },
  {
    id: 'filesystem.cwd',
    description: 'Show current working directory',
    risk: 'read',
    keywords: ['current folder', 'current directory', 'working directory'],
  },
  {
    id: 'system.identity',
    description: 'Show current system user',
    risk: 'read',
    keywords: ['who am i', 'current user'],
  },
  {
    id: 'system.info',
    description: 'Show operating system information',
    risk: 'read',
    keywords: ['system info', 'system information', 'kernel info'],
  },
    {
      id: 'filesystem.write',
      description: 'Create or modify files',
      risk: 'write',
      keywords: [
        'create a file',
        'create new file',
        'create a new file',
        'make a file',
        'write to a file',
        'modify a file',
        'edit a file',
      ],
    },
    {
      id: 'filesystem.delete',
      description: 'Delete files or directories',
      risk: 'destructive',
      keywords: [
        'delete the file',
        'delete a file',
        'delete file',
        'remove the file',
        'remove a file',
        'remove file',
        'delete folder',
        'remove folder',
      ],
    },
];

export function findCapability(message: string): TerminalCapability | null {
  const text = message.toLowerCase().trim();

  for (const capability of TERMINAL_CAPABILITIES) {
    if (capability.keywords.some((keyword) => text.includes(keyword))) {
      return capability;
    }
  }

  return null;
}

export function isReadOnlyCapability(
  capability: TerminalCapability | null,
): boolean {
  return capability?.risk === 'read';
}
