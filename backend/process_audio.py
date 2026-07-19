from faster_whisper import WhisperModel
import numpy as np
from av.audio.resampler import AudioResampler
import os

cwd = os.getcwd()
print("Current working directory:", cwd)
model = WhisperModel(
    os.path.join(cwd, "model", "faster-whisper-base"),
    device="cpu",
    compute_type="int8",
)


resampler = AudioResampler(
    format="s16",
    layout="mono",
    rate=16000,
)


def convert_audio(frame):

    # resample 48kHz -> 16kHz
    frames = resampler.resample(frame)

    audio = frames[0].to_ndarray()

    # flatten channels
    audio = audio.flatten()

    # int16 -> float32 [-1,1]
    audio = audio.astype(np.float32) / 32768.0

    return audio


def transcribe(audio):

    segments, _ = model.transcribe(audio, language="en", beam_size=5, vad_filter=True)
    text = ""

    for segment in segments:
        print(segment)
        text += segment.text

    print("Candidate:", text)


def has_speech(audio):
    volume = np.abs(audio).mean()

    return volume > 0.01
