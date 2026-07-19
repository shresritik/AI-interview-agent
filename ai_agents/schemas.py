from pydantic import BaseModel


class Project(BaseModel):
    name: str
    tech: list[str]


class CandidateProfile(BaseModel):
    experience: str
    skills: list[str]
    projects: list[Project]


class InterviewPlan(BaseModel):
    questions: list[str]


class ResumeResponse(BaseModel):
    profile: CandidateProfile
    plan: InterviewPlan


class Evaluation(BaseModel):
    technical_score: int
    communication_score: int
    feedback: str


class ConversationResponse(BaseModel):
    evaluation: Evaluation

    follow_up: bool

    next_question: str

    interview_complete: bool


class ReportResponse(BaseModel):
    overall_score: int

    recommendation: str

    strengths: list[str]

    weaknesses: list[str]

    summary: str


class InterviewTurn(BaseModel):
    question: str
    answer: str
    evaluation: Evaluation
