FROM python:3.14.10-slim-bookworm@sha256:e60ad028afdcdd14772a3d46decf0eaf616720f9102aeb4397a2045ff6718c3d
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
COPY requirements.txt requirements.lock ./
RUN pip install --no-cache-dir --no-deps -r requirements.lock && pip check \
    && groupadd --gid 1000 app && useradd --uid 1000 --gid app --create-home app \
    && mkdir -p /app/uploads /installation /communication-uploads \
    && chown -R app:app /app/uploads /installation /communication-uploads
COPY --chown=app:app . .
USER app
EXPOSE 8001
CMD ["sh", "-c", "exec python -m uvicorn main:app --host 0.0.0.0 --port 8001 --root-path \"${ROOT_PATH:-}\" --proxy-headers --forwarded-allow-ips '*'"]
