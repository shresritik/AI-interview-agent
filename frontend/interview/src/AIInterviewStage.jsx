import { useEffect, useRef, useState } from "react";
import TextToSpeechPlayer from "./TextToSpeechPlayer";

export default function AIInterviewStage({ roomId }) {
  const localVideoRef = useRef(null);
  const peerConnection = useRef(null);
  const socketRef = useRef();
  const [question, setQuestion] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [report, setReport] = useState(null);
  const [status, setStatus] = useState("Connecting to the AI interviewer...");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    let stream;

    const socket = new WebSocket("ws://localhost:8000/ws/ai");
    socketRef.current = socket;

    socket.onopen = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        if (!mounted) return;

        localVideoRef.current.srcObject = stream;

        const pc = new RTCPeerConnection({
          iceServers: [
            {
              urls: "stun:stun.l.google.com:19302",
            },
          ],
        });
        peerConnection.current = pc;

        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            socket.send(
              JSON.stringify({
                type: "ice_candidate",
                candidate: event.candidate.toJSON(),
              }),
            );
          }
        };

        const offer = await pc.createOffer();

        await pc.setLocalDescription(offer);

        socket.send(
          JSON.stringify({
            type: "offer",
            sdp: offer.sdp,
          }),
        );
      } catch (err) {
        setError(err.message || "Unable to start the AI interview.");
      }
    };

    socket.onmessage = async (event) => {
      const data = JSON.parse(event.data);
      const pc = peerConnection.current;

      if (data.type === "answer") {
        await pc.setRemoteDescription({
          type: "answer",
          sdp: data.sdp,
        });

        setStatus("AI interview is live.");
      }

      if (data.type === "question") {
        setQuestion(data.text);
        setStatus("Answer the current interview question.");
      }

      if (data.type === "transcription") {
        setSubtitle(data.text);
      }

      if (data.type === "final-report") {
        setReport(data.report);
        setStatus("Interview complete.");
      }
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
      setError("The AI interview websocket failed.");
    };

    socket.onclose = () => {
      console.log("WebSocket closed");
    };

    return () => {
      mounted = false;
      stream?.getTracks().forEach((track) => track.stop());
      peerConnection.current?.close();
      socketRef.current?.close();
    };
  }, []);

  return (
    <div className="stage-grid">
      <section className="panel panel-video">
        <div className="panel-header">
          <h2>AI Interview Session</h2>
          <span className="state-badge state-ai_interview">live</span>
        </div>

        <p className="room-line">Room: {roomId}</p>
        <p className="status-line">{status}</p>
        {error ? <p className="error-text">{error}</p> : null}

        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="solo-video"
        />

        <div className="info-card">
          <h3>Live transcription</h3>
          <p>{subtitle || "Waiting for your answer."}</p>
        </div>

        <div className="info-card">
          <h3>Current question</h3>
          <p>{question || "Preparing the first question..."}</p>
        </div>

        <TextToSpeechPlayer text={question} />
        {report ? (
          <div className="info-card report-card">
            <h3>Final report</h3>
            <p>Recommendation: {report.recommendation}</p>
            <p>Overall score: {report.overall_score}</p>
            <p>{report.summary}</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
