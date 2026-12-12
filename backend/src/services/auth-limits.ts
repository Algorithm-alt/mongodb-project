import { createHash, randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { getDb } from '../database/mongo.js';
import { AppError } from '../middleware/error.js';
import { config } from '../config/env.js';

export const minute = 60_000;
export const hour = 60 * minute;
type Window = { _id: string; revision: string; hits: Date[]; blockedUntil?: Date; cleanupAt: Date };
export const authKey = (scope: string, target: string) => createHash('sha256').update(`${scope}\0${target}`).digest('hex');

export async function securityEvent(action: string, key: string) {
  await getDb().collection('activityLogs').insertOne({
    action: `security.${action}`, entity: { type: 'authentication', id: key }, createdAt: new Date(),
  });
}

export async function throttle(scope: string, target: string, max: number, period: number,
  options: { cooldown?: number; login?: 'success' | 'failure' } = {}) {
  const collection = getDb().collection<Window>('authLimits');
  const _id = authKey(scope, target);
  for (;;) {
    const current = await collection.findOne({ _id });
    const now = Date.now();
    const hits = (current?.hits ?? []).filter(t => +t > now - period);
    const retryAt = Math.max(current?.blockedUntil?.getTime() ?? 0,
      hits.length >= max ? +hits[0] + period : 0,
      hits.length && options.cooldown ? +hits[hits.length - 1] + options.cooldown : 0);
    if (retryAt > now) throw await restricted(scope, _id, retryAt);
    if (options.login === 'success') hits.length = 0;
    else hits.push(new Date(now));
    const blockedUntil = options.login === 'failure' && hits.length >= max ? new Date(now + 15 * minute) : undefined;
    const next = { _id, hits, revision: randomUUID(), ...(blockedUntil && { blockedUntil }), cleanupAt: new Date(now + period + minute) };
    if (current) {
      const result = await collection.replaceOne({ _id, revision: current.revision }, next);
      if (!result.matchedCount) continue;
    } else {
      try { await collection.insertOne(next); }
      catch (err) { if ((err as {code?: number}).code === 11000) continue; throw err; }
    }
    if (blockedUntil) throw await restricted(scope, _id, +blockedUntil);
    return { issuedAt: new Date(now), key: _id };
  }
}

async function restricted(scope: string, key: string, retryAt: number) {
  await securityEvent(`${scope}.restricted`, key);
  const retryAfter = Math.max(1, Math.ceil((retryAt - Date.now()) / 1000));
  return new AppError(429, 'RATE_LIMITED', 'Too many requests. Please try again later.', { retryAfter });
}

export function ipLimit(scope: string, max: number, period: number): RequestHandler {
  return (req, _res, next) => {
    throttle(`${scope}.ip`, req.ip || req.socket.remoteAddress || 'unknown', max, period).then(() => next(), next);
  };
}

export const loginIp = ipLimit('login', config.loginIpLimit, 15 * minute);
