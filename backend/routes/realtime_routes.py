import json
from datetime import datetime
from datetime import timezone

from bson.errors import InvalidId
from flask import Blueprint, request
from flask_jwt_extended import decode_token
from flask_jwt_extended.exceptions import JWTExtendedException

from modules.database import get_mongo, is_jti_blocked
from modules.project import Project


realtime_routes = Blueprint("realtime_routes", __name__)


def register_realtime_routes(sock):
    sock.route("/ws/project/<project_id>", bp=realtime_routes)(project_ws)


def get_ws_token_from_request():
    query_token = request.args.get("token")
    if query_token:
        return query_token

    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.replace("Bearer ", "", 1)

    return None


def validate_project_ws_token(token, project_id):
    try:
        decoded = decode_token(token, allow_expired=False)
    except JWTExtendedException:
        return None

    if decoded.get("sub") is None:
        return None
    if decoded.get("scope") != "project:ws":
        return None
    if decoded.get("projectId") != project_id:
        return None
    jti = decoded.get("jti")
    if jti is None:
        return None
    if is_jti_blocked(jti):
        return None
    return decoded.get("sub")


def project_ws(ws, project_id):
    token = get_ws_token_from_request()
    if token is None:
        ws.send(json.dumps({"type": "error", "code": 401, "text": "Missing websocket token"}))
        ws.close()
        return

    user_id = validate_project_ws_token(token, project_id)
    if user_id is None:
        ws.send(json.dumps({"type": "error", "code": 401, "text": "Invalid websocket token"}))
        ws.close()
        return

    project = Project(get_mongo())
    try:
        founded_project = project.read_project_by_id(project_id, user_id)
    except InvalidId:
        ws.send(json.dumps({"type": "error", "code": 400, "text": "Invalid project id"}))
        ws.close()
        return
    except Exception:
        ws.send(json.dumps({"type": "error", "code": 500, "text": "Unhandled error"}))
        ws.close()
        return

    if founded_project is None:
        ws.send(json.dumps({"type": "error", "code": 404, "text": "Project not found"}))
        ws.close()
        return

    ws.send(
        json.dumps(
            {
                "type": "connected",
                "projectId": project_id,
                "serverTime": datetime.now(timezone.utc).isoformat(),
            }
        )
    )

    while True:
        message = ws.receive()
        if message is None:
            break

        try:
            payload = json.loads(message)
        except json.JSONDecodeError:
            ws.send(json.dumps({"type": "error", "code": 400, "text": "Invalid JSON payload"}))
            continue

        message_type = payload.get("type")
        if message_type == "ping":
            ws.send(json.dumps({"type": "pong"}))
            continue

        if message_type != "save_node":
            ws.send(json.dumps({"type": "error", "code": 400, "text": "Unsupported message type"}))
            continue

        if "node" not in payload:
            ws.send(json.dumps({"type": "error", "code": 400, "text": "Field 'node' is required"}))
            continue

        try:
            saved = project.set_project_node(project_id, user_id, payload["node"])
        except InvalidId:
            ws.send(json.dumps({"type": "error", "code": 400, "text": "Invalid project id"}))
            break
        except Exception:
            ws.send(json.dumps({"type": "error", "code": 500, "text": "Unhandled error"}))
            continue

        if not saved:
            ws.send(json.dumps({"type": "error", "code": 404, "text": "Project not found"}))
            break

        ws.send(
            json.dumps(
                {
                    "type": "saved",
                    "projectId": project_id,
                    "savedAt": datetime.now(timezone.utc).isoformat(),
                }
            )
        )
