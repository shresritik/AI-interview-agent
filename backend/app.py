from fastapi import FastAPI

from services.ai_interview import router as ai_interview_router
from meeting.signaling import router

app = FastAPI()

app.include_router(router)
app.include_router(ai_interview_router)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
    )
