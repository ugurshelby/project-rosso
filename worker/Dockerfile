# Rosso worker — Railway/Render/Fly.io için
FROM python:3.13-slim

WORKDIR /app

# Bağımlılıklar (önce metadata kopyala — katman cache)
COPY pyproject.toml ./
RUN pip install --no-cache-dir .

COPY . .

EXPOSE 8000

# uvicorn ile FastAPI + arka plan worker döngüsü
# --no-access-log: HTTP logları zaten JSON worker loglarında görünüyor, duplikasyon önlenir
# --log-level warning: uvicorn'un kendi INFO logları Railway'de error severity'e düşmesin
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log", "--log-level", "warning"]
