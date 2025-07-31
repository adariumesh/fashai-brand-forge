"""
Simple test API to verify FastAPI works
"""

from fastapi import FastAPI
import uvicorn

app = FastAPI(title="OCIL Simple Test")

@app.get("/")
async def root():
    return {"message": "OCIL API is working!"}

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "OCIL"}

@app.post("/test-conversation")
async def test_conversation(data: dict):
    return {
        "received": data,
        "response": "Conversation endpoint working",
        "design_type": "logo"
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)