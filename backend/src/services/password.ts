import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { config } from '../config/env.js';
import { passwordProblem } from '../../../shared/password-policy.mjs';

export const newPassword = z.string().max(512).superRefine((value, ctx) => {
  const message = passwordProblem(value);
  if (message) ctx.addIssue({ code: 'custom', message });
});

const prefix = 'bcrypt-sha384-v1:';
const prepare = (value: string) => createHash('sha384').update('Inventra/password/v1\0').update(value, 'utf8').digest('base64');
const dummy = bcrypt.hashSync(randomBytes(32).toString('hex'), config.bcryptSaltRounds);

export async function hashPassword(value: string) {
  const problem = passwordProblem(value);
  if (problem) throw new Error(problem);
  return prefix + await bcrypt.hash(prepare(value), config.bcryptSaltRounds);
}

export async function matchesPassword(value: string, stored?: string) {
  const modern = stored?.startsWith(prefix);
  const hash = modern ? stored!.slice(prefix.length) : stored ?? dummy;
  const ok = await bcrypt.compare(modern ? prepare(value) : value, hash);
  return Boolean(stored && ok && (modern || Buffer.byteLength(value) <= 72));
}

export const publicUser = { _id: 1, email: 1, name: 1, role: 1, isActive: 1, createdAt: 1, updatedAt: 1 } as const;
