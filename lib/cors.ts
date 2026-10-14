// Lets the Flutter web app (or another front end you own) call /api/join and
// /api/consent from a different origin. List exact origins, comma-separated, in
// ALLOWED_APP_ORIGINS, e.g. "https://consult-app.example.com". Mobile apps
// don't send an Origin header and need no entry.
export function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  const allowed = (process.env.ALLOWED_APP_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export function preflight(request: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}
