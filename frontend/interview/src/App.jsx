import "./App.css";
import { useRef, useEffect, useState } from "react";
import TextToSpeechPlayer from "./TextToSpeechPlayer";

function App() {
  const localVideoRef = useRef(null);
  const peerConnection = useRef(null);
  const socketRef = useRef();
  const [question, setQuestion] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [report, setReport] = useState("");

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8000/ws");
    socketRef.current = socket;
    // const pendingCandidates = [];

    socket.onopen = async () => {
      console.log("WebSocket connected");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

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
              type: "ice-candidate",
              candidate: event.candidate.toJSON(),
            }),
          );
        }
      };
      socket.onmessage = async (event) => {
        const data = JSON.parse(event.data);

        console.log("Received:", data);

        if (data.type === "answer") {
          await pc.setRemoteDescription({
            type: "answer",
            sdp: data.sdp,
          });

          // Add candidates received before answer
          // for (const candidate of pendingCandidates) {
          //   await pc.addIceCandidate(candidate);
          // }

          // pendingCandidates.length = 0;
        }

        if (data.type === "question") {
          setQuestion(data.text);
        }
        if (data.type === "transcription") {
          setSubtitle(data.text);
        }
        if (data.type === "final-report") {
          setReport(data.text);
        }

        // if (data.type === "ice-candidate") {
        //   const candidate = data.candidate;

        //   if (pc.remoteDescription) {
        //     await pc.addIceCandidate(candidate);
        //   } else {
        //     pendingCandidates.push(candidate);
        //   }
        // }
      };

      const offer = await pc.createOffer();

      await pc.setLocalDescription(offer);

      socket.send(
        JSON.stringify({
          type: "offer",
          sdp: offer.sdp,
        }),
      );
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    socket.onclose = () => {
      console.log("WebSocket closed");
    };
    return () => {
      peerConnection.current?.close();
      socketRef.current?.close();
    };
  }, []);

  return (
    <>
      <video ref={localVideoRef} autoPlay playsInline muted />
      <div style={{ marginTop: "20px", color: "white" }}>
        Subtitle: {subtitle}
      </div>
      <div style={{ marginTop: "20px", color: "white" }}>
        Question: {question}
        <TextToSpeechPlayer text={question} />
      </div>
      <div style={{ marginTop: "20px", color: "white" }}>
        Final Report: {report}
      </div>
    </>
  );
}

export default App;
