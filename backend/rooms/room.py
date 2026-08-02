from dataclasses import dataclass, field

from .enums import ParticipantRole, RoomState
from .participant import Participant


@dataclass
class Room:
    id: str

    participants: dict[str, Participant] = field(default_factory=dict)

    state: RoomState = RoomState.WAITING

    def add_participant(self, participant: Participant):

        self.participants[participant.id] = participant

    def remove_participant(self, participant_id: str):

        self.participants.pop(participant_id, None)

    def get_participant(self, participant_id: str):

        return self.participants.get(participant_id)

    def get_participant_by_role(self, role: ParticipantRole):

        for participant in self.participants.values():
            if participant.role == role:
                return participant

        return None

    def other_participants(self, participant_id: str):

        return [
            participant
            for current_id, participant in self.participants.items()
            if current_id != participant_id
        ]
