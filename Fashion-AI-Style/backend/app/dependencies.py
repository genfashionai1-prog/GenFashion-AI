"""
FastAPI dependencies for Firebase authentication and role-based access control.

Usage:
    @router.get("/protected")
    def protected_route(user: dict = Depends(get_current_user)):
        return {"uid": user["uid"], "role": user["role"]}

    @router.get("/admin-only")
    def admin_route(user: dict = Depends(require_admin)):
        return {"message": "Welcome, admin!"}
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.firebase_config import verify_id_token, get_firestore_client

# Extracts Bearer token from the Authorization header
_bearer_scheme = HTTPBearer(auto_error=False)


async def verify_firebase_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> dict:
    """
    Verify the Firebase ID Token from the Authorization header.
    Returns the decoded token claims (uid, email, etc.).
    Raises 401 if token is missing or invalid.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header missing. Please provide a valid Firebase ID Token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        decoded_token = verify_id_token(credentials.credentials)
        return decoded_token
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired Firebase ID Token: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(
    token_data: dict = Depends(verify_firebase_token),
) -> dict:
    """
    Get the current authenticated user with their role from Firestore.
    Returns dict with uid, email, name, role.
    """
    uid = token_data.get("uid")
    email = token_data.get("email", "")

    try:
        db = get_firestore_client()
        user_doc = db.collection("users").document(uid).get()

        if user_doc.exists:
            user_data = user_doc.to_dict()
            return {
                "uid": uid,
                "email": email,
                "name": user_data.get("name", email.split("@")[0] if email else "User"),
                "role": user_data.get("role", "user"),
            }
        else:
            # User authenticated but no Firestore doc yet — treat as regular user
            return {
                "uid": uid,
                "email": email,
                "name": email.split("@")[0] if email else "User",
                "role": "user",
            }
    except Exception as e:
        # If Firestore fails, still return user data with default role
        print(f"Warning: Could not read user role from Firestore: {e}")
        return {
            "uid": uid,
            "email": email,
            "name": email.split("@")[0] if email else "User",
            "role": "user",
        }


async def require_admin(
    user: dict = Depends(get_current_user),
) -> dict:
    """
    Dependency that ensures the current user has the 'admin' role.
    Raises 403 if the user is not an admin.
    """
    if user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Admin access required. Your role is '{}', but 'admin' is needed.".format(
                user.get("role", "unknown")
            ),
        )
    return user
