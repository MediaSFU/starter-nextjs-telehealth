import assert from 'node:assert/strict';
import { test } from 'node:test';

import { consultMinutes, consultRoomPayload, isRejoinSecret, roomsRequest } from '../lib/mediasfu.ts';
import { issueVisitToken, readVisitToken, seatName } from '../lib/visit-token.ts';

const key = 'x'.repeat(40);
const future = Math.floor(Date.now() / 1000) + 600;

test('a visit token round-trips its claims', () => {
  const token = issueVisitToken({ room: 's1a2b3c4', role: 'patient', name: 'Ama', exp: future }, key);
  assert.deepEqual(readVisitToken(token, key), { room: 's1a2b3c4', role: 'patient', name: 'Ama', exp: future });
});

test('tampered, expired, or wrongly signed tokens are refused', () => {
  const token = issueVisitToken({ room: 's1a2b3c4', role: 'patient', name: 'Ama', exp: future }, key);
  const [body, signature] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ room: 's1a2b3c4', role: 'clinician', name: 'Ama', exp: future })).toString('base64url');
  assert.equal(readVisitToken(`${forged}.${signature}`, key), null);
  assert.equal(readVisitToken(`${body}.${signature}x`, key), null);
  assert.equal(readVisitToken(token, 'y'.repeat(40)), null);
  assert.equal(readVisitToken(token, key, (future + 1) * 1000), null);
  assert.equal(readVisitToken('', key), null);
});

test('a short signing secret is rejected', () => {
  assert.throws(() => issueVisitToken({ room: 's1a2b3c4', role: 'patient', name: 'Ama', exp: future }, 'short'), /32 characters/);
});

test('consult rooms are small, low-bandwidth and hosted by the clinician', () => {
  const payload = consultRoomPayload('Dr Kofi Mensah', 500);
  assert.equal(payload.userName, seatName('clinician'));
  assert.equal(payload.displayName, 'Dr Kofi Mensah');
  assert.equal(payload.meetingRoomParams.type, payload.eventType);
  assert.equal(payload.duration, 120);
  assert.equal(payload.capacity, 3);
  assert.equal(payload.meetingRoomParams.targetResolution, 'QnHD');
  assert.equal(consultRoomPayload('DrMensah', 1).duration, 10);
});

test('the length is the same for the room and the links', () => {
  assert.deepEqual([1, 45, 100_000, undefined, 'x'].map(consultMinutes), [10, 45, 120, 30, 30]);
});

test('only a real seat proof is passed on', () => {
  assert.equal(isRejoinSecret('a1'.repeat(32)), true);
  for (const value of [undefined, '', 'a1', 'z'.repeat(64), { length: 64 }]) assert.equal(isRejoinSecret(value), false);
});

test('room requests carry the server key and never a browser origin', async () => {
  process.env.MEDIASFU_API_USERNAME = 'clinicapp';
  process.env.MEDIASFU_API_KEY = 'k'.repeat(64);
  let seen: { url: string; init: RequestInit } | undefined;
  const fakeFetch = (async (url: string, init: RequestInit) => {
    seen = { url, init };
    return new Response(JSON.stringify({ success: true, roomName: 's9z8y7x6' }), { status: 200 });
  }) as unknown as typeof fetch;

  const result = await roomsRequest({ action: 'join', meetingID: 's9z8y7x6', userName: 'Ama' }, { fetchImpl: fakeFetch, idempotencyKey: 'visit-test-1' });
  assert.equal(result.ok, true);
  assert.equal(seen?.url, 'https://mediasfu.com/v1/rooms/');
  const headers = seen?.init.headers as Record<string, string>;
  assert.equal(headers.Authorization, `Bearer clinicapp:${'k'.repeat(64)}`);
  assert.equal(headers['Idempotency-Key'], 'visit-test-1');
  assert.equal(headers.Origin, undefined);
});

test('an upstream error is reported as not ok', async () => {
  const fakeFetch = (async () => new Response(JSON.stringify({ success: false, error: 'Room not found.', code: 'NOT_FOUND' }), { status: 404 })) as unknown as typeof fetch;
  const result = await roomsRequest({ action: 'join', meetingID: 'snope1234', userName: 'Ama' }, { fetchImpl: fakeFetch });
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
  assert.equal(result.data.error, 'Room not found.');
});
