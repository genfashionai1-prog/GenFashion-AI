# GenFashionAI Backend

## Run locally

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # on Windows use .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## API

- GET /health
- POST /auth/register
- POST /auth/login
- POST /design/generate
- POST /design/save
- GET /design/user/{user_id}
