import { useEffect } from "react";
import useWebRTC from "../hooks/useWebRTC";

export default function IntroductionStage({ roomId, role, onRoomStateChange }) {
  const {
    localVideoRef,
    remoteVideoRef,
    connected,
    roomState,
    error,
    startAIInterview,
  } = useWebRTC(roomId, role);

  useEffect(() => {
    onRoomStateChange(roomState);
  }, [onRoomStateChange, roomState]);

  return (
    <div className="stage-grid">
      <section className="panel panel-video">
        <div className="panel-header">
          <h2>
            {role === "candidate" ? "Candidate" : "Interviewer"} Intro Call
          </h2>
          <span className={`state-badge state-${roomState}`}>{roomState}</span>
        </div>

        <div className="video-grid">
          <div className="video-card">
            <p>Your camera</p>
            <video ref={localVideoRef} autoPlay playsInline muted />
          </div>

          <div className="video-card">
            <p>Remote participant</p>
            <video ref={remoteVideoRef} autoPlay playsInline />
          </div>
        </div>

        <p className="status-line">
          {connected
            ? "Connected to the intro call."
            : "Waiting for the other participant."}
        </p>

        {error ? <p className="error-text">{error}</p> : null}

        {role === "interviewer" && roomState === "introduction" ? (
          <button className="primary-button" onClick={startAIInterview}>
            Start AI Interview
          </button>
        ) : null}

        {role === "interviewer" && roomState === "ai_interview" ? (
          <p className="status-line">
            The candidate has moved into the AI interview stage.
          </p>
        ) : null}

        {role === "candidate" && roomState === "ai_interview" ? (
          <p className="status-line">Switching you into the AI interview.</p>
        ) : null}
      </section>
    </div>
  );
}
