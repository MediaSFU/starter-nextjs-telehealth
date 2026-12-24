import { NextResponse } from 'next/server';

import { roomsRequest } from '../../../lib/mediasfu';
import { corsHeaders, preflight } from '../../../lib/cors';
import { readVisitToken, seatName } from '../../../lib/visit-token';

export const OPTIONS = preflight;

// The room component calls this instead of MediaSFU. The visit link decides
// which room and name are used; anything the browser sends besides the token
// is ignored.
export async function POST(request: Request) {
  const headers = corsHeaders(request);
  const { token } = (await request.json().catch(() => ({}))) as { token?: string };
  const claims = token ? readVisitToken(token) : null;
  if (!claims) {
    return NextResponse.json({ success: false, data: { error: 'This visit link is invalid or has expired.' } }, { status: 401, headers });
  }

  try {
    const joined = await roomsRequest({
      action: 'join',
      meetingID: claims.room,
      userName: seatName(claims.role),
      displayName: claims.name,
    });
    if (!joined.ok) {
      return NextResponse.json({ success: false, data: { error: joined.data.error ?? 'Could not join the consult.' } }, { status: joined.status || 502, headers });
    }
    return NextResponse.json({ success: true, data: joined.data }, { headers });
  } catch (error) {
    console.error('visit join failed', (error as Error).message);
    return NextResponse.json({ success: false, data: { error: 'Could not join the consult.' } }, { status: 500, headers });
  }
}
