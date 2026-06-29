# Rosso worker — Railway/Render/Fly.io için
FROM python:3.13-slim

WORKDIR /app

# Bağımlılıklar (önce metadata kopyala — katman cache)
COPY pyproject.toml ./
RUN pip install --no-cache-dir .

COPY . .

EXPOSE 8000

# Health servisi (web). Cron'lar Railway tarafında ayrı tanımlanır:
#   export cron:     python -m app.cron.export
#   enrichment cron: python -m app.cron.enrichment
# bkz. worker/RAILWAY.md
CMD ["sh", "-c", "uvicorn app.health:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log --log-level warning"]
