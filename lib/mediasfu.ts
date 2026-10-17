import { isParticipantName } from './participant-name.ts';

// Server-only MediaSFU calls. The API key never reaches the browser.

const ROOMS_URL = process.env.MEDIASFU_ROOMS_URL ?? 'https://mediasfu.com/v1/rooms/';

export type RoomResult = {
  success?: boolean;
  roomName?: string;
  meetingID?: string;
  secret?: string;
  link?: string;
  publicURL?: string;
  error?: string;
};

function authorization(): string {
  const username = process.env.MEDIASFU_API_USERNAME;
  const key = process.env.MEDIASFU_API_KEY;
  if (!username || !key) throw new Error('Set MEDIASFU_API_USERNAME and MEDIASFU_API_KEY.');
  return `Bearer ${username}:${key}`;
}

export async function roomsRequest(
  body: Record<string, unknown>,
  { idempotencyKey, fetchImpl = fetch }: { idempotencyKey?: string; fetchImpl?: typeof fetch } = {},
): Promise<{ ok: boolean; status: number; data: RoomResult }> {
  if ((body.action === 'create' || body.action === 'join') && !isParticipantName(body.userName)) {
    throw new Error('Use a name of 2–10 letters and digits, starting with a letter; reserved words are unavailable.');
  }
  const response = await fetchImpl(ROOMS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authorization(),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const data = (await response.json().catch(() => ({}))) as RoomResult;
  return { ok: response.ok && data.success !== false, status: response.status, data };
}

// A consult room: 1 clinician + 1 patient (+1 spare seat for an interpreter or
// carer), QnHD video so it holds up on weak mobile data. The clinician creates
// the room under their own name, which makes them its host when they join.
export function consultRoomPayload(clinicianName: string, minutes: number) {
  return {
    action: 'create',
    userName: clinicianName,
    duration: Math.min(Math.max(Math.round(minutes), 10), 120),
    capacity: 3,
    eventType: 'conference',
    meetingRoomParams: {
      targetResolution: 'QnHD',
      screenshareSetting: 'allow',
      chatSetting: 'allow',
    },
  };
}
