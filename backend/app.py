import asyncio
import pathlib
import sys

sys.path.append(str(pathlib.Path(__file__).resolve().parents[1]))

from ai_agents.orchestrator import InterviewOrchestrator
from aiortc import RTCPeerConnection, RTCSessionDescription
import json
from google import genai

from aiortc.sdp import candidate_from_sdp
from process_audio import convert_audio, has_speech, transcribe
import numpy as np
from fastapi import FastAPI, WebSocket

app = FastAPI()
client = genai.Client()


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    pc = RTCPeerConnection()
    orchestrator = InterviewOrchestrator()

    resume = client.files.upload(file=pathlib.Path("./files/Profile.pdf"))

    resume_document = {
        "file_data": {
            "mime_type": resume.mime_type,
            "file_uri": resume.uri,
        }
    }

    orchestrator.prepare(resume_document)
    question = orchestrator.current_question()

    if not question:
        await websocket.send_json(
            {
                "type": "final-report",
                "report": orchestrator.generate_report().model_dump(),
            }
        )
        return

    await websocket.send_json({"type": "question", "text": question})

    @pc.on("track")
    async def on_track(track):

        if track.kind == "audio":
            speech_buffer = []
            silence_ms = 0

            while True:
                frame = await track.recv()
                audio = convert_audio(frame)

                if has_speech(audio):
                    speech_buffer.extend(audio)
                    silence_ms = 0

                else:
                    if len(speech_buffer) > 0:
                        silence_ms += 20  # Assuming FRAME_MS is 20ms per frame

                if silence_ms >= 1000:
                    audio_np = np.array(speech_buffer)

                    text = await asyncio.to_thread(transcribe, audio_np)

                    speech_buffer.clear()
                    silence_ms = 0
                    answer = text.strip()

                    if answer:
                        orchestrator.process_answer(answer)

                        await websocket.send_json(
                            {
                                "type": "transcription",
                                "text": answer,
                            }
                        )

                        if orchestrator.state.interview_complete:
                            await websocket.send_json(
                                {
                                    "type": "final-report",
                                    "report": orchestrator.generate_report().model_dump(),
                                }
                            )
                            break

                        next_question = orchestrator.current_question()
                        if not next_question:
                            await websocket.send_json(
                                {
                                    "type": "final-report",
                                    "report": orchestrator.generate_report().model_dump(),
                                }
                            )
                            break

                        await websocket.send_json(
                            {
                                "type": "question",
                                "text": next_question,
                            }
                        )

    while True:
        data = json.loads(await websocket.receive_text())
        if data["type"] == "offer":
            offer = RTCSessionDescription(sdp=data["sdp"], type="offer")
            await pc.setRemoteDescription(offer)
            answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            await websocket.send_text(
                json.dumps(
                    {
                        "type": "answer",
                        "sdp": pc.localDescription.sdp,
                    }
                )
            )
        # Receive ICE candidate from React
        elif data["type"] == "ice-candidate":
            candidate_data = data["candidate"]

            candidate = candidate_from_sdp(candidate_data["candidate"])

            candidate.sdpMid = candidate_data["sdpMid"]
            candidate.sdpMLineIndex = candidate_data["sdpMLineIndex"]

            await pc.addIceCandidate(candidate)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000, reload=True)
