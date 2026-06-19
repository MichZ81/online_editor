import json
from datetime import datetime
from datetime import timedelta
from datetime import timezone

from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from flask_sock import Sock
from flasgger import Swagger
from modules.user import User
from modules.project import Project
from modules.database import connect, mongo_jwt_blocklist
from modules.runner import runner
from bson import ObjectId
from bson.errors import InvalidId
import os
from dotenv import load_dotenv
from flask_jwt_extended.exceptions import NoAuthorizationError
from flask_jwt_extended.exceptions import JWTExtendedException
from flask_jwt_extended import create_access_token
from flask_jwt_extended import get_jwt_identity
from flask_jwt_extended import jwt_required
from flask_jwt_extended import JWTManager
from flask_jwt_extended import decode_token
from routes.document_routes import document_send
from routes.user_routes import user_routes

app = Flask(__name__)
mongo = connect()
app.config["mongo"] = mongo
app.register_blueprint(document_send)
app.register_blueprint(user_routes)
CORS(app, supports_credentials=True)
sock = Sock(app)
Swagger(
    app,
    template_file=os.path.join(os.path.dirname(__file__), "docs", "openapi.yaml"),
    config={
        "headers": [],
        "specs": [
            {
                "endpoint": "openapi",
                "route": "/openapi.json",
                "rule_filter": lambda rule: True,
                "model_filter": lambda tag: True,
            }
        ],
        "static_url_path": "/flasgger_static",
        "swagger_ui": True,
        "specs_route": "/docs/",
    },
)

load_dotenv()
app.config["JWT_SECRET_KEY"] = os.environ["SECRET_KEY"]
app.config["JWT_TOKEN_LOCATION"] = ["headers"]
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(
    minutes=int(os.environ.get("JWT_ACCESS_TOKEN_EXPIRES_MINUTES", "60"))
)
app.config["JWT_REFRESH_TOKEN_EXPIRES"] = timedelta(
    days=int(os.environ.get("JWT_REFRESH_TOKEN_EXPIRES_DAYS", "30"))
)
jwt = JWTManager(app)

runnerItem = runner(mongo)
runnerItem.run()

@jwt.unauthorized_loader
def jwt_unauthorized(reason):
    return jsonify(error=401, code="jwt_unauthorized", text=reason), 401

@jwt.invalid_token_loader
def jwt_invalid_token(reason):
    return jsonify(error=401, code="jwt_invalid_token", text=reason), 401

@jwt.expired_token_loader
def jwt_expired_token(jwt_header, jwt_payload):
    return jsonify(error=401, code="jwt_expired_token", text="Token has expired"), 401

@jwt.revoked_token_loader
def jwt_revoked_token(jwt_header, jwt_payload):
    return jsonify(error=401, code="jwt_revoked_token", text="Token has been revoked"), 401

def build_project_ws_url(project_id):
    ws_base_url = os.environ.get("WS_BASE_URL")
    if ws_base_url:
        return f"{ws_base_url.rstrip('/')}/project/{project_id}"

    ws_scheme = "wss" if request.scheme == "https" else "ws"
    return f"{ws_scheme}://{request.host}/ws/project/{project_id}"

def build_project_ws_bootstrap(user_id, project_id):
    ws_token_ttl_seconds = 600
    ws_token = create_access_token(
        identity=user_id,
        expires_delta=timedelta(seconds=ws_token_ttl_seconds),
        additional_claims={
            "scope": "project:ws",
            "projectId": project_id
        }
    )

    return {
        "transport": "websocket",
        "url": build_project_ws_url(project_id),
        "token": ws_token,
        "expiresInSec": ws_token_ttl_seconds
    }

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

def is_jti_blocked(jti):
    blocklist_doc = mongo_jwt_blocklist().find_one()
    if blocklist_doc is None:
        return False

    blocked = blocklist_doc.get("blocked", [])
    return jti in blocked

@jwt.token_in_blocklist_loader
def is_token_rewoked(jwt_header, jwt_payload: dict):
    return is_jti_blocked(jwt_payload["jti"])

@jwt.user_identity_loader
def user_identity_lookup(uid):
    return str(uid)

@jwt.user_lookup_loader
def user_lookup_callback(_jwt_header, jwt_data):
    identity = jwt_data["sub"]
    return mongo.editor.users.find_one({'_id': ObjectId(identity)})

@app.before_request
def base_auth():
    if request.method.lower() == "options":
        response = Response()
        return response


@app.route("/editor/node", methods=["PUT"])
@jwt_required()
def node():
    try:
        user = User(mongo)
        current_user = get_jwt_identity()
        founded_user = user.read_user_data_by_id(current_user)

        if founded_user == 401:
            raise NoAuthorizationError
        if request.method == "PUT":
            data = request.get_json()
            user.set_node(current_user, data["node"])
            response = jsonify()
            return response, 200
    except NoAuthorizationError:
        return jsonify(error = founded_user, text=str(founded_user)), founded_user

    except Exception:
        return jsonify(node = None), 500

@app.route("/project/<project_id>", methods=["GET"])
@jwt_required()
def get_project(project_id):
    try:
        current_user = get_jwt_identity()
        project = Project(mongo)
        founded_project = project.read_project_by_id(project_id, current_user)
        if founded_project is None:
            return jsonify(error=404, text="Project not found"), 404

        realtime = build_project_ws_bootstrap(current_user, project_id)
        return jsonify(project=founded_project, realtime=realtime), 200
    except InvalidId:
        return jsonify(error=400, text="Invalid project id"), 400
    except Exception:
        return jsonify(error="Unhandled error"), 500

@app.route("/project", methods=["PUT"])
@jwt_required()
def create_project():
    try:
        data = request.get_json(silent=True) or {}
        if not isinstance(data, dict):
            return jsonify(error=400, text="Invalid request body"), 400

        current_user = get_jwt_identity()
        project = Project(mongo)
        created_project = project.create_project(current_user)
        if isinstance(created_project, dict):
            created_project_id = created_project.get("id")
        else:
            created_project_id = str(created_project) if created_project is not None else None

        if not created_project_id:
            return jsonify(error="Unhandled error"), 500

        return jsonify(id=created_project_id), 201
    except InvalidId:
        return jsonify(error=400, text="Invalid user id"), 400
    except Exception:
        return jsonify(error="Unhandled error"), 500

@app.route("/project/<project_id>/realtime", methods=["GET"])
@jwt_required()
def get_project_realtime(project_id):
    try:
        current_user = get_jwt_identity()
        project = Project(mongo)
        founded_project = project.read_project_by_id(project_id, current_user)
        if founded_project is None:
            return jsonify(error=404, text="Project not found"), 404

        realtime = build_project_ws_bootstrap(current_user, project_id)
        return jsonify(realtime=realtime), 200
    except InvalidId:
        return jsonify(error=400, text="Invalid project id"), 400
    except Exception:
        return jsonify(error="Unhandled error"), 500

@sock.route("/ws/project/<project_id>")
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

    project = Project(mongo)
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

@app.route("/projects", methods=["GET"])
@jwt_required()
def get_projects():
    try:
        current_user = get_jwt_identity()
        project = Project(mongo)
        projects = project.read_projects_by_user_id(current_user)
        return jsonify(projects=projects), 200
    except Exception:
        return jsonify(error="Unhandled error"), 500
    
if __name__ == "__main__":
    app.run(port=8080, debug=True)
