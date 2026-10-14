'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';

import type { VisitRole } from '../../../lib/visit-token';

// The MediaSFU room uses browser APIs only, so it loads on the client.
const ConsultRoom = dynamic(() => import('./ConsultRoom'), {
  ssr: false,
  loading: () => <p className="card">Connecting…</p>,
});

type Step = 'consent' | 'ready' | 'room';

export default function VisitFlow({ token, role, name }: { token: string; role: VisitRole; name: string }) {
  const [step, setStep] = useState<Step>(role === 'patient' ? 'consent' : 'ready');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');

  async function giveConsent() {
    setError('');
    const response = await fetch('/api/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, consultConsent: agreed }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? 'Could not save your consent. Try again.');
      return;
    }
    setStep('ready');
  }

  if (step === 'room') return <ConsultRoom token={token} name={name} />;

  if (step === 'consent') {
    return (
      <main className="card">
        <h1>Before your video consult</h1>
        <p>
          You are about to speak with a clinician by video. The consult is private to you, the clinician and anyone
          you invite. It is not recorded.
        </p>
        <label className="check">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
          I agree to a video consult and understand I can end it at any time.
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={!agreed} onClick={giveConsent}>Continue</button>
      </main>
    );
  }

  return (
    <main className="card">
      <h1>{role === 'clinician' ? 'Your consult is ready' : 'You are in the waiting room'}</h1>
      <p>
        {role === 'clinician'
          ? 'Start the consult when you are ready. The patient joins with their own link.'
          : 'Join when you are ready. If the clinician has not arrived yet, you will wait in the consult room.'}
      </p>
      <p className="hint">Use headphones if you can. On weak mobile data, turn your camera off to keep the audio clear.</p>
      <button onClick={() => setStep('room')}>{role === 'clinician' ? 'Start consult' : 'Join consult'}</button>
    </main>
  );
}
