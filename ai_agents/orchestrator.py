import json
from ai_agents.interview_state import InterviewState
from ai_agents.llm import llm
from ai_agents.schemas import (
    InterviewTurn,
    ResumeResponse,
    ConversationResponse,
    ReportResponse,
)
from ai_agents.prompts import RESUME_PROMPT, CONVERSATION_PROMPT, REPORT_PROMPT


class InterviewOrchestrator:
    def __init__(self):
        self.state = InterviewState()

    def prepare(self, resume_document):

        response = llm.generate(
            [resume_document, RESUME_PROMPT], response_schema=ResumeResponse
        )

        self.state.profile = response.profile
        self.state.plan = response.plan

    def current_question(self):
        questions = self.state.plan.questions
        if self.state.current_question >= len(questions):
            self.state.interview_complete = True
            return None

        return questions[self.state.current_question]

    def process_answer(self, answer):

        question = self.current_question()
        history_json = json.dumps([turn.model_dump() for turn in self.state.history])

        result = llm.generate(
            [
                self.state.profile.model_dump_json(),
                history_json,
                question,
                answer,
                CONVERSATION_PROMPT,
            ],
            response_schema=ConversationResponse,
        )

        self.state.history.append(
            InterviewTurn(
                question=question, answer=answer, evaluation=result.evaluation
            )
        )

        if result.interview_complete:
            self.state.interview_complete = True

        else:
            self.state.current_question += 1

            if result.follow_up:
                self.state.plan.questions.insert(
                    self.state.current_question, result.next_question
                )
            elif self.state.current_question >= len(self.state.plan.questions):
                # Planned questions are exhausted, so mark the interview as complete.
                self.state.interview_complete = True

    def generate_report(self):
        history_json = json.dumps([turn.model_dump() for turn in self.state.history])

        response = llm.generate(
            [history_json, REPORT_PROMPT], response_schema=ReportResponse
        )

        return response
