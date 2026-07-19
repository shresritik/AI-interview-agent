import asyncio

from aiortc import RTCPeerConnection, RTCSessionDescription
import json
from aiortc.sdp import candidate_from_sdp
from process_audio import convert_audio, has_speech, transcribe
import numpy as np
from fastapi import FastAPI, WebSocket

app = FastAPI()


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    pc = RTCPeerConnection()

    @pc.on("track")
    async def on_track(track):

        if track.kind == "audio":
            audio_buffer = []

            while True:
                frame = await track.recv()
                audio = convert_audio(frame)

                audio_buffer.extend(audio)

                # roughly 3 seconds audio
                if len(audio_buffer) > 16000 * 3:
                    audio_np = np.array(audio_buffer)

                    if has_speech(audio_np):
                        await asyncio.to_thread(transcribe, audio_np)

                    audio_buffer.clear()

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
