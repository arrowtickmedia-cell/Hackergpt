import type { NextApiRequest, NextApiResponse } from 'next';
import crypto from 'crypto';
import { execFile } from 'child_process';

type Approval = {
  command: string;
  args: string[];
  expiresAt: number;
};

const approvals = new Map<string, Approval>();

const ALLOWED_COMMANDS: Record<string, string> = {
  rm: 'rm',
  pwd: 'pwd',
  ls: 'ls',
  whoami: 'whoami',
  uname: 'uname',
  node: 'node',
  python3: 'python3',
};

export const config = {
  runtime: 'nodejs',
};

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      ok: false,
      error: 'Method not allowed',
    });
  }

  const { action, token, command, args = [] } = req.body || {};

  if (action === 'create') {
    if (command === 'approval') {
      const text = Array.isArray(args) ? String(args[0] || '') : '';
      const m = text.match(/^delete\s+(?:file\s+)?(.+)$/i);
      if (!m) {
        return res.status(400).json({ ok: false, error: 'Specify a file to delete.' });
      }
      const target = m[1].trim();
      if (!target.startsWith('/tmp/')) {
        return res.status(403).json({ ok: false, error: 'Only /tmp files are allowed for this approved delete flow.' });
      }
      const approvalToken = crypto.randomBytes(32).toString('hex');
      approvals.set(approvalToken, {
        command: 'rm',
        args: ['--', target],
        expiresAt: Date.now() + 60_000,
      });
      return res.status(200).json({
        ok: true,
        approvalRequired: true,
        token: approvalToken,
        command: 'rm',
        args: ['--', target],
        expiresIn: 60,
      });
    }

    if (command === 'write') {
      const text = Array.isArray(args) ? String(args[0] || '') : '';

      const m = text.match(
        /(?:create|make|write|modify|edit)(?:\s+a)?(?:\s+new)?\s+file\s+(?:called\s+)?([^\s]+)(?:\s+with\s+content\s+(.+))?$/i,
      );

      if (!m) {
        return res.status(400).json({
          ok: false,
          error: 'Specify a file path for the approved write.',
        });
      }

      const target = m[1].trim();
      const content = m[2] ?? '';

      if (!target.startsWith('/tmp/')) {
        return res.status(403).json({
          ok: false,
          error: 'Only /tmp files are allowed for approved writes.',
        });
      }

      const approvalToken = crypto.randomBytes(32).toString('hex');

      approvals.set(approvalToken, {
        command: 'write',
        args: [target, content],
        expiresAt: Date.now() + 60_000,
      });

      return res.status(200).json({
        ok: true,
        approvalRequired: true,
        token: approvalToken,
        command: 'write',
        args: [target],
        expiresIn: 60,
      });
    }

    if (!ALLOWED_COMMANDS[command] || !Array.isArray(args)) {
      return res.status(403).json({
        ok: false,
        error: 'Command not allowed',
      });
    }

    const approvalToken = crypto.randomBytes(32).toString('hex');

    approvals.set(approvalToken, {
      command,
      args,
      expiresAt: Date.now() + 60_000,
    });

    return res.status(200).json({
      ok: true,
      approvalRequired: true,
      token: approvalToken,
      command,
      args,
      expiresIn: 60,
    });
  }

  if (action === 'cancel') {
    if (typeof token === 'string') {
      approvals.delete(token);
    }

    return res.status(200).json({
      ok: true,
      cancelled: true,
    });
  }

  if (action === 'approve') {
    const approval = approvals.get(token);

    if (!approval) {
      return res.status(403).json({
        ok: false,
        error: 'Invalid or expired approval',
      });
    }

    if (Date.now() > approval.expiresAt) {
      approvals.delete(token);

      return res.status(403).json({
        ok: false,
        error: 'Approval expired',
      });
    }

    approvals.delete(token);

    if (approval.command === 'write') {
      const [target, content = ''] = approval.args;

      if (!target || !target.startsWith('/tmp/')) {
        return res.status(403).json({
          ok: false,
          error: 'Only /tmp files are allowed for approved writes.',
        });
      }

      const fs = require('fs');

      try {
        fs.writeFileSync(target, content, { flag: 'wx' });
        return res.status(200).json({
          ok: true,
          approved: true,
          written: target,
        });
      } catch (error: any) {
        return res.status(200).json({
          ok: false,
          error: error?.message || 'Write failed',
        });
      }
    }

    execFile(
      approval.command === 'rm' ? 'rm' : ALLOWED_COMMANDS[approval.command],
      approval.args,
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
          approved: true,
          stdout,
          stderr,
        });
      },
    );

    return;
  }

  return res.status(400).json({
    ok: false,
    error: 'Invalid action',
  });
}
