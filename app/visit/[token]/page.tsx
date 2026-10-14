import { readVisitToken } from '../../../lib/visit-token';
import VisitFlow from './VisitFlow';

export const dynamic = 'force-dynamic';

export default async function VisitPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const claims = readVisitToken(token);

  if (!claims) {
    return (
      <main className="card">
        <h1>This visit link has expired</h1>
        <p>Ask your clinic for a new link.</p>
      </main>
    );
  }

  return <VisitFlow token={token} role={claims.role} name={claims.name} />;
}
