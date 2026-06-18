# Project API Specification

## Create Project Endpoint

- Method: `PUT`
- Path: `/project`
- Auth: `Authorization: Bearer <access_token>`
- User id source: server extracts user id from JWT (`sub`)

### Request Body (optional)

```json
{
  "node": {
    "name": "New project",
    "objects": []
  }
}
```

### 201 Created

```json
{
  "id": "68048514ef8f667f25491f2a"
}
```

### Next Step After Create

1. Запросить `GET /project/:projectId/realtime` по полученному `id`.
2. Открыть WS-подключение через `realtime.url` с `realtime.token`.

### 400 Bad Request

```json
{
  "error": 400,
  "text": "Invalid request body"
}
```

## Get Project Endpoint

- Method: `GET`
- Path: `/project/:projectId`
- Auth: `Authorization: Bearer <access_token>`
- User id source: server extracts user id from JWT (`sub`)

## Response Model

### 200 OK

```json
{
  "project": {
    "id": "68048514ef8f667f25491f2a",
    "userId": "6804829cef8f667f25491f29",
    "node": {
      "name": "Landing page",
      "objects": []
    }
  },
  "realtime": {
    "transport": "websocket",
    "url": "ws://localhost:8080/ws/project/68048514ef8f667f25491f2a",
    "token": "<ws_bootstrap_token>",
    "expiresInSec": 600
  }
}
```

### 400 Bad Request

```json
{
  "error": 400,
  "text": "Invalid project id"
}
```

### 401 Unauthorized

```json
{
  "msg": "Missing Authorization Header"
}
```

### 404 Not Found

```json
{
  "error": 404,
  "text": "Project not found"
}
```

### 500 Internal Server Error

```json
{
  "error": "Unhandled error"
}
```

## TypeScript Contracts

```ts
export interface ProjectDto {
  id: string;
  userId: string;
  node: unknown;
}

export interface GetProjectResponseDto {
  project: ProjectDto;
  realtime: ProjectRealtimeDto;
}

export interface ProjectRealtimeDto {
  transport: "websocket";
  url: string;
  token: string;
  expiresInSec: number;
}

export interface CreateProjectRequestDto {
  node?: unknown;
}

export interface CreateProjectResponseDto {
  id: string;
}
```

## WebSocket Save Flow

- URL: `GET /ws/project/:projectId?token=<realtime.token>`
- Auth: токен из поля `realtime.token` (или `Authorization: Bearer <token>`)
- Назначение: сохранение `node` без HTTP-запросов

### Server event on connect

```json
{
  "type": "connected",
  "projectId": "68048514ef8f667f25491f2a",
  "serverTime": "2026-04-21T11:40:21.105726+00:00"
}
```

### Client -> Server: save node

```json
{
  "type": "save_node",
  "node": {
    "name": "Landing page",
    "objects": []
  }
}
```

### Server -> Client: save ack

```json
{
  "type": "saved",
  "projectId": "68048514ef8f667f25491f2a",
  "savedAt": "2026-04-21T11:40:24.506089+00:00"
}
```

### Ping/Pong

Client:

```json
{
  "type": "ping"
}
```

Server:

```json
{
  "type": "pong"
}
```

### Server error payload

```json
{
  "type": "error",
  "code": 400,
  "text": "Invalid JSON payload"
}
```

## Session And Token Expiration Flow

- `access_token`: используется для HTTP API (`/project/:projectId`, `/project/:projectId/realtime`)
- `refresh_token`: используется только для обновления сессии (`POST /user/refresh`)
- `realtime.token`: короткоживущий токен только для WebSocket-подключения к одному проекту

### Refresh Endpoint

- Method: `POST`
- Path: `/user/refresh`
- Auth: `Authorization: Bearer <refresh_token>`

```json
{
  "access_token": "<new_access_token>",
  "refresh_token": "<new_refresh_token>"
}
```

### Recommended Client Reconnect Sequence

1. При `401` от HTTP API или ошибке `Invalid websocket token` у сокета вызвать `POST /user/refresh`.
2. Сохранить новую пару токенов.
3. Запросить новый WS bootstrap: `GET /project/:projectId/realtime`.
4. Открыть новое WS-подключение с новым `realtime.token`.

## Frontend Integration Contract

### Preconditions Before WS Connect

1. Пользователь должен быть авторизован и иметь актуальный `access_token`.
2. Должен быть получен `realtime` из `GET /project/:projectId` или `GET /project/:projectId/realtime`.
3. WS не открывается, если нет `realtime.token`.

### WS Message Types (Strict)

Client -> Server:

```ts
type ClientWsMessage =
  | { type: "ping" }
  | { type: "save_node"; node: unknown };
```

Server -> Client:

```ts
type ServerWsMessage =
  | { type: "connected"; projectId: string; serverTime: string }
  | { type: "saved"; projectId: string; savedAt: string }
  | { type: "pong" }
  | { type: "error"; code: number; text: string };
```

### Error Handling Matrix

- HTTP `401` on `/project/:projectId` or `/project/:projectId/realtime`: выполнить `POST /user/refresh`, затем повторить исходный запрос один раз.
- HTTP `401` on `/user/refresh`: считать сессию завершенной, очистить токены, перевести пользователя на login.
- HTTP `404` on project endpoints: показать "Проект не найден", не выполнять WS reconnect.
- WS message `{ "type": "error", "code": 401, "text": "Invalid websocket token" }`: получить новую пару токенов через `/user/refresh`, затем новый bootstrap `/project/:projectId/realtime`, затем переподключить WS.
- WS message `{ "type": "error", "code": 404, "text": "Project not found" }`: закрыть редактор проекта и показать ошибку проекта.
- WS message `{ "type": "error", "code": 500, ... }`: оставить редактор открытым, показать "временная ошибка сохранения", продолжить автоповтор.

### Reconnect Policy

1. Использовать экспоненциальный backoff: `1s -> 2s -> 4s -> 8s -> 15s (max)`.
2. На каждом reconnect сначала получать новый `realtime` через `/project/:projectId/realtime`.
3. Если refresh не удался (`401`), reconnect останавливается до повторной авторизации.
4. Неподтвержденные изменения (без события `saved`) держать в локальной очереди и отправлять после события `connected`.

### Token Lifetime Notes

- `realtime.expiresInSec` определяет TTL WS токена, после его истечения текущий сокет должен быть переподключен с новым bootstrap.
- Рекомендуется запускать упреждающее обновление WS bootstrap за `60` секунд до истечения `realtime.expiresInSec`, если соединение активное.
