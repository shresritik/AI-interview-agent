from uuid import uuid4

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from rooms.enums import ParticipantRole, RoomState
from rooms.room_manager import RoomManager
from rooms.participant import Participant


class SignalingServer:
    def __init__(self, room_manager):

        self.room_manager = room_manager
        self.connections = {}

    async def handle(self, websocket: WebSocket):

        await websocket.accept()

        try:
            while True:
                message = await websocket.receive_json()

                message_type = message["type"]

                if message_type == "join_room":
                    await self.join_room(websocket, message)

                elif message_type == "offer":
                    await self.offer(websocket, message)

                elif message_type == "answer":
                    await self.answer(websocket, message)

                elif message_type == "ice_candidate":
                    await self.ice_candidate(websocket, message)

                elif message_type == "start_ai_interview":
                    await self.start_ai_interview(websocket)
        except WebSocketDisconnect:
            await self.disconnect(websocket)

    def get_connection(self, websocket: WebSocket):

        return self.connections.get(id(websocket))

    def get_room_for_websocket(self, websocket: WebSocket):

        connection = self.get_connection(websocket)

        if not connection:
            return None, None

        room = self.room_manager.rooms.get(connection["room_id"])

        return room, connection["participant_id"]

    async def send_room_state(self, room):

        message = {
            "type": "room_state",
            "state": room.state.value,
        }

        for participant in room.participants.values():
            await participant.websocket.send_json(message)

    async def relay_to_room(self, websocket: WebSocket, payload):

        room, participant_id = self.get_room_for_websocket(websocket)

        if not room or not participant_id:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Join a room before signaling.",
                }
            )
            return

        for participant in room.other_participants(participant_id):
            await participant.websocket.send_json(payload)

    async def join_room(self, websocket: WebSocket, message):

        room = self.room_manager.get_or_create_room(message["roomId"])
        role = ParticipantRole(message["role"])

        if room.get_participant_by_role(role):
            await websocket.send_json(
                {
                    "type": "error",
                    "message": f"Room already has a {role.value}.",
                }
            )
            return

        participant = Participant(
            id=str(uuid4()),
            name=message.get("name", role.value.title()),
            role=role,
            websocket=websocket,
        )

        room.add_participant(participant)
        self.connections[id(websocket)] = {
            "room_id": room.id,
            "participant_id": participant.id,
        }

        if len(room.participants) >= 2 and room.state == RoomState.WAITING:
            room.state = RoomState.INTRODUCTION

        await websocket.send_json(
            {
                "type": "joined_room",
                "participantId": participant.id,
                "roomId": room.id,
                "role": participant.role.value,
                "state": room.state.value,
            }
        )

        await self.send_room_state(room)

        for other in room.other_participants(participant.id):
            await other.websocket.send_json(
                {
                    "type": "peer_joined",
                    "participantId": participant.id,
                    "role": participant.role.value,
                }
            )

    async def offer(self, websocket: WebSocket, message):

        await self.relay_to_room(
            websocket,
            {
                "type": "offer",
                "sdp": message["sdp"],
            },
        )

    async def answer(self, websocket: WebSocket, message):

        await self.relay_to_room(
            websocket,
            {
                "type": "answer",
                "sdp": message["sdp"],
            },
        )

    async def ice_candidate(self, websocket: WebSocket, message):

        await self.relay_to_room(
            websocket,
            {
                "type": "ice_candidate",
                "candidate": message["candidate"],
            },
        )

    async def start_ai_interview(self, websocket: WebSocket):

        room, participant_id = self.get_room_for_websocket(websocket)

        if not room or not participant_id:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Join a room before starting the AI interview.",
                }
            )
            return

        participant = room.get_participant(participant_id)

        if not participant or participant.role != ParticipantRole.INTERVIEWER:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Only the interviewer can start the AI interview.",
                }
            )
            return

        room.state = RoomState.AI_INTERVIEW

        await self.send_room_state(room)

    async def disconnect(self, websocket: WebSocket):

        connection = self.connections.pop(id(websocket), None)

        if not connection:
            return

        room = self.room_manager.rooms.get(connection["room_id"])

        if not room:
            return

        room.remove_participant(connection["participant_id"])

        if room.participants:
            room.state = RoomState.WAITING

            for participant in room.participants.values():
                await participant.websocket.send_json(
                    {
                        "type": "participant_left",
                    }
                )

            await self.send_room_state(room)
            return

        self.room_manager.delete_room(room.id)


router = APIRouter()

room_manager = RoomManager()

signaling = SignalingServer(room_manager)


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):

    await signaling.handle(websocket)
