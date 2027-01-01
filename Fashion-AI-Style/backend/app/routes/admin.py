"""
Admin-only routes.
All endpoints require the 'admin' role — enforced server-side via Firebase token + Firestore role.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from app.dependencies import require_admin
from app.firebase_config import get_firestore_client

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users")
async def list_users(admin: dict = Depends(require_admin)):
    """
    List all users from Firestore.
    Admin-only endpoint.
    """
    try:
        db = get_firestore_client()
        users_ref = db.collection("users").stream()
        users = []
        for doc in users_ref:
            user_data = doc.to_dict()
            users.append({
                "id": doc.id,
                "email": user_data.get("email", ""),
                "name": user_data.get("name", "Unknown"),
                "role": user_data.get("role", "user"),
                "createdAt": user_data.get("createdAt", ""),
            })
        return users
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch users: {str(e)}",
        )


@router.put("/users/{uid}/role")
async def update_user_role(
    uid: str,
    role_update: dict,
    admin: dict = Depends(require_admin),
):
    """
    Update a user's role in Firestore.
    Admin-only endpoint.

    Body:
        { "role": "admin" | "user" }
    """
    new_role = role_update.get("role")
    if new_role not in ("admin", "user"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role must be 'admin' or 'user'.",
        )

    try:
        db = get_firestore_client()
        user_ref = db.collection("users").document(uid)
        user_doc = user_ref.get()

        if not user_doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"User {uid} not found.",
            )

        user_ref.update({"role": new_role})
        return {"uid": uid, "role": new_role, "updated": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update user role: {str(e)}",
        )


@router.delete("/users/{uid}")
async def delete_user(uid: str, admin: dict = Depends(require_admin)):
    """
    Delete a user from Firestore.
    Admin-only endpoint.

    Note: This only deletes the Firestore document.
    To also delete the Firebase Auth account, use Firebase Admin SDK's delete_user.
    """
    try:
        db = get_firestore_client()
        user_ref = db.collection("users").document(uid)
        user_doc = user_ref.get()

        if not user_doc.exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"User {uid} not found.",
            )

        user_ref.delete()

        # Optionally delete the Firebase Auth account too
        try:
            from firebase_admin import auth as fb_auth
            fb_auth.delete_user(uid)
        except Exception:
            pass  # User may not exist in Auth or it's OK to keep the auth record

        return {"uid": uid, "deleted": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete user: {str(e)}",
        )


@router.get("/stats")
async def get_stats(admin: dict = Depends(require_admin)):
    """
    Get system-wide statistics from Firestore.
    Admin-only endpoint.
    """
    try:
        db = get_firestore_client()

        # Count users
        users_count = 0
        for _ in db.collection("users").stream():
            users_count += 1

        # Count designs (if collection exists)
        designs_count = 0
        try:
            for _ in db.collection("designs").stream():
                designs_count += 1
        except Exception:
            pass

        # Count chats (if collection exists)
        chats_count = 0
        try:
            for _ in db.collection("chats").stream():
                chats_count += 1
        except Exception:
            pass

        return {
            "totalUsers": users_count,
            "totalDesigns": designs_count,
            "totalChats": chats_count,
            "systemHealth": "stable",
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch stats: {str(e)}",
        )
