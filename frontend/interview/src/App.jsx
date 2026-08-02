import "./App.css";
import { useEffect, useRef, useState } from "react";
import IntroductionStage from "./IntroductionStage";
import AIInterviewStage from "./AIInterviewStage";
import useWebRTC from "../hooks/useWebRTC";
import TextToSpeechPlayer from "./TextToSpeechPlayer";

function App() {
  const [draftRole, setDraftRole] = useState("candidate");
  const [draftRoomId, setDraftRoomId] = useState("room1");
  const [session, setSession] = useState(null);
  const [candidateStage, setCandidateStage] = useState("introduction");

  const handleJoin = (event) => {
    event.preventDefault();

    setSession({
      role: draftRole,
      roomId: draftRoomId.trim() || "room1",
    });
    setCandidateStage("introduction");
  };

  if (!session) {
    return (
      <main className="app-shell">
        <section className="panel join-panel">
          <p className="eyebrow">AI Interview Orchestrator</p>
          <h1>Start the interview room</h1>
          <p className="intro-copy">
            Use the same room ID for the candidate and interviewer. Once the
            intro call is done, the interviewer can hand the candidate over to
            the AI interviewer.
          </p>

          <form className="join-form" onSubmit={handleJoin}>
            <label>
              Room ID
              <input
                value={draftRoomId}
                onChange={(event) => setDraftRoomId(event.target.value)}
                placeholder="room1"
              />
            </label>

            <label>
              Role
              <select
                value={draftRole}
                onChange={(event) => setDraftRole(event.target.value)}
              >
                <option value="candidate">Candidate</option>
                <option value="interviewer">Interviewer</option>
              </select>
            </label>

            <button className="primary-button" type="submit">
              Join room
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Active room</p>
          <h1>{session.roomId}</h1>
        </div>

        <button className="secondary-button" onClick={() => setSession(null)}>
          Leave room
        </button>
      </header>

      {session.role === "candidate" && candidateStage === "ai" ? (
        <AIInterviewStage roomId={session.roomId} />
      ) : (
        <IntroductionStage
          roomId={session.roomId}
          role={session.role}
          onRoomStateChange={(nextState) => {
            if (session.role === "candidate" && nextState === "ai_interview") {
              setCandidateStage("ai");
            }
          }}
        />
      )}
    </main>
  );
}

export default App;
