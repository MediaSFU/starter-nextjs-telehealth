import { NextResponse } from 'next/server';

import { corsHeaders, preflight } from '../../../lib/cors';
import { readVisitToken } from '../../../lib/visit-token';

// Bump when the consent wording in app/visit/[token]/VisitFlow.tsx changes.
const CONSENT_TEXT_VERSION = '2026-10-1';

export const OPTIONS = preflight;

// Records the patient's consent to a video consult. This starter writes one
// JSON line to the server log; send it to your EHR or database instead.
export async function POST(request: Request) {
  const headers = corsHeaders(request);
  const { token, consultConsent, wording } = (await request.json().catch(() => ({}))) as {
    token?: string;
    consultConsent?: boolean;
    wording?: string; // the Flutter app also has a tutoring text
  };
  const claims = token ? readVisitToken(token) : null;
  if (!claims || claims.role !== 'patient') {
    return NextResponse.json({ error: 'This visit link is invalid or has expired.' }, { status: 401, headers });
  }
  if (consultConsent !== true) {
    return NextResponse.json({ error: 'Consent is required to start a video consult.' }, { status: 400, headers });
  }

  console.log(JSON.stringify({
    type: 'consent',
    room: claims.room,
    patient: claims.name,
    consultConsent: true,
    recording: 'off',
    textVersion: wording === 'tutoring' ? `tutoring-${CONSENT_TEXT_VERSION}` : CONSENT_TEXT_VERSION,
    at: new Date().toISOString(),
  }));
  return NextResponse.json({ recorded: true }, { headers });
}
