from enum import Enum


class ParticipantRole(str, Enum):
    CANDIDATE = "candidate"
    INTERVIEWER = "interviewer"


class RoomState(str, Enum):
    WAITING = "waiting"
    INTRODUCTION = "introduction"
    AI_INTERVIEW = "ai_interview"
    FINISHED = "finished"
