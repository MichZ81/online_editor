from datetime import timedelta

from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from flask_sock import Sock
from flasgger import Swagger
from modules.user import User
from modules.database import connect, is_jti_blocked
from modules.runner import runner
from bson import ObjectId
import os
from dotenv import load_dotenv
from flask_jwt_extended.exceptions import NoAuthorizationError
from flask_jwt_extended import get_jwt_identity
from flask_jwt_extended import jwt_required
from flask_jwt_extended import JWTManager
from routes.document_routes import document_send
from routes.project_routes import project_routes
from routes.realtime_routes import register_realtime_routes, realtime_routes
from routes.user_routes import user_routes

app = Flask(__name__)
mongo = connect()
app.config["mongo"] = mongo
sock = Sock(app)
# Flask-Sock records routes on the Blueprint before Flask registers it.
register_realtime_routes(sock)
app.register_blueprint(document_send)
app.register_blueprint(project_routes)
app.register_blueprint(realtime_routes)
app.register_blueprint(user_routes)
CORS(app, supports_credentials=True)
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

if __name__ == "__main__":
    app.run(port=8080, debug=True)
