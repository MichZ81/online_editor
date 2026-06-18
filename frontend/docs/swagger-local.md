# Local Swagger Usage

Swagger UI runs inside this backend process and does not send API data to third-party services.

## Install dependencies

```bash
pip install -r requirements.txt
```

## Run backend

```bash
python app.py
```

## Open docs

- Swagger UI: `http://localhost:8080/docs/`
- OpenAPI JSON: `http://localhost:8080/openapi.json`

## Authorization for protected endpoints

1. Call `POST /user/login` in Swagger UI.
2. Copy `access_token` from response.
3. Click `Authorize` and paste: `Bearer <access_token>`.
