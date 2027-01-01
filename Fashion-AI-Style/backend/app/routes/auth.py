"""
Authentication routes.
Verifies Firebase ID Tokens and returns user profile + role.
"""

from fastapi import APIRouter, Depends
from app.dependencies import verify_firebase_token, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/verify")
async def verify_token(user: dict = Depends(get_current_user)):
    """
    Verify a Firebase ID Token and return the user's profile and role.
    The frontend calls this after Firebase login to confirm server-side auth.

    Headers:
        Authorization: Bearer <firebase_id_token>

    Returns:
        { uid, email, name, role }
    """
    return {
        "uid": user["uid"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "authenticated": True,
    }


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    """
    Get the current authenticated user's profile.

    Headers:
        Authorization: Bearer <firebase_id_token>

    Returns:
        { uid, email, name, role }
    """
    return {
        "uid": user["uid"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
    }
