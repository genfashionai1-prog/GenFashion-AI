from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2)
    email: str
    password: str = Field(..., min_length=6)


class LoginRequest(BaseModel):
    email: str
    password: str


class GenerateDesignRequest(BaseModel):
    prompt: str = Field(..., min_length=3)
    style: str | None = None
    mood: str | None = None
