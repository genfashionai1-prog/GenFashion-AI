# GenFashionAI Backend Starter

## Endpoints

- GET /api/health
- POST /api/generate-fashion
- POST /api/try-on

## Run

```bash
npm install
npx tsx server/index.ts
```

## Example

```bash
curl http://localhost:3001/api/generate-fashion -X POST -H "Content-Type: application/json" -d '{"prompt":"cyberpunk hoodie streetwear","style":"streetwear","mood":"futuristic"}'
```
