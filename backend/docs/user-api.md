# User API

## Update current user data

- Method: `PUT`
- Path: `/user/update_user_data`
- Auth: access JWT in `Authorization: Bearer <token>`
- Body: JSON object with one or more supported public profile fields.

Supported fields:

- `avatar`: string
- `email`: string
- `login`: string
- `name`: string
- `surname`: string

Example request:

```json
{
  "name": "Mikhail",
  "surname": "Zotin",
  "avatar": "665f0df6683c5dbb5a76c112"
}
```

Example response:

```json
{
  "avatar": "665f0df6683c5dbb5a76c112",
  "email": "user@example.com",
  "login": "mzotin",
  "name": "Mikhail",
  "surname": "Zotin"
}
```

## Avatar storage

The current project already uses MongoDB through PyMongo, so the most compatible avatar storage technology is MongoDB GridFS. It lets the backend store binary files in MongoDB without adding a separate object storage service or relying on local container files.

Recommended approach:

- Store the avatar file bytes in GridFS.
- Store only the GridFS file id or a generated avatar URL in the existing `users.avatar` field.
- Keep `/user/update_user_data` responsible for updating the profile field value.
- Add a separate upload endpoint later, for example `POST /user/avatar`, if the frontend needs to send actual image files instead of an already uploaded avatar id or URL.

Local filesystem storage is not recommended for this deployment style because application containers can be recreated and scaled independently of their local disk.
