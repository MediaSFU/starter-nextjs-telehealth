'use client';

import { useState } from 'react';

type Visit = { room: string; clinicianLink: string; patientLink: string };

export default function ClinicDesk() {
  const [form, setForm] = useState({ accessCode: '', clinicianName: '', patientName: '', minutes: 30 });
  const [visit, setVisit] = useState<Visit | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function createVisit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Could not create the visit.');
      setVisit(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [key]: key === 'minutes' ? Number(event.target.value) : event.target.value }),
  });

  return (
    <main className="card">
      <h1>Clinic desk</h1>
      <p>Create a video consult and send the patient their link.</p>
      <form onSubmit={createVisit}>
        <label>Clinic access code<input type="password" required {...field('accessCode')} /></label>
        <label>Clinician name<input required maxLength={10} pattern="[A-Za-z][A-Za-z0-9]{1,9}" placeholder="DrMensah" {...field('clinicianName')} /></label>
        <label>Patient name<input required maxLength={10} pattern="[A-Za-z][A-Za-z0-9]{1,9}" placeholder="Ama" {...field('patientName')} /></label>
        <label>Length (minutes)<input type="number" min={10} max={120} {...field('minutes')} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Creating…' : 'Create consult'}</button>
      </form>

      {visit && (
        <section className="links">
          <h2>Consult {visit.room} is ready</h2>
          <p><a href={visit.clinicianLink}>Open as clinician</a></p>
          <p>Send this link to the patient:</p>
          <input readOnly value={visit.patientLink} onFocus={(event) => event.target.select()} />
        </section>
      )}
    </main>
  );
}
