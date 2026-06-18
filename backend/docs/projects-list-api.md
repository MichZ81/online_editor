# Projects API Specification

## Get Project Endpoint

- Method: `GET`
- Path: `/project/:projectId`
- Auth: `Authorization: Bearer <access_token>`
- User id source: server extracts user id from JWT (`sub`)
- Note: request for node fetching via `/editor/node` (POST) is removed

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
}
```
