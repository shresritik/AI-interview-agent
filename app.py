import pathlib

from google import genai

from orchestrator import InterviewOrchestrator

client = genai.Client()

orchestrator = InterviewOrchestrator()

resume = client.files.upload(file=pathlib.Path("./files/Profile.pdf"))

resume_document = {"file_data": {
    "mime_type": resume.mime_type, "file_uri": resume.uri}}

orchestrator.prepare(resume_document)

print("Interview Started\n")

while not orchestrator.state.interview_complete:
    question = orchestrator.current_question()

    print(f"\nAI : {question}")

    answer = input("Candidate : ")

    orchestrator.process_answer(answer)

print()

print(orchestrator.generate_report())
