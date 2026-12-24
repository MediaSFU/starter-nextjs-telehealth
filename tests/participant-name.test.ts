import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanDisplayName, isParticipantName } from '../lib/participant-name.ts';
import { consultRoomPayload, roomsRequest } from '../lib/mediasfu.ts';
import { issueVisitToken, readVisitToken, seatName } from '../lib/visit-token.ts';

test('participant names enforce backend length, ASCII, first letter and reserved words', () => {
  for (const name of ['Ab', 'DrMensah', 'H123456789']) assert.equal(isParticipantName(name), true, name);
  for (const name of ['', 'A', 'H1234567890', '1Ama', 'Ama Doe', 'Ama-Doe', 'Émile', 'Null', 'RETURN', 'source', 'undefined', 'NaN']) {
    assert.equal(isParticipantName(name), false, name);
  }
  assert.ok(isParticipantName(seatName('clinician')) && isParticipantName(seatName('patient')));
  assert.notEqual(seatName('clinician'), seatName('patient'));
});

test('links carry real names, tidied and at most 80 characters', () => {
  const key = 'k'.repeat(32);
  const issue = (name: string) => issueVisitToken({ room: 's1a2b3c4', role: 'patient', name, exp: 2000000000 }, key);
  for (const name of ['Ama Owusu', "Liam O'Neil", 'Émile', '李小龙']) assert.equal(readVisitToken(issue(name), key)?.name, name);
  for (const name of ['', '  ', ' Ama', 'x'.repeat(81), 'a\nb']) assert.equal(readVisitToken(issue(name), key), null, JSON.stringify(name));
  assert.equal(cleanDisplayName('  Ama \n Owusu '), 'Ama Owusu');
  assert.equal(cleanDisplayName(undefined), '');
});

test('create and join reuse the validated name; invalid names never reach the upstream API', async () => {
  process.env.MEDIASFU_API_USERNAME = 'clinicapp';
  process.env.MEDIASFU_API_KEY = 'k'.repeat(64);
  const bodies: Record<string, unknown>[] = [];
  const fetchImpl = (async (_url: unknown, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    return new Response(JSON.stringify({ success: true, roomName: 's1a2b3c4' }));
  }) as typeof fetch;
  const name = seatName('clinician');
  await roomsRequest(consultRoomPayload('Dr Kofi Mensah', 30), { fetchImpl });
  await roomsRequest({ action: 'join', meetingID: 's1a2b3c4', userName: name }, { fetchImpl });
  assert.equal(bodies[0].userName, bodies[1].userName);
  for (const action of ['create', 'join']) {
    for (const userName of ['LongClinicianName', '0Patient', 'return', 'Am a']) {
      await assert.rejects(roomsRequest({ action, userName }, { fetchImpl }), /2–10/);
    }
  }
  assert.equal(bodies.length, 2);
});
