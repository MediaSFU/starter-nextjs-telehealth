import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RETRY_AFTER_MS, leftTheRoom, waitBeforeJoin } from '../lib/host-wait.ts';

test('the first join is immediate; a guest who was turned away waits before every new try', () => {
  assert.equal(waitBeforeJoin(0), 0);
  for (const tries of [1, 2, 50]) assert.equal(waitBeforeJoin(tries), RETRY_AFTER_MS);
  assert.ok(RETRY_AFTER_MS >= 5000);
});

test('someone who left the room is not pulled back in; a refused guest keeps trying', () => {
  assert.equal(leftTheRoom(0, 90_000), false);
  assert.equal(leftTheRoom(1_000, 4_000), false);
  assert.equal(leftTheRoom(1_000, 90_000), true);
});
