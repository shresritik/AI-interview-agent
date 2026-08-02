from dataclasses import dataclass
from fastapi import WebSocket

from .enums import ParticipantRole


@dataclass
class Participant:
    id: str

    name: str

    role: ParticipantRole

    websocket: WebSocket
