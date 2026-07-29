from dataclasses import dataclass, field

from ai_agents.schemas import InterviewTurn


@dataclass
class InterviewState:
    profile: dict = field(default_factory=dict)

    plan: dict = field(default_factory=dict)

    history: list[InterviewTurn] = field(default_factory=list)

    current_question: int = 0

    interview_complete: bool = False

    report: dict = field(default_factory=dict)
