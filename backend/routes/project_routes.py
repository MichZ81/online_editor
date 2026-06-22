import os
from datetime import timedelta

from bson.errors import InvalidId
from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required

from modules.database import get_mongo
from modules.project import Project


project_routes = Blueprint("project_routes", __name__)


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


@project_routes.route("/project/<project_id>", methods=["GET"])
@jwt_required()
def get_project(project_id):
    try:
        current_user = get_jwt_identity()
        project = Project(get_mongo())
        founded_project = project.read_project_by_id(project_id, current_user)
        if founded_project is None:
            return jsonify(error=404, text="Project not found"), 404

        realtime = build_project_ws_bootstrap(current_user, project_id)
        return jsonify(project=founded_project, realtime=realtime), 200
    except InvalidId:
        return jsonify(error=400, text="Invalid project id"), 400
    except Exception:
        return jsonify(error="Unhandled error"), 500


@project_routes.route("/project", methods=["PUT"])
@jwt_required()
def create_project():
    try:
        data = request.get_json(silent=True) or {}
        if not isinstance(data, dict):
            return jsonify(error=400, text="Invalid request body"), 400

        current_user = get_jwt_identity()
        project = Project(get_mongo())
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


@project_routes.route("/project/<project_id>/realtime", methods=["GET"])
@jwt_required()
def get_project_realtime(project_id):
    try:
        current_user = get_jwt_identity()
        project = Project(get_mongo())
        founded_project = project.read_project_by_id(project_id, current_user)
        if founded_project is None:
            return jsonify(error=404, text="Project not found"), 404

        realtime = build_project_ws_bootstrap(current_user, project_id)
        return jsonify(realtime=realtime), 200
    except InvalidId:
        return jsonify(error=400, text="Invalid project id"), 400
    except Exception:
        return jsonify(error="Unhandled error"), 500


@project_routes.route("/projects", methods=["GET"])
@jwt_required()
def get_projects():
    try:
        current_user = get_jwt_identity()
        project = Project(get_mongo())
        projects = project.read_projects_by_user_id(current_user)
        return jsonify(projects=projects), 200
    except Exception:
        return jsonify(error="Unhandled error"), 500
