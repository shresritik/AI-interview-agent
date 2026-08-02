import { useEffect, useRef, useState } from "react";

const configuration = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302",
    },
  ],
};

export default function useWebRTC(roomId, role) {
  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const pendingCandidatesRef = useRef([]);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const localStreamRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [roomState, setRoomState] = useState("waiting");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function flushPendingCandidates(pc) {
      while (pendingCandidatesRef.current.length > 0) {
        const candidate = pendingCandidatesRef.current.shift();
        await pc.addIceCandidate(candidate);
      }
    }

    async function init() {
      const socket = new WebSocket("ws://localhost:8000/ws");

      socketRef.current = socket;

      socket.onopen = async () => {
        try {
          console.log("WebSocket connected");

          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });

          if (!mounted) return;

          localStreamRef.current = stream;

          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }

          const pc = new RTCPeerConnection(configuration);

          peerRef.current = pc;

          stream.getTracks().forEach((track) => {
            pc.addTrack(track, stream);
          });

          pc.ontrack = (event) => {
            console.log("Remote stream received");

            if (remoteVideoRef.current) {
              remoteVideoRef.current.srcObject = event.streams[0];
            }

            setConnected(true);
          };

          pc.onicecandidate = (event) => {
            if (!event.candidate) return;

            socket.send(
              JSON.stringify({
                type: "ice_candidate",
                candidate: event.candidate.toJSON(),
              }),
            );
          };

          socket.send(
            JSON.stringify({
              type: "join_room",
              roomId,
              role,
            }),
          );
        } catch (err) {
          setError(err.message || "Unable to access camera and microphone.");
        }
      };

      socket.onmessage = async (event) => {
        const message = JSON.parse(event.data);

        const pc = peerRef.current;

        switch (message.type) {
          case "joined_room": {
            setRoomState(message.state);
            break;
          }

          case "peer_joined": {
            console.log("Peer joined");

            if (role === "candidate") {
              const offer = await pc.createOffer();

              await pc.setLocalDescription(offer);

              socket.send(
                JSON.stringify({
                  type: "offer",
                  sdp: offer.sdp,
                }),
              );
            }

            break;
          }

          case "offer": {
            console.log("Received offer");

            await pc.setRemoteDescription({
              type: "offer",
              sdp: message.sdp,
            });

            await flushPendingCandidates(pc);

            const answer = await pc.createAnswer();

            await pc.setLocalDescription(answer);

            socket.send(
              JSON.stringify({
                type: "answer",
                sdp: answer.sdp,
              }),
            );

            setConnected(true);

            break;
          }

          case "answer": {
            console.log("Received answer");

            await pc.setRemoteDescription({
              type: "answer",
              sdp: message.sdp,
            });

            await flushPendingCandidates(pc);

            setConnected(true);

            break;
          }

          case "ice_candidate": {
            if (message.candidate) {
              try {
                if (pc.remoteDescription) {
                  await pc.addIceCandidate(message.candidate);
                } else {
                  pendingCandidatesRef.current.push(message.candidate);
                }
              } catch (err) {
                console.error(err);
              }
            }

            break;
          }

          case "participant_left": {
            console.log("Peer disconnected");

            if (remoteVideoRef.current) {
              remoteVideoRef.current.srcObject = null;
            }

            setConnected(false);

            break;
          }

          case "room_state": {
            setRoomState(message.state);

            break;
          }

          case "error": {
            setError(message.message || "Connection error.");

            break;
          }

          default:
            break;
        }
      };

      socket.onclose = () => {
        console.log("WebSocket closed");
        setConnected(false);
      };
    }

    init();

    return () => {
      mounted = false;

      localStreamRef.current?.getTracks().forEach((track) => track.stop());

      peerRef.current?.close();

      socketRef.current?.close();
    };
  }, [roomId, role]);

  return {
    localVideoRef,
    remoteVideoRef,
    connected,
    roomState,
    error,
    startAIInterview: () => {
      socketRef.current?.send(
        JSON.stringify({
          type: "start_ai_interview",
        }),
      );
    },
    socket: socketRef,
    peer: peerRef,
  };
}
