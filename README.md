# Online Editor

Active monorepository for the online editor application.

## Services

- `backend/` - Flask API, WebSocket endpoint, MongoDB migrations.
- `frontend/` - Vite React client.
- `mongodb` - MongoDB container managed by Docker Compose.

## Local Start

```powershell
docker compose up --build
```

Frontend: http://localhost:3000
Backend: http://localhost:8080
Swagger UI: http://localhost:8080/docs/
MongoDB container port: mongodb:27017 inside Docker, localhost:27018 from Windows

## Configuration

Runtime values are stored in `.env`. The initial MongoDB and backend values were copied from the previous backend configuration, with `MONGO_INITDB_HOST` changed to the Docker Compose service name `mongodb`.

Use `.env.example` as a template for fresh environments.

## Repository Status

This repository replaces the old separate backend and frontend repositories:

- `../chertejik` - deprecated backend repository.
- `../chertejik-ui` - deprecated frontend repository.
