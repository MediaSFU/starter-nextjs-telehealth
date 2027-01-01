'use client';

import 'bootstrap/dist/css/bootstrap.min.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ModernMediasfuGeneric, PreJoinPage } from 'mediasfu-reactjs';
import type { JoinMediaSFURoomOptions, PreJoinPageOptions, WelcomePageOptions } from 'mediasfu-reactjs';

import { leftTheRoom, waitBeforeJoin } from '../../../lib/host-wait';

type ModalProps = { isRecordingModalVisible?: boolean; onClose?: () => void };

// Recording is off in this starter: a patient must agree to it separately, and
// that agreement has to be stored where the clinician's screen can check it.
// The full telehealth kit adds consent-gated recording.
function RecordingOffNotice({ isRecordingModalVisible, onClose }: ModalProps) {
  if (!isRecordingModalVisible) return null;
  return (
    <div className="recording-off" role="dialog" aria-label="Recording is off">
      <p>Recording is off for consults in this app.</p>
      <button onClick={onClose}>OK</button>
    </div>
  );
}

// The room and the seat come from the link, so there is no join form. If the host is not in the room yet, MediaSFU
// turns the guest away and the room comes back here: show a waiting card and try again by ourselves.
function useAutoJoin(joinOptions: JoinMediaSFURoomOptions, waiting: string) {
  const tries = useRef(0);
  const connectedAt = useRef(0);
  const socket = useRef<{ removeAllListeners?: () => void; disconnect?: () => void } | null>(null);
  return useMemo(() => function AutoJoin(props: PreJoinPageOptions | WelcomePageOptions) {
    const [joining, setJoining] = useState(() => tries.current === 0);
    const [left] = useState(() => leftTheRoom(connectedAt.current));
    useEffect(() => {
      if (joining) {
        tries.current += 1;
        return undefined;
      }
      // Close the connection that was turned away before opening the next one.
      socket.current?.removeAllListeners?.();
      socket.current?.disconnect?.();
      socket.current = null;
      if (left) return undefined;
      const timer = setTimeout(() => setJoining(true), waitBeforeJoin(tries.current));
      return () => clearTimeout(timer);
    }, [joining, left]);

    if (!joining && left) return <main className="card"><h1>You left the consult</h1><button onClick={() => setJoining(true)}>Join again</button></main>;
    if (!joining) return <main className="card" role="status"><h1>Almost there</h1><p>{waiting}</p></main>;
    const { parameters, ...rest } = props as PreJoinPageOptions;
    return (
      <PreJoinPage
        {...rest}
        parameters={{
          ...parameters,
          updateSocket: (next) => { socket.current = next; parameters.updateSocket(next); },
          updateValidated: (next) => { if (next) connectedAt.current = Date.now(); parameters.updateValidated(next); },
        }}
        returnUI={false}
        noUIPreJoinOptions={joinOptions}
      />
    );
  // The seat never changes while this page is open.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

// The room component wants both fields filled before it joins. The real key stays on the server, in lib/mediasfu.ts.
const NO_KEY_HERE = { apiUserName: 'server', apiKey: 'kept-on-the-server' };

// MediaSFU's proof of who sat in this seat, kept for this tab only: after a reload or a lost connection the same person
// gets the same seat back.
const seatProof = {
  key: (token: string) => `seat:${token.slice(-24)}`,
  read(token: string): string | undefined {
    try { return sessionStorage.getItem(this.key(token)) ?? undefined; } catch { return undefined; }
  },
  keep(token: string, secret: unknown) {
    if (typeof secret !== 'string') return;
    try { sessionStorage.setItem(this.key(token), secret); } catch { /* storage is off: joining still works */ }
  },
};

export default function ConsultRoom({ token, role }: { token: string; role: 'clinician' | 'patient' }) {
  const [problem, setProblem] = useState('');

  // Join through our backend with the visit token; the browser never holds a MediaSFU key.
  const joinViaVisitLink = async () => {
    const response = await fetch('/api/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, rejoinSecret: seatProof.read(token) }),
    });
    const result = await response.json().catch(() => ({ success: false, data: { error: 'Could not join the consult.' } }));
    if (result.success) seatProof.keep(token, result.data?.secret);
    else setProblem(result.data?.error ?? 'Could not join the consult.');
    return result;
  };
  const refuseCreate = async () => ({ success: false, data: { error: 'Rooms are created from the clinic desk.' } });

  // The backend replaces meetingID with the room from the token, and adds the name people see.
  const joinOptions: JoinMediaSFURoomOptions = { action: 'join', meetingID: 'from-visit-link', userName: role === 'clinician' ? 'host' : 'guest1' };
  const AutoJoin = useAutoJoin(joinOptions, 'The clinician is not in the room yet. Keep this page open: you join by yourself as soon as they arrive.');

  if (problem) {
    return (
      <main className="card">
        <h1>We could not open the consult</h1>
        <p className="error" role="alert">{problem}</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  }

  return (
    <div className="room">
      <ModernMediasfuGeneric
        PrejoinPage={AutoJoin}
        connectMediaSFU
        credentials={NO_KEY_HERE}
        returnUI
        noUIPreJoinOptions={joinOptions}
        joinMediaSFURoom={joinViaVisitLink as never}
        createMediaSFURoom={refuseCreate as never}
        uiOverrides={{ recordingModal: { component: RecordingOffNotice } } as never}
      />
    </div>
  );
}
