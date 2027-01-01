import { randomUUID } from 'node:crypto';
import { cleanDisplayName } from '../../../lib/participant-name';
import { NextResponse } from 'next/server';

import { consultMinutes, consultRoomPayload, roomsRequest } from '../../../lib/mediasfu';
import { signLanguageProblem, signLanguageSetting } from '../../../lib/sign-language';
import { issueVisitToken } from '../../../lib/visit-token';

// Clinic desk: create a consult and get one link for the clinician and one for
// the patient. Protected by CLINIC_ACCESS_CODE; replace with your staff login.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    accessCode?: string;
    clinicianName?: string;
    patientName?: string;
    minutes?: number;
    signLanguage?: boolean;
  };

  const expectedCode = process.env.CLINIC_ACCESS_CODE ?? '';
  if (expectedCode.length < 8 || body.accessCode !== expectedCode) {
    return NextResponse.json({ error: 'Wrong clinic access code.' }, { status: 401 });
  }

  const clinicianName = cleanDisplayName(body.clinicianName);
  const patientName = cleanDisplayName(body.patientName);
  if (!clinicianName || !patientName) {
    return NextResponse.json({ error: 'Enter the clinician and the patient name.' }, { status: 400 });
  }
  const minutes = consultMinutes(body.minutes);

  try {
    const signLanguage = body.signLanguage === true ? signLanguageSetting() : null;
    if (body.signLanguage === true && !signLanguage) {
      return NextResponse.json({ error: 'Sign language is not set up here. Set SIGN_LANGUAGE on the server.' }, { status: 400 });
    }
    const created = await roomsRequest(consultRoomPayload(clinicianName, minutes, signLanguage), { idempotencyKey: `visit-${randomUUID()}` });
    const room = created.data.roomName ?? created.data.meetingID;
    if (!created.ok || !room) {
      return NextResponse.json({ error: signLanguageProblem(created.data.code) ?? created.data.error ?? 'Could not create the consult room.' }, { status: 502 });
    }

    // Links stay valid for the consult plus a 30-minute grace period.
    const exp = Math.floor(Date.now() / 1000) + (minutes + 30) * 60;
    const origin = new URL(request.url).origin;
    const avatar = created.data.signAssist?.member;
    const visit = { room, exp, ...(avatar ? { avatar } : {}) };
    return NextResponse.json({
      room,
      clinicianLink: `${origin}/visit/${issueVisitToken({ ...visit, role: 'clinician', name: clinicianName })}`,
      patientLink: `${origin}/visit/${issueVisitToken({ ...visit, role: 'patient', name: patientName })}`,
    });
  } catch (error) {
    console.error('visit create failed', (error as Error).message);
    return NextResponse.json({ error: 'Could not create the consult room.' }, { status: 500 });
  }
}
