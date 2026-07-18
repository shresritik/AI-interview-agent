# AI Interview (CLI)

A Python command-line app that runs a structured interview using Google Gemini, based on a candidate resume.

The app:

- Parses a resume into a candidate profile and interview plan.
- Asks interview questions one-by-one in the terminal.
- Evaluates each answer (technical + communication).
- Generates a final hiring-style summary report.

## How It Works

1. `app.py` uploads `files/Profile.pdf`.
2. `InterviewOrchestrator.prepare()` asks the model to extract profile data and build interview questions.
3. The CLI loop asks questions and collects candidate answers.
4. `InterviewOrchestrator.process_answer()` evaluates each answer and may insert one follow-up question.
5. At the end, `InterviewOrchestrator.generate_report()` returns a structured final report.

## Requirements

- Python 3.10+
- A Google AI API key for `google-genai`

## Setup

Install dependencies (from project root):

```bash
pip install -r requirements.txt
```

Create a `.env` file in the project root:

```env
GOOGLE_API_KEY=your_api_key_here
```

## Input Files

- Required resume file: `files/Profile.pdf`
- Existing extra file: `files/jd.txt`

Note: current runtime logic uploads only `files/Profile.pdf`. The job description file is not yet passed into model calls.

## Run

```bash
python app.py
```

The app will:

- Print each AI question
- Wait for your terminal input as candidate answer
- Continue until interview completion
- Print a final JSON-like report

## Output Shape

Final report includes:

- `overall_score`
- `recommendation` (`Hire`, `Strong Hire`, `Maybe`, `Reject`)
- `strengths`
- `weaknesses`
- `summary`

## Project Structure

- `app.py`: CLI entry point and interview loop
- `orchestrator.py`: state transitions and interview logic
- `interview_state.py`: in-memory interview state dataclass
- `llm.py`: Gemini client wrapper + structured generation
- `schemas.py`: Pydantic request/response models
- `prompts.py`: system prompts for resume parsing, conversation, and report
- `requirements.txt`: Python dependencies
- `files/`: runtime input documents

## Configuration

Model is configured in `llm.py`:

- `MODEL = "gemini-3.1-flash-lite"`

You can change this constant to use another compatible Gemini model.

## Known Gaps

- Prompt text mentions comparing resume with a job description, but current code does not send `files/jd.txt` into the model.
- No retry/backoff or exception handling around API failures in `app.py`.

## Quick Troubleshooting

- Error about missing API key:
  - Ensure `.env` exists and contains `GOOGLE_API_KEY`.
- File not found for resume:
  - Ensure `files/Profile.pdf` exists.
- Import/module errors:
  - Reinstall dependencies with `pip install -r requirements.txt`.
