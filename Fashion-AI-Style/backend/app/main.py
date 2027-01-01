"""
GenFashionAI Backend — FastAPI entry point.
Includes Firebase Auth verification and role-based access control.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import design, auth, ai_chat
from app.routes import admin
from app.firebase_config import init_firebase

# Initialize Firebase Admin SDK on startup
init_firebase()

app = FastAPI(
    title="GenFashionAI Backend",
    version="0.2.0",
    description="Fashion AI API with Firebase-based RBAC",
)

# CORS — allow the frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5000",
        "http://localhost:5173",
        "http://127.0.0.1:5000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(design.router)
app.include_router(admin.router)
app.include_router(ai_chat.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "genfashionai-backend", "version": "0.2.0"}
