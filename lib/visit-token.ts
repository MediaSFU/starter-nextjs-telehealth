import { createHmac, timingSafeEqual } from 'node:crypto';
import { isParticipantName } from './participant-name.ts';

// A visit link carries the room, the person's role and display name, and an
// expiry, signed with VISIT_LINK_SECRET. No database is needed: whoever holds
// a valid link may join that one room in that one role until it expires.

export type VisitRole = 'clinician' | 'patient';

export type VisitClaims = {
  room: string;
  role: VisitRole;
  name: string;
  exp: number; // unix seconds
};

const encode = (value: string) => Buffer.from(value).toString('base64url');
const decode = (value: string) => Buffer.from(value, 'base64url').toString('utf8');

function secret(provided?: string): string {
  const value = provided ?? process.env.VISIT_LINK_SECRET ?? '';
  if (value.length < 32) throw new Error('VISIT_LINK_SECRET must be at least 32 characters.');
  return value;
}

function sign(body: string, key: string): string {
  return createHmac('sha256', key).update(body).digest('base64url');
}

export function issueVisitToken(claims: VisitClaims, key?: string): string {
  const body = encode(JSON.stringify(claims));
  return `${body}.${sign(body, secret(key))}`;
}

export function readVisitToken(token: string, key?: string, now = Date.now()): VisitClaims | null {
  const [body, signature, extra] = String(token ?? '').split('.');
  if (!body || !signature || extra !== undefined) return null;
  const expected = sign(body, secret(key));
  if (signature.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const claims = JSON.parse(decode(body)) as VisitClaims;
    if (!/^[sp][A-Za-z0-9_-]{3,254}$/.test(claims.room)) return null;
    if (claims.role !== 'clinician' && claims.role !== 'patient') return null;
    if (!isParticipantName(claims.name)) return null;
    if (typeof claims.exp !== 'number' || claims.exp * 1000 < now) return null;
    return claims;
  } catch {
    return null;
  }
}
