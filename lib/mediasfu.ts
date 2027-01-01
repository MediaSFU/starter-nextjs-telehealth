import { isParticipantName } from './participant-name.ts';
import { signAssist, type SignLanguage } from './sign-language.ts';
import { seatName } from './visit-token.ts';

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
  code?: string;
  signAssist?: { member?: string }; // the avatar's user name in the room
};

function authorization(): string {
  const username = process.env.MEDIASFU_API_USERNAME;
  const key = process.env.MEDIASFU_API_KEY;
  if (!username || !key) throw new Error('Set MEDIASFU_API_USERNAME and MEDIASFU_API_KEY.');
  return `Bearer ${username}:${key}`;
}

/** The `secret` of an earlier join answer, sent back by someone who returns to the room. */
export const isRejoinSecret = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value);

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

/** 10 to 120 minutes, 30 if nothing usable is given. The room and the links both use it. */
export const consultMinutes = (minutes: unknown) => Math.min(Math.max(Math.round(Number(minutes) || 30), 10), 120);

// A consult room: 1 clinician + 1 patient (+1 spare seat for an interpreter or
// carer), QnHD video so it holds up on weak mobile data. The clinician creates
// the room as `host`, which makes them its host when they join.
// With sign language on, the avatar takes a seat of its own, so the spare one stays free for an interpreter.
export function consultRoomPayload(clinicianName: string, minutes: number, signLanguage: SignLanguage | null = null) {
  return {
    action: 'create',
    userName: seatName('clinician'),
    displayName: clinicianName,
    duration: consultMinutes(minutes),
    capacity: signLanguage ? 4 : 3,
    eventType: 'conference',
    meetingRoomParams: {
      type: 'conference', // MediaSFU needs it here too, the same as eventType
      targetResolution: signLanguage === 'asl-both' ? 'sd' : 'QnHD', // hands need a sharper picture to be read
      screenshareSetting: 'allow',
      chatSetting: 'allow',
    },
    ...(signLanguage ? { signAssist: signAssist(signLanguage, seatName('patient')) } : {}),
  };
}
