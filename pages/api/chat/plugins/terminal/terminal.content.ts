const READ_ONLY_INTENTS: Record<string, string> = {
  'current folder': 'pwd',
  'current directory': 'pwd',
  'working directory': 'pwd',
  'where am i': 'pwd',
  'who am i': 'whoami',
  'system info': 'uname -a',
  'system information': 'uname -a',
  'kernel info': 'uname -a',
  'list files': 'ls',
  'show files': 'ls',
  'show folders': 'ls',
  'list folders': 'ls',
};

const DESTRUCTIVE_WORDS = [
  'delete',
  'remove',
  'erase',
  'destroy',
  'overwrite',
  'modify',
  'install',
  'uninstall',
  'format',
];

type TerminalIntent = {
  approvalRequired: boolean;
  command: string;
  args: string[];
  message?: string;
};

const clean = (value: string) =>
  value
    .trim()
    .replace(/^["'`]|["'`]$/g, '')
    .replace(/\?+$/, '')
    .trim();

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();

const getFilesystemIntent = (message: string): TerminalIntent | null => {
  const text = normalize(message);

  /*
   * /tmp directory listing
   */
  if (
    text.includes('/tmp') &&
    (
      text.includes('kaunsi files') ||
      text.includes('konsi files') ||
      text.includes('which files') ||
      text.includes('list files') ||
      text.includes('show files') ||
      text.includes('files hain') ||
      text.includes('files hai')
    )
  ) {
    return {
      approvalRequired: false,
      command: 'ls',
      args: ['-la', '/tmp'],
      message: 'Listing files in /tmp...',
    };
  }

  /*
   * Current directory TXT files.
   */
  if (
    (
      text.includes('current folder') ||
      text.includes('current directory') ||
      text.includes('working directory')
    ) &&
    (
      text.includes('txt') ||
      text.includes('.txt') ||
      text.includes('text files')
    )
  ) {
    return {
      approvalRequired: false,
      command: 'find',
      args: [
        '.',
        '-maxdepth',
        '1',
        '-type',
        'f',
        '-name',
        '*.txt',
      ],
      message: 'Searching TXT files in the current directory...',
    };
  }

  /*
   * Generic TXT search.
   */
  if (
    (
      text.includes('find all txt') ||
      text.includes('find all .txt') ||
      text.includes('all txt files') ||
      text.includes('all .txt files') ||
      text.includes('txt files search')
    )
  ) {
    return {
      approvalRequired: false,
      command: 'find',
      args: [
        '.',
        '-type',
        'f',
        '-name',
        '*.txt',
        '-not',
        '-path',
        '*/node_modules/*',
        '-not',
        '-path',
        '*/.git/*',
        '-not',
        '-path',
        '*/.next/*',
      ],
      message: 'Searching for TXT files...',
    };
  }

  /*
   * Exact filename search.
   *
   * Examples:
   *   shraddha.txt kaha hai
   *   find all files named shraddha.txt
   *   home directory mein shraddha.txt search karo
   */
  const filenameMatch =
    text.match(
      /(?:find|locate|search|look for).*?(?:file[s]?\s+)?(?:named\s+)?([a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i,
    ) ||
    text.match(
      /^([a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+).*?(?:kaha|where|location|path)/i,
    );

  if (filenameMatch) {
    const filename = clean(filenameMatch[1]);

    if (
      filename &&
      filename.length <= 255 &&
      !filename.includes('/') &&
      !filename.includes('\\')
    ) {
      return {
        approvalRequired: false,
        command: 'find',
        args: [
          '.',
          '-type',
          'f',
          '-name',
          filename,
          '-not',
          '-path',
          '*/node_modules/*',
          '-not',
          '-path',
          '*/.git/*',
          '-not',
          '-path',
          '*/.next/*',
        ],
        message: `Searching for ${filename}...`,
      };
    }
  }

  return null;
};

export const isTerminalIntent = (message: string) => {
  const text = normalize(message);

  if (text.startsWith('/terminal')) return true;

  if (getFilesystemIntent(text)) return true;

  return Object.keys(READ_ONLY_INTENTS).some((intent) =>
    text.includes(intent),
  );
};

export const getTerminalIntent = async (
  message: string,
): Promise<TerminalIntent | null> => {
  const text = normalize(message);

  /*
   * Destructive operations ALWAYS require approval.
   */
  if (DESTRUCTIVE_WORDS.some((word) => text.includes(word))) {
    const match = text.match(
      /^(?:delete|remove|erase)\s+(?:file\s+)?(.+)$/i,
    );

    if (match) {
      return {
        approvalRequired: true,
        command: 'rm',
        args: ['--', clean(match[1])],
        message: 'This action requires your approval before execution.',
      };
    }

    return {
      approvalRequired: true,
      command: 'approval',
      args: [],
      message: 'This action requires your approval before execution.',
    };
  }

  /*
   * Write operations ALWAYS require approval.
   *
   * Phase 6A capability detection identifies these as
   * filesystem.write, while Phase 6B/6C enforce the approval
   * lifecycle before anything is executed.
   */
  const writeCapabilityWords = [
    'create a file',
    'create new file',
    'create a new file',
    'make a file',
    'write to a file',
    'modify a file',
    'edit a file',
  ];

  if (writeCapabilityWords.some((word) => text.includes(word))) {
    return {
      approvalRequired: true,
      command: 'write',
      args: [message],
      message: 'This file write requires your approval before execution.',
    };
  }

  /*
   * Smart filesystem operations.
   */
  const filesystemIntent = getFilesystemIntent(text);

  if (filesystemIntent) {
    return filesystemIntent;
  }

  /*
   * Existing read-only operations.
   */
  for (const [intent, command] of Object.entries(READ_ONLY_INTENTS)) {
    if (text.includes(intent)) {
      const [cmd, ...args] = command.split(' ');

      return {
        approvalRequired: false,
        command: cmd,
        args,
      };
    }
  }

  return null;
};

export const isTerminalCommand = (message: string) => {
  return message.startsWith('/terminal');
};

export const handleTerminalRequest = async (
  lastMessage: any,
  ..._args: any[]
) => {
  const commandText = lastMessage.content
    .replace('/terminal', '')
    .trim();

  const parts = (
    commandText.match(/(?:[^\s"]+|"[^"]*")+/g) || []
  ).map((part: string) => part.replace(/^"(.*)"$/, '$1'));

  const command = parts[0];
  const args = parts.slice(1);

  const response = await fetch('http://localhost:3000/api/terminal', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ command, args }),
  });

  const data = await response.json();

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};
