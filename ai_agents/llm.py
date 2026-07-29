import json
import pathlib
from google import genai
from dotenv import load_dotenv

load_dotenv(dotenv_path=pathlib.Path(__file__).resolve().parent / ".env")

client = genai.Client()

MODEL = "gemini-3.1-flash-lite"


class LLM:
    def generate(self, contents, response_schema=None):

        response = client.models.generate_content(
            model=MODEL,
            contents=contents,
            config={
                "response_mime_type": "application/json",
                "response_schema": response_schema,
            },
        )

        return response.parsed


llm = LLM()
