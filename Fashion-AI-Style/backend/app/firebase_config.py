"""
Firebase Admin SDK initialization.

Initializes the Firebase Admin SDK using either:
1. GOOGLE_APPLICATION_CREDENTIALS env var (path to service account JSON)
2. FIREBASE_SERVICE_ACCOUNT_JSON env var (inline JSON string)
3. Default credentials (for Cloud Run, GCE, etc.)
"""

import os
import json
import firebase_admin
from firebase_admin import credentials, firestore, auth

_app = None


def init_firebase():
    """Initialize Firebase Admin SDK (idempotent — safe to call multiple times)."""
    global _app

    if _app is not None:
        return _app

    # Option 1: Service account JSON file path
    cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    if cred_path and os.path.exists(cred_path):
        cred = credentials.Certificate(cred_path)
        _app = firebase_admin.initialize_app(cred)
        return _app

    # Option 2: Inline JSON string (useful for deployment platforms)
    cred_json = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON")
    if cred_json:
        cred_dict = json.loads(cred_json)
        cred = credentials.Certificate(cred_dict)
        _app = firebase_admin.initialize_app(cred)
        return _app

    # Option 3: Default credentials (Cloud Run, GCE, etc.)
    _app = firebase_admin.initialize_app()
    return _app


def get_firestore_client():
    """Get Firestore client instance."""
    init_firebase()
    return firestore.client()


def verify_id_token(id_token: str) -> dict:
    """
    Verify a Firebase ID Token and return the decoded claims.
    Raises firebase_admin.auth.InvalidIdTokenError if invalid.
    """
    init_firebase()
    return auth.verify_id_token(id_token)
