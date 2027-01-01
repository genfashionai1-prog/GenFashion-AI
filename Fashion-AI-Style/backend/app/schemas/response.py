from pydantic import BaseModel


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class DesignResponse(BaseModel):
    design_id: str
    prompt: str
    image_url: str
    status: str = "completed"
