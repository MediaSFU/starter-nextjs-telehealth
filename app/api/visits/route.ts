import { randomUUID } from 'node:crypto';
import { isParticipantName } from '../../../lib/participant-name';
import { NextResponse } from 'next/server';

import { consultRoomPayload, roomsRequest } from '../../../lib/mediasfu';
import { issueVisitToken } from '../../../lib/visit-token';

// Clinic desk: create a consult and get one link for the clinician and one for
// the patient. Protected by CLINIC_ACCESS_CODE; replace with your staff login.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    accessCode?: string;
    clinicianName?: string;
    patientName?: string;
    minutes?: number;
  };

  const expectedCode = process.env.CLINIC_ACCESS_CODE ?? '';
  if (expectedCode.length < 8 || body.accessCode !== expectedCode) {
    return NextResponse.json({ error: 'Wrong clinic access code.' }, { status: 401 });
  }

  const clinicianName = String(body.clinicianName ?? '');
  const patientName = String(body.patientName ?? '');
  if (!isParticipantName(clinicianName) || !isParticipantName(patientName) || clinicianName.toLowerCase() === patientName.toLowerCase()) {
    return NextResponse.json({ error: 'Enter two different names of 2–10 letters and digits, starting with a letter. Reserved words are unavailable.' }, { status: 400 });
  }
  const minutes = Number(body.minutes) || 30;

  try {
    const created = await roomsRequest(consultRoomPayload(clinicianName, minutes), { idempotencyKey: `visit-${randomUUID()}` });
    const room = created.data.roomName ?? created.data.meetingID;
    if (!created.ok || !room) {
      return NextResponse.json({ error: created.data.error ?? 'Could not create the consult room.' }, { status: 502 });
    }

    // Links stay valid for the consult plus a 30-minute grace period.
    const exp = Math.floor(Date.now() / 1000) + (minutes + 30) * 60;
    const origin = new URL(request.url).origin;
    return NextResponse.json({
      room,
      clinicianLink: `${origin}/visit/${issueVisitToken({ room, role: 'clinician', name: clinicianName, exp })}`,
      patientLink: `${origin}/visit/${issueVisitToken({ room, role: 'patient', name: patientName, exp })}`,
    });
  } catch (error) {
    console.error('visit create failed', (error as Error).message);
    return NextResponse.json({ error: 'Could not create the consult room.' }, { status: 500 });
  }
}
