import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isParticipantName } from '../lib/participant-name.ts';
import { consultRoomPayload, roomsRequest } from '../lib/mediasfu.ts';
import { issueVisitToken, readVisitToken } from '../lib/visit-token.ts';

test('participant names enforce backend length, ASCII, first letter and reserved words', () => {
  for (const name of ['Ab', 'DrMensah', 'H123456789']) assert.equal(isParticipantName(name), true, name);
  for (const name of ['', 'A', 'H1234567890', '1Ama', 'Ama Doe', 'Ama-Doe', 'Émile', 'Null', 'RETURN', 'source', 'undefined', 'NaN']) {
    assert.equal(isParticipantName(name), false, name);
    const token = issueVisitToken({ room: 's1a2b3c4', role: 'patient', name, exp: 2000000000 }, 'k'.repeat(32));
    assert.equal(readVisitToken(token, 'k'.repeat(32)), null, 'signed invalid names cannot reach join');
  }
});

test('create and join reuse the validated name; invalid names never reach the upstream API', async () => {
  process.env.MEDIASFU_API_USERNAME = 'clinicapp';
  process.env.MEDIASFU_API_KEY = 'k'.repeat(64);
  const bodies: Record<string, unknown>[] = [];
  const fetchImpl = (async (_url: unknown, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    return new Response(JSON.stringify({ success: true, roomName: 's1a2b3c4' }));
  }) as typeof fetch;
  const name = 'DrMensah';
  await roomsRequest(consultRoomPayload(name, 30), { fetchImpl });
  await roomsRequest({ action: 'join', meetingID: 's1a2b3c4', userName: name }, { fetchImpl });
  assert.equal(bodies[0].userName, bodies[1].userName);
  for (const action of ['create', 'join']) {
    for (const userName of ['LongClinicianName', '0Patient', 'return', 'Am a']) {
      await assert.rejects(roomsRequest({ action, userName }, { fetchImpl }), /2–10/);
    }
  }
  assert.equal(bodies.length, 2);
});
