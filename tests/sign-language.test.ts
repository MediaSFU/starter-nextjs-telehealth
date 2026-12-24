import assert from 'node:assert/strict';
import { test } from 'node:test';

import { consultRoomPayload } from '../lib/mediasfu.ts';
import { issueVisitToken, readVisitToken } from '../lib/visit-token.ts';
import { signLanguageProblem, signLanguageSetting } from '../lib/sign-language.ts';

test('sign language is off unless the server sets it, and a typo is named', () => {
  assert.equal(signLanguageSetting(''), null);
  assert.equal(signLanguageSetting(' BSL '), 'bsl');
  assert.throws(() => signLanguageSetting('french'), /SIGN_LANGUAGE must be/);
  assert.equal('signAssist' in consultRoomPayload('Dr Mensah', 30), false);
});

test('the avatar gets a seat of its own, and only asl-both reads the patient', () => {
  const plain = consultRoomPayload('Dr Mensah', 30);
  const asl = consultRoomPayload('Dr Mensah', 30, 'asl');
  assert.equal(asl.capacity, plain.capacity + 1);
  assert.deepEqual(asl.signAssist, { signLanguage: 'ase', signers: [], avatar: true });
  assert.equal(asl.meetingRoomParams.targetResolution, 'QnHD');
  assert.deepEqual(consultRoomPayload('Dr Mensah', 30, 'bsl').signAssist, { signLanguage: 'bfi', signers: [], avatar: true });
  const both = consultRoomPayload('Dr Mensah', 30, 'asl-both');
  assert.deepEqual(both.signAssist, { signLanguage: 'ase', signers: ['guest1'], avatar: true });
  assert.equal(both.meetingRoomParams.targetResolution, 'sd');
});

test('the visit link carries the avatar\'s name, and only when there is an avatar', () => {
  const key = 'k'.repeat(40);
  const visit = { room: 's1a2b3c4', role: 'patient' as const, name: 'Ama', exp: Math.floor(Date.now() / 1000) + 600 };
  assert.equal(readVisitToken(issueVisitToken({ ...visit, avatar: 'signer1' }, key), key)?.avatar, 'signer1');
  assert.equal(readVisitToken(issueVisitToken(visit, key), key)?.avatar, undefined);
});

test('staff read why the avatar cannot come', () => {
  assert.match(signLanguageProblem('SIGN_ASSIST_NOT_ENABLED') ?? '', /not turned on/);
  assert.match(signLanguageProblem('SIGN_ASSIST_PRODUCTION_ONLY') ?? '', /production API key/);
  assert.match(signLanguageProblem('SIGN_CREDITS_REQUIRED') ?? '', /sign credit/);
  assert.match(signLanguageProblem('SIGN_ASSIST_UNAVAILABLE') ?? '', /not available right now/);
  assert.equal(signLanguageProblem('NOT_FOUND'), null);
  assert.equal(signLanguageProblem(undefined), null);
});
