import type { NextApiRequest, NextApiResponse } from 'next';
import { execFile } from 'child_process';

export const config = {
  runtime: 'nodejs',
};

type TerminalResponse = {
  ok: boolean;
  stdout?: string;
  stderr?: string;
  error?: string;
};

const ALLOWED_COMMANDS: Record<string, string> = {
  pwd: 'pwd',
  ls: 'ls',
  whoami: 'whoami',
  uname: 'uname',
  node: 'node',
  python3: 'python3',
  find: 'find',
};

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<TerminalResponse>,
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      ok: false,
      error: 'Method not allowed',
    });
  }

  const { command, args = [] } = req.body || {};

  if (typeof command !== 'string') {
    return res.status(400).json({
      ok: false,
      error: 'command must be string',
    });
  }

  if (!ALLOWED_COMMANDS[command]) {
    return res.status(403).json({
      ok: false,
      error: `Command not allowed: ${command}`,
    });
  }

  execFile(
    ALLOWED_COMMANDS[command],
    args,
    {
      cwd: process.cwd(),
      timeout: 15000,
    },
    (error, stdout, stderr) => {
      if (error) {
        return res.status(200).json({
          ok: false,
          stdout,
          stderr,
          error: error.message,
        });
      }

      return res.status(200).json({
        ok: true,
        stdout,
        stderr,
      });
    },
  );
}
