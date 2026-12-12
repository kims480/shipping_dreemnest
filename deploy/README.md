# Deploying Dreem Nest

Runs as its own Docker Compose project (`dreemnest`) on the VPS in `/opt/dreemnest`.

- Site: port 8080. The browser calls the API at `/api`, and the web container forwards it to the backend.
- API: port 8081 (`/health`, `/docs`).
- PostgreSQL (PostGIS) and Redis have no public ports.
- HTTPS for dreemnest.dandywaves.com comes from the VPS's existing Caddy, which proxies to port 8080.

Secrets live only in `deploy/.env` on the server (DB_USERNAME, DB_PASSWORD, DB_NAME,
DB_SYNCHRONIZE, REDIS_PASSWORD, JWT_SECRET, JWT_EXPIRES_IN). They are never committed.

## Redeploy

    # copy backend/, web/ and deploy/ to /opt/dreemnest, then on the server:
    cd /opt/dreemnest/deploy
    docker compose build && docker compose up -d
