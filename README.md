# AI Interview

This project has two parts:

- **Backend**: FastAPI + WebSocket + WebRTC audio processing
- **Frontend**: React + Vite interview UI

Both servers must be running for the app to work correctly.

---

## Project Structure

- `backend/` — FastAPI app, audio processing, Whisper transcription
- `frontend/interview/` — React application
- `backend/model/faster-whisper-base/` — local Whisper model files used by the backend

---

## Requirements

- Python 3.10+ recommended
- Node.js 18+ recommended
- `pip` and `npm`
- A local Whisper model folder at:
  - `backend/model/faster-whisper-base/`

---

## Install Dependencies

### Backend

From the project root:

```bash
cd backend
pip install fastapi uvicorn aiortc numpy av faster-whisper
```

If you already have a virtual environment, activate it first.

### Frontend

From the project root:

```bash
cd frontend/interview
npm install
```

---

## Start the Servers

Open **two terminals**.

### 1) Start the backend

From the project root:

```bash
cd backend
uvicorn app:app --reload
```

The backend runs on:

- `http://127.0.0.1:8000`
- WebSocket endpoint: `ws://127.0.0.1:8000/ws`

### 2) Start the frontend

From the project root:

```bash
cd frontend/interview
npm run dev
```

Vite usually runs the frontend on:

- `http://localhost:5173`

---

## Important: Keep Both Servers Running

The frontend connects to the backend for audio streaming and transcription.

Make sure:

- the **backend** terminal stays running
- the **frontend** terminal stays running
- both services are started before using the app

If either server stops, the interview flow will not work correctly.

---

## Whisper Model Download

The backend loads a local Faster Whisper model from:

```text
backend/model/faster-whisper-base/
```

If that folder does not exist, download the model first.

### Method 1: Download with Hugging Face CLI

Install the CLI if needed:

```bash
pip install huggingface-hub
```

Then download the model:

```bash
huggingface-cli download Systran/faster-whisper-base --local-dir backend/model/faster-whisper-base --local-dir-use-symlinks False
```

### Method 2: Download manually from Hugging Face

1. Open the model page in your browser:
   - `https://huggingface.co/Systran/faster-whisper-base`
2. Download the model files
3. Place them in:
   - `backend/model/faster-whisper-base/`

### Method 3: Use a different Whisper size

You can also use another Faster Whisper model and store it in the same folder structure, for example:

- `faster-whisper-tiny`
- `faster-whisper-base`
- `faster-whisper-small`
- `faster-whisper-medium`
- `faster-whisper-large-v3`

If you change the model folder name, update `backend/process_audio.py` accordingly.

---

## Backend Notes

The backend:

- accepts WebSocket connections at `/ws`
- receives audio tracks from the frontend
- resamples audio to 16 kHz mono
- checks if speech is present
- transcribes speech using Faster Whisper

---

## Troubleshooting

### Backend fails to start

- confirm Python dependencies are installed
- confirm the Whisper model folder exists
- confirm the model path in `backend/process_audio.py` is correct

### Frontend cannot connect to backend

- confirm `uvicorn app:app --reload` is still running
- confirm the frontend is using the expected backend URL
- check browser console and terminal logs

### Whisper model is missing

- create `backend/model/faster-whisper-base/`
- download the model again using one of the methods above

---

## Quick Start Checklist

1. Download the Whisper model into `backend/model/faster-whisper-base/`
2. Start the backend server
3. Start the frontend server
4. Open the frontend URL in your browser
5. Verify audio transcription works
