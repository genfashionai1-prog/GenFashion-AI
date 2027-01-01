from fastapi import APIRouter
from app.schemas.request import GenerateDesignRequest
from app.schemas.response import DesignResponse
from app.services.ai_service import AIService

router = APIRouter(prefix="/design", tags=["design"])
ai_service = AIService()


@router.post("/generate", response_model=DesignResponse)
def generate_design(payload: GenerateDesignRequest):
    result = ai_service.generate_design(payload.prompt, payload.style, payload.mood)
    return {
        "design_id": "demo-design-id",
        "prompt": result["prompt"],
        "image_url": result["image_url"],
        "status": "completed",
    }


@router.post("/save")
def save_design():
    return {"status": "saved"}


@router.get("/user/{user_id}")
def get_user_designs(user_id: str):
    return {"user_id": user_id, "designs": []}
