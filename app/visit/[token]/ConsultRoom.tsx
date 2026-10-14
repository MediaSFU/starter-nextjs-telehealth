'use client';

import 'bootstrap/dist/css/bootstrap.min.css';
import { ModernMediasfuGeneric, PreJoinPage } from 'mediasfu-reactjs';
import type { JoinMediaSFURoomOptions, PreJoinPageOptions, WelcomePageOptions } from 'mediasfu-reactjs';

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

export default function ConsultRoom({ token, name }: { token: string; name: string }) {
  // Join through our backend with the visit token; the browser never holds a MediaSFU key.
  const joinViaVisitLink = async () => {
    const response = await fetch('/api/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    return response.json();
  };
  const refuseCreate = async () => ({ success: false, data: { error: 'Rooms are created from the clinic desk.' } });

  // The visit link already chose the room and the name, so skip the join form.
  // The backend replaces meetingID with the room from the token.
  const joinOptions: JoinMediaSFURoomOptions = { action: 'join', meetingID: 'from-visit-link', userName: name };
  const AutoJoin = (props: PreJoinPageOptions | WelcomePageOptions) => (
    <PreJoinPage {...(props as PreJoinPageOptions)} returnUI={false} noUIPreJoinOptions={joinOptions} />
  );

  return (
    <div className="room">
      <ModernMediasfuGeneric
        PrejoinPage={AutoJoin}
        connectMediaSFU
        returnUI
        noUIPreJoinOptions={joinOptions}
        joinMediaSFURoom={joinViaVisitLink as never}
        createMediaSFURoom={refuseCreate as never}
        uiOverrides={{ recordingModal: { component: RecordingOffNotice } } as never}
      />
    </div>
  );
}
